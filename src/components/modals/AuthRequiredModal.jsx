import React from 'react';

const AuthRequiredModal = ({ isOpen, onClose, openAuthModal }) => {
  if (!isOpen) return null;

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleLogin = () => {
    onClose();
    openAuthModal();
  };

  const handleRegister = () => {
    onClose();
    openAuthModal();
  };

  return (
    <div 
      className="modal-overlay" 
      id="authRequiredModalOverlay" 
      onClick={handleOverlayClick}
    >
      <div className="modal modal--auth-required">
        <button 
          type="button" 
          className="modal__close" 
          id="authRequiredModalClose" 
          onClick={onClose}
        >
          &times;
        </button>
        <div className="auth-required__content">
          <h2 className="auth-required__title">Требуется авторизация</h2>
          <p className="auth-required__message">
            Авторизируйтесь, чтобы посмотреть лот или сделать ставку.
          </p>
          <div className="auth-required__actions">
            <button 
              type="button" 
              className="btn btn-outline" 
              id="authRequiredRegisterBtn" 
              onClick={handleRegister}
            >
              Зарегистрироваться
            </button>
            <button 
              type="button" 
              className="btn btn-primary" 
              id="authRequiredLoginBtn" 
              onClick={handleLogin}
            >
              Войти
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthRequiredModal;