import { refreshAccessToken, SessionExpiredError } from './api';
import type { ApiMessage } from './conversations';
import { getAccessToken } from './token-storage';

// Canal de mensagens da conversa (docs/websocket.md do back-end, #551). Mesma porta da API, em /ws
const WS_URL = `${(process.env.EXPO_PUBLIC_API_URL ?? '').replace(/^http/, 'ws')}/ws`;
// Código com que o back-end fecha o túnel quando o access token vence
const TOKEN_EXPIRED = 4001;
const MAX_RETRY_MS = 30000;

type SocketLike = {
  readyState: number;
  send: (data: string) => void;
  close: () => void;
  onopen: (() => void) | null;
  onmessage: ((event: { data: string }) => void) | null;
  onclose: ((event: { code: number }) => void) | null;
};

export type ChatHandlers = {
  onJoined: (open: boolean) => void;
  // clientId volta na confirmação da mensagem que este aparelho enviou
  onMessage: (message: ApiMessage, clientId: string | null) => void;
  // Reconectou depois de uma queda: buscar no histórico o que chegou no meio
  onReconnected: () => void;
  onError: (code: string) => void;
};

export type ChatDeps = {
  createSocket: (url: string, token: string) => SocketLike;
  getToken: () => Promise<string | null>;
  refreshToken: () => Promise<string>;
  newClientId: () => string;
};

// O token vai no header do handshake, nunca na URL (ela aparece em log)
function createSocket(url: string, token: string): SocketLike {
  const WebSocketWithHeaders = WebSocket as unknown as new (
    url: string,
    protocols: undefined,
    options: { headers: Record<string, string> },
  ) => SocketLike;
  return new WebSocketWithHeaders(url, undefined, { headers: { Authorization: `Bearer ${token}` } });
}

const DEFAULT_DEPS: ChatDeps = {
  createSocket,
  getToken: getAccessToken,
  refreshToken: refreshAccessToken,
  newClientId: () => `chat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
};

export type ChatConnection = {
  // Devolve o clientId, que identifica o balão "enviando" até a confirmação
  send: (text: string) => string;
  close: () => void;
};

// Conecta, entra na sala e reconecta sozinho. Mensagem enviada sem confirmação fica pendente e é reenviada com o
// mesmo clientId depois do join: o back-end devolve a já gravada em vez de gravar outra.
export function connectChat(conversationId: string, handlers: ChatHandlers, deps: ChatDeps = DEFAULT_DEPS): ChatConnection {
  const pending = new Map<string, string>();
  let socket: SocketLike | null = null;
  let joined = false;
  let everJoined = false;
  let closed = false;
  let retries = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const write = (payload: object) => socket?.send(JSON.stringify(payload));
  const sendPending = (clientId: string, text: string) => write({ type: 'send', conversationId, text, clientId });

  async function open(token?: string | null) {
    const accessToken = token ?? (await deps.getToken());
    if (closed) return;
    if (!accessToken) {
      handlers.onError('SESSION_EXPIRED');
      return;
    }
    let opened = false;
    const current = deps.createSocket(WS_URL, accessToken);
    socket = current;
    current.onopen = () => {
      opened = true;
      write({ type: 'join', conversationId });
    };
    current.onmessage = (event) => {
      const data = JSON.parse(event.data) as
        | { type: 'joined'; open: boolean }
        | { type: 'message'; clientId: string | null; message: ApiMessage }
        | { type: 'error'; code: string };
      if (data.type === 'joined') {
        joined = true;
        retries = 0;
        handlers.onJoined(data.open);
        if (everJoined) handlers.onReconnected();
        everJoined = true;
        pending.forEach((text, clientId) => sendPending(clientId, text));
      } else if (data.type === 'message') {
        if (data.clientId) pending.delete(data.clientId);
        handlers.onMessage(data.message, data.clientId);
      } else if (data.type === 'error') {
        handlers.onError(data.code);
      }
    };
    current.onclose = (event) => {
      if (socket !== current) return;
      joined = false;
      socket = null;
      if (closed) return;
      // Token vencido (4001) ou primeira recusa do handshake (401): renova pelo refresh antes de tentar de novo.
      // Recusas seguintes são rede: só espera, para não gastar o refresh token sem internet
      if (event.code === TOKEN_EXPIRED || (!opened && retries === 0)) {
        deps.refreshToken().then(
          (fresh) => scheduleOpen(fresh),
          (error: unknown) => (error instanceof SessionExpiredError ? handlers.onError('SESSION_EXPIRED') : scheduleOpen()),
        );
        return;
      }
      scheduleOpen();
    };
  }

  function scheduleOpen(token?: string) {
    if (closed) return;
    const delay = Math.min(1000 * 2 ** retries, MAX_RETRY_MS);
    retries += 1;
    timer = setTimeout(() => void open(token), delay);
  }

  void open();

  return {
    send(text: string) {
      const clientId = deps.newClientId();
      pending.set(clientId, text);
      if (joined) sendPending(clientId, text);
      return clientId;
    },
    close() {
      closed = true;
      if (timer) clearTimeout(timer);
      socket?.close();
      socket = null;
    },
  };
}
