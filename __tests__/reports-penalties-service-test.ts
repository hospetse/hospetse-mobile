import { backendApi } from '../src/services/api';
import { acknowledgePenalty, listPenaltyNotices, USE_SAMPLE_PENALTIES } from '../src/services/penalties';
import { createReport, reportErrorMessage } from '../src/services/reports';
import { apiError, httpError, networkError } from '../test-utils/http';

jest.mock('../src/services/api', () => ({ backendApi: { get: jest.fn(), post: jest.fn() } }));

const mockedGet = backendApi.get as jest.Mock;
const mockedPost = backendApi.post as jest.Mock;
const TARGET = { type: 'user' as const, id: '6f1c2b8e-3a4d-4e5f-8a9b-0c1d2e3f4a5b' };

describe('Serviço de denúncia', () => {
  beforeEach(() => jest.clearAllMocks());

  test('usa a API real por padrão', () => {
    expect(USE_SAMPLE_PENALTIES).toBe(false);
  });

  test('envia alvo, motivo e detalhe sem espaços', async () => {
    mockedPost.mockResolvedValue({ data: { id: 'r1', status: 'open', analysisDueAt: '2026-12-07T12:00:00.000Z' } });
    await createReport(TARGET, 'fraud', '  cobrou por fora  ');
    expect(mockedPost).toHaveBeenCalledWith('/api/v1/reports', {
      targetType: 'user',
      targetId: TARGET.id,
      reason: 'fraud',
      details: 'cobrou por fora',
    });
  });

  test('detalhe vazio não vai no corpo', async () => {
    mockedPost.mockResolvedValue({ data: { id: 'r1', status: 'open', analysisDueAt: '' } });
    await createReport(TARGET, 'animal_abuse', '   ');
    expect(mockedPost.mock.calls[0][1]).toEqual({ targetType: 'user', targetId: TARGET.id, reason: 'animal_abuse' });
  });

  test('mapeia os códigos do back-end', () => {
    expect(reportErrorMessage(apiError(409, 'DUPLICATE_REPORT'))).toMatch(/já denunciou/);
    expect(reportErrorMessage(apiError(409, 'SELF_REPORT'))).toMatch(/própria conta/);
    expect(reportErrorMessage(apiError(404, 'NOT_FOUND'))).toMatch(/Não encontramos/);
    expect(reportErrorMessage(networkError())).toMatch(/Não foi possível conectar/);
  });
});

describe('Serviço de avisos de penalidade (contrato proposto da #582)', () => {
  beforeEach(() => jest.clearAllMocks());

  test('lista os avisos sem ciência', async () => {
    const notice = { id: 'p1', type: 'warning', reason: 'Motivo', endsAt: null };
    mockedGet.mockResolvedValue({ data: { items: [notice] } });
    expect(await listPenaltyNotices()).toEqual([notice]);
    expect(mockedGet).toHaveBeenCalledWith('/api/v1/me/penalties/notices');
  });

  test('rota ainda não publicada (404) vale como nenhum aviso', async () => {
    mockedGet.mockRejectedValue(httpError(404));
    expect(await listPenaltyNotices()).toEqual([]);
  });

  test('outros erros chegam à tela', async () => {
    mockedGet.mockRejectedValue(networkError());
    await expect(listPenaltyNotices()).rejects.toBeTruthy();
  });

  test('registra a ciência com POST', async () => {
    mockedPost.mockResolvedValue({ status: 204 });
    await acknowledgePenalty('p 1');
    expect(mockedPost).toHaveBeenCalledWith('/api/v1/me/penalties/p%201/acknowledge');
  });
});
