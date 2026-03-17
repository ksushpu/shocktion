import { useState, useEffect, useCallback } from 'react';
import { useLocalStorage } from './useLocalStorage';
import { STORAGE_KEYS } from '../utils/constants';
import { AUCTION_DURATION_MINUTES } from '../utils/constants';
import { createAuctionFromPending } from '../utils/helpers';
import { formatPrice } from '../utils/helpers';

export const useAuctions = () => {
  const [auctions, setAuctions] = useLocalStorage(STORAGE_KEYS.AUCTIONS, []);
  const [pendingAuctions, setPendingAuctions] = useLocalStorage(STORAGE_KEYS.PENDING_AUCTIONS, []);
  const [notifications, setNotifications] = useLocalStorage(STORAGE_KEYS.NOTIFICATIONS, []);

  // Добавление уведомления
  const addNotification = useCallback((userLogin, type, data) => {
    console.log('addNotification called with:', { userLogin, type, data });

    const notification = {
      id: String(Date.now()) + "-" + Math.random().toString(16).slice(2),
      userLogin,
      type,
      data,
      read: false,
      createdAt: Date.now()
    };

    console.log('Created notification:', notification);

    setNotifications(prev => {
      const updated = [...prev, notification];
      console.log('Updated notifications:', updated);
      return updated;
    });

    return notification;
  }, [setNotifications]);

  // Добавление ожидающего аукциона
  const addPendingAuction = useCallback((auctionData) => {
    const pendingAuction = {
      id: String(Date.now()) + "-" + Math.random().toString(16).slice(2),
      ...auctionData,
      createdAt: Date.now()
    };

    setPendingAuctions(prev => [...prev, pendingAuction]);

    // Уведомление для админа
    addNotification("admin", "pending_approval", {
      auctionId: pendingAuction.id,
      auctionTitle: auctionData.title,
      createdBy: auctionData.createdBy,
      price: auctionData.startPrice
    });

    return pendingAuction;
  }, [setPendingAuctions, addNotification]);

  // Одобрение аукциона
  // Одобрение аукциона - МАКСИМАЛЬНО ПРОСТАЯ ВЕРСИЯ
  const approveAuction = useCallback((updatedAuction, category) => {
    // 1. Создаем активный аукцион
    const endTime = Date.now() + AUCTION_DURATION_MINUTES * 60 * 1000;

    const auction = {
      id: updatedAuction.id,
      title: updatedAuction.title,
      description: updatedAuction.description,
      startPrice: updatedAuction.startPrice,
      imageUrl: updatedAuction.imageUrl,
      category: category,
      endTime,
      active: true,
      createdBy: updatedAuction.createdBy,
    };

    // 2. Добавляем в активные аукционы
    setAuctions(prev => [...prev, auction]);

    // 3. СОЗДАЕМ УВЕДОМЛЕНИЕ (самое простое)
    const newNotification = {
      id: Date.now() + '-' + Math.random(),
      userLogin: updatedAuction.createdBy,
      type: "approved",
      data: {
        auctionTitle: updatedAuction.title,
        message: `Ваш лот "${updatedAuction.title}" опубликован!`
      },
      read: false,
      createdAt: Date.now()
    };

    // 4. Добавляем уведомление
    setNotifications(prev => {
      const updated = [...prev, newNotification];
      return updated;
    });

    // 5. Удаляем из ожидающих
    setPendingAuctions(prev => prev.filter(a => a.id !== updatedAuction.id));

    return true;
  }, [setAuctions, setNotifications, setPendingAuctions]);


  // Отклонение аукциона
  const rejectAuction = useCallback((pendingAuctionId, reason) => {
    const pendingAuction = pendingAuctions.find(a => a.id === pendingAuctionId);
    if (!pendingAuction) return false;

    setPendingAuctions(prev => prev.filter(a => a.id !== pendingAuctionId));

    // Уведомление пользователю
    addNotification(pendingAuction.createdBy, "rejected", {
      auctionId: pendingAuctionId,
      auctionTitle: pendingAuction.title,
      reason: reason,
      message: `Ваш лот "${pendingAuction.title}" отклонен. Причина: ${reason}`
    });

    return true;
  }, [pendingAuctions, setPendingAuctions, addNotification]);

  // Удаление активного аукциона
  const deleteAuction = useCallback((auctionId, reason) => {
    const auction = auctions.find(a => a.id === auctionId);
    if (!auction) return false;

    setAuctions(prev => prev.filter(a => a.id !== auctionId));

    // Уведомление автору
    addNotification(auction.createdBy, "rejected", {
      auctionId: auctionId,
      auctionTitle: auction.title,
      reason: reason,
      message: `Ваш лот "${auction.title}" удален администратором. Причина: ${reason}`
    });

    return true;
  }, [auctions, setAuctions, addNotification]);

  // Обновление аукциона
  const updateAuction = useCallback((auctionId, updates) => {
    setAuctions(prev => prev.map(a =>
      a.id === auctionId ? { ...a, ...updates } : a
    ));
  }, [setAuctions]);

  // Отметка уведомления как прочитанного
  const markNotificationAsRead = useCallback((notificationId) => {
    setNotifications(prev => prev.map(n =>
      n.id === notificationId ? { ...n, read: true } : n
    ));
  }, [setNotifications]);

  // Отметка всех уведомлений как прочитанных
  const markAllNotificationsAsRead = useCallback((userLogin) => {
    setNotifications(prev => prev.map(n =>
      n.userLogin === userLogin ? { ...n, read: true } : n
    ));
  }, [setNotifications]);

  // Получение уведомлений для пользователя
  const getUserNotifications = useCallback((userLogin) => {
    if (!userLogin) return [];

    return notifications
      .filter(n => n.userLogin === userLogin) // Строгое сравнение
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [notifications]);

  // Получение непрочитанных уведомлений
  const getUnreadCount = useCallback((userLogin) => {
    if (!userLogin) return 0;
    return notifications.filter(n => n.userLogin === userLogin && !n.read).length;
  }, [notifications]);

  // Получение активных аукционов для пользователя
  const getActiveAuctions = useCallback((isAdmin) => {
    const now = Date.now();
    if (isAdmin) {
      return auctions.filter(a => a.active);
    }
    return auctions.filter(a => a.active && a.endTime > now);
  }, [auctions]);

  // Обновление таймеров
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      let changed = false;

      setAuctions(prev => {
        const updated = prev.map(auction => {
          if (!auction.active) return auction;

          if (auction.endTime <= now) {
            changed = true;

            // Проверяем, не отправляли ли уже уведомление
            const alreadyNotified = notifications.some(
              n => n.type === "expired" && n.data?.auctionId === auction.id
            );

            if (!alreadyNotified) {
              // Проверяем, были ли ставки на этот лот
              if (auction.highestBidder && auction.startPrice > auction.originalPrice) {
                // Есть победитель - отправляем уведомление автору
                addNotification(auction.createdBy, "sold", {
                  auctionId: auction.id,
                  auctionTitle: auction.title,
                  winnerLogin: auction.highestBidder,
                  finalPrice: auction.startPrice,
                  message: `Пользователь ${auction.highestBidder} выиграл аукцион "${auction.title}" со ставкой ${formatPrice(auction.startPrice)}`
                });

                // Отправляем уведомление победителю
                addNotification(auction.highestBidder, "won", {
                  auctionId: auction.id,
                  auctionTitle: auction.title,
                  finalPrice: auction.startPrice,
                  message: `Поздравляем! Вы выиграли аукцион "${auction.title}" со ставкой ${formatPrice(auction.startPrice)}`
                });
              } else {
                // Нет ставок - отправляем уведомление об истечении времени
                addNotification(auction.createdBy, "expired", {
                  auctionId: auction.id,
                  auctionTitle: auction.title,
                  message: `Время публикации лота "${auction.title}" истекло. Лот не был выкуплен.`
                });
              }
            }

            return { ...auction, active: false };
          }
          return auction;
        });

        return changed ? updated : prev;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [setAuctions, addNotification, notifications]);

  return {
    auctions,
    setAuctions,
    pendingAuctions,
    notifications,
    addPendingAuction,
    approveAuction,
    rejectAuction,
    deleteAuction,
    updateAuction,
    addNotification,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    getUserNotifications,
    getUnreadCount,
    getActiveAuctions
  };
};