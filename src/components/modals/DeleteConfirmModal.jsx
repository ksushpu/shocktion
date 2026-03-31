import React from 'react';

const DeleteConfirmModal = ({ isOpen, onClose, onConfirm }) => {
  if (!isOpen) return null;

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div 
      className="modal-overlay" 
      id="deleteConfirmModalOverlay" 
      onClick={handleOverlayClick}
    >
      <div className="modal modal--delete-confirm">
        <h2 className="modal--delete-confirm__title">Вы хотите удалить лот?</h2>
        <div className="modal--delete-confirm__actions">
          <button 
            type="button" 
            className="btn btn-outline" 
            id="deleteConfirmNoBtn" 
            onClick={onClose}
          >
            Нет
          </button>
          <button 
            type="button" 
            className="btn btn-primary" 
            id="deleteConfirmYesBtn" 
            onClick={onConfirm}
          >
            Да
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteConfirmModal;