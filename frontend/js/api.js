// API Module for backend communication
class API {
    constructor() {
        this.baseURL = CONFIG.API_BASE_URL;
        this.token = localStorage.getItem('authToken');
    }

    // Set authentication token
    setToken(token) {
        this.token = token;
        localStorage.setItem('authToken', token);
    }

    // Clear authentication token
    clearToken() {
        this.token = null;
        localStorage.removeItem('authToken');
    }

    // Make API request
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        };

        if (this.token) {
            config.headers.Authorization = `Bearer ${this.token}`;
        }

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'API request failed');
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // GET request
    async get(endpoint) {
        return this.request(endpoint, { method: 'GET' });
    }

    // POST request
    async post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    // PUT request
    async put(endpoint, data) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    // DELETE request
    async delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }

    // Authentication endpoints
    async connectWallet(walletAddress, signature, message) {
        return this.post('/auth/connect-wallet', {
            wallet_address: walletAddress,
            signature,
            message
        });
    }

    async register(userData) {
        return this.post('/auth/register', userData);
    }

    async login(email, password) {
        return this.post('/auth/login', { email, password });
    }

    async refreshToken(refreshToken) {
        return this.post('/auth/refresh', { refresh_token: refreshToken });
    }

    // User endpoints
    async getProfile() {
        return this.get('/api/user/profile');
    }

    async updateProfile(userData) {
        return this.put('/api/user/profile', userData);
    }

    async getBalance() {
        return this.get('/api/user/balance');
    }

    async getTransactions() {
        return this.get('/api/user/transactions');
    }

    async getBets() {
        return this.get('/api/user/bets');
    }

    async getNFTs() {
        return this.get('/api/user/nfts');
    }

    // Game endpoints
    async getGames() {
        return this.get('/games');
    }

    async getGame(gameId) {
        return this.get(`/games/${gameId}`);
    }

    // Betting endpoints
    async placeBet(betData) {
        return this.post('/api/bets', betData);
    }

    async getBet(betId) {
        return this.get(`/api/bets/${betId}`);
    }

    async getBetHistory() {
        return this.get('/api/bets/history');
    }

    // NFT endpoints
    async getNFTCollections() {
        return this.get('/nft/collections');
    }

    async getNFTCollection(collectionId) {
        return this.get(`/nft/collections/${collectionId}`);
    }

    async getNFT(nftId) {
        return this.get(`/nft/${nftId}`);
    }

    async mintNFT(nftData) {
        return this.post('/api/nft/mint', nftData);
    }

    async buyNFT(nftId, buyData) {
        return this.post(`/api/nft/${nftId}/buy`, buyData);
    }

    async sellNFT(nftId, sellData) {
        return this.post(`/api/nft/${nftId}/sell`, sellData);
    }

    async bidOnNFT(nftId, bidData) {
        return this.post(`/api/nft/${nftId}/bid`, bidData);
    }

    // Payment endpoints
    async deposit(depositData) {
        return this.post('/api/payments/deposit', depositData);
    }

    async withdraw(withdrawData) {
        return this.post('/api/payments/withdraw', withdrawData);
    }

    async processPaystack(paymentData) {
        return this.post('/api/payments/paystack', paymentData);
    }

    async getPaymentMethods() {
        return this.get('/api/payments/methods');
    }

    async addPaymentMethod(methodData) {
        return this.post('/api/payments/methods', methodData);
    }

    // Admin endpoints
    async getDashboard() {
        return this.get('/api/admin/dashboard');
    }

    async getUsers() {
        return this.get('/api/admin/users');
    }

    async updateUser(userId, userData) {
        return this.put(`/api/admin/users/${userId}`, userData);
    }

    async getAdminGames() {
        return this.get('/api/admin/games');
    }

    async createGame(gameData) {
        return this.post('/api/admin/games', gameData);
    }

    async updateGame(gameId, gameData) {
        return this.put(`/api/admin/games/${gameId}`, gameData);
    }

    async getTransactions() {
        return this.get('/api/admin/transactions');
    }

    async getAuditLog() {
        return this.get('/api/admin/audit-log');
    }

    async getSettings() {
        return this.get('/api/admin/settings');
    }

    async updateSettings(settingsData) {
        return this.put('/api/admin/settings', settingsData);
    }

    // Public endpoints
    async getPublicSettings() {
        return this.get('/settings/public');
    }
}

// Initialize API
const api = new API();

// Utility functions for API calls
async function handleAPIError(error) {
    console.error('API Error:', error);
    
    if (error.message.includes('401') || error.message.includes('Unauthorized')) {
        // Token expired or invalid
        api.clearToken();
        wallet.disconnect();
        showSection('home');
        showToast('Session expired. Please reconnect your wallet.', 'error');
        return;
    }
    
    showToast(error.message || 'An error occurred', 'error');
}

async function safeAPICall(apiFunction, ...args) {
    try {
        showLoading();
        const result = await apiFunction(...args);
        hideLoading();
        return result;
    } catch (error) {
        hideLoading();
        await handleAPIError(error);
        throw error;
    }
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
