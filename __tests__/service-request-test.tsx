import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';

import ServiceRequestScreen, { availableTimeSlots } from '../src/app/solicitar-servico/[id]';
import { backendApi } from '../src/services/api';
import { toServiceRequestError } from '../src/services/serviceRequests';
import { toIsoDate } from '../src/utils/calendar';
import { apiError } from '../test-utils/http';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), dismissTo: jest.fn(), push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('../src/services/api', () => {
  class SessionExpiredError extends Error {}
  return { backendApi: { get: jest.fn(), post: jest.fn() }, SessionExpiredError };
});

const mockedParams = useLocalSearchParams as jest.Mock;
const mockedGet = backendApi.get as jest.Mock;
const mockedPost = backendApi.post as jest.Mock;

const HOST_ID = '3f1c2a9e-6b1d-4c3e-9a51-2f0f6d1b7c11';
const PET_ID = '22222222-2222-4222-8222-222222222222';
const HOST = {
  id: HOST_ID,
  name: 'Passeio Feliz',
  description: null,
  pictureUrl: null,
  location: { city: 'Maringá', neighborhood: 'Zona 7' },
  photos: [],
  accepts: { species: [], sizes: [], breeds: [] },
  services: [{ id: 'service-1', name: 'Serviço', price: 50 }],
  reputation: { rating: null, reviewCount: 0 },
};
const PETS = [{ id: PET_ID, name: 'Luna', species: 'cat', breed: null, size: 'small' }];

function futureDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + 30);
  return toIsoDate(date);
}

function respond() {
  mockedGet.mockImplementation((url: string) =>
    Promise.resolve({ data: url === '/api/v1/me/pets' ? { items: PETS } : HOST }),
  );
}

async function renderScreen(service = 'Pet Sitter') {
  mockedParams.mockReturnValue({ id: HOST_ID, service, checkIn: futureDate(), petId: PET_ID });
  await render(<ServiceRequestScreen />);
  const user = userEvent.setup();
  await screen.findByRole('header', { name: service === 'Pet Walker' ? 'Passeio' : 'Visita' });
  return user;
}

