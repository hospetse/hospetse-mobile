import type { ChatMessage } from '../constants/sampleChat';
import { SAMPLE_CHAT } from '../constants/sampleChat';
import type { HostDetails } from './hosts';
import { listMyReservations } from './tutorReservations';

import type { TutorReservationStatus } from './tutorReservations';

export type ConversationRole = 'tutor' | 'host';

export type MockConversation = {
  host: HostDetails;
  messages: ChatMessage[];
  status: TutorReservationStatus;
};

const FALLBACK_HOST: HostDetails = {
  id: 'host-current',
  name: 'Atendimento Hospetse',
  description: null,
  pictureUrl: null,
  location: { city: null, neighborhood: null },
  photos: [],
  accepts: { species: [], sizes: [], breeds: [] },
  services: [{ id: 'service-mock', name: 'Serviço', price: 0 }],
  reputation: { rating: null, reviewCount: 0 },
};

// Contrato simulado da conversa ligada a uma contratação (#549).
// A mesma chave de contratação devolve o mesmo histórico para Tutor e Host.
export async function getMockConversation(
  conversationId: string,
  hostId: string,
): Promise<MockConversation> {
  const reservations = await listMyReservations();
  const reservation = reservations.items.find((item) => item.id === conversationId);
  const host: HostDetails = reservation
    ? {
        ...FALLBACK_HOST,
        id: reservation.hostId,
        name: reservation.hostName,
        pictureUrl: reservation.hostPicture,
        location: {
          city: reservation.hostLocation,
          neighborhood: null,
        },
        services: [{ id: reservation.serviceId ?? 'service-mock', name: reservation.serviceType ?? 'Serviço', price: reservation.dailyPrice ?? reservation.totalValue }],
      }
    : { ...FALLBACK_HOST, id: hostId };

  return {
    host,
    messages: SAMPLE_CHAT.map((message) => ({ ...message })),
    status: reservation?.status ?? 'requested',
  };
}
