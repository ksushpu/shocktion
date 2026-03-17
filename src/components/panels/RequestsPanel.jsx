import React from 'react';
import { formatPrice } from '../../utils/helpers';

const RequestsPanel = ({ pendingAuctions, onSelectAuction, onClose }) => {
  const handleItemClick = (auctionId) => {
    console.log('Request item clicked:', auctionId); // Для отладки
    if (onSelectAuction) {
      onSelectAuction(auctionId);
    }
  };

  return (
    <div className="notifications-panel requests-panel" id="requestsPanel">
      <div className="panel__header">
        <h3>Заявки на модерацию</h3>
        <button 
          className="panel__close" 
          id="requestsPanelClose"
          onClick={onClose}
        >
          &times;
        </button>
      </div>
      <div className="panel__content" id="requestsList">
        {pendingAuctions.length === 0 ? (
          <div className="panel__empty">Нет заявок на модерацию</div>
        ) : (
          pendingAuctions.map(auction => (
            <div
              key={auction.id}
              className="request-item"
              data-auction-id={auction.id}
              onClick={() => handleItemClick(auction.id)}
            >
              <div className="request-item__title">📋 {auction.title}</div>
              <div className="request-item__author">Автор: {auction.createdBy}</div>
              <div className="request-item__price">{formatPrice(auction.startPrice)}</div>
              <div className="request-item__time">{new Date(auction.createdAt).toLocaleString()}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default RequestsPanel;