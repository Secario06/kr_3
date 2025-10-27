// Form validation functionality with enhanced accessibility

class FormValidator {
    constructor() {
        this.forms = document.querySelectorAll('form');
        this.liveRegion = null;
        this.init();
    }

    init() {
        this.createLiveRegion();
        this.setupForms();
        this.setupGlobalEventListeners();
    }

    createLiveRegion() {
        this.liveRegion = document.createElement('div');
        this.liveRegion.id = 'form-validation-live-region';
        this.liveRegion.className = 'sr-only';
        this.liveRegion.setAttribute('aria-live', 'polite');
        this.liveRegion.setAttribute('aria-atomic', 'true');
        document.body.appendChild(this.liveRegion);
    }

    setupForms() {
        this.forms.forEach(form => {
            // Prevent default submission for demo (remove in production)
            form.setAttribute('novalidate', 'true');
            
            // Form submission
            form.addEventListener('submit', (e) => this.handleSubmit(e));
            
            // Real-time validation with accessibility
            const inputs = form.querySelectorAll('input, textarea, select');
            inputs.forEach(input => {
                // Blur validation
                input.addEventListener('blur', () => this.validateField(input));
                
                // Input validation with debouncing
                input.addEventListener('input', () => {
                    this.clearFieldError(input);
                    this.debouncedValidateField(input);
                });
                
                // Keyboard instructions for specific field types
                this.addFieldInstructions(input);
                
                // Focus management
                input.addEventListener('focus', () => {
                    input.classList.add('field-focused');
                    this.announceFieldInstructions(input);
                });
                
                input.addEventListener('blur', () => {
                    input.classList.remove('field-focused');
                });
            });
            
            // Enhanced reset functionality
            const resetButton = form.querySelector('button[type="reset"]');
            if (resetButton) {
                resetButton.addEventListener('click', () => {
                    setTimeout(() => {
                        this.clearAllFieldErrors(form);
                        this.announceToScreenReader('Форма очищена. Все поля сброшены.');
                    }, 100);
                });
            }
        });
    }

    setupGlobalEventListeners() {
        // Handle form submissions from other sources
        document.addEventListener('form:validate', (e) => {
            if (e.detail && e.detail.formId) {
                const form = document.getElementById(e.detail.formId);
                if (form) {
                    this.validateForm(form);
                }
            }
        });
    }

    addFieldInstructions(input) {
        const instructions = document.createElement('div');
        instructions.className = 'sr-only';
        instructions.id = `${input.id}-keyboard-instructions`;
        
        let instructionText = '';
        
        switch (input.type) {
            case 'email':
                instructionText = 'Введите email адрес в формате example@mail.ru';
                break;
            case 'tel':
                instructionText = 'Введите номер телефона в международном формате, например +7 999 123-45-67';
                break;
            case 'date':
                instructionText = 'Используйте клавиши стрелок для выбора даты или введите в формате ГГГГ-ММ-ДД';
                break;
            case 'url':
                instructionText = 'Введите полный URL адрес, начиная с http:// или https://';
                break;
            default:
                if (input.tagName === 'TEXTAREA') {
                    instructionText = 'Для переноса строки используйте Enter';
                }
                break;
        }
        
        if (instructionText) {
            instructions.textContent = instructionText;
            input.setAttribute('aria-describedby', 
                `${input.getAttribute('aria-describedby') || ''} ${input.id}-keyboard-instructions`.trim());
            input.parentNode.appendChild(instructions);
        }
    }

    announceFieldInstructions(input) {
        const instructions = document.getElementById(`${input.id}-keyboard-instructions`);
        if (instructions) {
            this.announceToScreenReader(instructions.textContent);
        }
    }

