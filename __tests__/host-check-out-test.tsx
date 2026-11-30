import { render, screen, userEvent } from '@testing-library/react-native';

import HostReservationsScreen from '../src/app/reservas';
import HostStaysScreen from '../src/app/hospedagem-ativa';
import { SAMPLE_IN_PROGRESS_STAYS } from '../src/constants/sampleHostStays';
import {
  checkOutHostStay,
  hostCheckOutErrorMessage,
  listInProgressHostStays,
  listPendingHostReservations,
} from '../src/services/hostReservations';
import { apiError, networkError } from '../test-utils/http';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn(), replace: jest.fn() },
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('../src/services/hostReservations', () => ({
  ...jest.requireActual('../src/services/hostReservations'),
  listInProgressHostStays: jest.fn(),
  checkOutHostStay: jest.fn(),
  listPendingHostReservations: jest.fn(),
}));

const mockedList = listInProgressHostStays as jest.Mock;
const mockedCheckOut = checkOutHostStay as jest.Mock;
const mockedPending = listPendingHostReservations as jest.Mock;
const STAY = SAMPLE_IN_PROGRESS_STAYS[0];

async function renderScreen(stays = [STAY]) {
  mockedPending.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
  mockedList.mockResolvedValue(stays);
  await render(<HostStaysScreen />);
  return userEvent.setup();
}

describe('Hospedagem em andamento na tela de Reservas', () => {
  beforeEach(() => jest.clearAllMocks());

  test('lista a hospedagem em andamento com Tutor, pet e valor', async () => {
    await renderScreen();

    expect(await screen.findByRole('header', { name: 'Hospedagem ativa' })).toBeOnTheScreen();
    expect(screen.getByText('Carlos Mendes')).toBeOnTheScreen();
    expect(screen.getByText('Thor')).toBeOnTheScreen();
    expect(screen.getByText('R$ 480,00')).toBeOnTheScreen();
    expect(screen.getByText('Saída prevista')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Concluir check-out' })).toBeOnTheScreen();
  });

  test('mostra estado vazio quando não há hospedagem em andamento', async () => {
    await renderScreen([]);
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

  test('confirmar envia o check-out e tira a hospedagem da lista', async () => {
    mockedCheckOut.mockResolvedValue({ id: STAY.id, status: 'completed', checkedOutAt: '2026-12-14T18:00:00.000Z' });
    const user = await renderScreen();
    await user.press(await screen.findByRole('button', { name: 'Concluir check-out' }));
    await user.press(screen.getByRole('button', { name: 'Confirmar check-out' }));

    expect(mockedCheckOut).toHaveBeenCalledWith(STAY.id);
    expect(await screen.findByText('Hospedagem de Thor concluída.')).toBeOnTheScreen();
    expect(screen.getByText('Nenhuma hospedagem em andamento.')).toBeOnTheScreen();
    expect(screen.queryByText('Thor')).toBeNull();
  });

  test('mostra o erro do back-end e mantém a hospedagem na lista', async () => {
    mockedCheckOut.mockRejectedValue(apiError(409, 'RESERVATION_NOT_IN_PROGRESS'));
    const user = await renderScreen();
    await user.press(await screen.findByRole('button', { name: 'Concluir check-out' }));
    await user.press(screen.getByRole('button', { name: 'Confirmar check-out' }));

    expect(await screen.findByText('Esta hospedagem não está em andamento. Atualize a lista para conferir.')).toBeOnTheScreen();
    expect(screen.getByText('Thor')).toBeOnTheScreen();
  });
});

describe('Mensagens do check-out', () => {
  test('traduz cada código de erro do back-end', () => {
    expect(hostCheckOutErrorMessage(apiError(409, 'RESERVATION_NOT_IN_PROGRESS'))).toBe(
      'Esta hospedagem não está em andamento. Atualize a lista para conferir.',
    );
    expect(hostCheckOutErrorMessage(apiError(409, 'APPROVED_PAYMENT_REQUIRED'))).toBe(
      'A hospedagem ainda não tem pagamento aprovado.',
    );
    expect(hostCheckOutErrorMessage(apiError(409, 'PLATFORM_FEE_UNAVAILABLE'))).toBe(
      'Não foi possível calcular o valor desta hospedagem. Fale com o suporte.',
    );
    expect(hostCheckOutErrorMessage(apiError(404, 'NOT_FOUND'))).toBe('Hospedagem não encontrada.');
  });

  test('usa a mensagem genérica para código desconhecido e a de conexão sem resposta', () => {
    expect(hostCheckOutErrorMessage(apiError(500, 'INTERNAL_ERROR'))).toBe(
      'Não foi possível concluir o check-out. Tente de novo.',
    );
    expect(hostCheckOutErrorMessage(networkError())).toBe(
      'Não foi possível conectar. Verifique sua internet e tente de novo.',
    );
  });
});

describe('Solicitações de reserva não mostram o check-out', () => {
  test('a tela de solicitações não mostra hospedagem em andamento', async () => {
    mockedPending.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
    mockedList.mockResolvedValue([STAY]);
    await render(<HostReservationsScreen />);
    expect(await screen.findByText('Nenhuma solicitação pendente')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Concluir check-out' })).toBeNull();
  });
});
