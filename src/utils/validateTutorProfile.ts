import { isValidCpf } from './cpfCnpj';
import { onlyDigits } from './formatZipCode';

export type TutorProfileFormValues = {
  cpf: string;
  birthDate: string;
  phone: string;
  emergencyName: string;
  emergencyPhone: string;
  zipCode: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
};

export type TutorProfileFormErrors = Partial<Record<keyof TutorProfileFormValues, string>>;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PHONE = /^\d{10,11}$/;
const STATE = /^[A-Za-z]{2}$/;

function isRealDate(value: string): boolean {
  if (!DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isAdult(value: string, today: Date): boolean {
  const birthDate = new Date(`${value}T00:00:00Z`);
  const current = new Date(today);
  let age = current.getUTCFullYear() - birthDate.getUTCFullYear();
  const beforeBirthday =
    current.getUTCMonth() < birthDate.getUTCMonth() ||
    (current.getUTCMonth() === birthDate.getUTCMonth() && current.getUTCDate() < birthDate.getUTCDate());
  if (beforeBirthday) age -= 1;
  return age >= 18;
}

export function validateTutorProfile(
  values: TutorProfileFormValues,
  today = new Date(),
): TutorProfileFormErrors {
  const errors: TutorProfileFormErrors = {};
  const cpf = onlyDigits(values.cpf);
  const phone = onlyDigits(values.phone);
  const emergencyPhone = onlyDigits(values.emergencyPhone);
  const zipCode = onlyDigits(values.zipCode);

  if (!isValidCpf(cpf)) errors.cpf = 'Informe um CPF válido.';
  if (!isRealDate(values.birthDate)) errors.birthDate = 'Use uma data válida no formato AAAA-MM-DD.';
  else if (!isAdult(values.birthDate, today)) errors.birthDate = 'A idade mínima é 18 anos.';
  if (!PHONE.test(phone)) errors.phone = 'Informe um telefone com DDD.';
  if (!values.emergencyName.trim()) errors.emergencyName = 'Informe o nome do contato.';
  else if (values.emergencyName.trim().length > 255) errors.emergencyName = 'Use no máximo 255 caracteres.';
  if (!PHONE.test(emergencyPhone)) errors.emergencyPhone = 'Informe um telefone com DDD.';
  if (!/^\d{8}$/.test(zipCode)) errors.zipCode = 'Informe um CEP válido.';
  if (!values.street.trim()) errors.street = 'Informe a rua.';
  else if (values.street.trim().length > 255) errors.street = 'Use no máximo 255 caracteres.';
  if (!values.number.trim()) errors.number = 'Informe o número.';
  else if (values.number.trim().length > 20) errors.number = 'Use no máximo 20 caracteres.';
  if (!values.neighborhood.trim()) errors.neighborhood = 'Informe o bairro.';
  else if (values.neighborhood.trim().length > 100) errors.neighborhood = 'Use no máximo 100 caracteres.';
  if (!values.city.trim()) errors.city = 'Informe a cidade.';
  else if (values.city.trim().length > 100) errors.city = 'Use no máximo 100 caracteres.';
  if (!STATE.test(values.state.trim())) errors.state = 'Informe a UF com duas letras.';

  return errors;
}

export function hasTutorProfileErrors(errors: TutorProfileFormErrors): boolean {
  return Object.keys(errors).length > 0;
}
