import axios from 'axios';

import { SAMPLE_ACCEPTED_STAYS } from '../constants/sampleHostStays';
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

export type HostStayAddress = {
  street: string | null;
  number: string | null;
  complement: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  zipCode?: string | null;
};

// Hospedagem do Host: 'accepted' espera o check-in; 'checked_in' está em andamento (#537 e #546).
// Telefone e endereço do Tutor só vêm depois do check-in.
export type HostStay = {
  id: string;
  status: 'accepted' | 'checked_in';
  startDate: string;
  endDate: string | null;
  totalValue: number;
  checkedInAt: string | null;
  // Medicamentos informados pelo Tutor na solicitação. Quando há, a rotina exige a medicação (#539)
  medications?: string | null;
  tutor: { name: string; phone?: string | null; address?: HostStayAddress | null };
  pet: {
    name: string;
    species: string;
    size: string | null;
    breed: string | null;
  };
};

export type HostCheckIn = {
  id: string;
  status: 'checked_in';
  checkedInAt: string;
};

export type HostCheckOut = {
  id: string;
  status: 'completed';
  checkedOutAt: string;
};

// Dados de exemplo só com EXPO_PUBLIC_USE_SAMPLE_STAYS=true no .env.local (desenvolvimento).
// Sem essa variável, o app usa a API real (#536 e #545).
export const USE_SAMPLE_STAYS = process.env.EXPO_PUBLIC_USE_SAMPLE_STAYS === 'true';

// Estado da simulação: o check-in move a hospedagem para "em andamento" e o check-out a tira da lista.
let sampleAccepted: HostStay[] = [...SAMPLE_ACCEPTED_STAYS];
let sampleInProgress: HostStay[] = [];

// Reservas confirmadas (status accepted) que aguardam o check-in.
export async function listAcceptedHostStays(): Promise<HostStay[]> {
  if (USE_SAMPLE_STAYS) {
    return sampleAccepted;
  }
  const { data } = await backendApi.get<{ items: HostStay[] }>('/api/v1/me/host/reservations', {
    params: { status: 'accepted', page: 1, pageSize: 50 },
  });
  return data.items;
}

// Hospedagens em andamento do Host (status checked_in).
export async function listInProgressHostStays(): Promise<HostStay[]> {
  if (USE_SAMPLE_STAYS) {
    return sampleInProgress;
  }
  const { data } = await backendApi.get<{ items: HostStay[] }>('/api/v1/me/host/reservations', {
    params: { status: 'checked_in', page: 1, pageSize: 50 },
  });
  return data.items;
}

// Registra a chegada do pet. Depois disso a hospedagem fica em andamento.
export async function checkInHostStay(id: string): Promise<HostCheckIn> {
  if (USE_SAMPLE_STAYS) {
    const stay = sampleAccepted.find((item) => item.id === id);
    const checkedInAt = new Date().toISOString();
    if (stay) {
      sampleAccepted = sampleAccepted.filter((item) => item.id !== id);
      sampleInProgress = [...sampleInProgress, { ...stay, status: 'checked_in', checkedInAt }];
    }
    return { id, status: 'checked_in', checkedInAt };
  }
  const { data } = await backendApi.patch<HostCheckIn>(`/api/v1/reservations/${encodeURIComponent(id)}/check-in`);
  return data;
}

// Conclui a hospedagem em andamento. Depois disso ela sai da lista de em andamento.
export async function checkOutHostStay(id: string): Promise<HostCheckOut> {
  if (USE_SAMPLE_STAYS) {
    sampleInProgress = sampleInProgress.filter((stay) => stay.id !== id);
    return { id, status: 'completed', checkedOutAt: new Date().toISOString() };
  }
  const { data } = await backendApi.patch<HostCheckOut>(
    `/api/v1/reservations/${encodeURIComponent(id)}/check-out`,
  );
  return data;
}

// Rotina diária do dia (#539). Passeio e banho são opcionais; a medicação só vai quando há medicamentos.
export type HostRoutineInput = {
  activities: string;
  feeding: string;
  behavior: string;
  walk?: string;
  bath?: string;
  medication?: { description: string; administeredAt: string };
};

// Registra a rotina da hospedagem em andamento. O back-end aceita só com a hospedagem checked_in.
export async function registerHostRoutine(id: string, input: HostRoutineInput): Promise<void> {
  if (USE_SAMPLE_STAYS) {
    return;
  }
  await backendApi.post(`/api/v1/reservations/${encodeURIComponent(id)}/activities`, input);
}

// [provisório] Textos aguardam o design. Os códigos vêm do README do back-end (#539).
export function hostRoutineErrorMessage(error: unknown): string {
  if (!axios.isAxiosError(error) || !error.response) {
    return 'Não foi possível conectar. Verifique sua internet e tente de novo.';
  }
  const code = (error.response.data as { code?: string } | undefined)?.code;
  switch (code) {
    case 'VALIDATION_ERROR':
      return 'Algum dado da rotina não foi aceito. Confira os campos e tente de novo.';
    case 'RESERVATION_NOT_IN_PROGRESS':
      return 'A rotina só pode ser registrada durante a hospedagem em andamento.';
    case 'NOT_FOUND':
      return 'Não encontramos esta hospedagem. Atualize a lista e tente de novo.';
    default:
      return 'Não foi possível salvar a rotina agora. Tente de novo em instantes.';
  }
}

// [provisório] Textos aguardam o design. Os códigos vêm do README do back-end (#536).
export function hostCheckInErrorMessage(error: unknown): string {
  if (!axios.isAxiosError(error) || !error.response) {
    return 'Não foi possível conectar. Verifique sua internet e tente de novo.';
  }
  const code = (error.response.data as { code?: string } | undefined)?.code;
  switch (code) {
    case 'CHECK_IN_TOO_EARLY':
      return 'Ainda não é a data de início da hospedagem. O check-in libera no dia da chegada do pet.';
    case 'RESERVATION_NOT_CONFIRMED':
      return 'Esta hospedagem não está confirmada ou já teve check-in. Atualize a lista para conferir.';
    case 'NOT_FOUND':
      return 'Não encontramos esta hospedagem. Atualize a lista e tente de novo.';
    default:
      return 'Não foi possível fazer o check-in agora. Tente de novo em instantes.';
  }
}
// [provisório] Textos aguardam o design. Os códigos vêm da tabela do README do back-end (#545).
export function hostCheckOutErrorMessage(error: unknown): string {
  if (!axios.isAxiosError(error) || !error.response) {
    return 'Não foi possível conectar. Verifique sua internet e tente de novo.';
  }
  const code = (error.response.data as { code?: string } | undefined)?.code;
  switch (code) {
    case 'RESERVATION_NOT_IN_PROGRESS':
      return 'Esta hospedagem não está mais em andamento. Atualize a lista para conferir.';
    case 'APPROVED_PAYMENT_REQUIRED':
      return 'Esta hospedagem ainda não tem pagamento aprovado, então não pode ser concluída.';
    case 'PLATFORM_FEE_UNAVAILABLE':
      return 'Não conseguimos calcular o valor desta hospedagem. Fale com o suporte.';
    case 'NOT_FOUND':
      return 'Não encontramos esta hospedagem. Atualize a lista e tente de novo.';
    default:
      return 'Não foi possível concluir o check-out agora. Tente de novo em instantes.';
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
