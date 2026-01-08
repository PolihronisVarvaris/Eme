// ============================================================================
// DOM Elements & Global Variables
// ============================================================================

const elements = {
    // Coverflow
    coverflow: {
        container: document.querySelector('.coverflow-container'),
        items: document.querySelectorAll('.coverflow-item'),
        coverflowElement: document.getElementById('coverflow'),
        dotsContainer: document.getElementById('dots'),
        currentTitle: document.getElementById('current-title'),
        currentDescription: document.getElementById('current-description'),
        prevButton: document.querySelector('.nav-button.prev'),
        nextButton: document.querySelector('.nav-button.next'),
        playPauseBtn: document.getElementById('playPauseBtn'),
        playIcon: document.querySelector('.play-icon'),
        pauseIcon: document.querySelector('.pause-icon'),
        dots: null // Will be populated after creation
    },
    
    // Navigation & UI
    navigation: {
        menuToggle: document.getElementById('menuToggle'),
        mainMenu: document.getElementById('mainMenu'),
        menuItems: document.querySelectorAll('.menu-item:not(.external)'),
        header: document.getElementById('header'),
        sections: document.querySelectorAll('.section'),
        scrollToTopBtn: document.getElementById('scrollToTop'),
        logoContainer: document.querySelector('.logo-container')
    },
    
    // Shoe Cards
    shoe: {
        section: document.querySelector('.shoe-section'),
        themeSwitch: document.querySelector('.shoe-theme-switch'),
        boxes: document.querySelectorAll('.shoe-box')
    }
};

// State Management
const state = {
    coverflow: {
        currentIndex: 3,
        isAnimating: false,
        isPlaying: true,
        autoplayInterval: null,
        touchStartX: 0,
        touchEndX: 0,
        touchStartY: 0,
        touchEndY: 0,
        isSwiping: false
    }
};

// Data
const imageData = [
    {
        title: "Mountain Landscape",
        description: "Majestic peaks covered in snow during golden hour"
    },
    {
        title: "Forest Path",
        description: "A winding trail through ancient woodland"
    },
    {
        title: "Lake Reflection",
        description: "Serene waters mirroring the surrounding landscape"
    },
    {
        title: "Ocean Sunset",
        description: "Golden hour over endless ocean waves"
    },
    {
        title: "Desert Dunes",
        description: "Rolling sand dunes under vast blue skies"
    },
    {
        title: "Starry Night",
        description: "Countless stars illuminating the dark sky"
    },
    {
        title: "Waterfall",
        description: "Cascading water through lush green forest"
    }
];

// ============================================================================
// Coverflow Module
// ============================================================================

