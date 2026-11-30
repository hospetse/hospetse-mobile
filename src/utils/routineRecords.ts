import type { RoutineItem, RoutineItemType } from '../services/hostRoutine';

export type RoutineRecord = {
  registeredAt: string;
  items: RoutineItem[];
};

export const ROUTINE_LABEL: Record<RoutineItemType, string> = {
  activities: 'Atividades',
  feeding: 'Alimentação',
  behavior: 'Comportamento',
  walk: 'Passeio',
  bath: 'Banho',
  medication: 'Medicação',
};

function sameLocalDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

// Registros de hoje, do mais recente para o mais antigo. As partes salvas juntas têm o mesmo registeredAt.
// O GET devolve a hospedagem inteira; o filtro do dia usa o fuso do aparelho.
export function todayRecords(items: RoutineItem[], now = new Date()): RoutineRecord[] {
  const records = new Map<string, RoutineItem[]>();
  for (const item of items) {
    if (!sameLocalDay(new Date(item.registeredAt), now)) continue;
    records.set(item.registeredAt, [...(records.get(item.registeredAt) ?? []), item]);
  }
  return [...records.entries()]
    .map(([registeredAt, recordItems]) => ({ registeredAt, items: recordItems }))
    .sort((a, b) => b.registeredAt.localeCompare(a.registeredAt));
}

// HH:MM no fuso do aparelho
export function formatTime(value: string): string {
  const date = new Date(value);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}