    debouncedValidateField = this.debounce((field) => {
        if (field.value.trim() !== '') {
            this.validateField(field);
        }
    }, 500);

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    validateField(field) {
        const value = field.value.trim();
        let isValid = true;
        let errorMessage = '';
        
        // Required field validation
        if (field.hasAttribute('required') && !value) {
            errorMessage = this.getRequiredMessage(field);
            isValid = false;
        }

        // Email validation
        if (field.type === 'email' && value && isValid) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(value)) {
                errorMessage = 'Введите корректный email адрес в формате example@mail.ru';
                isValid = false;
            }
        }

        // Phone validation
        if (field.type === 'tel' && value && isValid) {
            const phoneRegex = /^[\d\s\-\+\(\)]+$/;
            const digitsOnly = value.replace(/\D/g, '');
            if (!phoneRegex.test(value) || digitsOnly.length < 10) {
                errorMessage = 'Введите корректный номер телефона, минимум 10 цифр';
                isValid = false;
            }
        }

        // URL validation
        if (field.type === 'url' && value && isValid) {
            try {
                new URL(value);
            } catch {
                errorMessage = 'Введите корректный URL адрес (например: https://example.com)';
                isValid = false;
            }
        }

        // Date validation
        if (field.type === 'date' && value && isValid) {
            const selectedDate = new Date(value);
            const today = new Date();
            if (selectedDate > today) {
                errorMessage = 'Дата не может быть в будущем';
                isValid = false;
            }
        }

        // Custom validation based on pattern
        if (field.hasAttribute('pattern') && value && isValid) {
            const pattern = new RegExp(field.getAttribute('pattern'));
            if (!pattern.test(value)) {
                errorMessage = field.getAttribute('data-pattern-error') || 'Значение не соответствует требуемому формату';
                isValid = false;
            }
        }

        // Min/max length validation
        if (field.hasAttribute('minlength') && value.length < parseInt(field.getAttribute('minlength'))) {
            errorMessage = `Минимальная длина: ${field.getAttribute('minlength')} символов`;
            isValid = false;
        }

        if (field.hasAttribute('maxlength') && value.length > parseInt(field.getAttribute('maxlength'))) {
            errorMessage = `Максимальная длина: ${field.getAttribute('maxlength')} символов`;
            isValid = false;
        }

        if (!isValid) {
            this.showFieldError(field, errorMessage);
        } else {
            this.clearFieldError(field);
            if (value) {
                this.showFieldSuccess(field);
            }
        }

        return isValid;
    }

    getRequiredMessage(field) {
        const label = field.labels?.[0];
        const fieldName = label ? label.textContent.replace('*', '').trim() : 'Это поле';
        return `${fieldName} обязательно для заполнения`;
    }

    showFieldError(field, message) {
        this.clearFieldError(field);
        
        // Visual error state
        field.classList.add('is-invalid');
        field.classList.remove('is-valid');
        field.setAttribute('aria-invalid', 'true');
        
        // Create error message element
        const errorElement = document.createElement('div');
        errorElement.className = 'invalid-feedback';
        errorElement.id = `${field.id}-error`;
        errorElement.textContent = message;
        errorElement.setAttribute('role', 'alert');
        errorElement.setAttribute('aria-live', 'polite');
        
        // Update aria-describedby to include error message
        const describedBy = field.getAttribute('aria-describedby') || '';
        const newDescribedBy = describedBy.split(' ')
            .filter(id => !id.includes('-error'))
            .concat(`${field.id}-error`)
            .join(' ');
        
        field.setAttribute('aria-describedby', newDescribedBy);
        field.parentNode.appendChild(errorElement);
        
        // Announce error to screen readers
        this.announceToScreenReader(`Ошибка в поле: ${message}`);
    }

    showFieldSuccess(field) {
        field.classList.remove('is-invalid');
        field.classList.add('is-valid');
        field.setAttribute('aria-invalid', 'false');
    }

    clearFieldError(field) {
        field.classList.remove('is-invalid');
        field.setAttribute('aria-invalid', 'false');
        
        const existingError = field.parentNode.querySelector('.invalid-feedback');
        if (existingError) {
            existingError.remove();
        }
        
        // Remove error from aria-describedby
        const describedBy = field.getAttribute('aria-describedby') || '';
        const newDescribedBy = describedBy.split(' ')
            .filter(id => !id.includes('-error'))
            .join(' ')
            .trim();
        
        if (newDescribedBy) {
            field.setAttribute('aria-describedby', newDescribedBy);
        } else {
            field.removeAttribute('aria-describedby');
        }
    }

    clearAllFieldErrors(form) {
        const inputs = form.querySelectorAll('input, textarea, select');
        inputs.forEach(input => {
            this.clearFieldError(input);
            input.classList.remove('is-valid');
        });
    }

    handleSubmit(event) {
        event.preventDefault();
        const form = event.target;
        
        this.validateForm(form);
    }

    validateForm(form) {
        const inputs = form.querySelectorAll('input, textarea, select');
        let isValid = true;
        let firstInvalidField = null;
        let errorCount = 0;

        // Validate all fields
        inputs.forEach(input => {
            if (!this.validateField(input)) {
                isValid = false;
                errorCount++;
                if (!firstInvalidField) {
                    firstInvalidField = input;
                }
            }
        });

        if (isValid) {
            this.showSuccessMessage(form);
        } else {
            this.showErrorMessage(`Обнаружено ${errorCount} ошибок в форме. Пожалуйста, исправьте их.`);
            if (firstInvalidField) {
                firstInvalidField.focus();
            }
        }

        return isValid;
    }

    showSuccessMessage(form) {
        const submitButton = form.querySelector('button[type="submit"]');
        const originalText = submitButton.innerHTML;
        const originalLabel = submitButton.getAttribute('aria-label') || 'Отправить форму';
        
        // Update button state
        submitButton.innerHTML = '<i class="bi bi-check-circle me-2" aria-hidden="true"></i>Отправлено!';
        submitButton.setAttribute('aria-label', 'Форма успешно отправлена');
        submitButton.disabled = true;
        
        // Announce success to screen readers
        this.announceToScreenReader('Форма успешно отправлена! Спасибо за ваше сообщение.');
        
        // Simulate form processing
        setTimeout(() => {
            submitButton.innerHTML = originalText;
            submitButton.setAttribute('aria-label', originalLabel);
            submitButton.disabled = false;
            
            // Show success toast
            this.showToast('Сообщение успешно отправлено! Я свяжусь с вами в ближайшее время.', 'success');
            
            // Reset form after success
            form.reset();
            this.clearAllFieldErrors(form);
            
        }, 2000);
    }

    showErrorMessage(message) {
        this.showToast(message, 'error');
        this.announceToScreenReader(`Ошибка отправки формы: ${message}`);
    }

    showToast(message, type) {
        const toastId = `toast-${Date.now()}`;
        const toast = document.createElement('div');
        toast.id = toastId;
        toast.className = `toast align-items-center text-bg-${type === 'error' ? 'danger' : 'success'} border-0`;
        toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
        toast.setAttribute('aria-live', 'assertive');
        toast.setAttribute('aria-atomic', 'true');
        
        const icon = type === 'error' ? 'exclamation-triangle' : 'check-circle';
        
        toast.innerHTML = `
            <div class="d-flex">
                <div class="toast-body">
                    <i class="bi bi-${icon} me-2" aria-hidden="true"></i>
                    ${message}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto focus-indicator" 
                        data-bs-dismiss="toast" aria-label="Закрыть уведомление"></button>
            </div>
        `;

        const container = document.getElementById('toastContainer') || this.createToastContainer();
        container.appendChild(toast);

        const bsToast = new bootstrap.Toast(toast, {
            autohide: true,
            delay: 5000
        });
        
        bsToast.show();

        toast.addEventListener('hidden.bs.toast', () => {
            toast.remove();
        });
    }

    createToastContainer() {
        const container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container position-fixed top-0 end-0 p-3';
        container.style.zIndex = '9999';
        document.body.appendChild(container);
        return container;
    }

    announceToScreenReader(message) {
        if (this.liveRegion) {
            this.liveRegion.textContent = '';
            setTimeout(() => {
                this.liveRegion.textContent = message;
            }, 100);
        }
    }

    // Public method to validate specific form
    validateFormById(formId) {
        const form = document.getElementById(formId);
        if (form) {
            return this.validateForm(form);
        }
        return false;
    }

    // Public method to reset form validation
    resetFormValidation(formId) {
        const form = document.getElementById(formId);
        if (form) {
            this.clearAllFieldErrors(form);
            return true;
        }
        return false;
    }

    // Cleanup method
    destroy() {
        this.forms.forEach(form => {
            form.removeEventListener('submit', this.handleSubmit);
        });
        
        if (this.liveRegion) {
            this.liveRegion.remove();
        }
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Check if we're on a page with forms
    if (document.querySelector('form')) {
        window.formValidator = new FormValidator();
        console.log('Form validator initialized with accessibility support');
    }
});

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FormValidator;
}