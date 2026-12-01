import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { theme } from '../constants/theme';
import { Icon } from './Icon';

type UserHeaderProps = {
  // null = sem foto: mostra o ícone de pessoa (o /me ainda não manda foto)
  avatarUri: string | null;
  // null = sem cidade: a linha não aparece (o /me ainda não manda endereço)
  city: string | null;
  // Vazio enquanto a sessão não tem usuário (ex.: no instante do logout). Nunca um nome de exemplo
  name: string;
  onLogout?: () => void;
  onNotifications?: () => void;
};

// Cabeçalho com a foto, o nome e a cidade do Tutor, e o sino de notificações
export function UserHeader({ avatarUri, city, name, onLogout, onNotifications }: UserHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.userRow}>
        {avatarUri ? (
          <Image source={{ uri: avatarUri }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarEmpty]}>
            <Icon color={theme.colors.icon} name="person" size={theme.icon.medium} />
          </View>
        )}
        <View>
          <Text style={styles.userName}>{name}</Text>
          {city ? <Text style={styles.userCity}>{city}</Text> : null}
        </View>
      </View>
      <View style={styles.actions}>
        {onLogout ? (
          <TouchableOpacity accessibilityLabel="Sair" accessibilityRole="button" onPress={onLogout} style={styles.logout}>
            <Text style={styles.logoutText}>Sair</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity
          accessibilityLabel="Notificações"
          accessibilityRole="button"
          onPress={onNotifications}
          style={styles.bell}
        >
          <Icon color={theme.colors.title} name="notifications" size={theme.icon.medium} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.section,
  },
  userRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.spacing.medium,
  },
  avatar: {
    borderRadius: theme.radius.round,
    height: theme.spacing.avatar,
    width: theme.spacing.avatar,
  },
  avatarEmpty: {
    alignItems: 'center',
    backgroundColor: theme.colors.iconBackground,
    justifyContent: 'center',
  },
  userName: {
    color: theme.colors.title,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.typography.userName,
  },
  userCity: {
    color: theme.colors.placeholder,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.caption,
  },
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.spacing.small,
  },
  logout: {
    paddingHorizontal: theme.spacing.small,
    paddingVertical: theme.spacing.tiny,
  },
  logoutText: {
    color: theme.colors.button,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.label,
  },
  bell: {
    alignItems: 'center',
    backgroundColor: theme.colors.iconButton,
    borderRadius: theme.radius.round,
    boxShadow: theme.shadow.soft,
    height: theme.spacing.bell,
    justifyContent: 'center',
    width: theme.spacing.bell,
  },
});
