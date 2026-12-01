import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/Button';
import { ErrorModal } from '../../components/ErrorModal';
import { FieldError } from '../../components/FieldError';
import { FormField } from '../../components/FormField';
import { Icon } from '../../components/Icon';
import { PetOption } from '../../components/PetOption';
import { ServiceDateModal } from '../../components/ServiceDateModal';
import { ServiceRequestSuccess } from '../../components/ServiceRequestSuccess';
import { Skeleton } from '../../components/Skeleton';
import { SwitchRow } from '../../components/SwitchRow';
import type { ServiceType } from '../../constants/search';
import { theme } from '../../constants/theme';
import {
  formatHostLocation,
  getHostPage,
  HostDetails,
  HostNotFoundError,
  lowestPrice,
} from '../../services/hosts';
import { listMyPets, Pet } from '../../services/pets';
import {
  createServiceRequest,
  formatServiceAddress,
  newServiceRequestKey,
  ServiceRequest,
  ServiceRequestAddress,
  ServiceRequestError,
  ServiceRequestField,
  ServiceRequestMedication,
  toServiceRequestError,
} from '../../services/serviceRequests';
import {
  addHours,
  AddressField,
  EMPTY_ADDRESS,
  EMPTY_MEDICATION,
  MedicationValues,
  toMedication,
  validateServiceAddress,
} from '../../utils/serviceRequestForm';
import { formatDate, fromIsoDate, toIsoDate } from '../../utils/calendar';
import { isProfileIncompleteError } from '../../utils/isProfileIncompleteError';
import { formatZipCode } from '../../utils/formatZipCode';
import { serviceFromParam } from '../../utils/searchParams';
import { formatCurrency } from '../../utils/money';

const TIME_SLOTS = ['08:00', '10:00', '14:00', '16:00', '18:00'];

export function availableTimeSlots(date: Date | null, now: Date = new Date()): string[] {
  if (!date) {
    return TIME_SLOTS;
  }
  const isToday = date.toDateString() === now.toDateString();
  if (!isToday) {
    return TIME_SLOTS;
  }
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  return TIME_SLOTS.filter((slot) => {
    const [hours, minutes] = slot.split(':').map(Number);
    return hours * 60 + minutes > currentMinutes;
  });
}

type ServiceKind = Exclude<ServiceType, 'Pet Hotel'>;
// 'profile-incomplete': a lista de pets respondeu PROFILE_INCOMPLETE (a conta ainda não é Tutor)
type LoadState = 'loading' | 'ready' | 'not-found' | 'profile-incomplete' | 'error';
type FormFieldName = ServiceRequestField;
type FormErrors = Partial<Record<FormFieldName, string>>;

// Durações da visita do Pet Sitter, em horas
const VISIT_HOURS = [1, 2, 3];

// Campos do endereço, na ordem da tela
const ADDRESS_FIELDS: { field: AddressField; label: string; placeholder: string }[] = [
  { field: 'zipCode', label: 'CEP', placeholder: '00000-000' },
  { field: 'street', label: 'Rua', placeholder: 'Rua das Flores' },
  { field: 'number', label: 'Número', placeholder: '123' },
  { field: 'complement', label: 'Complemento', placeholder: 'Apto 12 (opcional)' },
  { field: 'neighborhood', label: 'Bairro', placeholder: 'Pinheiros' },
  { field: 'city', label: 'Cidade', placeholder: 'São Paulo' },
  { field: 'state', label: 'Estado (UF)', placeholder: 'SP' },
];

type ServiceConfig = {
  title: string;
  description: string;
  offersMedication: boolean;
};

// O preço vem do serviço do prestador (GET /api/v1/providers/{id}).
// TODO(#564): obter a duração e a oferta de medicamentos do prestador no contrato real.
const SERVICE_CONFIG: Record<ServiceKind, ServiceConfig> = {
  'Pet Walker': {
    title: 'Passeio',
    description: 'Um passeio individual para o seu pet, no horário combinado.',
    offersMedication: false,
  },
  'Pet Sitter': {
    title: 'Visita',
    description: 'Cuidados e companhia para o seu pet no endereço informado.',
    offersMedication: true,
  },
};

