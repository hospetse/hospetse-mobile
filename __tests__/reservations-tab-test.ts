import { getHostProfile } from '../src/services/host-registration';
import { reservationsTabPath } from '../src/utils/reservationsTab';

jest.mock('../src/services/host-registration', () => ({
  getHostProfile: jest.fn(),
}));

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
    await expect(reservationsTabPath()).resolves.toBe('/minhas-contratacoes');
  });

  test('falha ao consultar o cadastro de Host não trava a aba', async () => {
    mockedProfile.mockRejectedValue(new Error('rede'));
    await expect(reservationsTabPath()).resolves.toBe('/minhas-contratacoes');
  });
});