const Coverflow = {
    init() {
        this.createDots();
        this.setupEventListeners();
        this.initImages();
        this.updateCoverflow();
        this.startAutoplay();
        elements.coverflow.container.focus();
    },
    
    createDots() {
        const dots = [];
        elements.coverflow.items.forEach((_, index) => {
            const dot = document.createElement('div');
            dot.className = 'dot';
            dot.dataset.index = index;
            elements.coverflow.dotsContainer.appendChild(dot);
            dots.push(dot);
        });
        elements.coverflow.dots = dots;
    },
    
    setupEventListeners() {
        // Navigation buttons
        elements.coverflow.prevButton.addEventListener('click', () => {
            this.handleUserInteraction();
            this.navigate(-1);
        });
        
        elements.coverflow.nextButton.addEventListener('click', () => {
            this.handleUserInteraction();
            this.navigate(1);
        });
        
        // Play/Pause button
        elements.coverflow.playPauseBtn.addEventListener('click', this.toggleAutoplay.bind(this));
        
        // Dot navigation
        elements.coverflow.dots.forEach((dot, index) => {
            dot.addEventListener('click', () => {
                this.handleUserInteraction();
                this.goToIndex(index);
            });
        });
        
        // Item click
        elements.coverflow.items.forEach((item, index) => {
            item.addEventListener('click', () => {
                this.handleUserInteraction();
                this.goToIndex(index);
            });
        });
        
        // Keyboard navigation
        elements.coverflow.container.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                this.handleUserInteraction();
                if (e.key === 'ArrowLeft') this.navigate(-1);
                if (e.key === 'ArrowRight') this.navigate(1);
            }
        });
        
        // Touch/swipe
        elements.coverflow.container.addEventListener('touchstart', (e) => {
            state.coverflow.touchStartX = e.changedTouches[0].screenX;
            state.coverflow.touchStartY = e.changedTouches[0].screenY;
            state.coverflow.isSwiping = true;
        }, { passive: true });
        
        elements.coverflow.container.addEventListener('touchmove', (e) => {
            if (!state.coverflow.isSwiping) return;
            const currentX = e.changedTouches[0].screenX;
            const diff = currentX - state.coverflow.touchStartX;
            if (Math.abs(diff) > 10) e.preventDefault();
        }, { passive: false });
        
        elements.coverflow.container.addEventListener('touchend', (e) => {
            if (!state.coverflow.isSwiping) return;
            state.coverflow.touchEndX = e.changedTouches[0].screenX;
            state.coverflow.touchEndY = e.changedTouches[0].screenY;
            this.handleSwipe();
            state.coverflow.isSwiping = false;
        }, { passive: true });
    },
    
    initImages() {
        elements.coverflow.items.forEach((item, index) => {
            const img = item.querySelector('img');
            const reflection = item.querySelector('.reflection');
            
            img.onload = () => {
                img.parentElement.classList.remove('image-loading');
                reflection.style.setProperty('--bg-image', `url(${img.src})`);
                reflection.style.backgroundImage = `url(${img.src})`;
                reflection.style.backgroundSize = 'cover';
                reflection.style.backgroundPosition = 'center';
            };
            
            img.onerror = () => {
                img.parentElement.classList.add('image-loading');
            };
        });
    },
    
    updateCoverflow() {
        if (state.coverflow.isAnimating) return;
        state.coverflow.isAnimating = true;
        
        elements.coverflow.items.forEach((item, index) => {
            let offset = index - state.coverflow.currentIndex;
            
            // Handle wrap-around
            if (offset > elements.coverflow.items.length / 2) {
                offset = offset - elements.coverflow.items.length;
            } else if (offset < -elements.coverflow.items.length / 2) {
                offset = offset + elements.coverflow.items.length;
            }
            
            const absOffset = Math.abs(offset);
            const sign = Math.sign(offset);
            
            let translateX = offset * 220;
            let translateZ = -absOffset * 200;
            let rotateY = -sign * Math.min(absOffset * 60, 60);
            let opacity = 1 - (absOffset * 0.2);
            let scale = 1 - (absOffset * 0.1);
            
            if (absOffset > 3) {
                opacity = 0;
                translateX = sign * 800;
            }
            
            // Apply transforms
            item.style.transform = `
                translateX(${translateX}px) 
                translateZ(${translateZ}px) 
                rotateY(${rotateY}deg)
                scale(${scale})
            `;
            item.style.opacity = opacity;
            item.style.zIndex = 100 - absOffset;
            item.classList.toggle('active', index === state.coverflow.currentIndex);
        });
        
        // Update dots
        elements.coverflow.dots.forEach((dot, index) => {
            dot.classList.toggle('active', index === state.coverflow.currentIndex);
        });
        
        // Update title and description
        const currentData = imageData[state.coverflow.currentIndex];
        this.updateContent(currentData.title, currentData.description);
        
        // Reset animation state
        setTimeout(() => {
            state.coverflow.isAnimating = false;
        }, 600);
    },
    
    updateContent(title, description) {
        elements.coverflow.currentTitle.textContent = title;
        elements.coverflow.currentDescription.textContent = description;
        
        // Trigger fade animation
        elements.coverflow.currentTitle.style.animation = 'none';
        elements.coverflow.currentDescription.style.animation = 'none';
        setTimeout(() => {
            elements.coverflow.currentTitle.style.animation = 'fadeIn 0.6s forwards';
            elements.coverflow.currentDescription.style.animation = 'fadeIn 0.6s forwards';
        }, 10);
    },
    
    navigate(direction) {
        if (state.coverflow.isAnimating) return;
        
        state.coverflow.currentIndex += direction;
        
        // Handle wrap-around
        if (state.coverflow.currentIndex < 0) {
            state.coverflow.currentIndex = elements.coverflow.items.length - 1;
        } else if (state.coverflow.currentIndex >= elements.coverflow.items.length) {
            state.coverflow.currentIndex = 0;
        }
        
        this.updateCoverflow();
    },
    
    goToIndex(index) {
        if (state.coverflow.isAnimating || index === state.coverflow.currentIndex) return;
        state.coverflow.currentIndex = index;
        this.updateCoverflow();
    },
    
    handleSwipe() {
        const swipeThreshold = 30;
        const diffX = state.coverflow.touchStartX - state.coverflow.touchEndX;
        const diffY = state.coverflow.touchStartY - state.coverflow.touchEndY;
        
        if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > swipeThreshold) {
            this.handleUserInteraction();
            diffX > 0 ? this.navigate(1) : this.navigate(-1);
        }
    },
    
    startAutoplay() {
        state.coverflow.autoplayInterval = setInterval(() => {
            state.coverflow.currentIndex = (state.coverflow.currentIndex + 1) % elements.coverflow.items.length;
            this.updateCoverflow();
        }, 4000);
        
        state.coverflow.isPlaying = true;
        elements.coverflow.playIcon.style.display = 'none';
        elements.coverflow.pauseIcon.style.display = 'block';
    },
    
    stopAutoplay() {
        if (state.coverflow.autoplayInterval) {
            clearInterval(state.coverflow.autoplayInterval);
            state.coverflow.autoplayInterval = null;
        }
        state.coverflow.isPlaying = false;
        elements.coverflow.playIcon.style.display = 'block';
        elements.coverflow.pauseIcon.style.display = 'none';
    },
    
    toggleAutoplay() {
        state.coverflow.isPlaying ? this.stopAutoplay() : this.startAutoplay();
    },
    
    handleUserInteraction() {
        this.stopAutoplay();
    }
};

