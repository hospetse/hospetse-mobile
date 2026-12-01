import type { TutorReservation } from '../src/services/tutorReservations';

// Contratação aguardando pagamento, no formato do App, para os testes que não exercitam a lista da API
export const AWAITING_PAYMENT: TutorReservation = {
  id: 'reservation-awaiting-payment',
  status: 'awaiting_payment',
  hostId: 'host-demo-1',
  hostName: 'Recanto Pata Mansa',
  hostLocation: 'Maringá',
  hostPicture: null,
  petId: 'pet-demo-1',
  petName: 'Paçoca',
  startDate: '2026-12-18',
  endDate: '2026-12-21',
  dailyPrice: 250,
  totalValue: 750,
};
