import { StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

import { theme } from '../constants/theme';
import { Icon } from './Icon';

type ChatInputProps = {
  disabled?: boolean;
  onChangeText: (text: string) => void;
  onSend: () => void;
  value: string;
};

// Campo de mensagem do chat: só texto, que é o que a conversa aceita (#551)
export function ChatInput({ disabled = false, onChangeText, onSend, value }: ChatInputProps) {
  const canSend = !disabled && value.trim().length > 0;

  return (
    <View style={styles.container}>
      <TextInput
        accessibilityLabel="Mensagem"
        multiline
        editable={!disabled}
        onChangeText={onChangeText}
        placeholder="Escreva sua mensagem"
        placeholderTextColor={theme.colors.placeholder}
        style={styles.input}
        value={value}
      />
      <TouchableOpacity
        accessibilityLabel="Enviar mensagem"
        accessibilityRole="button"
        accessibilityState={{ disabled: !canSend }}
        disabled={!canSend}
        onPress={onSend}
        style={[styles.send, !canSend && styles.sendDisabled]}
      >
        <Icon color={theme.colors.white} name="send" size={theme.icon.medium} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: theme.spacing.small,
  },
  input: {
    backgroundColor: theme.colors.input,
    borderRadius: theme.radius.input,
    color: theme.colors.text,
    flex: 1,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.body,
    maxHeight: theme.spacing.chatInput * 3,
    minHeight: theme.spacing.chatInput,
    paddingHorizontal: theme.spacing.medium,
    paddingVertical: theme.spacing.medium,
  },
  send: {
    alignItems: 'center',
    backgroundColor: theme.colors.button,
    borderRadius: theme.radius.round,
    height: theme.spacing.chatInput,
    justifyContent: 'center',
    width: theme.spacing.chatInput,
  },
  sendDisabled: {
    opacity: 0.5,
  },
});