// ============================================================================
// Navigation Module
// ============================================================================

const Navigation = {
    init() {
        this.setupMobileMenu();
        this.setupSmoothScroll();
        this.setupScrollEffects();
    },
    
    setupMobileMenu() {
        // Menu toggle
        elements.navigation.menuToggle.addEventListener('click', () => {
            elements.navigation.menuToggle.classList.toggle('active');
            elements.navigation.mainMenu.classList.toggle('active');
        });
        
        // Close menu when clicking on menu items
        elements.navigation.menuItems.forEach(item => {
            item.addEventListener('click', () => {
                elements.navigation.menuToggle.classList.remove('active');
                elements.navigation.mainMenu.classList.remove('active');
            });
        });
        
        // Close menu when clicking outside
        document.addEventListener('click', (e) => {
            if (!elements.navigation.menuToggle.contains(e.target) && 
                !elements.navigation.mainMenu.contains(e.target)) {
                elements.navigation.menuToggle.classList.remove('active');
                elements.navigation.mainMenu.classList.remove('active');
            }
        });
    },
    
    setupSmoothScroll() {
        // Menu item clicks
        elements.navigation.menuItems.forEach(item => {
            item.addEventListener('click', (e) => {
                const targetId = item.getAttribute('href');
                
                if (targetId && targetId.startsWith('#')) {
                    e.preventDefault();
                    const targetSection = document.querySelector(targetId);
                    
                    if (targetSection) {
                        targetSection.scrollIntoView({ behavior: 'smooth' });
                    }
                }
            });
        });
        
        // Logo click to top
        elements.navigation.logoContainer.addEventListener('click', (e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
        
        // Scroll to top button
        elements.navigation.scrollToTopBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    },
    
    setupScrollEffects() {
        window.addEventListener('scroll', this.updateOnScroll.bind(this));
        this.updateOnScroll(); // Initial update
    },
    
    updateOnScroll() {
        const scrollPosition = window.scrollY + 100;
        
        // Update active menu item
        elements.navigation.sections.forEach((section, index) => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.clientHeight;
            
            if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
                elements.navigation.menuItems.forEach(item => {
                    if (!item.classList.contains('external')) {
                        item.classList.remove('active');
                    }
                });
                
                if (elements.navigation.menuItems[index] && 
                    !elements.navigation.menuItems[index].classList.contains('external')) {
                    elements.navigation.menuItems[index].classList.add('active');
                }
            }
        });
        
        // Header background on scroll
        if (window.scrollY > 50) {
            elements.navigation.header.classList.add('scrolled');
        } else {
            elements.navigation.header.classList.remove('scrolled');
        }
        
        // Show/hide scroll to top button
        if (window.scrollY > 500) {
            elements.navigation.scrollToTopBtn.classList.add('visible');
        } else {
            elements.navigation.scrollToTopBtn.classList.remove('visible');
        }
    }
};

