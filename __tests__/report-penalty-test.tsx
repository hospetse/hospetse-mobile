import { render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { PenaltyNoticeModal } from '../src/components/PenaltyNoticeModal';
import { ReportModal } from '../src/components/ReportModal';
import { acknowledgePenalty, listPenaltyNotices } from '../src/services/penalties';
import { createReport } from '../src/services/reports';
import { apiError, networkError } from '../test-utils/http';

jest.mock('expo-blur', () => ({ BlurView: () => null }));
jest.mock('../src/services/reports', () => ({
  ...jest.requireActual('../src/services/reports'),
  createReport: jest.fn(),
}));
jest.mock('../src/services/penalties', () => ({
  ...jest.requireActual('../src/services/penalties'),
  listPenaltyNotices: jest.fn(),
  acknowledgePenalty: jest.fn(),
}));

const mockedCreate = createReport as jest.Mock;
const mockedNotices = listPenaltyNotices as jest.Mock;
const mockedAck = acknowledgePenalty as jest.Mock;
const TARGET = { type: 'user' as const, id: '6f1c2b8e-3a4d-4e5f-8a9b-0c1d2e3f4a5b' };

describe('Denúncia', () => {
  beforeEach(() => jest.clearAllMocks());

  async function renderModal() {
    const onClose = jest.fn();
    await render(<ReportModal onClose={onClose} target={TARGET} visible />);
    return { user: userEvent.setup(), onClose };
  }

  test('sem motivo, pede o motivo e não envia', async () => {
    const { user } = await renderModal();
    await user.press(screen.getByRole('button', { name: 'Enviar denúncia' }));
    expect(screen.getByText('Escolha um motivo.')).toBeOnTheScreen();
    expect(mockedCreate).not.toHaveBeenCalled();
  });

  test('envia o motivo e confirma sem dados do denunciado', async () => {
    mockedCreate.mockResolvedValue({ id: 'r1', status: 'open', analysisDueAt: '2026-12-07T12:00:00.000Z' });
    const { user } = await renderModal();
    await user.press(screen.getByRole('radio', { name: 'Fraude' }));
    await user.type(screen.getByLabelText('Detalhes'), 'Cobrou por fora');
    await user.press(screen.getByRole('button', { name: 'Enviar denúncia' }));
    expect(await screen.findByRole('header', { name: 'Denúncia enviada' })).toBeOnTheScreen();
    expect(screen.getByText(/não fica sabendo quem denunciou/)).toBeOnTheScreen();
    expect(mockedCreate).toHaveBeenCalledWith(TARGET, 'fraud', 'Cobrou por fora');
  });

  test('denúncia repetida mostra o erro do back-end', async () => {
    mockedCreate.mockRejectedValue(apiError(409, 'DUPLICATE_REPORT'));
    const { user } = await renderModal();
    await user.press(screen.getByRole('radio', { name: 'Maus-tratos ao pet' }));
    await user.press(screen.getByRole('button', { name: 'Enviar denúncia' }));
    expect(await screen.findByText(/já denunciou este item/)).toBeOnTheScreen();
  });

  test('cancelar fecha sem enviar', async () => {
    const { user, onClose } = await renderModal();
    await user.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onClose).toHaveBeenCalled();
    expect(mockedCreate).not.toHaveBeenCalled();
  });
});

describe('Aviso de penalidade por cima da Home', () => {
  beforeEach(() => jest.clearAllMocks());

  const WARNING = { id: 'p1', type: 'warning', reason: 'Mensagens ofensivas.', endsAt: null };
  const SUSPENSION = { id: 'p2', type: 'suspension', reason: 'Cancelamentos repetidos.', endsAt: '2026-11-28T12:00:00.000Z' };

  test('mostra tipo e motivo, e só fecha depois da ciência de cada aviso', async () => {
    mockedNotices.mockResolvedValue([WARNING, SUSPENSION]);
    mockedAck.mockResolvedValue(undefined);
    await render(<PenaltyNoticeModal />);
    const user = userEvent.setup();
    expect(await screen.findByRole('header', { name: 'Advertência' })).toBeOnTheScreen();
    expect(screen.getByText('Mensagens ofensivas.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Estou ciente' }));
    expect(mockedAck).toHaveBeenCalledWith('p1');
    expect(await screen.findByRole('header', { name: 'Suspensão encerrada' })).toBeOnTheScreen();
    expect(screen.getByText('28/11/2026')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Estou ciente' }));
    expect(mockedAck).toHaveBeenCalledWith('p2');
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Estou ciente' })).not.toBeOnTheScreen());
  });

  test('falha ao registrar a ciência mantém o aviso', async () => {
    mockedNotices.mockResolvedValue([WARNING]);
    mockedAck.mockRejectedValue(networkError());
    await render(<PenaltyNoticeModal />);
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Estou ciente' }));
    expect(await screen.findByText('Não foi possível registrar sua ciência. Tente de novo.')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Advertência' })).toBeOnTheScreen();
  });

  test('sem aviso, não mostra nada', async () => {
    mockedNotices.mockResolvedValue([]);
    await render(<PenaltyNoticeModal />);
    await waitFor(() => expect(mockedNotices).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: 'Estou ciente' })).not.toBeOnTheScreen();
  });
});
