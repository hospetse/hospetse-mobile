import type { ServiceRequestAddress, ServiceRequestMedication } from '../services/serviceRequests';
import { onlyDigits } from './formatZipCode';

// Regras do formulário de visita e passeio, iguais às do back-end (lib/address.js e
// service-request.policy.js). Conferir aqui evita uma ida ao servidor só para ouvir o erro

export type AddressField = 'zipCode' | 'street' | 'number' | 'complement' | 'neighborhood' | 'city' | 'state';

export const EMPTY_ADDRESS: ServiceRequestAddress = {
  zipCode: '',
  street: '',
  number: '',
  complement: null,
  neighborhood: '',
  city: '',
  state: '',
};

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export function validateServiceAddress(address: ServiceRequestAddress): Partial<Record<AddressField, string>> {
  const errors: Partial<Record<AddressField, string>> = {};
  if (onlyDigits(address.zipCode).length !== 8) {
    errors.zipCode = 'Informe o CEP com 8 dígitos.';
  }
  if (!address.street.trim()) {
    errors.street = 'Informe a rua.';
  }
  if (!address.number.trim()) {
    errors.number = 'Informe o número.';
  }
  if (!address.neighborhood.trim()) {
    errors.neighborhood = 'Informe o bairro.';
  }
  if (!address.city.trim()) {
    errors.city = 'Informe a cidade.';
  }
  if (!/^[A-Za-z]{2}$/.test(address.state.trim())) {
    errors.state = 'Informe a sigla do estado, ex.: SP.';
  }
  return errors;
}

// "08:00, 20:00" vira ["08:00", "20:00"]. null quando algum horário não está no formato HH:mm
export function parseMedicationTimes(text: string): string[] | null {
  const times = text
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  if (times.length === 0 || times.length > 24 || !times.every((item) => TIME.test(item))) {
    return null;
  }
  return times;
}

export type MedicationValues = {
  type: string;
  times: string;
  duration: string;
  method: string;
};

export const EMPTY_MEDICATION: MedicationValues = { type: '', times: '', duration: '', method: '' };

// Devolve o medicamento no formato do back-end, ou a primeira mensagem de erro
export function toMedication(values: MedicationValues): { medication: ServiceRequestMedication } | { error: string } {
  if (!values.type.trim()) {
    return { error: 'Informe o nome do medicamento.' };
  }
  const times = parseMedicationTimes(values.times);
  if (!times) {
    return { error: 'Informe os horários no formato 08:00, separados por vírgula.' };
  }
  if (!values.duration.trim()) {
    return { error: 'Informe por quanto tempo, ex.: 7 dias.' };
  }
  if (!values.method.trim()) {
    return { error: 'Informe como dar o medicamento, ex.: oral, com ração.' };
  }
  return {
    medication: {
      type: values.type.trim(),
      times,
      duration: values.duration.trim(),
      method: values.method.trim(),
    },
  };
}

// Fim da visita: início + horas. null quando passaria da meia-noite
export function addHours(time: string, hours: number): string | null {
  const [h, m] = time.split(':').map(Number);
  const end = h + hours;
  if (end > 23) {
    return null;
  }
  return `${String(end).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
