import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../../components/Button';
import { ErrorModal } from '../../components/ErrorModal';
import { FormField } from '../../components/FormField';
import { OutlineButton } from '../../components/OutlineButton';
import { theme } from '../../constants/theme';
import { hostRoutineErrorMessage, registerHostRoutine } from '../../services/hostReservations';
import { buildRoutinePayload, RoutineErrors, RoutineValues, validateRoutine } from '../../utils/hostRoutine';

const EMPTY_VALUES: RoutineValues = {
  activities: '',
  feeding: '',
  behavior: '',
  walk: '',
  bath: '',
  medicationDescription: '',
  medicationTime: '',
};

// Registro da rotina do dia de uma hospedagem em andamento (#539). Recebe só o id da hospedagem,
// o nome do pet e se há medicação, que são valores leves.
export default function HostRoutineScreen() {
  const { id, petName, medications } = useLocalSearchParams<{ id: string; petName?: string; medications?: string }>();
  const hasMedication = medications === '1';
  const [values, setValues] = useState<RoutineValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<RoutineErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  function update(field: keyof RoutineValues, text: string) {
    setValues((current) => ({ ...current, [field]: text }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSave() {
    if (saving) {
      return;
    }
    const found = validateRoutine(values, hasMedication);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }
    setSaving(true);
    try {
      await registerHostRoutine(id, buildRoutinePayload(values, hasMedication));
      // Volta para a lista de hospedagens, que mostra a confirmação com o nome do pet
      router.replace({ pathname: '/hospedagem-ativa', params: { rotina: 'salva', pet: petName ?? '' } });
    } catch (requestError) {
      setSaveError(hostRoutineErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <OutlineButton onPress={() => router.back()} title="Voltar" />
        <Text accessibilityRole="header" style={styles.title}>
          Registrar rotina
        </Text>
        <Text style={styles.subtitle}>Rotina de hoje{petName ? ` de ${petName}` : ''}</Text>

        <View style={styles.form}>
          <FormField
            error={errors.activities}
            label="Atividades do dia"
            multiline
            onChangeText={(text) => update('activities', text)}
            value={values.activities}
          />
          <FormField
            error={errors.feeding}
            label="Alimentação"
            onChangeText={(text) => update('feeding', text)}
            value={values.feeding}
          />
          <FormField
            error={errors.behavior}
            label="Comportamento"
            onChangeText={(text) => update('behavior', text)}
            value={values.behavior}
          />
          <FormField
            label="Passeio"
            labelHint="(Opcional)"
            onChangeText={(text) => update('walk', text)}
            value={values.walk}
          />
          <FormField
            label="Banho"
            labelHint="(Opcional)"
            onChangeText={(text) => update('bath', text)}
            value={values.bath}
          />
          {hasMedication ? (
            <>
              <FormField
                error={errors.medicationDescription}
                label="Medicação dada"
                onChangeText={(text) => update('medicationDescription', text)}
                value={values.medicationDescription}
              />
              <FormField
                error={errors.medicationTime}
                label="Horário da medicação"
                onChangeText={(text) => update('medicationTime', text)}
                placeholder="00:00"
                value={values.medicationTime}
              />
            </>
          ) : null}
        </View>

        <Button loading={saving} onPress={handleSave} title="Salvar rotina" />
      </ScrollView>
      <ErrorModal
        message={saveError}
        onClose={() => setSaveError('')}
        title="Rotina não salva"
        visible={saveError !== ''}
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
  title: {
    color: theme.colors.title,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.title,
  },
  subtitle: {
    color: theme.colors.subtitle,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.body,
  },
  form: {
    gap: theme.spacing.small,
  },
});
