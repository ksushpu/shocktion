import { AUCTION_DURATION_MINUTES } from './constants';

// Форматирование цены
export const formatPrice = (value) => {
  const num = Number(value) || 0;
  return num.toLocaleString("ru-RU") + "₽";
};

// Форматирование оставшегося времени
export const formatRemainingTime = (ms) => {
  if (ms <= 0) return "0m 00s";
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${seconds.toString().padStart(2, "0")}s`;
};

// Генерация уникального ID
export const generateId = () => {
  return String(Date.now()) + "-" + Math.random().toString(16).slice(2);
};

// Создание активного аукциона из ожидающего
export const createAuctionFromPending = (pendingAuction, category) => {
  const endTime = Date.now() + AUCTION_DURATION_MINUTES * 60 * 1000;
  
  return {
    id: pendingAuction.id,
    title: pendingAuction.title,
    description: pendingAuction.description,
    startPrice: pendingAuction.startPrice,
    imageUrl: pendingAuction.imageUrl,
    category: category,
    endTime,
    active: true,
    createdBy: pendingAuction.createdBy,
    approvedBy: "admin",
    approvedAt: Date.now()
  };
};

// Регулярное выражение для названия лота
export const titleRegex = /^[A-Za-zА-Яа-яЁё0-9\s\-—]+$/;