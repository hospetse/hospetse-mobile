import axios from 'axios';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { ErrorModal } from '../../components/ErrorModal';
import { FormField } from '../../components/FormField';
import { Icon } from '../../components/Icon';
import { theme } from '../../constants/theme';
import { useSession } from '../../context/SessionContext';
import { getCurrentUser } from '../../services/users';
import { updateTutorProfile } from '../../services/tutorProfile';
import { maskBirthDate, parseBirthDate } from '../../utils/birthDate';
import { formatCpfCnpj } from '../../utils/cpfCnpj';
import { formatPhone } from '../../utils/formatPhone';
import { formatZipCode } from '../../utils/formatZipCode';
import {
  hasTutorProfileErrors,
  TutorProfileFormErrors,
  TutorProfileFormValues,
  validateTutorProfile,
} from '../../utils/validateTutorProfile';

type ServerDetail = { field?: string; message?: string };

const EMPTY_VALUES: TutorProfileFormValues = {
  cpf: '',
  birthDate: '',
  phone: '',
  emergencyName: '',
  emergencyPhone: '',
  zipCode: '',
  street: '',
  number: '',
  complement: '',
  neighborhood: '',
  city: '',
  state: '',
};

function serverErrors(error: unknown): TutorProfileFormErrors {
  if (!axios.isAxiosError(error)) return {};
  const details = (error.response?.data as { details?: ServerDetail[] } | undefined)?.details;
  if (!Array.isArray(details)) return {};
  const errors: TutorProfileFormErrors = {};
  details.forEach((detail) => {
    const field = detail.field;
    const message = detail.message || 'Confira este campo.';
    const mapped: Partial<Record<string, keyof TutorProfileFormValues>> = {
      cpf: 'cpf',
      birthDate: 'birthDate',
      phone: 'phone',
      'emergencyContact.name': 'emergencyName',
      'emergencyContact.phone': 'emergencyPhone',
      'address.zipCode': 'zipCode',
      'address.street': 'street',
      'address.number': 'number',
      'address.complement': 'complement',
      'address.neighborhood': 'neighborhood',
      'address.city': 'city',
      'address.state': 'state',
    };
    const key = field ? mapped[field] : undefined;
    if (key) errors[key] = message;
  });
  return errors;
}

