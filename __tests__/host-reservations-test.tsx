import { render, screen, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';

import MyReservationsScreen from '../src/app/minhas-contratacoes';
import HostReservationsScreen, { hostReservationsErrorMessage } from '../src/app/reservas';
import { backendApi } from '../src/services/api';
import { getHostProfile } from '../src/services/host-registration';
import { HostPendingReservation } from '../src/services/hostReservations';
import { getCurrentUser, type CurrentUser } from '../src/services/users';
import { formatDate, formatIsoDateTime } from '../src/utils/calendar';
import { httpError, networkError } from '../test-utils/http';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn(), replace: jest.fn() },
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('../src/services/api', () => ({ backendApi: { get: jest.fn() } }));
jest.mock('../src/services/host-registration', () => ({ getHostProfile: jest.fn() }));
jest.mock('../src/services/users', () => ({ getCurrentUser: jest.fn() }));

const mockedGet = backendApi.get as jest.Mock;
const APPROVED_HOST = { validationStatus: 'approved' } as NonNullable<Awaited<ReturnType<typeof getHostProfile>>>;
const TUTOR = { profile: { status: 'complete' } } as CurrentUser;
const REQUEST: HostPendingReservation = {
  id: 'request-1',
  status: 'requested',
  serviceId: 'service-1',
  startDate: '2026-12-18',
  endDate: '2026-12-21',
  dailyPrice: 120,
  totalValue: 360,
  notes: 'A Luna precisa de medicação oral.',
  createdAt: '2026-12-01T10:00:00.000Z',
  tutor: { name: 'Ana Clara' },
  pet: {
    name: 'Luna',
    species: 'cat',
    size: 'small',
    breed: null,
    medicalNotes: 'Medicação duas vezes ao dia.',
    behavioralNotes: null,
  },
};

// Responde cada estado da lista do Host com os itens dele
function respond(byStatus: Partial<Record<HostPendingReservation['status'], HostPendingReservation[]>>) {
  mockedGet.mockImplementation((_url: string, { params }: { params: { status: HostPendingReservation['status'] } }) => {
    const items = byStatus[params.status] ?? [];
    return Promise.resolve({ data: { items, page: 1, pageSize: 20, total: items.length } });
  });
}

async function renderScreen(items: HostPendingReservation[] = [REQUEST]) {
  respond({ requested: items });
  await render(<HostReservationsScreen />);
  return userEvent.setup();
}

