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
  // Só do hotel: aceitas pelo Host esperando o pagamento do Tutor, e confirmadas (pagas) esperando o check-in
  const [awaitingPayment, setAwaitingPayment] = useState<HostPendingReservation[]>([]);
  const [confirmed, setConfirmed] = useState<HostPendingReservation[]>([]);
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
        if (currentProvider === 'hotel') {
          // As seções extras não derrubam as pendentes: back-end sem awaiting_payment responde 400 e a seção só não aparece
          const extra = (status: 'awaiting_payment' | 'accepted') =>
            listPendingHostReservations(1, 50, status).catch(() => ({ items: [] as HostPendingReservation[] }));
          const [page, waiting, paid] = await Promise.all([listPendingHostReservations(), extra('awaiting_payment'), extra('accepted')]);
          setRequests(page.items);
          setTotal(page.total);
          setAwaitingPayment(waiting.items);
          setConfirmed(paid.items);
        } else {
          const page = await listPendingCareReservations();
          setRequests(page.items);
          setTotal(page.total);
          setAwaitingPayment([]);
          setConfirmed([]);
        }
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

  function openChat(contractId: string) {
    router.push({ pathname: '/chat/[id]', params: { id: 'host-current', contractId, role: 'host' } });
  }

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
                onChat={() => openChat(request.id)}
                onPress={() => router.push({ pathname: '/reserva-host/[id]', params: { id: request.id } })}
                request={request}
              />
            ))}
          </View>
        )}

        {!error && awaitingPayment.length > 0 ? (
          <>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Aguardando pagamento</Text>
            <Text style={styles.subtitle}>Você aceitou; falta o Tutor pagar para confirmar.</Text>
            <View style={styles.list}>
              {awaitingPayment.map((request) => (
                <HostRequestCard key={request.id} onChat={() => openChat(request.id)} request={request} />
              ))}
            </View>
          </>
        ) : null}

        {!error && confirmed.length > 0 ? (
          <>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Confirmadas</Text>
            <Text style={styles.subtitle}>Pagas e aguardando o check-in.</Text>
            <OutlineButton icon="pets" onPress={() => router.push('/hospedagem-ativa')} title="Ver hospedagens ativas" />
            <View style={styles.list}>
              {confirmed.map((request) => (
                <HostRequestCard key={request.id} onChat={() => openChat(request.id)} request={request} />
              ))}
            </View>
          </>
        ) : null}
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
