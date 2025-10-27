// Main JavaScript functionality with enhanced accessibility support

class AccessibilityManager {
    constructor() {
        this.init();
    }

    init() {
        this.setupSkipLinks();
        this.setupFocusManagement();
        this.setupReducedMotion();
        this.setupHighContrast();
        this.enhanceNavigation();
        this.setupPrintSupport();
        this.validateImages();
    }

    setupSkipLinks() {
        // Ensure skip links work properly
        const skipLinks = document.querySelectorAll('.skip-link');
        skipLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const targetId = link.getAttribute('href');
                const target = document.querySelector(targetId);
                
                if (target) {
                    target.setAttribute('tabindex', '-1');
                    target.focus();
                    
                    // Announce to screen readers
                    this.announceToScreenReader(`Переход к ${target.getAttribute('aria-label') || 'целевому разделу'}`);
                }
            });
        });
    }

    setupFocusManagement() {
        // Detect keyboard navigation
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Tab') {
                document.body.classList.add('user-is-tabbing');
                window.removeEventListener('keydown', this.handleFirstTab);
            }
        });

        // Improved focus for custom components
        document.querySelectorAll('.focus-indicator').forEach(element => {
            element.addEventListener('focus', () => {
                element.classList.add('focus-visible');
            });
            
            element.addEventListener('blur', () => {
                element.classList.remove('focus-visible');
            });
        });
    }

    setupReducedMotion() {
        // Respect reduced motion preference
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        
        if (reducedMotion.matches) {
            document.documentElement.style.setProperty('--animation-duration', '0.01ms');
            document.querySelectorAll('[data-animate]').forEach(element => {
                element.style.animation = 'none';
            });
        }
    }

    setupHighContrast() {
        // High contrast mode toggle
        const highContrastToggle = document.createElement('button');
        highContrastToggle.className = 'btn btn-outline-secondary btn-sm position-fixed top-0 start-0 m-3 no-print';
        highContrastToggle.textContent = 'Высокая контрастность';
        highContrastToggle.setAttribute('aria-pressed', 'false');
        highContrastToggle.addEventListener('click', () => {
            document.body.classList.toggle('high-contrast-mode');
            const isPressed = document.body.classList.contains('high-contrast-mode');
            highContrastToggle.setAttribute('aria-pressed', isPressed);
            this.announceToScreenReader(`Режим высокой контрастности ${isPressed ? 'включен' : 'выключен'}`);
        });
        document.body.appendChild(highContrastToggle);
    }

    enhanceNavigation() {
        // Smooth scrolling with accessibility
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', (e) => {
                e.preventDefault();
                const targetId = anchor.getAttribute('href');
                const target = document.querySelector(targetId);
                
                if (target) {
                    const targetPosition = target.getBoundingClientRect().top + window.pageYOffset;
                    const offset = 80;
                    
                    window.scrollTo({
                        top: targetPosition - offset,
                        behavior: 'smooth'
                    });
                    
                    // Focus management for accessibility
                    if (target.hasAttribute('tabindex')) {
                        target.focus();
                    } else {
                        target.setAttribute('tabindex', '-1');
                        target.focus();
                        target.removeAttribute('tabindex');
                    }
                    
                    this.announceToScreenReader(`Переход к разделу: ${target.getAttribute('aria-label') || target.textContent}`);
                }
            });
        });
    }

    setupPrintSupport() {
        // Print functionality
        const printButton = document.createElement('button');
        printButton.className = 'btn btn-outline-primary btn-sm position-fixed top-0 start-0 m-3 mt-5 no-print';
        printButton.textContent = 'Версия для печати';
        printButton.addEventListener('click', () => {
            window.print();
        });
        document.body.appendChild(printButton);

        // Print styles enhancement
        window.addEventListener('beforeprint', () => {
            document.body.classList.add('print-mode');
        });
        
        window.addEventListener('afterprint', () => {
            document.body.classList.remove('print-mode');
        });
    }

    validateImages() {
        // Check images for accessibility
        document.querySelectorAll('img').forEach(img => {
            if (!img.hasAttribute('alt')) {
                console.warn('Image missing alt attribute:', img.src);
                img.setAttribute('alt', 'Декоративное изображение');
            }
            
            // Lazy loading with intersection observer
            if ('loading' in HTMLImageElement.prototype) {
                img.loading = 'lazy';
            }
        });
    }

    announceToScreenReader(message) {
        let liveRegion = document.getElementById('a11y-announcements');
        if (!liveRegion) {
            liveRegion = document.createElement('div');
            liveRegion.id = 'a11y-announcements';
            liveRegion.className = 'sr-only';
            liveRegion.setAttribute('aria-live', 'polite');
            liveRegion.setAttribute('aria-atomic', 'true');
            document.body.appendChild(liveRegion);
        }

        // Clear and announce
        liveRegion.textContent = '';
        setTimeout(() => {
            liveRegion.textContent = message;
        }, 100);
    }
}

