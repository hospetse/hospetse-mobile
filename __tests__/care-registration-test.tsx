import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Text } from 'react-native';

import HostPanelScreen from '../src/app/anfitriao';
import HostUnderReviewScreen from '../src/app/cadastro-host/analise';
import HostPhotosScreen from '../src/app/cadastro-host/fotos';
import HostSpaceScreen from '../src/app/cadastro-host/index';
import CareKindScreen from '../src/app/cadastro-host/tipo';
import PerfilScreen from '../src/app/perfil';
import {
  EMPTY_HOST_REGISTRATION,
  HostRegistrationData,
  HostRegistrationProvider,
  useHostRegistration,
} from '../src/context/HostRegistrationContext';
import { usePets } from '../src/context/PetsContext';
import { useSession } from '../src/context/SessionContext';
import { backendApi } from '../src/services/api';
import { pickDocument } from '../src/services/document-picker';
import { getCareProfile, HostProfile, toHostError } from '../src/services/host-registration';
import { pickPhoto } from '../src/services/photo-picker';
import { lookupZipCode } from '../src/services/zip-code';
import { apiError } from '../test-utils/http';

// Cadastro de Pet Sitter e Pet Walker (#635): mesmo fluxo do Host, nas rotas /api/v1/me/provider

jest.mock('expo-router', () => ({
  Redirect: ({ href }: { href: string }) => {
    jest.requireActual('react').useEffect(() => jest.requireMock('expo-router').router.replace(href), [href]);
    return null;
  },
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissTo: jest.fn() },
  Stack: { Screen: () => null },
  useFocusEffect: (effect: React.EffectCallback) => jest.requireActual('react').useEffect(effect, [effect]),
}));
jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});
jest.mock('../src/context/SessionContext', () => ({ useSession: jest.fn() }));
jest.mock('../src/context/PetsContext', () => ({ usePets: jest.fn() }));
jest.mock('../src/services/api', () => {
  class SessionExpiredError extends Error {}
  return { backendApi: { get: jest.fn(), post: jest.fn(), put: jest.fn() }, SessionExpiredError };
});
jest.mock('../src/services/photo-picker', () => {
  class PhotoTooLargeError extends Error {}
  return { PhotoTooLargeError, pickPhoto: jest.fn() };
});
jest.mock('../src/services/document-picker', () => {
  class DocumentTooLargeError extends Error {}
  return { DocumentTooLargeError, pickDocument: jest.fn() };
});
jest.mock('../src/services/zip-code', () => {
  const actual = jest.requireActual('../src/services/zip-code');
  return { ...actual, lookupZipCode: jest.fn() };
});

const mockedGet = backendApi.get as jest.Mock;
const mockedPost = backendApi.post as jest.Mock;
const mockedPut = backendApi.put as jest.Mock;
const mockedPickPhoto = pickPhoto as jest.Mock;
const mockedPickDocument = pickDocument as jest.Mock;
const mockedLookup = lookupZipCode as jest.Mock;

const VALID_CPF = '52998224725';
const IDENTITY = 'Documento de identidade (RG ou CNH)';
const PROOF = 'Comprovante de endereço';
const QUALIFICATION = 'Certificado de qualificação (opcional)';

const CARE_PROFILE: HostProfile = {
  id: 'p1',
  validationStatus: 'draft',
  rejectionReason: null,
  providerType: 'pet_walker',
  name: 'Ana Souza',
  description: 'a'.repeat(80),
  cpfCnpjMasked: null,
  address: null,
  capacity: null,
  acceptedSpecies: ['dog'],
  acceptedSizes: ['small'],
  acceptedBreeds: [],
  documents: [],
  photos: [],
  personType: null,
  administersMedication: false,
  experienceRange: '1_3',
  kilometerRadius: 5,
};

// Responde /me/host com 404 (não é Host) e /me/provider com o cadastro de cuidador, ou 404
function respondProfiles(care: HostProfile | null) {
  mockedGet.mockImplementation((url: string) => {
    if (url === '/api/v1/me/provider' && care) return Promise.resolve({ data: care });
    return Promise.reject(apiError(404, 'NOT_FOUND'));
  });
}

