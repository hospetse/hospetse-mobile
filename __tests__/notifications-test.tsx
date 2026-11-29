import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import NotificationsScreen from '../src/app/notificacoes';
import { listMyNotifications } from '../src/services/notifications';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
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

const mockedList = listMyNotifications as jest.Mock;

describe('Notificações', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('mostra as notificações e abre a contratação relacionada', async () => {
    mockedList.mockResolvedValue({
      items: [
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
      ],
      page: 1,
      pageSize: 20,
      total: 2,
    });

    const view = await render(<NotificationsScreen />);

    expect(await view.findByText('Pagamento aprovado')).toBeTruthy();
    expect(view.getByText('Nova mensagem')).toBeTruthy();
    fireEvent.press(view.getByRole('button', { name: /Pagamento aprovado/ }));

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/minhas-contratacoes',
      params: { notificationId: 'contract-1' },
    });
  });

  test('mostra o estado vazio quando não há notificações', async () => {
    mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });

    const view = await render(<NotificationsScreen />);

    expect(await view.findByText('Você não tem notificações')).toBeTruthy();
    expect(view.getByText('Quando algo importante acontecer, o aviso aparecerá aqui.')).toBeTruthy();
  });

  test('permite tentar novamente quando a carga falha', async () => {
    mockedList.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    });

    const view = await render(<NotificationsScreen />);

    await waitFor(() => expect(view.getByText('Algo deu errado')).toBeTruthy());
    fireEvent.press(view.getByRole('button', { name: 'Tentar novamente' }));

    expect(await view.findByText('Você não tem notificações')).toBeTruthy();
  });
});