describe('Tela de solicitações pendentes do Host', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getHostProfile).mockResolvedValue(APPROVED_HOST);
    jest.mocked(getCurrentUser).mockResolvedValue(TUTOR);
  });

  test('busca a primeira página e mostra Tutor, pet, período, valor e observação', async () => {
    await renderScreen();

    expect(mockedGet).toHaveBeenCalledWith('/api/v1/me/host/reservations', {
      params: { status: 'requested', page: 1, pageSize: 20 },
    });
    expect(await screen.findByRole('header', { name: /solicitações pendentes/i })).toBeOnTheScreen();
    expect(screen.getByText(`Solicitado em ${formatIsoDateTime(REQUEST.createdAt)}`)).toBeOnTheScreen();
    expect(screen.getByText('Ana Clara')).toBeOnTheScreen();
    expect(screen.getByText('Luna')).toBeOnTheScreen();
    expect(screen.getByText('18/12/2026')).toBeOnTheScreen();
    expect(screen.getByText('21/12/2026')).toBeOnTheScreen();
    expect(screen.getByText('R$ 360,00')).toBeOnTheScreen();
    expect(screen.getByText('A Luna precisa de medicação oral.')).toBeOnTheScreen();
  });

  test('mostra estado vazio', async () => {
    await renderScreen([]);
    expect(await screen.findByText('Nenhuma solicitação pendente')).toBeOnTheScreen();
  });

  test('mostra erro e tenta novamente', async () => {
    respond({ requested: [REQUEST] });
    mockedGet.mockRejectedValueOnce(networkError());
    const user = await render(<HostReservationsScreen />).then(() => userEvent.setup());

    expect(await screen.findByText('Não foi possível conectar. Verifique sua internet e tente de novo.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText('Ana Clara')).toBeOnTheScreen();
  });

  test('converte o timestamp UTC para o fuso local antes de formatar o dia', () => {
    const timestamp = '2026-12-02T01:00:00.000Z';
    expect(formatIsoDateTime(timestamp)).toBe(formatDate(new Date(timestamp)));
  });

  test('a aba Home volta para a Home', async () => {
    const user = await renderScreen();
    await user.press(screen.getByLabelText('Home'));
    expect(router.replace).toHaveBeenCalledWith('/home');
  });

  test('permite trocar das solicitações recebidas para as contratações como Tutor', async () => {
    const user = await renderScreen();

    expect(await screen.findByRole('tab', { name: 'Anfitrião', selected: true })).toBeOnTheScreen();
    await user.press(screen.getByRole('tab', { name: 'Tutor' }));
    expect(router.replace).toHaveBeenCalledWith('/minhas-contratacoes');
  });

  test('mostra a categoria e a lista para Anfitrião sem perfil de Tutor', async () => {
    jest.mocked(getCurrentUser).mockResolvedValue({ profile: { status: 'incomplete' } } as CurrentUser);
    await renderScreen();

    expect(await screen.findByText('Ana Clara')).toBeOnTheScreen();
    expect(screen.getByText('Anfitrião')).toBeOnTheScreen();
    expect(screen.queryByRole('tablist')).toBeNull();
  });

  test.each([
    ['pet_sitter', 'Pet Sitter'],
    ['pet_walker', 'Pet Walker'],
  ])('usa a fila de cuidadores para %s', async (providerType, label) => {
    jest.mocked(getHostProfile).mockResolvedValue(null);
    jest.mocked(getCurrentUser).mockResolvedValue({ profile: { status: 'incomplete' } } as CurrentUser);
    mockedGet.mockResolvedValueOnce({ data: { providerType, validationStatus: 'approved' } });
    mockedGet.mockResolvedValueOnce({ data: { items: [{
      id: 'care-1', tutor: { name: 'Ana Clara' }, pet: { name: 'Luna' }, startsAt: '2026-12-18T14:00:00Z',
      totalValue: 80, neighborhood: 'Centro',
    }], total: 1 } });
    await render(<HostReservationsScreen />);

    expect(await screen.findByText('Luna')).toBeOnTheScreen();
    expect(screen.getByText(label)).toBeOnTheScreen();
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(mockedGet).toHaveBeenCalledWith('/api/v1/providers/me/requests');
    expect(screen.queryByText('Gerenciar disponibilidade')).toBeNull();
  });
});

describe('Minhas contratações na aba Reservas', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getCurrentUser).mockResolvedValue(TUTOR);
    mockedGet.mockResolvedValue({
      data: { items: [{
        id: 'contract-1',
        type: 'hospedagem',
        status: 'requested',
        provider: { id: 'host-1', name: 'Hotel Patinhas' },
        pet: { id: 'pet-1', name: 'Nina' },
        startDate: '2026-12-18',
        endDate: '2026-12-21',
        totalValue: 360,
      }], total: 1 },
    });
  });

  test('mostra as reservas feitas como Tutor e permite voltar ao modo Anfitrião', async () => {
    jest.mocked(getHostProfile).mockResolvedValue(APPROVED_HOST);
    await render(<MyReservationsScreen />);

    expect(await screen.findByText('Hotel Patinhas')).toBeOnTheScreen();
    expect(await screen.findByRole('tab', { name: 'Tutor', selected: true })).toBeOnTheScreen();
    await userEvent.setup().press(screen.getByRole('tab', { name: 'Anfitrião' }));
    expect(router.replace).toHaveBeenCalledWith('/reservas');
  });

  test('mostra as reservas feitas por quem não tem cadastro de Anfitrião', async () => {
    jest.mocked(getHostProfile).mockResolvedValue(null);
    const contracts = mockedGet.getMockImplementation();
    mockedGet.mockImplementation((path) => path === '/api/v1/me/provider' ? Promise.reject(httpError(404)) : contracts?.(path));
    await render(<MyReservationsScreen />);

    expect(await screen.findByText('Hotel Patinhas')).toBeOnTheScreen();
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(mockedGet).toHaveBeenCalledWith('/api/v1/me/contracts', { params: { pageSize: 50 } });
  });

  test('encerra o carregamento quando a API falha e mostra a lista após tentar novamente', async () => {
    jest.mocked(getHostProfile).mockResolvedValue(APPROVED_HOST);
    mockedGet.mockRejectedValueOnce(networkError());
    await render(<MyReservationsScreen />);

    expect(await screen.findByText('Não foi possível carregar suas reservas.')).toBeOnTheScreen();
    expect(screen.queryByText('Carregando reservas…')).toBeNull();
    await userEvent.setup().press(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByText('Hotel Patinhas')).toBeOnTheScreen();
  });

  test('usa o nome da categoria no seletor de Tutor que também é Pet Walker', async () => {
    jest.mocked(getHostProfile).mockResolvedValue(null);
    const contracts = mockedGet.getMockImplementation();
    mockedGet.mockImplementation((path) => path === '/api/v1/me/provider'
      ? Promise.resolve({ data: { providerType: 'pet_walker', validationStatus: 'approved' } })
      : contracts?.(path));
    await render(<MyReservationsScreen />);

    await userEvent.setup().press(await screen.findByRole('tab', { name: 'Pet Walker' }));
    expect(router.replace).toHaveBeenCalledWith('/reservas');
  });
});

