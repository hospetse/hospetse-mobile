import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { theme } from '../constants/theme';
import type { ChatMessage } from '../services/conversations';

type ChatBubbleProps = {
  // Nome da outra pessoa da contratação, quando a mensagem não traz o nome de quem escreveu
  contactName: string;
  message: ChatMessage;
  // Só nas mensagens da outra pessoa da contratação (#417)
  onReport?: () => void;
};

// Balão de uma mensagem da conversa da contratação. Quem está vendo fica à direita, em laranja; a outra pessoa fica à
// esquerda, com o nome e o selo do papel dela (Host: "Atendimento Humano"; Tutor: "Tutor")
export function ChatBubble({ contactName, message, onReport }: ChatBubbleProps) {
  const authorName = message.mine ? 'Você' : (message.authorName ?? contactName);
  const tag = message.author === 'host' ? 'Atendimento Humano' : 'Tutor';

  return (
    <View style={[styles.row, message.mine && styles.rowMine]}>
      {!message.mine ? (
        <Text style={styles.author}>
          {authorName}
          {'  '}
          <Text style={styles.tag}>{tag}</Text>
        </Text>
      ) : null}

      <View
        accessible
        accessibilityLabel={`${authorName}, ${message.time}: ${message.text}`}
        style={[styles.bubble, message.mine ? styles.bubbleMine : styles.bubbleOther]}
      >
        <Text style={[styles.text, message.mine && styles.textMine]}>{message.text}</Text>
        <Text style={[styles.time, message.mine && styles.timeMine]}>{message.pending ? 'Enviando…' : message.time}</Text>
      </View>

      {onReport ? (
        <TouchableOpacity
          accessibilityLabel={`Denunciar mensagem de ${authorName}`}
          accessibilityRole="button"
          onPress={onReport}
        >
          <Text style={styles.report}>Denunciar</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  report: {
    color: theme.colors.error,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.captionSmall,
    marginTop: theme.spacing.tiny,
  },
  row: {
    alignItems: 'flex-start',
    gap: theme.spacing.tiny,
  },
  rowMine: {
    alignItems: 'flex-end',
  },
  author: {
    color: theme.colors.title,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.typography.caption,
  },
  tag: {
    color: theme.colors.subtitle,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.typography.caption,
  },
  bubble: {
    borderRadius: theme.radius.card,
    gap: theme.spacing.tiny,
    maxWidth: '80%',
    paddingHorizontal: theme.spacing.medium,
    paddingVertical: theme.spacing.small,
  },
  bubbleOther: {
    backgroundColor: theme.colors.selectedTint,
    borderColor: theme.colors.rangeFill,
    borderTopLeftRadius: theme.radius.calendarMark,
    borderWidth: 1,
  },
  bubbleMine: {
    backgroundColor: theme.colors.button,
    borderTopRightRadius: theme.radius.calendarMark,
  },
  text: {
    color: theme.colors.text,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.body,
  },
  textMine: {
    color: theme.colors.white,
  },
  time: {
    alignSelf: 'flex-end',
    color: theme.colors.placeholder,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.captionSmall,
  },
  timeMine: {
    color: theme.colors.white,
  },
});
