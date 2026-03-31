import { useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import api from '../api';

const socketUrl = (() => {
  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
  try {
    const u = new URL(apiUrl);
    return `${u.protocol}//${u.host}`;
  } catch {
    return 'http://localhost:5000';
  }
})();

const socket = io(socketUrl);

export const useAuctions = (currentUser) => {
  const [auctions, setAuctions] = useState([]);
  const [pendingAuctions, setPendingAuctions] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const addNotificationLocal = useCallback((userLogin, type, data) => {
    const notification = {
      id: String(Date.now()) + "-" + Math.random().toString(16).slice(2),
      userLogin, type, data, read: false, createdAt: Date.now()
    };
    setNotifications(prev => [...prev, notification]);
  }, []);

  const normalizeImages = (imagesValue) => {
    if (!imagesValue) return [];
    if (Array.isArray(imagesValue)) return imagesValue;
    if (typeof imagesValue === 'string') {
      try {
        const parsed = JSON.parse(imagesValue);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  };

  // 1. Загрузка данных (Синхронизировано с БД)
  const fetchAll = useCallback(async () => {
    try {
      const res = await api.get('/lots');
      const mapped = res.data.map(lot => ({
        ...lot,
        startPrice: Number(lot.current_price ?? lot.starting_price ?? 0), // Чтобы UI видел цену
        endTime: new Date(lot.end_time || lot.endTime).getTime(),
        images: normalizeImages(lot.images),
        imageUrl: (normalizeImages(lot.images)[0]?.url || normalizeImages(lot.images)[0] || ''),
        active: true 
      }));
      setAuctions(mapped);
    } catch (err) {
      console.error("Ошибка загрузки:", err);
    }
  }, []);

  const fetchPending = useCallback(async () => {
    try {
      const res = await api.get('/admin/lots/pending');
      const mapped = res.data.map(lot => ({
        ...lot,
        startPrice: Number(lot.current_price ?? lot.starting_price ?? 0),
        images: normalizeImages(lot.images),
        imageUrl: (normalizeImages(lot.images)[0]?.url || normalizeImages(lot.images)[0] || ''),
        createdBy: lot.createdBy || lot.seller_username || 'unknown',
        createdAt: lot.created_at || lot.createdAt || Date.now()
      }));
      setPendingAuctions(mapped);
    } catch (err) {
      console.error("Ошибка загрузки заявок:", err.response?.data || err.message);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    const isAdmin = currentUser?.role === 'admin' || currentUser?.login === 'admin';
    if (!isAdmin) {
      setPendingAuctions([]);
      return;
    }
    fetchPending();
  }, [currentUser, fetchPending]);

  // 2. Real-time (Обновление цены при ставке)
  useEffect(() => {
    socket.on('new_bid', (data) => {
      setAuctions(prev => prev.map(lot => 
        lot.id === data.lotId ? { 
          ...lot, 
          startPrice: data.amount, 
          current_price: data.amount,
          highestBidder: data.bidder
        } : lot
      ));
    });

    socket.on('pending_created', () => {
      const isAdmin = currentUser?.role === 'admin' || currentUser?.login === 'admin';
      if (isAdmin) fetchPending();
    });

    socket.on('notification', (notif) => {
      addNotificationLocal(notif.userLogin, notif.type, notif.data);
    });

    socket.on('auction_ended', (data) => {
      setAuctions(prev => prev.filter(lot => lot.id !== data.lotId));
    });

    socket.on('auction_deleted', (data) => {
      setAuctions(prev => prev.filter(lot => lot.id !== data.lotId));
      setPendingAuctions(prev => prev.filter(lot => lot.id !== data.lotId));
    });

    return () => {
      socket.off('new_bid');
      socket.off('pending_created');
      socket.off('notification');
      socket.off('auction_ended');
      socket.off('auction_deleted');
    };
  }, [addNotificationLocal, currentUser, fetchPending]);

  // 3. Создание лота (Отправка на реальный сервер)
  const addPendingAuction = useCallback(async (auctionData) => {
  try {
    // auctionData содержит поля под server.js: title, description, startingPrice, minBidStep, endTime, images
    const res = await api.post('/lots', auctionData);

    // Сразу обновляем список лотов, чтобы новый появился на главной
    await fetchAll();
    const isAdmin = currentUser?.role === 'admin' || currentUser?.login === 'admin';
    if (isAdmin) {
      await fetchPending();
    } else {
      // Уведомление создателю: "лот создан, ожидайте подтверждения"
      if (currentUser?.login) {
        addNotificationLocal(currentUser.login, "pending_approval", {
          auctionTitle: auctionData.title,
          message: `Лот "${auctionData.title}" создан и ожидает подтверждения администратора`
        });
      }
    }
    
    return res.data;
  } catch (err) {
    // ВАЖНО: Посмотри в терминал, где запущен node server.js
    // Там будет написано, на какую именно колонку ругается база
    console.error("Детальная ошибка сервера:", err.response?.data || err.message);
    return null;
  }
}, [fetchAll, fetchPending, currentUser, addNotificationLocal]);

  // Ставка (Реальный запрос к БД)
  const placeBid = async (lotId, amount) => {
    try {
      await api.post('/bids', { lotId, amount });
      return { success: true };
    } catch (err) {
      return { success: false, error: err.response?.data?.error || "Ошибка ставки" };
    }
  };

  const approveAuction = useCallback(async (updatedAuction, category) => {
    try {
      await api.patch(`/admin/lots/${updatedAuction.id}/approve`, {
        title: updatedAuction.title,
        description: updatedAuction.description,
        category
      });
      await fetchPending();
      await fetchAll();
      return true;
    } catch (err) {
      console.error("Ошибка публикации:", err.response?.data || err.message);
      return false;
    }
  }, [fetchAll, fetchPending]);

  const rejectAuction = useCallback(async (auctionId, reason) => {
    try {
      await api.patch(`/admin/lots/${auctionId}/reject`, { reason });
      await fetchPending();
      return true;
    } catch (err) {
      console.error("Ошибка отклонения:", err.response?.data || err.message);
      return false;
    }
  }, [fetchPending]);

  const deleteAuction = useCallback(async (auctionId, reason) => {
    try {
      await api.delete(`/admin/lots/${auctionId}`, { data: { reason } });
      // Remove immediately in local state so admin sees instant result.
      setAuctions(prev => prev.filter(lot => lot.id !== auctionId));
      setPendingAuctions(prev => prev.filter(lot => lot.id !== auctionId));
      await fetchAll();
      if (currentUser?.role === 'admin' || currentUser?.login === 'admin') await fetchPending();
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.error || err.message || "Ошибка удаления";
      console.error("Ошибка удаления:", err.response?.data || err.message);
      return { success: false, error: message };
    }
  }, [fetchAll, fetchPending, currentUser]);

  // --- Хелперы (Твои оригинальные без изменений) ---
  const markAllNotificationsAsRead = useCallback((userLogin) => {
    setNotifications(prev => prev.map(n => n.userLogin === userLogin ? { ...n, read: true } : n));
  }, []);

  const getUserNotifications = useCallback((userLogin) => {
    if (!userLogin) return [];
    return notifications.filter(n => n.userLogin === userLogin).sort((a, b) => b.createdAt - a.createdAt);
  }, [notifications]);

  const getUnreadCount = useCallback((userLogin) => {
    if (!userLogin) return 0;
    return notifications.filter(n => n.userLogin === userLogin && !n.read).length;
  }, [notifications]);

  return {
    auctions,
    pendingAuctions,
    notifications,
    addPendingAuction,
    placeBid,
    approveAuction,
    rejectAuction,
    deleteAuction,
    markAllNotificationsAsRead,
    getUserNotifications,
    getUnreadCount,
    updateAuction: (id, updates) => setAuctions(prev => prev.map(a => a.id === id ? { ...a, ...updates } : a))
  };
};