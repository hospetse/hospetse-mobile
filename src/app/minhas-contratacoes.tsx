import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomTabBar } from '../components/BottomTabBar';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { ReservationRoleSelector } from '../components/ReservationRoleSelector';
import { TutorReservationCard } from '../components/TutorReservationCard';
import { theme } from '../constants/theme';
import { listMyReservations, TutorReservation } from '../services/tutorReservations';
import type { ProviderType } from '../services/hosts';
import { getReservationsProvider } from '../utils/reservationsTab';

export default function MyReservationsScreen() {
  const [reservations, setReservations] = useState<TutorReservation[] | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [provider, setProvider] = useState<ProviderType | null>(null);

  useEffect(() => {
    let active = true;
    getReservationsProvider().then((result) => {
      if (active) setProvider(result);
    }).catch(() => {});
    return () => {
      active = false;
    };
  }, [attempt]);

  useEffect(() => {
    let active = true;
    setReservations(null);
    setError(false);
    listMyReservations()
      .then((page) => {
        if (active) setReservations(page.items);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity accessibilityLabel="Voltar" accessibilityRole="button" onPress={() => router.back()} style={styles.backButton}>
            <Icon color={theme.colors.title} name="arrow_back" size={theme.icon.large} />
          </TouchableOpacity>
          <View style={styles.headerTexts}>
            <Text accessibilityRole="header" style={styles.title}>Reservas</Text>
            <Text style={styles.subtitle}>Tutor</Text>
          </View>
        </View>

        {provider ? <ReservationRoleSelector currentPath="/minhas-contratacoes" provider={provider} /> : null}

        {error ? (
          <View style={styles.empty}>
            <Text accessibilityRole="alert" style={styles.emptyText}>Não foi possível carregar suas reservas.</Text>
            <Button onPress={() => setAttempt((value) => value + 1)} title="Tentar novamente" />
          </View>
        ) : reservations === null ? (
          <View style={styles.loading}>
            <ActivityIndicator color={theme.colors.button} />
            <Text accessibilityLiveRegion="polite" style={styles.emptyText}>Carregando reservas…</Text>
          </View>
        ) : reservations.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}><Icon color={theme.colors.button} name="calendar_month" size={theme.icon.huge} /></View>
            <Text style={styles.emptyTitle}>Você ainda não tem contratações</Text>
            <Text style={styles.emptyText}>Encontre um Host e solicite uma hospedagem para acompanhar tudo por aqui.</Text>
            <ButtonLike onPress={() => router.push('/home')} title="Buscar hospedagem" />
          </View>
        ) : (
          <View style={styles.list}>
            {reservations.map((reservation) => (
              <TutorReservationCard
                key={reservation.id}
                onChat={() => router.push({ pathname: '/chat/[id]', params: { id: reservation.hostId, conversationId: reservation.id } })}
                onPrimaryAction={() => {
                  if (reservation.status === 'awaiting_payment') {
                    router.push({ pathname: '/pagamento/[id]', params: { id: reservation.id } });
                  } else if (reservation.status === 'in_progress' || reservation.status === 'completed') {
                    router.push({ pathname: '/acompanhamento/[id]', params: { id: reservation.id } });
                  }
                }}
                reservation={reservation}
              />
            ))}
          </View>
        )}
      </ScrollView>

      <View style={styles.tabBarWrapper}><BottomTabBar activeTab="reservas" onChangeTab={(key) => {
        if (key === 'home') router.replace('/home');
        if (key === 'perfil') router.push('/perfil');
        if (key === 'buscar') router.push('/home');
      }} /></View>
    </SafeAreaView>
  );
}

function ButtonLike({ onPress, title }: { onPress: () => void; title: string }) {
  return <TouchableOpacity accessibilityRole="button" onPress={onPress} style={styles.emptyButton}><Text style={styles.emptyButtonText}>{title}</Text></TouchableOpacity>;
}

const styles = StyleSheet.create({
  screen: { backgroundColor: theme.colors.background, flex: 1 },
  content: { padding: theme.spacing.page, paddingBottom: theme.spacing.tabBar + theme.spacing.page * 2 },
  header: { alignItems: 'flex-start', flexDirection: 'row', gap: theme.spacing.medium },
  backButton: { alignItems: 'center', height: theme.spacing.bell, justifyContent: 'center', width: theme.spacing.bell },
  headerTexts: { flex: 1 },
  title: { color: theme.colors.title, fontFamily: theme.fonts.bold, fontSize: theme.typography.title },
  subtitle: { color: theme.colors.subtitle, fontFamily: theme.fonts.regular, fontSize: theme.typography.body, marginTop: theme.spacing.tiny },
  list: { gap: theme.spacing.large, marginTop: theme.spacing.page },
  loading: { alignItems: 'center', marginTop: theme.spacing.page },
  empty: { alignItems: 'center', backgroundColor: theme.colors.white, borderRadius: theme.radius.card, boxShadow: theme.shadow.soft, marginTop: theme.spacing.page, padding: theme.spacing.page },
  emptyIcon: { alignItems: 'center', backgroundColor: theme.colors.selectedTint, borderRadius: theme.radius.round, height: theme.spacing.successCircle, justifyContent: 'center', width: theme.spacing.successCircle },
  emptyTitle: { color: theme.colors.title, fontFamily: theme.fonts.bold, fontSize: theme.typography.modalTitle, marginTop: theme.spacing.large, textAlign: 'center' },
  emptyText: { color: theme.colors.text, fontFamily: theme.fonts.regular, fontSize: theme.typography.body, marginTop: theme.spacing.small, textAlign: 'center' },
  emptyButton: { alignItems: 'center', backgroundColor: theme.colors.button, borderRadius: theme.radius.button, marginTop: theme.spacing.large, minHeight: theme.spacing.footer, justifyContent: 'center', paddingHorizontal: theme.spacing.large },
  emptyButtonText: { color: theme.colors.white, fontFamily: theme.fonts.bold, fontSize: theme.typography.button },
  tabBarWrapper: { bottom: theme.spacing.large, left: theme.spacing.page, position: 'absolute', right: theme.spacing.page },
});
