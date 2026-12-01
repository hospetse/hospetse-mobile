import {
  hasTutorProfileErrors,
  TutorProfileFormValues,
  validateTutorProfile,
} from '../src/utils/validateTutorProfile';

const VALID_VALUES: TutorProfileFormValues = {
  cpf: '529.982.247-25',
  birthDate: '10/05/1990',
  phone: '(44) 99999-9999',
  emergencyName: 'Maria Souza',
  emergencyPhone: '(44) 98888-8888',
  zipCode: '87000-000',
  street: 'Rua das Flores',
  number: '100',
  complement: '',
  neighborhood: 'Centro',
  city: 'Maringá',
  state: 'PR',
};

describe('validação do perfil do Tutor', () => {
  test('aceita os dados completos com data no formato brasileiro', () => {
    const errors = validateTutorProfile(VALID_VALUES, new Date('2026-11-30T12:00:00Z'));

    expect(errors).toEqual({});
    expect(hasTutorProfileErrors(errors)).toBe(false);
  });

  test('devolve erros por campo para dados inválidos', () => {
    const errors = validateTutorProfile({
      ...VALID_VALUES,
      cpf: '111.111.111-11',
      birthDate: '30/02/2015',
      phone: '123',
      emergencyName: '',
      emergencyPhone: '999',
      zipCode: '123',
      street: '',
      number: '',
      neighborhood: '',
      city: '',
      state: 'Maringá',
    });

    expect(Object.keys(errors)).toEqual(expect.arrayContaining([
      'cpf', 'birthDate', 'phone', 'emergencyName', 'emergencyPhone', 'zipCode',
      'street', 'number', 'neighborhood', 'city', 'state',
    ]));
    expect(hasTutorProfileErrors(errors)).toBe(true);
  });

  test('exige idade mínima de 18 anos', () => {
    const errors = validateTutorProfile(
      { ...VALID_VALUES, birthDate: '10/05/2010' },
      new Date('2026-11-30T12:00:00Z'),
    );

    expect(errors.birthDate).toBe('A idade mínima é 18 anos.');
  });
});
