import { clearMockMessaging, openMockMessaging } from '../src/services/tutorMessaging';

jest.mock('../src/services/tutorReservations', () => ({
  listMyReservations: jest.fn(async () => ({ items: [require('../test-utils/reservations').AWAITING_PAYMENT], total: 1 })),
}));

describe('Mensagens em tempo real da contratação', () => {
  beforeEach(() => {
    clearMockMessaging();
  });

  test('envio do Tutor chega ao Tutor e ao Host da mesma conversa', async () => {
    const tutorMessages: string[] = [];
    const hostMessages: string[] = [];
    const tutor = await openMockMessaging('reservation-awaiting-payment', 'host-demo-1', 'tutor', (message) => {
      tutorMessages.push(message.text);
    });
    const host = await openMockMessaging('reservation-awaiting-payment', 'host-demo-1', 'host', (message) => {
      hostMessages.push(message.text);
    });

    tutor.send('Tenho uma dúvida sobre o serviço.');

    expect(tutorMessages).toEqual(['Tenho uma dúvida sobre o serviço.']);
    expect(hostMessages).toEqual(['Tenho uma dúvida sobre o serviço.']);
    expect(tutor.conversation.status).toBe('awaiting_payment');

    tutor.close();
    host.close();
  });

  test('fechar uma conexão impede que ela receba novas mensagens', async () => {
    const received: string[] = [];
    const tutor = await openMockMessaging('reservation-awaiting-payment', 'host-demo-1', 'tutor', (message) => {
      received.push(message.text);
    });
    const host = await openMockMessaging('reservation-awaiting-payment', 'host-demo-1', 'host', () => {});

    tutor.close();
    host.send('Mensagem depois da saída do Tutor.');

    expect(received).toEqual([]);
    host.close();
  });
});