function failureMessage(error: ServiceRequestError | null): string {
  switch (error?.kind) {
    case 'profile-incomplete':
      return 'Complete seu cadastro para solicitar este serviço.';
    case 'unavailable':
      return 'O prestador não está disponível nesse horário. Escolha outra data ou horário.';
    case 'pet-busy':
      return 'Esse pet já tem uma contratação nesse horário. Escolha outra data ou horário.';
    case 'idempotency':
      return 'Essa solicitação já foi enviada. Confira Minhas contratações.';
    case 'session-expired':
      return 'Sua sessão expirou. Entre novamente para continuar.';
    default:
      return 'Não foi possível enviar a solicitação. Tente novamente.';
  }
}

export default function ServiceRequestScreen() {
  const { id, petId, service, checkIn } = useLocalSearchParams<{
    id: string;
    petId?: string;
    service?: string;
    checkIn?: string;
  }>();
  const insets = useSafeAreaInsets();
  const serviceParam = serviceFromParam(service);
  const serviceType: ServiceKind | null =
    serviceParam === 'Pet Walker' || serviceParam === 'Pet Sitter' ? serviceParam : null;
  const config = serviceType ? SERVICE_CONFIG[serviceType] : null;
  // Visita (Pet Sitter) manda o horário de fim; passeio não
  const isVisit = serviceType === 'Pet Sitter';

  const [provider, setProvider] = useState<HostDetails | null>(null);
  // Medicamento só quando o prestador administra (vem do /providers/{id}). Sem esse dado, vale o padrão do serviço
  const offersMedication = provider?.care
    ? provider.care.administersMedication
    : (config?.offersMedication ?? false);
  const [pets, setPets] = useState<Pet[]>([]);
  const [state, setState] = useState<LoadState>('loading');
  const [attempt, setAttempt] = useState(0);
  const [selectedPet, setSelectedPet] = useState<string | null>(null);
  const [date, setDate] = useState(fromIsoDate(checkIn));
  const [time, setTime] = useState<string | null>(null);
  // Endereço estruturado do POST /api/v1/service-requests. A cidade começa com a do prestador
  const [address, setAddress] = useState<ServiceRequestAddress>(EMPTY_ADDRESS);
  // Só na visita: quantas horas ela dura. O fim do passeio é calculado pelo back-end
  const [visitHours, setVisitHours] = useState(VISIT_HOURS[0]);
  const [tutorAbsent, setTutorAbsent] = useState(false);
  const [accessInstructions, setAccessInstructions] = useState('');
  const [needsMedication, setNeedsMedication] = useState(false);
  const [medication, setMedication] = useState<MedicationValues>(EMPTY_MEDICATION);
  const [errors, setErrors] = useState<FormErrors>({});
  const [showDate, setShowDate] = useState(false);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<ServiceRequestError | null>(null);
  const [request, setRequest] = useState<ServiceRequest | null>(null);
  const requestKey = useRef<string | null>(null);
  const submittedOnce = useRef(false);
  const sendingNow = useRef(false);

  useEffect(() => {
    let active = true;
    setState('loading');
    Promise.all([getHostPage(id), listMyPets()])
      .then(([page, myPets]) => {
        if (!active) {
          return;
        }
        setProvider(page.host);
        // O serviço precisa ser na cidade do prestador: ela já vem preenchida
        const providerCity = page.host.location.city;
        if (providerCity) {
          setAddress((current) => (current.city ? current : { ...current, city: providerCity }));
        }
        setPets(myPets);
        if (petId && myPets.some((pet) => pet.id === petId)) {
          setSelectedPet(petId);
        }
        setState('ready');
      })
      .catch((error) => {
        if (active) {
          // Sem perfil de Tutor, a lista de pets responde 403 PROFILE_INCOMPLETE: tentar de novo repetiria o erro (#605)
          setState(error instanceof HostNotFoundError ? 'not-found' : isProfileIncompleteError(error) ? 'profile-incomplete' : 'error');
        }
      });
    return () => {
      active = false;
    };
  }, [id, petId, attempt]);

  function clearError(field: FormFieldName) {
    setErrors((current) => ({ ...current, [field]: undefined }));
    // Depois da primeira tentativa, a mesma intenção conserva a chave para retry idempotente.
    if (!submittedOnce.current) {
      requestKey.current = null;
    }
  }

  function choosePet(next: string) {
    setSelectedPet(next);
    clearError('pet');
  }

  function chooseDate(next: Date) {
    setDate(next);
    setShowDate(false);
    if (time && !availableTimeSlots(next).includes(time)) {
      setTime(null);
    }
    clearError('date');
  }

  function validate(): FormErrors {
    if (!config) {
      return {};
    }
    const next: FormErrors = {};
    if (!selectedPet) {
      next.pet = 'Escolha o pet que receberá o serviço.';
    }
    if (!date) {
      next.date = 'Escolha a data do serviço.';
    }
    if (!time) {
      next.time = 'Escolha o horário do serviço.';
    }
    Object.assign(next, validateServiceAddress(address));
    if (isVisit && time && !addHours(time, visitHours)) {
      next.duration = 'A visita precisa terminar antes da meia-noite.';
    }
    if (tutorAbsent && !accessInstructions.trim()) {
      next.accessInstructions = 'Explique como o prestador poderá entrar.';
    }
    if (offersMedication && needsMedication) {
      const result = toMedication(medication);
      if ('error' in result) {
        next.medication = result.error;
      }
    }
    return next;
  }

  function updateAddress(field: AddressField, value: string) {
    setAddress((current) => ({
      ...current,
      [field]: field === 'zipCode' ? formatZipCode(value) : value,
    }));
    clearError(field);
    clearError('address');
  }

  function updateMedication(changes: Partial<MedicationValues>) {
    setMedication((current) => ({ ...current, ...changes }));
    clearError('medication');
  }

  async function handleSubmit() {
    if (!serviceType || !config) {
      return;
    }
    const nextErrors = validate();
    setErrors(nextErrors);
    if (sendingNow.current || Object.keys(nextErrors).length > 0 || !provider || !selectedPet || !date || !time) {
      return;
    }
    // Prestador sem serviço ativo não tem preço nem serviceId: não dá para solicitar
    const price = lowestPrice(provider);
    const providerService = provider.services[0];
    if (price === null || !providerService) {
      setFailure({ kind: 'generic' });
      return;
    }
    let medicationInput: ServiceRequestMedication | null = null;
    if (offersMedication && needsMedication) {
      const result = toMedication(medication);
      if ('error' in result) {
        return;
      }
      medicationInput = result.medication;
    }

    const pet = pets.find((item) => item.id === selectedPet);
    if (!pet) {
      return;
    }

    if (!requestKey.current) {
      requestKey.current = newServiceRequestKey();
    }
    submittedOnce.current = true;
    sendingNow.current = true;
    setSending(true);
    setFailure(null);
    try {
      const created = await createServiceRequest(
        {
          serviceId: providerService.id,
          providerId: provider.id,
          providerName: provider.name,
          providerLocation: formatHostLocation(provider),
          providerPicture: provider.pictureUrl,
          serviceType,
          petId: pet.id,
          petName: pet.name,
          date: toIsoDate(date),
          time,
          endTime: isVisit ? addHours(time, visitHours) : null,
          address,
          tutorAbsent,
          accessInstructions: tutorAbsent ? accessInstructions.trim() : null,
          medication: medicationInput,
          price,
        },
        requestKey.current,
      );
      setRequest(created);
    } catch (error) {
      const serviceError = toServiceRequestError(error);
      if (serviceError.kind === 'fields') {
        setErrors((current) => ({ ...current, ...serviceError.fields }));
      } else {
        setFailure(serviceError);
      }
    } finally {
      sendingNow.current = false;
      setSending(false);
    }
  }

  const backButton = (
    <TouchableOpacity
      accessibilityLabel="Voltar"
      accessibilityRole="button"
      onPress={() => router.back()}
      style={styles.backButton}
    >
      <Icon color={theme.colors.title} name="arrow_back" size={theme.icon.large} />
    </TouchableOpacity>
  );

  if (state === 'loading') {
    return (
      <View accessibilityLabel="Carregando" style={[styles.screen, styles.loading, { paddingTop: insets.top }]}>
        {backButton}
        <Skeleton height={28} width={220} />
        <Skeleton height={80} width="100%" />
        <Skeleton height={220} width="100%" />
      </View>
    );
  }

  if (state === 'profile-incomplete') {
    return (
      <View style={[styles.screen, styles.message, { paddingTop: insets.top }]}>
        <Text accessibilityRole="header" style={styles.messageTitle}>Cadastro incompleto</Text>
        <Text style={styles.messageText}>{failureMessage({ kind: 'profile-incomplete' })}</Text>
        <Button onPress={() => router.push('/perfil/editar')} title="Completar cadastro" />
        <TouchableOpacity accessibilityRole="button" onPress={() => router.back()} style={styles.messageLink}>
          <Text style={styles.link}>Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (state !== 'ready' || !provider) {
    return (
      <View style={[styles.screen, styles.message, { paddingTop: insets.top }]}>
        <Text accessibilityRole="header" style={styles.messageTitle}>
          {state === 'not-found' ? 'Prestador não encontrado' : 'Algo deu errado'}
        </Text>
        <Text style={styles.messageText}>
          {state === 'not-found'
            ? 'Esse prestador não está mais disponível.'
            : 'Não foi possível carregar os dados do prestador. Tente de novo.'}
        </Text>
        {state === 'error' ? <Button onPress={() => setAttempt((current) => current + 1)} title="Tentar de novo" /> : null}
        <TouchableOpacity accessibilityRole="button" onPress={() => router.back()} style={styles.messageLink}>
          <Text style={styles.link}>Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!serviceType || !config) {
    return (
      <View style={[styles.screen, styles.message, { paddingTop: insets.top }]}>
        <Text accessibilityRole="header" style={styles.messageTitle}>Serviço não informado</Text>
        <Text style={styles.messageText}>Volte à busca e escolha Pet Sitter ou Pet Walker.</Text>
        <Button onPress={() => router.back()} title="Voltar" />
      </View>
    );
  }

  if (request) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <ServiceRequestSuccess
          onGoHome={() => router.dismissTo('/home')}
          onSeeReservations={() => router.replace('/minhas-contratacoes')}
          request={request}
        />
      </View>
    );
  }

  const selectedPetName = pets.find((pet) => pet.id === selectedPet)?.name;
  const timeSlots = availableTimeSlots(date);
  const providerLocation = formatHostLocation(provider);
  // Preço real do serviço do prestador; null quando ele não tem serviço ativo
  const servicePrice = lowestPrice(provider);
  const actionTitle = serviceType === 'Pet Walker' ? 'Solicitar passeio' : 'Solicitar visita';

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: theme.spacing.footerHeight + insets.bottom + theme.spacing.page }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          {backButton}
          <View style={styles.brand}>
            <Icon color={theme.colors.button} name="pets" size={theme.icon.large} />
            <Text style={styles.brandText}>Hospetse</Text>
          </View>
        </View>

        <Text accessibilityRole="header" style={styles.title}>{config.title}</Text>
        <Text style={styles.description}>{config.description}</Text>

        <View style={styles.providerCard}>
          <View style={styles.providerIcon}><Icon color={theme.colors.button} name="person" size={theme.icon.medium} /></View>
          <View style={styles.providerTexts}>
            <Text style={styles.providerName}>{provider.name}</Text>
            <Text style={styles.providerLocation}>{providerLocation || 'Localização não informada'}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Para quem é o serviço?</Text>
        {pets.length > 0 ? (
          <ScrollView accessibilityRole="radiogroup" contentContainerStyle={styles.pets} horizontal showsHorizontalScrollIndicator={false}>
            {pets.map((pet) => (
              <PetOption
                key={pet.id}
                imageUri={null}
                name={pet.name}
                onPress={() => choosePet(pet.id)}
                selected={pet.id === selectedPet}
              />
            ))}
          </ScrollView>
        ) : (
          <Text style={styles.emptyPets}>Você ainda não tem pets cadastrados.</Text>
        )}
        <FieldError message={errors.pet} />
        <TouchableOpacity accessibilityRole="button" onPress={() => router.push('/pets/cadastro')} style={styles.addPet}>
          <Text style={styles.link}>Adicionar Pet</Text>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>Quando será?</Text>
        <TouchableOpacity
          accessibilityLabel={`Data do serviço, ${date ? formatDate(date) : 'não escolhida'}`}
          accessibilityRole="button"
          onPress={() => setShowDate(true)}
          style={[styles.selectionField, errors.date ? styles.fieldInvalid : null]}
        >
          <View>
            <Text style={styles.selectionLabel}>Data</Text>
            <Text style={[styles.selectionValue, !date && styles.placeholder]}>{date ? formatDate(date) : 'Escolher data'}</Text>
          </View>
          <Icon color={theme.colors.button} name="calendar_month" size={theme.icon.medium} />
        </TouchableOpacity>
        <FieldError message={errors.date} />

        <Text style={styles.subsectionTitle}>Horário</Text>
        <View accessibilityRole="radiogroup" style={styles.timeSlots}>
          {timeSlots.map((slot) => (
            <TouchableOpacity
              accessibilityRole="radio"
              accessibilityState={{ selected: slot === time }}
              key={slot}
              onPress={() => {
                setTime(slot);
                clearError('time');
              }}
              style={[styles.timeSlot, slot === time ? styles.timeSlotSelected : null, errors.time ? styles.fieldInvalid : null]}
            >
              <Text style={[styles.timeText, slot === time ? styles.timeTextSelected : null]}>{slot}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {date && timeSlots.length === 0 ? <Text style={styles.emptyPets}>Não há horários restantes para hoje. Escolha outra data.</Text> : null}
        <FieldError message={errors.time} />

        {isVisit ? (
          <>
            <Text style={styles.subsectionTitle}>Duração da visita</Text>
            <View accessibilityRole="radiogroup" style={styles.timeSlots}>
              {VISIT_HOURS.map((hours) => (
                <TouchableOpacity
                  accessibilityLabel={`${hours} ${hours === 1 ? 'hora' : 'horas'}`}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: hours === visitHours }}
                  key={hours}
                  onPress={() => {
                    setVisitHours(hours);
                    clearError('duration');
                  }}
                  style={[styles.timeSlot, hours === visitHours ? styles.timeSlotSelected : null]}
                >
                  <Text style={[styles.timeText, hours === visitHours ? styles.timeTextSelected : null]}>{hours}h</Text>
                </TouchableOpacity>
              ))}
            </View>
            <FieldError message={errors.duration} />
          </>
        ) : null}

        <Text style={styles.sectionTitle}>Onde será?</Text>
        {/* "fora da área de atendimento": cidade ou bairro que o prestador não atende */}
        <FieldError message={errors.address} />
        {ADDRESS_FIELDS.map(({ field, label, placeholder }) => (
          <FormField
            autoCapitalize={field === 'state' ? 'characters' : 'sentences'}
            error={errors[field]}
            key={field}
            keyboardType={field === 'zipCode' ? 'number-pad' : 'default'}
            label={label}
            maxLength={field === 'state' ? 2 : field === 'zipCode' ? 9 : undefined}
            onChangeText={(value) => updateAddress(field, value)}
            placeholder={placeholder}
            value={address[field] ?? ''}
          />
        ))}

        <SwitchRow
          description="Informe os detalhes para o prestador entrar com segurança."
          onValueChange={(value) => {
            setTutorAbsent(value);
            clearError('accessInstructions');
          }}
          title="Estarei ausente"
          value={tutorAbsent}
        />
        {tutorAbsent ? (
          <FormField
            error={errors.accessInstructions}
            label="Instruções de acesso"
            multiline
            onChangeText={(value) => {
              setAccessInstructions(value);
              clearError('accessInstructions');
            }}
            placeholder="Ex.: a chave fica com a portaria"
            style={styles.multilineInput}
            value={accessInstructions}
          />
        ) : null}

        {offersMedication ? (
          <View style={styles.medicationSection}>
            <SwitchRow
              description="Este prestador administra medicamentos."
              onValueChange={(value) => {
                setNeedsMedication(value);
                clearError('medication');
              }}
              title="Precisa administrar medicamento"
              value={needsMedication}
            />
            {needsMedication ? (
              <>
                <FormField
                  label="Medicamento"
                  onChangeText={(value) => updateMedication({ type: value })}
                  placeholder="Ex.: Vermífugo"
                  value={medication.type}
                />
                <FormField
                  keyboardType="numbers-and-punctuation"
                  label="Horários"
                  onChangeText={(value) => updateMedication({ times: value })}
                  placeholder="Ex.: 08:00, 20:00"
                  value={medication.times}
                />
                <FormField
                  label="Por quanto tempo"
                  onChangeText={(value) => updateMedication({ duration: value })}
                  placeholder="Ex.: 7 dias"
                  value={medication.duration}
                />
                <FormField
                  error={errors.medication}
                  label="Como dar"
                  onChangeText={(value) => updateMedication({ method: value })}
                  placeholder="Ex.: oral, junto com a ração"
                  value={medication.method}
                />
              </>
            ) : null}
          </View>
        ) : null}

        <View style={styles.summary}>
          <Text style={styles.summaryTitle}>Resumo da solicitação</Text>
          <SummaryRow label="Serviço" value={config.title} />
          <SummaryRow label="Pet" value={selectedPetName ?? 'Escolha um pet'} />
          <SummaryRow label="Data" value={date ? formatDate(date) : 'Escolha uma data'} />
          <SummaryRow
            label="Horário"
            value={
              time
                ? isVisit && addHours(time, visitHours)
                  ? `${time} às ${addHours(time, visitHours)}`
                  : time
                : 'Escolha um horário'
            }
          />
          <SummaryRow label="Endereço" value={formatServiceAddress(address) || 'Informe o endereço'} />
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>
              {servicePrice !== null ? formatCurrency(servicePrice) : 'Indisponível'}
            </Text>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + theme.spacing.medium }]}>
        <Button loading={sending} onPress={handleSubmit} title={actionTitle} />
      </View>

      <ServiceDateModal
        onClose={() => setShowDate(false)}
        onConfirm={chooseDate}
        selectedDate={date}
        visible={showDate}
      />
      <ErrorModal
        buttonTitle="Fechar"
        message={failureMessage(failure)}
        onClose={() => setFailure(null)}
        title={failure?.kind === 'profile-incomplete' ? 'Cadastro incompleto' : 'Algo deu errado'}
        visible={failure !== null}
      />
    </View>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text numberOfLines={2} style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: theme.colors.background, flex: 1 },
  content: { paddingHorizontal: theme.spacing.page },
  loading: { gap: theme.spacing.medium, paddingHorizontal: theme.spacing.page },
  topBar: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.small, paddingVertical: theme.spacing.small },
  backButton: { alignSelf: 'flex-start', padding: theme.spacing.tiny },
  brand: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.tiny },
  brandText: { color: theme.colors.button, fontFamily: theme.fonts.bold, fontSize: theme.typography.sectionTitle },
  title: { color: theme.colors.title, fontFamily: theme.fonts.bold, fontSize: theme.typography.title, marginTop: theme.spacing.small },
  description: { color: theme.colors.text, fontFamily: theme.fonts.regular, fontSize: theme.typography.body, marginTop: theme.spacing.small },
  providerCard: { alignItems: 'center', backgroundColor: theme.colors.white, borderRadius: theme.radius.card, boxShadow: theme.shadow.soft, flexDirection: 'row', gap: theme.spacing.medium, marginTop: theme.spacing.large, padding: theme.spacing.medium },
  providerIcon: { alignItems: 'center', backgroundColor: theme.colors.selectedTint, borderRadius: theme.radius.round, height: theme.spacing.avatar, justifyContent: 'center', width: theme.spacing.avatar },
  providerTexts: { flex: 1 },
  providerName: { color: theme.colors.title, fontFamily: theme.fonts.semiBold, fontSize: theme.typography.button },
  providerLocation: { color: theme.colors.subtitle, fontFamily: theme.fonts.regular, fontSize: theme.typography.caption, marginTop: theme.spacing.tiny },
  sectionTitle: { color: theme.colors.title, fontFamily: theme.fonts.bold, fontSize: theme.typography.sectionTitle, marginBottom: theme.spacing.small, marginTop: theme.spacing.page },
  subsectionTitle: { color: theme.colors.text, fontFamily: theme.fonts.semiBold, fontSize: theme.typography.button, marginBottom: theme.spacing.small, marginTop: theme.spacing.large },
  pets: { gap: theme.spacing.large, paddingVertical: theme.spacing.tiny },
  emptyPets: { color: theme.colors.placeholder, fontFamily: theme.fonts.regular, fontSize: theme.typography.body },
  addPet: { alignSelf: 'flex-start', marginTop: theme.spacing.small },
  link: { color: theme.colors.button, fontFamily: theme.fonts.semiBold, fontSize: theme.typography.caption, textDecorationLine: 'underline' },
  selectionField: { alignItems: 'center', backgroundColor: theme.colors.white, borderColor: theme.colors.divider, borderRadius: theme.radius.input, borderWidth: 1, flexDirection: 'row', justifyContent: 'space-between', padding: theme.spacing.medium },
  selectionLabel: { color: theme.colors.subtitle, fontFamily: theme.fonts.regular, fontSize: theme.typography.caption },
  selectionValue: { color: theme.colors.title, fontFamily: theme.fonts.semiBold, fontSize: theme.typography.button, marginTop: theme.spacing.tiny },
  placeholder: { color: theme.colors.placeholder },
  fieldInvalid: { borderColor: theme.colors.error },
  timeSlots: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.small },
  timeSlot: { alignItems: 'center', backgroundColor: theme.colors.white, borderColor: theme.colors.divider, borderRadius: theme.radius.input, borderWidth: 1, minWidth: theme.spacing.calendarDay * 2, paddingHorizontal: theme.spacing.medium, paddingVertical: theme.spacing.small },
  timeSlotSelected: { backgroundColor: theme.colors.selectedTint, borderColor: theme.colors.button },
  timeText: { color: theme.colors.text, fontFamily: theme.fonts.medium, fontSize: theme.typography.body },
  timeTextSelected: { color: theme.colors.button, fontFamily: theme.fonts.semiBold },
  multilineInput: { minHeight: theme.spacing.textAreaHeight },
  medicationSection: { borderTopColor: theme.colors.divider, borderTopWidth: 1, marginTop: theme.spacing.page, paddingTop: theme.spacing.large },
  summary: { backgroundColor: theme.colors.white, borderRadius: theme.radius.card, boxShadow: theme.shadow.soft, gap: theme.spacing.small, marginTop: theme.spacing.page, padding: theme.spacing.large },
  summaryTitle: { color: theme.colors.title, fontFamily: theme.fonts.bold, fontSize: theme.typography.sectionTitle, marginBottom: theme.spacing.small },
  summaryRow: { flexDirection: 'row', gap: theme.spacing.medium, justifyContent: 'space-between' },
  summaryLabel: { color: theme.colors.subtitle, fontFamily: theme.fonts.regular, fontSize: theme.typography.caption },
  summaryValue: { color: theme.colors.title, flex: 1, fontFamily: theme.fonts.semiBold, fontSize: theme.typography.body, textAlign: 'right' },
  totalRow: { alignItems: 'center', borderTopColor: theme.colors.divider, borderTopWidth: 1, flexDirection: 'row', justifyContent: 'space-between', marginTop: theme.spacing.small, paddingTop: theme.spacing.medium },
  totalLabel: { color: theme.colors.title, fontFamily: theme.fonts.bold, fontSize: theme.typography.filterTitle },
  totalValue: { color: theme.colors.button, fontFamily: theme.fonts.bold, fontSize: theme.typography.filterTitle },
  footer: { backgroundColor: theme.colors.white, borderTopLeftRadius: theme.radius.card, borderTopRightRadius: theme.radius.card, bottom: 0, boxShadow: theme.shadow.bar, left: 0, paddingHorizontal: theme.spacing.page, paddingTop: theme.spacing.small, position: 'absolute', right: 0 },
  message: { justifyContent: 'center', padding: theme.spacing.page },
  messageTitle: { color: theme.colors.title, fontFamily: theme.fonts.bold, fontSize: theme.typography.sectionTitle, textAlign: 'center' },
  messageText: { color: theme.colors.text, fontFamily: theme.fonts.regular, fontSize: theme.typography.body, marginTop: theme.spacing.small, textAlign: 'center' },
  messageLink: { alignSelf: 'center', marginTop: theme.spacing.large },
});
