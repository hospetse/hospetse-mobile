import { backendApi } from '../src/services/api';
import {
  createRoutineRecord,
  listRoutineItems,
  routineErrorMessage,
  routineServerDetails,
} from '../src/services/hostRoutine';
import { apiError, networkError } from '../test-utils/http';

jest.mock('../src/services/api', () => ({ backendApi: { get: jest.fn(), post: jest.fn() } }));

const mockedGet = backendApi.get as jest.Mock;
const mockedPost = backendApi.post as jest.Mock;

const ITEM = {
  id: 'log-1',
  type: 'activities',
  description: 'Brincou',
  administeredAt: null,
  registeredAt: '2026-11-30T15:00:00.000Z',
};

describe('Serviço da rotina diária com a API real', () => {
  beforeEach(() => jest.clearAllMocks());

  test('lista com GET /api/v1/reservations/:id/activities', async () => {
    mockedGet.mockResolvedValue({ data: { reservationId: 'r 1', items: [ITEM] } });
    expect(await listRoutineItems('r 1')).toEqual([ITEM]);
    expect(mockedGet).toHaveBeenCalledWith('/api/v1/reservations/r%201/activities');
  });

  test('registra com POST no mesmo caminho e devolve as partes salvas', async () => {
    const body = { activities: 'Brincou', feeding: 'Comeu', behavior: 'Calmo' };
    mockedPost.mockResolvedValue({ data: { reservationId: 'r1', registeredAt: ITEM.registeredAt, items: [ITEM] } });
    const result = await createRoutineRecord('r1', body);
    expect(mockedPost).toHaveBeenCalledWith('/api/v1/reservations/r1/activities', body);
    expect(result.items).toEqual([ITEM]);
  });

  test('extrai os details só do VALIDATION_ERROR', () => {
    const details = [{ field: 'feeding', message: 'obrigatório' }];
    expect(routineServerDetails(apiError(400, 'VALIDATION_ERROR', details))).toEqual(details);
    expect(routineServerDetails(apiError(409, 'RESERVATION_NOT_IN_PROGRESS'))).toEqual([]);
    expect(routineServerDetails(networkError())).toEqual([]);
  });

  test('mapeia os códigos de erro para mensagens', () => {
    expect(routineErrorMessage(apiError(409, 'RESERVATION_NOT_IN_PROGRESS'))).toBe(
      'A rotina só pode ser registrada com a hospedagem em andamento.',
    );
    expect(routineErrorMessage(apiError(403, 'HOST_REQUIRED'))).toBe('Só o Host da hospedagem registra a rotina.');
    expect(routineErrorMessage(apiError(404, 'NOT_FOUND'))).toBe('Hospedagem não encontrada.');
    expect(routineErrorMessage(networkError())).toBe('Não foi possível conectar. Verifique sua internet e tente de novo.');
    expect(routineErrorMessage(apiError(500, 'INTERNAL_ERROR'))).toBe('Não foi possível salvar a rotina. Tente de novo.');
  });
});