describe('Mensagens da lista do Host', () => {
  test('diferencia acesso de Tutor', () => {
    expect(hostReservationsErrorMessage(httpError(403))).toBe(
      'Esta área está disponível apenas para prestadores de serviço.',
    );
  });

  test('mostra as aceitas aguardando pagamento e as confirmadas, com conversa e sem decidir de novo', async () => {
    // Anfitrião aprovado: as seções de aguardando pagamento e confirmadas são só do hotel
    jest.clearAllMocks();
    jest.mocked(getHostProfile).mockResolvedValue(APPROVED_HOST);
    jest.mocked(getCurrentUser).mockResolvedValue(TUTOR);
    respond({
      requested: [],
      awaiting_payment: [{ ...REQUEST, id: 'waiting-1', status: 'awaiting_payment', tutor: { name: 'Bruno' } }],
      accepted: [{ ...REQUEST, id: 'paid-1', status: 'accepted', tutor: { name: 'Carla' } }],
    });
    const user = await render(<HostReservationsScreen />).then(() => userEvent.setup());

    expect(await screen.findByRole('header', { name: 'Aguardando pagamento' })).toBeOnTheScreen();
    expect(screen.getByText('AGUARDANDO PAGAMENTO')).toBeOnTheScreen();
    expect(screen.getByText('Bruno')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Confirmadas' })).toBeOnTheScreen();
    expect(screen.getByText('CONFIRMADA')).toBeOnTheScreen();
    expect(mockedGet).toHaveBeenCalledWith('/api/v1/me/host/reservations', { params: { status: 'awaiting_payment', page: 1, pageSize: 50 } });

    const chats = screen.getAllByRole('button', { name: 'Falar com o Tutor' });
    await user.press(chats[0]);
    expect(router.push).toHaveBeenCalledWith({ pathname: '/chat/[id]', params: { id: 'host-current', contractId: 'waiting-1', role: 'host' } });

    await user.press(screen.getByRole('button', { name: 'Ver hospedagens ativas' }));
    expect(router.push).toHaveBeenCalledWith('/hospedagem-ativa');
  });

  test('falha nas seções extras não derruba as pendentes', async () => {
    // Anfitrião aprovado: as seções de aguardando pagamento e confirmadas são só do hotel
    jest.clearAllMocks();
    jest.mocked(getHostProfile).mockResolvedValue(APPROVED_HOST);
    jest.mocked(getCurrentUser).mockResolvedValue(TUTOR);
    mockedGet.mockImplementation((_url: string, { params }: { params: { status: string } }) =>
      params.status === 'requested'
        ? Promise.resolve({ data: { items: [REQUEST], page: 1, pageSize: 20, total: 1 } })
        : Promise.reject(httpError(400)),
    );
    await render(<HostReservationsScreen />);

    expect(await screen.findByText('Ana Clara')).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Aguardando pagamento' })).toBeNull();
  });
});
