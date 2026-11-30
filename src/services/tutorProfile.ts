import { backendApi } from './api';

export type TutorProfileInput = {
  cpf: string;
  birthDate: string;
  phone: string;
  emergencyContact: {
    name: string;
    phone: string;
  };
  address: {
    zipCode: string;
    street: string;
    number: string;
    complement: string | null;
    neighborhood: string;
    city: string;
    state: string;
  };
};

// A rota exige o formulário completo, mesmo quando apenas um campo foi editado.
export async function updateTutorProfile(input: TutorProfileInput): Promise<void> {
  await backendApi.put('/api/v1/me/tutor-profile', input);
}
