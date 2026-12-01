import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomTabBar } from '../components/BottomTabBar';
import { HostRequestCard } from '../components/HostRequestCard';
import { Button } from '../components/Button';
import { OutlineButton } from '../components/OutlineButton';
import { ReservationRoleSelector } from '../components/ReservationRoleSelector';
import { Skeleton } from '../components/Skeleton';
import { theme } from '../constants/theme';
import { listPendingCareReservations, listPendingHostReservations, type CareReservation, type HostPendingReservation } from '../services/hostReservations';
import { getErrorStatus, isRequestError } from '../services/auth';
import type { ProviderType } from '../services/hosts';
import { getReservationsProvider, RESERVATION_PROVIDER_LABELS } from '../utils/reservationsTab';
import { formatIsoDateTime } from '../utils/calendar';
import { formatCurrency } from '../utils/money';

export function hostReservationsErrorMessage(error: unknown): string {
  if (isRequestError(error) && getErrorStatus(error) === 403) {
    return 'Esta área está disponível apenas para prestadores de serviço.';
  }
  if (isRequestError(error) && getErrorStatus(error) === null) {
    return 'Não foi possível conectar. Verifique sua internet e tente de novo.';
  }
  return 'Não foi possível carregar as solicitações. Tente de novo.';
}

export default function HostReservationsScreen() {
  const [provider, setProvider] = useState<ProviderType | null>(null);
  const [requests, setRequests] = useState<(HostPendingReservation | CareReservation)[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadRequests = useCallback(
    async (pullToRefresh = false) => {
      if (pullToRefresh) {
        setRefreshing(true);
      } else {
        setRequests(null);
      }
      setError('');
      try {
        const currentProvider = await getReservationsProvider();
        setProvider(currentProvider);
        if (!currentProvider) {
          setError('Esta área está disponível apenas para prestadores de serviço aprovados.');
          return;
        }
        const page = await (currentProvider === 'hotel' ? listPendingHostReservations() : listPendingCareReservations());
        setRequests(page.items);
        setTotal(page.total);
      } catch (requestError) {
        setError(hostReservationsErrorMessage(requestError));
      } finally {
        setRefreshing(false);
      }
    },
    [],
  );

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  function handleChangeTab(key: 'home' | 'buscar' | 'reservas' | 'perfil') {
    if (key === 'home') {
      router.replace('/home');
    }
    if (key === 'buscar') {
      router.push('/home');
    }
    if (key === 'perfil') {
      router.push('/perfil');
    }
  }

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl onRefresh={() => void loadRequests(true)} refreshing={refreshing} />}
        showsVerticalScrollIndicator={false}
      >
        <Text accessibilityRole="header" style={styles.title}>Reservas</Text>
        {provider ? (
          <>
            <Text style={styles.subtitle}>{RESERVATION_PROVIDER_LABELS[provider]}</Text>
            <ReservationRoleSelector currentPath="/reservas" provider={provider} />
          </>
        ) : null}
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          Solicitações pendentes
        </Text>
        <Text style={styles.subtitle}>
          {total === 1 ? '1 solicitação aguardando sua resposta' : `${total} solicitações aguardando sua resposta`}
        </Text>
        {provider === 'hotel' ? <OutlineButton icon="calendar_month" onPress={() => router.push('/agenda-host')} title="Gerenciar disponibilidade" /> : null}
        {error ? (
          <View style={styles.message}>
            <Text accessibilityRole="header" style={styles.messageTitle}>Algo deu errado</Text>
            <Text style={styles.messageText}>{error}</Text>
            <Button onPress={() => void loadRequests()} title="Tentar de novo" />
          </View>
        ) : requests === null ? (
          <View accessibilityLabel="Carregando solicitações" style={styles.list}>
            <Skeleton height={280} radius={theme.radius.card} width="100%" />
            <Skeleton height={280} radius={theme.radius.card} width="100%" />
          </View>
        ) : requests.length === 0 ? (
          <View style={styles.message}>
            <Text accessibilityRole="header" style={styles.messageTitle}>Nenhuma solicitação pendente</Text>
            <Text style={styles.messageText}>Quando um Tutor solicitar um serviço, ele aparecerá aqui.</Text>
          </View>
        ) : (
          <View style={styles.list}>
            {requests.map((request) => 'startsAt' in request ? (
              <View key={request.id} style={styles.careCard}>
                <Text style={styles.careName}>{request.pet.name}</Text>
                <Text style={styles.careDetail}>Tutor: {request.tutor.name}</Text>
                <Text style={styles.careDetail}>{formatIsoDateTime(request.startsAt)}</Text>
                {request.neighborhood ? <Text style={styles.careDetail}>{request.neighborhood}</Text> : null}
                <Text style={styles.careName}>{formatCurrency(request.totalValue)}</Text>
              </View>
            ) : (
              <HostRequestCard
                key={request.id}
                onChat={() =>
                  router.push({
                    pathname: '/chat/[id]',
                    params: { id: 'host-current', conversationId: request.id, role: 'host' },
                  })
                }
                onPress={() => router.push({ pathname: '/reserva-host/[id]', params: { id: request.id } })}
                request={request}
              />
            ))}
          </View>
        )}
      </ScrollView>
      <View style={styles.tabBarWrapper}>
        <BottomTabBar activeTab="reservas" onChangeTab={handleChangeTab} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: theme.colors.background,
    flex: 1,
  },
  content: {
    paddingBottom: theme.spacing.tabBar + theme.spacing.page * 2,
    paddingHorizontal: theme.spacing.page,
    paddingTop: theme.spacing.page,
  },
  title: {
    color: theme.colors.title,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.title,
  },
  sectionTitle: {
    color: theme.colors.title,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.sectionTitle,
    marginTop: theme.spacing.page,
  },
  subtitle: {
    color: theme.colors.subtitle,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.body,
    marginTop: theme.spacing.tiny,
  },
  list: {
    gap: theme.spacing.medium,
    marginTop: theme.spacing.page,
  },
  careCard: { backgroundColor: theme.colors.white, borderRadius: theme.radius.card, gap: theme.spacing.tiny, padding: theme.spacing.large },
  careName: { color: theme.colors.title, fontFamily: theme.fonts.bold, fontSize: theme.typography.cardTitle },
  careDetail: { color: theme.colors.text, fontFamily: theme.fonts.regular, fontSize: theme.typography.body },
  message: {
    alignItems: 'center',
    paddingHorizontal: theme.spacing.medium,
    paddingTop: theme.spacing.page * 2,
  },
  messageTitle: {
    color: theme.colors.title,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.sectionTitle,
    textAlign: 'center',
  },
  messageText: {
    color: theme.colors.text,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.body,
    marginTop: theme.spacing.small,
    textAlign: 'center',
  },
  tabBarWrapper: {
    bottom: theme.spacing.large,
    left: theme.spacing.page,
    position: 'absolute',
    right: theme.spacing.page,
  },
});
