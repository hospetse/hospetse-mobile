import { render, screen, userEvent } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';

import PaymentScreen from '../src/app/pagamento/[id]';
import { listMyReservations, resetMockReservations } from '../src/services/tutorReservations';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), dismissTo: jest.fn(), push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: require('react-native').View,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

const mockedParams = useLocalSearchParams as jest.Mock;
const RESERVATION_ID = 'reservation-awaiting-payment';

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
    resetMockReservations();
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

  test('aprova o pagamento, mostra comprovante e confirma a contratação', async () => {
    const user = await renderScreen();
    await user.type(screen.getByLabelText('Número do cartão'), '4242424242424242');
    await user.type(screen.getByLabelText('Nome no cartão'), 'Ana Clara');
    await user.type(screen.getByLabelText('Validade'), '12/30');
    await user.type(screen.getByLabelText('CVV'), '123');
    await user.press(screen.getByRole('button', { name: 'Pagar agora' }));

    expect(await screen.findByRole('header', { name: 'Pagamento aprovado!' })).toBeOnTheScreen();
    expect(screen.getByText('•••• 4242')).toBeOnTheScreen();
    expect((await listMyReservations()).items.find((item) => item.id === RESERVATION_ID)?.status).toBe('confirmed');

    await user.press(screen.getByRole('button', { name: 'Ver minhas contratações' }));
    expect(router.replace).toHaveBeenCalledWith('/minhas-contratacoes');
  });

  test('cartão recusado permite tentar novamente', async () => {
    const user = await renderScreen();
    await user.type(screen.getByLabelText('Número do cartão'), '4000000000000002');
    await user.type(screen.getByLabelText('Nome no cartão'), 'Ana Clara');
    await user.type(screen.getByLabelText('Validade'), '12/30');
    await user.type(screen.getByLabelText('CVV'), '123');
    await user.press(screen.getByRole('button', { name: 'Pagar agora' }));

    expect(await screen.findByRole('header', { name: 'Pagamento recusado' })).toBeOnTheScreen();
    expect((await listMyReservations()).items.find((item) => item.id === RESERVATION_ID)?.status).toBe('awaiting_payment');
  });
});
