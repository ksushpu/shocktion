import { generateId } from './helpers';

// Создание уведомления
export const createNotification = (userLogin, type, data) => {
  return {
    id: generateId(),
    userLogin,
    type,
    data,
    read: false,
    createdAt: Date.now()
  };
};

// Получение непрочитанных уведомлений
export const getUnreadCount = (notifications, userLogin) => {
  return notifications.filter(n => n.userLogin === userLogin && !n.read).length;
};

// Сортировка уведомлений по дате (новые сверху)
export const sortNotificationsByDate = (notifications) => {
  return [...notifications].sort((a, b) => b.createdAt - a.createdAt);
};