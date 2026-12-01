import axios from 'axios';
import { backendApi } from './api';

// [provisório] Contrato proposto para a #582 (HSP-PBI-023-TSK-05), que ainda não existe no back-end.
// A tabela penalties já tem type, reason, ends_at e acknowledged_at (#413). Revisar com o Raul antes de integrar.
// Dados de exemplo só com EXPO_PUBLIC_USE_SAMPLE_PENALTIES=true no .env.local (desenvolvimento).
export const USE_SAMPLE_PENALTIES = process.env.EXPO_PUBLIC_USE_SAMPLE_PENALTIES === 'true';

export type PenaltyNoticeType = 'warning' | 'suspension';

// Aviso após o login: advertência, ou suspensão já encerrada, ainda sem ciência do usuário
export type PenaltyNotice = {
  id: string;
  type: PenaltyNoticeType;
  reason: string;
  endsAt: string | null;
};

let sampleNotices: PenaltyNotice[] = [
  {
    id: 'sample-penalty-1',
    type: 'warning',
    reason: 'Mensagens ofensivas na conversa de uma contratação.',
    endsAt: null,
  },
  {
    id: 'sample-penalty-2',
    type: 'suspension',
    reason: 'Cancelamentos repetidos sem aviso ao Tutor.',
    endsAt: '2026-11-28T12:00:00.000Z',
  },
];

// GET /api/v1/me/penalties/notices (proposto): avisos sem ciência do usuário logado
export async function listPenaltyNotices(): Promise<PenaltyNotice[]> {
  if (USE_SAMPLE_PENALTIES) {
    return sampleNotices;
  }
  try {
    const { data } = await backendApi.get<{ items: PenaltyNotice[] }>('/api/v1/me/penalties/notices');
    return data.items;
  } catch (error) {
    // shortcut: 404 = rota ainda não publicada (#582), tratado como "sem aviso"; remover quando a rota existir
    if (axios.isAxiosError(error) && error.response?.status === 404) return [];
    throw error;
  }
}

// POST /api/v1/me/penalties/{id}/acknowledge (proposto): registra a ciência. Só depois disso o aviso some
export async function acknowledgePenalty(id: string): Promise<void> {
  if (USE_SAMPLE_PENALTIES) {
    sampleNotices = sampleNotices.filter((notice) => notice.id !== id);
    return;
  }
  await backendApi.post(`/api/v1/me/penalties/${encodeURIComponent(id)}/acknowledge`);
}
