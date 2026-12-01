import axios from 'axios';

// O back-end responde 403 com o código PROFILE_INCOMPLETE quando o Tutor ainda não completou o perfil.
// Outros 403 (como ACCOUNT_RESTRICTED) não passam por aqui, porque completar o perfil não resolveria.
export function isProfileIncompleteError(error: unknown): boolean {
  if (!axios.isAxiosError(error) || error.response?.status !== 403) {
    return false;
  }
  const body = error.response.data as { code?: string } | undefined;
  return body?.code === 'PROFILE_INCOMPLETE';
}
