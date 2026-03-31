import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';

const AuthModal = ({ isOpen, onClose, initialMode = 'login' }) => {
  const [mode, setMode] = useState(initialMode);
  const { login, register } = useAuth();
  const [loginAsAdmin, setLoginAsAdmin] = useState(false);

  const [formData, setFormData] = useState({
    login: '',
    password: '',
    confirmPassword: ''
  });

  const [errors, setErrors] = useState({
    login: '',
    password: '',
    confirmPassword: '',
    general: ''
  });

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    setFormData({ login: '', password: '', confirmPassword: '' });
    setErrors({ login: '', password: '', confirmPassword: '', general: '' });
    setLoginAsAdmin(false);
  }, [mode]);

  if (!isOpen) return null;

  const handleInputChange = (e) => {
    const { id, value } = e.target;
    if (id === 'registerLoginInput' || id === 'loginLoginInput') {
      setFormData(prev => ({ ...prev, login: value }));
    } else if (id === 'registerPasswordInput' || id === 'loginPasswordInput') {
      setFormData(prev => ({ ...prev, password: value }));
    } else if (id === 'registerConfirmPasswordInput') {
      setFormData(prev => ({ ...prev, confirmPassword: value }));
    }
    
    setErrors(prev => ({ ...prev, login: '', password: '', confirmPassword: '', general: '' }));
  };

  // ОСНОВНОЕ ИСПРАВЛЕНИЕ: Делаем функцию асинхронной
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (mode === 'register') {
      if (!formData.login) {
        setErrors(prev => ({ ...prev, login: "Логин не может быть пустым." }));
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        setErrors(prev => ({ ...prev, confirmPassword: "Пароли не совпадают." }));
        return;
      }
      if (formData.password.length < 8) {
        setErrors(prev => ({ ...prev, password: "Пароль должен быть не менее 8 символов." }));
        return;
      }

      // Ждем ответа от сервера
      const result = await register(formData.login, formData.password);
      
      if (result.success) {
        onClose();
      } else {
        setErrors(prev => ({ ...prev, login: result.error }));
      }
    } else {
      // Вход как администратор (dev-режим)
      if (loginAsAdmin) {
        const result = await login('admin', 'admin');
        if (result.success) {
          onClose();
        } else {
          setErrors(prev => ({ ...prev, general: result.error || "Не удалось войти как администратор." }));
        }
        return;
      }

      if (!formData.login || !formData.password) {
        setErrors(prev => ({ ...prev, general: "Введите логин и пароль." }));
        return;
      }

      // Ждем ответа от сервера
      const result = await login(formData.login, formData.password);
      
      if (result.success) {
        onClose();
      } else {
        setErrors(prev => ({ ...prev, general: result.error || "Неверный логин или пароль." }));
      }
    }
  };

  const switchMode = () => setMode(mode === 'login' ? 'register' : 'login');

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="modal auth-modal" onClick={e => e.stopPropagation()}>
        <button type="button" className="modal__close" onClick={onClose}>&times;</button>
        <h2 className="auth-modal__title">{mode === 'register' ? 'Регистрация' : 'Вход'}</h2>
        <p className="auth-modal__subtitle">
          {mode === 'register' ? 'Уже есть аккаунт?' : 'Нет аккаунта?'}
          <button type="button" className="auth-modal__link" onClick={switchMode}>
            {mode === 'register' ? ' Войдите' : ' Создайте новый'}
          </button>
        </p>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {mode === 'login' && (
            <label className="checkbox-row" style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
              <input
                type="checkbox"
                checked={loginAsAdmin}
                onChange={(e) => {
                  setLoginAsAdmin(e.target.checked);
                  setErrors(prev => ({ ...prev, general: '' }));
                }}
              />
              <span>Войти как администратор</span>
            </label>
          )}

          <div className="form-field">
            <label className="form-label">Логин</label>
            <input
              id={mode === 'register' ? "registerLoginInput" : "loginLoginInput"}
              className="form-input"
              type="text"
              value={formData.login}
              onChange={handleInputChange}
              disabled={mode === 'login' && loginAsAdmin}
            />
            {errors.login && <p className="form-error">{errors.login}</p>}
          </div>

          <div className="form-field">
            <label className="form-label">Пароль</label>
            <input
              id={mode === 'register' ? "registerPasswordInput" : "loginPasswordInput"}
              className="form-input"
              type="password"
              value={formData.password}
              onChange={handleInputChange}
              disabled={mode === 'login' && loginAsAdmin}
            />
            {errors.password && <p className="form-error">{errors.password}</p>}
          </div>

          {mode === 'register' && (
            <div className="form-field">
              <label className="form-label">Подтвердите пароль</label>
              <input
                id="registerConfirmPasswordInput"
                className="form-input"
                type="password"
                value={formData.confirmPassword}
                onChange={handleInputChange}
              />
              {errors.confirmPassword && <p className="form-error">{errors.confirmPassword}</p>}
            </div>
          )}

          {errors.general && <p className="form-error text-center">{errors.general}</p>}

          <button type="submit" className="btn btn-primary auth-form__submit">
            {mode === 'register' ? 'Зарегистрироваться' : 'Войти'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AuthModal;