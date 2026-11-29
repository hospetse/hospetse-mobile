import type { IconName } from '../components/Icon';
import type { NotificationType } from '../services/notifications';

export type NotificationPresentation = {
  icon: IconName;
  title: string;
  message: string;
};

const PRESENTATIONS: Record<NotificationType, NotificationPresentation> = {
  reservation_requested: {
    icon: 'inbox',
    title: 'Nova solicitação de reserva',
    message: 'Você recebeu uma nova solicitação para analisar.',
  },
  reservation_accepted: {
    icon: 'check_circle',
    title: 'Solicitação aceita',
    message: 'Sua contratação foi aceita pelo prestador.',
  },
  reservation_rejected: {
    icon: 'close',
    title: 'Solicitação recusada',
    message: 'Sua contratação não foi aceita pelo prestador.',
  },
  payment_approved: {
    icon: 'payments',
    title: 'Pagamento aprovado',
    message: 'O pagamento da sua contratação foi aprovado.',
  },
  reservation_checked_in: {
    icon: 'pets',
    title: 'Check-in confirmado',
    message: 'O check-in da sua contratação foi confirmado.',
  },
  reservation_checked_out: {
    icon: 'check_circle',
    title: 'Check-out confirmado',
    message: 'O check-out da sua contratação foi confirmado.',
  },
  service_started: {
    icon: 'directions_walk',
    title: 'Serviço iniciado',
    message: 'O serviço da sua contratação foi iniciado.',
  },
  service_finished: {
    icon: 'check_circle',
    title: 'Serviço finalizado',
    message: 'O serviço da sua contratação foi finalizado.',
  },
  provider_validation_approved: {
    icon: 'verified_user',
    title: 'Cadastro de prestador aprovado',
    message: 'Seu cadastro foi aprovado e já pode receber contratações.',
  },
  provider_validation_rejected: {
    icon: 'verified_user',
    title: 'Cadastro de prestador não aprovado',
    message: 'Seu cadastro não foi aprovado. Acesse o perfil para consultar o próximo passo.',
  },
  new_message: {
    icon: 'chat',
    title: 'Nova mensagem',
    message: 'Você recebeu uma nova mensagem sobre uma contratação.',
  },
};

export function getNotificationPresentation(type: NotificationType): NotificationPresentation {
  return PRESENTATIONS[type];
}

export function formatNotificationDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Data não informada';
  }
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${date.getFullYear()} às ${hour}:${minute}`;
}
