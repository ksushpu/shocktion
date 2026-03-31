import React, { createContext, useState, useContext, useEffect } from 'react';
import api from '../api';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    try {
      const res = await api.post('/auth/login', { email, password });
      const { accessToken, user } = res.data;
      
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('user', JSON.stringify(user));
      setCurrentUser(user);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.response?.data?.error || "Ошибка входа" };
    }
  };

  const register = async (loginName, password) => {
    try {
      // Отправляем login, сервер в БД сохранит его как username
      await api.post('/auth/register', { login: loginName, password });
      return await login(loginName, password);
    } catch (err) {
      return { success: false, error: err.response?.data?.error || "Ошибка регистрации" };
    }
  };

  const logout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    setCurrentUser(null);
  };

  const isAdmin = currentUser?.role === 'admin' || currentUser?.login === 'admin';

  return (
    <AuthContext.Provider value={{ 
      currentUser, 
      login, 
      register, 
      logout, 
      isAdmin, 
      loading,
      isAuthenticated: !!currentUser // Критически важно для Header
    }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};