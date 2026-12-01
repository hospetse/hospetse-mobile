import type { ServiceType } from '../constants/search';
import { isProfileIncompleteError } from '../utils/isProfileIncompleteError';
import { backendApi } from './api';

// Lista de contratações do Tutor (#534), vinda de GET /api/v1/me/contracts (HSP-PBI-046-TSK-01).
export type TutorReservationStatus =
  | 'awaiting_payment'
  | 'requested'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type TutorReservation = {
  id: string;
  status: TutorReservationStatus;
  hostId: string;
  serviceId?: string;
  hostName: string;
  hostLocation: string;
  hostPicture: string | null;
  petId: string;
  petName: string;
  startDate: string;
  endDate: string;
  // Ausente na lista da API: só a solicitação de visita/passeio simulada (#565) preenche
  dailyPrice?: number;
  totalValue: number;
  notes?: string | null;
  createdAt?: string;
  // Campos adicionais da solicitação de visita/passeio (#565), ausentes nas hospedagens antigas.
  serviceType?: ServiceType;
  scheduledTime?: string;
  address?: string;
  accessInstructions?: string | null;
  medication?: string | null;
};

export type TutorReservationsPage = {
  items: TutorReservation[];
  total: number;
};

// Item de GET /api/v1/me/contracts (#533). O filtro "só do Tutor logado" é do back-end, pelo JWT
type ContractItem = {
  id: string;
  type: 'hospedagem' | 'visita' | 'passeio';
  status: string;
  provider: { id: string; name: string; city: string | null; pictureUrl: string | null };
  pet: { id: string; name: string };
  startDate: string;
  endDate: string | null;
  totalValue: number;
};

// Status do back-end (Glossário) → status que as telas do App já usam
const STATUS: Record<string, TutorReservationStatus> = {
  requested: 'requested',
  awaiting_payment: 'awaiting_payment',
  accepted: 'confirmed',
  checked_in: 'in_progress',
  checked_out: 'completed',
  completed: 'completed',
  rejected: 'cancelled',
  cancelled: 'cancelled',
};

const SERVICE_TYPE: Record<ContractItem['type'], ServiceType> = {
  hospedagem: 'Pet Hotel',
  visita: 'Pet Sitter',
  passeio: 'Pet Walker',
};

export function toReservation(item: ContractItem): TutorReservation {
  return {
    id: item.id,
    status: STATUS[item.status] ?? 'requested',
    hostId: item.provider.id,
    hostName: item.provider.name,
    hostLocation: item.provider.city ?? '',
    hostPicture: item.provider.pictureUrl,
    petId: item.pet.id,
    petName: item.pet.name,
    startDate: item.startDate,
    endDate: item.endDate ?? item.startDate,
    totalValue: item.totalValue,
    serviceType: SERVICE_TYPE[item.type],
  };
}

// shortcut: só a primeira página (50, o máximo da API); paginar a tela quando um Tutor passar disso
export async function listMyReservations(): Promise<TutorReservationsPage> {
  try {
    const { data } = await backendApi.get<{ items: ContractItem[]; total: number }>('/api/v1/me/contracts', {
      params: { pageSize: 50 },
    });
    return { items: data.items.map(toReservation), total: data.total };
  } catch (error) {
    // Conta sem perfil de Tutor (só Host, por exemplo) não tem contratações: o back-end responde 403 PROFILE_INCOMPLETE
    if (isProfileIncompleteError(error)) return { items: [], total: 0 };
    throw error;
  }
}
