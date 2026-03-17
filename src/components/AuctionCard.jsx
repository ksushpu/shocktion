import React, { useState, useEffect } from 'react';
import { formatPrice, formatRemainingTime } from '../utils/helpers';

const AuctionCard = ({ auction, openModal, isAdmin, currentUser }) => {
  const [remainingTime, setRemainingTime] = useState(auction.endTime - Date.now());

  useEffect(() => {
    // Обновляем таймер каждую секунду
    const timer = setInterval(() => {
      setRemainingTime(auction.endTime - Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, [auction.endTime]);

  const description = auction.description || "Не бита, не крашена!";

  const handleCardClick = () => {
    console.log('Card clicked:', auction.id);
    console.log('Current user:', currentUser);
    console.log('Is admin:', isAdmin);
    
    if (!currentUser) {
      console.log('Opening auth required modal');
      openModal('authRequired', null, auction.id);
    } else if (!isAdmin) {
      console.log('Opening card modal');
      openModal('card', null, auction.id);
    } else {
      console.log('Admin clicked - no action');
    }
  };

  const handleEditClick = (e) => {
    e.stopPropagation();
    console.log('Edit clicked:', auction.id);
    openModal('edit', null, auction.id);
  };

  const handleDeleteClick = (e) => {
    e.stopPropagation();
    console.log('Delete clicked:', auction.id);
    openModal('deleteConfirm', null, auction.id);
  };

  // Форматируем описание
  const getFormattedDescription = () => {
    if (description.length <= 80) {
      return description;
    }
    
    let truncated = description.substring(0, 80);
    const lastSpace = truncated.lastIndexOf(' ');
    if (lastSpace > 50) {
      truncated = truncated.substring(0, lastSpace);
    }
    return truncated + "...";
  };

  const formattedDescription = getFormattedDescription();
  const descriptionClass = description.length <= 80 ? 'short' : 'long';

  return (
    <article 
      className="auction-card" 
      data-auction-id={auction.id} 
      onClick={handleCardClick}
      style={{ cursor: 'pointer' }}
    >
      <div className="auction-card__timer">
        <span className="auction-card__timer-text">
          {formatRemainingTime(Math.max(0, remainingTime))}
        </span>
      </div>
      
      {isAdmin && (
        <div className="auction-card__admin-actions">
          <button 
            type="button" 
            className="auction-card__edit-btn" 
            title="Редактировать"
            onClick={handleEditClick}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M11.333 2.00001C11.5084 1.82465 11.7163 1.68606 11.9441 1.59231C12.1719 1.49857 12.4151 1.45166 12.6663 1.45434C12.9176 1.45702 13.1593 1.50922 13.3841 1.60753C13.6089 1.70584 13.8125 1.84816 13.9841 2.02668C14.1557 2.2052 14.292 2.41649 14.3854 2.6486C14.4788 2.88071 14.5273 3.12897 14.528 3.38001C14.5287 3.63105 14.4816 3.87966 14.3895 4.11251C14.2974 4.34536 14.1621 4.55799 13.9913 4.73801L6.32467 12.4047L2.66667 13.3333L3.59533 9.67534L11.333 2.00001Z"
                stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
              />
            </svg>
          </button>
          <button 
            type="button" 
            className="auction-card__delete-btn" 
            title="Удалить"
            onClick={handleDeleteClick}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 4L4 12M4 4L12 12" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      )}

      <img className="auction-card__image" src={auction.imageUrl || ""} alt={auction.title} />
      
      <div className="auction-card__body">
        <h3 className="auction-card__title">{auction.title}</h3>
        <p className={`auction-card__description auction-card__description--${descriptionClass}`}>
          {formattedDescription}
        </p>
        <div className="auction-card__price">{formatPrice(auction.startPrice)}</div>
      </div>
    </article>
  );
};

export default AuctionCard;