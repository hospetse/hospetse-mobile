import { backendApi } from '../src/services/api';
import { getHostProfile } from '../src/services/host-registration';
import { reservationsTabPath } from '../src/utils/reservationsTab';
import { httpError } from '../test-utils/http';

jest.mock('../src/services/host-registration', () => ({
  getHostProfile: jest.fn(),
}));
jest.mock('../src/services/api', () => ({ backendApi: { get: jest.fn() } }));

const mockedProfile = getHostProfile as jest.Mock;

describe('Aba Reservas', () => {
  beforeEach(() => jest.clearAllMocks());

  test('Host aprovado vai para as solicitações recebidas', async () => {
    mockedProfile.mockResolvedValue({ validationStatus: 'approved' });
    await expect(reservationsTabPath()).resolves.toBe('/reservas');
  });

  test('Host ainda em análise vai para as próprias contratações', async () => {
    mockedProfile.mockResolvedValue({ validationStatus: 'pending' });
    await expect(reservationsTabPath()).resolves.toBe('/minhas-contratacoes');
  });

  test('quem não tem cadastro de Host vai para as próprias contratações', async () => {
    mockedProfile.mockResolvedValue(null);
    jest.mocked(backendApi.get).mockRejectedValue(httpError(404));
    await expect(reservationsTabPath()).resolves.toBe('/minhas-contratacoes');
  });

  test.each(['pet_sitter', 'pet_walker'])('%s aprovado vai para as solicitações recebidas', async (providerType) => {
    mockedProfile.mockResolvedValue(null);
    jest.mocked(backendApi.get).mockResolvedValue({ data: { providerType, validationStatus: 'approved' } });
    await expect(reservationsTabPath()).resolves.toBe('/reservas');
  });

  test('falha ao consultar o cadastro de Host não trava a aba', async () => {
    mockedProfile.mockRejectedValue(new Error('rede'));
    await expect(reservationsTabPath()).resolves.toBe('/minhas-contratacoes');
  });
});
