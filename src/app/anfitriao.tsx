import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { Icon, IconName } from '../components/Icon';
import { ProfileMenuItem } from '../components/ProfileMenuItem';
import { StatusPill } from '../components/StatusPill';
import { theme } from '../constants/theme';
import { useSession } from '../context/SessionContext';
import { useHostProfile } from '../hooks/useHostProfile';
import { getAvailableHostBalance } from '../services/hostBalance';
import { formatCurrency } from '../utils/money';

type PanelItem = {
  key: string;
  icon: IconName;
  iconBackground: string;
  iconColor: string;
  title: string;
  // Rota da tela, quando ela já existe. Sem rota, o acesso ainda não faz nada
  route?: '/reservas' | '/hospedagem-ativa' | '/agenda-host';
};

// As funções do Anfitrião, na ordem de uso do dia a dia. Vêm dos casos de uso do módulo Host:
// solicitações (HPET12, HPET12a), hospedagem ativa (HPET12b, HPET12c, HPET12d), agenda (HPET11),
// preços (HPET11a), financeiro e repasse (HPET12e, HPET12f), Assistente de IA (HPET06b, HPET06c)
// e perfil (HPET10a, HPET10b)
const PANEL_ITEMS: PanelItem[] = [
  {
    key: 'solicitacoes',
    icon: 'inbox',
    iconBackground: theme.colors.selectedTint,
    iconColor: theme.colors.button,
    title: 'Solicitações de reserva',
    // Lista real das solicitações pendentes (#486 e #492)
    route: '/reservas',
  },
  {
    key: 'hospedagem',
    icon: 'pets',
    iconBackground: theme.colors.greenTint,
    iconColor: theme.colors.green,
    title: 'Hospedagem ativa',
    // Check-out das hospedagens em andamento (#546)
    route: '/hospedagem-ativa',
  },
  {
    key: 'agenda',
    icon: 'calendar_month',
    iconBackground: theme.colors.blueTint,
    iconColor: theme.colors.blue,
    title: 'Agenda',
    route: '/agenda-host',
  },
  {
    key: 'precos',
    icon: 'sell',
    iconBackground: theme.colors.yellowTint,
    iconColor: theme.colors.yellow,
    title: 'Preços e serviços',
  },
  {
    key: 'financeiro',
    icon: 'payments',
    iconBackground: theme.colors.purpleTint,
    iconColor: theme.colors.purple,
    title: 'Financeiro e repasse',
  },
  {
    key: 'assistente',
    icon: 'smart_toy',
    iconBackground: theme.colors.iconBackground,
    iconColor: theme.colors.icon,
    title: 'Assistente de IA e conversas',
  },
  {
    key: 'perfil',
    icon: 'home_work',
    iconBackground: theme.colors.selectedTint,
    iconColor: theme.colors.button,
    title: 'Perfil do Anfitrião',
  },
];