// ============================================================================
// Shoe Cards Module
// ============================================================================

const ShoeCards = {
    init() {
        if (!elements.shoe.section) return;
        
        this.setupThemeToggle();
        this.initTiltEffect();
    },
    
    setupThemeToggle() {
        if (!elements.shoe.themeSwitch) return;
        
        elements.shoe.themeSwitch.addEventListener('click', () => {
            elements.shoe.section.classList.toggle('light-theme');
            elements.shoe.themeSwitch.classList.toggle('active');
        });
    },
    
    initTiltEffect() {
        if (!elements.shoe.boxes.length) return;
        
        // Check if VanillaTilt is available
        if (typeof VanillaTilt === 'undefined') {
            this.loadVanillaTilt();
        } else {
            this.activateTilt();
        }
    },
    
    loadVanillaTilt() {
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/vanilla-tilt/1.8.1/vanilla-tilt.min.js';
        script.onload = this.activateTilt.bind(this);
        document.head.appendChild(script);
    },
    
    activateTilt() {
        if (typeof VanillaTilt === 'undefined') {
            console.warn('VanillaTilt not loaded. Using fallback tilt effect.');
            this.initFallbackTilt();
            return;
        }
        
        VanillaTilt.init(elements.shoe.boxes, {
            max: 15,
            speed: 300,
            easing: "cubic-bezier(.03,.98,.52,.99)",
            scale: 1.05,
            glare: true,
            "max-glare": 0.2
        });
    },
    
    initFallbackTilt() {
        elements.shoe.boxes.forEach(box => {
            box.addEventListener('mousemove', this.handleBoxMouseMove.bind(this));
            box.addEventListener('mouseleave', this.handleBoxMouseLeave.bind(this));
        });
    },
    
    handleBoxMouseMove(e) {
        const box = e.currentTarget;
        const rect = box.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        
        const rotateY = ((x - centerX) / centerX) * 5;
        const rotateX = ((centerY - y) / centerY) * 5;
        
        box.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.05, 1.05, 1.05)`;
    },
    
    handleBoxMouseLeave(e) {
        const box = e.currentTarget;
        box.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) scale3d(1, 1, 1)';
    }
};

// ============================================================================
// Form Handling
// ============================================================================

const FormHandler = {
    handleSubmit(event) {
        event.preventDefault();
        alert('Thank you for your message! We\'ll get back to you soon.');
        event.target.reset();
    }
};

// ============================================================================
// GSAP ScrollTrigger & Draggable Integration (Conditional Loading)
// ============================================================================

const GSAPIntegration = {
    isAvailable() {
        return typeof gsap !== 'undefined' && 
               typeof ScrollTrigger !== 'undefined' && 
               typeof Draggable !== 'undefined';
    },
    
    async loadGSAP() {
        // Only load GSAP if needed elements exist
        const scrollContainer = document.querySelector('[data-scroller]');
        const track = document.querySelector('[data-draggable]');
        
        if (!scrollContainer || !track) {
            console.log('GSAP ScrollTrigger/Draggable not needed - missing required elements');
            return false;
        }
        
        try {
            // Load GSAP core
            if (typeof gsap === 'undefined') {
                await this.loadScript('https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js');
            }
            
            // Load ScrollTrigger
            if (typeof ScrollTrigger === 'undefined') {
                await this.loadScript('https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js');
            }
            
            // Load Draggable
            if (typeof Draggable === 'undefined') {
                await this.loadScript('https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/Draggable.min.js');
            }
            
            // Load lodash throttle
            if (typeof _.throttle === 'undefined') {
                await this.loadScript('https://cdn.jsdelivr.net/npm/lodash@4.17.21/lodash.min.js');
            }
            
            return this.isAvailable();
        } catch (error) {
            console.error('Failed to load GSAP libraries:', error);
            return false;
        }
    },
    
    loadScript(src) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    },
    
    init() {
        // Check if required elements exist
        const scrollContainer = document.querySelector('[data-scroller]');
        const track = document.querySelector('[data-draggable]');
        
        if (!scrollContainer || !track) {
            return; // Don't initialize if elements don't exist
        }
        
        if (this.isAvailable()) {
            this.setupTimelineNavigation();
        } else {
            // Try to load GSAP and then initialize
            this.loadGSAP().then(loaded => {
                if (loaded) {
                    this.setupTimelineNavigation();
                }
            });
        }
    },
    
    setupTimelineNavigation() {
        try {
            const scrollContainer = document.querySelector('[data-scroller]');
            const sections = gsap.utils.toArray('section');
            const track = document.querySelector('[data-draggable]');
            const navLinks = gsap.utils.toArray('[data-link]');
            const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
            
            if (!track || !scrollContainer) return;
            
            const lastItemWidth = () => navLinks[navLinks.length - 1].offsetWidth;
            
            const getUseableHeight = () => document.documentElement.offsetHeight - window.innerHeight;
            
            const getDraggableWidth = () => {
                return ((track.offsetWidth * 0.5) - lastItemWidth());
            };
            
            const updatePosition = () => {
                const left = track.getBoundingClientRect().left * -1;
                const width = getDraggableWidth();
                const useableHeight = getUseableHeight();
                const y = gsap.utils.mapRange(0, width, 0, useableHeight, left);
                
                st.scroll(y);
            };
            
            const tl = gsap.timeline()
                .to(track, {
                    x: () => getDraggableWidth() * -1,
                    ease: 'none'
                });
            
            const st = ScrollTrigger.create({
                animation: tl,
                scrub: 0,
            });
            
            const draggableInstance = Draggable.create(track, {
                type: 'x',
                inertia: true,
                bounds: {
                    minX: 0,
                    maxX: getDraggableWidth() * -1
                },
                edgeResistance: 1,
                onDragStart: () => st.disable(),
                onDragEnd: () => st.enable(),
                onDrag: updatePosition,
                onThrowUpdate: updatePosition
            });
            
            this.initSectionAnimation(sections, navLinks, prefersReducedMotion);
            
            // Allow navigation via keyboard
            track.addEventListener('keyup', (e) => {
                const id = e.target.getAttribute('href');
                if (!id || e.key !== 'Tab') return;
                
                const section = document.querySelector(id);
                const y = section.getBoundingClientRect().top + window.scrollY;
                
                st.scroll(y);
            });
            
        } catch (error) {
            console.error('Error setting up GSAP timeline navigation:', error);
        }
    },
    
    initSectionAnimation(sections, navLinks, prefersReducedMotion) {
        /* Do nothing if user prefers reduced motion */
        if (prefersReducedMotion.matches) return;
        
        sections.forEach((section, index) => {
            const heading = section.querySelector('h2');
            const image = section.querySelector('.section__image');
            
            if (!heading || !image) return;
            
            /* Set animation start state */
            gsap.set(heading, {
                opacity: 0,
                y: 50
            });
            gsap.set(image, {
                opacity: 0,
                rotateY: 15
            });

            /* Create the timeline */
            const sectionTl = gsap.timeline({
                scrollTrigger: {
                    trigger: section,
                    start: () => 'top center',
                    end: () => `+=${window.innerHeight}`,
                    toggleActions: 'play reverse play reverse',
                }
            });
            
            /* Add tweens to the timeline */
            sectionTl.to(image, {
                opacity: 1,
                rotateY: -5,
                duration: 6,
                ease: 'elastic'
            })
            .to(heading, {
                opacity: 1,
                y: 0,
                duration: 2
            }, 0.5);
            
            /* Create a new timeline to add an active class to the nav link for the current section */
            const sectionTl2 = gsap.timeline({
                scrollTrigger: {
                    trigger: section,
                    start: 'top 20px',
                    end: () => `bottom top`,
                    toggleActions: 'play none play reverse',
                    onToggle: ({ isActive }) => {
                        const sectionLink = navLinks[index];
                        
                        if (isActive) {
                            sectionLink.classList.add('is-active');
                        } else {
                            sectionLink.classList.remove('is-active');
                        }
                    }
                }
            });
        });
    }
};

// ============================================================================
// Main Initialization
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
    // Initialize modules conditionally based on DOM elements
    if (elements.coverflow.container) {
        Coverflow.init();
    }
    
    if (elements.navigation.menuToggle) {
        Navigation.init();
    }
    
    if (elements.shoe.section) {
        ShoeCards.init();
    }
    
    // Initialize GSAP integration only if needed
    GSAPIntegration.init();
    
    // Set up form submission if form exists
    const contactForm = document.querySelector('.contact-form');
    if (contactForm) {
        contactForm.addEventListener('submit', FormHandler.handleSubmit);
    }
});

// ============================================================================
// Utility Functions
// ============================================================================

const Utils = {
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
    },
    
    throttle(func, limit) {
        let inThrottle;
        return function(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }
};


// ============================================================================
// Gallery Module
// ============================================================================

// Gallery Data
const galleryData = [
    {
        id: 1,
        title: "Mountain Sunrise",
        category: "nature",
        description: "Beautiful sunrise over snow-capped mountains",
        src:"images/chair/1000020622.jpg"
    },
    {
        id: 2,
        title: "City Lights",
        category: "urban",
        description: "Night view of a bustling city with neon lights",
        src:"images/chair/1000020626.jpg"
    },
    {
        id: 3,
        title: "Abstract Waves",
        category: "abstract",
        description: "Colorful abstract painting with wave patterns",
        src:"images/chair/1000020627.jpg"
    },
    {
        id: 4,
        title: "Portrait Study",
        category: "portrait",
        description: "Black and white portrait photography",
        src:"images/chair/1000020628.jpg"
    },
    {
        id: 5,
        title: "Modern Architecture",
        category: "architecture",
        description: "Contemporary building with geometric design",
        src:"images/chair/1000020629.jpg"
    },
    {
        id: 6,
        title: "Forest Path",
        category: "nature",
        description: "Sunlight filtering through trees on a forest path",
        src:"images/chair/1000020631.jpg"
    },
    {
        id: 7,
        title: "Urban Graffiti",
        category: "urban",
        description: "Colorful street art in an urban setting",
        src:"images/chair/1000020632.jpg"
    },
    {
        id: 8,
        title: "Geometric Patterns",
        category: "abstract",
        description: "Modern geometric abstract art",
        src:"images/chair/1000020633.jpg"
    },
    {
        id: 9,
        title: "Architectural Detail",
        category: "architecture",
        description: "Close-up of architectural elements",
        src:"images/chair/1000020634.jpg"
    },
    {
        id: 10,
        title: "Beach Sunset",
        category: "nature",
        description: "Golden hour at the beach with palm trees",
        src:"images/chair/1000020635.jpg"
    },
    {
        id: 11,
        title: "Street Photography",
        category: "urban",
        description: "Candid street photography in downtown",
        src:"images/chair/1000020636.jpg"
    },
    {
        id: 12,
        title: "Expressionist Portrait",
        category: "portrait",
        description: "Expressive portrait with dramatic lighting",
        src:"images/chair/1000020637.jpg"
    }
];

// Gallery State
let currentCategory = 'all';
let currentLightboxIndex = 0;
let filteredItems = [];

// Initialize Gallery
function initializeGallery() {
    const galleryGrid = document.getElementById('galleryGrid');
    const categoryPicker = document.getElementById('categoryPicker');
    
    if (!galleryGrid || !categoryPicker) return;
    
    // Render gallery items
    renderGalleryItems();
    
    // Setup category filter buttons
    setupCategoryFilters();
    
    // Setup lightbox
    setupLightbox();
    
    // Filter initial items
    filterGalleryItems();
}

// Render Gallery Items
function renderGalleryItems() {
    const galleryGrid = document.getElementById('galleryGrid');
    if (!galleryGrid) return;
    
    galleryGrid.innerHTML = galleryData.map(item => `
        <div class="gallery-item" data-id="${item.id}" data-category="${item.category}">
            <img src="${item.src}" alt="${item.title}" loading="lazy">
            <div class="gallery-overlay">
                <span class="gallery-category">${item.category}</span>
                <h3 class="gallery-title">${item.title}</h3>
            </div>
        </div>
    `).join('');
    
    // Add click event listeners to gallery items
    document.querySelectorAll('.gallery-item').forEach((item, index) => {
        item.addEventListener('click', () => openLightbox(index));
    });
}

// Setup Category Filters
function setupCategoryFilters() {
    const categoryButtons = document.querySelectorAll('.category-btn');
    
    categoryButtons.forEach(button => {
        button.addEventListener('click', () => {
            // Remove active class from all buttons
            categoryButtons.forEach(btn => btn.classList.remove('active'));
            
            // Add active class to clicked button
            button.classList.add('active');
            
            // Update current category
            currentCategory = button.dataset.category;
            
            // Filter gallery items
            filterGalleryItems();
        });
    });
}

// Filter Gallery Items
function filterGalleryItems() {
    const galleryItems = document.querySelectorAll('.gallery-item');
    
    galleryItems.forEach(item => {
        if (currentCategory === 'all' || item.dataset.category === currentCategory) {
            item.style.display = 'block';
            setTimeout(() => {
                item.style.opacity = '1';
                item.style.transform = 'translateY(0)';
            }, 100);
        } else {
            item.style.opacity = '0';
            item.style.transform = 'translateY(20px)';
            setTimeout(() => {
                item.style.display = 'none';
            }, 300);
        }
    });
    
    // Store filtered items for lightbox navigation
    filteredItems = Array.from(galleryItems)
        .filter(item => currentCategory === 'all' || item.dataset.category === currentCategory)
        .map(item => parseInt(item.dataset.id));
}

// Setup Lightbox
function setupLightbox() {
    const lightbox = document.getElementById('lightbox');
    const lightboxClose = document.getElementById('lightboxClose');
    const lightboxPrev = document.getElementById('lightboxPrev');
    const lightboxNext = document.getElementById('lightboxNext');
    
    if (!lightbox || !lightboxClose) return;
    
    // Close lightbox
    lightboxClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox) closeLightbox();
    });
    
    // Navigation
    lightboxPrev.addEventListener('click', () => navigateLightbox(-1));
    lightboxNext.addEventListener('click', () => navigateLightbox(1));
    
    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
        if (!lightbox.classList.contains('active')) return;
        
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') navigateLightbox(-1);
        if (e.key === 'ArrowRight') navigateLightbox(1);
    });
}

// Open Lightbox
function openLightbox(index) {
    const lightbox = document.getElementById('lightbox');
    const lightboxImage = document.getElementById('lightboxImage');
    const lightboxTitle = document.getElementById('lightboxTitle');
    const lightboxCategory = document.getElementById('lightboxCategory');
    const lightboxDescription = document.getElementById('lightboxDescription');
    
    if (!lightbox || !lightboxImage) return;
    
    // Find item in filtered items
    const itemId = filteredItems[index];
    const item = galleryData.find(i => i.id === itemId);
    
    if (!item) return;
    
    // Update current index
    currentLightboxIndex = index;
    
    // Update lightbox content
    lightboxImage.src = item.src;
    lightboxImage.alt = item.title;
    lightboxTitle.textContent = item.title;
    lightboxCategory.textContent = `Category: ${item.category}`;
    lightboxDescription.textContent = item.description;
    
    // Show lightbox
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
}

// Close Lightbox
function closeLightbox() {
    const lightbox = document.getElementById('lightbox');
    if (!lightbox) return;
    
    lightbox.classList.remove('active');
    document.body.style.overflow = '';
}

// Navigate Lightbox
function navigateLightbox(direction) {
    const newIndex = currentLightboxIndex + direction;
    
    // Wrap around if needed
    if (newIndex < 0) {
        currentLightboxIndex = filteredItems.length - 1;
    } else if (newIndex >= filteredItems.length) {
        currentLightboxIndex = 0;
    } else {
        currentLightboxIndex = newIndex;
    }
    
    // Open lightbox with new index
    openLightbox(currentLightboxIndex);
}

// Initialize gallery when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    initializeGallery();
});


// Add this to your existing JavaScript file
function isElementInViewport(el) {
    const rect = el.getBoundingClientRect();
    return (
        rect.top <= (window.innerHeight || document.documentElement.clientHeight) * 0.8
    );
}


function handleTimelineAnimations() {
    const timelineItems = document.querySelectorAll('.timeline-item');
    
    timelineItems.forEach(item => {
        if (isElementInViewport(item)) {
            item.classList.add('animated');
        }
    });
}

// Initialize on load and scroll
document.addEventListener('DOMContentLoaded', handleTimelineAnimations);
window.addEventListener('scroll', handleTimelineAnimations);

