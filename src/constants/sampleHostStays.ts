import type { HostStay } from '../services/hostReservations';

// Hospedagem confirmada (paga e aceita) aguardando o check-in, usada enquanto os dados são provisórios
// (USE_SAMPLE_STAYS). Segue o formato de GET /api/v1/me/host/reservations?status=accepted (#537).
// A data de início já passou, para o botão de check-in aparecer.
export const SAMPLE_ACCEPTED_STAYS: HostStay[] = [
  {
    id: 'sample-stay-1',
    status: 'accepted',
    startDate: '2026-11-28',
    endDate: '2026-12-02',
    totalValue: 480,
    checkedInAt: null,
    tutor: {
      name: 'Carlos Mendes',
      phone: '(43) 90000-0000',
      address: {
        street: 'Rua das Flores',
        number: '120',
        complement: 'Apto 4',
        neighborhood: 'Centro',
        city: 'Londrina',
        state: 'PR',
      },
    },
    pet: { name: 'Thor', species: 'dog', size: 'medium', breed: 'Labrador' },
  },
];
