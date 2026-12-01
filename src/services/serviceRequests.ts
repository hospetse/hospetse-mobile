import axios from 'axios';

import type { ServiceType } from '../constants/search';
import { backendApi, SessionExpiredError } from './api';
import type { TutorReservation } from './tutorReservations';

// Solicitação de visita (Pet Sitter) ou passeio (Pet Walker): POST /api/v1/service-requests (#564).
// Endereço estruturado, igual ao do Tutor e do Host. O back-end exige a mesma cidade do
// prestador e um bairro que ele atende
export type ServiceRequestAddress = {
  zipCode: string;
  street: string;
  number: string;
  complement: string | null;
  neighborhood: string;
  city: string;
  state: string;
};

// Um medicamento no formato do back-end: nome, horários (HH:mm), por quanto tempo e como dar
export type ServiceRequestMedication = {
  type: string;
  times: string[];
  duration: string;
  method: string;
};

export type ServiceRequestInput = {
  // Serviço ativo do prestador: é por ele que o back-end acha o preço e o prestador
  serviceId: string;
  providerId: string;
  providerName: string;
  providerLocation: string;
  providerPicture: string | null;
  serviceType: Exclude<ServiceType, 'Pet Hotel'>;
  petId: string;
  petName: string;
  // YYYY-MM-DD
  date: string;
  // HH:mm
  time: string;
  // Só na visita. No passeio o back-end calcula o fim pela duração do passeio
  endTime: string | null;
  address: ServiceRequestAddress;
  tutorAbsent: boolean;
  accessInstructions: string | null;
  medication: ServiceRequestMedication | null;
  // Preço mostrado na tela; o valor cobrado é o que o back-end devolve
  price: number;
};

// Campos da tela que podem receber um erro do back-end
export type ServiceRequestField =
  | 'pet'
  | 'date'
  | 'time'
  | 'duration'
  | 'address'
  | 'zipCode'
  | 'street'
  | 'number'
  | 'complement'
  | 'neighborhood'
  | 'city'
  | 'state'
  | 'accessInstructions'
  | 'medication';

export type ServiceRequestError =
  | { kind: 'session-expired' }
  | { kind: 'profile-incomplete' }
  | { kind: 'unavailable' }
  | { kind: 'pet-busy' }
  | { kind: 'idempotency' }
  | { kind: 'fields'; fields: Partial<Record<ServiceRequestField, string>> }
  | { kind: 'generic' };

type ApiErrorBody = {
  code?: string;
  details?: { field: string; message: string }[];
};

// Nome do campo no back-end para o campo da tela. "address.zipCode" vira "zipCode";
// "address" sozinho é "fora da área de atendimento"; "medications.0.times" vira "medication"
const FIELD_MAP: Record<string, ServiceRequestField> = {
  petId: 'pet',
  date: 'date',
  startTime: 'time',
  endTime: 'duration',
  address: 'address',
  'address.zipCode': 'zipCode',
  'address.street': 'street',
  'address.number': 'number',
  'address.complement': 'complement',
  'address.neighborhood': 'neighborhood',
  'address.city': 'city',
  'address.state': 'state',
  accessInstructions: 'accessInstructions',
  medications: 'medication',
};

function formField(apiField: string): ServiceRequestField | undefined {
  if (apiField.startsWith('medications.')) {
    return 'medication';
  }
  return FIELD_MAP[apiField];
}

// Códigos do back-end (service-request.service.js / policy.js)
export function toServiceRequestError(error: unknown): ServiceRequestError {
  if (error instanceof SessionExpiredError) {
    return { kind: 'session-expired' };
  }
  if (!axios.isAxiosError(error) || !error.response) {
    return { kind: 'generic' };
  }

  const body = (error.response.data ?? {}) as ApiErrorBody;
  if (body.code === 'PROFILE_INCOMPLETE' || body.code === 'ACCOUNT_RESTRICTED') {
    return { kind: 'profile-incomplete' };
  }
  if (body.code === 'PERIOD_UNAVAILABLE') {
    return { kind: 'unavailable' };
  }
  if (body.code === 'PET_ALREADY_BOOKED') {
    return { kind: 'pet-busy' };
  }
  if (body.code === 'IDEMPOTENCY_KEY_REUSED') {
    return { kind: 'idempotency' };
  }
  if (body.code === 'VALIDATION_ERROR') {
    const fields: Partial<Record<ServiceRequestField, string>> = {};
    for (const detail of body.details ?? []) {
      const field = formField(detail.field);
      // Fica a primeira mensagem de cada campo
      if (field && !fields[field]) {
        fields[field] = detail.message;
      }
    }
    return Object.keys(fields).length > 0 ? { kind: 'fields', fields } : { kind: 'generic' };
  }
  return { kind: 'generic' };
}

