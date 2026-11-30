import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConfirmModal } from '../components/ConfirmModal';
import { ErrorModal } from '../components/ErrorModal';
import { HostStayCard } from '../components/HostStayCard';
import { OutlineButton } from '../components/OutlineButton';
import { theme } from '../constants/theme';
import {
  checkOutHostStay,
  HostStay,
  hostCheckOutErrorMessage,
  listInProgressHostStays,
} from '../services/hostReservations';

const LOAD_ERROR = 'Não foi possível carregar as hospedagens em andamento. Puxe a tela para tentar de novo.';

// Hospedagens em andamento (status checked_in) do Host, com a ação de check-out (#546)
export default function HostStaysScreen() {
  const [stays, setStays] = useState<HostStay[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [checkingOutId, setCheckingOutId] = useState<string | null>(null);
  const [stayToCheckOut, setStayToCheckOut] = useState<HostStay | null>(null);
  const [checkOutError, setCheckOutError] = useState('');
  const [checkedOutMessage, setCheckedOutMessage] = useState('');

  const loadStays = useCallback(() => {
    setLoadError('');
    listInProgressHostStays()
      .then(setStays)
      .catch(() => setLoadError(LOAD_ERROR))
      .finally(() => setRefreshing(false));
  }, []);

  useEffect(() => {
    loadStays();
  }, [loadStays]);

  async function runCheckOut(stay: HostStay) {
    setStayToCheckOut(null);
    setCheckedOutMessage('');
    setCheckingOutId(stay.id);
    try {
      await checkOutHostStay(stay.id);
      // Depois do check-out a hospedagem sai da lista de em andamento e a tela confirma a conclusão
      setStays((current) => (current ?? []).filter((item) => item.id !== stay.id));
      setCheckedOutMessage(`Hospedagem de ${stay.pet.name} concluída.`);
    } catch (requestError) {
      setCheckOutError(hostCheckOutErrorMessage(requestError));
    } finally {
      setCheckingOutId(null);
    }
  }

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
        {checkedOutMessage ? (
          <View accessibilityRole="alert" style={styles.success}>
            <Text style={styles.successText}>{checkedOutMessage}</Text>
          </View>
        ) : null}
        {loadError ? (
          <Text style={styles.messageText}>{loadError}</Text>
        ) : stays === null ? null : stays.length === 0 ? (
          <Text style={styles.messageText}>Nenhuma hospedagem em andamento.</Text>
        ) : (
          <View style={styles.list}>
            {stays.map((stay) => (
              <HostStayCard
                checkingOut={checkingOutId === stay.id}
                key={stay.id}
                onCheckOut={() => setStayToCheckOut(stay)}
                onRoutine={() => router.push({ pathname: '/rotina/[id]', params: { id: stay.id } })}
                stay={stay}
              />
            ))}
          </View>
        )}
      </ScrollView>
      <ConfirmModal
        confirmTitle="Confirmar check-out"
        message={
          stayToCheckOut
            ? `Confirme que ${stayToCheckOut.pet.name} foi entregue ao Tutor. Depois disso, a hospedagem fica concluída.`
            : ''
        }
        onCancel={() => setStayToCheckOut(null)}
        onConfirm={() => {
          if (stayToCheckOut) {
            runCheckOut(stayToCheckOut);
          }
        }}
        title="Concluir check-out?"
        visible={stayToCheckOut !== null}
      />
      <ErrorModal
        message={checkOutError}
        onClose={() => setCheckOutError('')}
        title="Check-out não concluído"
        visible={checkOutError !== ''}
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
