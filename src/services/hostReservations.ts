import axios from 'axios';

import { SAMPLE_IN_PROGRESS_STAYS } from '../constants/sampleHostStays';
import { backendApi } from './api';

export type HostPendingReservation = {
  id: string;
  status: 'requested';
  serviceId: string;
  startDate: string;
  endDate: string | null;
  dailyPrice: number | null;
  totalValue: number;
  notes: string | null;
  createdAt: string;
  tutor: { name: string };
  pet: {
    name: string;
    species: string;
    size: string | null;
    breed: string | null;
    medicalNotes: string | null;
    behavioralNotes: string | null;
  };
};

export type HostPendingReservationsPage = {
  items: HostPendingReservation[];
  page: number;
  pageSize: number;
  total: number;
};

export type HostDecision = {
  id: string;
  status: 'awaiting_payment' | 'rejected';
  decidedAt: string;
  rejectionReason: string | null;
};

// Solicitações recebidas pelo Host. O Host vem do token, nunca de um id enviado pelo app.
export async function listPendingHostReservations(
  page = 1,
  pageSize = 20,
): Promise<HostPendingReservationsPage> {
  const { data } = await backendApi.get<HostPendingReservationsPage>('/api/v1/me/host/reservations', {
    params: { status: 'requested', page, pageSize },
  });
  return data;
}

export async function acceptHostReservation(id: string): Promise<HostDecision> {
  const { data } = await backendApi.post<HostDecision>(`/api/v1/me/host/reservations/${encodeURIComponent(id)}/accept`);
  return data;
}

export async function rejectHostReservation(id: string, reason: string): Promise<HostDecision> {
  const { data } = await backendApi.post<HostDecision>(
    `/api/v1/me/host/reservations/${encodeURIComponent(id)}/reject`,
    { reason: reason.trim() },
  );
  return data;
}

export type HostStay = {
  id: string;
  status: 'checked_in';
  startDate: string;
  endDate: string | null;
  totalValue: number;
  checkedInAt: string;
  // Medicamentos informados na solicitação; quando preenchido, a rotina exige a medicação (#539)
  medications: string | null;
  tutor: { name: string };
  pet: {
    name: string;
    species: string;
    size: string | null;
    breed: string | null;
  };
};

export type HostCheckOut = {
  id: string;
  status: 'completed';
  checkedOutAt: string;
};

// Dados de exemplo só com EXPO_PUBLIC_USE_SAMPLE_STAYS=true no .env.local (desenvolvimento).
// Sem essa variável, o app usa a API real (GET ...?status=checked_in e PATCH ...check-out, #545).
export const USE_SAMPLE_STAYS = process.env.EXPO_PUBLIC_USE_SAMPLE_STAYS === 'true';

// Estado da simulação: o check-out tira a hospedagem da lista, como faria a API.
let sampleStays: HostStay[] = [...SAMPLE_IN_PROGRESS_STAYS];

// Hospedagens em andamento do Host (status checked_in).
export async function listInProgressHostStays(): Promise<HostStay[]> {
  if (USE_SAMPLE_STAYS) {
    return sampleStays;
  }
  const { data } = await backendApi.get<{ items: HostStay[] }>('/api/v1/me/host/reservations', {
    params: { status: 'checked_in', page: 1, pageSize: 50 },
  });
  return data.items;
}

// Conclui a hospedagem em andamento. Depois disso ela sai da lista de em andamento.
export async function checkOutHostStay(id: string): Promise<HostCheckOut> {
  if (USE_SAMPLE_STAYS) {
    sampleStays = sampleStays.filter((stay) => stay.id !== id);
    return { id, status: 'completed', checkedOutAt: new Date().toISOString() };
  }
  const { data } = await backendApi.patch<HostCheckOut>(
    `/api/v1/reservations/${encodeURIComponent(id)}/check-out`,
  );
  return data;
}

// [provisório] Textos aguardam o design. Os códigos vêm da tabela do README do back-end (#545).
export function hostCheckOutErrorMessage(error: unknown): string {
  if (!axios.isAxiosError(error) || !error.response) {
    return 'Não foi possível conectar. Verifique sua internet e tente de novo.';
  }
  const code = (error.response.data as { code?: string } | undefined)?.code;
  switch (code) {
    case 'RESERVATION_NOT_IN_PROGRESS':
      return 'Esta hospedagem não está em andamento. Atualize a lista para conferir.';
    case 'APPROVED_PAYMENT_REQUIRED':
      return 'A hospedagem ainda não tem pagamento aprovado.';
    case 'PLATFORM_FEE_UNAVAILABLE':
      return 'Não foi possível calcular o valor desta hospedagem. Fale com o suporte.';
    case 'NOT_FOUND':
      return 'Hospedagem não encontrada.';
    default:
      return 'Não foi possível concluir o check-out. Tente de novo.';
  }
}

export function hostDecisionErrorMessage(error: unknown): string {
  if (!axios.isAxiosError(error) || !error.response) {
    return 'Não foi possível conectar. Verifique sua internet e tente de novo.';
  }
  const code = (error.response.data as { code?: string } | undefined)?.code;
  switch (code) {
    case 'RESERVATION_ALREADY_DECIDED':
      return 'A solicitação já foi decidida por outro processo. Atualize a fila para conferir.';
    case 'NO_CAPACITY':
      return 'Não há vaga disponível para todo o período dessa solicitação.';
    case 'PET_ALREADY_BOOKED':
      return 'Esse pet já foi aceito em outra hospedagem no mesmo período.';
    case 'PERIOD_UNAVAILABLE':
      return 'O período foi bloqueado na agenda do Host e não está mais disponível.';
    case 'NOT_FOUND':
      return 'Solicitação não encontrada.';
    default:
      return 'Não foi possível atualizar a solicitação. Tente de novo.';
  }
}
