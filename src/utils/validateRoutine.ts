import type { RoutineRecordBody, ServerDetail } from '../services/hostRoutine';

export type RoutineFormValues = {
  activities: string;
  feeding: string;
  behavior: string;
  hadWalk: boolean;
  walk: string;
  hadBath: boolean;
  bath: string;
  medicationDescription: string;
  // Hora de hoje no formato HH:MM
  medicationTime: string;
};

export type RoutineField = 'activities' | 'feeding' | 'behavior' | 'walk' | 'bath' | 'medicationDescription' | 'medicationTime';

export type RoutineFormErrors = Partial<Record<RoutineField, string>>;

export const EMPTY_ROUTINE: RoutineFormValues = {
  activities: '',
  feeding: '',
  behavior: '',
  hadWalk: false,
  walk: '',
  hadBath: false,
  bath: '',
  medicationDescription: '',
  medicationTime: '',
};

// Mesmo limite do back-end (activity-policy.js, #539)
const TEXT_MAX = 1000;
const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

const MESSAGE: Record<RoutineField, string> = {
  activities: 'Conte o que o pet fez.',
  feeding: 'Conte como foi a alimentação.',
  behavior: 'Conte como foi o comportamento.',
  walk: 'Conte como foi o passeio.',
  bath: 'Conte como foi o banho.',
  medicationDescription: 'Informe o medicamento e a dose.',
  medicationTime: 'Informe a hora no formato HH:MM.',
};
const TOO_LONG = `Use no máximo ${TEXT_MAX} caracteres.`;
const TIME_OUT_OF_STAY = 'A hora precisa ficar entre o check-in e agora.';

function textError(value: string, field: RoutineField): string | undefined {
  const text = value.trim();
  if (!text) return MESSAGE[field];
  if (text.length > TEXT_MAX) return TOO_LONG;
  return undefined;
}

// HH:MM de hoje no fuso do aparelho
export function timeToday(value: string, now: Date): Date | null {
  const match = TIME.exec(value.trim());
  if (!match) return null;
  const date = new Date(now);
  date.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return date;
}

// Espelha o back-end: devolve todos os erros de uma vez. A medicação só é validada quando a solicitação informou medicamentos.
export function validateRoutine(
  values: RoutineFormValues,
  { medicationRequired, checkedInAt }: { medicationRequired: boolean; checkedInAt: string },
  now = new Date(),
): RoutineFormErrors {
  const errors: RoutineFormErrors = {};
  const required: RoutineField[] = ['activities', 'feeding', 'behavior'];
  if (values.hadWalk) required.push('walk');
  if (values.hadBath) required.push('bath');
  for (const field of required) {
    const error = textError(values[field as keyof RoutineFormValues] as string, field);
    if (error) errors[field] = error;
  }
  if (medicationRequired) {
    const error = textError(values.medicationDescription, 'medicationDescription');
    if (error) errors.medicationDescription = error;
    const at = timeToday(values.medicationTime, now);
    if (!at) errors.medicationTime = MESSAGE.medicationTime;
    else if (at < new Date(checkedInAt) || at > now) errors.medicationTime = TIME_OUT_OF_STAY;
  }
  return errors;
}

// Monta o body do POST. Passeio e banho só vão quando o Host marcou que aconteceram.
export function toRoutineBody(values: RoutineFormValues, medicationRequired: boolean, now = new Date()): RoutineRecordBody {
  const body: RoutineRecordBody = {
    activities: values.activities.trim(),
    feeding: values.feeding.trim(),
    behavior: values.behavior.trim(),
  };
  if (values.hadWalk) body.walk = values.walk.trim();
  if (values.hadBath) body.bath = values.bath.trim();
  const at = timeToday(values.medicationTime, now);
  if (medicationRequired && at) {
    body.medication = { description: values.medicationDescription.trim(), administeredAt: at.toISOString() };
  }
  return body;
}

// Campo do back-end -> campo da tela
const UI_FIELD: Record<string, RoutineField> = {
  activities: 'activities',
  feeding: 'feeding',
  behavior: 'behavior',
  walk: 'walk',
  bath: 'bath',
  medication: 'medicationDescription',
  'medication.description': 'medicationDescription',
  'medication.administeredAt': 'medicationTime',
};

// Um erro por campo da tela, a partir dos details do VALIDATION_ERROR
export function routineFieldErrors(details: ServerDetail[]): RoutineFormErrors {
  const errors: RoutineFormErrors = {};
  for (const detail of details) {
    const field = UI_FIELD[detail.field];
    if (!field || errors[field]) continue;
    errors[field] = detail.message === 'entre o check-in e agora' ? TIME_OUT_OF_STAY : MESSAGE[field];
  }
  return errors;
}
