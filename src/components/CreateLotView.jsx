import React, { useState, useRef } from 'react';
import { titleRegex } from '../utils/helpers';

const CreateLotView = ({ onCreateLot, onCancel }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    startPrice: ''
  });
  
  const [errors, setErrors] = useState({
    title: '',
    description: '',
    price: '',
    image: ''
  });

  const [imagePreview, setImagePreview] = useState(null);
  const fileInputRef = useRef(null);

  const handleInputChange = (e) => {
    const { id, value } = e.target;
    
    if (id === 'lotTitleInput') {
      setFormData(prev => ({ ...prev, title: value }));
    } else if (id === 'lotDescriptionInput') {
      setFormData(prev => ({ ...prev, description: value }));
    } else if (id === 'lotPriceInput') {
      // Только цифры для цены
      const numericValue = value.replace(/\D/g, '');
      setFormData(prev => ({ ...prev, startPrice: numericValue }));
      e.target.value = numericValue; // Обновляем отображаемое значение
    }
    
    // Очищаем ошибки
    setErrors(prev => ({ ...prev, title: '', description: '', price: '' }));
  };

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setImagePreview(event.target.result);
      setErrors(prev => ({ ...prev, image: '' }));
    };
    reader.readAsDataURL(file);
  };

  // Функция для проверки, состоит ли строка только из пробелов
  const isOnlyWhitespace = (str) => {
    return str.trim().length === 0;
  };

  // Функция для проверки, начинается ли строка с пробела
  const startsWithWhitespace = (str) => {
    return str.length > 0 && str[0] === ' ';
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const newErrors = {
      title: '',
      description: '',
      price: '',
      image: ''
    };

    let hasError = false;

    // Валидация названия
    if (!formData.title) {
      newErrors.title = "Название не может быть пустым.";
      hasError = true;
    } else if (isOnlyWhitespace(formData.title)) {
      newErrors.title = "Название не может состоять только из пробелов.";
      hasError = true;
    } else if (startsWithWhitespace(formData.title)) {
      newErrors.title = "Название не может начинаться с пробела.";
      hasError = true;
    } else if (!titleRegex.test(formData.title)) {
      newErrors.title = "Название должно содержать только буквы, цифры, пробелы, дефис и тире!";
      hasError = true;
    }

    // Валидация описания
    if (!formData.description) {
      newErrors.description = "Описание не может быть пустым.";
      hasError = true;
    } else if (isOnlyWhitespace(formData.description)) {
      newErrors.description = "Описание не может состоять только из пробелов.";
      hasError = true;
    } else if (startsWithWhitespace(formData.description)) {
      newErrors.description = "Описание не может начинаться с пробела.";
      hasError = true;
    }

    // Валидация цены
    const price = Number(formData.startPrice);
    if (!formData.startPrice) {
      newErrors.price = "Введите начальную стоимость.";
      hasError = true;
    } else if (!Number.isFinite(price) || price <= 0) {
      newErrors.price = "Сумма должна быть больше 0!";
      hasError = true;
    }

    // Валидация изображения
    if (!imagePreview) {
      newErrors.image = "Фотография обязательна.";
      hasError = true;
    }

    setErrors(newErrors);

    if (!hasError) {
      onCreateLot({
        title: formData.title.trim(), // Обрезаем пробелы в начале и конце
        description: formData.description.trim(), // Обрезаем пробелы в начале и конце
        startPrice: price,
        imageUrl: imagePreview
      });
    }
  };

  const resetImagePreview = () => {
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <section className="view view-create-lot" id="createLotView">
      <div className="create-lot-card">
        <div className="create-lot-card__image-area">
          <div className="image-preview-wrapper">
            {!imagePreview ? (
              <div id="lotImagePlaceholder" className="image-placeholder">
                <span className="image-placeholder__text">Предпросмотр изображения</span>
              </div>
            ) : (
              <img 
                id="lotImagePreview" 
                className="image-preview" 
                src={imagePreview} 
                alt="Предпросмотр изображения" 
              />
            )}
          </div>

          <button 
            type="button" 
            className="btn btn-outline create-lot-card__image-button" 
            id="chooseImageBtn"
            onClick={() => fileInputRef.current?.click()}
          >
            Выбрать изображение
          </button>
          
          <input 
            type="file" 
            id="lotImageInput" 
            accept="image/*" 
            className="visually-hidden" 
            ref={fileInputRef}
            onChange={handleImageSelect}
          />
          
          {errors.image && <p id="lotImageError" className="form-error">{errors.image}</p>}
        </div>

        <form className="create-lot-card__form" id="createLotForm" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label className="form-label" htmlFor="lotTitleInput">Введите название:</label>
            <input
              id="lotTitleInput"
              className="form-input"
              type="text"
              maxLength="80"
              autoComplete="off"
              required
              value={formData.title}
              onChange={handleInputChange}
              placeholder="Например: iPhone 13 Pro Max"
            />
            {errors.title && <p id="lotTitleError" className="form-error">{errors.title}</p>}
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="lotDescriptionInput">Введите краткое описание:</label>
            <textarea
              id="lotDescriptionInput"
              className="form-input form-textarea"
              rows="4"
              maxLength="300"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Опишите ваш товар..."
            ></textarea>
            {errors.description && <p id="lotDescriptionError" className="form-error">{errors.description}</p>}
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="lotPriceInput">Введите начальную стоимость:</label>
            <input
              id="lotPriceInput"
              className="form-input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              required
              value={formData.startPrice}
              onChange={handleInputChange}
              placeholder="Например: 1000"
            />
            {errors.price && <p id="lotPriceError" className="form-error">{errors.price}</p>}
          </div>

          <div className="create-lot-card__actions">
            <div className="create-lot-card__actions-group">
              <button type="button" className="btn btn-link" id="cancelCreateLotBtn" onClick={onCancel}>
                Отмена
              </button>
              <button type="submit" className="btn btn-primary create-lot-card__submit">
                Создать лот
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
};

export default CreateLotView;