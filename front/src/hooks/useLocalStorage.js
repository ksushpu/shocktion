import { useState } from 'react';

export const useLocalStorage = (key, initialValue) => {
  // Получение значения из localStorage
  const readValue = () => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(`Ошибка чтения из localStorage по ключу ${key}:`, error);
      return initialValue;
    }
  };

  const [storedValue, setStoredValue] = useState(readValue);

  // Сохранение в localStorage
  const setValue = (value) => {
    try {
      setStoredValue(prev => {
        const valueToStore = value instanceof Function ? value(prev) : value;
        localStorage.setItem(key, JSON.stringify(valueToStore));
        return valueToStore;
      });
    } catch (error) {
      console.error(`Ошибка сохранения в localStorage по ключу ${key}:`, error);
    }
  };

  return [storedValue, setValue];
};