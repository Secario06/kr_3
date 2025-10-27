// Project filtering functionality with enhanced accessibility

class ProjectFilter {
    constructor() {
        this.filters = document.querySelectorAll('.project-filter');
        this.projects = document.querySelectorAll('[data-categories]');
        this.projectsGrid = document.getElementById('projectsGrid');
        this.liveRegion = null;
        this.init();
    }

    init() {
        this.createLiveRegion();
        this.setupFilterEvents();
        this.announceInitialState();
    }

    createLiveRegion() {
        this.liveRegion = document.createElement('div');
        this.liveRegion.className = 'sr-only';
        this.liveRegion.setAttribute('aria-live', 'polite');
        this.liveRegion.setAttribute('aria-atomic', 'true');
        this.liveRegion.id = 'filter-live-region';
        document.body.appendChild(this.liveRegion);
    }

    setupFilterEvents() {
        this.filters.forEach(filter => {
            // Click event
            filter.addEventListener('click', (e) => this.handleFilter(e));
            
            // Keyboard events
            filter.addEventListener('keydown', (e) => this.handleFilterKeydown(e));
            
            // Focus management
            filter.addEventListener('focus', () => {
                filter.classList.add('focus-visible');
            });
            
            filter.addEventListener('blur', () => {
                filter.classList.remove('focus-visible');
            });
        });
    }

    handleFilter(event) {
        const selectedFilter = event.currentTarget;
        const filterValue = selectedFilter.dataset.filter;

        this.updateActiveFilter(selectedFilter);
        this.filterProjects(filterValue);
        this.announceFilterState(filterValue);
    }

    handleFilterKeydown(event) {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            this.handleFilter(event);
        }
        
        // Arrow key navigation for filter toolbar
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
            event.preventDefault();
            this.navigateFilters(event.key);
        }
    }

    navigateFilters(direction) {
        const currentFilter = document.activeElement;
        const filterArray = Array.from(this.filters);
        const currentIndex = filterArray.indexOf(currentFilter);
        
        let nextIndex;
        if (direction === 'ArrowRight') {
            nextIndex = (currentIndex + 1) % filterArray.length;
        } else {
            nextIndex = (currentIndex - 1 + filterArray.length) % filterArray.length;
        }
        
        filterArray[nextIndex].focus();
    }

    updateActiveFilter(selectedFilter) {
        this.filters.forEach(filter => {
            const isSelected = filter === selectedFilter;
            
            // Update visual state
            filter.classList.toggle('btn-primary', isSelected);
            filter.classList.toggle('btn-outline-primary', !isSelected);
            filter.classList.toggle('filter-active', isSelected);
            
            // Update ARIA state
            filter.setAttribute('aria-pressed', isSelected);
            
            // Update focus indicator
            if (isSelected) {
                filter.classList.add('focus-visible');
            }
        });
    }

    filterProjects(filterValue) {
        let visibleCount = 0;
        const filterResults = [];
        
        this.projects.forEach(project => {
            const categories = project.dataset.categories.split(' ');
            const shouldShow = filterValue === 'all' || categories.includes(filterValue);

            if (shouldShow) {
                project.style.display = 'block';
                visibleCount++;
                
                // Add accessible animation
                setTimeout(() => {
                    project.style.opacity = '1';
                    project.style.transform = 'scale(1)';
                    project.setAttribute('aria-hidden', 'false');
                }, 50);
                
                // Track results for announcement
                const projectTitle = project.querySelector('.card-title').textContent;
                filterResults.push(projectTitle);
            } else {
                project.style.opacity = '0';
                project.style.transform = 'scale(0.8)';
                project.setAttribute('aria-hidden', 'true');
                
                setTimeout(() => {
                    project.style.display = 'none';
                }, 300);
            }
        });

        this.updateGridAccessibility(visibleCount, filterResults);
    }

    updateGridAccessibility(visibleCount, filterResults) {
        if (this.projectsGrid) {
            // Update grid ARIA attributes
            this.projectsGrid.setAttribute('aria-label', 
                `Список проектов. Показано ${visibleCount} из ${this.projects.length} проектов`);
            
            // Update each project's position context
            this.projects.forEach((project, index) => {
                if (project.style.display !== 'none') {
                    const position = Array.from(this.projects)
                        .filter(p => p.style.display !== 'none')
                        .indexOf(project) + 1;
                    
                    project.setAttribute('aria-posinset', position);
                    project.setAttribute('aria-setsize', visibleCount);
                }
            });
        }
    }

    announceFilterState(filterValue) {
        const filterNames = {
            'all': 'все проекты',
            'html': 'проекты HTML и CSS',
            'js': 'проекты JavaScript', 
            'react': 'проекты React',
            'bootstrap': 'проекты Bootstrap'
        };

        const visibleProjects = Array.from(this.projects)
            .filter(p => p.style.display !== 'none')
            .length;

        const announcement = 
            `Фильтр установлен на: ${filterNames[filterValue]}. ` +
            `Показано ${visibleProjects} проектов. ` +
            `Используйте Tab для навигации по проектам.`;

        this.announceToScreenReader(announcement);
    }

    announceInitialState() {
        const initialCount = this.projects.length;
        const announcement = 
            `Галерея проектов. Доступно ${initialCount} проектов. ` +
            `Используйте панель фильтров для сортировки по технологиям. ` +
            `Для навигации по фильтрам используйте Tab и стрелки.`;
        
        this.announceToScreenReader(announcement);
    }

    announceToScreenReader(message) {
        if (this.liveRegion) {
            this.liveRegion.textContent = '';
            setTimeout(() => {
                this.liveRegion.textContent = message;
            }, 100);
        }
    }

    // Public method for external control
    setFilter(filterValue) {
        const targetFilter = Array.from(this.filters)
            .find(filter => filter.dataset.filter === filterValue);
        
        if (targetFilter) {
            this.updateActiveFilter(targetFilter);
            this.filterProjects(filterValue);
            this.announceFilterState(filterValue);
        }
    }

    // Cleanup method
    destroy() {
        this.filters.forEach(filter => {
            filter.removeEventListener('click', this.handleFilter);
            filter.removeEventListener('keydown', this.handleFilterKeydown);
        });
        
        if (this.liveRegion) {
            this.liveRegion.remove();
        }
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Check if we're on the projects page
    if (document.querySelector('.project-filter')) {
        window.projectFilter = new ProjectFilter();
    }
});

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ProjectFilter;
}