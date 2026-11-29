import { backendApi } from '../src/services/api';
import { listMyNotifications } from '../src/services/notifications';

jest.mock('../src/services/api', () => ({
  backendApi: { get: jest.fn() },
}));

const mockedGet = backendApi.get as jest.Mock;

describe('serviço de notificações', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('busca as notificações do usuário e mantém as mais recentes primeiro', async () => {
    mockedGet.mockResolvedValue({
      data: {
        items: [
          {
            id: 'older',
            type: 'reservation_accepted',
            reference: { type: 'contract', id: 'contract-older' },
            read: true,
            createdAt: '2026-11-27T10:00:00.000Z',
          },
          {
            id: 'newer',
            type: 'payment_approved',
            reference: { type: 'contract', id: 'contract-newer' },
            read: false,
            createdAt: '2026-11-28T10:00:00.000Z',
          },
        ],
        page: 1,
        pageSize: 20,
        total: 2,
      },
    });

    const page = await listMyNotifications();

    expect(mockedGet).toHaveBeenCalledWith('/api/v1/me/notifications', {
      params: { page: 1, pageSize: 20 },
    });
    expect(page.items.map((item) => item.id)).toEqual(['newer', 'older']);
  });

  test('rejeita resposta sem uma lista de itens', async () => {
    mockedGet.mockResolvedValue({ data: { total: 0 } });

    await expect(listMyNotifications()).rejects.toThrow('Resposta de notificações inválida');
  });
});
