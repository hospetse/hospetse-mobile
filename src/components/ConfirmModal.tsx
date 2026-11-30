import { Modal, StyleSheet, Text, View } from 'react-native';

import { theme } from '../constants/theme';
import { Button } from './Button';
import { Icon } from './Icon';
import { OutlineButton } from './OutlineButton';

type ConfirmModalProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmTitle: string;
  cancelTitle?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

// Pedido de confirmação por cima da tela. Funciona no celular e no navegador (o Alert nativo não aparece no web).
export function ConfirmModal({
  visible,
  title,
  message,
  confirmTitle,
  cancelTitle = 'Cancelar',
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  return (
    <Modal animationType="fade" onRequestClose={onCancel} transparent visible={visible}>
      <View style={styles.overlay}>
        <View style={styles.scrim} />
        <View accessibilityViewIsModal style={styles.card}>
          <View style={styles.iconCircle}>
            <Icon color={theme.colors.icon} name="pets" size={theme.spacing.modalIcon} />
          </View>
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.buttonArea}>
            <Button onPress={onConfirm} title={confirmTitle} />
            <OutlineButton onPress={onCancel} title={cancelTitle} />
          </View>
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
    gap: theme.spacing.small,
  },
});