// Mostra o tipo do cadastro guardado no contexto, para o teste conferir a escolha
function KindProbe() {
  const { data } = useHostRegistration();
  return <Text testID="kind">{data.providerType}</Text>;
}

async function renderWithProvider(ui: React.ReactElement, initialData?: HostRegistrationData) {
  await render(<HostRegistrationProvider initialData={initialData}>{ui}</HostRegistrationProvider>);
}

async function press(name: string | RegExp, role: 'button' | 'checkbox' | 'radio' = 'button') {
  await fireEvent.press(screen.getByRole(role, { name }));
}

async function type(label: string, text: string) {
  await fireEvent.changeText(screen.getByLabelText(label), text);
}

beforeEach(() => {
  jest.clearAllMocks();
  for (const mock of [mockedGet, mockedPost, mockedPut, mockedPickPhoto, mockedPickDocument, mockedLookup]) {
    mock.mockReset();
  }
  (useSession as jest.Mock).mockReturnValue({
    currentUser: {
      user: { id: 'u1', authUserId: 'a1', name: 'Ana Souza', email: 'ana@exemplo.com' },
      profile: { status: 'complete', missingFields: [] },
      permissions: { canSearch: true, canContract: true },
    },
    logout: jest.fn(),
  });
  (usePets as jest.Mock).mockReturnValue({ pets: [], loading: false });
});

describe('entrada do cuidador', () => {
  test('Tutor sem cadastro vê o convite de cuidador, ao lado do de Host, e vai para a escolha do tipo', async () => {
    respondProfiles(null);
    await renderWithProvider(<PerfilScreen />);
    expect(await screen.findByText('Seja um cuidador')).toBeOnTheScreen();
    expect(screen.getByText('Seja um Host')).toBeOnTheScreen();
    await press('Quero ser Pet Sitter ou Pet Walker');
    expect(router.push).toHaveBeenCalledWith('/cadastro-host/tipo');
  });

  test('a escolha exige um tipo e guarda Pet Sitter ou Pet Walker antes do formulário', async () => {
    await renderWithProvider(<><CareKindScreen /><KindProbe /></>);
    await press('Continuar');
    expect(screen.getByText('Escolha Pet Sitter ou Pet Walker.')).toBeOnTheScreen();
    expect(router.push).not.toHaveBeenCalled();
    await press(/Pet Walker/, 'radio');
    await press('Continuar');
    expect(screen.getByTestId('kind').props.children).toBe('pet_walker');
    expect(router.push).toHaveBeenCalledWith('/cadastro-host');
  });

  test('cuidador com rascunho retoma na etapa salva, com o título do tipo', async () => {
    respondProfiles(CARE_PROFILE);
    await renderWithProvider(<PerfilScreen />);
    expect(await screen.findByText('Cadastro de Pet Walker')).toBeOnTheScreen();
    expect(screen.queryByText('Seja um cuidador')).toBeNull();
    await press('Continuar cadastro');
    expect(router.push).toHaveBeenNthCalledWith(1, '/cadastro-host');
    expect(router.push).toHaveBeenNthCalledWith(2, '/cadastro-host/fotos');
  });

  test('cuidador aprovado abre a situação do cadastro, não o painel do Anfitrião', async () => {
    respondProfiles({ ...CARE_PROFILE, validationStatus: 'approved' });
    await renderWithProvider(<PerfilScreen />);
    expect(await screen.findByText('Ver cadastro')).toBeOnTheScreen();
    await press('Ver cadastro');
    expect(router.push).toHaveBeenCalledWith('/cadastro-host/analise');
  });

  test('o painel do Anfitrião devolve o cuidador ao Perfil', async () => {
    respondProfiles({ ...CARE_PROFILE, validationStatus: 'approved' });
    await renderWithProvider(<HostPanelScreen />);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/perfil'));
  });
});

