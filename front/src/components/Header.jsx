import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import NotificationsPanel from './panels/NotificationsPanel';
import RequestsPanel from './panels/RequestsPanel';

const Header = ({ 
  view, 
  setView, 
  openModal, 
  notifications,
  pendingAuctions,
  getUserNotifications,
  getUnreadCount,
  markAllNotificationsAsRead
}) => {
  const { currentUser, isAuthenticated, isAdmin } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showRequests, setShowRequests] = useState(false);
  
  const supportBtnRef = useRef(null);
  const notificationsPanelRef = useRef(null);
  const requestsPanelRef = useRef(null);

  const unreadCount = currentUser ? getUnreadCount(currentUser.login) : 0;
  const pendingCount = pendingAuctions.length;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (showNotifications && 
          notificationsPanelRef.current && 
          !notificationsPanelRef.current.contains(e.target) &&
          supportBtnRef.current && 
          !supportBtnRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      
      if (showRequests && 
          requestsPanelRef.current && 
          !requestsPanelRef.current.contains(e.target) &&
          supportBtnRef.current && 
          !supportBtnRef.current.contains(e.target)) {
        setShowRequests(false);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [showNotifications, showRequests]);

  const handleSupportClick = (e) => {
    e.stopPropagation();
    
    if (isAdmin) {
      setShowRequests(!showRequests);
      setShowNotifications(false);
    } else if (isAuthenticated) {
      setShowNotifications(!showNotifications);
      setShowRequests(false);
      if (currentUser) {
        markAllNotificationsAsRead(currentUser.login);
      }
    }
  };

  const handleLogoClick = () => {
    setView('home');
  };

  const handleCreateLotClick = () => {
    if (!isAuthenticated || isAdmin) return;
    setView('create-lot');
  };

  const handleCloseNotifications = () => {
    setShowNotifications(false);
  };

  const handleCloseRequests = () => {
    setShowRequests(false);
  };

  // Обработчик выбора заявки
  const handleSelectRequest = (auctionId) => {
    console.log('Selected auction:', auctionId); // Для отладки
    setShowRequests(false);
    openModal('pending', null, auctionId); // Передаем auctionId как третий параметр
  };

  const handleRegisterClick = () => {
    openModal('register');
  };

  const handleLoginClick = () => {
    openModal('login');
  };

  const handleProfileClick = () => {
    setView('profile');
  };

  return (
    <header className="header">
      <div className="header__logo" onClick={handleLogoClick} style={{ cursor: 'pointer' }}>
        Shocktion
      </div>
      <div className="header__tagline">Missing your action? Try our auction!</div>
      <nav className="header__nav">
        {/* Кнопка уведомлений/заявок - показываем ТОЛЬКО для авторизованных */}
        {isAuthenticated && (
          <button 
            className={`btn ${isAdmin ? 'btn-outline' : 'btn-link'}`} 
            id="supportBtn"
            ref={supportBtnRef}
            onClick={handleSupportClick}
          >
            {isAdmin ? 'Заявки' : 'Уведомления'}
            {!isAdmin && isAuthenticated && unreadCount > 0 && (
              <span className="badge" id="notificationsBadge">
                <span id="notificationsCount">{unreadCount > 9 ? '9+' : unreadCount}</span>
              </span>
            )}
            {isAdmin && pendingCount > 0 && (
              <span className="badge" id="requestsBadge">
                <span id="requestsCount">{pendingCount > 9 ? '9+' : pendingCount}</span>
              </span>
            )}
          </button>
        )}

        {!isAuthenticated && (
          <>
            <button 
              className="btn btn-outline" 
              id="registerBtn" 
              onClick={handleRegisterClick}
            >
              Зарегистрироваться
            </button>
            <button 
              className="btn btn-primary" 
              id="loginBtn" 
              onClick={handleLoginClick}
            >
              Войти
            </button>
          </>
        )}

        {isAuthenticated && !isAdmin && (
          <button className="btn btn-outline" id="createLotBtn" onClick={handleCreateLotClick}>
            Создать лот
          </button>
        )}

        {isAuthenticated && (
          <button className="btn btn-primary" id="profileBtn" onClick={handleProfileClick}>
            {currentUser?.login}
          </button>
        )}
      </nav>

      {showNotifications && (
        <div ref={notificationsPanelRef}>
          <NotificationsPanel 
            notifications={getUserNotifications(currentUser?.login)}
            onClose={handleCloseNotifications}
          />
        </div>
      )}

      {showRequests && (
        <div ref={requestsPanelRef}>
          <RequestsPanel 
            pendingAuctions={pendingAuctions}
            onSelectAuction={handleSelectRequest}
            onClose={handleCloseRequests}
          />
        </div>
      )}
    </header>
  );
};

export default Header;