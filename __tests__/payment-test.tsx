import { render, screen, userEvent } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { AxiosError, AxiosResponse } from 'axios';

import PaymentScreen from '../src/app/pagamento/[id]';
import { backendApi } from '../src/services/api';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), dismissTo: jest.fn(), push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: require('react-native').View,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('../src/services/api', () => ({
  backendApi: { get: jest.fn(), post: jest.fn() },
}));

const mockedParams = useLocalSearchParams as jest.Mock;
const mockedGet = backendApi.get as jest.Mock;
const mockedPost = backendApi.post as jest.Mock;
const RESERVATION_ID = '11111111-1111-4111-8111-111111111111';

// Item no formato de GET /api/v1/me/contracts
const CONTRACT = {
  id: RESERVATION_ID,
  type: 'hospedagem',
  status: 'awaiting_payment',
  statusLabel: 'Aguardando pagamento',
  provider: { id: 'provider-1', name: 'Recanto Pata Mansa', city: 'Maringá', pictureUrl: null },
  pet: { id: 'pet-1', name: 'Paçoca' },
  startDate: '2026-12-18',
  endDate: '2026-12-21',
  totalValue: 750,
};

function paymentResponse(status: 'approved' | 'rejected' | 'pending') {
  return { data: { transactionId: 'tx-1', status, amount: 750, failureCode: null, createdAt: '2026-12-01T10:00:00.000Z' } };
}

function apiError(status: number, code: string): AxiosError {
  return new AxiosError('Erro HTTP', 'ERR_BAD_REQUEST', undefined, undefined, { status, data: { code } } as AxiosResponse);
}

async function fillCard(user: ReturnType<typeof userEvent.setup>, number: string) {
  await user.type(screen.getByLabelText('Número do cartão'), number);
  await user.type(screen.getByLabelText('Nome no cartão'), 'Ana Clara');
  await user.type(screen.getByLabelText('Validade'), '12/30');
  await user.type(screen.getByLabelText('CVV'), '123');
  await user.press(screen.getByRole('button', { name: 'Pagar agora' }));
}

async function renderScreen() {
  mockedParams.mockReturnValue({ id: RESERVATION_ID });
  await render(<PaymentScreen />);
  const user = userEvent.setup();
  await screen.findByRole('header', { name: 'Pagamento' });
  return user;
}

describe('Tela de pagamento', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedGet.mockResolvedValue({ data: { items: [CONTRACT], page: 1, pageSize: 50, total: 1 } });
  });

  test('mostra o resumo da contratação e o valor do snapshot', async () => {
    await renderScreen();

    expect(screen.getByText('Recanto Pata Mansa')).toBeOnTheScreen();
    expect(screen.getByText('Paçoca')).toBeOnTheScreen();
    expect(screen.getByText('R$ 750,00')).toBeOnTheScreen();
  });

  test('valida o cartão antes de tentar pagar', async () => {
    const user = await renderScreen();
    await user.press(screen.getByRole('button', { name: 'Pagar agora' }));

    expect(screen.getByText('Informe um número de cartão válido.')).toBeOnTheScreen();
    expect(screen.getByText('Informe o nome impresso no cartão.')).toBeOnTheScreen();
    expect(screen.getByText('Informe a validade no formato MM/AA.')).toBeOnTheScreen();
    expect(screen.getByText('Informe o código de segurança.')).toBeOnTheScreen();
  });

  test('envia o token de teste ao back-end e mostra o comprovante', async () => {
    mockedPost.mockResolvedValue(paymentResponse('approved'));
    const user = await renderScreen();
    await fillCard(user, '4242424242424242');

    expect(await screen.findByRole('header', { name: 'Pagamento aprovado!' })).toBeOnTheScreen();
    expect(screen.getByText('•••• 4242')).toBeOnTheScreen();
    expect(mockedPost).toHaveBeenCalledWith(
      `/api/v1/contracts/${RESERVATION_ID}/payment`,
      { paymentMethodToken: 'pm_card_visa' },
      { headers: { 'Idempotency-Key': expect.stringMatching(/^payment-/) } },
    );
    // O número do cartão nunca vai para o back-end
    expect(JSON.stringify(mockedPost.mock.calls)).not.toContain('4242424242424242');

    await user.press(screen.getByRole('button', { name: 'Ver minhas contratações' }));
    expect(router.replace).toHaveBeenCalledWith('/minhas-contratacoes');
  });

  test('cartão recusado mostra o aviso e envia o token de recusa', async () => {
    mockedPost.mockResolvedValue(paymentResponse('rejected'));
    const user = await renderScreen();
    await fillCard(user, '4000000000000002');

    expect(await screen.findByRole('header', { name: 'Pagamento recusado' })).toBeOnTheScreen();
    expect(mockedPost.mock.calls[0][1]).toEqual({ paymentMethodToken: 'pm_card_chargeDeclined' });
  });

  test('cartão que não é de teste não chama o back-end', async () => {
    const user = await renderScreen();
    await fillCard(user, '5555555555554444');

    expect(await screen.findByRole('header', { name: 'Use um cartão de teste' })).toBeOnTheScreen();
    expect(mockedPost).not.toHaveBeenCalled();
  });

  test('contratação já paga mostra o aviso', async () => {
    mockedPost.mockRejectedValue(apiError(409, 'RESERVATION_NOT_PAYABLE'));
    const user = await renderScreen();
    await fillCard(user, '4242424242424242');

    expect(await screen.findByRole('header', { name: 'Pagamento já realizado' })).toBeOnTheScreen();
  });
});
