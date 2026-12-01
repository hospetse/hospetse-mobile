import { backendApi } from './api';

export async function getAvailableHostBalance(): Promise<number> {
  const { data } = await backendApi.get<{ available: number }>('/api/v1/me/provider/balance');
  if (!Number.isFinite(data?.available)) throw new Error('Resposta de saldo inválida');
  return data.available;
}
