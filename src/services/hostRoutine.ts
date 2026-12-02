import axios from 'axios';
import { Platform } from 'react-native';
import { backendApi } from './api';
import { USE_SAMPLE_STAYS } from './hostReservations';
import type { TakenPhoto } from './photo-picker';

// Partes de um registro da rotina, na ordem do back-end (activity-policy.js, #539)
export type RoutineItemType = 'activities' | 'feeding' | 'behavior' | 'walk' | 'bath' | 'medication';

export type RoutineItem = {
  id: string;
  type: RoutineItemType;
  description: string;
  administeredAt: string | null;
  // URL temporária da foto do item (#539): não guardar para usar depois. Nulo quando o item não tem foto
  photoUrl: string | null;
  registeredAt: string;
};

// Foto anexada ao registro: vai para o item indicado em activityType, que precisa estar no registro
export type RoutinePhoto = {
  activityType: RoutineItemType;
  file: TakenPhoto;
};

export type RoutineRecordBody = {
  activities: string;
  feeding: string;
  behavior: string;
  walk?: string;
  bath?: string;
  medication?: { description: string; administeredAt: string };
};

export type RoutineRecordResult = {
  reservationId: string;
  registeredAt: string;
  items: RoutineItem[];
};

export type ServerDetail = { field: string; message: string };

// Simulação com EXPO_PUBLIC_USE_SAMPLE_STAYS=true, junto com as hospedagens de exemplo
const sampleRoutine: Record<string, RoutineItem[]> = {};

function sampleRecord(id: string, body: RoutineRecordBody, photo?: RoutinePhoto): RoutineRecordResult {
  const registeredAt = new Date().toISOString();
  const parts: [RoutineItemType, string | undefined, string | null][] = [
    ['activities', body.activities, null],
    ['feeding', body.feeding, null],
    ['behavior', body.behavior, null],
    ['walk', body.walk, null],
    ['bath', body.bath, null],
    ['medication', body.medication?.description, body.medication?.administeredAt ?? null],
  ];
  const items = parts
    .filter(([, description]) => description)
    .map(([type, description, administeredAt], index) => ({
      id: `sample-${registeredAt}-${index}`,
      type,
      description: description as string,
      administeredAt,
      photoUrl: type === photo?.activityType ? photo.file.uri : null,
      registeredAt,
    }));
  sampleRoutine[id] = [...(sampleRoutine[id] ?? []), ...items];
  return { reservationId: id, registeredAt, items };
}

// Registros da rotina da hospedagem (GET /api/v1/reservations/:id/activities, #539), em ordem cronológica
export async function listRoutineItems(id: string): Promise<RoutineItem[]> {
  if (USE_SAMPLE_STAYS) {
    return sampleRoutine[id] ?? [];
  }
  const { data } = await backendApi.get<{ items: RoutineItem[] }>(
    `/api/v1/reservations/${encodeURIComponent(id)}/activities`,
  );
  return data.items;
}

// Registra a rotina pelo Host (POST /api/v1/reservations/:id/activities, #539). Só com a hospedagem em andamento
// Com foto, o mesmo POST vai em multipart: routine (o JSON em texto), activityType e file
export async function createRoutineRecord(
  id: string,
  body: RoutineRecordBody,
  photo?: RoutinePhoto,
): Promise<RoutineRecordResult> {
  if (USE_SAMPLE_STAYS) {
    return sampleRecord(id, body, photo);
  }
  const path = `/api/v1/reservations/${encodeURIComponent(id)}/activities`;
  if (!photo) {
    const { data } = await backendApi.post<RoutineRecordResult>(path, body);
    return data;
  }
  const { data } = await backendApi.post<RoutineRecordResult>(path, await buildPhotoForm(body, photo), {
    // Sem Content-Type manual: o axios/FormData geram o boundary do multipart, que o multer precisa
    timeout: UPLOAD_TIMEOUT_MS,
  });
  return data;
}

const UPLOAD_TIMEOUT_MS = 60000;

async function buildPhotoForm(body: RoutineRecordBody, photo: RoutinePhoto): Promise<FormData> {
  const form = new FormData();
  form.append('routine', JSON.stringify(body));
  form.append('activityType', photo.activityType);
  if (Platform.OS === 'web') {
    const blob = await (await fetch(photo.file.uri)).blob();
    form.append('file', blob, photo.file.name);
  } else {
    form.append('file', { uri: photo.file.uri, name: photo.file.name, type: photo.file.type } as unknown as Blob);
  }
  return form;
}

// details do VALIDATION_ERROR, para a tela destacar todos os campos de uma vez
export function routineServerDetails(error: unknown): ServerDetail[] {
  if (!axios.isAxiosError(error)) return [];
  const data = error.response?.data as { code?: string; details?: ServerDetail[] } | undefined;
  return data?.code === 'VALIDATION_ERROR' && Array.isArray(data.details) ? data.details : [];
}

// O back-end recusou a foto (tipo, tamanho ou falta do arquivo): campo file nos details
export function routinePhotoRejected(details: ServerDetail[]): boolean {
  return details.some((detail) => detail.field === 'file');
}

// [provisório] Textos aguardam o design. Os códigos vêm do controller da rotina no back-end (#539).
export function routineErrorMessage(error: unknown): string {
  if (!axios.isAxiosError(error) || !error.response) {
    return 'Não foi possível conectar. Verifique sua internet e tente de novo.';
  }
  const code = (error.response.data as { code?: string } | undefined)?.code;
  switch (code) {
    case 'RESERVATION_NOT_IN_PROGRESS':
      return 'A rotina só pode ser registrada com a hospedagem em andamento.';
    case 'HOST_REQUIRED':
      return 'Só o Host da hospedagem registra a rotina.';
    case 'NOT_FOUND':
      return 'Hospedagem não encontrada.';
    case 'VALIDATION_ERROR':
      return 'Confira os campos destacados.';
    case 'STORAGE_UNAVAILABLE':
      return 'Não foi possível guardar a foto agora. Tente de novo.';
    default:
      return 'Não foi possível salvar a rotina. Tente de novo.';
  }
}
