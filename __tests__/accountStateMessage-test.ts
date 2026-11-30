import { AxiosError, AxiosResponse } from 'axios';
import { accountStateMessage } from '../src/utils/accountStateMessage';
import { apiError, httpError, networkError } from '../test-utils/http';

function suspended(endsAt: string | null) {
  return new AxiosError('Erro HTTP', 'ERR_BAD_RESPONSE', undefined, undefined, {
    status: 403,
    data: { code: 'ACCOUNT_SUSPENDED', message: 'Conta suspensa', endsAt },
  } as AxiosResponse);
}

describe('Mensagem do login por estado da conta', () => {
  test('suspensa mostra a data de fim', () => {
    expect(accountStateMessage(suspended('2026-12-20T12:00:00.000Z'))).toEqual({
      title: 'Conta suspensa',
      message: 'Sua conta está suspensa até 20/12/2026. Depois dessa data, o acesso volta sozinho.',
    });
  });

  test('suspensa sem data usa o texto geral', () => {
    expect(accountStateMessage(suspended(null))?.message).toMatch(/tempo determinado/);
  });

  test('banida, inativa e restrição genérica têm mensagens próprias', () => {
    expect(accountStateMessage(apiError(403, 'ACCOUNT_BANNED'))?.title).toBe('Conta banida');
    expect(accountStateMessage(apiError(403, 'ACCOUNT_INACTIVE'))?.title).toBe('Conta inativa');
    expect(accountStateMessage(apiError(403, 'ACCOUNT_RESTRICTED'))?.title).toBe('Conta com restrição');
  });

  test('bloqueio por tentativas vem do 429 do Auth', () => {
    expect(accountStateMessage(httpError(429))?.title).toBe('Acesso bloqueado por tentativas');
  });

  test('outros erros ficam com o tratamento atual do login', () => {
    expect(accountStateMessage(httpError(403))).toBeNull();
    expect(accountStateMessage(httpError(401))).toBeNull();
    expect(accountStateMessage(networkError())).toBeNull();
    expect(accountStateMessage(new Error('qualquer'))).toBeNull();
  });
});
