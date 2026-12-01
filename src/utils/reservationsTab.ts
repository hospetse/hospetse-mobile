import { backendApi } from '../services/api';
import { getErrorStatus, isRequestError } from '../services/auth';
import { getHostProfile, type HostValidationStatus } from '../services/host-registration';
import type { ProviderType } from '../services/hosts';

export type ReservationsTabPath = '/reservas' | '/minhas-contratacoes';

export const RESERVATION_PROVIDER_LABELS: Record<ProviderType, string> = {
  hotel: 'Anfitrião',
  pet_sitter: 'Pet Sitter',
  pet_walker: 'Pet Walker',
};

export async function getReservationsProvider(): Promise<ProviderType | null> {
  const host = await getHostProfile();
  if (host) return host.validationStatus === 'approved' ? 'hotel' : null;

  try {
    const { data } = await backendApi.get<{ providerType: ProviderType; validationStatus: HostValidationStatus }>('/api/v1/me/provider');
    const { providerType, validationStatus } = data;
    return validationStatus === 'approved' && (providerType === 'pet_sitter' || providerType === 'pet_walker') ? providerType : null;
  } catch (error) {
    if (isRequestError(error) && getErrorStatus(error) === 404) return null;
    throw error;
  }
}

export async function reservationsTabPath(): Promise<ReservationsTabPath> {
  try {
    return (await getReservationsProvider()) ? '/reservas' : '/minhas-contratacoes';
  } catch {
    return '/minhas-contratacoes';
  }
}
