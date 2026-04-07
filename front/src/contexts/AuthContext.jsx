import React, { createContext, useState, useContext, useEffect } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { STORAGE_KEYS } from '../utils/constants';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth должен использоваться внутри AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [users, setUsers] = useLocalStorage(STORAGE_KEYS.USERS, []);
  const [currentUser, setCurrentUser] = useLocalStorage(STORAGE_KEYS.CURRENT_USER, null);

  // Создаем админа при первом запуске
  useEffect(() => {
    const adminExists = users.some(u => u.login === "admin");
    if (!adminExists) {
      const admin = {
        login: "admin",
        password: "admin",
        role: "admin"
      };
      setUsers([...users, admin]);
    }
  }, [users, setUsers]);

  const login = (login, password) => {
    const user = users.find(u => u.login === login && u.password === password);
    if (user) {
      setCurrentUser(user);
      return true;
    }
    return false;
  };

  const register = (login, password) => {
    const userExists = users.some(u => u.login === login);
    if (userExists) {
      return { success: false, error: "Такой логин уже существует!" };
    }

    const newUser = {
      login,
      password,
      role: "user"
    };

    setUsers([...users, newUser]);
    setCurrentUser(newUser);
    return { success: true };
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const changePassword = (oldPassword, newPassword) => {
    if (!currentUser) {
      return { success: false, error: "Пользователь не авторизован." };
    }

    if (currentUser.password !== oldPassword) {
      return { success: false, error: "Неверный старый пароль." };
    }

    const updatedUsers = users.map((user) =>
      user.login === currentUser.login ? { ...user, password: newPassword } : user
    );
    const updatedCurrentUser = { ...currentUser, password: newPassword };

    setUsers(updatedUsers);
    setCurrentUser(updatedCurrentUser);

    return { success: true };
  };

  const isAuthenticated = !!currentUser;
  const isAdmin = currentUser?.role === "admin";

  const value = {
    currentUser,
    isAuthenticated,
    isAdmin,
    login,
    register,
    logout,
    changePassword
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};