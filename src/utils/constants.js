// Константы приложения

export const SUPPORT_URL = "#";
export const AUCTION_DURATION_MINUTES = 1;

export const NOTIFICATION_TYPES = {
  PENDING_APPROVAL: "pending_approval",
  APPROVED: "approved",
  REJECTED: "rejected",
  SOLD: "sold",
  WON: "won",
  OUTBID: "outbid",
  EXPIRED: "expired"
};

export const STORAGE_KEYS = {
  USERS: "shocktion_users",
  CURRENT_USER: "shocktion_current_user",
  AUCTIONS: "shocktion_auctions",
  NOTIFICATIONS: "shocktion_notifications",
  PENDING_AUCTIONS: "shocktion_pending_auctions"
};

export const CATEGORIES = [
  { value: "collectibles", label: "Коллекционирование" },
  { value: "electronics", label: "Электроника" },
  { value: "clothes", label: "Одежда" },
  { value: "other", label: "Другое" }
];