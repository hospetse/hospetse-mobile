import type { HostRoutineInput } from '../services/hostReservations';

export type RoutineValues = {
  activities: string;
  feeding: string;
  behavior: string;
  walk: string;
  bath: string;
  medicationDescription: string;
  // Horário da medicação no formato HH:MM, do dia de hoje
  medicationTime: string;
};

export type RoutineErrors = Partial<Record<keyof RoutineValues, string>>;

const REQUIRED_MESSAGE = 'Preencha este campo.';
const TIME_MESSAGE = 'Informe o horário no formato 00:00.';
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

// Campos obrigatórios da rotina. Passeio e banho são opcionais. A medicação só é obrigatória
// quando a solicitação informou medicamentos (contrato de POST /api/v1/reservations/{id}/activities, #539).
export function validateRoutine(values: RoutineValues, hasMedication: boolean): RoutineErrors {
  const errors: RoutineErrors = {};
  if (!values.activities.trim()) errors.activities = REQUIRED_MESSAGE;
  if (!values.feeding.trim()) errors.feeding = REQUIRED_MESSAGE;
  if (!values.behavior.trim()) errors.behavior = REQUIRED_MESSAGE;
  if (hasMedication) {
    if (!values.medicationDescription.trim()) errors.medicationDescription = REQUIRED_MESSAGE;
    if (!TIME_PATTERN.test(values.medicationTime.trim())) errors.medicationTime = TIME_MESSAGE;
  }
  return errors;
}

// Monta o corpo do POST. Campos opcionais vazios não são enviados.
// O horário da medicação vira data-hora de hoje, no fuso do aparelho.
export function buildRoutinePayload(values: RoutineValues, hasMedication: boolean, today: Date = new Date()): HostRoutineInput {
  const payload: HostRoutineInput = {
    activities: values.activities.trim(),
    feeding: values.feeding.trim(),
    behavior: values.behavior.trim(),
  };
  if (values.walk.trim()) payload.walk = values.walk.trim();
  if (values.bath.trim()) payload.bath = values.bath.trim();
  if (hasMedication) {
    const [hours, minutes] = values.medicationTime.trim().split(':').map(Number);
    const administeredAt = new Date(today.getFullYear(), today.getMonth(), today.getDate(), hours, minutes);
    payload.medication = { description: values.medicationDescription.trim(), administeredAt: administeredAt.toISOString() };
  }
  return payload;
}
