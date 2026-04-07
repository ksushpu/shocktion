import React from 'react';
import { formatPrice } from '../../utils/helpers';

const NotificationsPanel = ({ notifications, onClose }) => {
  console.log('NotificationsPanel received:', notifications); // Для отладки

  const getNotificationContent = (notification) => {
    console.log('Processing notification:', notification); // Для отладки

    switch (notification.type) {
      case "pending_approval":
        return {
          title: "📝 На модерации",
          message: notification.data.message || `Лот "${notification.data.auctionTitle}" ожидает проверки`
        };
      case "approved":
        return {
          title: "✅ Одобрено",
          message: notification.data.message || `Лот "${notification.data.auctionTitle}" опубликован!`
        };
      case "rejected":
        return {
          title: "❌ Отклонено",
          message: notification.data.message || `Лот "${notification.data.auctionTitle}" отклонен`,
          reason: notification.data.reason
        };
      case "outbid":
        return {
          title: "⚠️ Ставку перебили",
          message: notification.data.message || `Вашу ставку на лот "${notification.data.auctionTitle}" перебили! Новая цена: ${formatPrice(notification.data.newPrice)}`
        };
      case "sold":
        return {
          title: "💰 Лот продан",
          message: notification.data.message || `Ваш лот "${notification.data.auctionTitle}" выиграл ${notification.data.winnerLogin} за ${formatPrice(notification.data.finalPrice)}`
        };
      case "won":
        return {
          title: "🏆 Вы выиграли!",
          message: notification.data.message || `Поздравляем! Вы выиграли аукцион "${notification.data.auctionTitle}"`
        };
      case "expired":
        return {
          title: "⏰ Время истекло",
          message: notification.data.message || `Время публикации лота "${notification.data.auctionTitle}" истекло. Лот не был выкуплен.`
        };
      default:
        console.log('Unknown notification type:', notification.type);
        return { title: "Неизвестный тип", message: "" };
    }
  };

  return (
    <div className="notifications-panel" id="notificationsPanel">
      <div className="panel__header">
        <h3>Уведомления</h3>
        <button
          className="panel__close"
          id="notificationsPanelClose"
          onClick={onClose}
        >
          &times;
        </button>
      </div>
      <div className="panel__content" id="notificationsList">
        {notifications.length === 0 ? (
          <div className="panel__empty">Нет уведомлений</div>
        ) : (
          notifications.map(notification => {
            const content = getNotificationContent(notification);
            return (
              <div
                key={notification.id}
                className={`notification-item ${notification.read ? '' : 'notification-item--unread'}`}
              >
                <div className="notification-item__title">{content.title}</div>
                <div className="notification-item__message">{content.message}</div>
                {content.reason && (
                  <div className="notification-item__reason">Причина: {content.reason}</div>
                )}
                <div className="notification-item__time">
                  {new Date(notification.createdAt).toLocaleString()}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default NotificationsPanel;