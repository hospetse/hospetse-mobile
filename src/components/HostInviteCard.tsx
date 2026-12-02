import { StyleSheet, Text, View } from 'react-native';

import { theme } from '../constants/theme';
import { Button } from './Button';
import { Icon, IconName } from './Icon';

type HostInviteCardProps = {
  onPress: () => void;
  // Enquanto o cadastro em andamento é buscado no servidor
  loading?: boolean;
  // Textos e ícone do convite. Sem eles, é o convite do Host
  icon?: IconName;
  title?: string;
  subtitle?: string;
  buttonTitle?: string;
};

// Convite do Perfil para virar prestador: entrada do cadastro de Host (#326) e,
// com outros textos, do cadastro de Pet Sitter ou Pet Walker (#635)
export function HostInviteCard({
  onPress,
  loading = false,
  icon = 'add_home_work',
  title = 'Seja um Host',
  subtitle = 'Cadastre sua casa ou hotel e receba pets de outros tutores.',
  buttonTitle = 'Quero ser Host',
}: HostInviteCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconBox}>
          <Icon color={theme.colors.button} name={icon} size={theme.icon.large} />
        </View>
        <View style={styles.texts}>
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
      </View>
      <Button icon="arrow_forward" loading={loading} onPress={onPress} title={buttonTitle} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.card,
    boxShadow: theme.shadow.soft,
    padding: theme.spacing.large,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.spacing.medium,
  },
  iconBox: {
    alignItems: 'center',
    backgroundColor: theme.colors.selectedTint,
    borderRadius: theme.radius.input,
    height: theme.spacing.menuIcon,
    justifyContent: 'center',
    width: theme.spacing.menuIcon,
  },
  texts: {
    flex: 1,
  },
  title: {
    color: theme.colors.title,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.userName,
  },
  subtitle: {
    color: theme.colors.textMuted,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.caption,
    marginTop: theme.spacing.tiny / 2,
  },
});
