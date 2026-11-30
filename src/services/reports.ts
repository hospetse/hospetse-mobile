import axios from 'axios';
import { backendApi } from './api';
import { USE_SAMPLE_PENALTIES } from './penalties';

// Valores do back-end (report-policy.js, #581). A lista de motivos ainda é [assunção] até a PO fechar
export type ReportTargetType = 'user' | 'message' | 'review';
export type ReportReason = 'inappropriate_behavior' | 'animal_abuse' | 'fraud' | 'inappropriate_content';

export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: 'inappropriate_behavior', label: 'Comportamento inadequado' },
  { value: 'animal_abuse', label: 'Maus-tratos ao pet' },
  { value: 'fraud', label: 'Fraude' },
  { value: 'inappropriate_content', label: 'Conteúdo impróprio' },
];

export const REPORT_DETAILS_MAX = 1000;

export type ReportTarget = { type: ReportTargetType; id: string };

// A resposta só diz que a denúncia está em análise: nada do denunciado nem do processo (RNF-PRI-05)
export type ReportResult = {
  id: string;
  status: string;
  analysisDueAt: string;
};

// POST /api/v1/reports (#581). O denunciante vem do token, nunca do corpo
export async function createReport(target: ReportTarget, reason: ReportReason, details: string): Promise<ReportResult> {
  if (USE_SAMPLE_PENALTIES) {
    const dueAt = new Date();
    dueAt.setDate(dueAt.getDate() + 7);
    return { id: `sample-report-${Date.now()}`, status: 'open', analysisDueAt: dueAt.toISOString() };
  }
  const text = details.trim();
  const { data } = await backendApi.post<ReportResult>('/api/v1/reports', {
    targetType: target.type,
    targetId: target.id,
    reason,
    ...(text ? { details: text } : {}),
  });
  return data;
}

// [provisório] Textos aguardam o design. Os códigos vêm do report.service.js do back-end (#581).
export function reportErrorMessage(error: unknown): string {
  if (!axios.isAxiosError(error) || !error.response) {
    return 'Não foi possível conectar. Verifique sua internet e tente de novo.';
  }
  const code = (error.response.data as { code?: string } | undefined)?.code;
  switch (code) {
    case 'DUPLICATE_REPORT':
      return 'Você já denunciou este item. A denúncia está em análise.';
    case 'SELF_REPORT':
      return 'Não é possível denunciar a própria conta ou o próprio conteúdo.';
    case 'NOT_FOUND':
      return 'Não encontramos o que você quer denunciar.';
    case 'VALIDATION_ERROR':
      return 'Escolha um motivo e use no máximo 1000 caracteres no detalhe.';
    default:
      return 'Não foi possível enviar a denúncia. Tente de novo.';
  }
}
