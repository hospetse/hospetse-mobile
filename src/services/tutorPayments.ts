import axios from 'axios';

import type { TutorReservation } from './tutorReservations';
import { listMyReservations, updateMockReservationStatus } from './tutorReservations';

export type CardInput = {
  number: string;
  holderName: string;
  expiration: string;
  cvv: string;
};

export type PaymentField = 'number' | 'holderName' | 'expiration' | 'cvv';

export type PaymentValidationErrors = Partial<Record<PaymentField, string>>;

export type PaymentError =
  | { kind: 'declined' }
  | { kind: 'unavailable' }
  | { kind: 'already-paid' }
  | { kind: 'generic' };

export type PaymentReceipt = {
  id: string;
  reservationId: string;
  amount: number;
  lastFour: string;
  paidAt: string;
};

type TokenizedCard = {
  token: string;
  lastFour: string;
};

const paymentAttempts = new Map<string, PaymentReceipt>();

export function onlyCardDigits(value: string): string {
  return value.replace(/\D/g, '').slice(0, 16);
}

export function formatCardNumber(value: string): string {
  return onlyCardDigits(value).replace(/(.{4})/g, '$1 ').trim();
}

export function formatCardExpiration(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

function passesLuhn(number: string): boolean {
  let sum = 0;
  let doubleDigit = false;
  for (let index = number.length - 1; index >= 0; index -= 1) {
    let digit = Number(number[index]);
    if (doubleDigit) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    doubleDigit = !doubleDigit;
  }
  return sum % 10 === 0;
}

export function validateCard(input: CardInput, today = new Date()): PaymentValidationErrors {
  const errors: PaymentValidationErrors = {};
  const number = onlyCardDigits(input.number);
  const expiration = input.expiration.replace(/\D/g, '');

  if (number.length !== 16 || !passesLuhn(number)) {
    errors.number = 'Informe um número de cartão válido.';
  }
  if (input.holderName.trim().length < 3) {
    errors.holderName = 'Informe o nome impresso no cartão.';
  }
  if (!/^\d{4}$/.test(expiration)) {
    errors.expiration = 'Informe a validade no formato MM/AA.';
  } else {
    const month = Number(expiration.slice(0, 2));
    const year = 2000 + Number(expiration.slice(2));
    const expiresAt = new Date(year, month, 0);
    if (month < 1 || month > 12 || expiresAt < new Date(today.getFullYear(), today.getMonth(), 1)) {
      errors.expiration = 'O cartão está vencido ou a validade é inválida.';
    }
  }
  if (!/^\d{3,4}$/.test(input.cvv)) {
    errors.cvv = 'Informe o código de segurança.';
  }
  return errors;
}

export function newPaymentIdempotencyKey(): string {
  return `payment-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
// Simula o token devolvido pelo SDK de sandbox. O número nunca sai desta função.
export async function tokenizeSandboxCard(input: CardInput): Promise<TokenizedCard> {
  const number = onlyCardDigits(input.number);
  return { token: `sandbox-card-${number.slice(-4)}-${Date.now()}`, lastFour: number.slice(-4) };
}

// Simula o POST de pagamento até a TSK-01 publicar o contrato real.
// No mock, o cartão de teste `4000 0000 0000 0002` representa uma recusa do gateway.
export async function payMockReservation(
  reservation: TutorReservation,
  card: TokenizedCard,
  idempotencyKey: string,
): Promise<PaymentReceipt> {
  const previous = paymentAttempts.get(idempotencyKey);
  if (previous) return previous;

  if (reservation.status !== 'awaiting_payment') {
    throw { kind: 'already-paid' } satisfies PaymentError;
  }
  if (card.lastFour === '0002') {
    throw { kind: 'declined' } satisfies PaymentError;
  }

  const receipt: PaymentReceipt = {
    id: `payment-${Date.now()}`,
    reservationId: reservation.id,
    amount: reservation.totalValue,
    lastFour: card.lastFour,
    paidAt: new Date().toISOString(),
  };
  paymentAttempts.set(idempotencyKey, receipt);
  updateMockReservationStatus(reservation.id, 'confirmed');
  return receipt;
}

export async function getMockReservation(id: string): Promise<TutorReservation | null> {
  const page = await listMyReservations();
  return page.items.find((item) => item.id === id) ?? null;
}

export function paymentErrorMessage(error: unknown): { title: string; message: string } {
  if (axios.isAxiosError(error) && !error.response) {
    return { title: 'Sem conexão', message: 'Não foi possível conectar. Tente novamente.' };
  }
  const kind = (error as PaymentError | undefined)?.kind;
  if (kind === 'declined') {
    return { title: 'Pagamento recusado', message: 'O cartão não foi aprovado. Confira os dados ou tente outro cartão.' };
  }
  if (kind === 'already-paid') {
    return { title: 'Pagamento já realizado', message: 'Esta contratação não está mais aguardando pagamento.' };
  }
  return { title: 'Algo deu errado', message: 'Não foi possível processar o pagamento. Tente novamente.' };
}