// O que a tela de sucesso e Minhas contratações mostram
export type ServiceRequest = TutorReservation & {
  serviceType: Exclude<ServiceType, 'Pet Hotel'>;
  scheduledTime: string;
  address: string;
  accessInstructions: string | null;
  medication: string | null;
};

// Resposta do POST (201 na criação, 200 quando a mesma chave repete a mesma solicitação)
type ServiceRequestResponse = {
  id: string;
  status: string;
  providerId: string;
  providerType: string;
  serviceId: string;
  petId: string;
  startsAt: string;
  endsAt: string;
  totalValue: number;
  createdAt: string;
};

// A mesma chave representa a mesma intenção de contratação, inclusive após uma nova tentativa.
// O back-end aceita até 100 letras, números, "-" ou "_"
export function newServiceRequestKey(): string {
  return `service-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// "Rua das Flores, 123 - Pinheiros, São Paulo"
export function formatServiceAddress(address: ServiceRequestAddress): string {
  const street = [address.street, address.number].filter(Boolean).join(', ');
  const place = [address.neighborhood, address.city].filter(Boolean).join(', ');
  return [street, place].filter(Boolean).join(' - ');
}

// Corpo do POST, só com os campos do contrato: campo a mais é recusado com 400
export function toServiceRequestBody(input: ServiceRequestInput): Record<string, unknown> {
  const complement = input.address.complement?.trim();
  return {
    serviceId: input.serviceId,
    petId: input.petId,
    date: input.date,
    startTime: input.time,
    ...(input.endTime ? { endTime: input.endTime } : {}),
    address: {
      zipCode: input.address.zipCode.replace(/\D/g, ''),
      street: input.address.street.trim(),
      number: input.address.number.trim(),
      complement: complement ? complement : null,
      neighborhood: input.address.neighborhood.trim(),
      city: input.address.city.trim(),
      state: input.address.state.trim().toUpperCase(),
    },
    tutorAbsent: input.tutorAbsent,
    accessInstructions: input.tutorAbsent ? input.accessInstructions : null,
    medications: input.medication ? [input.medication] : [],
  };
}

function medicationSummary(medication: ServiceRequestMedication | null): string | null {
  if (!medication) {
    return null;
  }
  return `${medication.type} (${medication.method}), ${medication.times.join(', ')}, ${medication.duration}`;
}

export async function createServiceRequest(
  input: ServiceRequestInput,
  idempotencyKey: string,
): Promise<ServiceRequest> {
  const { data } = await backendApi.post<ServiceRequestResponse>(
    '/api/v1/service-requests',
    toServiceRequestBody(input),
    { headers: { 'Idempotency-Key': idempotencyKey } },
  );
  if (!data || typeof data.id !== 'string') {
    throw new Error('Resposta de solicitação inválida');
  }

  const request: ServiceRequest = {
    id: data.id,
    status: 'requested',
    hostId: data.providerId,
    serviceId: data.serviceId,
    petId: data.petId,
    startDate: input.date,
    endDate: input.date,
    dailyPrice: data.totalValue,
    totalValue: data.totalValue,
    notes: null,
    createdAt: data.createdAt,
    serviceType: input.serviceType,
    scheduledTime: input.time,
    address: formatServiceAddress(input.address),
    accessInstructions: input.tutorAbsent ? input.accessInstructions : null,
    medication: medicationSummary(input.medication),
    hostName: input.providerName,
    hostLocation: input.providerLocation,
    hostPicture: input.providerPicture,
    petName: input.petName,
  };

  // Minhas contratações lê GET /api/v1/me/contracts, que já traz a solicitação criada
  return request;
}
