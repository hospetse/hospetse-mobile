import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { PROVIDER_LABELS, ProviderKind } from '../constants/hostRegistration';
import { theme } from '../constants/theme';
import { Icon } from './Icon';

type HostFormHeaderProps = {
  onBack: () => void;
  // Tipo do cadastro: muda o título e a explicação. Sem tipo, vale o Host
  providerType?: ProviderKind;
  // Textos próprios, para telas que ainda não têm tipo (ex.: a escolha entre Pet Sitter e Pet Walker)
  title?: string;
  subtitle?: string;
};

const SUBTITLES: Record<ProviderKind, string> = {
  hotel: 'Cadastre as características do seu espaço e defina sua disponibilidade para os pets',
  pet_sitter: 'Conte como você cuida dos pets na casa dos tutores e envie seus documentos para análise',
  pet_walker: 'Conte como você passeia com os pets e envie seus documentos para análise',
};

// Topo das etapas do cadastro de prestador: seta de voltar, título e explicação
export function HostFormHeader({ onBack, providerType = 'hotel', title, subtitle }: HostFormHeaderProps) {
  return (
    <View>
      <TouchableOpacity
        accessibilityLabel="Voltar"
        accessibilityRole="button"
        hitSlop={theme.spacing.medium}
        onPress={onBack}
        style={styles.back}
      >
        <Icon color={theme.colors.title} name="arrow_back" size={theme.icon.large} />
      </TouchableOpacity>
      <Text accessibilityRole="header" style={styles.title}>
        {title ?? `Torne-se ${PROVIDER_LABELS[providerType]}`}
      </Text>
      <Text style={styles.subtitle}>{subtitle ?? SUBTITLES[providerType]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  back: {
    alignSelf: 'flex-start',
    marginBottom: theme.spacing.large,
  },
  title: {
    color: theme.colors.title,
    fontFamily: theme.fonts.extraBold,
    fontSize: theme.typography.title,
  },
  subtitle: {
    color: theme.colors.subtitle,
    fontFamily: theme.fonts.medium,
    fontSize: theme.typography.subtitle,
    marginTop: theme.spacing.small,
  },
});
