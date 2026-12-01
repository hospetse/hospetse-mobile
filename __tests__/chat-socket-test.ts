import { ChatDeps, ChatHandlers, connectChat } from '../src/services/chatSocket';
import { SessionExpiredError } from '../src/services/api';

jest.mock('../src/services/api', () => {
  class SessionExpiredError extends Error {}
  return { refreshAccessToken: jest.fn(), SessionExpiredError };
});
jest.mock('../src/services/token-storage', () => ({ getAccessToken: jest.fn() }));

// WebSocket de mentira: guarda o que o App mandou e deixa o teste simular o servidor
class FakeSocket {
  static all: FakeSocket[] = [];
  readyState = 0;
  sent: Record<string, unknown>[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  onclose: ((event: { code: number }) => void) | null = null;
  constructor(public url: string, public token: string) {
    FakeSocket.all.push(this);
  }
  send(data: string) {
    this.sent.push(JSON.parse(data));
  }
  close() {
    this.onclose?.({ code: 1000 });
  }
  open() {
    this.readyState = 1;
    this.onopen?.();
  }
  receive(payload: object) {
    this.onmessage?.({ data: JSON.stringify(payload) });
  }
  drop(code = 1006) {
    this.onclose?.({ code });
  }
}

const flush = () => new Promise<void>((resolve) => setImmediate(() => resolve()));
const latest = () => FakeSocket.all[FakeSocket.all.length - 1];

function setup(overrides: Partial<ChatDeps> = {}) {
  let next = 0;
  const handlers: ChatHandlers = { onJoined: jest.fn(), onMessage: jest.fn(), onReconnected: jest.fn(), onError: jest.fn() };
  const deps: ChatDeps = {
    createSocket: (url, token) => new FakeSocket(url, token),
    getToken: jest.fn(async () => 'token-1'),
    refreshToken: jest.fn(async () => 'token-2'),
    newClientId: () => `client-${(next += 1)}`,
    ...overrides,
  };
  const connection = connectChat('conv-1', handlers, deps);
  return { connection, handlers, deps };
}

const MESSAGE = { id: 'm-1', author: { role: 'tutor', name: 'Ana' }, text: 'oi', sentAt: '2026-12-01T10:00:00.000Z' };

describe('Canal do chat (WebSocket)', () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] });
    FakeSocket.all = [];
  });
  afterEach(() => jest.useRealTimers());

  test('conecta com o token no header, entra na sala e envia com clientId', async () => {
    const { connection, handlers } = setup();
    await flush();
    const socket = latest();
    expect(socket.token).toBe('token-1');
    expect(socket.url).toMatch(/\/ws$/);

    socket.open();
    expect(socket.sent).toEqual([{ type: 'join', conversationId: 'conv-1' }]);
    socket.receive({ type: 'joined', conversationId: 'conv-1', open: true });
    expect(handlers.onJoined).toHaveBeenCalledWith(true);

    expect(connection.send('oi')).toBe('client-1');
    expect(socket.sent[1]).toEqual({ type: 'send', conversationId: 'conv-1', text: 'oi', clientId: 'client-1' });

    socket.receive({ type: 'message', conversationId: 'conv-1', clientId: 'client-1', message: MESSAGE });
    expect(handlers.onMessage).toHaveBeenCalledWith(MESSAGE, 'client-1');
  });

  test('mensagem enviada antes do join sai depois que entra na sala', async () => {
    const { connection } = setup();
    await flush();
    connection.send('oi');
    latest().open();
    expect(latest().sent).toEqual([{ type: 'join', conversationId: 'conv-1' }]);

    latest().receive({ type: 'joined', conversationId: 'conv-1', open: true });
    expect(latest().sent[1]).toEqual({ type: 'send', conversationId: 'conv-1', text: 'oi', clientId: 'client-1' });
  });

  test('queda de conexão: reconecta, avisa para buscar o histórico e reenvia a pendente com o mesmo clientId', async () => {
    const { connection, handlers } = setup();
    await flush();
    latest().open();
    latest().receive({ type: 'joined', conversationId: 'conv-1', open: true });
    connection.send('oi');

    latest().drop();
    await jest.advanceTimersByTimeAsync(1000);
    await flush();
    const second = latest();
    expect(FakeSocket.all).toHaveLength(2);

    second.open();
    second.receive({ type: 'joined', conversationId: 'conv-1', open: true });
    expect(handlers.onReconnected).toHaveBeenCalled();
    expect(second.sent).toEqual([
      { type: 'join', conversationId: 'conv-1' },
      { type: 'send', conversationId: 'conv-1', text: 'oi', clientId: 'client-1' },
    ]);
  });

  test('mensagem confirmada não é reenviada depois da reconexão', async () => {
    const { connection } = setup();
    await flush();
    latest().open();
    latest().receive({ type: 'joined', conversationId: 'conv-1', open: true });
    connection.send('oi');
    latest().receive({ type: 'message', conversationId: 'conv-1', clientId: 'client-1', message: MESSAGE });

    latest().drop();
    await jest.advanceTimersByTimeAsync(1000);
    await flush();
    latest().open();
    latest().receive({ type: 'joined', conversationId: 'conv-1', open: true });
    expect(latest().sent).toEqual([{ type: 'join', conversationId: 'conv-1' }]);
  });

  test('token vencido (4001): renova pelo refresh e reconecta com o token novo', async () => {
    const { deps } = setup();
    await flush();
    latest().open();
    latest().receive({ type: 'joined', conversationId: 'conv-1', open: true });

    latest().drop(4001);
    await flush();
    await jest.advanceTimersByTimeAsync(1000);
    await flush();
    expect(deps.refreshToken).toHaveBeenCalledTimes(1);
    expect(latest().token).toBe('token-2');
  });

  test('refresh recusado avisa sessão expirada e não reconecta', async () => {
    const { handlers } = setup({ refreshToken: jest.fn(async () => { throw new SessionExpiredError(); }) });
    await flush();
    latest().open();
    latest().drop(4001);
    await flush();
    await jest.advanceTimersByTimeAsync(5000);

    expect(handlers.onError).toHaveBeenCalledWith('SESSION_EXPIRED');
    expect(FakeSocket.all).toHaveLength(1);
  });

  test('fechar a tela encerra o canal sem reconectar', async () => {
    const { connection } = setup();
    await flush();
    latest().open();
    connection.close();
    await jest.advanceTimersByTimeAsync(5000);

    expect(FakeSocket.all).toHaveLength(1);
  });
});
