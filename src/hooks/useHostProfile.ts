import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useSession } from '../context/SessionContext';
import { SessionExpiredError } from '../services/api';
import { getProviderProfile, HostProfile } from '../services/host-registration';

type HostProfileResult =
  | { status: 'ready'; profile: HostProfile | null }
  | { status: 'error' | 'signed-out' };

export function useHostProfile() {
  const { currentUser } = useSession();
  const userId = currentUser?.user.id;
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ userId: string; attempt: number; value: HostProfileResult } | null>(null);

  useFocusEffect(useCallback(() => {
    if (!userId) return;

    let active = true;
    setResult(null);
    // Host (/me/host) ou cuidador (/me/provider): a conta tem no máximo um cadastro de prestador
    getProviderProfile()
      .then((profile) => {
        if (active) setResult({ userId, attempt, value: { status: 'ready', profile } });
      })
      .catch((error: unknown) => {
        if (active) {
          const status = error instanceof SessionExpiredError ? 'signed-out' : 'error';
          setResult({ userId, attempt, value: { status } });
        }
      });

    return () => {
      active = false;
    };
  }, [userId, attempt]));

  const state = !userId
    ? { status: 'signed-out' as const }
    : result?.userId === userId && result.attempt === attempt
      ? result.value
      : { status: 'loading' as const };

  return { state, retry: () => setAttempt((current) => current + 1) };
}
