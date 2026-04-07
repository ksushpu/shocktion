import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import AuctionCard from './AuctionCard';
import { formatPrice } from '../utils/helpers';

const ScrollArrowIcon = ({ direction }) => (
  <span className="profile-view__scroll-icon" aria-hidden="true">
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d={direction === 'left' ? 'M14.5 6L8.5 12L14.5 18' : 'M9.5 6L15.5 12L9.5 18'}
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </span>
);

const UserProfileView = ({
  currentUser,
  auctions,
  pendingAuctions,
  notifications,
  isAdmin,
  openModal,
  onCancelPendingLot,
  onLogout,
  onBack
}) => {
  const { logout, changePassword } = useAuth();
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmNewPassword: ''
  });
  const [passwordErrors, setPasswordErrors] = useState({
    oldPassword: '',
    newPassword: '',
    confirmNewPassword: '',
    general: ''
  });
  const myLotsRowRef = useRef(null);
  const myBidsRowRef = useRef(null);
  const adminCompletedRowRef = useRef(null);
  const [showMyLotsArrow, setShowMyLotsArrow] = useState(false);
  const [showMyBidsArrow, setShowMyBidsArrow] = useState(false);
  const [showAdminCompletedArrow, setShowAdminCompletedArrow] = useState(false);
  const [showMyLotsLeftArrow, setShowMyLotsLeftArrow] = useState(false);
  const [showMyBidsLeftArrow, setShowMyBidsLeftArrow] = useState(false);
  const [showAdminCompletedLeftArrow, setShowAdminCompletedLeftArrow] = useState(false);
  const [selectedAdminLot, setSelectedAdminLot] = useState(null);

  const handleLogout = () => {
    setIsLogoutConfirmOpen(true);
  };

  const handleConfirmLogout = () => {
    logout();
    setIsLogoutConfirmOpen(false);
    onLogout();
  };

  const handleCancelLogout = () => {
    setIsLogoutConfirmOpen(false);
  };

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      setIsLogoutConfirmOpen(false);
    }
  };

  const handleChangePassword = () => {
    setIsPasswordModalOpen(true);
  };

  const closePasswordModal = () => {
    setIsPasswordModalOpen(false);
    setPasswordForm({
      oldPassword: '',
      newPassword: '',
      confirmNewPassword: ''
    });
    setPasswordErrors({
      oldPassword: '',
      newPassword: '',
      confirmNewPassword: '',
      general: ''
    });
  };

  const handlePasswordInputChange = (e) => {
    const { id, value } = e.target;

    if (id === 'oldPasswordInput') {
      setPasswordForm((prev) => ({ ...prev, oldPassword: value }));
    } else if (id === 'newPasswordInput') {
      setPasswordForm((prev) => ({ ...prev, newPassword: value }));
    } else if (id === 'confirmNewPasswordInput') {
      setPasswordForm((prev) => ({ ...prev, confirmNewPassword: value }));
    }

    setPasswordErrors((prev) => ({
      ...prev,
      oldPassword: '',
      newPassword: '',
      confirmNewPassword: '',
      general: ''
    }));
  };

  const handlePasswordOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      closePasswordModal();
    }
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();

    const nextErrors = {
      oldPassword: '',
      newPassword: '',
      confirmNewPassword: '',
      general: ''
    };

    let hasError = false;

    if (!passwordForm.oldPassword) {
      nextErrors.oldPassword = 'Введите старый пароль.';
      hasError = true;
    }

    if (!passwordForm.newPassword) {
      nextErrors.newPassword = 'Введите новый пароль.';
      hasError = true;
    } else if (
      passwordForm.newPassword.length < 8 ||
      !/[0-9]/.test(passwordForm.newPassword) ||
      !/[A-Za-zА-Яа-яЁё]/.test(passwordForm.newPassword)
    ) {
      nextErrors.newPassword = 'Пароль должен быть не менее 8 символов и содержать цифры и буквы!';
      hasError = true;
    }

    if (passwordForm.newPassword !== passwordForm.confirmNewPassword) {
      nextErrors.confirmNewPassword = 'Пароли не совпадают.';
      hasError = true;
    }

    if (hasError) {
      setPasswordErrors(nextErrors);
      return;
    }

    const result = changePassword(passwordForm.oldPassword, passwordForm.newPassword);
    if (!result.success) {
      setPasswordErrors((prev) => ({ ...prev, general: result.error }));
      return;
    }

    closePasswordModal();
    alert('Пароль успешно изменен.');
  };

  const userLogin = currentUser?.login;
  const getAuctionSortTimestamp = (auction) =>
    Number(auction.createdAt || auction.approvedAt || auction.publishAt || auction.endTime || 0);

  const myApprovedLots = userLogin
    ? auctions.filter((auction) => auction.createdBy === userLogin)
    : [];

  const myPendingLots = userLogin
    ? (pendingAuctions || [])
        .filter((auction) => auction.createdBy === userLogin)
        .map((auction) => ({
          ...auction,
          isPendingModeration: true,
          pendingStatusText:
            auction.moderationStatus === 'cancelled_by_user' ? 'Заявка отменена' : 'На модерации'
        }))
    : [];

  const myLots = [...myPendingLots, ...myApprovedLots].sort(
    (a, b) => getAuctionSortTimestamp(b) - getAuctionSortTimestamp(a)
  );

  const myBidAuctionIds = userLogin
    ? new Set([
        ...auctions.filter((auction) => auction.highestBidder === userLogin).map((auction) => auction.id),
        ...notifications
          .filter(
            (notification) =>
              notification.userLogin === userLogin &&
              (notification.type === 'outbid' || notification.type === 'won')
          )
          .map((notification) => notification.data?.auctionId)
          .filter(Boolean)
      ])
    : new Set();

  const myBidLots = auctions
    .filter((auction) => myBidAuctionIds.has(auction.id))
    .sort((a, b) => getAuctionSortTimestamp(b) - getAuctionSortTimestamp(a));

  const completedLotsForAdmin = isAdmin
    ? auctions
        .filter((auction) => auction.endTime && auction.endTime <= Date.now())
        .sort((a, b) => Number(b.endTime || 0) - Number(a.endTime || 0))
    : [];

  useEffect(() => {
    const updateArrows = () => {
      if (myLotsRowRef.current) {
        const el = myLotsRowRef.current;
        setShowMyLotsLeftArrow(el.scrollLeft > 4);
        setShowMyLotsArrow(el.scrollWidth - el.clientWidth - el.scrollLeft > 4);
      }
      if (myBidsRowRef.current) {
        const el = myBidsRowRef.current;
        setShowMyBidsLeftArrow(el.scrollLeft > 4);
        setShowMyBidsArrow(el.scrollWidth - el.clientWidth - el.scrollLeft > 4);
      }
      if (adminCompletedRowRef.current) {
        const el = adminCompletedRowRef.current;
        setShowAdminCompletedLeftArrow(el.scrollLeft > 4);
        setShowAdminCompletedArrow(el.scrollWidth - el.clientWidth - el.scrollLeft > 4);
      }
    };

    updateArrows();
    window.addEventListener('resize', updateArrows);
    return () => window.removeEventListener('resize', updateArrows);
  }, [myLots.length, myBidLots.length, completedLotsForAdmin.length]);

  const handleRowScroll = (rowType) => {
    if (rowType === 'lots' && myLotsRowRef.current) {
      const el = myLotsRowRef.current;
      setShowMyLotsLeftArrow(el.scrollLeft > 4);
      setShowMyLotsArrow(el.scrollWidth - el.clientWidth - el.scrollLeft > 4);
    }
    if (rowType === 'bids' && myBidsRowRef.current) {
      const el = myBidsRowRef.current;
      setShowMyBidsLeftArrow(el.scrollLeft > 4);
      setShowMyBidsArrow(el.scrollWidth - el.clientWidth - el.scrollLeft > 4);
    }
    if (rowType === 'admin-completed' && adminCompletedRowRef.current) {
      const el = adminCompletedRowRef.current;
      setShowAdminCompletedLeftArrow(el.scrollLeft > 4);
      setShowAdminCompletedArrow(el.scrollWidth - el.clientWidth - el.scrollLeft > 4);
    }
  };

  const scrollRowRight = (rowRef) => {
    if (!rowRef.current) return;
    rowRef.current.scrollBy({ left: 420, behavior: 'smooth' });
  };

  const scrollRowLeft = (rowRef) => {
    if (!rowRef.current) return;
    rowRef.current.scrollBy({ left: -420, behavior: 'smooth' });
  };

  const handlePendingLotClick = (lot) => {
    if (lot.moderationStatus === 'cancelled_by_user') {
      return;
    }

    const shouldCancel = window.confirm('Отменить заявку на этот лот?');
    if (!shouldCancel) {
      return;
    }

    const cancelled = onCancelPendingLot?.(lot.id);
    if (cancelled) {
      alert('Заявка на лот отменена.');
    } else {
      alert('Не удалось отменить заявку.');
    }
  };

  const handleAdminPayment = () => {
    alert('Функция оплаты будет добавлена позже.');
  };

  const openAdminLotDetails = (lot) => {
    setSelectedAdminLot(lot);
  };

  const closeAdminLotDetails = () => {
    setSelectedAdminLot(null);
  };

  return (
    <section className="view view-profile" id="profileView">
      <button type="button" className="btn btn-link profile-view__back" id="profileBackBtn" onClick={onBack}>
        {'< Вернуться назад'}
      </button>

      <h2 className="profile-view__title">Личный кабинет</h2>

      {isAdmin ? (
        <div className="profile-view__sections">
          <div className="profile-view__section">
            <h3 className="home-section-title">Завершенные лоты</h3>
            {completedLotsForAdmin.length === 0 ? (
              <p className="no-auctions">Завершенных лотов пока нет</p>
            ) : (
              <div className="profile-view__row-wrap">
                <div
                  className="profile-view__admin-list profile-view__row"
                  ref={adminCompletedRowRef}
                  onScroll={() => handleRowScroll('admin-completed')}
                >
                  {completedLotsForAdmin.map((lot) => {
                    const hasWinner = !!lot.highestBidder;
                    return (
                      <article
                        key={`admin-completed-${lot.id}`}
                        className="auction-card profile-view__card-slot profile-view__admin-lot-card"
                        onClick={() => openAdminLotDetails(lot)}
                        style={{ cursor: 'pointer' }}
                      >
                        <img className="auction-card__image" src={lot.imageUrl || ''} alt={lot.title} />
                        <div className="auction-card__body">
                          <h4 className="auction-card__title">{lot.title}</h4>
                          <p className="auction-card__description auction-card__description--short">
                            Завершен: {new Date(lot.endTime).toLocaleString()}
                          </p>
                          <div
                            className={`auction-card__price ${hasWinner ? 'profile-view__admin-sold' : ''}`}
                          >
                            {hasWinner ? 'Продан' : 'Не продан'}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
                {showAdminCompletedLeftArrow && (
                  <button
                    type="button"
                    className="profile-view__scroll-btn profile-view__scroll-btn--left"
                    onClick={() => scrollRowLeft(adminCompletedRowRef)}
                    aria-label="Прокрутить завершенные лоты влево"
                  >
                    <ScrollArrowIcon direction="left" />
                  </button>
                )}
                {showAdminCompletedArrow && (
                  <button
                    type="button"
                    className="profile-view__scroll-btn"
                    onClick={() => scrollRowRight(adminCompletedRowRef)}
                    aria-label="Прокрутить завершенные лоты вправо"
                  >
                    <ScrollArrowIcon direction="right" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="profile-view__sections">
          <div className="profile-view__section">
            <h3 className="home-section-title">Мои лоты</h3>
            {myLots.length === 0 ? (
              <p className="no-auctions">У вас пока нет лотов</p>
            ) : (
              <div className="profile-view__row-wrap">
                <div
                  className="profile-view__row"
                  ref={myLotsRowRef}
                  onScroll={() => handleRowScroll('lots')}
                >
                  {myLots.map((lot) => (
                    <div key={`my-lot-${lot.id}`} className="profile-view__card-slot">
                      {lot.isPendingModeration ? (
                        <article
                          className="auction-card auction-card--pending"
                          onClick={() => handlePendingLotClick(lot)}
                          style={{ cursor: lot.moderationStatus === 'cancelled_by_user' ? 'default' : 'pointer' }}
                        >
                          <img className="auction-card__image" src={lot.imageUrl || ''} alt={lot.title} />
                          <div className="auction-card__body">
                            <h3 className="auction-card__title">{lot.title}</h3>
                            <p className="auction-card__description auction-card__description--short">
                              {lot.description}
                            </p>
                            <div className="auction-card__price">{lot.pendingStatusText}</div>
                          </div>
                        </article>
                      ) : (
                        <AuctionCard
                          auction={lot}
                          openModal={openModal}
                          isAdmin={isAdmin}
                          currentUser={currentUser}
                        />
                      )}
                    </div>
                  ))}
                </div>
                {showMyLotsLeftArrow && (
                  <button
                    type="button"
                    className="profile-view__scroll-btn profile-view__scroll-btn--left"
                    onClick={() => scrollRowLeft(myLotsRowRef)}
                    aria-label="Прокрутить мои лоты влево"
                  >
                    <ScrollArrowIcon direction="left" />
                  </button>
                )}
                {showMyLotsArrow && (
                  <button
                    type="button"
                    className="profile-view__scroll-btn"
                    onClick={() => scrollRowRight(myLotsRowRef)}
                    aria-label="Прокрутить мои лоты вправо"
                  >
                    <ScrollArrowIcon direction="right" />
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="profile-view__section">
            <h3 className="home-section-title">Мои ставки</h3>
            {myBidLots.length === 0 ? (
              <p className="no-auctions">Вы пока не делали ставок</p>
            ) : (
              <div className="profile-view__row-wrap">
                <div
                  className="profile-view__row"
                  ref={myBidsRowRef}
                  onScroll={() => handleRowScroll('bids')}
                >
                  {myBidLots.map((lot) => (
                    <div key={`my-bid-${lot.id}`} className="profile-view__card-slot">
                      <AuctionCard
                        auction={lot}
                        openModal={openModal}
                        isAdmin={isAdmin}
                        currentUser={currentUser}
                      />
                    </div>
                  ))}
                </div>
                {showMyBidsLeftArrow && (
                  <button
                    type="button"
                    className="profile-view__scroll-btn profile-view__scroll-btn--left"
                    onClick={() => scrollRowLeft(myBidsRowRef)}
                    aria-label="Прокрутить мои ставки влево"
                  >
                    <ScrollArrowIcon direction="left" />
                  </button>
                )}
                {showMyBidsArrow && (
                  <button
                    type="button"
                    className="profile-view__scroll-btn"
                    onClick={() => scrollRowRight(myBidsRowRef)}
                    aria-label="Прокрутить мои ставки вправо"
                  >
                    <ScrollArrowIcon direction="right" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="profile-view__actions">
        <button type="button" className="btn btn-outline" id="profileChangePasswordBtn" onClick={handleChangePassword}>
          Изменить пароль
        </button>
        <button type="button" className="btn btn-primary orange-primary-btn" id="profileLogoutBtn" onClick={handleLogout}>
          Выйти
        </button>
      </div>

      {isLogoutConfirmOpen && (
        <div className="modal-overlay" id="logoutConfirmModalOverlay" onClick={handleOverlayClick}>
          <div className="modal modal--delete-confirm" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal__close" id="logoutConfirmModalClose" onClick={handleCancelLogout}>
              &times;
            </button>
            <h2 className="modal--delete-confirm__title">Вы уверены, что хотите выйти?</h2>
            <div className="modal--delete-confirm__actions">
              <button type="button" className="btn btn-outline" id="cancelLogoutBtn" onClick={handleCancelLogout}>
                Отмена
              </button>
              <button
                type="button"
                className="btn btn-primary orange-primary-btn"
                id="confirmLogoutBtn"
                onClick={handleConfirmLogout}
              >
                Выйти
              </button>
            </div>
          </div>
        </div>
      )}

      {isPasswordModalOpen && (
        <div className="modal-overlay" id="changePasswordModalOverlay" onClick={handlePasswordOverlayClick}>
          <div className="modal auth-modal" id="changePasswordModal" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal__close" id="changePasswordModalClose" onClick={closePasswordModal}>
              &times;
            </button>
            <h2 className="auth-modal__title">Смена пароля</h2>

            <form id="changePasswordForm" className="auth-form" onSubmit={handlePasswordSubmit} noValidate>
              <div className="form-field">
                <label className="form-label" htmlFor="oldPasswordInput">Старый пароль</label>
                <input
                  id="oldPasswordInput"
                  className="form-input"
                  type="password"
                  autoComplete="off"
                  required
                  value={passwordForm.oldPassword}
                  onChange={handlePasswordInputChange}
                />
                {passwordErrors.oldPassword && <p className="form-error">{passwordErrors.oldPassword}</p>}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="newPasswordInput">Новый пароль</label>
                <input
                  id="newPasswordInput"
                  className="form-input"
                  type="password"
                  autoComplete="off"
                  required
                  value={passwordForm.newPassword}
                  onChange={handlePasswordInputChange}
                />
                {passwordErrors.newPassword && <p className="form-error">{passwordErrors.newPassword}</p>}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="confirmNewPasswordInput">Подтвердите новый пароль</label>
                <input
                  id="confirmNewPasswordInput"
                  className="form-input"
                  type="password"
                  autoComplete="off"
                  required
                  value={passwordForm.confirmNewPassword}
                  onChange={handlePasswordInputChange}
                />
                {passwordErrors.confirmNewPassword && <p className="form-error">{passwordErrors.confirmNewPassword}</p>}
                {passwordErrors.general && <p className="form-error">{passwordErrors.general}</p>}
              </div>

              <button type="submit" className="btn btn-primary auth-form__submit">
                Сохранить
              </button>
            </form>
          </div>
        </div>
      )}

      {selectedAdminLot && (
        <div className="modal-overlay" onClick={closeAdminLotDetails}>
          <div className="modal modal--pending-lot" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal__close" onClick={closeAdminLotDetails}>
              &times;
            </button>
            <div className="pending-lot__layout">
              <div className="pending-lot__image-wrap">
                <img
                  className="pending-lot__image"
                  src={selectedAdminLot.imageUrl || ''}
                  alt={selectedAdminLot.title}
                />
              </div>
              <div className="pending-lot__form">
                <h3 className="profile-view__admin-title">{selectedAdminLot.title}</h3>
                <p className="profile-view__admin-line">
                  Статус: {selectedAdminLot.highestBidder ? 'Продан' : 'Не продан'}
                </p>
                <p className="profile-view__admin-line">
                  Финальная цена: {formatPrice(selectedAdminLot.startPrice)}
                </p>
                <p className="profile-view__admin-line">
                  Завершен: {new Date(selectedAdminLot.endTime).toLocaleString()}
                </p>

                {selectedAdminLot.highestBidder ? (
                  <div className="profile-view__admin-history">
                    <h5 className="profile-view__admin-history-title">История ставок</h5>
                    {(selectedAdminLot.bidHistory || []).length > 0 ? (
                      <ul className="profile-view__admin-history-list">
                        {selectedAdminLot.bidHistory.map((bid) => (
                          <li key={bid.id} className="profile-view__admin-history-item">
                            {bid.bidderLogin} — {formatPrice(bid.amount)} —{' '}
                            {new Date(bid.createdAt).toLocaleString()}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="profile-view__admin-line">
                        {selectedAdminLot.highestBidder} — {formatPrice(selectedAdminLot.startPrice)}
                      </p>
                    )}
                    <div className="profile-view__admin-actions">
                      <button type="button" className="btn btn-primary" onClick={handleAdminPayment}>
                        Произвести оплату
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="profile-view__admin-line">Ставок не было.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default UserProfileView;
