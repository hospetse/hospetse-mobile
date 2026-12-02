import { fireEvent, render, screen, userEvent, within } from '@testing-library/react-native';
import { router } from 'expo-router';

import PerfilScreen from '../src/app/perfil';
import PetRegistrationScreen from '../src/app/pets/cadastro';
import PetsScreen from '../src/app/pets';
import { HostRegistrationProvider } from '../src/context/HostRegistrationContext';
import { usePets } from '../src/context/PetsContext';
import { useSession } from '../src/context/SessionContext';
import { apiError } from '../test-utils/http';

jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    dismissTo: jest.fn(),
    push: jest.fn(),
  },
  useFocusEffect: (effect: React.EffectCallback) => jest.requireActual('react').useEffect(effect, [effect]),
  useLocalSearchParams: () => ({}),
}));

jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return {
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});

jest.mock('../src/context/PetsContext', () => ({
  usePets: jest.fn(),
}));

jest.mock('../src/context/SessionContext', () => ({
  useSession: jest.fn(),
}));

jest.mock('../src/services/host-registration', () => ({
  getHostProfile: jest.fn().mockResolvedValue(null),
  getProviderProfile: jest.fn().mockResolvedValue(null),
}));

const mockedPets = usePets as jest.Mock;
const mockedSession = useSession as jest.Mock;
const profileIncompleteError = apiError(403, 'PROFILE_INCOMPLETE');
const accountRestrictedError = apiError(403, 'ACCOUNT_RESTRICTED');

function configurePets(overrides = {}) {
  mockedPets.mockReturnValue({
    addPet: jest.fn(),
    error: null,
    loading: false,
    pets: [],
    refresh: jest.fn().mockResolvedValue([]),
    removePet: jest.fn(),
    updatePet: jest.fn(),
    ...overrides,
  });
}

function configureSession(status: 'complete' | 'incomplete') {
  mockedSession.mockReturnValue({
    currentUser: {
      user: { id: 'u1', email: 'ana@exemplo.com', name: 'Ana Souza' },
      profile: { missingFields: [], status },
    },
    logout: jest.fn(),
  });
}

describe('fluxo de pet com perfil incompleto', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    configureSession('incomplete');
  });

  test('lista volta para o perfil sem oferecer nova tentativa', async () => {
    configurePets({ error: profileIncompleteError });
    const user = userEvent.setup();

    await render(<PetsScreen />);

    expect(screen.getByRole('button', { name: 'Voltar para o perfil' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Tentar novamente' })).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Voltar para o perfil' }));

    expect(router.dismissTo).toHaveBeenCalledWith('/perfil');
  });

  test('cadastro volta para o perfil quando a API bloqueia o pet', async () => {
    const addPet = jest.fn().mockRejectedValue(profileIncompleteError);
    configurePets({ addPet });
    const user = userEvent.setup();

    await render(<PetRegistrationScreen />);
    fireEvent.changeText(screen.getByLabelText('Nome do pet'), 'Rex');
    await user.press(screen.getByRole('radio', { name: 'Cão' }));
    await user.press(screen.getByRole('button', { name: 'Salvar pet' }));

    expect(await screen.findByRole('button', { name: 'Voltar para o perfil' })).toBeOnTheScreen();
    expect(screen.getByText('Complete seu perfil de Tutor antes de cadastrar um pet.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Voltar para o perfil' }));

    expect(router.dismissTo).toHaveBeenCalledWith('/perfil');
  });

  test('403 de conta restrita na lista mantém a nova tentativa e não manda ao perfil', async () => {
    const refresh = jest.fn().mockResolvedValue([]);
    configurePets({ error: accountRestrictedError, refresh });
    const user = userEvent.setup();

    await render(<PetsScreen />);

    expect(screen.queryByRole('button', { name: 'Voltar para o perfil' })).toBeNull();
    expect(screen.queryByText('Complete seu perfil de Tutor antes de cadastrar seus pets.')).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(router.dismissTo).not.toHaveBeenCalled();
  });

  test('403 de conta restrita no cadastro não manda ao perfil', async () => {
    const addPet = jest.fn().mockRejectedValue(accountRestrictedError);
    configurePets({ addPet });
    const user = userEvent.setup();

    await render(<PetRegistrationScreen />);
    fireEvent.changeText(screen.getByLabelText('Nome do pet'), 'Rex');
    await user.press(screen.getByRole('radio', { name: 'Cão' }));
    await user.press(screen.getByRole('button', { name: 'Salvar pet' }));

    expect(await screen.findByText('Não foi possível cadastrar este pet agora. Tente novamente.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Voltar para o perfil' })).toBeNull();
    expect(screen.queryByText('Complete seu perfil de Tutor antes de cadastrar um pet.')).toBeNull();
  });
});

describe('perfil do tutor incompleto', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    configurePets();
    configureSession('incomplete');
  });

  test('mostra completar perfil como primeiro item da conta', async () => {
    await render(<HostRegistrationProvider><PerfilScreen /></HostRegistrationProvider>);

    const menuTitles = [
      'Completar perfil',
      'Formas de Pagamento & Cartões',
      'Endereços Cadastrados',
      'Carteira de Vacinação & Saúde',
      'Notificações & Preferências',
    ];
    const menuButtons = screen
      .getAllByRole('button')
      .map((button) => menuTitles.find((title) => within(button).queryByText(title)?.props.children))
      .filter((title): title is string => Boolean(title));

    expect(menuButtons).toEqual(menuTitles);
  });
});
