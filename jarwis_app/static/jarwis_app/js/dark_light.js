/**
 * Interactive Dark/Light Theme Manager
 * Handles theme switching, persistence, animations, and UI updates
 */

class ThemeManager {
    constructor() {
        this.storageKey = 'jarvis-theme';
        this.defaultTheme = 'dark';
        this.currentTheme = this.getStoredTheme() || this.defaultTheme;
        this.isTransitioning = false;
        
        // Enhanced theme configuration with animations - Deep Green, Blue, and Violet palette
        this.themes = {
            dark: {
                name: 'Dark',
                icon: '🌙',
                dataAttribute: 'dark',
                cssClass: 'theme-dark',
                transition: 'theme-transition-dark',
                colors: {
                    primary: '#6b46c1',
                    secondary: '#1e3a5f',
                    tertiary: '#276749',
                    quaternary: '#553c9a',
                    background: '#0a0f1a',
                    surface: 'rgba(15, 25, 40, 0.85)'
                }
            },
            light: {
                name: 'Light', 
                icon: '☀️',
                dataAttribute: 'light',
                cssClass: 'theme-light',
                transition: 'theme-transition-light',
                colors: {
                    primary: '#6b46c1',
                    secondary: '#1e3a5f',
                    tertiary: '#276749',
                    quaternary: '#553c9a',
                    background: '#f8fafb',
                    surface: 'rgba(255, 255, 255, 0.85)'
                }
            }
        };
        
        this.init();
    }
    
    /**
     * Initialize the theme manager
     */
    init() {
        console.log('🎨 Theme Manager: Initializing...');
        this.applyTheme(this.currentTheme, false);
        this.setupEventListeners();
        this.setupSystemThemeDetection();
        this.addThemeStyles();
        console.log('🎨 Theme Manager: Ready!');
    }
    
    /**
     * Get stored theme from localStorage
     */
    getStoredTheme() {
        try {
            return localStorage.getItem(this.storageKey);
        } catch (e) {
            console.warn('⚠️ Could not access localStorage:', e);
            return null;
        }
    }
    
    /**
     * Save theme to localStorage
     */
    saveTheme(theme) {
        try {
            localStorage.setItem(this.storageKey, theme);
            console.log(`💾 Theme saved: ${theme}`);
        } catch (e) {
            console.warn('⚠️ Could not save theme to localStorage:', e);
        }
    }
    
    /**
     * Apply theme to the document with enhanced animations
     */
    applyTheme(theme, animate = true) {
        if (this.isTransitioning || !this.themes[theme]) {
            console.warn(`⚠️ Cannot apply theme: ${theme}`);
            return;
        }
        
        console.log(`🎨 Applying theme: ${theme} (animated: ${animate})`);
        this.isTransitioning = true;
        const themeConfig = this.themes[theme];
        
        // Create overlay for smooth transition
        if (animate) {
            this.createTransitionOverlay();
        }
        
        // Set data attribute on html element
        document.documentElement.setAttribute('data-theme', themeConfig.dataAttribute);
        
        // Update CSS classes with transition class
        document.body.classList.remove('theme-dark', 'theme-light', 'theme-transition-dark', 'theme-transition-light');
        document.body.classList.add(themeConfig.cssClass);
        
        if (animate) {
            document.body.classList.add(themeConfig.transition);
        }
        
        // Update all theme toggles
        this.updateThemeToggles(theme);
        
        // Update meta theme-color for mobile browsers
        this.updateMetaThemeColor(theme);
        
        // Save theme
        this.currentTheme = theme;
        this.saveTheme(theme);
        
        // Handle transition cleanup
        if (animate) {
            setTimeout(() => {
                this.removeTransitionOverlay();
                document.body.classList.remove(themeConfig.transition);
                this.isTransitioning = false;
                console.log(`✅ Theme applied: ${theme}`);
            }, 400);
        } else {
            this.isTransitioning = false;
            console.log(`✅ Theme applied: ${theme}`);
        }
        
        // Dispatch custom event with enhanced data
        this.dispatchThemeChangeEvent(theme);
        
        // Trigger interactive effects
        if (animate) {
            this.triggerThemeEffects(theme);
        }
    }
    