describe('Solicitação de visita e passeio', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    respond();
  });

  // O preço é o do serviço do prestador (services[0].price = 50), não um valor fixo
  test('mostra o pet, a data recebida da busca e o resumo com o preço do prestador', async () => {
    await renderScreen();

    expect(screen.getByRole('radio', { name: 'Luna' })).toBeSelected();
    expect(screen.getByText('Passeio Feliz')).toBeOnTheScreen();
    expect(screen.getByText('R$ 50,00')).toBeOnTheScreen();
    expect(screen.getByText('Resumo da solicitação')).toBeOnTheScreen();
  });

  test('exige pet, data, horário e o endereço completo antes de enviar', async () => {
    mockedParams.mockReturnValue({ id: HOST_ID, service: 'Pet Sitter' });
    await render(<ServiceRequestScreen />);
    const user = userEvent.setup();
    await screen.findByRole('header', { name: 'Visita' });
    await user.press(screen.getByRole('button', { name: 'Solicitar visita' }));

    expect(screen.getByText('Escolha o pet que receberá o serviço.')).toBeOnTheScreen();
    expect(screen.getByText('Escolha a data do serviço.')).toBeOnTheScreen();
    expect(screen.getByText('Escolha o horário do serviço.')).toBeOnTheScreen();
    expect(screen.getByText('Informe o CEP com 8 dígitos.')).toBeOnTheScreen();
    expect(screen.getByText('Informe a rua.')).toBeOnTheScreen();
    expect(screen.getByText('Informe o número.')).toBeOnTheScreen();
    expect(screen.getByText('Informe o bairro.')).toBeOnTheScreen();
    expect(screen.getByText('Informe a sigla do estado, ex.: SP.')).toBeOnTheScreen();
    // A cidade já vem com a do prestador
    expect(screen.queryByText('Informe a cidade.')).not.toBeOnTheScreen();
    expect(mockedPost).not.toHaveBeenCalled();
  });

  test('pede instruções quando o Tutor estará ausente', async () => {
    const user = await renderScreen();

    fireEvent(screen.getByRole('switch', { name: 'Estarei ausente' }), 'valueChange', true);
    await user.press(screen.getByRole('button', { name: 'Solicitar visita' }));

    expect(screen.getByText('Explique como o prestador poderá entrar.')).toBeOnTheScreen();
  });

  test('mostra medicamentos quando o prestador oferece esse cuidado', async () => {
    await renderScreen();
    expect(screen.getByText('Precisa administrar medicamento')).toBeOnTheScreen();
  });

  test('não mostra medicamentos para um passeio', async () => {
    await renderScreen('Pet Walker');
    expect(screen.queryByText('Precisa administrar medicamento')).not.toBeOnTheScreen();
  });

  // POST /api/v1/service-requests com o corpo do contrato e a Idempotency-Key no cabeçalho
  test('envia a visita ao back-end e mostra a confirmação', async () => {
    mockedPost.mockResolvedValue({
      data: {
        id: 'req-1', status: 'requested', providerId: HOST_ID, providerType: 'pet_sitter', serviceId: 'service-1',
        petId: PET_ID, startsAt: '2026-12-30T17:00:00.000Z', endsAt: '2026-12-30T19:00:00.000Z', totalValue: 50,
        createdAt: '2026-11-30T12:00:00.000Z',
      },
    });
    const user = await renderScreen();

    await user.press(screen.getByRole('radio', { name: '14:00' }));
    await user.press(screen.getByRole('radio', { name: '2 horas' }));
    await user.type(screen.getByLabelText('CEP'), '87020000');
    await user.type(screen.getByLabelText('Rua'), 'Rua das Flores');
    await user.type(screen.getByLabelText('Número'), '123');
    await user.type(screen.getByLabelText('Bairro'), 'Zona 7');
    await user.type(screen.getByLabelText('Estado (UF)'), 'pr');
    await user.press(screen.getByRole('button', { name: 'Solicitar visita' }));

    expect(await screen.findByRole('header', { name: 'Visita solicitada!' })).toBeOnTheScreen();
    expect(mockedPost).toHaveBeenCalledTimes(1);
    const [url, body, config] = mockedPost.mock.calls[0];
    expect(url).toBe('/api/v1/service-requests');
    expect(body).toEqual({
      serviceId: 'service-1',
      petId: PET_ID,
      date: futureDate(),
      startTime: '14:00',
      endTime: '16:00',
      address: {
        zipCode: '87020000', street: 'Rua das Flores', number: '123', complement: null,
        neighborhood: 'Zona 7', city: 'Maringá', state: 'PR',
      },
      tutorAbsent: false,
      accessInstructions: null,
      medications: [],
    });
    expect(config.headers['Idempotency-Key']).toMatch(/^[\w-]{1,100}$/);
  });

  test('passeio não manda endTime', async () => {
    mockedPost.mockResolvedValue({
      data: { id: 'req-2', status: 'requested', providerId: HOST_ID, providerType: 'pet_walker', serviceId: 'service-1',
        petId: PET_ID, startsAt: 'x', endsAt: 'y', totalValue: 50, createdAt: 'z' },
    });
    const user = await renderScreen('Pet Walker');
    expect(screen.queryByText('Duração da visita')).not.toBeOnTheScreen();
    await user.press(screen.getByRole('radio', { name: '10:00' }));
    await user.type(screen.getByLabelText('CEP'), '87020-000');
    await user.type(screen.getByLabelText('Rua'), 'Rua A');
    await user.type(screen.getByLabelText('Número'), '1');
    await user.type(screen.getByLabelText('Bairro'), 'Centro');
    await user.type(screen.getByLabelText('Estado (UF)'), 'PR');
    await user.press(screen.getByRole('button', { name: 'Solicitar passeio' }));

    expect(await screen.findByRole('header', { name: 'Passeio solicitado!' })).toBeOnTheScreen();
    expect(mockedPost.mock.calls[0][1]).not.toHaveProperty('endTime');
  });

  test('mapeia os erros do back-end nos campos e estados da tela', () => {
    expect(toServiceRequestError(apiError(400, 'VALIDATION_ERROR', [{ field: 'startTime', message: 'horário inválido' }]))).toEqual({
      kind: 'fields',
      fields: { time: 'horário inválido' },
    });
    expect(toServiceRequestError(apiError(400, 'VALIDATION_ERROR', [
      { field: 'address.zipCode', message: 'deve ter 8 dígitos' },
      { field: 'address', message: 'fora da área de atendimento' },
      { field: 'endTime', message: 'obrigatório para visita' },
      { field: 'medications.0.times', message: 'lista de horários' },
    ]))).toEqual({
      kind: 'fields',
      fields: { zipCode: 'deve ter 8 dígitos', address: 'fora da área de atendimento', duration: 'obrigatório para visita', medication: 'lista de horários' },
    });
    expect(toServiceRequestError(apiError(409, 'PERIOD_UNAVAILABLE'))).toEqual({ kind: 'unavailable' });
    expect(toServiceRequestError(apiError(409, 'PET_ALREADY_BOOKED'))).toEqual({ kind: 'pet-busy' });
    expect(toServiceRequestError(apiError(403, 'PROFILE_INCOMPLETE'))).toEqual({ kind: 'profile-incomplete' });
  });

  test('não usa horário que já passou quando a data é hoje', () => {
    const date = new Date(2026, 10, 16);
    const now = new Date(2026, 10, 16, 14, 1);
    expect(availableTimeSlots(date, now)).toEqual(['16:00', '18:00']);
  });

  test('erro de carregamento permite tentar novamente', async () => {
    mockedGet.mockRejectedValueOnce(apiError(500, 'INTERNAL_ERROR'));
    mockedParams.mockReturnValue({ id: HOST_ID, service: 'Pet Sitter', checkIn: futureDate(), petId: PET_ID });
    await render(<ServiceRequestScreen />);
    const user = userEvent.setup();

    expect(await screen.findByText('Não foi possível carregar os dados do prestador. Tente de novo.')).toBeOnTheScreen();
    mockedGet.mockImplementation((url: string) =>
      Promise.resolve({ data: url === '/api/v1/me/pets' ? { items: PETS } : HOST }),
    );
    await user.press(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByRole('header', { name: 'Visita' })).toBeOnTheScreen();
  });

  test('sem perfil de Tutor, a tela pede o cadastro em vez de "Algo deu errado"', async () => {
    mockedGet.mockImplementation((url: string) =>
      url === '/api/v1/me/pets' ? Promise.reject(apiError(403, 'PROFILE_INCOMPLETE')) : Promise.resolve({ data: HOST }),
    );
    mockedParams.mockReturnValue({ id: HOST_ID, service: 'Pet Sitter', checkIn: futureDate(), petId: PET_ID });
    await render(<ServiceRequestScreen />);
    const user = userEvent.setup();

    expect(await screen.findByRole('header', { name: 'Cadastro incompleto' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Completar cadastro' }));
    expect(router.push).toHaveBeenCalledWith('/perfil/editar');
  });
});
