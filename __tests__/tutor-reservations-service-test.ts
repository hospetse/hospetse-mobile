import { AxiosError, AxiosResponse } from 'axios';

import { backendApi } from '../src/services/api';
import { listMyReservations } from '../src/services/tutorReservations';

jest.mock('../src/services/api', () => ({
  backendApi: { get: jest.fn() },
}));

const mockedGet = backendApi.get as jest.Mock;

function apiError(status: number, code: string): AxiosError {
  return new AxiosError('Erro HTTP', 'ERR_BAD_REQUEST', undefined, undefined, { status, data: { code } } as AxiosResponse);
}

describe('Minhas contratações pela API', () => {
  beforeEach(() => jest.clearAllMocks());

  test('converte o item do back-end para o formato do App', async () => {
    mockedGet.mockResolvedValue({
      data: {
        items: [{
          id: 'c-1',
          type: 'visita',
          status: 'accepted',
          statusLabel: 'Confirmada',
          provider: { id: 'p-1', name: 'Sitter da Vila', city: 'Maringá', pictureUrl: null },
          pet: { id: 'pet-1', name: 'Luna' },
          startDate: '2026-12-10',
          endDate: null,
          totalValue: 80,
        }],
        page: 1,
        pageSize: 50,
        total: 1,
      },
    });

    const page = await listMyReservations();

    expect(mockedGet).toHaveBeenCalledWith('/api/v1/me/contracts', { params: { pageSize: 50 } });
    expect(page).toEqual({
      total: 1,
      items: [{
        id: 'c-1',
        status: 'confirmed',
        hostId: 'p-1',
        hostName: 'Sitter da Vila',
        hostLocation: 'Maringá',
        hostPicture: null,
        petId: 'pet-1',
        petName: 'Luna',
        startDate: '2026-12-10',
        endDate: '2026-12-10',
        totalValue: 80,
        serviceType: 'Pet Sitter',
      }],
    });
  });

  test('conta sem perfil de Tutor recebe lista vazia em vez de erro', async () => {
    mockedGet.mockRejectedValue(apiError(403, 'PROFILE_INCOMPLETE'));

    await expect(listMyReservations()).resolves.toEqual({ items: [], total: 0 });
  });

  test('outros erros continuam chegando à tela', async () => {
    mockedGet.mockRejectedValue(apiError(403, 'ACCOUNT_RESTRICTED'));

    await expect(listMyReservations()).rejects.toBeInstanceOf(AxiosError);
  });
});
