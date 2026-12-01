import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomTabBar } from '../components/BottomTabBar';
import { HostRequestCard } from '../components/HostRequestCard';
import { Button } from '../components/Button';
import { OutlineButton } from '../components/OutlineButton';
import { Skeleton } from '../components/Skeleton';
import { theme } from '../constants/theme';
import { listPendingHostReservations, HostPendingReservation } from '../services/hostReservations';
import { getErrorStatus, isRequestError } from '../services/auth';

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
  const [requests, setRequests] = useState<HostPendingReservation[] | null>(null);
  // Aceitas pelo Host esperando o pagamento do Tutor, e confirmadas (pagas) esperando o check-in
  const [awaitingPayment, setAwaitingPayment] = useState<HostPendingReservation[]>([]);
  const [confirmed, setConfirmed] = useState<HostPendingReservation[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const loadRequests = useCallback(
    (pullToRefresh = false) => {
      if (pullToRefresh) {
        setRefreshing(true);
      } else {
        setRequests(null);
      }
      setError('');
      // As seções extras não derrubam as pendentes: back-end sem awaiting_payment responde 400 e a seção só não aparece
      const extra = (status: 'awaiting_payment' | 'accepted') =>
        listPendingHostReservations(1, 50, status).catch(() => ({ items: [] as HostPendingReservation[] }));
      Promise.all([listPendingHostReservations(), extra('awaiting_payment'), extra('accepted')])
        .then(([pending, waiting, paid]) => {
          setRequests(pending.items);
          setTotal(pending.total);
          setAwaitingPayment(waiting.items);
          setConfirmed(paid.items);
        })
        .catch((requestError) => setError(hostReservationsErrorMessage(requestError)))
        .finally(() => setRefreshing(false));
    },
    [attempt],
  );

  useEffect(() => {
    loadRequests();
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
        refreshControl={<RefreshControl onRefresh={() => loadRequests(true)} refreshing={refreshing} />}
        showsVerticalScrollIndicator={false}
      >
        <Text accessibilityRole="header" style={styles.title}>
          Solicitações pendentes
        </Text>
        <Text style={styles.subtitle}>
          {total === 1 ? '1 solicitação aguardando sua resposta' : `${total} solicitações aguardando sua resposta`}
        </Text>
        <OutlineButton icon="calendar_month" onPress={() => router.push('/agenda-host')} title="Gerenciar disponibilidade" />
        {error ? (
          <View style={styles.message}>
            <Text accessibilityRole="header" style={styles.messageTitle}>Algo deu errado</Text>
            <Text style={styles.messageText}>{error}</Text>
            <Button onPress={() => setAttempt((value) => value + 1)} title="Tentar de novo" />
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
            {requests.map((request) => (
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
    marginTop: theme.spacing.large,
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