export default function EditProfileScreen() {
  const { currentUser, saveCurrentUser } = useSession();
  const isProfileIncomplete = currentUser?.profile.status === 'incomplete';
  const [values, setValues] = useState<TutorProfileFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<TutorProfileFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');
  const [errorVisible, setErrorVisible] = useState(false);

  const lockedIdentity = currentUser?.profile.status === 'complete';

  useEffect(() => {
    if (currentUser && !isProfileIncomplete) {
      router.replace('/perfil');
    }
  }, [currentUser, isProfileIncomplete]);

  function update(changes: Partial<TutorProfileFormValues>) {
    setValues((current) => ({ ...current, ...changes }));
    setErrors((current) => {
      const next = { ...current };
      Object.keys(changes).forEach((field) => delete next[field as keyof TutorProfileFormValues]);
      return next;
    });
  }

  async function handleSave() {
    const birthDate = parseBirthDate(values.birthDate);
    const nextErrors = validateTutorProfile(values);
    setErrors(nextErrors);
    if (!birthDate || hasTutorProfileErrors(nextErrors)) return;

    setSaving(true);
    setServerError('');
    try {
      await updateTutorProfile({
        cpf: values.cpf.replace(/\D/g, ''),
        birthDate,
        phone: values.phone.replace(/\D/g, ''),
        emergencyContact: {
          name: values.emergencyName.trim(),
          phone: values.emergencyPhone.replace(/\D/g, ''),
        },
        address: {
          zipCode: values.zipCode.replace(/\D/g, ''),
          street: values.street.trim(),
          number: values.number.trim(),
          complement: values.complement.trim() || null,
          neighborhood: values.neighborhood.trim(),
          city: values.city.trim(),
          state: values.state.trim().toUpperCase(),
        },
      });
      const refreshedUser = await getCurrentUser();
      saveCurrentUser(refreshedUser);
    } catch (error) {
      const fields = serverErrors(error);
      if (Object.keys(fields).length > 0) {
        setErrors(fields);
      } else {
        setServerError('Não foi possível salvar seu perfil. Verifique sua conexão e tente novamente.');
        setErrorVisible(true);
      }
    } finally {
      setSaving(false);
    }
  }

  const userName = currentUser?.user.name ?? '';
  const userEmail = currentUser?.user.email ?? '';

  if (currentUser && !isProfileIncomplete) {
    return null;
  }

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? theme.spacing.small : 0}
        style={styles.keyboard}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity accessibilityLabel="Voltar" accessibilityRole="button" onPress={() => router.back()} style={styles.backButton}>
            <Icon color={theme.colors.title} name="arrow_back" size={theme.icon.large} />
          </TouchableOpacity>
          <View style={styles.headerText}>
            <Text accessibilityRole="header" style={styles.title}>Completar perfil</Text>
            <Text style={styles.subtitle}>Preencha seus dados para poder contratar serviços.</Text>
          </View>
        </View>

        <View style={styles.notice}>
          <Icon color={theme.colors.subtitle} name="verified_user" size={theme.icon.medium} />
          <Text style={styles.noticeText}>Nome e e-mail pertencem à conta e não podem ser alterados nesta tela. Preencha todos os dados obrigatórios para concluir seu perfil.</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Dados da conta</Text>
          <FormField label="Nome completo" readOnly value={userName} />
          <FormField label="E-mail" readOnly keyboardType="email-address" value={userEmail} />
          <FormField
            label="CPF"
            readOnly={lockedIdentity}
            value={values.cpf}
            placeholder="000.000.000-00"
            keyboardType="number-pad"
            error={errors.cpf}
            onChangeText={(cpf) => update({ cpf: formatCpfCnpj(cpf) })}
          />
          <FormField
            label="Data de nascimento"
            readOnly={lockedIdentity}
            value={values.birthDate}
            placeholder="DD/MM/AAAA"
            keyboardType="number-pad"
            maxLength={10}
            error={errors.birthDate}
            onChangeText={(birthDate) => update({ birthDate: maskBirthDate(birthDate) })}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Contato</Text>
          <FormField label="Telefone" value={values.phone} placeholder="(44) 99999-9999" keyboardType="phone-pad" error={errors.phone} onChangeText={(phone) => update({ phone: formatPhone(phone) })} />
          <Text style={styles.groupLabel}>Contato de emergência</Text>
          <FormField label="Nome" value={values.emergencyName} error={errors.emergencyName} onChangeText={(emergencyName) => update({ emergencyName })} />
          <FormField label="Telefone" value={values.emergencyPhone} placeholder="(44) 99999-9999" keyboardType="phone-pad" error={errors.emergencyPhone} onChangeText={(emergencyPhone) => update({ emergencyPhone: formatPhone(emergencyPhone) })} />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Endereço</Text>
          <FormField label="CEP" value={values.zipCode} placeholder="00000-000" keyboardType="number-pad" error={errors.zipCode} onChangeText={(zipCode) => update({ zipCode: formatZipCode(zipCode) })} />
          <FormField label="Rua" value={values.street} error={errors.street} onChangeText={(street) => update({ street })} />
          <View style={styles.row}>
            <View style={styles.half}><FormField label="Número" value={values.number} error={errors.number} onChangeText={(number) => update({ number })} /></View>
            <View style={styles.half}><FormField label="UF" value={values.state} maxLength={2} autoCapitalize="characters" error={errors.state} onChangeText={(state) => update({ state: state.toUpperCase() })} /></View>
          </View>
          <FormField label="Complemento" labelHint="(opcional)" value={values.complement} error={errors.complement} onChangeText={(complement) => update({ complement })} />
          <FormField label="Bairro" value={values.neighborhood} error={errors.neighborhood} onChangeText={(neighborhood) => update({ neighborhood })} />
          <FormField label="Cidade" value={values.city} error={errors.city} onChangeText={(city) => update({ city })} />
        </View>

        <Button loading={saving} onPress={handleSave} title={saving ? 'Salvando...' : 'Salvar alterações'} />
        </ScrollView>
      </KeyboardAvoidingView>
      <ErrorModal message={serverError} onClose={() => setErrorVisible(false)} title="Não foi possível salvar" visible={errorVisible} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: theme.colors.background, flex: 1 },
  keyboard: { flex: 1 },
  content: { gap: theme.spacing.large, padding: theme.spacing.page, paddingBottom: theme.spacing.page * 2 },
  header: { alignItems: 'flex-start', flexDirection: 'row', gap: theme.spacing.medium },
  backButton: { alignItems: 'center', height: theme.spacing.bell, justifyContent: 'center', width: theme.spacing.bell },
  headerText: { flex: 1 },
  title: { color: theme.colors.title, fontFamily: theme.fonts.bold, fontSize: theme.typography.sectionTitle },
  subtitle: { color: theme.colors.subtitle, fontFamily: theme.fonts.regular, fontSize: theme.typography.body, marginTop: theme.spacing.tiny },
  notice: { alignItems: 'center', backgroundColor: theme.colors.selectedTint, borderRadius: theme.radius.card, flexDirection: 'row', gap: theme.spacing.small, padding: theme.spacing.medium },
  noticeText: { color: theme.colors.subtitle, flex: 1, fontFamily: theme.fonts.regular, fontSize: theme.typography.caption },
  card: { backgroundColor: theme.colors.white, borderRadius: theme.radius.card, boxShadow: theme.shadow.soft, gap: theme.spacing.medium, padding: theme.spacing.large },
  sectionTitle: { color: theme.colors.title, fontFamily: theme.fonts.bold, fontSize: theme.typography.modalTitle },
  groupLabel: { color: theme.colors.subtitle, fontFamily: theme.fonts.semiBold, fontSize: theme.typography.button },
  row: { flexDirection: 'row', gap: theme.spacing.medium },
  half: { flex: 1 },
});
