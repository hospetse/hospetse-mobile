import { render, screen, userEvent } from '@testing-library/react-native';
import { act } from 'react';
import { useLocalSearchParams } from 'expo-router';

import ChatScreen from '../src/app/chat/[id]';
import { backendApi } from '../src/services/api';
import { ChatHandlers, connectChat } from '../src/services/chatSocket';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('../src/services/api', () => ({
  backendApi: { get: jest.fn(), post: jest.fn() },
}));

jest.mock('../src/services/chatSocket', () => ({
  connectChat: jest.fn(),
}));

const mockedParams = useLocalSearchParams as jest.Mock;
const mockedGet = backendApi.get as jest.Mock;
const mockedPost = backendApi.post as jest.Mock;
const mockedConnect = connectChat as jest.Mock;

const CONTRACT_ID = '31b90753-3a43-4b15-8379-27b8e1299691';
const CONVERSATION_ID = '3d15ef9c-8b15-4e1c-8da9-e16fa8969086';
const TODAY = new Date().toISOString();

const CONVERSATION = {
  id: CONVERSATION_ID,
  contractId: CONTRACT_ID,
  participants: { tutor: { name: 'Ana Tutora' }, host: { name: 'Hotel Só Cães' } },
  open: true,
  createdAt: TODAY,
};

const HISTORY = {
  items: [{ id: '11111111-1111-4111-8111-111111111111', author: { role: 'host', name: 'Hotel Só Cães' }, text: 'Olá, Ana!', sentAt: TODAY }],
  page: 1,
  pageSize: 50,
  total: 1,
  open: true,
};

let handlers: ChatHandlers;
const sendSpy = jest.fn(() => 'client-1');

function confirmed(text: string, role: 'tutor' | 'host' = 'tutor') {
  return { id: '22222222-2222-4222-8222-222222222222', author: { role, name: role === 'tutor' ? 'Ana Tutora' : 'Hotel Só Cães' }, text, sentAt: TODAY };
}

async function renderChat(params: Record<string, string>, header: string) {
  mockedParams.mockReturnValue(params);
  await render(<ChatScreen />);
  await screen.findByRole('header', { name: header });
  return userEvent.setup();
}

describe('Chat da contratação pela API e pelo WebSocket', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedPost.mockResolvedValue({ data: CONVERSATION });
    mockedGet.mockResolvedValue({ data: HISTORY });
    mockedConnect.mockImplementation((_id: string, nextHandlers: ChatHandlers) => {
      handlers = nextHandlers;
      return { send: sendSpy, close: jest.fn() };
    });
  });

  test('Tutor abre a conversa da contratação, vê o histórico e entra no canal', async () => {
    await renderChat({ id: 'host-1', contractId: CONTRACT_ID }, 'Hotel Só Cães');

    expect(mockedPost).toHaveBeenCalledWith(`/api/v1/contracts/${CONTRACT_ID}/conversation`);
    expect(mockedGet).toHaveBeenCalledWith(`/api/v1/conversations/${CONVERSATION_ID}/messages`, { params: { pageSize: 50 } });
    expect(mockedConnect).toHaveBeenCalledWith(CONVERSATION_ID, expect.any(Object));
    expect(screen.getByText('Olá, Ana!')).toBeOnTheScreen();
    // A conversa real não usa o assistente de exemplo
    expect(screen.queryByText(/Sou o Assistente da Hospetse/)).toBeNull();
  });

  test('mensagem enviada aparece como enviando e é trocada pela confirmada', async () => {
    const user = await renderChat({ id: 'host-1', contractId: CONTRACT_ID }, 'Hotel Só Cães');

    await user.type(screen.getByLabelText('Mensagem'), 'Tudo certo com o Thor?');
    await user.press(screen.getByRole('button', { name: 'Enviar mensagem' }));

    expect(sendSpy).toHaveBeenCalledWith('Tudo certo com o Thor?');
    expect(screen.getByText('Enviando…')).toBeOnTheScreen();
    expect(screen.getByLabelText('Mensagem').props.value).toBe('');

    await act(async () => handlers.onMessage(confirmed('Tudo certo com o Thor?'), 'client-1'));
    expect(screen.getAllByText('Tudo certo com o Thor?')).toHaveLength(1);
    expect(screen.queryByText('Enviando…')).toBeNull();
  });

  test('envio desligado com o campo vazio, sem anexo, áudio, ligar ou contato direto', async () => {
    await renderChat({ id: 'host-1', contractId: CONTRACT_ID }, 'Hotel Só Cães');

    expect(screen.getByRole('button', { name: 'Enviar mensagem' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: /Anexar|Gravar|ligar/i })).toBeNull();
    expect(screen.queryByText(/@|telefone|whatsapp/i)).toBeNull();
  });

  test('mensagem do outro participante chega em tempo real, uma vez só', async () => {
    await renderChat({ id: 'host-1', contractId: CONTRACT_ID }, 'Hotel Só Cães');

    await act(async () => handlers.onMessage(confirmed('Ele comeu tudo!', 'host'), null));
    await act(async () => handlers.onMessage(confirmed('Ele comeu tudo!', 'host'), null));

    expect(screen.getAllByText('Ele comeu tudo!')).toHaveLength(1);
  });

  test('Host abre a mesma conversa com o nome do Tutor no cabeçalho', async () => {
    await renderChat({ id: 'host-current', contractId: CONTRACT_ID, role: 'host' }, 'Ana Tutora');

    expect(screen.getByText('Atendimento da contratação')).toBeOnTheScreen();
  });

  test('pela notificação, abre pelo id da conversa sem criar outra', async () => {
    await renderChat({ id: 'conversation', conversationId: CONVERSATION_ID }, 'Hotel Só Cães');

    expect(mockedPost).not.toHaveBeenCalled();
    expect(mockedConnect).toHaveBeenCalledWith(CONVERSATION_ID, expect.any(Object));
  });

  test('Host que abre pela notificação, sem papel na rota, fica como Host pelo papel do back-end', async () => {
    mockedGet.mockResolvedValue({
      data: { ...HISTORY, role: 'host', items: [...HISTORY.items, { ...confirmed('Oi, sou a Ana'), id: '33333333-3333-4333-8333-333333333333' }] },
    });
    await renderChat({ id: 'conversation', conversationId: CONVERSATION_ID }, 'Ana Tutora');

    expect(screen.getByText('Atendimento da contratação')).toBeOnTheScreen();
    // A mensagem do próprio Host aparece como "Você"; a do Tutor, com o nome dele
    expect(screen.getByLabelText(/^Você, .*: Olá, Ana!$/)).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Ana Tutora, .*: Oi, sou a Ana$/)).toBeOnTheScreen();
  });

  test('contratação encerrada deixa a conversa só leitura', async () => {
    mockedPost.mockResolvedValue({ data: { ...CONVERSATION, open: false } });
    await renderChat({ id: 'host-1', contractId: CONTRACT_ID }, 'Hotel Só Cães');

    expect(screen.getByText('Esta conversa está encerrada.')).toBeOnTheScreen();
  });

  test('sem contratação não há conversa: mostra "Conversa não encontrada" sem chamar a API', async () => {
    mockedParams.mockReturnValue({ id: 'host-1' });
    await render(<ChatScreen />);

    expect(await screen.findByRole('header', { name: 'Conversa não encontrada' })).toBeOnTheScreen();
    expect(mockedPost).not.toHaveBeenCalled();
    expect(mockedConnect).not.toHaveBeenCalled();
  });
});
