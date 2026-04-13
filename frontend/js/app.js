// Main Application Module
class CryptoBettingApp {
    constructor() {
        this.currentSection = 'home';
        this.isInitialized = false;
    }

    // Initialize application
    async init() {
        if (this.isInitialized) return;

        try {
            showLoading();
            
            // Initialize all modules
            await this.initializeModules();
            
            // Setup global event listeners
            this.setupGlobalEventListeners();
            
            // Setup navigation
            this.setupNavigation();
            
            // Show home section
            this.showSection('home');
            
            // Load initial data
            await this.loadInitialData();
            
            this.isInitialized = true;
            hideLoading();
            
            console.log('Crypto Betting Platform initialized successfully');
            
        } catch (error) {
            console.error('Error initializing app:', error);
            hideLoading();
            showToast('Failed to initialize application', 'error');
        }
    }

    // Initialize all modules
    async initializeModules() {
        // Initialize wallet first
        await wallet.init();
        
        // Initialize other modules
        gamesManager.init();
        bettingManager.init();
        nftManager.init();
        dashboardManager.init();
    }

    // Setup global event listeners
    setupGlobalEventListeners() {
        // Handle wallet connection events
        wallet.on('connected', () => {
            console.log('Wallet connected');
            this.loadUserData();
        });

        wallet.on('disconnected', () => {
            console.log('Wallet disconnected');
            this.clearUserData();
        });

        wallet.on('networkChanged', (chainId) => {
            console.log('Network changed to:', chainId);
            if (chainId !== CONFIG.BLOCKCHAIN.CHAIN_ID) {
                showToast('Please switch to the correct network', 'warning');
            }
        });

        // Handle page visibility changes
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden && this.isInitialized) {
                this.refreshCurrentSection();
            }
        });

        // Handle window resize
        window.addEventListener('resize', () => {
            this.handleResize();
        });

        // Handle keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            this.handleKeyboardShortcuts(e);
        });
    }

    // Setup navigation
    setupNavigation() {
        const navLinks = document.querySelectorAll('.nav-link');
        const hamburger = document.querySelector('.hamburger');
        const navMenu = document.querySelector('.nav-menu');

        // Navigation link clicks
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const targetSection = link.getAttribute('href').substring(1);
                this.showSection(targetSection);
            });
        });

        // Mobile menu toggle
        if (hamburger && navMenu) {
            hamburger.addEventListener('click', () => {
                navMenu.classList.toggle('active');
                hamburger.classList.toggle('active');
            });
        }

        // Close mobile menu on link click
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                if (navMenu) navMenu.classList.remove('active');
                if (hamburger) hamburger.classList.remove('active');
            });
        });
    }

    // Show section
    showSection(sectionId) {
        // Hide all sections
        const sections = document.querySelectorAll('.section');
        sections.forEach(section => {
            section.classList.remove('active');
        });

        // Show target section
        const targetSection = document.getElementById(sectionId);
        if (targetSection) {
            targetSection.classList.add('active');
            this.currentSection = sectionId;

            // Update navigation
            this.updateNavigation(sectionId);

            // Refresh section data
            this.refreshSection(sectionId);
        }
    }

    // Update navigation active state
    updateNavigation(sectionId) {
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${sectionId}`) {
                link.classList.add('active');
            }
        });
    }

    // Refresh section data
    async refreshSection(sectionId) {
        try {
            switch (sectionId) {
                case 'games':
                    await gamesManager.loadGames();
                    break;
                case 'betting':
                    // Betting data is loaded when game is selected
                    break;
                case 'nft':
                    await nftManager.loadNFTs();
                    if (wallet.isConnected) {
                        await nftManager.loadUserNFTs();
                    }
                    break;
                case 'dashboard':
                    if (wallet.isConnected) {
                        await dashboardManager.refresh();
                    } else {
                        showToast('Please connect your wallet to view dashboard', 'warning');
                        this.showSection('home');
                    }
                    break;
            }
        } catch (error) {
            console.error('Error refreshing section:', error);
        }
    }

    // Load initial data
    async loadInitialData() {
        try {
            // Load public settings
            const settings = await api.getPublicSettings();
            if (settings.success) {
                console.log('Public settings loaded:', settings.data);
            }

            // Load games (always available)
            await gamesManager.loadGames();

            // Load NFTs (always available)
            await nftManager.loadNFTs();
        } catch (error) {
            console.error('Error loading initial data:', error);
        }
    }

    // Load user data when wallet is connected
    async loadUserData() {
        try {
            // Try to authenticate with wallet
            const message = 'Connect to Crypto Betting Platform';
            const signature = await wallet.signMessage(message);
            
            if (signature) {
                const response = await api.connectWallet(wallet.address, signature, message);
                if (response.success) {
                    api.setToken(response.data.tokens.access_token);
                    
                    // Load user-specific data
                    await Promise.all([
                        bettingManager.loadUserBets(),
                        nftManager.loadUserNFTs(),
                        dashboardManager.refresh()
                    ]);
                }
            }
        } catch (error) {
            console.error('Error loading user data:', error);
        }
    }

    // Clear user data when wallet is disconnected
    clearUserData() {
        api.clearToken();
        bettingManager.userBets = [];
        nftManager.userNFTs = [];
        dashboardManager.userData = null;
        dashboardManager.transactions = [];
    }

    // Refresh current section
    async refreshCurrentSection() {
        await this.refreshSection(this.currentSection);
    }

    // Handle window resize
    handleResize() {
        // Adjust UI for mobile/desktop
        const isMobile = window.innerWidth <= 768;
        
        // Close mobile menu on desktop
        if (!isMobile) {
            const navMenu = document.querySelector('.nav-menu');
            const hamburger = document.querySelector('.hamburger');
            if (navMenu) navMenu.classList.remove('active');
            if (hamburger) hamburger.classList.remove('active');
        }
    }

    // Handle keyboard shortcuts
    handleKeyboardShortcuts(e) {
        // Ctrl/Cmd + K: Quick search (future feature)
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            // Show search modal
            showToast('Search feature coming soon!', 'info');
        }

        // Escape: Close modals
        if (e.key === 'Escape') {
            const modals = document.querySelectorAll('.modal');
            modals.forEach(modal => {
                modal.style.display = 'none';
            });
        }

        // Number keys: Quick navigation
        if (e.key >= '1' && e.key <= '5' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            const sections = ['home', 'games', 'betting', 'nft', 'dashboard'];
            const index = parseInt(e.key) - 1;
            if (index < sections.length) {
                this.showSection(sections[index]);
            }
        }
    }

    // Show error page
    showErrorPage(message) {
        const mainContent = document.getElementById('mainContent');
        if (mainContent) {
            mainContent.innerHTML = `
                <div class="error-page">
                    <div class="error-content">
                        <h1>Something went wrong</h1>
                        <p>${message}</p>
                        <button class="btn btn-primary" onclick="location.reload()">
                            Reload Page
                        </button>
                    </div>
                </div>
            `;
        }
    }

    // Show maintenance page
    showMaintenancePage() {
        const mainContent = document.getElementById('mainContent');
        if (mainContent) {
            mainContent.innerHTML = `
                <div class="maintenance-page">
                    <div class="maintenance-content">
                        <h1>Under Maintenance</h1>
                        <p>We're currently performing maintenance. Please check back soon.</p>
                        <div class="maintenance-animation">
                            <div class="spinner"></div>
                        </div>
                    </div>
                </div>
            `;
        }
    }

    // Check app health
    async checkHealth() {
        try {
            const response = await api.get('/health');
            return response.success;
        } catch (error) {
            console.error('Health check failed:', error);
            return false;
        }
    }
}

// Global function for section navigation (used in HTML)
function showSection(sectionId) {
    app.showSection(sectionId);
}

// Toast notification function
function showToast(message, type = 'info') {
    const toastContainer = document.getElementById('toastContainer');
    if (!toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;

    toastContainer.appendChild(toast);

    // Auto remove after duration
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, CONFIG.UI.TOAST_DURATION);
}

// Loading functions
function showLoading() {
    const spinner = document.getElementById('loadingSpinner');
    if (spinner) {
        spinner.style.display = 'flex';
    }
}

function hideLoading() {
    const spinner = document.getElementById('loadingSpinner');
    if (spinner) {
        spinner.style.display = 'none';
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Create global app instance
    window.app = new CryptoBettingApp();
    
    // Initialize app
    app.init().catch(error => {
        console.error('Failed to initialize app:', error);
        app.showErrorPage('Failed to initialize application. Please refresh the page.');
    });

    // Add some CSS animations for toasts
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideOut {
            to {
                transform: translateX(100%);
                opacity: 0;
            }
        }
        
        .error-page, .maintenance-page {
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            text-align: center;
        }
        
        .error-content, .maintenance-content {
            max-width: 500px;
            padding: 2rem;
        }
        
        .maintenance-animation {
            margin: 2rem 0;
        }
        
        .nft-grid-small {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 1rem;
            margin: 1rem 0;
        }
        
        .nft-thumb {
            text-align: center;
        }
        
        .nft-thumb img {
            width: 60px;
            height: 60px;
            border-radius: 8px;
            object-fit: cover;
        }
        
        .nft-thumb .nft-name {
            font-size: 0.8rem;
            display: block;
            margin-top: 0.25rem;
        }
        
        .btn-sm {
            padding: 0.5rem 1rem;
            font-size: 0.8rem;
        }
    `;
    document.head.appendChild(style);
});

// Handle unhandled errors
window.addEventListener('error', (e) => {
    console.error('Unhandled error:', e.error);
    showToast('An unexpected error occurred', 'error');
});

// Handle unhandled promise rejections
window.addEventListener('unhandledrejection', (e) => {
    console.error('Unhandled promise rejection:', e.reason);
    showToast('An unexpected error occurred', 'error');
});
