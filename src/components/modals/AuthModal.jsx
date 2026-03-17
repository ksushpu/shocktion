import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';

const AuthModal = ({ isOpen, onClose, initialMode = 'login' }) => {
  const [mode, setMode] = useState(initialMode);
  const { login, register } = useAuth();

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

  // Синхронизируем mode с initialMode
  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  // Сбрасываем форму при смене режима
  useEffect(() => {
    setFormData({ login: '', password: '', confirmPassword: '' });
    setErrors({ login: '', password: '', confirmPassword: '', general: '' });
  }, [mode]);

  if (!isOpen) return null;

  const handleInputChange = (e) => {
    const { id, value } = e.target;
    console.log('Input changed:', id, value); // Для отладки
    
    // Обновляем состояние в зависимости от ID поля
    if (id === 'registerLoginInput' || id === 'loginLoginInput') {
      setFormData(prev => ({ ...prev, login: value }));
    } else if (id === 'registerPasswordInput' || id === 'loginPasswordInput') {
      setFormData(prev => ({ ...prev, password: value }));
    } else if (id === 'registerConfirmPasswordInput') {
      setFormData(prev => ({ ...prev, confirmPassword: value }));
    }
    
    // Очищаем ошибки при вводе
    setErrors(prev => ({ 
      ...prev, 
      login: '', 
      password: '', 
      confirmPassword: '', 
      general: '' 
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (mode === 'register') {
      // Валидация регистрации
      if (!formData.login) {
        setErrors(prev => ({ ...prev, login: "Логин не может быть пустым." }));
        return;
      }

      if (!formData.password) {
        setErrors(prev => ({ ...prev, password: "Введите пароль." }));
        return;
      }

      if (formData.password !== formData.confirmPassword) {
        setErrors(prev => ({ 
          ...prev, 
          confirmPassword: "Пароли не совпадают." 
        }));
        return;
      }

      if (formData.password.length < 8 || 
          !/[0-9]/.test(formData.password) || 
          !/[A-Za-zА-Яа-яЁё]/.test(formData.password)) {
        setErrors(prev => ({ 
          ...prev, 
          password: "Пароль должен быть не менее 8 символов и содержать цифры и буквы!" 
        }));
        return;
      }

      const result = register(formData.login, formData.password);
      if (result.success) {
        onClose();
        setFormData({ login: '', password: '', confirmPassword: '' });
      } else {
        setErrors(prev => ({ ...prev, login: result.error }));
      }
    } else {
      // Валидация входа
      if (!formData.login || !formData.password) {
        setErrors(prev => ({ ...prev, general: "Введите логин и пароль." }));
        return;
      }

      const success = login(formData.login, formData.password);
      if (success) {
        onClose();
        setFormData({ login: '', password: '', confirmPassword: '' });
      } else {
        setErrors(prev => ({ ...prev, general: "Неверный логин или пароль." }));
      }
    }
  };

  const switchMode = () => {
    setMode(mode === 'login' ? 'register' : 'login');
  };

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
      setFormData({ login: '', password: '', confirmPassword: '' });
      setErrors({ login: '', password: '', confirmPassword: '', general: '' });
    }
  };

  return (
    <div className="modal-overlay" id="authModalOverlay" onClick={handleOverlayClick}>
      {mode === 'register' ? (
        // Регистрация
        <div className="modal auth-modal" id="registerModal" onClick={e => e.stopPropagation()}>
          <button type="button" className="modal__close" onClick={onClose}>&times;</button>
          <h2 className="auth-modal__title">Уже есть аккаунт?</h2>
          <p className="auth-modal__subtitle">
            Если да,
            <button type="button" className="auth-modal__link" onClick={switchMode}>
              войдите в существующий
            </button>
          </p>

          <form id="registerForm" className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label className="form-label" htmlFor="registerLoginInput">Логин</label>
              <input
                id="registerLoginInput"
                className="form-input"
                type="text"
                autoComplete="off"
                required
                value={formData.login}
                onChange={handleInputChange}
              />
              {errors.login && <p className="form-error">{errors.login}</p>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="registerPasswordInput">Пароль</label>
              <input
                id="registerPasswordInput"
                className="form-input"
                type="password"
                autoComplete="off"
                required
                value={formData.password}
                onChange={handleInputChange}
              />
              {errors.password && <p className="form-error">{errors.password}</p>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="registerConfirmPasswordInput">Подтвердите пароль</label>
              <input
                id="registerConfirmPasswordInput"
                className="form-input"
                type="password"
                autoComplete="off"
                required
                value={formData.confirmPassword}
                onChange={handleInputChange}
              />
              {errors.confirmPassword && (
                <p className="form-error">
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            <button type="submit" className="btn btn-primary auth-form__submit">
              Зарегистрироваться
            </button>
          </form>
        </div>
      ) : (
        // Вход
        <div className="modal auth-modal" id="loginModal" onClick={e => e.stopPropagation()}>
          <button type="button" className="modal__close" onClick={onClose}>&times;</button>
          <h2 className="auth-modal__title">Уже есть аккаунт?</h2>
          <p className="auth-modal__subtitle">
            Если нет, создайте
            <button type="button" className="auth-modal__link" onClick={switchMode}>
              новый
            </button>
          </p>

          <form id="loginForm" className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label className="form-label" htmlFor="loginLoginInput">Логин</label>
              <input
                id="loginLoginInput"
                className="form-input"
                type="text"
                autoComplete="off"
                required
                value={formData.login}
                onChange={handleInputChange}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="loginPasswordInput">Пароль</label>
              <input
                id="loginPasswordInput"
                className="form-input"
                type="password"
                autoComplete="off"
                required
                value={formData.password}
                onChange={handleInputChange}
              />
              {errors.general && <p className="form-error">{errors.general}</p>}
            </div>

            <button type="submit" className="btn btn-primary auth-form__submit">
              Войти
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default AuthModal;