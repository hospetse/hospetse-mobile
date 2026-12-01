import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConfirmModal } from '../components/ConfirmModal';
import { ErrorModal } from '../components/ErrorModal';
import { HostStayCard } from '../components/HostStayCard';
import { OutlineButton } from '../components/OutlineButton';
import { theme } from '../constants/theme';
import {
  checkInHostStay,
  checkOutHostStay,
  HostStay,
  hostCheckInErrorMessage,
  hostCheckOutErrorMessage,
  listAcceptedHostStays,
  listInProgressHostStays,
} from '../services/hostReservations';
import { canCheckInOn } from '../utils/hostStays';

const LOAD_ERROR = 'Não foi possível carregar as hospedagens. Puxe a tela para tentar de novo.';

type PendingAction = { stay: HostStay; action: 'check-in' | 'check-out' };

// Hospedagens do Host: confirmadas à espera do check-in (#537) e em andamento, com check-out (#546)
export default function HostStaysScreen() {
  const [accepted, setAccepted] = useState<HostStay[] | null>(null);
  const [inProgress, setInProgress] = useState<HostStay[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [actionError, setActionError] = useState<{ title: string; message: string } | null>(null);
  const [doneMessage, setDoneMessage] = useState('');
  // Vem da tela de rotina depois de salvar: rotina=salva e o nome do pet
  const params = useLocalSearchParams<{ rotina?: string; pet?: string }>();

  useEffect(() => {
    if (params.rotina === 'salva') {
      setDoneMessage(`Rotina de ${params.pet || 'o pet'} registrada.`);
    }
  }, [params.rotina, params.pet]);

  const loadStays = useCallback(() => {
    setLoadError('');
    Promise.all([listAcceptedHostStays(), listInProgressHostStays()])
      .then(([acceptedStays, inProgressStays]) => {
        setAccepted(acceptedStays);
        setInProgress(inProgressStays);
      })
      .catch(() => setLoadError(LOAD_ERROR))
      .finally(() => setRefreshing(false));
  }, []);

  useEffect(() => {
    loadStays();
  }, [loadStays]);

  async function runAction({ stay, action }: PendingAction) {
    setPending(null);
    setDoneMessage('');
    setBusyId(stay.id);
    try {
      if (action === 'check-in') {
        await checkInHostStay(stay.id);
        setDoneMessage(`Check-in de ${stay.pet.name} feito. A hospedagem está em andamento.`);
      } else {
        await checkOutHostStay(stay.id);
        setDoneMessage(`Hospedagem de ${stay.pet.name} concluída.`);
      }
      // Recarrega as duas listas para refletir o novo status
      loadStays();
    } catch (requestError) {
      setActionError(
        action === 'check-in'
          ? { title: 'Check-in não concluído', message: hostCheckInErrorMessage(requestError) }
          : { title: 'Check-out não concluído', message: hostCheckOutErrorMessage(requestError) },
      );
    } finally {
      setBusyId(null);
    }
  }

  const isCheckIn = pending?.action === 'check-in';
  const petName = pending?.stay.pet.name ?? '';

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            onRefresh={() => {
              setRefreshing(true);
              loadStays();
            }}
            refreshing={refreshing}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <OutlineButton onPress={() => router.back()} title="Voltar ao painel" />
        <Text accessibilityRole="header" style={styles.title}>
          Hospedagem ativa
        </Text>
        {doneMessage ? (
          <View accessibilityRole="alert" style={styles.success}>
            <Text style={styles.successText}>{doneMessage}</Text>
          </View>
        ) : null}

        {loadError ? (
          <Text style={styles.messageText}>{loadError}</Text>
        ) : (
          <>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              Aguardando check-in
            </Text>
            {accepted === null ? null : accepted.length === 0 ? (
              <Text style={styles.messageText}>Nenhuma hospedagem aguardando check-in.</Text>
            ) : (
              <View style={styles.list}>
                {accepted.map((stay) => (
                  <HostStayCard
                    busy={busyId === stay.id}
                    canCheckIn={canCheckInOn(stay.startDate)}
                    key={stay.id}
                    onCheckIn={() => setPending({ stay, action: 'check-in' })}
                    onCheckOut={() => setPending({ stay, action: 'check-out' })}
                    stay={stay}
                  />
                ))}
              </View>
            )}

            <Text accessibilityRole="header" style={styles.sectionTitle}>
              Em andamento
            </Text>
            {inProgress === null ? null : inProgress.length === 0 ? (
              <Text style={styles.messageText}>Nenhuma hospedagem em andamento.</Text>
            ) : (
              <View style={styles.list}>
                {inProgress.map((stay) => (
                  <HostStayCard
                    busy={busyId === stay.id}
                    canCheckIn={false}
                    onRoutine={() =>
                      router.push({
                        pathname: '/rotina/[id]',
                        params: { id: stay.id, petName: stay.pet.name, medications: stay.medications ? '1' : '0' },
                      })
                    }
                    key={stay.id}
                    onCheckIn={() => setPending({ stay, action: 'check-in' })}
                    onCheckOut={() => setPending({ stay, action: 'check-out' })}
                    stay={stay}
                  />
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
      <ConfirmModal
        confirmTitle={isCheckIn ? 'Confirmar check-in' : 'Confirmar check-out'}
        message={
          pending
            ? isCheckIn
              ? `Confirme que ${petName} chegou. Depois disso, a hospedagem fica em andamento.`
              : `Confirme que ${petName} foi entregue ao Tutor. Depois disso, a hospedagem fica concluída.`
            : ''
        }
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) {
            runAction(pending);
          }
        }}
        title={isCheckIn ? 'Fazer check-in?' : 'Concluir check-out?'}
        visible={pending !== null}
      />
      <ErrorModal
        message={actionError?.message ?? ''}
        onClose={() => setActionError(null)}
        title={actionError?.title ?? ''}
        visible={actionError !== null}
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
  sectionTitle: {
    color: theme.colors.title,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.sectionTitle,
    marginTop: theme.spacing.page,
  },
  list: {
    gap: theme.spacing.medium,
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
