import { canCheckInOn, formatStayAddress } from '../src/utils/hostStays';

describe('Data de início para o check-in', () => {
  test('libera no próprio dia de início', () => {
    expect(canCheckInOn('2026-12-10', new Date(2026, 11, 10, 8, 0))).toBe(true);
  });

  test('libera depois da data de início', () => {
    expect(canCheckInOn('2026-12-10', new Date(2026, 11, 11, 8, 0))).toBe(true);
  });

  test('não libera antes da data de início', () => {
    expect(canCheckInOn('2026-12-10', new Date(2026, 11, 9, 23, 59))).toBe(false);
  });

  test('data inválida não libera', () => {
    expect(canCheckInOn('', new Date(2026, 11, 10))).toBe(false);
  });
});

describe('Endereço do Tutor', () => {
  test('junta rua, número, complemento, bairro e cidade', () => {
    expect(
      formatStayAddress({
        street: 'Rua das Flores',
        number: '120',
        complement: 'Apto 4',
        neighborhood: 'Centro',
        city: 'Londrina',
        state: 'PR',
      }),
    ).toBe('Rua das Flores, 120 (Apto 4) · Centro - Londrina/PR');
  });

  test('sem endereço devolve null', () => {
    expect(formatStayAddress(null)).toBeNull();
    expect(formatStayAddress(undefined)).toBeNull();
  });
});