// Progress Bar Animation with Accessibility
class ProgressAnimator {
    constructor() {
        this.observer = null;
        this.init();
    }

    init() {
        this.setupIntersectionObserver();
    }

    setupIntersectionObserver() {
        const options = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };

        this.observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    this.animateProgressBar(entry.target);
                    this.observer.unobserve(entry.target);
                }
            });
        }, options);

        // Observe all progress bars
        document.querySelectorAll('.progress-bar').forEach(bar => {
            this.observer.observe(bar);
        });
    }

    animateProgressBar(progressBar) {
        const targetWidth = progressBar.style.width;
        const currentValue = progressBar.getAttribute('aria-valuenow');
        
        progressBar.style.width = '0%';
        
        setTimeout(() => {
            progressBar.style.width = targetWidth;
            
            // Announce completion to screen readers
            if (currentValue) {
                const label = progressBar.parentElement.getAttribute('aria-labelledby');
                const labelElement = label ? document.getElementById(label) : null;
                const progressName = labelElement ? labelElement.textContent : 'Прогресс';
                
                setTimeout(() => {
                    const announcement = `${progressName}: ${currentValue}% завершено`;
                    this.announceToScreenReader(announcement);
                }, 600);
            }
        }, 100);
    }

    announceToScreenReader(message) {
        const liveRegion = document.getElementById('a11y-announcements') || 
                          document.querySelector('[aria-live="polite"]');
        if (liveRegion) {
            liveRegion.textContent = message;
        }
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Initialize accessibility features
    new AccessibilityManager();
    
    // Initialize progress animations
    new ProgressAnimator();

    // Initialize Bootstrap components with accessibility
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    const tooltipList = tooltipTriggerList.map(function(tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl, {
            trigger: 'hover focus'
        });
    });

    // Enhanced external links
    document.querySelectorAll('a[href^="http"]').forEach(link => {
        if (link.hostname !== window.location.hostname) {
            link.setAttribute('rel', 'noopener noreferrer');
            link.setAttribute('target', '_blank');
            
            // Add screen reader text for external links
            const srText = document.createElement('span');
            srText.className = 'sr-only';
            srText.textContent = ' (открывается в новой вкладке)';
            link.appendChild(srText);
        }
    });

    // Language attribute
    document.documentElement.setAttribute('lang', 'ru');

    console.log('Portfolio website initialized with comprehensive accessibility support!');
});

// Utility function for dynamic content announcements
function announceDynamicContent(message, priority = 'polite') {
    const liveRegion = document.createElement('div');
    liveRegion.className = 'sr-only';
    liveRegion.setAttribute('aria-live', priority);
    liveRegion.setAttribute('aria-atomic', 'true');
    liveRegion.textContent = message;
    
    document.body.appendChild(liveRegion);
    
    // Remove after announcement
    setTimeout(() => {
        liveRegion.remove();
    }, 1000);
}