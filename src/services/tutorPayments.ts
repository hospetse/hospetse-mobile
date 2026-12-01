import axios from 'axios';

import { backendApi } from './api';
import type { TutorReservation } from './tutorReservations';
import { listMyReservations } from './tutorReservations';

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
  | { kind: 'processing' }
  | { kind: 'test-card-only' }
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
// Cartões de teste do Stripe → token de teste do Stripe (o back-end só aceita pm_...). O número nunca sai desta função.
// shortcut: só os cartões de teste funcionam; trocar pelo SDK @stripe/stripe-react-native antes de cobrar cartão real
const TEST_CARD_TOKENS: Record<string, string> = {
  '4242424242424242': 'pm_card_visa',
  '4000000000000002': 'pm_card_chargeDeclined',
};

export async function tokenizeTestCard(input: CardInput): Promise<TokenizedCard> {
  const number = onlyCardDigits(input.number);
  const token = TEST_CARD_TOKENS[number];
  if (!token) {
    throw { kind: 'test-card-only' } satisfies PaymentError;
  }
  return { token, lastFour: number.slice(-4) };
}

type PaymentResponse = {
  transactionId: string;
  status: 'approved' | 'rejected' | 'pending';
  amount: number;
  createdAt: string;
};

// POST /api/v1/contracts/:id/payment (#530). A mesma chave em todo reenvio: o back-end não cobra duas vezes
export async function payReservation(
  reservation: TutorReservation,
  card: TokenizedCard,
  idempotencyKey: string,
): Promise<PaymentReceipt> {
  let data: PaymentResponse;
  try {
    ({ data } = await backendApi.post<PaymentResponse>(
      `/api/v1/contracts/${reservation.id}/payment`,
      { paymentMethodToken: card.token },
      { headers: { 'Idempotency-Key': idempotencyKey } },
    ));
  } catch (error) {
    throw toPaymentError(error);
  }

  if (data.status === 'rejected') {
    throw { kind: 'declined' } satisfies PaymentError;
  }
  if (data.status === 'pending') {
    throw { kind: 'processing' } satisfies PaymentError;
  }
  return {
    id: data.transactionId,
    reservationId: reservation.id,
    amount: data.amount,
    lastFour: card.lastFour,
    paidAt: data.createdAt,
  };
}

// Sem resposta (rede) segue como erro do axios: paymentErrorMessage mostra "Sem conexão"
function toPaymentError(error: unknown): unknown {
  if (!axios.isAxiosError(error) || !error.response) {
    return error;
  }
  const code = (error.response.data as { code?: string } | undefined)?.code;
  if (code === 'RESERVATION_NOT_PAYABLE') return { kind: 'already-paid' } satisfies PaymentError;
  if (code === 'PAYMENT_IN_PROGRESS') return { kind: 'processing' } satisfies PaymentError;
  if (error.response.status === 503) return { kind: 'unavailable' } satisfies PaymentError;
  return { kind: 'generic' } satisfies PaymentError;
}

export async function getReservation(id: string): Promise<TutorReservation | null> {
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
  if (kind === 'processing') {
    return { title: 'Pagamento em processamento', message: 'Aguarde a confirmação em Minhas contratações antes de tentar de novo.' };
  }
  if (kind === 'unavailable') {
    return { title: 'Pagamento indisponível', message: 'O pagamento está fora do ar no momento. Tente novamente em instantes.' };
  }
  if (kind === 'test-card-only') {
    return { title: 'Use um cartão de teste', message: 'Ambiente de teste: use 4242 4242 4242 4242 (aprova) ou 4000 0000 0000 0002 (recusa).' };
  }
  return { title: 'Algo deu errado', message: 'Não foi possível processar o pagamento. Tente novamente.' };
}
