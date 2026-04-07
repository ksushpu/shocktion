import React, { useEffect, useState } from 'react';
import { formatRemainingTime } from '../../utils/helpers';

const FutureLotModal = ({ isOpen, onClose, auction }) => {
  const [remainingTime, setRemainingTime] = useState(0);

  useEffect(() => {
    if (!isOpen || !auction?.publishAt) return;

    const updateRemaining = () => {
      setRemainingTime(Math.max(0, auction.publishAt - Date.now()));
    };

    updateRemaining();
    const timer = setInterval(updateRemaining, 1000);
    return () => clearInterval(timer);
  }, [isOpen, auction]);

  if (!isOpen || !auction) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal--auth-required modal--future-lot" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal__close" onClick={onClose}>
          &times;
        </button>
        <div className="auth-required__content">
          <h2 className="auth-required__title">Лот скоро будет опубликован</h2>
          <p className="auth-required__message">
            До публикации лота "{auction.title}" осталось:
          </p>
          <div className="future-lot__timer">{formatRemainingTime(remainingTime)}</div>
        </div>
      </div>
    </div>
  );
};

export default FutureLotModal;
