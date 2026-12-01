import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ErrorModal } from '../components/ErrorModal';
import { Icon } from '../components/Icon';
import { NotificationCard } from '../components/NotificationCard';
import { Skeleton } from '../components/Skeleton';
import { theme } from '../constants/theme';
import { listMyNotifications, UserNotification } from '../services/notifications';
import { listMyReservations } from '../services/tutorReservations';
import type { ConversationRole } from '../services/tutorConversations';

export default function NotificationsScreen() {
  const { role } = useLocalSearchParams<{ role?: ConversationRole }>();
  const currentRole: ConversationRole = role === 'host' ? 'host' : 'tutor';
  const [notifications, setNotifications] = useState<UserNotification[] | null>(null);
  const [error, setError] = useState(false);
  const [errorMessage, setErrorMessage] = useState(
    'Não foi possível carregar suas notificações. Verifique sua conexão e tente novamente.',
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    listMyNotifications()
      .then((page) => {
        if (active) {
          setNotifications(page.items);
        }
      })
      .catch(() => {
        if (active) {
          setErrorMessage(
            'Não foi possível carregar suas notificações. Verifique sua conexão e tente novamente.',
          );
          setError(true);
        }
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  async function openNotification(notification: UserNotification) {
    const reference = notification.reference;
    if (!reference) {
      return;
    }
    if (reference.type === 'contract') {
      // O Tutor abre a contratação da notificação (pagamento aprovado, aceite...) no acompanhamento
      router.push(currentRole === 'host' ? '/reservas' : { pathname: '/acompanhamento/[id]', params: { id: reference.id } });
      return;
    }
    if (reference.type === 'conversation') {
      if (currentRole === 'host') {
        router.push({
          pathname: '/chat/[id]',
          params: { id: 'host-current', conversationId: reference.id, role: 'host' },
        });
        return;
      }
      try {
        const page = await listMyReservations();
        const reservation = page.items.find((item) => item.id === reference.id);
        if (!reservation) {
          router.push('/minhas-contratacoes');
          return;
        }
        router.push({
          pathname: '/chat/[id]',
          params: { id: reservation.hostId, conversationId: reference.id, role: 'tutor' },
        });
      } catch {
        setErrorMessage('Não foi possível abrir a conversa. Tente novamente.');
        setError(true);
      }
      return;
    }
    router.push(currentRole === 'host' ? '/anfitriao' : '/perfil');
  }

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity
            accessibilityLabel="Voltar"
            accessibilityRole="button"
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Icon color={theme.colors.title} name="arrow_back" size={theme.icon.large} />
          </TouchableOpacity>
          <View style={styles.headerTexts}>
            <Text accessibilityRole="header" style={styles.title}>
              Notificações
            </Text>
            <Text style={styles.subtitle}>Acompanhe os eventos importantes da sua jornada.</Text>
          </View>
        </View>
        {notifications === null ? (
          <View accessibilityLabel="Carregando notificações" style={styles.list}>
            <Skeleton height={112} radius={theme.radius.card} width="100%" />
            <Skeleton height={112} radius={theme.radius.card} width="100%" />
          </View>
        ) : notifications.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Icon color={theme.colors.button} name="notifications" size={theme.icon.huge} />
            </View>
            <Text style={styles.emptyTitle}>Você não tem notificações</Text>
            <Text style={styles.emptyText}>
              Quando algo importante acontecer, o aviso aparecerá aqui.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {notifications.map((notification) => (
              <NotificationCard
                key={notification.id}
                notification={notification}
                onPress={() => void openNotification(notification)}
              />
            ))}
          </View>
        )}
      </ScrollView>
      <ErrorModal
        buttonTitle={notifications === null ? 'Tentar novamente' : 'Fechar'}
        message={errorMessage}
        onClose={() => {
          if (notifications === null) {
            setError(false);
            setErrorMessage(
              'Não foi possível carregar suas notificações. Verifique sua conexão e tente novamente.',
            );
            setAttempt((value) => value + 1);
          } else {
            setError(false);
          }
        }}
        title="Algo deu errado"
        visible={error}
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
    padding: theme.spacing.page,
  },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: theme.spacing.medium,
  },
  backButton: {
    alignItems: 'center',
    height: theme.spacing.bell,
    justifyContent: 'center',
    width: theme.spacing.bell,
  },
  headerTexts: {
    flex: 1,
  },
  title: {
    color: theme.colors.title,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.sectionTitle,
  },
  subtitle: {
    color: theme.colors.subtitle,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.body,
    marginTop: theme.spacing.tiny,
  },
  list: {
    gap: theme.spacing.large,
    marginTop: theme.spacing.page,
  },
  empty: {
    alignItems: 'center',
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.card,
    boxShadow: theme.shadow.soft,
    marginTop: theme.spacing.page,
    padding: theme.spacing.page,
  },
  emptyIcon: {
    alignItems: 'center',
    backgroundColor: theme.colors.selectedTint,
    borderRadius: theme.radius.round,
    height: theme.spacing.successCircle,
    justifyContent: 'center',
    width: theme.spacing.successCircle,
  },
  emptyTitle: {
    color: theme.colors.title,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.modalTitle,
    marginTop: theme.spacing.large,
    textAlign: 'center',
  },
  emptyText: {
    color: theme.colors.text,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.body,
    marginTop: theme.spacing.small,
    textAlign: 'center',
  },
});
