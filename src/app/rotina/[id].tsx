import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { ErrorModal } from '../../components/ErrorModal';
import { FormField } from '../../components/FormField';
import { Icon } from '../../components/Icon';
import { RoutineRecordCard } from '../../components/RoutineRecordCard';
import { TimeField } from '../../components/TimeField';
import { OptionCard } from '../../components/OptionCard';
import { theme } from '../../constants/theme';
import { HostStay, listInProgressHostStays } from '../../services/hostReservations';
import {
  createRoutineRecord,
  listRoutineItems,
  RoutineItem,
  routineErrorMessage,
  routineServerDetails,
} from '../../services/hostRoutine';
import { todayRecords } from '../../utils/routineRecords';
import {
  EMPTY_ROUTINE,
  RoutineField,
  RoutineFormErrors,
  RoutineFormValues,
  routineFieldErrors,
  toRoutineBody,
  validateRoutine,
} from '../../utils/validateRoutine';

type LoadState = 'loading' | 'ready' | 'not-found' | 'error';

const LOAD_ERROR = 'Não foi possível carregar a rotina. Volte e tente de novo.';

// Registro da rotina diária pelo Host na hospedagem em andamento (HSP-PBI-050-TSK-02 #540)
export default function RoutineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [stay, setStay] = useState<HostStay | null>(null);
  const [items, setItems] = useState<RoutineItem[]>([]);
  const [state, setState] = useState<LoadState>('loading');
  const [values, setValues] = useState<RoutineFormValues>(EMPTY_ROUTINE);
  const [errors, setErrors] = useState<RoutineFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    let active = true;
    // A hospedagem vem da lista de em andamento: ela traz o check-in e os medicamentos da solicitação
    Promise.all([listInProgressHostStays(), listRoutineItems(id)])
      .then(([stays, routine]) => {
        if (!active) return;
        const current = stays.find((item) => item.id === id) ?? null;
        setStay(current);
        setItems(routine);
        setState(current ? 'ready' : 'not-found');
      })
      .catch(() => {
        if (active) setState('error');
      });
    return () => {
      active = false;
    };
  }, [id]);

  const medicationRequired = Boolean(stay?.medications);

  function change(field: keyof RoutineFormValues, value: string | boolean) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setSavedMessage('');
  }

  async function save() {
    if (!stay) return;
    const now = new Date();
    const found = validateRoutine(values, { medicationRequired, checkedInAt: stay.checkedInAt ?? stay.startDate }, now);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setSaving(true);
    try {
      const result = await createRoutineRecord(stay.id, toRoutineBody(values, medicationRequired, now));
      setItems((current) => [...current, ...result.items]);
      setValues(EMPTY_ROUTINE);
      setSavedMessage('Rotina registrada.');
    } catch (requestError) {
      const fieldErrors = routineFieldErrors(routineServerDetails(requestError));
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors);
      else setServerError(routineErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  function textField(field: RoutineField & keyof RoutineFormValues, label: string, placeholder: string) {
    return (
      <FormField
        error={errors[field]}
        label={label}
        multiline
        onChangeText={(value) => change(field, value)}
        placeholder={placeholder}
        style={styles.multilineInput}
        value={values[field] as string}
      />
    );
  }

  // Pergunta de sim ou não; o campo de texto só aparece no Sim
  function yesNo(field: 'hadWalk' | 'hadBath', question: string) {
    return (
      <View accessibilityLabel={question} accessibilityRole="radiogroup" style={styles.question}>
        <Text style={styles.questionText}>{question}</Text>
        <View style={styles.options}>
          <OptionCard label="Sim" onPress={() => change(field, true)} selected={values[field]} />
          <OptionCard label="Não" onPress={() => change(field, false)} selected={!values[field]} />
        </View>
      </View>
    );
  }

  const records = todayRecords(items);

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <TouchableOpacity accessibilityLabel="Voltar" accessibilityRole="button" onPress={() => router.back()} style={styles.backButton}>
              <Icon color={theme.colors.title} name="arrow_back" size={theme.icon.large} />
            </TouchableOpacity>
            <Text accessibilityRole="header" style={styles.title}>
              Rotina do dia
            </Text>
          </View>
          {state === 'loading' ? null : state === 'error' ? (
            <Text style={styles.messageText}>{LOAD_ERROR}</Text>
          ) : state === 'not-found' || !stay ? (
            <Text style={styles.messageText}>Esta hospedagem não está mais em andamento.</Text>
          ) : (
            <>
              <Text style={styles.subtitle}>{stay.pet.name}</Text>
              {savedMessage ? (
                <View accessibilityRole="alert" style={styles.success}>
                  <Text style={styles.successText}>{savedMessage}</Text>
                </View>
              ) : null}
              {textField('activities', 'Atividades', 'Ex.: brincou no quintal e dormiu à tarde')}
              {textField('feeding', 'Alimentação', 'Ex.: comeu toda a ração do almoço')}
              {textField('behavior', 'Comportamento', 'Ex.: calmo e brincalhão')}
              {yesNo('hadWalk', 'Teve passeio?')}
              {values.hadWalk ? textField('walk', 'Passeio', 'Ex.: 30 minutos no parque') : null}
              {yesNo('hadBath', 'Teve banho?')}
              {values.hadBath ? textField('bath', 'Banho', 'Ex.: banho com o xampu enviado pelo Tutor') : null}
              {medicationRequired ? (
                <View style={styles.medication}>
                  <Text style={styles.sectionTitle}>Medicação</Text>
                  <Text style={styles.hint}>Medicamentos informados pelo Tutor: {stay.medications}</Text>
                  {textField('medicationDescription', 'Medicamento e dose', 'Ex.: 1 comprimido de vermífugo')}
                  <TimeField
                    error={errors.medicationTime}
                    label="Hora em que foi dado"
                    onChange={(value) => change('medicationTime', value)}
                    value={values.medicationTime}
                  />
                </View>
              ) : null}
              <Button loading={saving} onPress={save} title="Salvar rotina" />
              <Text style={styles.sectionTitle}>Registros de hoje</Text>
              {records.length === 0 ? (
                <Text style={styles.messageText}>Nenhum registro hoje.</Text>
              ) : (
                records.map((record) => <RoutineRecordCard key={record.registeredAt} record={record} />)
              )}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
      <ErrorModal
        message={serverError}
        onClose={() => setServerError('')}
        title="Rotina não salva"
        visible={serverError !== ''}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: theme.colors.background,
    flex: 1,
  },
  content: {
    gap: theme.spacing.medium,
    paddingBottom: theme.spacing.page * 2,
    paddingHorizontal: theme.spacing.page,
    paddingTop: theme.spacing.page,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.spacing.medium,
  },
  backButton: {
    alignItems: 'center',
    height: theme.spacing.bell,
    justifyContent: 'center',
    width: theme.spacing.bell,
  },
  title: {
    color: theme.colors.title,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.title,
  },
  subtitle: {
    color: theme.colors.subtitle,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.typography.button,
  },
  sectionTitle: {
    color: theme.colors.title,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.sectionTitle,
    marginTop: theme.spacing.small,
  },
  hint: {
    color: theme.colors.textMuted,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.caption,
  },
  medication: {
    borderTopColor: theme.colors.divider,
    borderTopWidth: 1,
    gap: theme.spacing.medium,
    paddingTop: theme.spacing.medium,
  },
  // Começa com a altura de um campo comum e cresce conforme o texto
  multilineInput: {
    paddingVertical: theme.spacing.small,
    textAlignVertical: 'top',
  },
  question: {
    gap: theme.spacing.small,
  },
  questionText: {
    color: theme.colors.title,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.typography.caption,
  },
  options: {
    flexDirection: 'row',
    gap: theme.spacing.small,
  },
  messageText: {
    color: theme.colors.text,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.body,
    textAlign: 'center',
  },
  success: {
    backgroundColor: theme.colors.greenTint,
    borderRadius: theme.radius.badge,
    padding: theme.spacing.medium,
  },
  successText: {
    color: theme.colors.green,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.typography.body,
  },
});
