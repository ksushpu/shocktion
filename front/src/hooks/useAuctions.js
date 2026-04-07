import { useEffect, useCallback } from 'react';
import { useLocalStorage } from './useLocalStorage';
import { STORAGE_KEYS, AUCTION_DURATION_MINUTES } from '../utils/constants';
import { formatPrice } from '../utils/helpers';

export const useAuctions = () => {
  const [auctions, setAuctions] = useLocalStorage(STORAGE_KEYS.AUCTIONS, []);
  const [pendingAuctions, setPendingAuctions] = useLocalStorage(STORAGE_KEYS.PENDING_AUCTIONS, []);
  const [notifications, setNotifications] = useLocalStorage(STORAGE_KEYS.NOTIFICATIONS, []);

  // Добавление уведомления
  const addNotification = useCallback((userLogin, type, data) => {
    const notification = {
      id: String(Date.now()) + "-" + Math.random().toString(16).slice(2),
      userLogin,
      type,
      data,
      read: false,
      createdAt: Date.now()
    };
    setNotifications(prev => [...prev, notification]);
    return notification;
  }, [setNotifications]);

  // Добавление ожидающего аукциона
  const addPendingAuction = useCallback((auctionData) => {
    const pendingAuction = {
      id: String(Date.now()) + "-" + Math.random().toString(16).slice(2),
      ...auctionData,
      createdAt: Date.now(),
      moderationStatus: "pending",
      cancelledAt: null
    };
    setPendingAuctions(prev => [...prev, pendingAuction]);

    addNotification("admin", "pending_approval", {
      auctionId: pendingAuction.id,
      auctionTitle: auctionData.title,
      createdBy: auctionData.createdBy,
      price: auctionData.startPrice
    });

    return pendingAuction;
  }, [setPendingAuctions, addNotification]);

  // Одобрение аукциона
  const approveAuction = useCallback((updatedAuction, category, publishAt) => {
    const currentPendingAuction = pendingAuctions.find(a => a.id === updatedAuction.id);
    if (!currentPendingAuction || currentPendingAuction.moderationStatus === "cancelled_by_user") {
      return false;
    }

    const alreadyExists = auctions.some(a => a.id === updatedAuction.id);

    if (!alreadyExists) {
      const publishAtMs = Number(publishAt) || Date.now();
      const endTime = publishAtMs + AUCTION_DURATION_MINUTES * 60 * 1000;
      const isAlreadyPublished = publishAtMs <= Date.now();

      const auction = {
        id: updatedAuction.id,
        title: updatedAuction.title,
        description: updatedAuction.description,
        startPrice: updatedAuction.startPrice,
        originalPrice: updatedAuction.startPrice,
        imageUrl: updatedAuction.imageUrl,
        category: category,
        publishAt: publishAtMs,
        endTime,
        active: isAlreadyPublished,
        createdBy: updatedAuction.createdBy,
        approvedBy: "admin",
        approvedAt: Date.now(),
        highestBidder: null,
        lastBidTime: null,
        bidHistory: []
      };

      setAuctions(prev => [...prev, auction]);

      const notification = {
        id: String(Date.now()) + "-" + Math.random().toString(16).slice(2),
        userLogin: updatedAuction.createdBy,
        type: "approved",
        data: {
          auctionId: auction.id,
          auctionTitle: auction.title,
          message: `Ваш лот "${auction.title}" опубликован!`
        },
        read: false,
        createdAt: Date.now()
      };
      setNotifications(prev => [...prev, notification]);
    }

    setPendingAuctions(prev => prev.filter(a => a.id !== updatedAuction.id));
    setNotifications(prev => prev.map(n =>
      n.type === "pending_approval" && n.data?.auctionId === updatedAuction.id
        ? { ...n, read: true }
        : n
    ));

    return true;
  }, [auctions, pendingAuctions, setAuctions, setPendingAuctions, setNotifications]);

  // Отклонение аукциона
  const rejectAuction = useCallback((pendingAuctionId, reason) => {
    const pendingAuction = pendingAuctions.find(a => a.id === pendingAuctionId);
    if (!pendingAuction) return false;

    setPendingAuctions(prev => prev.filter(a => a.id !== pendingAuctionId));

    addNotification(pendingAuction.createdBy, "rejected", {
      auctionId: pendingAuctionId,
      auctionTitle: pendingAuction.title,
      reason: reason,
      message: `Ваш лот "${pendingAuction.title}" отклонен. Причина: ${reason}`
    });

    return true;
  }, [pendingAuctions, setPendingAuctions, addNotification]);

  // Отмена заявки пользователем во время модерации
  const cancelPendingAuctionByUser = useCallback((pendingAuctionId) => {
    const pendingAuction = pendingAuctions.find(a => a.id === pendingAuctionId);
    if (!pendingAuction || pendingAuction.moderationStatus === "cancelled_by_user") {
      return false;
    }

    setPendingAuctions(prev => prev.map(a =>
      a.id === pendingAuctionId
        ? { ...a, moderationStatus: "cancelled_by_user", cancelledAt: Date.now() }
        : a
    ));

    addNotification("admin", "pending_cancelled_by_user", {
      auctionId: pendingAuctionId,
      auctionTitle: pendingAuction.title,
      createdBy: pendingAuction.createdBy,
      message: `Пользователь ${pendingAuction.createdBy} отменил заявку на лот "${pendingAuction.title}".`
    });

    return true;
  }, [pendingAuctions, setPendingAuctions, addNotification]);

  // Отметка отмененной пользователем заявки как обработанной администратором
  const resolveCancelledPendingAuction = useCallback((pendingAuctionId) => {
    const pendingAuction = pendingAuctions.find(a => a.id === pendingAuctionId);
    if (!pendingAuction || pendingAuction.moderationStatus !== "cancelled_by_user") {
      return false;
    }

    setPendingAuctions(prev => prev.filter(a => a.id !== pendingAuctionId));
    return true;
  }, [pendingAuctions, setPendingAuctions]);

  // Удаление активного аукциона
  const deleteAuction = useCallback((auctionId, reason) => {
    const auction = auctions.find(a => a.id === auctionId);
    if (!auction) return false;

    setAuctions(prev => prev.filter(a => a.id !== auctionId));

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

  // Обновление цены аукциона (ставка)
  const updateAuctionPrice = useCallback((auctionId, newPrice, bidderLogin) => {
    setAuctions(prev =>
      prev.map(auction => {
        if (auction.id === auctionId) {
          const oldBidder = auction.highestBidder;

          // Уведомляем предыдущего лидера, что его перебили
          if (oldBidder && oldBidder !== bidderLogin) {
            addNotification(oldBidder, "outbid", {
              auctionId: auction.id,
              auctionTitle: auction.title,
              newPrice: newPrice,
              newBidder: bidderLogin,
              message: `Вашу ставку на лот "${auction.title}" перебили! Новая цена: ${formatPrice(newPrice)}`
            });
          }

          return {
            ...auction,
            startPrice: newPrice,
            highestBidder: bidderLogin,
            lastBidTime: Date.now(),
            bidHistory: [
              ...(auction.bidHistory || []),
              {
                id: String(Date.now()) + "-" + Math.random().toString(16).slice(2),
                bidderLogin,
                amount: newPrice,
                createdAt: Date.now()
              }
            ]
          };
        }
        return auction;
      })
    );
  }, [setAuctions, addNotification]);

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
      .filter(n => n.userLogin === userLogin)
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
      return auctions.filter(a => a.active && a.endTime > now);
    }
    return auctions.filter(a => a.active && a.endTime > now);
  }, [auctions]);

  // Получение будущих аукционов (одобрены, но еще не опубликованы)
  const getFutureAuctions = useCallback(() => {
    const now = Date.now();
    return auctions.filter(a => !a.active && a.publishAt && a.publishAt > now);
  }, [auctions]);

