import { backendApi } from '../src/services/api';
import { hostRoutineErrorMessage, registerHostRoutine } from '../src/services/hostReservations';
import { apiError, networkError } from '../test-utils/http';

jest.mock('../src/services/api', () => ({ backendApi: { post: jest.fn() } }));

const mockedPost = backendApi.post as jest.Mock;

describe('Serviço da rotina com a API real', () => {
  beforeEach(() => jest.clearAllMocks());

  test('registra com POST em /api/v1/reservations/{id}/activities', async () => {
    mockedPost.mockResolvedValue({ data: { reservationId: 'reservation-1', registeredAt: '2026-11-29T20:00:00.000Z', items: [] } });
    const input = { activities: 'Brincou', feeding: 'Comeu', behavior: 'Calmo' };

    await registerHostRoutine('reservation-1', input);

    expect(mockedPost).toHaveBeenCalledWith('/api/v1/reservations/reservation-1/activities', input);
  });

  test('erros da API e falha de rede chegam à tela com a mensagem', async () => {
    mockedPost
      .mockRejectedValueOnce(apiError(400, 'VALIDATION_ERROR'))
      .mockRejectedValueOnce(apiError(409, 'RESERVATION_NOT_IN_PROGRESS'))
      .mockRejectedValueOnce(networkError());

    await expect(registerHostRoutine('reservation-1', { activities: 'a', feeding: 'b', behavior: 'c' })).rejects.toMatchObject({
      response: { status: 400, data: { code: 'VALIDATION_ERROR' } },
    });
    await expect(registerHostRoutine('reservation-1', { activities: 'a', feeding: 'b', behavior: 'c' })).rejects.toMatchObject({
      response: { status: 409, data: { code: 'RESERVATION_NOT_IN_PROGRESS' } },
    });
    expect(hostRoutineErrorMessage(apiError(400, 'VALIDATION_ERROR'))).toBe('Algum dado da rotina não foi aceito. Confira os campos e tente de novo.');
    expect(hostRoutineErrorMessage(apiError(500, 'INTERNAL_ERROR'))).toBe('Não foi possível salvar a rotina agora. Tente de novo em instantes.');
    expect(hostRoutineErrorMessage(networkError())).toBe('Não foi possível conectar. Verifique sua internet e tente de novo.');
  });
});