import { render, screen, userEvent } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';

import ChatScreen from '../src/app/chat/[id]';
import { backendApi } from '../src/services/api';

jest.mock('../src/services/tutorReservations', () => ({
  listMyReservations: jest.fn(async () => ({ items: [require('../test-utils/reservations').AWAITING_PAYMENT], total: 1 })),
}));

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('../src/services/api', () => ({
  backendApi: { get: jest.fn() },
}));

const mockedParams = useLocalSearchParams as jest.Mock;
const mockedGet = backendApi.get as jest.Mock;

async function renderConversation(role?: 'host' | 'tutor') {
  mockedParams.mockReturnValue({
    id: role === 'host' ? 'host-current' : 'host-demo-1',
    conversationId: 'reservation-awaiting-payment',
    ...(role ? { role } : {}),
  });
  await render(<ChatScreen />);
  const user = userEvent.setup();
  await screen.findByRole('header', { name: 'Recanto Pata Mansa' });
  return user;
}

describe('Chat a partir da contratação', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('Tutor abre o histórico da contratação sem buscar o Host na API', async () => {
    await renderConversation();

    expect(mockedGet).not.toHaveBeenCalled();
    expect(screen.getByText('Olá! Sou o Assistente da Hospetse. Posso tirar dúvidas sobre a rotina, o espaço e os cuidados desta hospedagem.')).toBeOnTheScreen();
  });

  test('Host abre a mesma conversa e envia mensagem como Host', async () => {
    const user = await renderConversation('host');

    expect(screen.getByText('Atendimento da contratação')).toBeOnTheScreen();
    await user.type(screen.getByLabelText('Mensagem'), 'Posso ajudar com os detalhes do serviço.');
    await user.press(screen.getByRole('button', { name: 'Enviar mensagem' }));

    expect(screen.getByText('Posso ajudar com os detalhes do serviço.')).toBeOnTheScreen();
  });
});
