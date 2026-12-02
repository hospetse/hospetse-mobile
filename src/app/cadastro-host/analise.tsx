import { Redirect, router, Stack, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, BackHandler, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../../components/Button';
import { Icon, IconName } from '../../components/Icon';
import { StatusPill } from '../../components/StatusPill';
import { isCareKind, PROVIDER_LABELS, ProviderKind } from '../../constants/hostRegistration';
import { theme } from '../../constants/theme';
import { useHostRegistration } from '../../context/HostRegistrationContext';
import { useHostProfile } from '../../hooks/useHostProfile';
import type { HostValidationStatus } from '../../services/host-registration';

// O que acontece depois do envio, segundo os documentos do produto (HPET10 e HPET20b)
function nextSteps(kind: ProviderKind): string[] {
  return [
    'Seu perfil só aparece nas buscas depois da aprovação.',
    isCareKind(kind)
      ? 'Você só recebe solicitações de visita ou passeio depois da aprovação.'
      : 'Você só recebe solicitações de reserva depois da aprovação.',
    'Se o cadastro for rejeitado, você recebe um aviso com o motivo.',
  ];
}

type StatusView = {
  icon: IconName;
  title: string;
  subtitle: string;
  pill: string;
  pillColor: string;
  pillBackground: string;
  showNextSteps: boolean;
};

// Texto e cores de cada situação do cadastro. Recém-enviado e em análise são a mesma: pendente.
// O papel no texto vem do tipo do cadastro (Anfitrião, Pet Sitter ou Pet Walker)
function statusViews(kind: ProviderKind): Record<Exclude<HostValidationStatus, 'draft'>, StatusView> {
  const role = PROVIDER_LABELS[kind];
  return {
    pending: {
      icon: 'hourglass_top',
      title: 'Cadastro enviado para análise',
      subtitle: isCareKind(kind)
        ? `Recebemos o seu cadastro de ${role}. Nossa equipe vai analisar os seus dados e documentos.`
        : `Recebemos o seu cadastro de ${role}. Nossa equipe vai analisar os dados e as fotos do seu espaço.`,
      pill: 'Pendente de validação',
      pillColor: theme.colors.subtitle,
      pillBackground: theme.colors.selectedTint,
      showNextSteps: true,
    },
    approved: {
      icon: 'check',
      title: 'Cadastro aprovado',
      subtitle: `Seu cadastro de ${role} foi aprovado.`,
      pill: 'Aprovado',
      pillColor: theme.colors.green,
      pillBackground: theme.colors.greenTint,
      showNextSteps: false,
    },
    rejected: {
      icon: 'close',
      title: 'Cadastro não aprovado',
      subtitle: `Seu cadastro de ${role} não foi aprovado.`,
      pill: 'Não aprovado',
      pillColor: theme.colors.error,
      pillBackground: theme.colors.iconBackground,
      showNextSteps: false,
    },
  };
}

export default function HostUnderReviewScreen() {
  const { reset } = useHostRegistration();
  const { state, retry } = useHostProfile();

  // O cadastro já foi enviado: sair da tela apaga o que ficou em memória
  const goToProfile = useCallback(() => {
    reset();
    router.dismissTo('/perfil');
  }, [reset]);

  function goToHome() {
    reset();
    router.dismissTo('/home');
  }

  // Cadastro aprovado: o painel abre por cima do Perfil, e o voltar do painel cai no Perfil
  function openHostPanel() {
    reset();
    router.dismissTo('/perfil');
    router.push('/anfitriao');
  }

  // O botão voltar do Android leva ao Perfil, em vez de reabrir as etapas do cadastro
  useFocusEffect(useCallback(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      goToProfile();
      return true;
    });
    return () => subscription.remove();
  }, [goToProfile]));

  if (state.status === 'signed-out') return <Redirect href="/" />;
  if (state.status !== 'ready') {
    return (
      <SafeAreaView style={styles.screen}>
        <Stack.Screen options={{ gestureEnabled: false }} />
        <View style={styles.content}>
          {state.status === 'loading' ? (
            <ActivityIndicator accessibilityLabel="Consultando cadastro de prestador" color={theme.colors.button} />
          ) : (
            <>
              <Text style={styles.subtitle}>Não foi possível consultar o seu cadastro.</Text>
              <Button onPress={retry} title="Tentar novamente" />
              <Button onPress={goToProfile} title="Voltar ao Perfil" />
            </>
          )}
        </View>
      </SafeAreaView>
    );
  }
  const { profile } = state;
  if (!profile || profile.validationStatus === 'draft') return <Redirect href="/perfil" />;
  const kind: ProviderKind = isCareKind(profile.providerType) ? profile.providerType : 'hotel';
  const view = statusViews(kind)[profile.validationStatus];
  // O painel é do Anfitrião: cuidador aprovado volta ao Perfil
  const isApproved = profile.validationStatus === 'approved' && kind === 'hotel';

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <Stack.Screen options={{ gestureEnabled: false }} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.halo}>
          <View style={styles.circle}>
            <Icon color={theme.colors.white} name={view.icon} size={theme.icon.huge} />
          </View>
        </View>
        <Text accessibilityRole="header" style={styles.title}>
          {view.title}
        </Text>
        <Text style={styles.subtitle}>{view.subtitle}</Text>
        {profile.validationStatus === 'rejected' && profile.rejectionReason ? (
          <Text style={styles.subtitle}>{profile.rejectionReason}</Text>
        ) : null}

        <View style={styles.card}>
          <StatusPill
            backgroundColor={view.pillBackground}
            color={view.pillColor}
            label={view.pill}
          />
          {view.showNextSteps
            ? nextSteps(kind).map((step) => (
                <View key={step} style={styles.stepRow}>
                  <Icon color={theme.colors.button} name="check_circle" size={theme.icon.medium} />
                  <Text style={styles.stepText}>{step}</Text>
                </View>
              ))
            : null}
        </View>

        {isApproved ? (
          <>
            <Button onPress={openHostPanel} title="Abrir painel do Anfitrião" />
            <TouchableOpacity
              accessibilityRole="button"
              onPress={goToProfile}
              style={styles.homeLink}
            >
              <Text style={styles.homeLinkText}>Voltar ao Perfil</Text>
            </TouchableOpacity>
          </>
        ) : (
          <Button onPress={goToProfile} title="Voltar ao Perfil" />
        )}
        <TouchableOpacity accessibilityRole="button" onPress={goToHome} style={styles.homeLink}>
          <Text style={styles.homeLinkText}>Ir para o Início</Text>
        </TouchableOpacity>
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
    alignItems: 'stretch',
    flexGrow: 1,
    justifyContent: 'center',
    padding: theme.spacing.page,
  },
  halo: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: theme.colors.rangeFill,
    borderRadius: theme.radius.round,
    padding: theme.spacing.medium,
  },
  circle: {
    alignItems: 'center',
    backgroundColor: theme.colors.button,
    borderRadius: theme.radius.round,
    height: theme.spacing.successCircle,
    justifyContent: 'center',
    width: theme.spacing.successCircle,
  },
  title: {
    color: theme.colors.title,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.title,
    marginTop: theme.spacing.large,
    textAlign: 'center',
  },
  subtitle: {
    color: theme.colors.text,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.body,
    marginTop: theme.spacing.small,
    textAlign: 'center',
  },
  card: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.card,
    boxShadow: theme.shadow.card,
    gap: theme.spacing.medium,
    marginTop: theme.spacing.page,
    padding: theme.spacing.large,
  },
  stepRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: theme.spacing.small,
  },
  stepText: {
    color: theme.colors.text,
    flex: 1,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.body,
  },
  homeLink: {
    alignSelf: 'center',
    marginTop: theme.spacing.large,
  },
  homeLinkText: {
    color: theme.colors.button,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.typography.button,
  },
});
