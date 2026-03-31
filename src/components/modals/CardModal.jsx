import React, { useState } from 'react';
import { formatPrice } from '../../utils/helpers';
import { useAuth } from '../../contexts/AuthContext';

const CardModal = ({ isOpen, onClose, auction, onUpdatePrice }) => {
  const { currentUser } = useAuth();
  const [bidPrice, setBidPrice] = useState('');
  const [error, setError] = useState('');

  if (!isOpen || !auction) return null;

  // Проверка, может ли пользователь делать ставку
  const canBid = () => {
    if (!currentUser) return false; // Не авторизован
    if (currentUser.role === 'admin') return false; // Админ не может ставить
    if (currentUser.login === auction.createdBy) return false; // Создатель лота не может ставить
    return true;
  };

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
      setBidPrice('');
      setError('');
    }
  };

  const handleClose = () => {
    onClose();
    setBidPrice('');
    setError('');
  };

  const handleBidPriceChange = (e) => {
    // Разрешаем только цифры
    const value = e.target.value.replace(/\D/g, '');
    setBidPrice(value);
    setError('');
  };

  const handleBidSubmit = () => {
    if (!canBid()) {
      setError('Вы не можете делать ставку на этот лот');
      return;
    }

    const currentPrice = auction.startPrice;
    const newBid = Number(bidPrice);

    if (!bidPrice) {
      setError('Введите сумму ставки');
      return;
    }

    if (newBid <= currentPrice) {
      setError(`Ставка должна быть больше текущей цены (${formatPrice(currentPrice)})`);
      return;
    }

    // Обновляем цену лота и передаем информацию о ставившем
    onUpdatePrice(auction.id, newBid, currentUser.login);
    
    // Показываем сообщение об успешной ставке
    alert(`Ваша ставка ${formatPrice(newBid)} принята!`);
    
    // Закрываем модальное окно
    handleClose();
  };

  const userCanBid = canBid();
  const currentPrice = auction.startPrice;

  return (
    <div 
      className="modal-overlay modal-overlay--card" 
      id="cardModalOverlay" 
      onClick={handleOverlayClick}
    >
      <div className="modal modal--card" id="cardModal">
        <button type="button" className="modal__close" id="cardModalClose" onClick={handleClose}>
          &times;
        </button>
        <div className="card-modal__layout">
          <div className="card-modal__image-wrap">
            <img 
              id="cardModalImage" 
              className="card-modal__image" 
              src={auction.imageUrl || ""} 
              alt={auction.title} 
            />
          </div>
          <div className="card-modal__content">
            <h2 id="cardModalTitle" className="card-modal__title">{auction.title}</h2>
            <p id="cardModalDescription" className="card-modal__description">
              {auction.description || "Не бита, не крашена!"}
            </p>
            
            <div className="card-modal__info-row">
              <span className="card-modal__info-label">Автор:</span>
              <span className="card-modal__info-value">{auction.createdBy || "Неизвестен"}</span>
            </div>
            
            <div className="card-modal__info-row">
              <span className="card-modal__info-label">Категория:</span>
              <span className="card-modal__info-value">
                {auction.category ? 
                  (auction.category === 'collectibles' ? 'Коллекционирование' :
                   auction.category === 'electronics' ? 'Электроника' :
                   auction.category === 'clothes' ? 'Одежда' : 'Другое') 
                  : 'Не указана'}
              </span>
            </div>
            
            {auction.highestBidder && (
              <div className="card-modal__info-row">
                <span className="card-modal__info-label">Лидер:</span>
                <span className="card-modal__info-value">{auction.highestBidder}</span>
              </div>
            )}
            
            <div className="card-modal__price-section">
              <p className="card-modal__price-label">Текущая цена:</p>
              <p id="cardModalPrice" className="card-modal__price">
                {formatPrice(currentPrice)}
              </p>
            </div>
            
            {/* Поле для ввода ставки - показываем только если пользователь может ставить */}
            {userCanBid && (
              <div className="card-modal__bid-section">
                <label className="form-label" htmlFor="bidPrice">
                  Ваша цена:
                </label>
                <div className="card-modal__bid-input-group">
                  <input
                    id="bidPrice"
                    type="text"
                    className="form-input card-modal__bid-input"
                    placeholder="Введите сумму"
                    value={bidPrice}
                    onChange={handleBidPriceChange}
                    inputMode="numeric"
                  />
                  <button
                    type="button"
                    className="btn btn-card-bid-submit"
                    onClick={handleBidSubmit}
                  >
                    Предложить
                  </button>
                </div>
                {error && <p className="form-error card-modal__bid-error">{error}</p>}
                <p className="card-modal__bid-hint">
                  Минимальная ставка: {formatPrice(currentPrice + 50)}
                </p>
              </div>
            )}

            {/* Сообщение для тех, кто не может ставить */}
            {!userCanBid && currentUser && (
              <p className="card-modal__bid-disabled">
                {currentUser.role === 'admin' 
                  ? 'Администратор не может делать ставки' 
                  : 'Вы не можете делать ставку на свой лот'}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CardModal;