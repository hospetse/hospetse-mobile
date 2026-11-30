import type { HostStay } from '../services/hostReservations';

// Hospedagem em andamento de exemplo, usada no check-out e na rotina (USE_SAMPLE_STAYS).
// Segue o formato de GET /api/v1/me/host/reservations?status=checked_in (#545).
export const SAMPLE_IN_PROGRESS_STAYS: HostStay[] = [
  {
    id: 'sample-stay-1',
    status: 'checked_in',
    startDate: '2026-12-10',
    endDate: '2026-12-14',
    totalValue: 480,
    checkedInAt: '2026-12-10T12:00:00.000Z',
    medications: null,
    tutor: { name: 'Carlos Mendes' },
    pet: { name: 'Thor', species: 'dog', size: 'medium', breed: 'Labrador' },
  },
  {
    id: 'sample-stay-2',
    status: 'checked_in',
    startDate: '2026-11-29',
    endDate: '2026-12-03',
    totalValue: 360,
    checkedInAt: '2026-11-29T12:00:00.000Z',
    medications: 'Vermífugo, 1 comprimido às 8h',
    tutor: { name: 'Ana Souza' },
    pet: { name: 'Mel', species: 'cat', size: 'small', breed: 'SRD' },
  },
];
