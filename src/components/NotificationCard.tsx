import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { theme } from '../constants/theme';
import type { UserNotification } from '../services/notifications';
import { formatNotificationDate, getNotificationPresentation } from '../utils/notifications';
import { Icon } from './Icon';

type NotificationCardProps = {
  notification: UserNotification;
  onPress: () => void;
};

export function NotificationCard({ notification, onPress }: NotificationCardProps) {
  const presentation = getNotificationPresentation(notification.type);
  const isOpenable = notification.reference !== null;
  return (
    <TouchableOpacity
      accessibilityLabel={`${presentation.title}. ${presentation.message}`}
      accessibilityRole="button"
      disabled={!isOpenable}
      onPress={onPress}
      style={[styles.card, !notification.read && styles.unreadCard]}
    >
      <View style={[styles.iconBox, !notification.read && styles.unreadIconBox]}>
        <Icon color={theme.colors.button} name={presentation.icon} size={theme.icon.medium} />
      </View>
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{presentation.title}</Text>
          {!notification.read ? <View accessibilityLabel="Não lida" style={styles.unreadDot} /> : null}
        </View>
        <Text style={styles.message}>{presentation.message}</Text>
        <Text style={styles.date}>{formatNotificationDate(notification.createdAt)}</Text>
      </View>
      {isOpenable ? <Icon color={theme.colors.placeholder} name="chevron_right" size={theme.icon.medium} /> : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.card,
    boxShadow: theme.shadow.soft,
    flexDirection: 'row',
    gap: theme.spacing.medium,
    padding: theme.spacing.large,
  },
  unreadCard: {
    backgroundColor: theme.colors.selectedTint,
  },
  iconBox: {
    alignItems: 'center',
    backgroundColor: theme.colors.iconBackground,
    borderRadius: theme.radius.round,
    height: theme.spacing.menuIcon,
    justifyContent: 'center',
    width: theme.spacing.menuIcon,
  },
  unreadIconBox: {
    backgroundColor: theme.colors.rangeFill,
  },
  content: {
    flex: 1,
    gap: theme.spacing.tiny,
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.spacing.small,
  },
  title: {
    color: theme.colors.title,
    flex: 1,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.button,
  },
  unreadDot: {
    backgroundColor: theme.colors.button,
    borderRadius: theme.radius.round,
    height: theme.spacing.small,
    width: theme.spacing.small,
  },
  message: {
    color: theme.colors.text,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.body,
  },
  date: {
    color: theme.colors.textMuted,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.caption,
  },
});
