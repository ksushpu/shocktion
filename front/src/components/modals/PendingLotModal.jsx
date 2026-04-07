import React, { useState, useEffect } from 'react';
import { formatPrice, titleRegex } from '../../utils/helpers';
import { CATEGORIES } from '../../utils/constants';

const PendingLotModal = ({ isOpen, onClose, auction, onApprove, onReject, onMarkHandled }) => {
  const [selectedCategory, setSelectedCategory] = useState('');
  const [editedTitle, setEditedTitle] = useState('');
  const [editedDescription, setEditedDescription] = useState('');
  const [publishDate, setPublishDate] = useState('');
  const [publishTime, setPublishTime] = useState('');
  const [titleError, setTitleError] = useState('');
  const [publishError, setPublishError] = useState('');
  const [minPublishDate, setMinPublishDate] = useState('');
  const [minPublishTime, setMinPublishTime] = useState('');

  const getMinPublishMsk = () => {
    const minTimestamp = Date.now() + 60 * 1000;
    const mskDate = new Date(minTimestamp + 3 * 60 * 60 * 1000);
    const iso = mskDate.toISOString();
    return {
      date: iso.slice(0, 10),
      time: iso.slice(11, 16)
    };
  };

  useEffect(() => {
    if (auction) {
      setEditedTitle(auction.title || '');
      setEditedDescription(auction.description || '');
    }

    if (isOpen) {
      const updateMinDateTime = () => {
        const nextMin = getMinPublishMsk();
        setMinPublishDate(nextMin.date);
        setMinPublishTime(nextMin.time);
      };

      updateMinDateTime();
      const timer = setInterval(updateMinDateTime, 10000);
      return () => clearInterval(timer);
    }

    if (!isOpen) {
      setSelectedCategory('');
      setEditedTitle('');
      setEditedDescription('');
      setPublishDate('');
      setPublishTime('');
      setTitleError('');
      setPublishError('');
    }
  }, [isOpen, auction]);

  if (!isOpen) return null;
  
  if (!auction) {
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

  const isCancelledByUser = auction.moderationStatus === 'cancelled_by_user';

  const handleApprove = () => {
    // валидация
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
    if (!publishDate || !publishTime) {
      setPublishError("Укажите дату и время публикации по Москве.");
      return;
    }

    const [year, month, day] = publishDate.split('-').map(Number);
    const [hours, minutes] = publishTime.split(':').map(Number);
    const publishAtMsk = Date.UTC(year, month - 1, day, hours - 3, minutes, 0, 0);

    const minAllowedPublishAt = Date.now() + 60 * 1000;
    if (!Number.isFinite(publishAtMsk) || publishAtMsk < minAllowedPublishAt) {
      setPublishError("Время публикации должно быть минимум на 1 минуту позже текущего времени (МСК).");
      return;
    }

    // Создаем обновленный объект лота с отредактированными данными
    const updatedAuction = {
      ...auction,
      title: editedTitle,
      description: editedDescription
    };

    onApprove(updatedAuction, selectedCategory, publishAtMsk);
  };

  const handleReject = () => {
    onReject(auction.id);
  };

  const handleMarkHandled = () => {
    const handled = onMarkHandled?.(auction.id);
    if (!handled) {
      alert('Не удалось обработать заявку.');
      return;
    }
    onClose();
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

            <div className="form-field pending-lot__schedule-row">
              <label className="form-label">
                Дата и время публикации (МСК) <span className="required-star">*</span>:
              </label>
              <div className="pending-lot__schedule-inputs">
                <input
                  id="pendingLotPublishDate"
                  className="form-input"
                  type="date"
                  value={publishDate}
                  min={minPublishDate}
                  onChange={(e) => {
                    const nextDate = e.target.value;
                    setPublishDate(nextDate);
                    if (nextDate === minPublishDate && publishTime && publishTime < minPublishTime) {
                      setPublishTime(minPublishTime);
                    }
                    setPublishError('');
                  }}
                />
                <input
                  id="pendingLotPublishTime"
                  className="form-input"
                  type="time"
                  value={publishTime}
                  min={publishDate === minPublishDate ? minPublishTime : "00:00"}
                  onChange={(e) => {
                    setPublishTime(e.target.value);
                    setPublishError('');
                  }}
                />
              </div>
              {publishError && <p className="form-error">{publishError}</p>}
            </div>

            <div className="form-field pending-lot__author-row">
              <label className="form-label">Автор:</label>
              <div className="pending-lot__author" id="pendingLotCreatedBy">
                {auction.createdBy || "Неизвестен"}
              </div>
            </div>

            {isCancelledByUser ? (
              <div className="pending-lot__actions">
                <p className="form-error">Пользователь отменил заявку.</p>
                <button
                  type="button"
                  className="btn btn-primary pending-lot__approve-btn"
                  onClick={handleMarkHandled}
                >
                  Ок
                </button>
              </div>
            ) : (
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
                  disabled={!selectedCategory || !publishDate || !publishTime}
                  onClick={handleApprove}
                >
                  Опубликовать лот
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};

export default PendingLotModal;