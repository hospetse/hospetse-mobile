import { fromIsoDate, startOfDay } from './calendar';

// O check-in só pode ser feito a partir do dia de início da hospedagem (dia local do aparelho).
// O back-end confere de novo pelo dia UTC e responde CHECK_IN_TOO_EARLY se ainda não chegou.
export function canCheckInOn(startDate: string, today: Date = new Date()): boolean {
  const start = fromIsoDate(startDate);
  return start !== null && start.getTime() <= startOfDay(today).getTime();
}

type StayAddress = {
  street?: string | null;
  number?: string | null;
  complement?: string | null;
  neighborhood?: string | null;
  city?: string | null;
  state?: string | null;
};

// Endereço numa linha só, com os campos preenchidos. Sem endereço, devolve null.
export function formatStayAddress(address: StayAddress | null | undefined): string | null {
  if (!address) {
    return null;
  }
  const street = [address.street, address.number].filter(Boolean).join(', ');
  const complement = address.complement ? ` (${address.complement})` : '';
  const district = [address.neighborhood, [address.city, address.state].filter(Boolean).join('/')].filter(Boolean).join(' - ');
  const line = [street + complement, district].filter(Boolean).join(' · ');
  return line || null;
}
