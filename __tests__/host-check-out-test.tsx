import { render, screen, userEvent } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';

import HostStaysScreen from '../src/app/hospedagem-ativa';
import HostReservationsScreen from '../src/app/reservas';
import {
  checkOutHostStay,
  HostStay,
  hostCheckOutErrorMessage,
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

jest.mock('../src/services/host-registration', () => ({ getHostProfile: async () => ({ validationStatus: 'approved' }) }));
jest.mock('../src/services/users', () => ({ getCurrentUser: async () => ({ profile: { status: 'incomplete' } }) }));

jest.mock('../src/services/hostReservations', () => ({
  ...jest.requireActual('../src/services/hostReservations'),
  listAcceptedHostStays: jest.fn(),
  listInProgressHostStays: jest.fn(),
  checkOutHostStay: jest.fn(),
  listPendingHostReservations: jest.fn(),
}));

const mockedAccepted = listAcceptedHostStays as jest.Mock;
const mockedInProgress = listInProgressHostStays as jest.Mock;
const mockedCheckOut = checkOutHostStay as jest.Mock;
const mockedPending = listPendingHostReservations as jest.Mock;

const IN_PROGRESS_STAY: HostStay = {
  id: 'stay-1',
  status: 'checked_in',
  startDate: '2026-11-28',
  endDate: '2026-12-02',
  totalValue: 480,
  checkedInAt: '2026-11-28T12:00:00.000Z',
  tutor: {
    name: 'Carlos Mendes',
    phone: '(43) 90000-0000',
    address: { street: 'Rua das Flores', number: '120', complement: null, neighborhood: 'Centro', city: 'Londrina', state: 'PR' },
  },
  pet: { name: 'Thor', species: 'dog', size: 'medium', breed: 'Labrador' },
};

// Primeira leitura devolve a hospedagem; depois do check-out a lista fica vazia
async function renderScreen() {
  mockedPending.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
  mockedAccepted.mockResolvedValue([]);
  mockedInProgress.mockResolvedValueOnce([IN_PROGRESS_STAY]).mockResolvedValue([]);
  await render(<HostStaysScreen />);
  return userEvent.setup();
}

describe('Hospedagem em andamento: check-out', () => {
  beforeEach(() => jest.clearAllMocks());

  test('lista a hospedagem em andamento com Tutor, pet, valor e botão de check-out', async () => {
    await renderScreen();

    expect(await screen.findByText('Carlos Mendes')).toBeOnTheScreen();
    expect(screen.getByText('Thor')).toBeOnTheScreen();
    expect(screen.getByText('R$ 480,00')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Concluir check-out' })).toBeOnTheScreen();
  });

  test('mostra a confirmação depois de salvar a rotina', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValueOnce({ rotina: 'salva', pet: 'Thor' });
    mockedPending.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
    mockedAccepted.mockResolvedValue([]);
    mockedInProgress.mockResolvedValue([IN_PROGRESS_STAY]);
    await render(<HostStaysScreen />);
    expect(await screen.findByText('Rotina de Thor registrada.')).toBeOnTheScreen();
  });

  test('mostra o contato do Tutor, que só existe depois do check-in', async () => {
    await renderScreen();

    expect(await screen.findByText('(43) 90000-0000')).toBeOnTheScreen();
    expect(screen.getByText(/Rua das Flores, 120/)).toBeOnTheScreen();
  });

  test('mostra estado vazio quando não há hospedagem em andamento', async () => {
    mockedPending.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
    mockedAccepted.mockResolvedValue([]);
    mockedInProgress.mockResolvedValue([]);
    await render(<HostStaysScreen />);

    expect(await screen.findByText('Nenhuma hospedagem em andamento.')).toBeOnTheScreen();
  });

  test('pede confirmação antes de enviar o check-out', async () => {
    const user = await renderScreen();
    await user.press(await screen.findByRole('button', { name: 'Concluir check-out' }));

    expect(await screen.findByRole('header', { name: 'Concluir check-out?' })).toBeOnTheScreen();
    expect(screen.getByText(/Confirme que Thor foi entregue ao Tutor/)).toBeOnTheScreen();
    expect(mockedCheckOut).not.toHaveBeenCalled();
  });

  test('cancelar fecha a confirmação sem enviar nada', async () => {
    const user = await renderScreen();
    await user.press(await screen.findByRole('button', { name: 'Concluir check-out' }));
    await user.press(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('header', { name: 'Concluir check-out?' })).toBeNull();
    expect(mockedCheckOut).not.toHaveBeenCalled();
    expect(screen.getByText('Thor')).toBeOnTheScreen();
  });

  test('confirmar envia o check-out, mostra a conclusão e tira a hospedagem da lista', async () => {
    mockedCheckOut.mockResolvedValue({ id: 'stay-1', status: 'completed', checkedOutAt: '2026-12-02T18:00:00.000Z' });
    const user = await renderScreen();
    await user.press(await screen.findByRole('button', { name: 'Concluir check-out' }));
    await user.press(screen.getByRole('button', { name: 'Confirmar check-out' }));

    expect(mockedCheckOut).toHaveBeenCalledWith('stay-1');
    expect(await screen.findByText('Hospedagem de Thor concluída.')).toBeOnTheScreen();
    expect(await screen.findByText('Nenhuma hospedagem em andamento.')).toBeOnTheScreen();
    expect(screen.queryByText('Thor')).toBeNull();
  });

  test('mostra o erro do back-end e mantém a hospedagem na lista', async () => {
    mockedCheckOut.mockRejectedValue(apiError(409, 'RESERVATION_NOT_IN_PROGRESS'));
    const user = await renderScreen();
    await user.press(await screen.findByRole('button', { name: 'Concluir check-out' }));
    await user.press(screen.getByRole('button', { name: 'Confirmar check-out' }));

    expect(await screen.findByText('Esta hospedagem não está mais em andamento. Atualize a lista para conferir.')).toBeOnTheScreen();
    expect(screen.getByText('Thor')).toBeOnTheScreen();
  });
});

describe('Solicitações de reserva não mostram hospedagens', () => {
  beforeEach(() => jest.clearAllMocks());

  test('a tela de solicitações não mostra o check-out', async () => {
    mockedPending.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
    mockedInProgress.mockResolvedValue([IN_PROGRESS_STAY]);
    await render(<HostReservationsScreen />);

    expect(await screen.findByText('Nenhuma solicitação pendente')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Concluir check-out' })).toBeNull();
  });
});

describe('Mensagens do check-out', () => {
  test('traduz os códigos de erro do back-end', () => {
    expect(hostCheckOutErrorMessage(apiError(409, 'RESERVATION_NOT_IN_PROGRESS'))).toBe(
      'Esta hospedagem não está mais em andamento. Atualize a lista para conferir.',
    );
    expect(hostCheckOutErrorMessage(apiError(409, 'APPROVED_PAYMENT_REQUIRED'))).toBe(
      'Esta hospedagem ainda não tem pagamento aprovado, então não pode ser concluída.',
    );
    expect(hostCheckOutErrorMessage(apiError(404, 'NOT_FOUND'))).toBe('Não encontramos esta hospedagem. Atualize a lista e tente de novo.');
    expect(hostCheckOutErrorMessage(apiError(500, 'INTERNAL_ERROR'))).toBe(
      'Não foi possível concluir o check-out agora. Tente de novo em instantes.',
    );
    expect(hostCheckOutErrorMessage(networkError())).toBe(
      'Não foi possível conectar. Verifique sua internet e tente de novo.',
    );
  });
});