    /**
     * Create smooth transition overlay
     */
    createTransitionOverlay() {
        const overlay = document.createElement('div');
        overlay.className = 'theme-transition-overlay';
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: radial-gradient(circle at center, transparent 0%, rgba(107, 70, 193, 0.08) 50%, transparent 100%);
            pointer-events: none;
            z-index: 9999;
            opacity: 0;
            transition: opacity 0.3s ease;
        `;
        document.body.appendChild(overlay);
        
        // Fade in
        requestAnimationFrame(() => {
            overlay.style.opacity = '1';
        });
    }
    
    /**
     * Remove transition overlay
     */
    removeTransitionOverlay() {
        const overlay = document.querySelector('.theme-transition-overlay');
        if (overlay) {
            overlay.style.opacity = '0';
            setTimeout(() => overlay.remove(), 300);
        }
    }
    
    /**
     * Trigger interactive theme effects
     */
    triggerThemeEffects(theme) {
        // Create floating particles effect
        this.createParticleEffect(theme);
        
        // Add ripple effect to toggle buttons
        const toggles = document.querySelectorAll('.theme-toggle');
        toggles.forEach(toggle => {
            this.createRippleEffect(toggle);
        });
    }
    
    /**
     * Create particle effect for theme change
     */
    createParticleEffect(theme) {
        const colors = this.themes[theme].colors;
        for (let i = 0; i < 12; i++) {
            setTimeout(() => {
                const particle = document.createElement('div');
                particle.className = 'theme-particle';
                particle.style.cssText = `
                    position: fixed;
                    width: 6px;
                    height: 6px;
                    background: ${i % 2 === 0 ? colors.primary : colors.secondary};
                    border-radius: 50%;
                    pointer-events: none;
                    z-index: 9998;
                    left: ${Math.random() * 100}%;
                    top: ${Math.random() * 100}%;
                    opacity: 0;
                    transform: scale(0);
                    transition: all 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94);
                `;
                document.body.appendChild(particle);
                
                // Animate particle
                requestAnimationFrame(() => {
                    particle.style.opacity = '0.8';
                    particle.style.transform = `scale(1) translateY(-${20 + Math.random() * 30}px)`;
                });
                
                // Remove particle
                setTimeout(() => particle.remove(), 600);
            }, i * 50);
        }
    }
    
    /**
     * Create ripple effect on element
     */
    createRippleEffect(element) {
        const ripple = document.createElement('div');
        ripple.style.cssText = `
            position: absolute;
            border-radius: 50%;
            background: rgba(255, 255, 255, 0.3);
            transform: scale(0);
            animation: ripple 0.6s ease-out;
            pointer-events: none;
        `;
        
        const rect = element.getBoundingClientRect();
        ripple.style.width = ripple.style.height = '40px';
        ripple.style.left = '50%';
        ripple.style.top = '50%';
        ripple.style.marginLeft = '-20px';
        ripple.style.marginTop = '-20px';
        
        element.style.position = 'relative';
        element.appendChild(ripple);
        
        setTimeout(() => ripple.remove(), 600);
    }
    
    /**
     * Toggle between themes with enhanced feedback
     */
    toggleTheme() {
        const newTheme = this.currentTheme === 'dark' ? 'light' : 'dark';
        console.log(`🔄 Toggling theme: ${this.currentTheme} → ${newTheme}`);
        this.applyTheme(newTheme);
        return newTheme;
    }
    
    /**
     * Set up enhanced event listeners
     */
    setupEventListeners() {
        // Keyboard shortcut (Ctrl/Cmd + Shift + T)
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'T') {
                e.preventDefault();
                this.toggleTheme();
            }
        });
        
        // Listen for system theme changes
        if (window.matchMedia) {
            const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
            mediaQuery.addListener((e) => {
                if (!this.getStoredTheme()) {
                    console.log(`🖥️ System theme changed: ${e.matches ? 'dark' : 'light'}`);
                    this.applyTheme(e.matches ? 'dark' : 'light', false);
                }
            });
        }
        
        // Listen for custom theme toggle events
        document.addEventListener('toggleTheme', () => {
            this.toggleTheme();
        });
    }
    
    /**
     * Set up system theme detection
     */
    setupSystemThemeDetection() {
        if (window.matchMedia && !this.getStoredTheme()) {
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            console.log(`🖥️ System prefers ${prefersDark ? 'dark' : 'light'} theme`);
            this.applyTheme(prefersDark ? 'dark' : 'light', false);
        }
    }
    
    /**
     * Create enhanced theme toggle button (disabled - no auto-creation)
     */
    createThemeToggle() {
        // Theme toggles are now manually created in HTML, no auto-creation
        return;
    }
    
    /**
     * Update all theme toggles in the document
     */
    updateThemeToggles(theme) {
        const toggles = document.querySelectorAll('.theme-toggle');
        toggles.forEach(toggle => {
            const icon = toggle.querySelector('.theme-toggle-icon');
            const label = toggle.querySelector('.theme-toggle-label');
            const indicator = toggle.querySelector('.theme-toggle-indicator');
            
            if (icon) icon.textContent = this.themes[theme].icon;
            if (label) label.textContent = this.themes[theme].name;
            if (indicator) {
                indicator.style.background = this.themes[theme].colors.primary;
            }
        });
        
        // Update radio buttons in profile
        const radioInput = document.querySelector(`input[name="theme"][value="${theme}"]`);
        if (radioInput) {
            radioInput.checked = true;
            this.createRippleEffect(radioInput.closest('.theme-option'));
        }
    }
    
    /**
     * Update meta theme-color for mobile browsers
     */
    updateMetaThemeColor(theme) {
        let metaThemeColor = document.querySelector('meta[name="theme-color"]');
        if (!metaThemeColor) {
            metaThemeColor = document.createElement('meta');
            metaThemeColor.name = 'theme-color';
            document.head.appendChild(metaThemeColor);
        }
        
        metaThemeColor.content = this.themes[theme].colors.background;
    }
    
    /**
     * Dispatch custom theme change event
     */
    dispatchThemeChangeEvent(theme) {
        const event = new CustomEvent('themeChanged', {
            detail: { 
                theme, 
                themeConfig: this.themes[theme],
                previousTheme: this.currentTheme === theme ? null : (theme === 'dark' ? 'light' : 'dark')
            }
        });
        document.dispatchEvent(event);
    }
    
    /**
     * Add theme-specific CSS styles
     */
    addThemeStyles() {
        const style = document.createElement('style');
        style.textContent = `
            .theme-transitioning * {
                transition: background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease !important;
            }
            
