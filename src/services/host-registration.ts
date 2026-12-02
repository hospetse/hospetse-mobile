import axios from 'axios';
import { Platform } from 'react-native';

import {
  CareExperience,
  HostDocumentType,
  isCareKind,
  PetSpecies,
  ProviderKind,
} from '../constants/hostRegistration';
import type { PetSize } from '../constants/search';
import { backendApi, SessionExpiredError } from './api';

// Cadastro do prestador no back-end. Host (hotel) usa /api/v1/me/host (#325); Pet Sitter e
// Pet Walker usam /api/v1/me/provider (#341, #342). Os dois têm a mesma validação e o mesmo formato
// de erro no back-end, então as telas e este serviço servem aos três tipos (#635)

// Raiz das rotas do cadastro para cada tipo
function basePath(kind: ProviderKind): string {
  return kind === 'hotel' ? '/api/v1/me/host' : '/api/v1/me/provider';
}

const HOST_VALIDATION_STATUSES = ['draft', 'pending', 'approved', 'rejected'] as const;
export type HostValidationStatus = typeof HOST_VALIDATION_STATUSES[number];

export type HostAddressPayload = {
  zipCode: string;
  street: string;
  number: string;
  complement: string | null;
  neighborhood: string;
  city: string;
  state: string;
};

// Corpo do PUT /api/v1/me/host ou /api/v1/me/provider. Campo omitido fica como está no servidor.
// capacity é só do Host; personType, administersMedication, experienceRange e kilometerRadius só do
// cuidador: o back-end recusa o campo do outro tipo
export type HostDraftInput = {
  providerType: ProviderKind;
  name: string;
  description?: string;
  cpfCnpj?: string;
  address?: HostAddressPayload;
  capacity?: number;
  personType?: 'pf' | 'pj';
  administersMedication?: boolean;
  experienceRange?: CareExperience;
  kilometerRadius?: number;
  acceptedSpecies?: PetSpecies[];
  acceptedSizes?: PetSize[];
};

export type HostProfile = {
  id: string;
  validationStatus: HostValidationStatus;
  rejectionReason: string | null;
  providerType: string;
  name: string;
  description: string | null;
  // Só os 4 últimos dígitos: o CPF ou CNPJ inteiro nunca volta
  cpfCnpjMasked: string | null;
  address: HostAddressPayload | null;
  capacity: number | null;
  acceptedSpecies: string[];
  acceptedSizes: string[];
  acceptedBreeds: string[];
  documents: { id: string; type: string }[];
  photos: { id: string; url: string }[];
  // Só no cadastro de cuidador (GET /me/provider)
  personType?: 'pf' | 'pj' | null;
  administersMedication?: boolean | null;
  experienceRange?: string | null;
  kilometerRadius?: number | null;
};

// Arquivo pronto para subir: endereço local, nome e tipo
export type UploadFile = {
  uri: string;
  name: string;
  type: string;
};

type ApiErrorBody = {
  code?: string;
  message?: string;
  details?: { field: string; message: string }[];
};

// Tempo maior que o padrão do cliente: foto de 5 MB em rede lenta passa dos 15 s
const UPLOAD_TIMEOUT_MS = 60000;

// Lê o cadastro do usuário para retomar o rascunho. Devolve null quando ele ainda não começou
export async function getHostProfile(): Promise<HostProfile | null> {
  try {
    const { data } = await backendApi.get<HostProfile>('/api/v1/me/host');
    if (
      data?.providerType !== 'hotel' ||
      !HOST_VALIDATION_STATUSES.includes(data.validationStatus) ||
      !Array.isArray(data.acceptedSpecies) ||
      !Array.isArray(data.acceptedSizes) ||
      !Array.isArray(data.documents) ||
      !Array.isArray(data.photos)
    ) {
      throw new Error('Resposta do cadastro de anfitrião inválida');
    }
    return data;
  } catch (error) {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 404 &&
      (error.response.data as ApiErrorBody | undefined)?.code === 'NOT_FOUND'
    ) {
      return null;
    }
    throw error;
  }
}

// Cadastro de Pet Sitter ou Pet Walker do usuário (GET /api/v1/me/provider). null quando ele não tem.
// O back-end responde 404 também para quem tem cadastro de Host: esse vem do getHostProfile
export async function getCareProfile(): Promise<HostProfile | null> {
  try {
    const { data } = await backendApi.get<HostProfile>('/api/v1/me/provider');
    if (
      !isCareKind(data?.providerType ?? '') ||
      !HOST_VALIDATION_STATUSES.includes(data.validationStatus) ||
      !Array.isArray(data.acceptedSpecies) ||
      !Array.isArray(data.acceptedSizes) ||
      !Array.isArray(data.documents) ||
      !Array.isArray(data.photos)
    ) {
      throw new Error('Resposta do cadastro de prestador inválida');
    }
    return data;
  } catch (error) {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 404 &&
      (error.response.data as ApiErrorBody | undefined)?.code === 'NOT_FOUND'
    ) {
      return null;
    }
    throw error;
  }
}