describe('etapa 1 do cuidador', () => {
  const WALKER: HostRegistrationData = { ...EMPTY_HOST_REGISTRATION, providerType: 'pet_walker' };

  test('pede raio e experiência no lugar da capacidade e mostra todos os erros juntos', async () => {
    await renderWithProvider(<HostSpaceScreen />, WALKER);
    expect(screen.getByText('Torne-se Pet Walker')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Quantos pets você recebe ao mesmo tempo?')).toBeNull();
    expect(screen.queryByText('Estrutura do espaço')).toBeNull();
    await press('Avançar para fotos e Endereço');
    expect(screen.getByText('Escolha ao menos uma espécie.')).toBeOnTheScreen();
    expect(screen.getByText('Escolha ao menos um porte aceito.')).toBeOnTheScreen();
    expect(screen.getByText('Informe o raio de atendimento em km.')).toBeOnTheScreen();
    expect(screen.getByText('Escolha a sua experiência com pets.')).toBeOnTheScreen();
    expect(screen.getByText('Escreva a apresentação do cuidador.')).toBeOnTheScreen();
    expect(mockedPut).not.toHaveBeenCalled();
  });

  test('raio inválido mostra o erro no campo', async () => {
    await renderWithProvider(<HostSpaceScreen />, WALKER);
    await type('Raio de atendimento (km)', '0');
    await press('Avançar para fotos e Endereço');
    expect(
      screen.getByText('Informe um raio maior que 0, até 9999,99 km, com até 2 casas decimais.'),
    ).toBeOnTheScreen();
  });

  test('salva o rascunho em /me/provider com o tipo escolhido e os campos de cuidador', async () => {
    mockedPut.mockResolvedValue({ data: {} });
    await renderWithProvider(<HostSpaceScreen />, WALKER);
    await press('Cães', 'checkbox');
    await press(/Pequeno/, 'checkbox');
    await type('Raio de atendimento (km)', '5,5');
    await press('1 a 3 anos', 'radio');
    await fireEvent(screen.getByRole('switch', { name: 'Administra medicamentos?' }), 'valueChange', true);
    await type('Apresentação do Cuidador', 'a'.repeat(80));
    await press('Avançar para fotos e Endereço');
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/cadastro-host/fotos'));
    expect(mockedPut).toHaveBeenCalledWith('/api/v1/me/provider', {
      providerType: 'pet_walker',
      name: 'Ana Souza',
      description: 'a'.repeat(80),
      acceptedSpecies: ['dog'],
      acceptedSizes: ['small'],
      administersMedication: true,
      experienceRange: '1_3',
      kilometerRadius: 5.5,
    });
  });

  test('raio ausente recusado pelo servidor aparece no campo', async () => {
    await renderWithProvider(<HostSpaceScreen />, {
      ...WALKER,
      serverErrors: { kilometerRadius: 'Informe o raio de atendimento em km.' },
    });
    expect(screen.getByText('Informe o raio de atendimento em km.')).toBeOnTheScreen();
    await type('Raio de atendimento (km)', '3');
    expect(screen.queryByText('Informe o raio de atendimento em km.')).toBeNull();
  });

  test('conta com cadastro de outro tipo vê o aviso e não avança', async () => {
    mockedPut.mockRejectedValue(apiError(409, 'PROVIDER_TYPE_CONFLICT'));
    await renderWithProvider(<HostSpaceScreen />, {
      ...WALKER,
      acceptedSpecies: ['dog'],
      acceptedSizes: ['small'],
      kilometerRadius: '5',
      experienceRange: 'gt_3',
      description: 'a'.repeat(80),
    });
    await press('Avançar para fotos e Endereço');
    expect(await screen.findByText('Cadastro de outro tipo')).toBeOnTheScreen();
    expect(router.push).not.toHaveBeenCalled();
  });
});

describe('etapa 2 do cuidador', () => {
  const SITTER: HostRegistrationData = {
    ...EMPTY_HOST_REGISTRATION,
    providerType: 'pet_sitter',
    description: 'a'.repeat(80),
    acceptedSpecies: ['dog'],
    acceptedSizes: ['small'],
    kilometerRadius: '5',
    experienceRange: '1_3',
  };

  async function fillPhotoAddressAndDocuments() {
    mockedPickPhoto.mockResolvedValueOnce('file:///eu.jpg');
    await press('Enviar Foto');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Trocar foto' })).toBeTruthy());
    mockedLookup.mockResolvedValue({ street: 'Rua A', neighborhood: 'Centro', city: 'São Paulo', state: 'SP' });
    await type('CEP', '01001000');
    await press('Buscar CEP');
    await waitFor(() => expect(screen.getByLabelText('Bairro').props.value).toBe('Centro'));
    await type('Número', '10');
    await type('CPF ou CNPJ', VALID_CPF);
    for (const [label, name] of [[IDENTITY, 'rg.pdf'], [PROOF, 'conta.pdf'], [QUALIFICATION, 'curso.pdf']]) {
      mockedPickDocument.mockResolvedValueOnce({ uri: `file:///${name}`, name, mimeType: 'application/pdf' });
      await press(`Enviar arquivo: ${label}`);
      await waitFor(() => expect(screen.getByText(name)).toBeTruthy());
    }
  }

  test('sem cômodos, com foto de apresentação e certificado de qualificação opcional', async () => {
    await renderWithProvider(<HostPhotosScreen />, SITTER);
    expect(screen.getByText('Torne-se Pet Sitter')).toBeOnTheScreen();
    expect(screen.getByText('Sua foto')).toBeOnTheScreen();
    expect(screen.queryByText('Foto dos Cômodos')).toBeNull();
    expect(screen.getByText(QUALIFICATION)).toBeOnTheScreen();
    await press('Enviar para análise');
    expect(screen.getByText('Envie uma foto de apresentação.')).toBeOnTheScreen();
    expect(screen.getByText('Envie o documento de identidade.')).toBeOnTheScreen();
    // A qualificação não é obrigatória
    expect(screen.queryByText('Confira o certificado de qualificação.')).toBeNull();
    expect(mockedPut).not.toHaveBeenCalled();
  });

  test('envia rascunho, foto, documentos (com qualificação) e submete pelas rotas de prestador', async () => {
    mockedPut.mockResolvedValue({ data: {} });
    mockedPost.mockResolvedValue({ data: { id: 'x' } });
    await renderWithProvider(<HostPhotosScreen />, SITTER);
    await fillPhotoAddressAndDocuments();
    await press('Enviar para análise');
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/cadastro-host/analise'));

    const [url, body] = mockedPut.mock.calls[0];
    expect(url).toBe('/api/v1/me/provider');
    expect(body).toMatchObject({ providerType: 'pet_sitter', personType: 'pf', cpfCnpj: VALID_CPF, kilometerRadius: 5 });
    expect(body).not.toHaveProperty('capacity');
    expect(mockedPost.mock.calls.map((call) => call[0])).toEqual([
      '/api/v1/me/provider/photos',
      '/api/v1/me/provider/documents',
      '/api/v1/me/provider/documents',
      '/api/v1/me/provider/documents',
      '/api/v1/me/provider/submit',
    ]);
    // O submit do cuidador vai sem corpo (o back-end recusa qualquer campo)
    expect(mockedPost.mock.calls[4]).toEqual(['/api/v1/me/provider/submit']);
    const sentTypes = mockedPost.mock.calls.slice(1, 4).map((call) => (call[1] as FormData).get('type'));
    expect(sentTypes).toEqual(['identity', 'proof_of_address', 'qualification']);
  });

  test('raio ausente na submissão volta à etapa 1 com o erro no campo', async () => {
    mockedPut.mockResolvedValue({ data: {} });
    mockedPost.mockImplementation((url: string) =>
      url.endsWith('/submit')
        ? Promise.reject(apiError(400, 'VALIDATION_ERROR', [{ field: 'kilometerRadius', message: 'obrigatório' }]))
        : Promise.resolve({ data: { id: 'x' } }),
    );
    await renderWithProvider(<><HostPhotosScreen /><ServerErrorProbe /></>, SITTER);
    await fillPhotoAddressAndDocuments();
    await press('Enviar para análise');
    await waitFor(() => expect(router.dismissTo).toHaveBeenCalledWith('/cadastro-host'));
    expect(screen.getByTestId('server-errors').props.children).toContain('kilometerRadius');
  });

  test('erros do servidor aparecem todos de uma vez nos campos', async () => {
    mockedPut.mockResolvedValue({ data: {} });
    mockedPost.mockImplementation((url: string) =>
      url.endsWith('/submit')
        ? Promise.reject(apiError(400, 'VALIDATION_ERROR', [
            { field: 'photos', message: 'envie ao menos uma foto' },
            { field: 'documents.identity', message: 'obrigatório' },
            { field: 'address.number', message: 'obrigatório, até 20 caracteres' },
          ]))
        : Promise.resolve({ data: { id: 'x' } }),
    );
    await renderWithProvider(<HostPhotosScreen />, SITTER);
    await fillPhotoAddressAndDocuments();
    await press('Enviar para análise');
    expect(await screen.findByText('Envie uma foto de apresentação.')).toBeOnTheScreen();
    expect(screen.getByText('Envie o documento de identidade.')).toBeOnTheScreen();
    expect(screen.getByText('Confira o número.')).toBeOnTheScreen();
    expect(router.push).not.toHaveBeenCalled();
  });

  test('cadastro já enviado leva à tela de análise', async () => {
    mockedPut.mockRejectedValue(apiError(409, 'PROVIDER_ALREADY_SUBMITTED'));
    await renderWithProvider(<HostPhotosScreen />, SITTER);
    await fillPhotoAddressAndDocuments();
    await press('Enviar para análise');
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/cadastro-host/analise'));
  });
});

// Mostra as chaves de erro do servidor guardadas no contexto
function ServerErrorProbe() {
  const { data } = useHostRegistration();
  return <Text testID="server-errors">{Object.keys(data.serverErrors).join(',')}</Text>;
}

describe('análise do cuidador', () => {
  test('pendente cita o tipo e as solicitações de visita ou passeio', async () => {
    respondProfiles({ ...CARE_PROFILE, providerType: 'pet_sitter', validationStatus: 'pending' });
    await renderWithProvider(<HostUnderReviewScreen />);
    expect(await screen.findByText(/cadastro de Pet Sitter/)).toBeOnTheScreen();
    expect(screen.getByText('Você só recebe solicitações de visita ou passeio depois da aprovação.')).toBeOnTheScreen();
  });

  test('aprovado não oferece o painel do Anfitrião', async () => {
    respondProfiles({ ...CARE_PROFILE, validationStatus: 'approved' });
    await renderWithProvider(<HostUnderReviewScreen />);
    expect(await screen.findByText('Seu cadastro de Pet Walker foi aprovado.')).toBeOnTheScreen();
    expect(screen.queryByText('Abrir painel do Anfitrião')).toBeNull();
    expect(screen.getByRole('button', { name: 'Voltar ao Perfil' })).toBeOnTheScreen();
  });
});

describe('serviço do cadastro de cuidador', () => {
  test('getCareProfile devolve null quando não há cadastro de cuidador', async () => {
    mockedGet.mockRejectedValue(apiError(404, 'NOT_FOUND'));
    await expect(getCareProfile()).resolves.toBeNull();
  });

  test('códigos de erro do prestador viram os mesmos casos do Host', () => {
    expect(toHostError(apiError(409, 'PROVIDER_ALREADY_SUBMITTED'))).toEqual({ kind: 'already-submitted' });
    expect(toHostError(apiError(409, 'PROVIDER_DRAFT_CONFLICT'))).toEqual({ kind: 'retry' });
    expect(toHostError(apiError(409, 'PROVIDER_TYPE_CONFLICT'))).toEqual({ kind: 'type-conflict' });
  });
});
