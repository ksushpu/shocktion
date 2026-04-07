import React, { useState, useEffect, useCallback } from 'react';
import { formatPrice, formatRemainingTime } from '../utils/helpers';

const AuctionCard = ({ auction, openModal, isAdmin, currentUser }) => {
  const now = Date.now();
  const isFutureAuction = !auction.active && auction.publishAt && auction.publishAt > now;
  const isEndedByTime = auction.endTime && auction.endTime <= now;
  const isActiveAuctionNow = auction.active && auction.endTime && auction.endTime > now;
  const isCompletedAuction = !isFutureAuction && isEndedByTime;
  const isSoldCompletedAuction = isCompletedAuction && !!auction.highestBidder;
  const isUnsoldCompletedAuction = isCompletedAuction && !auction.highestBidder;
  const showTimer = isActiveAuctionNow || isFutureAuction;

  const getRemaining = useCallback(() => {
    const targetTime = auction.active ? auction.endTime : auction.publishAt;
    return targetTime ? targetTime - Date.now() : 0;
  }, [auction.active, auction.endTime, auction.publishAt]);
  const [remainingTime, setRemainingTime] = useState(getRemaining());

  useEffect(() => {
    const timer = setInterval(() => {
      setRemainingTime(getRemaining());
    }, 1000);

    return () => clearInterval(timer);
  }, [getRemaining]);

  const description = auction.description || "Не бита, не крашена!";

  const handleCardClick = () => {
    if (isFutureAuction) {
      openModal('futureLot', null, auction.id);
      return;
    }

    if (!currentUser) {
      openModal('authRequired', null, auction.id);
    } else if (!isAdmin) {
      openModal('card', null, auction.id);
    }
  };

  const handleEditClick = (e) => {
    e.stopPropagation();
    openModal('edit', null, auction.id);
  };

  const handleDeleteClick = (e) => {
    e.stopPropagation();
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
  const priceText = isUnsoldCompletedAuction
    ? 'Не продан'
    : isSoldCompletedAuction
      ? `Последняя: ${formatPrice(auction.startPrice)}`
      : formatPrice(auction.startPrice);

  return (
    <article 
      className={`auction-card ${isFutureAuction ? 'auction-card--future' : ''}`}
      data-auction-id={auction.id} 
      onClick={handleCardClick}
      style={{ cursor: 'pointer' }}
    >
      {showTimer && (
        <div className="auction-card__timer">
          <span className="auction-card__timer-text">
            {isActiveAuctionNow
              ? formatRemainingTime(Math.max(0, remainingTime))
              : `Старт через: ${formatRemainingTime(Math.max(0, remainingTime))}`}
          </span>
        </div>
      )}
      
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
        <div className={`auction-card__price ${isUnsoldCompletedAuction ? 'auction-card__price--unsold' : ''}`}>
          {priceText}
        </div>
      </div>
    </article>
  );
};

export default AuctionCard;