import { buildRoutinePayload, validateRoutine, RoutineValues } from '../src/utils/hostRoutine';

const FILLED: RoutineValues = {
  activities: ' Brincou no pátio ',
  feeding: 'Comeu a ração',
  behavior: 'Calmo',
  walk: '',
  bath: '',
  medicationDescription: 'Apoquel, 1 comprimido',
  medicationTime: '19:30',
};

describe('Validação da rotina', () => {
  test('exige atividades, alimentação e comportamento', () => {
    expect(validateRoutine({ ...FILLED, activities: ' ', feeding: '', behavior: '' }, false)).toEqual({
      activities: 'Preencha este campo.',
      feeding: 'Preencha este campo.',
      behavior: 'Preencha este campo.',
    });
  });

  test('não exige medicação sem medicamentos, mas exige quando há', () => {
    const empty = { ...FILLED, medicationDescription: '', medicationTime: '' };
    expect(validateRoutine(empty, false)).toEqual({});
    expect(validateRoutine(empty, true)).toEqual({
      medicationDescription: 'Preencha este campo.',
      medicationTime: 'Informe o horário no formato 00:00.',
    });
  });

  test('aceita só horário HH:MM válido', () => {
    expect(validateRoutine({ ...FILLED, medicationTime: '23:59' }, true)).toEqual({});
    expect(validateRoutine({ ...FILLED, medicationTime: '24:00' }, true)).toHaveProperty('medicationTime');
    expect(validateRoutine({ ...FILLED, medicationTime: '9:00' }, true)).toHaveProperty('medicationTime');
  });
});

describe('Corpo do registro da rotina', () => {
  test('omite passeio e banho vazios e tira os espaços', () => {
    expect(buildRoutinePayload(FILLED, false)).toEqual({
      activities: 'Brincou no pátio',
      feeding: 'Comeu a ração',
      behavior: 'Calmo',
    });
  });

  test('monta a medicação com data-hora de hoje no horário informado', () => {
    const today = new Date(2026, 10, 29, 8, 0);
    const payload = buildRoutinePayload(FILLED, true, today);
    expect(payload.medication).toEqual({
      description: 'Apoquel, 1 comprimido',
      administeredAt: new Date(2026, 10, 29, 19, 30).toISOString(),
    });
  });
});