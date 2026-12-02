import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import RoutineScreen from '../src/app/rotina/[id]';
import type { HostStay } from '../src/services/hostReservations';
import { listInProgressHostStays } from '../src/services/hostReservations';
import { createRoutineRecord, listRoutineItems } from '../src/services/hostRoutine';
import { apiError } from '../test-utils/http';

const mockParams = { id: 'sample-stay-1' };

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@react-native-community/datetimepicker', () => () => null);
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('../src/services/hostReservations', () => ({
  ...jest.requireActual('../src/services/hostReservations'),
  listInProgressHostStays: jest.fn(),
}));
jest.mock('../src/services/hostRoutine', () => ({
  ...jest.requireActual('../src/services/hostRoutine'),
  listRoutineItems: jest.fn(),
  createRoutineRecord: jest.fn(),
}));

// Hospedagens em andamento: uma sem medicação e outra com
const IN_PROGRESS_STAYS: HostStay[] = [
  {
    id: 'sample-stay-1',
    status: 'checked_in',
    startDate: '2026-12-10',
    endDate: '2026-12-14',
    totalValue: 480,
    checkedInAt: '2026-12-10T12:00:00.000Z',
    medications: null,
    tutor: { name: 'Carlos Mendes' },
    pet: { name: 'Thor', species: 'dog', size: 'medium', breed: 'Labrador' },
  },
  {
    id: 'sample-stay-2',
    status: 'checked_in',
    startDate: '2026-11-29',
    endDate: '2026-12-03',
    totalValue: 360,
    checkedInAt: '2026-11-29T12:00:00.000Z',
    medications: 'Vermífugo, 1 comprimido às 8h',
    tutor: { name: 'Ana Souza' },
    pet: { name: 'Mel', species: 'cat', size: 'small', breed: 'SRD' },
  },
];

const mockedStays = listInProgressHostStays as jest.Mock;
const mockedList = listRoutineItems as jest.Mock;
const mockedCreate = createRoutineRecord as jest.Mock;

async function renderScreen(id = 'sample-stay-1') {
  mockParams.id = id;
  mockedStays.mockResolvedValue(IN_PROGRESS_STAYS);
  mockedList.mockResolvedValue([]);
  await render(<RoutineScreen />);
  await screen.findByRole('header', { name: 'Rotina do dia' });
  return userEvent.setup();
}

async function fillRequired(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText('Atividades'), 'Brincou no quintal');
  await user.type(screen.getByLabelText('Alimentação'), 'Comeu tudo');
  await user.type(screen.getByLabelText('Comportamento'), 'Calmo');
}

describe('Registro da rotina diária pelo Host', () => {
  beforeEach(() => jest.clearAllMocks());

  test('destaca todos os campos obrigatórios de uma vez e não envia', async () => {
    const user = await renderScreen();
    await user.press(await screen.findByRole('button', { name: 'Salvar rotina' }));
    expect(screen.getByText('Conte o que o pet fez.')).toBeOnTheScreen();
    expect(screen.getByText('Conte como foi a alimentação.')).toBeOnTheScreen();
    expect(screen.getByText('Conte como foi o comportamento.')).toBeOnTheScreen();
    expect(mockedCreate).not.toHaveBeenCalled();
  });

  test('registro salvo aparece na lista do dia', async () => {
    const registeredAt = new Date().toISOString();
    mockedCreate.mockResolvedValue({
      reservationId: 'sample-stay-1',
      registeredAt,
      items: [{ id: 'log-1', type: 'activities', description: 'Brincou no quintal', administeredAt: null, registeredAt }],
    });
    const user = await renderScreen();
    expect(screen.getByText('Nenhum registro hoje.')).toBeOnTheScreen();
    await fillRequired(user);
    await user.press(screen.getByRole('button', { name: 'Salvar rotina' }));
    expect(await screen.findByText('Rotina registrada.')).toBeOnTheScreen();
    expect(mockedCreate).toHaveBeenCalledWith('sample-stay-1', {
      activities: 'Brincou no quintal',
      feeding: 'Comeu tudo',
      behavior: 'Calmo',
    }, undefined);
    // Fechado mostra só a hora; ao tocar, abre com as partes
    expect(screen.queryByText('Brincou no quintal')).not.toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: /^Registro das / }));
    expect(screen.getByText('Brincou no quintal')).toBeOnTheScreen();
    expect(screen.queryByText('Nenhum registro hoje.')).not.toBeOnTheScreen();
  });

  test('passeio e banho só aparecem quando a resposta é Sim', async () => {
    await renderScreen();
    expect(screen.queryByLabelText('Passeio')).not.toBeOnTheScreen();
    expect(screen.queryByLabelText('Banho')).not.toBeOnTheScreen();
    const [walkYes, bathYes] = screen.getAllByRole('radio', { name: 'Sim' });
    await fireEvent.press(walkYes);
    await fireEvent.press(bathYes);
    expect(screen.getByLabelText('Passeio')).toBeOnTheScreen();
    expect(screen.getByLabelText('Banho')).toBeOnTheScreen();
  });

  test('medicação só aparece quando a solicitação informou medicamentos', async () => {
    await renderScreen('sample-stay-1');
    expect(screen.queryByText('Medicação')).not.toBeOnTheScreen();
    await screen.unmount();
    await renderScreen('sample-stay-2');
    expect(screen.getByText('Medicação')).toBeOnTheScreen();
    expect(screen.getByLabelText('Medicamento e dose')).toBeOnTheScreen();
    expect(screen.getByLabelText('Hora em que foi dado')).toBeOnTheScreen();
  });

  test('erros por campo do back-end aparecem nos campos', async () => {
    mockedCreate.mockRejectedValue(apiError(400, 'VALIDATION_ERROR', [{ field: 'behavior', message: 'obrigatório' }]));
    const user = await renderScreen();
    await fillRequired(user);
    await user.press(screen.getByRole('button', { name: 'Salvar rotina' }));
    expect(await screen.findByText('Conte como foi o comportamento.')).toBeOnTheScreen();
  });

  test('hospedagem encerrada mostra o erro do back-end', async () => {
    mockedCreate.mockRejectedValue(apiError(409, 'RESERVATION_NOT_IN_PROGRESS'));
    const user = await renderScreen();
    await fillRequired(user);
    await user.press(screen.getByRole('button', { name: 'Salvar rotina' }));
    expect(await screen.findByText('A rotina só pode ser registrada com a hospedagem em andamento.')).toBeOnTheScreen();
  });

  test('hospedagem fora da lista de em andamento não mostra o formulário', async () => {
    await renderScreen('outra');
    expect(await screen.findByText('Esta hospedagem não está mais em andamento.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Salvar rotina' })).not.toBeOnTheScreen();
  });
});
