import React, { useState, useEffect } from 'react';
import { titleRegex } from '../../utils/helpers';
import { CATEGORIES } from '../../utils/constants';

const EditLotModal = ({ isOpen, onClose, auction, onSave, onDelete }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: ''
  });
  const [titleError, setTitleError] = useState('');

  useEffect(() => {
    if (auction) {
      setFormData({
        title: auction.title || '',
        description: auction.description || '',
        category: auction.category || ''
      });
      setTitleError('');
    }
  }, [auction]);

  if (!isOpen || !auction) return null;

  const handleInputChange = (e) => {
    const { id, value } = e.target;
    
    if (id === 'editLotTitle') {
      setFormData(prev => ({ ...prev, title: value }));
      setTitleError('');
    } else if (id === 'editLotDescription') {
      setFormData(prev => ({ ...prev, description: value }));
    } else if (id === 'editLotCategory') {
      setFormData(prev => ({ ...prev, category: value }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.title) {
      setTitleError("Название не может быть пустым.");
      return;
    }
    if (!titleRegex.test(formData.title)) {
      setTitleError("Название не должно содержать символов, кроме цифр и тире!");
      return;
    }

    onSave(auction.id, {
      title: formData.title,
      description: formData.description,
      category: formData.category
    });
    onClose();
  };

  const handleDelete = () => {
    onDelete(auction.id);
  };

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className="modal-overlay" id="editLotModalOverlay" onClick={handleOverlayClick}>
      <div className="modal modal--edit-lot" id="editLotModal" onClick={e => e.stopPropagation()}>
        <button type="button" className="modal__close" id="editLotClose" onClick={onClose}>&times;</button>
        <div className="edit-lot__layout">
          <div className="edit-lot__image-wrap">
            <img id="editLotImage" className="edit-lot__image" src={auction.imageUrl || ""} alt={auction.title} />
          </div>
          <form className="edit-lot__form" id="editLotForm" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label className="form-label" htmlFor="editLotTitle">Название:</label>
              <input
                id="editLotTitle"
                className="form-input"
                type="text"
                maxLength="80"
                autoComplete="off"
                required
                value={formData.title}
                onChange={handleInputChange}
              />
              {titleError && <p id="editLotTitleError" className="form-error">{titleError}</p>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="editLotDescription">Краткое описание:</label>
              <textarea
                id="editLotDescription"
                className="form-input form-textarea"
                rows="4"
                maxLength="300"
                value={formData.description}
                onChange={handleInputChange}
              ></textarea>
            </div>

            <div className="form-field edit-lot__category-row">
              <label className="form-label" htmlFor="editLotCategory">Категория:</label>
              <select
                id="editLotCategory"
                className="form-input edit-lot__select"
                value={formData.category}
                onChange={handleInputChange}
              >
                <option value="">Выберите категорию</option>
                {CATEGORIES.map(cat => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </select>
            </div>

            <div className="form-field edit-lot__author-row">
              <label className="form-label">Автор:</label>
              <div className="edit-lot__author" id="editLotAuthor">
                {auction.createdBy || "Неизвестен"}
              </div>
            </div>

            <div className="edit-lot__actions">
              <button type="submit" className="btn btn-outline">Сохранить лот</button>
              <button
                type="button"
                className="btn btn-primary orange-primary-btn"
                id="editLotDeleteBtn"
                onClick={handleDelete}
              >
                Удалить лот
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditLotModal;