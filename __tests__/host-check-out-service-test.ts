import { backendApi } from '../src/services/api';
import {
  checkOutHostStay,
  hostCheckOutErrorMessage,
  listInProgressHostStays,
  USE_SAMPLE_STAYS,
} from '../src/services/hostReservations';
import { apiError, networkError } from '../test-utils/http';

jest.mock('../src/services/api', () => ({ backendApi: { get: jest.fn(), patch: jest.fn() } }));

const mockedGet = backendApi.get as jest.Mock;
const mockedPatch = backendApi.patch as jest.Mock;

const IN_PROGRESS_ITEM = {
  id: 'reservation-1',
  status: 'checked_in',
  startDate: '2026-11-28',
  endDate: '2026-12-02',
  totalValue: 480,
  checkedInAt: '2026-11-28T12:00:00.000Z',
  tutor: { name: 'Carlos Mendes', phone: '(43) 90000-0000', address: null },
  pet: { name: 'Thor', species: 'dog', size: 'medium', breed: 'Labrador' },
};

describe('Serviço de hospedagens em andamento com a API real', () => {
  beforeEach(() => jest.clearAllMocks());

  test('usa a API real por padrão, sem dados de exemplo', () => {
    expect(USE_SAMPLE_STAYS).toBe(false);
  });

  test('lista as hospedagens com GET /api/v1/me/host/reservations e status=checked_in', async () => {
    mockedGet.mockResolvedValue({ data: { items: [IN_PROGRESS_ITEM], page: 1, pageSize: 50, total: 1 } });

    const stays = await listInProgressHostStays();

    expect(mockedGet).toHaveBeenCalledWith('/api/v1/me/host/reservations', {
      params: { status: 'checked_in', page: 1, pageSize: 50 },
    });
    expect(stays).toEqual([IN_PROGRESS_ITEM]);
  });

  test('falha de rede ao listar é propagada para a tela', async () => {
    mockedGet.mockRejectedValue(networkError());
    await expect(listInProgressHostStays()).rejects.toThrow('Network Error');
  });

  test('check-out usa PATCH em /api/v1/reservations/{id}/check-out e devolve a conclusão', async () => {
    mockedPatch.mockResolvedValue({
      data: { id: 'reservation-1', status: 'completed', checkedOutAt: '2026-12-02T18:00:00.000Z' },
    });

    const result = await checkOutHostStay('reservation-1');

    expect(mockedPatch).toHaveBeenCalledWith('/api/v1/reservations/reservation-1/check-out');
    expect(result).toEqual({ id: 'reservation-1', status: 'completed', checkedOutAt: '2026-12-02T18:00:00.000Z' });
  });

  test('check-out repetido (409), hospedagem inexistente (404) e falha de rede chegam à tela com o código', async () => {
    mockedPatch
      .mockRejectedValueOnce(apiError(409, 'RESERVATION_NOT_IN_PROGRESS'))
      .mockRejectedValueOnce(apiError(404, 'NOT_FOUND'))
      .mockRejectedValueOnce(networkError());

    await expect(checkOutHostStay('reservation-1')).rejects.toMatchObject({
      response: { status: 409, data: { code: 'RESERVATION_NOT_IN_PROGRESS' } },
    });
    await expect(checkOutHostStay('reservation-1')).rejects.toMatchObject({
      response: { status: 404, data: { code: 'NOT_FOUND' } },
    });
    await expect(checkOutHostStay('reservation-1')).rejects.toThrow('Network Error');
  });

  test('cada erro da API vira a mensagem da tela', () => {
    expect(hostCheckOutErrorMessage(apiError(409, 'RESERVATION_NOT_IN_PROGRESS'))).toBe(
      'Esta hospedagem não está mais em andamento. Atualize a lista para conferir.',
    );
    expect(hostCheckOutErrorMessage(apiError(404, 'NOT_FOUND'))).toBe('Não encontramos esta hospedagem. Atualize a lista e tente de novo.');
    expect(hostCheckOutErrorMessage(networkError())).toBe(
      'Não foi possível conectar. Verifique sua internet e tente de novo.',
    );
  });
});
