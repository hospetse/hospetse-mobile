import axios from 'axios';
import { formatDate } from './calendar';

export type AccountStateMessage = { title: string; message: string };

// [provisório] Códigos propostos para a #582 (estado da conta no login e nas rotas protegidas). Hoje o back-end só
// devolve ACCOUNT_RESTRICTED (profile-policy.js) e o Auth não bloqueia o login por tentativas. Textos aguardam o design.
type AccountErrorBody = { code?: string; endsAt?: string | null };

function endDate(value: string | null | undefined): string | null {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? formatDate(date) : null;
}

// Mensagem do login para conta suspensa, banida, inativa ou bloqueada por tentativas. Outro erro devolve null
export function accountStateMessage(error: unknown): AccountStateMessage | null {
  if (!axios.isAxiosError(error) || !error.response) return null;
  const { status } = error.response;
  const body = (error.response.data ?? {}) as AccountErrorBody;
  if (status === 429 || body.code === 'LOGIN_LOCKED') {
    return {
      title: 'Acesso bloqueado por tentativas',
      message: 'Houve muitas tentativas de login sem sucesso. Aguarde alguns minutos e tente de novo, ou recupere sua senha.',
    };
  }
  if (status !== 403) return null;
  switch (body.code) {
    case 'ACCOUNT_SUSPENDED': {
      const until = endDate(body.endsAt);
      return {
        title: 'Conta suspensa',
        message: until
          ? `Sua conta está suspensa até ${until}. Depois dessa data, o acesso volta sozinho.`
          : 'Sua conta está suspensa por tempo determinado. O acesso volta sozinho no fim da suspensão.',
      };
    }
    case 'ACCOUNT_BANNED':
      return {
        title: 'Conta banida',
        message: 'Sua conta foi banida por violar os Termos de Uso e não pode mais ser usada.',
      };
    case 'ACCOUNT_INACTIVE':
      return {
        title: 'Conta inativa',
        message: 'Sua conta está inativa. Fale com o suporte para pedir a reativação.',
      };
    case 'ACCOUNT_RESTRICTED':
      return {
        title: 'Conta com restrição',
        message: 'Sua conta está suspensa, banida ou inativa. Fale com o suporte para saber mais.',
      };
    default:
      return null;
  }
}
