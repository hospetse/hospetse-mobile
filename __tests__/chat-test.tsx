import { countNights, formatTime } from '../src/utils/chat';

// A tela do chat é coberta em tutor-conversation-test.tsx (conversa da contratação, #629)
describe('utils/chat', () => {
  test('conta as noites e formata o horário', () => {
    expect(countNights(new Date(2026, 11, 18), new Date(2026, 11, 21))).toBe(3);
    expect(formatTime(new Date(2026, 11, 18, 9, 5))).toBe('09:05');
  });
});
