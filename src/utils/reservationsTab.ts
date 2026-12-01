import { getHostProfile } from '../services/host-registration';

export type ReservationsTabPath = '/reservas' | '/minhas-contratacoes';

// Aba Reservas: o Host aprovado vê as solicitações que recebeu; os demais, as próprias contratações de Tutor.
// Sem resposta do cadastro de Host, cai nas contratações, que é o que todo usuário tem.
export async function reservationsTabPath(): Promise<ReservationsTabPath> {
  try {
    const profile = await getHostProfile();
    return profile?.validationStatus === 'approved' ? '/reservas' : '/minhas-contratacoes';
  } catch {
    return '/minhas-contratacoes';
  }
}
