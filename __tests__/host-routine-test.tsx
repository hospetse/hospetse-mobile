import { act, render, screen, userEvent } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';

import RoutineScreen from '../src/app/rotina/[id]';
import { registerHostRoutine } from '../src/services/hostReservations';
import { apiError } from '../test-utils/http';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('../src/services/hostReservations', () => ({
  ...jest.requireActual('../src/services/hostReservations'),
  registerHostRoutine: jest.fn(),
}));

const mockedRegister = registerHostRoutine as jest.Mock;

function openScreen(medications: string) {
  (useLocalSearchParams as jest.Mock).mockReturnValue({ id: 'stay-1', petName: 'Thor', medications });
  return render(<RoutineScreen />).then(() => userEvent.setup());
}

describe('Registro da rotina do dia', () => {
  beforeEach(() => jest.clearAllMocks());

  test('sem medicamentos, não pede a medicação', async () => {
    await openScreen('0');
    expect(screen.getByText('Rotina de hoje de Thor')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Medicação dada')).toBeNull();
  });

  test('com medicamentos na solicitação, pede a medicação e o horário', async () => {
    await openScreen('1');
    expect(screen.getByLabelText('Medicação dada')).toBeOnTheScreen();
    expect(screen.getByLabelText('Horário da medicação')).toBeOnTheScreen();
  });

  test('não envia com campos obrigatórios vazios', async () => {
    const user = await openScreen('0');
    await user.press(screen.getByRole('button', { name: 'Salvar rotina' }));

    expect(screen.getAllByText('Preencha este campo.').length).toBeGreaterThanOrEqual(3);
    expect(mockedRegister).not.toHaveBeenCalled();
  });

  test('horário da medicação fora do formato impede o envio', async () => {
    const user = await openScreen('1');
    await user.type(screen.getByLabelText('Atividades do dia'), 'Brincou no pátio');
    await user.type(screen.getByLabelText('Alimentação'), 'Comeu a ração');
    await user.type(screen.getByLabelText('Comportamento'), 'Calmo');
    await user.type(screen.getByLabelText('Medicação dada'), 'Apoquel');
    await user.type(screen.getByLabelText('Horário da medicação'), '25:00');
    await user.press(screen.getByRole('button', { name: 'Salvar rotina' }));

    expect(screen.getByText('Informe o horário no formato 00:00.')).toBeOnTheScreen();
    expect(mockedRegister).not.toHaveBeenCalled();
  });

  test('salva a rotina preenchida e volta para a hospedagem', async () => {
    mockedRegister.mockResolvedValue(undefined);
    const user = await openScreen('0');
    await user.type(screen.getByLabelText('Atividades do dia'), 'Brincou no pátio');
    await user.type(screen.getByLabelText('Alimentação'), 'Comeu a ração');
    await user.type(screen.getByLabelText('Comportamento'), 'Calmo');
    await user.press(screen.getByRole('button', { name: 'Salvar rotina' }));

    expect(mockedRegister).toHaveBeenCalledWith('stay-1', {
      activities: 'Brincou no pátio',
      feeding: 'Comeu a ração',
      behavior: 'Calmo',
    });
    expect(router.replace).toHaveBeenCalledWith({ pathname: '/hospedagem-ativa', params: { rotina: 'salva', pet: 'Thor' } });
  });

  test('mostra o erro do back-end e não volta', async () => {
    mockedRegister.mockRejectedValue(apiError(409, 'RESERVATION_NOT_IN_PROGRESS'));
    const user = await openScreen('0');
    await user.type(screen.getByLabelText('Atividades do dia'), 'Brincou');
    await user.type(screen.getByLabelText('Alimentação'), 'Comeu');
    await user.type(screen.getByLabelText('Comportamento'), 'Calmo');
    await user.press(screen.getByRole('button', { name: 'Salvar rotina' }));

    expect(await screen.findByText('A rotina só pode ser registrada durante a hospedagem em andamento.')).toBeOnTheScreen();
    expect(router.replace).not.toHaveBeenCalled();
  });
});