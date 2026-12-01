import { formatDate, startOfDay } from '../utils/calendar';
import { formatTime } from '../utils/chat';
import { backendApi } from './api';

export type ConversationRole = 'tutor' | 'host';

// Conversa da contratação (POST /api/v1/contracts/:id/conversation, #548). open: false = só leitura
export type Conversation = {
  id: string;
  contractId: string;
  // Papel de quem abriu (back-end da #629). Opcional até o back-end com o campo estar no ar
  role?: ConversationRole;
  participants: { tutor: { name: string }; host: { name: string } };
  open: boolean;
};

// Balão do chat. mine = de quem está vendo (fica à direita); pending = enviada e ainda sem confirmação
export type ChatMessage = {
  id: string;
  author: ConversationRole;
  authorName?: string | null;
  mine: boolean;
  pending?: boolean;
  // Rótulo do dia que separa as mensagens ("Hoje", "Ontem", 28/11/2026)
  day: string;
  // 09:20
  time: string;
  text: string;
};

// Mensagem gravada, igual no histórico e no WebSocket (#551)
export type ApiMessage = {
  id: string;
  author: { role: ConversationRole; name: string | null };
  text: string;
  sentAt: string;
};

// Cria a conversa na primeira abertura e devolve a mesma nas seguintes, para o Tutor e para o Host
export async function openConversation(contractId: string): Promise<Conversation> {
  const { data } = await backendApi.post<Conversation>(`/api/v1/contracts/${encodeURIComponent(contractId)}/conversation`);
  return data;
}

// Página 1 = mensagens mais recentes, da mais antiga para a mais nova.
// shortcut: só as 50 últimas; carregar as anteriores ao rolar para cima quando as conversas crescerem
export async function listMessages(
  conversationId: string,
): Promise<{ items: ApiMessage[]; open: boolean; role?: ConversationRole }> {
  const { data } = await backendApi.get<{ items: ApiMessage[]; open: boolean; role?: ConversationRole }>(
    `/api/v1/conversations/${encodeURIComponent(conversationId)}/messages`,
    { params: { pageSize: 50 } },
  );
  return { items: data.items, open: data.open, role: data.role };
}

// Balão do chat. "mine" põe a mensagem à direita para quem está vendo, seja Tutor ou Host
export function toChatMessage(message: ApiMessage, viewer: ConversationRole, now = new Date()): ChatMessage {
  const sentAt = new Date(message.sentAt);
  return {
    id: message.id,
    author: message.author.role,
    authorName: message.author.name,
    mine: message.author.role === viewer,
    day: dayLabel(sentAt, now),
    time: formatTime(sentAt),
    text: message.text,
  };
}

function dayLabel(date: Date, now: Date): string {
  const days = Math.round((startOfDay(now).getTime() - startOfDay(date).getTime()) / (24 * 60 * 60 * 1000));
  if (days === 0) return 'Hoje';
  if (days === 1) return 'Ontem';
  return formatDate(date);
}
