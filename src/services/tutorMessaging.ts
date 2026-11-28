import type { ChatMessage } from '../constants/sampleChat';
import { formatTime } from '../utils/chat';
import { ConversationRole, getMockConversation, MockConversation } from './tutorConversations';
import type { TutorReservationStatus } from './tutorReservations';

type MessageListener = (message: ChatMessage) => void;

type ConversationState = {
  conversation: MockConversation;
  messages: ChatMessage[];
  listeners: Set<MessageListener>;
};

export type MockMessagingConnection = {
  conversation: MockConversation;
  canSend: boolean;
  send: (text: string) => void;
  close: () => void;
};

const conversations = new Map<string, ConversationState>();
const CLOSED_STATUSES: TutorReservationStatus[] = ['completed', 'cancelled'];

function isClosed(status: TutorReservationStatus): boolean {
  return CLOSED_STATUSES.includes(status);
}

function stateFor(conversationId: string, conversation: MockConversation): ConversationState {
  const existing = conversations.get(conversationId);
  if (existing) {
    return existing;
  }
  const state = { conversation, messages: [...conversation.messages], listeners: new Set<MessageListener>() };
  conversations.set(conversationId, state);
  return state;
}

// Simula o WebSocket da TSK-01 enquanto o contrato real não está publicado.
export async function openMockMessaging(
  conversationId: string,
  hostId: string,
  role: ConversationRole,
  onMessage: MessageListener,
): Promise<MockMessagingConnection> {
  const conversation = await getMockConversation(conversationId, hostId);
  const state = stateFor(conversationId, conversation);
  state.listeners.add(onMessage);

  return {
    conversation: { ...state.conversation, messages: [...state.messages] },
    canSend: !isClosed(state.conversation.status),
    send: (text: string) => {
      const clean = text.trim();
      if (!clean || isClosed(state.conversation.status)) {
        return;
      }
      const message: ChatMessage = {
        id: `mock-${conversationId}-${Date.now()}-${state.messages.length}`,
        author: role,
        day: 'Hoje',
        time: formatTime(new Date()),
        text: clean,
      };
      state.messages.push(message);
      state.listeners.forEach((listener) => listener(message));
    },
    close: () => {
      state.listeners.delete(onMessage);
    },
  };
}

export function clearMockMessaging(): void {
  conversations.clear();
}
