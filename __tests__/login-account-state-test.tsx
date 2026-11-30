import { render, screen, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';
import LoginScreen from '../src/app/index';
import { SessionProvider } from '../src/context/SessionContext';
import { login } from '../src/services/auth';
import { clearTokens } from '../src/services/token-storage';
import { getCurrentUser } from '../src/services/users';
import { apiError, httpError } from '../test-utils/http';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({}),
}));
jest.mock('../src/services/auth', () => ({
  ...jest.requireActual('../src/services/auth'),
  login: jest.fn(),
}));
jest.mock('../src/services/token-storage', () => ({
  saveTokens: jest.fn(),
  clearTokens: jest.fn(),
}));
jest.mock('../src/services/users', () => ({ getCurrentUser: jest.fn() }));

const mockedLogin = login as jest.Mock;
const mockedMe = getCurrentUser as jest.Mock;

const TOKENS = { accessToken: 'a', tokenType: 'Bearer', expiresIn: 900, refreshToken: 'r' };
const CURRENT_USER = {
  user: { id: 'user-1', authUserId: 'auth-1', email: 'ana@exemplo.com', name: 'Ana Souza' },
  profile: { status: 'complete' as const, missingFields: [] },
  permissions: { canSearch: true, canContract: true },
};

async function enter() {
  await render(
    <SessionProvider>
      <LoginScreen />
    </SessionProvider>,
  );
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com');
  await user.type(screen.getByLabelText('Senha'), 'Senha@123');
  await user.press(screen.getByRole('button', { name: 'Entrar' }));
}

describe('Login com estado da conta', () => {
  beforeEach(() => jest.clearAllMocks());

  test('conta banida mostra a mensagem e descarta o acesso salvo', async () => {
    mockedLogin.mockResolvedValue(TOKENS);
    mockedMe.mockRejectedValue(apiError(403, 'ACCOUNT_BANNED'));
    await enter();
    expect(await screen.findByText('Conta banida')).toBeOnTheScreen();
    expect(clearTokens).toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  test('bloqueio por tentativas mostra a mensagem própria', async () => {
    mockedLogin.mockRejectedValue(httpError(429));
    await enter();
    expect(await screen.findByText('Acesso bloqueado por tentativas')).toBeOnTheScreen();
  });

  test('login válido segue para a Home, onde o aviso de penalidade aparece', async () => {
    mockedLogin.mockResolvedValue(TOKENS);
    mockedMe.mockResolvedValue(CURRENT_USER);
    await enter();
    expect(router.replace).toHaveBeenCalledWith('/home');
  });
});
