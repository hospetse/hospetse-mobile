import type { HostStay } from '../services/hostReservations';

// Hospedagem em andamento de exemplo, usada enquanto o check-out está provisório (USE_SAMPLE_STAYS).
// Segue o formato de GET /api/v1/me/host/reservations?status=checked_in (#545).
export const SAMPLE_IN_PROGRESS_STAYS: HostStay[] = [
  {
    id: 'sample-stay-1',
    status: 'checked_in',
    startDate: '2026-12-10',
    endDate: '2026-12-14',
    totalValue: 480,
    checkedInAt: '2026-12-10T12:00:00.000Z',
    tutor: { name: 'Carlos Mendes' },
    pet: { name: 'Thor', species: 'dog', size: 'medium', breed: 'Labrador' },
  },
];
