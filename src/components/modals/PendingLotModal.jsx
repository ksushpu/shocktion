import React, { useState, useEffect } from 'react';
import { formatPrice, titleRegex } from '../../utils/helpers';
import { CATEGORIES } from '../../utils/constants';

const PendingLotModal = ({ isOpen, onClose, auction, onApprove, onReject }) => {
  const [selectedCategory, setSelectedCategory] = useState('');
  const [editedTitle, setEditedTitle] = useState('');
  const [editedDescription, setEditedDescription] = useState('');
  const [titleError, setTitleError] = useState('');

  useEffect(() => {
    console.log('PendingLotModal received auction:', auction);
    if (auction) {
      setEditedTitle(auction.title || '');
      setEditedDescription(auction.description || '');
    }
    if (!isOpen) {
      setSelectedCategory('');
      setEditedTitle('');
      setEditedDescription('');
      setTitleError('');
    }
  }, [isOpen, auction]);

  if (!isOpen) return null;
  
  if (!auction) {
    console.log('No auction data in PendingLotModal');
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal modal--pending-lot">
          <button type="button" className="modal__close" onClick={onClose}>&times;</button>
          <div className="pending-lot__content">
            <p>Лот не найден</p>
          </div>
        </div>
      </div>
    );
  }

  const handleApprove = () => {
    // Валидация названия
    if (!editedTitle.trim()) {
      setTitleError("Название не может быть пустым.");
      return;
    }
    if (!titleRegex.test(editedTitle)) {
      setTitleError("Название не должно содержать символов, кроме цифр и тире!");
      return;
    }

    if (!selectedCategory) {
      alert("Пожалуйста, выберите категорию для лота");
      return;
    }

    // Создаем обновленный объект лота с отредактированными данными
    const updatedAuction = {
      ...auction,
      title: editedTitle,
      description: editedDescription
    };

    onApprove(updatedAuction, selectedCategory);
  };

  const handleReject = () => {
    onReject(auction.id);
  };

  const handleTitleChange = (e) => {
    setEditedTitle(e.target.value);
    setTitleError('');
  };

  const handleDescriptionChange = (e) => {
    setEditedDescription(e.target.value);
  };

  return (
    <div className="modal-overlay" id="pendingLotModalOverlay" onClick={onClose}>
      <div className="modal modal--pending-lot" id="pendingLotModal" onClick={e => e.stopPropagation()}>
        <button type="button" className="modal__close" id="pendingLotModalClose" onClick={onClose}>&times;</button>
        <div className="pending-lot__layout">
          <div className="pending-lot__image-wrap">
            <img 
              id="pendingLotImage" 
              className="pending-lot__image" 
              src={auction.imageUrl || ""} 
              alt={auction.title} 
            />
          </div>
          <form className="pending-lot__form" id="pendingLotForm" noValidate>
            <div className="form-field">
              <label className="form-label" htmlFor="pendingLotTitle">
                Название <span className="required-star">*</span>:
              </label>
              <input
                id="pendingLotTitle"
                className="form-input"
                type="text"
                maxLength="80"
                autoComplete="off"
                value={editedTitle}
                onChange={handleTitleChange}
              />
              {titleError && <p className="form-error">{titleError}</p>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="pendingLotDescription">
                Краткое описание:
              </label>
              <textarea
                id="pendingLotDescription"
                className="form-input form-textarea"
                rows="4"
                maxLength="300"
                value={editedDescription}
                onChange={handleDescriptionChange}
              ></textarea>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="pendingLotPrice">
                Начальная цена:
              </label>
              <input
                id="pendingLotPrice"
                className="form-input"
                type="text"
                readOnly
                value={formatPrice(auction.startPrice)}
              />
              {/* Подсказка удалена */}
            </div>

            <div className="form-field pending-lot__category-row">
              <label className="form-label" htmlFor="pendingLotCategory">
                Категория <span className="required-star">*</span>:
              </label>
              <select
                id="pendingLotCategory"
                className="form-input pending-lot__select"
                required
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="">Выберите категорию</option>
                {CATEGORIES.map(cat => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </select>
            </div>

            <div className="form-field pending-lot__author-row">
              <label className="form-label">Автор:</label>
              <div className="pending-lot__author" id="pendingLotCreatedBy">
                {auction.createdBy || "Неизвестен"}
              </div>
            </div>

            <div className="pending-lot__actions">
              <button
                type="button"
                className="btn btn-outline pending-lot__reject-btn"
                id="pendingLotDeleteBtn"
                onClick={handleReject}
              >
                Отклонить лот
              </button>
              <button
                type="button"
                className="btn btn-primary pending-lot__approve-btn"
                id="pendingLotApproveBtn"
                disabled={!selectedCategory}
                onClick={handleApprove}
              >
                Опубликовать лот
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PendingLotModal;