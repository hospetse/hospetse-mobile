import axios from 'axios';

import type { ServiceType } from '../constants/search';
import { SessionExpiredError } from './api';
import { addMockReservation, TutorReservation } from './tutorReservations';

// Contrato provisório da solicitação de visita e passeio (#565).
// A API HSP-PBI-043-TSK-01 ainda não está disponível, então a tela grava no
// mesmo modelo simulado usado por Minhas contratações.
export type ServiceRequestInput = {
  providerId: string;
  providerName: string;
  providerLocation: string;
  providerPicture: string | null;
  serviceType: Exclude<ServiceType, 'Pet Hotel'>;
  petId: string;
  petName: string;
  date: string;
  time: string;
  address: string;
  accessInstructions: string | null;
  medication: string | null;
  price: number;
};

export type ServiceRequestField = 'pet' | 'date' | 'time' | 'address' | 'accessInstructions' | 'medication';

export type ServiceRequestError =
  | { kind: 'session-expired' }
  | { kind: 'profile-incomplete' }
  | { kind: 'unavailable' }
  | { kind: 'idempotency' }
  | { kind: 'fields'; fields: Partial<Record<ServiceRequestField, string>> }
  | { kind: 'generic' };

type ApiErrorBody = {
  code?: string;
  details?: { field: string; message: string }[];
};

// Códigos provisórios: confirmar no OpenAPI da #564 quando a API for publicada.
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
  if (['PROVIDER_UNAVAILABLE', 'SLOT_UNAVAILABLE', 'TIME_UNAVAILABLE'].includes(body.code ?? '')) {
    return { kind: 'unavailable' };
  }
  if (body.code === 'IDEMPOTENCY_KEY_REUSED') {
    return { kind: 'idempotency' };
  }
  if (body.code === 'VALIDATION_ERROR') {
    const fields: Partial<Record<ServiceRequestField, string>> = {};
    const fieldMap: Record<string, ServiceRequestField> = {
      petId: 'pet',
      date: 'date',
      startDate: 'date',
      time: 'time',
      startTime: 'time',
      address: 'address',
      accessInstructions: 'accessInstructions',
      medication: 'medication',
    };
    for (const detail of body.details ?? []) {
      const field = fieldMap[detail.field];
      if (field) {
        fields[field] = detail.message;
      }
    }
    return Object.keys(fields).length > 0 ? { kind: 'fields', fields } : { kind: 'generic' };
  }
  return { kind: 'generic' };
}

export type ServiceRequest = TutorReservation & {
  serviceType: Exclude<ServiceType, 'Pet Hotel'>;
  scheduledTime: string;
  address: string;
  accessInstructions: string | null;
  medication: string | null;
};

const requests = new Map<string, ServiceRequest>();
let sequence = 0;

// A mesma chave representa a mesma intenção de contratação, inclusive após uma nova tentativa.
export function newServiceRequestKey(): string {
  return `service-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// Simula o POST que será integrado quando o backend publicar o contrato.
export async function createServiceRequest(
  input: ServiceRequestInput,
  idempotencyKey: string,
): Promise<ServiceRequest> {
  const previous = requests.get(idempotencyKey);
  if (previous) {
    return previous;
  }

  const request: ServiceRequest = {
    id: `service-request-${++sequence}`,
    status: 'requested',
    hostId: input.providerId,
    serviceId: `${input.serviceType.toLowerCase().replace(' ', '-')}-mock`,
    petId: input.petId,
    startDate: input.date,
    endDate: input.date,
    dailyPrice: input.price,
    totalValue: input.price,
    notes: null,
    createdAt: new Date().toISOString(),
    serviceType: input.serviceType,
    scheduledTime: input.time,
    address: input.address,
    accessInstructions: input.accessInstructions,
    medication: input.medication,
    hostName: input.providerName,
    hostLocation: input.providerLocation,
    hostPicture: input.providerPicture,
    petName: input.petName,
  };

  requests.set(idempotencyKey, request);
  addMockReservation(request);
  return request;
}

export function clearMockServiceRequests(): void {
  requests.clear();
  sequence = 0;
}
