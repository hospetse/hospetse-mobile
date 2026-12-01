import { render, screen, userEvent } from '@testing-library/react-native';

import HostStaysScreen from '../src/app/hospedagem-ativa';
import {
  checkInHostStay,
  HostStay,
  hostCheckInErrorMessage,
  listAcceptedHostStays,
  listInProgressHostStays,
  listPendingHostReservations,
} from '../src/services/hostReservations';
import { apiError, networkError } from '../test-utils/http';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('../src/services/hostReservations', () => ({
  ...jest.requireActual('../src/services/hostReservations'),
  listAcceptedHostStays: jest.fn(),
  listInProgressHostStays: jest.fn(),
  checkInHostStay: jest.fn(),
  listPendingHostReservations: jest.fn(),
}));

const mockedAccepted = listAcceptedHostStays as jest.Mock;
const mockedInProgress = listInProgressHostStays as jest.Mock;
const mockedCheckIn = checkInHostStay as jest.Mock;
const mockedPending = listPendingHostReservations as jest.Mock;

const TUTOR = { name: 'Carlos Mendes', phone: '(43) 90000-0000', address: null };
const PET = { name: 'Thor', species: 'dog', size: 'medium', breed: 'Labrador' };

// Confirmada e com a data de início já chegada: o check-in aparece
const READY_STAY: HostStay = {
  id: 'stay-1',
  status: 'accepted',
  startDate: '2026-11-28',
  endDate: '2026-12-02',
  totalValue: 480,
  checkedInAt: null,
  tutor: { name: TUTOR.name },
  pet: PET,
};

// Confirmada, mas a data de início ainda não chegou
const FUTURE_STAY: HostStay = { ...READY_STAY, id: 'stay-2', startDate: '2999-01-10', endDate: '2999-01-14' };

async function renderWith(accepted: HostStay[]) {
  mockedPending.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
  mockedAccepted.mockResolvedValueOnce(accepted).mockResolvedValue([]);
  mockedInProgress.mockResolvedValueOnce([]).mockResolvedValue([{ ...READY_STAY, status: 'checked_in', checkedInAt: '2026-11-28T12:00:00.000Z', tutor: TUTOR }]);
  await render(<HostStaysScreen />);
  return userEvent.setup();
}

describe('Check-in da hospedagem', () => {
  beforeEach(() => jest.clearAllMocks());

  test('mostra o botão de check-in quando a data de início já chegou', async () => {
    await renderWith([READY_STAY]);

    expect(await screen.findByRole('header', { name: 'Aguardando check-in' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Fazer check-in' })).toBeOnTheScreen();
  });

  test('não mostra o botão antes da data de início e informa quando libera', async () => {
    await renderWith([FUTURE_STAY]);

    expect(await screen.findByText('Check-in liberado em 10/01/2999.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Fazer check-in' })).toBeNull();
  });

  test('pede confirmação antes de enviar o check-in', async () => {
    const user = await renderWith([READY_STAY]);
    await user.press(await screen.findByRole('button', { name: 'Fazer check-in' }));

    expect(await screen.findByRole('header', { name: 'Fazer check-in?' })).toBeOnTheScreen();
    expect(screen.getByText(/Confirme que Thor chegou/)).toBeOnTheScreen();
    expect(mockedCheckIn).not.toHaveBeenCalled();
  });

  test('cancelar não envia o check-in', async () => {
    const user = await renderWith([READY_STAY]);
    await user.press(await screen.findByRole('button', { name: 'Fazer check-in' }));
    await user.press(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('header', { name: 'Fazer check-in?' })).toBeNull();
    expect(mockedCheckIn).not.toHaveBeenCalled();
  });

  test('confirmar envia o check-in, move a hospedagem para em andamento e mostra o contato do Tutor', async () => {
    mockedCheckIn.mockResolvedValue({ id: 'stay-1', status: 'checked_in', checkedInAt: '2026-11-28T12:00:00.000Z' });
    const user = await renderWith([READY_STAY]);
    await user.press(await screen.findByRole('button', { name: 'Fazer check-in' }));
    await user.press(screen.getByRole('button', { name: 'Confirmar check-in' }));

    expect(mockedCheckIn).toHaveBeenCalledWith('stay-1');
    expect(await screen.findByText('Check-in de Thor feito. A hospedagem está em andamento.')).toBeOnTheScreen();
    expect(await screen.findByText('(43) 90000-0000')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Concluir check-out' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Fazer check-in' })).toBeNull();
  });

  test('mostra o erro do back-end e mantém a hospedagem aguardando', async () => {
    mockedCheckIn.mockRejectedValue(apiError(409, 'CHECK_IN_TOO_EARLY'));
    const user = await renderWith([READY_STAY]);
    await user.press(await screen.findByRole('button', { name: 'Fazer check-in' }));
    await user.press(screen.getByRole('button', { name: 'Confirmar check-in' }));

    expect(await screen.findByText('Ainda não é a data de início da hospedagem. O check-in libera no dia da chegada do pet.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Fazer check-in' })).toBeOnTheScreen();
  });
});

describe('Mensagens do check-in', () => {
  test('traduz os códigos de erro do back-end', () => {
    expect(hostCheckInErrorMessage(apiError(409, 'RESERVATION_NOT_CONFIRMED'))).toBe(
      'Esta hospedagem não está confirmada ou já teve check-in. Atualize a lista para conferir.',
    );
    expect(hostCheckInErrorMessage(apiError(404, 'NOT_FOUND'))).toBe('Não encontramos esta hospedagem. Atualize a lista e tente de novo.');
    expect(hostCheckInErrorMessage(networkError())).toBe(
      'Não foi possível conectar. Verifique sua internet e tente de novo.',
    );
  });
});