// O cadastro de prestador do usuário, seja Host ou cuidador. O back-end só deixa um por conta
export async function getProviderProfile(): Promise<HostProfile | null> {
  return (await getHostProfile()) ?? (await getCareProfile());
}

// Cria o rascunho na primeira chamada e atualiza nas seguintes. A rota vem do tipo do rascunho
export async function saveHostDraft(input: HostDraftInput): Promise<HostProfile> {
  const { data } = await backendApi.put<HostProfile>(basePath(input.providerType), input);
  return data;
}

// Envia o rascunho para validação. O perfil fica pendente até o Administrador decidir.
// O submit do cuidador recusa corpo: o POST vai sem corpo
export async function submitHostProfile(kind: ProviderKind = 'hotel'): Promise<HostProfile> {
  const { data } = await backendApi.post<HostProfile>(`${basePath(kind)}/submit`);
  return data;
}

async function buildForm(file: UploadFile, fields: Record<string, string> = {}): Promise<FormData> {
  const form = new FormData();
  // O back-end lê um campo de texto (type) e um arquivo (file), nessa ordem
  for (const [name, value] of Object.entries(fields)) {
    form.append(name, value);
  }
  if (Platform.OS === 'web') {
    const blob = await (await fetch(file.uri)).blob();
    form.append('file', blob, file.name);
  } else {
    form.append('file', { uri: file.uri, name: file.name, type: file.type } as unknown as Blob);
  }
  return form;
}

function progressReporter(onProgress?: (percent: number) => void) {
  return (event: { loaded: number; total?: number }) => {
    if (onProgress && event.total) {
      onProgress(Math.min(100, Math.round((event.loaded * 100) / event.total)));
    }
  };
}

// Um arquivo por requisição, para mostrar o progresso e repetir só o que falhou
export async function uploadHostPhoto(
  file: UploadFile,
  onProgress?: (percent: number) => void,
  kind: ProviderKind = 'hotel',
): Promise<{ id: string }> {
  const { data } = await backendApi.post<{ id: string }>(
    `${basePath(kind)}/photos`,
    await buildForm(file),
    {
      // Sem Content-Type manual: o axios/FormData geram o boundary do multipart, que o multer precisa
      timeout: UPLOAD_TIMEOUT_MS,
      onUploadProgress: progressReporter(onProgress),
    },
  );
  return data;
}

export async function uploadHostDocument(
  type: HostDocumentType,
  file: UploadFile,
  onProgress?: (percent: number) => void,
  kind: ProviderKind = 'hotel',
): Promise<{ id: string }> {
  const { data } = await backendApi.post<{ id: string }>(
    `${basePath(kind)}/documents`,
    await buildForm(file, { type }),
    {
      // Sem Content-Type manual: o axios/FormData geram o boundary do multipart, que o multer precisa
      timeout: UPLOAD_TIMEOUT_MS,
      onUploadProgress: progressReporter(onProgress),
    },
  );
  return data;
}

// O que a tela faz com cada erro do cadastro
export type HostError =
  | { kind: 'session-expired' }
  // O cadastro já foi enviado e não edita mais
  | { kind: 'already-submitted' }
  // A conta já tem cadastro de outro tipo de prestador (o back-end só deixa um, e não troca o tipo)
  | { kind: 'type-conflict' }
  // Campos que o Host pode corrigir (VALIDATION_ERROR com details)
  | { kind: 'fields'; details: { field: string; message: string }[] }
  // Limite de arquivos atingido: repetir não adianta
  | { kind: 'limit'; message: string }
  // Armazenamento de arquivos fora do ar, ou dois envios ao mesmo tempo: pode repetir
  | { kind: 'retry' }
  // Sem rede ou timeout: pode repetir
  | { kind: 'network' }
  | { kind: 'generic' };

// Traduz o envelope de erro do back-end ({ code, message, details }) para a tela
export function toHostError(error: unknown): HostError {
  if (error instanceof SessionExpiredError) {
    // O cliente da API já levou ao login
    return { kind: 'session-expired' };
  }
  if (!axios.isAxiosError(error)) {
    return { kind: 'generic' };
  }
  if (!error.response) {
    return { kind: 'network' };
  }

  const body = (error.response.data ?? {}) as ApiErrorBody;
  switch (body.code) {
    case 'HOST_ALREADY_SUBMITTED':
    case 'PROVIDER_ALREADY_SUBMITTED':
      return { kind: 'already-submitted' };
    case 'PROVIDER_TYPE_CONFLICT':
      return { kind: 'type-conflict' };
    case 'VALIDATION_ERROR':
      return body.details && body.details.length > 0
        ? { kind: 'fields', details: body.details }
        : { kind: 'generic' };
    case 'FILE_LIMIT_REACHED':
      return { kind: 'limit', message: body.message ?? 'Limite de arquivos atingido.' };
    case 'STORAGE_UNAVAILABLE':
    case 'HOST_DRAFT_CONFLICT':
    case 'PROVIDER_DRAFT_CONFLICT':
      return { kind: 'retry' };
    default:
      return { kind: 'generic' };
  }
}
