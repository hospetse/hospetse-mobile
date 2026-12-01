import { BlurView } from 'expo-blur';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { theme } from '../constants/theme';
import { Button } from './Button';
import { Icon } from './Icon';

type ErrorModalProps = {
  visible: boolean;
  title: string;
  message: string;
  onClose: () => void;
  buttonTitle?: string;
  // Segunda opção, em texto abaixo do botão (ex.: sair quando "Tentar novamente" não resolve)
  secondaryButtonTitle?: string;
  onSecondary?: () => void;
};

// Aviso de erro por cima da tela, no estilo do design (ícone, título, texto e botão).
// Usado para erros que vêm do servidor ou da conexão, não para erros de formato
export function ErrorModal({
  visible,
  title,
  message,
  onClose,
  buttonTitle = 'Voltar',
  secondaryButtonTitle,
  onSecondary,
}: ErrorModalProps) {
  const hasSecondary = Boolean(secondaryButtonTitle && onSecondary);
  // Com segunda opção, o voltar do Android escolhe ela: assim sempre existe uma saída
  const handleRequestClose = hasSecondary && onSecondary ? onSecondary : onClose;

  return (
    <Modal animationType="fade" onRequestClose={handleRequestClose} transparent visible={visible}>
      <View style={styles.overlay}>
        <BlurView intensity={35} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={styles.scrim} />
        <View accessibilityViewIsModal style={styles.card}>
          <View style={styles.iconCircle}>
            <Icon color={theme.colors.icon} name="pet_supplies" size={theme.spacing.modalIcon} />
          </View>

          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          <Text style={styles.message}>{message}</Text>

          <View style={styles.buttonArea}>
            <Button onPress={onClose} title={buttonTitle} />
          </View>

          {hasSecondary ? (
            <TouchableOpacity
              accessibilityRole="button"
              onPress={onSecondary}
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>{secondaryButtonTitle}</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.page,
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.colors.overlay,
  },
  card: {
    alignItems: 'center',
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.card,
    boxShadow: theme.shadow.card,
    maxWidth: 320,
    padding: theme.spacing.large,
    width: '100%',
  },
  iconCircle: {
    alignItems: 'center',
    backgroundColor: theme.colors.iconBackground,
    borderRadius: theme.radius.round,
    height: theme.spacing.modalIconCircle,
    justifyContent: 'center',
    width: theme.spacing.modalIconCircle,
  },
  title: {
    color: theme.colors.title,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.modalTitle,
    marginTop: theme.spacing.medium,
    textAlign: 'center',
  },
  message: {
    color: theme.colors.text,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.body,
    marginTop: theme.spacing.small,
    textAlign: 'center',
  },
  buttonArea: {
    alignSelf: 'stretch',
  },
  secondaryButton: {
    marginTop: theme.spacing.medium,
    paddingVertical: theme.spacing.small,
  },
  secondaryButtonText: {
    color: theme.colors.subtitle,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.typography.body,
    textAlign: 'center',
  },
});
