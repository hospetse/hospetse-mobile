import { todayRecords } from '../src/utils/routineRecords';
import { EMPTY_ROUTINE, routineFieldErrors, toRoutineBody, validateRoutine } from '../src/utils/validateRoutine';

const NOW = new Date(2026, 10, 30, 15, 0);
const CHECKED_IN = new Date(2026, 10, 29, 12, 0).toISOString();
const FILLED = { ...EMPTY_ROUTINE, activities: 'Brincou', feeding: 'Comeu tudo', behavior: 'Calmo' };

describe('Validação da rotina diária', () => {
  test('aponta todos os obrigatórios de uma vez', () => {
    const errors = validateRoutine(EMPTY_ROUTINE, { medicationRequired: false, checkedInAt: CHECKED_IN }, NOW);
    expect(Object.keys(errors).sort()).toEqual(['activities', 'behavior', 'feeding']);
  });

  test('passeio e banho só são exigidos quando marcados', () => {
    expect(validateRoutine(FILLED, { medicationRequired: false, checkedInAt: CHECKED_IN }, NOW)).toEqual({});
    const errors = validateRoutine({ ...FILLED, hadWalk: true, hadBath: true }, { medicationRequired: false, checkedInAt: CHECKED_IN }, NOW);
    expect(Object.keys(errors).sort()).toEqual(['bath', 'walk']);
  });

  test('recusa texto acima de 1000 caracteres', () => {
    const errors = validateRoutine({ ...FILLED, activities: 'a'.repeat(1001) }, { medicationRequired: false, checkedInAt: CHECKED_IN }, NOW);
    expect(errors.activities).toBe('Use no máximo 1000 caracteres.');
  });

  test('medicação exigida pede descrição e hora válida', () => {
    const errors = validateRoutine({ ...FILLED, medicationTime: '25:00' }, { medicationRequired: true, checkedInAt: CHECKED_IN }, NOW);
    expect(Object.keys(errors).sort()).toEqual(['medicationDescription', 'medicationTime']);
  });

  test('hora da medicação depois de agora é recusada', () => {
    const values = { ...FILLED, medicationDescription: 'Vermífugo', medicationTime: '16:00' };
    const errors = validateRoutine(values, { medicationRequired: true, checkedInAt: CHECKED_IN }, NOW);
    expect(errors.medicationTime).toBe('A hora precisa ficar entre o check-in e agora.');
  });

  test('hora da medicação antes do check-in é recusada', () => {
    const values = { ...FILLED, medicationDescription: 'Vermífugo', medicationTime: '08:00' };
    const errors = validateRoutine(values, { medicationRequired: true, checkedInAt: new Date(2026, 10, 30, 9, 0).toISOString() }, NOW);
    expect(errors.medicationTime).toBe('A hora precisa ficar entre o check-in e agora.');
  });

  test('o body só leva passeio, banho e medicação quando aplicáveis', () => {
    expect(toRoutineBody({ ...FILLED, walk: 'ignorado' }, false, NOW)).toEqual({
      activities: 'Brincou',
      feeding: 'Comeu tudo',
      behavior: 'Calmo',
    });
    const body = toRoutineBody(
      { ...FILLED, hadWalk: true, walk: ' 30 min ', medicationDescription: 'Vermífugo', medicationTime: '08:30' },
      true,
      NOW,
    );
    expect(body.walk).toBe('30 min');
    expect(body.medication).toEqual({ description: 'Vermífugo', administeredAt: new Date(2026, 10, 30, 8, 30).toISOString() });
  });

  test('traduz os details do back-end para os campos da tela', () => {
    expect(
      routineFieldErrors([
        { field: 'feeding', message: 'obrigatório, até 1000 caracteres' },
        { field: 'medication', message: 'obrigatório: a solicitação informou medicamentos' },
        { field: 'medication.administeredAt', message: 'entre o check-in e agora' },
        { field: 'body', message: 'objeto JSON obrigatório' },
      ]),
    ).toEqual({
      feeding: 'Conte como foi a alimentação.',
      medicationDescription: 'Informe o medicamento e a dose.',
      medicationTime: 'A hora precisa ficar entre o check-in e agora.',
    });
  });
});

describe('Registros de hoje', () => {
  test('agrupa por registro, só do dia, do mais recente ao mais antigo', () => {
    const at = (h: number, d = 30) => new Date(2026, 10, d, h, 0).toISOString();
    const item = (id: string, registeredAt: string) => ({ id, type: 'activities' as const, description: id, administeredAt: null, photoUrl: null, registeredAt });
    const records = todayRecords([item('ontem', at(10, 29)), item('a', at(9)), item('b', at(9)), item('c', at(14))], NOW);
    expect(records.map((record) => record.items.map((entry) => entry.id))).toEqual([['c'], ['a', 'b']]);
  });
});