// Обновление таймеров
useEffect(() => {
  const timer = setInterval(() => {
    const now = Date.now();
    let changed = false;

    setAuctions(prev => {
      const updated = prev.map(auction => {
        if (!auction.active) {
          if (auction.publishAt && auction.publishAt <= now) {
            changed = true;
            return { ...auction, active: true };
          }
          return auction;
        }

        if (auction.endTime <= now) {
          changed = true;

          // Проверяем, не отправляли ли уже уведомление об окончании
          const alreadyNotified = notifications.some(
            n => (n.type === "sold" || n.type === "expired") && 
                 n.data?.auctionId === auction.id
          );

          if (!alreadyNotified) {
            // ПРОВЕРКА: ЕСЛИ ЕСТЬ highestBidder - ЗНАЧИТ БЫЛИ СТАВКИ
            if (auction.highestBidder) {
              // Уведомление автору о продаже
              addNotification(auction.createdBy, "sold", {
                auctionId: auction.id,
                auctionTitle: auction.title,
                winnerLogin: auction.highestBidder,
                finalPrice: auction.startPrice,
                message: `Пользователь ${auction.highestBidder} выкупил ваш лот "${auction.title}" за ${formatPrice(auction.startPrice)}`
              });

              // Уведомление победителю о победе
              addNotification(auction.highestBidder, "won", {
                auctionId: auction.id,
                auctionTitle: auction.title,
                finalPrice: auction.startPrice,
                message: `Поздравляем! Вы выиграли аукцион "${auction.title}" со ставкой ${formatPrice(auction.startPrice)}`
              });
            } else {
              // Нет ставок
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
    cancelPendingAuctionByUser,
    resolveCancelledPendingAuction,
    approveAuction,
    rejectAuction,
    deleteAuction,
    updateAuction,
    updateAuctionPrice,
    addNotification,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    getUserNotifications,
    getUnreadCount,
    getActiveAuctions,
    getFutureAuctions
  };
};