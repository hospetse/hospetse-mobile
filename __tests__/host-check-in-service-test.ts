import { backendApi } from '../src/services/api';
import { checkInHostStay, hostCheckInErrorMessage, listAcceptedHostStays } from '../src/services/hostReservations';
import { apiError, networkError } from '../test-utils/http';

jest.mock('../src/services/api', () => ({ backendApi: { get: jest.fn(), patch: jest.fn() } }));

const mockedGet = backendApi.get as jest.Mock;
const mockedPatch = backendApi.patch as jest.Mock;

const ACCEPTED_ITEM = {
  id: 'reservation-1',
  status: 'accepted',
  startDate: '2026-11-28',
  endDate: '2026-12-02',
  totalValue: 480,
  checkedInAt: null,
  tutor: { name: 'Carlos Mendes' },
  pet: { name: 'Thor', species: 'dog', size: 'medium', breed: 'Labrador' },
};

describe('Serviço de check-in com a API real', () => {
  beforeEach(() => jest.clearAllMocks());

  test('lista as aceitas com GET /api/v1/me/host/reservations e status=accepted', async () => {
    mockedGet.mockResolvedValue({ data: { items: [ACCEPTED_ITEM], page: 1, pageSize: 50, total: 1 } });

    const stays = await listAcceptedHostStays();

    expect(mockedGet).toHaveBeenCalledWith('/api/v1/me/host/reservations', {
      params: { status: 'accepted', page: 1, pageSize: 50 },
    });
    expect(stays).toEqual([ACCEPTED_ITEM]);
  });

  test('check-in usa PATCH em /api/v1/reservations/{id}/check-in e devolve o status', async () => {
    mockedPatch.mockResolvedValue({ data: { id: 'reservation-1', status: 'checked_in', checkedInAt: '2026-11-28T12:00:00.000Z' } });

    const result = await checkInHostStay('reservation-1');

    expect(mockedPatch).toHaveBeenCalledWith('/api/v1/reservations/reservation-1/check-in');
    expect(result).toEqual({ id: 'reservation-1', status: 'checked_in', checkedInAt: '2026-11-28T12:00:00.000Z' });
  });

  test('check-in fora do prazo (409), reserva não confirmada (409) e falha de rede chegam à tela', async () => {
    mockedPatch
      .mockRejectedValueOnce(apiError(409, 'CHECK_IN_TOO_EARLY'))
      .mockRejectedValueOnce(apiError(409, 'RESERVATION_NOT_CONFIRMED'))
      .mockRejectedValueOnce(networkError());

    await expect(checkInHostStay('reservation-1')).rejects.toMatchObject({
      response: { status: 409, data: { code: 'CHECK_IN_TOO_EARLY' } },
    });
    await expect(checkInHostStay('reservation-1')).rejects.toMatchObject({
      response: { status: 409, data: { code: 'RESERVATION_NOT_CONFIRMED' } },
    });
    await expect(checkInHostStay('reservation-1')).rejects.toThrow('Network Error');
  });

  test('cada erro do check-in vira a mensagem da tela', () => {
    expect(hostCheckInErrorMessage(apiError(409, 'CHECK_IN_TOO_EARLY'))).toBe(
      'Ainda não é a data de início da hospedagem. O check-in libera no dia da chegada do pet.',
    );
    expect(hostCheckInErrorMessage(apiError(404, 'NOT_FOUND'))).toBe('Não encontramos esta hospedagem. Atualize a lista e tente de novo.');
    expect(hostCheckInErrorMessage(apiError(500, 'INTERNAL_ERROR'))).toBe(
      'Não foi possível fazer o check-in agora. Tente de novo em instantes.',
    );
  });
});