            .theme-toggle {
                background: var(--bg-card);
                border: 1px solid var(--border-glass);
                border-radius: var(--radius-md);
                padding: 0.75rem 1rem;
                cursor: pointer;
                transition: all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
                backdrop-filter: blur(10px);
                display: flex;
                align-items: center;
                gap: 0.5rem;
                color: var(--text-main);
                font-weight: 500;
                position: relative;
                overflow: hidden;
            }
            
            .theme-toggle:hover {
                background: var(--bg-card-hover);
                transform: translateY(-2px);
                box-shadow: 0 8px 25px rgba(124, 92, 255, 0.3);
            }
            
            .theme-toggle-inner {
                display: flex;
                align-items: center;
                gap: 0.5rem;
                position: relative;
                z-index: 1;
            }
            
            .theme-toggle-icon {
                font-size: 1.2rem;
                transition: transform 0.3s ease;
            }
            
            .theme-toggle:hover .theme-toggle-icon {
                transform: rotate(20deg) scale(1.1);
            }
            
            .theme-toggle-label {
                font-size: 0.9rem;
                font-weight: 600;
            }
            
            .theme-toggle-indicator {
                position: absolute;
                top: 2px;
                left: 2px;
                right: 2px;
                bottom: 2px;
                background: var(--brand-primary);
                border-radius: calc(var(--radius-md) - 2px);
                opacity: 0.1;
                transition: opacity 0.3s ease;
            }
            
            .theme-toggle:hover .theme-toggle-indicator {
                opacity: 0.2;
            }
            
            @keyframes ripple {
                to {
                    transform: scale(4);
                    opacity: 0;
                }
            }
            
            .theme-transition-dark {
                animation: themeTransitionDark 0.4s ease;
            }
            
            .theme-transition-light {
                animation: themeTransitionLight 0.4s ease;
            }
            
            @keyframes themeTransitionDark {
                0% { filter: brightness(1.2) saturate(0.8); }
                50% { filter: brightness(0.8) saturate(1.2); }
                100% { filter: brightness(1) saturate(1); }
            }
            
            @keyframes themeTransitionLight {
                0% { filter: brightness(0.8) saturate(1.2); }
                50% { filter: brightness(1.2) saturate(0.8); }
                100% { filter: brightness(1) saturate(1); }
            }
        `;
        document.head.appendChild(style);
    }
    
    /**
     * Get current theme
     */
    getCurrentTheme() {
        return this.currentTheme;
    }
    
    /**
     * Check if dark theme is active
     */
    isDarkTheme() {
        return this.currentTheme === 'dark';
    }
    
    /**
     * Check if light theme is active
     */
    isLightTheme() {
        return this.currentTheme === 'light';
    }
    
    /**
     * Get theme configuration
     */
    getThemeConfig(theme = this.currentTheme) {
        return this.themes[theme];
    }
}

// Global initialization with better error handling
function initializeThemeManager() {
    try {
        if (!window.themeManager) {
            window.themeManager = new ThemeManager();
            console.log('🎨 Theme Manager initialized successfully');
        }
    } catch (error) {
        console.error('❌ Failed to initialize Theme Manager:', error);
    }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeThemeManager);
} else {
    initializeThemeManager();
}

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ThemeManager;
}

// Global access
window.ThemeManager = ThemeManager;
