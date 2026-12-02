import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../../components/Button';
import { FieldError } from '../../components/FieldError';
import { HostFormHeader } from '../../components/HostFormHeader';
import { OptionCard } from '../../components/OptionCard';
import { CARE_KIND_OPTIONS, CareKind } from '../../constants/hostRegistration';
import { theme } from '../../constants/theme';
import { useHostRegistration } from '../../context/HostRegistrationContext';

// Início do cadastro de cuidador (#635): o usuário escolhe ser Pet Sitter ou Pet Walker.
// Depois do primeiro rascunho o back-end não deixa trocar o tipo, então a escolha vem antes do formulário.
// As etapas seguintes são as mesmas do cadastro do Host (/cadastro-host), que lê o tipo do contexto
export default function CareKindScreen() {
  const { data, update } = useHostRegistration();
  const [kind, setKind] = useState<CareKind | null>(
    data.providerType === 'hotel' ? null : data.providerType,
  );
  const [error, setError] = useState<string | undefined>();

  function choose(next: CareKind) {
    setKind(next);
    setError(undefined);
  }

  function handleNext() {
    if (!kind) {
      setError('Escolha Pet Sitter ou Pet Walker.');
      return;
    }
    update({ providerType: kind });
    router.push('/cadastro-host');
  }

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <HostFormHeader
          onBack={() => router.back()}
          subtitle="Escolha o serviço que você quer oferecer. Depois de salvar o cadastro, o tipo não muda."
          title="Seja um cuidador"
        />

        <Text style={styles.sectionTitle}>Como você quer cuidar dos pets?</Text>
        <View accessibilityRole="radiogroup" style={styles.optionsRow}>
          {CARE_KIND_OPTIONS.map((item) => (
            <OptionCard
              hint={item.hint}
              key={item.value}
              label={item.label}
              onPress={() => choose(item.value)}
              selected={kind === item.value}
            />
          ))}
        </View>
        <FieldError message={error} />

        <View style={styles.button}>
          <Button onPress={handleNext} title="Continuar" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: theme.colors.background,
    flex: 1,
  },
  content: {
    padding: theme.spacing.page,
  },
  sectionTitle: {
    color: theme.colors.title,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.label,
    marginBottom: theme.spacing.medium,
    marginTop: theme.spacing.section,
  },
  optionsRow: {
    flexDirection: 'row',
    gap: theme.spacing.medium,
  },
  button: {
    marginTop: theme.spacing.section,
  },
});
