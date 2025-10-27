// Modal management for projects with enhanced accessibility

class ProjectModal {
    constructor() {
        this.modals = document.querySelectorAll('.project-modal, .modal');
        this.currentModal = null;
        this.previousFocusElement = null;
        this.init();
    }

    init() {
        this.setupProjectCards();
        this.setupModalEvents();
        this.setupKeyboardNavigation();
    }

    setupProjectCards() {
        // Add click handlers for project cards
        document.querySelectorAll('.project-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (!e.target.closest('a') && !e.target.closest('button')) {
                    this.openProjectModal(card);
                }
            });

            // Keyboard support for cards
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    this.openProjectModal(card);
                }
            });

            // Enhanced focus management for cards
            card.addEventListener('focus', () => {
                card.classList.add('card-focused');
            });

            card.addEventListener('blur', () => {
                card.classList.remove('card-focused');
            });
        });
    }

    setupModalEvents() {
        // Handle modal show/hide events for accessibility
        this.modals.forEach(modal => {
            modal.addEventListener('show.bs.modal', () => {
                this.handleModalShow(modal);
            });
            
            modal.addEventListener('shown.bs.modal', () => {
                this.handleModalShown(modal);
            });
            
            modal.addEventListener('hide.bs.modal', () => {
                this.handleModalHide(modal);
            });
            
            modal.addEventListener('hidden.bs.modal', () => {
                this.handleModalHidden(modal);
            });

            // Close modal on backdrop click with escape key support
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeModal(modal);
                }
            });
        });
    }

    setupKeyboardNavigation() {
        // Global keyboard events
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.currentModal) {
                this.closeCurrentModal();
            }
            
            // Trap focus within modal when open
            if ((e.key === 'Tab') && this.currentModal) {
                this.trapFocus(e);
            }
        });
    }

    openProjectModal(card) {
        const modalButton = card.querySelector('button[data-bs-toggle="modal"]');
        if (modalButton) {
            const modalId = modalButton.dataset.bsTarget;
            if (modalId) {
                const modalElement = document.querySelector(modalId);
                if (modalElement) {
                    // Store which card opened the modal for focus management
                    this.previousFocusElement = card;
                    
                    const modal = new bootstrap.Modal(modalElement);
                    modal.show();
                    
                    // Announce modal opening to screen readers
                    this.announceToScreenReader('Открыто модальное окно с деталями проекта');
                }
            }
        }
    }

    handleModalShow(modal) {
        this.currentModal = modal;
        
        // Hide background content from screen readers
        this.setBackgroundHidden(true);
        
        // Store the element that opened the modal
        if (!this.previousFocusElement) {
            this.previousFocusElement = document.activeElement;
        }
        
        // Add accessible attributes
        modal.setAttribute('aria-modal', 'true');
        modal.removeAttribute('aria-hidden');
        
        console.log('Modal showing:', modal.id);
    }

    handleModalShown(modal) {
        // Set focus to the first focusable element in modal
        const focusElement = this.getFirstFocusableElement(modal);
        if (focusElement) {
            focusElement.focus();
        }
        
        // Announce modal content to screen readers
        const modalTitle = modal.querySelector('.modal-title');
        if (modalTitle) {
            const announcement = `Открыто модальное окно: ${modalTitle.textContent}. Используйте Tab для навигации, Escape для закрытия.`;
            this.announceToScreenReader(announcement);
        }
    }

    handleModalHide(modal) {
        // Prepare for closing
        modal.setAttribute('aria-hidden', 'true');
    }

    handleModalHidden(modal) {
        // Restore background content for screen readers
        this.setBackgroundHidden(false);
        
        // Return focus to the element that opened the modal
        if (this.previousFocusElement) {
            this.previousFocusElement.focus();
            this.previousFocusElement = null;
        }
        
        // Clear current modal reference
        this.currentModal = null;
        
        // Announce modal closing
        this.announceToScreenReader('Модальное окно закрыто');
    }

    closeCurrentModal() {
        if (this.currentModal) {
            const bsModal = bootstrap.Modal.getInstance(this.currentModal);
            if (bsModal) {
                bsModal.hide();
            }
        }
    }

    closeModal(modal) {
        const bsModal = bootstrap.Modal.getInstance(modal);
        if (bsModal) {
            bsModal.hide();
        }
    }

    closeAllModals() {
        this.modals.forEach(modal => {
            const bsModal = bootstrap.Modal.getInstance(modal);
            if (bsModal) {
                bsModal.hide();
            }
        });
    }

    setBackgroundHidden(hidden) {
        const mainContent = document.querySelector('main');
        const header = document.querySelector('header');
        const footer = document.querySelector('footer');
        
        [mainContent, header, footer].forEach(element => {
            if (element) {
                element.inert = hidden;
                element.setAttribute('aria-hidden', hidden);
            }
        });
    }

    trapFocus(event) {
        if (!this.currentModal) return;

        const focusableElements = this.getFocusableElements(this.currentModal);
        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (event.shiftKey) {
            // Shift + Tab
            if (document.activeElement === firstElement) {
                lastElement.focus();
                event.preventDefault();
            }
        } else {
            // Tab
            if (document.activeElement === lastElement) {
                firstElement.focus();
                event.preventDefault();
            }
        }
    }

    getFocusableElements(modal) {
        const focusableSelectors = [
            'button:not([disabled])',
            '[href]:not([disabled])', 
            'input:not([disabled])',
            'select:not([disabled])',
            'textarea:not([disabled])',
            '[tabindex]:not([tabindex="-1"])',
            'video[controls]',
            'audio[controls]',
            '[contenteditable]:not([contenteditable="false"])'
        ].join(', ');

        return Array.from(modal.querySelectorAll(focusableSelectors))
            .filter(element => {
                return element.offsetWidth > 0 || 
                       element.offsetHeight > 0 || 
                       element === document.activeElement;
            })
            .sort((a, b) => {
                const aIndex = parseInt(a.getAttribute('tabindex') || 0);
                const bIndex = parseInt(b.getAttribute('tabindex') || 0);
                return aIndex - bIndex;
            });
    }

    getFirstFocusableElement(modal) {
        const focusableElements = this.getFocusableElements(modal);
        
        // Prefer close button if available
        const closeButton = modal.querySelector('.btn-close');
        if (closeButton) return closeButton;
        
        // Otherwise return first focusable element
        return focusableElements[0] || null;
    }

    announceToScreenReader(message) {
        let liveRegion = document.getElementById('a11y-announcements') || 
                         document.getElementById('modal-live-region');
        
        if (!liveRegion) {
            liveRegion = document.createElement('div');
            liveRegion.id = 'modal-live-region';
            liveRegion.className = 'sr-only';
            liveRegion.setAttribute('aria-live', 'polite');
            liveRegion.setAttribute('aria-atomic', 'true');
            document.body.appendChild(liveRegion);
        }

        // Clear and set new message
        liveRegion.textContent = '';
        setTimeout(() => {
            liveRegion.textContent = message;
        }, 100);
    }

    // Public method to open specific modal by ID
    openModalById(modalId) {
        const modalElement = document.getElementById(modalId);
        if (modalElement) {
            const modal = new bootstrap.Modal(modalElement);
            modal.show();
            return true;
        }
        return false;
    }

    // Public method to check if any modal is open
    isModalOpen() {
        return this.currentModal !== null;
    }

    // Cleanup method
    destroy() {
        document.removeEventListener('keydown', this.handleKeydown);
        this.modals.forEach(modal => {
            modal.removeEventListener('show.bs.modal', this.handleModalShow);
            modal.removeEventListener('hide.bs.modal', this.handleModalHide);
        });
    }
}

// Enhanced modal initialization with error handling
function initializeProjectModals() {
    try {
        // Check if Bootstrap is available
        if (typeof bootstrap === 'undefined' || !bootstrap.Modal) {
            console.warn('Bootstrap Modal not available. Skipping modal initialization.');
            return null;
        }

        // Initialize modal manager
        const modalManager = new ProjectModal();
        
        // Make it globally available for debugging
        window.modalManager = modalManager;
        
        console.log('Project modals initialized with accessibility support');
        return modalManager;
    } catch (error) {
        console.error('Error initializing project modals:', error);
        return null;
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Check if we're on a page with modals
    if (document.querySelector('.modal') || document.querySelector('.project-modal')) {
        setTimeout(() => {
            initializeProjectModals();
        }, 100);
    }
});

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ProjectModal, initializeProjectModals };
}