function HostBalanceCard() {
  const [balance, setBalance] = useState<number | 'error' | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getAvailableHostBalance()
      .then((amount) => {
        if (active) setBalance(amount);
      })
      .catch(() => {
        if (active) setBalance('error');
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  function retryBalance() {
    setBalance(null);
    setAttempt((current) => current + 1);
  }

  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>Saldo disponível</Text>
      {balance === null && <ActivityIndicator accessibilityLabel="Consultando saldo" color={theme.colors.button} />}
      {balance === 'error' && (
        <>
          <Text style={styles.statLabel}>Não foi possível consultar o saldo.</Text>
          <Button onPress={retryBalance} title="Tentar novamente" />
        </>
      )}
      {typeof balance === 'number' && <Text style={styles.statValue}>{formatCurrency(balance)}</Text>}
    </View>
  );
}

export default function HostPanelScreen() {
  const { currentUser } = useSession();
  const { state, retry } = useHostProfile();
  const firstName = currentUser?.user?.name?.split(' ')[0] ?? 'Anfitrião';

  if (state.status === 'signed-out') return <Redirect href="/" />;
  if (state.status !== 'ready') {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.content}>
          {state.status === 'loading' ? (
            <ActivityIndicator accessibilityLabel="Consultando cadastro de anfitrião" color={theme.colors.button} />
          ) : (
            <>
              <Text style={styles.welcomeText}>Não foi possível consultar o cadastro de anfitrião.</Text>
              <Button onPress={retry} title="Tentar novamente" />
              <Button onPress={() => router.dismissTo('/perfil')} title="Voltar ao Perfil" />
            </>
          )}
        </View>
      </SafeAreaView>
    );
  }
  // O painel é do Host: cuidador (Pet Sitter ou Pet Walker) volta ao Perfil
  if (!state.profile || state.profile.validationStatus === 'draft' || state.profile.providerType !== 'hotel') {
    return <Redirect href="/perfil" />;
  }
  if (state.profile.validationStatus !== 'approved') return <Redirect href="/cadastro-host/analise" />;

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerTitle}>
            <View style={styles.logoBox}>
              <Icon color={theme.colors.button} name="home_work" size={theme.icon.large} />
            </View>
            <View>
              <Text accessibilityRole="header" style={styles.pageTitle}>
                Painel do Anfitrião
              </Text>
              <Text style={styles.greeting}>Olá, {firstName}</Text>
            </View>
          </View>
          <TouchableOpacity
            accessibilityLabel="Notificações"
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/notificacoes', params: { role: 'host' } })}
            style={styles.headerButton}
          >
            <Icon color={theme.colors.title} name="notifications" size={theme.icon.medium} />
          </TouchableOpacity>
        </View>

        <View style={styles.welcome}>
          <View style={styles.welcomeIcon}>
            <Icon color={theme.colors.white} name="check" size={theme.icon.large} />
          </View>
          <View style={styles.welcomeTexts}>
            <StatusPill
              backgroundColor={theme.colors.white}
              color={theme.colors.green}
              label="Cadastro aprovado"
            />
            <Text style={styles.welcomeTitle}>Você agora é um Anfitrião!</Text>
          </View>
        </View>

        <HostBalanceCard />

        <View style={[styles.card, styles.menuCard]}>
          {PANEL_ITEMS.map((item, index) => (
            <View key={item.key} style={index > 0 && styles.menuDivider}>
              <ProfileMenuItem
                icon={item.icon}
                iconBackground={item.iconBackground}
                iconColor={item.iconColor}
                onPress={item.route ? () => router.push(item.route!) : undefined}
                title={item.title}
              />
            </View>
          ))}
        </View>

        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => router.dismissTo('/home')}
          style={styles.switchMode}
        >
          <Icon color={theme.colors.button} name="swap_horiz" size={theme.icon.medium} />
          <Text style={styles.switchModeText}>Voltar ao modo Tutor</Text>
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
    gap: theme.spacing.section,
    padding: theme.spacing.page,
    paddingBottom: theme.spacing.page * 2,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  headerTitle: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.spacing.medium,
  },
  logoBox: {
    alignItems: 'center',
    backgroundColor: theme.colors.selectedTint,
    borderRadius: theme.radius.input,
    height: theme.spacing.bell,
    justifyContent: 'center',
    width: theme.spacing.bell,
  },
  pageTitle: {
    color: theme.colors.title,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.sectionTitle,
  },
  greeting: {
    color: theme.colors.textMuted,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.label,
  },
  headerButton: {
    alignItems: 'center',
    backgroundColor: theme.colors.iconButton,
    borderRadius: theme.radius.round,
    boxShadow: theme.shadow.soft,
    height: theme.spacing.bell,
    justifyContent: 'center',
    width: theme.spacing.bell,
  },
  welcome: {
    backgroundColor: theme.colors.greenTint,
    borderRadius: theme.radius.card,
    flexDirection: 'row',
    gap: theme.spacing.medium,
    padding: theme.spacing.large,
  },
  welcomeIcon: {
    alignItems: 'center',
    backgroundColor: theme.colors.green,
    borderRadius: theme.radius.round,
    height: theme.spacing.menuIcon,
    justifyContent: 'center',
    width: theme.spacing.menuIcon,
  },
  welcomeTexts: {
    flex: 1,
    gap: theme.spacing.tiny,
  },
  welcomeTitle: {
    color: theme.colors.title,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.modalTitle,
    marginTop: theme.spacing.tiny,
  },
  welcomeText: {
    color: theme.colors.text,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.body,
  },
  statCard: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.card,
    boxShadow: theme.shadow.soft,
    padding: theme.spacing.large,
  },
  statLabel: {
    color: theme.colors.textMuted,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.label,
  },
  statValue: {
    color: theme.colors.title,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.sectionTitle,
    marginTop: theme.spacing.tiny,
  },
  card: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.card,
    boxShadow: theme.shadow.soft,
  },
  menuCard: {
    overflow: 'hidden',
  },
  menuDivider: {
    borderTopColor: theme.colors.divider,
    borderTopWidth: 1,
  },
  switchMode: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.spacing.small,
    justifyContent: 'center',
    minHeight: theme.spacing.footer,
  },
  switchModeText: {
    color: theme.colors.button,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.button,
  },
});
