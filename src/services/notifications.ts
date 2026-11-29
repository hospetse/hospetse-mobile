import { backendApi } from './api';

export type NotificationType =
  | 'reservation_requested'
  | 'reservation_accepted'
  | 'reservation_rejected'
  | 'payment_approved'
  | 'reservation_checked_in'
  | 'reservation_checked_out'
  | 'service_started'
  | 'service_finished'
  | 'provider_validation_approved'
  | 'provider_validation_rejected'
  | 'new_message';

export type NotificationReference =
  | { type: 'contract' | 'conversation' | 'provider_validation'; id: string }
  | null;

export type UserNotification = {
  id: string;
  type: NotificationType;
  reference: NotificationReference;
  read: boolean;
  createdAt: string;
};

export type UserNotificationsPage = {
  items: UserNotification[];
  page: number;
  pageSize: number;
  total: number;
};

const PAGE_SIZE = 20;

function notificationTime(value: string): number {
  const time = Date.parse(value);
  return Number.isNaN(time) ? 0 : time;
}

function sortNotifications(items: UserNotification[]): UserNotification[] {
  return [...items].sort((first, second) => {
    const timeDifference = notificationTime(second.createdAt) - notificationTime(first.createdAt);
    return timeDifference || second.id.localeCompare(first.id);
  });
}

// Lista somente as notificações do usuário autenticado. A identidade vem do token no backend.
export async function listMyNotifications(
  page = 1,
  pageSize = PAGE_SIZE,
): Promise<UserNotificationsPage> {
  const { data } = await backendApi.get<UserNotificationsPage>('/api/v1/me/notifications', {
    params: { page, pageSize },
  });
  if (!Array.isArray(data.items) || typeof data.total !== 'number') {
    throw new Error('Resposta de notificações inválida');
  }
  return { ...data, items: sortNotifications(data.items) };
}
