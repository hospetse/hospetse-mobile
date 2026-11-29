import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import NotificationsScreen from '../src/app/notificacoes';
import { listMyNotifications } from '../src/services/notifications';
import { listMyReservations } from '../src/services/tutorReservations';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
}));
jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return {
    SafeAreaView: View,
  };
});
jest.mock('expo-blur', () => ({
  BlurView: 'View',
}));
jest.mock('../src/services/notifications', () => ({
  listMyNotifications: jest.fn(),
}));
jest.mock('../src/services/tutorReservations', () => ({
  listMyReservations: jest.fn(),
}));

const mockedList = listMyNotifications as jest.Mock;
const mockedReservations = listMyReservations as jest.Mock;
const mockedParams = useLocalSearchParams as jest.Mock;

function page(items: unknown[]) {
  return { items, page: 1, pageSize: 20, total: items.length };
}

describe('Notificações', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedParams.mockReturnValue({});
    mockedReservations.mockResolvedValue(page([]));
  });

  test('mostra as notificações e abre a contratação relacionada', async () => {
    mockedList.mockResolvedValue(page([
      {
        id: 'notification-new',
        type: 'payment_approved',
        reference: { type: 'contract', id: 'contract-1' },
        read: false,
        createdAt: '2026-11-28T14:30:00.000Z',
      },
      {
        id: 'notification-old',
        type: 'new_message',
        reference: { type: 'conversation', id: 'conversation-1' },
        read: true,
        createdAt: '2026-11-27T14:30:00.000Z',
      },
    ]));

    const view = await render(<NotificationsScreen />);

    expect(await view.findByText('Pagamento aprovado')).toBeTruthy();
    expect(view.getByText('Nova mensagem')).toBeTruthy();
    fireEvent.press(view.getByRole('button', { name: /Pagamento aprovado/ }));

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/minhas-contratacoes',
      params: { notificationId: 'contract-1' },
    });
  });

  test('abre a conversa do Tutor com o host da contratação', async () => {
    mockedList.mockResolvedValue(page([{
      id: 'notification-message',
      type: 'new_message',
      reference: { type: 'conversation', id: 'conversation-1' },
      read: false,
      createdAt: '2026-11-28T14:30:00.000Z',
    }]));
    mockedReservations.mockResolvedValue(page([{ id: 'conversation-1', hostId: 'host-1' }]));

    const view = await render(<NotificationsScreen />);
    fireEvent.press(await view.findByRole('button', { name: /Nova mensagem/ }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith({
      pathname: '/chat/[id]',
      params: { id: 'host-1', conversationId: 'conversation-1', role: 'tutor' },
    }));
  });

  test('abre notificações de contratação do Host na fila do Host', async () => {
    mockedParams.mockReturnValue({ role: 'host' });
    mockedList.mockResolvedValue(page([{
      id: 'notification-request',
      type: 'reservation_requested',
      reference: { type: 'contract', id: 'contract-1' },
      read: false,
      createdAt: '2026-11-28T14:30:00.000Z',
    }]));

    const view = await render(<NotificationsScreen />);
    fireEvent.press(await view.findByRole('button', { name: /Nova solicitação de reserva/ }));

    expect(router.push).toHaveBeenCalledWith('/reservas');
  });

  test('abre uma conversa do Host com o papel correto', async () => {
    mockedParams.mockReturnValue({ role: 'host' });
    mockedList.mockResolvedValue(page([{
      id: 'notification-message',
      type: 'new_message',
      reference: { type: 'conversation', id: 'conversation-1' },
      read: false,
      createdAt: '2026-11-28T14:30:00.000Z',
    }]));

    const view = await render(<NotificationsScreen />);
    fireEvent.press(await view.findByRole('button', { name: /Nova mensagem/ }));

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/chat/[id]',
      params: { id: 'host-current', conversationId: 'conversation-1', role: 'host' },
    });
  });

  test('mostra erro quando não consegue resolver a conversa do Tutor', async () => {
    mockedList.mockResolvedValue(page([{
      id: 'notification-message',
      type: 'new_message',
      reference: { type: 'conversation', id: 'conversation-1' },
      read: false,
      createdAt: '2026-11-28T14:30:00.000Z',
    }]));
    mockedReservations.mockRejectedValue(new Error('network'));

    const view = await render(<NotificationsScreen />);
    fireEvent.press(await view.findByRole('button', { name: /Nova mensagem/ }));

    expect(await view.findByText('Não foi possível abrir a conversa. Tente novamente.')).toBeTruthy();
    expect(router.push).not.toHaveBeenCalled();
  });

  test('mostra o estado vazio quando não há notificações', async () => {
    mockedList.mockResolvedValue(page([]));

    const view = await render(<NotificationsScreen />);

    expect(await view.findByText('Você não tem notificações')).toBeTruthy();
    expect(view.getByText('Quando algo importante acontecer, o aviso aparecerá aqui.')).toBeTruthy();
  });

  test('permite tentar novamente quando a carga falha', async () => {
    mockedList.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce(page([]));

    const view = await render(<NotificationsScreen />);
    await waitFor(() => expect(view.getByText('Algo deu errado')).toBeTruthy());
    fireEvent.press(view.getByRole('button', { name: 'Tentar novamente' }));

    expect(await view.findByText('Você não tem notificações')).toBeTruthy();
  });
});
