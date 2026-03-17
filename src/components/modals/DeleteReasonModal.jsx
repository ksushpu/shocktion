import React, { useState, useEffect } from 'react';

const DeleteReasonModal = ({ isOpen, onClose, onSubmit }) => {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setReason('');
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = () => {
    if (!reason.trim()) {
      setError("Причина не может быть пустой.");
      return;
    }
    onSubmit(reason);
  };

  return (
    <div className="modal-overlay" id="deleteReasonModalOverlay" onClick={onClose}>
      <div className="modal modal--delete-reason" onClick={e => e.stopPropagation()}>
        <button type="button" className="modal__close" id="deleteReasonClose" onClick={onClose}>&times;</button>
        <h2 className="modal--delete-reason__title">Опишите причину:</h2>
        <textarea
          id="deleteReasonInput"
          className="form-input form-textarea modal--delete-reason__textarea"
          rows="6"
          placeholder="Введите причину удаления лота..."
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            setError('');
          }}
        ></textarea>
        {error && <p id="deleteReasonError" className="form-error">{error}</p>}
        <div className="modal--delete-reason__actions">
          <button type="button" className="btn btn-outline" id="deleteReasonCancelBtn" onClick={onClose}>
            Отмена
          </button>
          <button type="button" className="btn btn-primary" id="deleteReasonSubmitBtn" onClick={handleSubmit}>
            Отправить
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteReasonModal;