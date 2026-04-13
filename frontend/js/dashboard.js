// Dashboard Module
class DashboardManager {
    constructor() {
        this.userData = null;
        this.transactions = [];
        this.bettingChart = null;
    }

    // Load user data
    async loadUserData() {
        try {
            const response = await safeAPICall(api.getProfile.bind(api));
            if (response.success) {
                this.userData = response.data;
                this.updateUserInfo();
            }
        } catch (error) {
            console.error('Error loading user data:', error);
        }
    }

    // Load transactions
    async loadTransactions() {
        try {
            const response = await safeAPICall(api.getTransactions.bind(api));
            if (response.success) {
                this.transactions = response.data;
                this.renderTransactions();
            }
        } catch (error) {
            console.error('Error loading transactions:', error);
        }
    }

    // Update user information display
    updateUserInfo() {
        if (!this.userData) return;

        // Update balance displays
        const ethBalance = document.getElementById('ethBalance');
        const usdtBalance = document.getElementById('usdtBalance');
        const usdcBalance = document.getElementById('usdcBalance');

        if (ethBalance) {
            ethBalance.textContent = parseFloat(this.userData.balance_eth).toFixed(4);
        }
        if (usdtBalance) {
            usdtBalance.textContent = parseFloat(this.userData.balance_usdt).toFixed(2);
        }
        if (usdcBalance) {
            usdcBalance.textContent = parseFloat(this.userData.balance_usdc).toFixed(2);
        }

        // Update wallet balance from blockchain
        if (wallet.isConnected) {
            wallet.updateBalance();
        }
    }

    // Render transactions list
    renderTransactions() {
        const transactionsList = document.getElementById('transactionsList');
        if (!transactionsList) return;

        if (this.transactions.length === 0) {
            transactionsList.innerHTML = '<p>No transactions yet</p>';
            return;
        }

        // Show only recent 10 transactions
        const recentTransactions = this.transactions.slice(0, 10);
        
        transactionsList.innerHTML = recentTransactions.map(tx => this.createTransactionItem(tx)).join('');
    }

    // Create transaction item HTML
    createTransactionItem(transaction) {
        const date = new Date(transaction.created_at);
        const typeIcon = this.getTransactionIcon(transaction.type);
        const typeColor = this.getTransactionColor(transaction.type);
        const amount = parseFloat(transaction.amount).toFixed(4);

        return `
            <div class="transaction-item">
                <div class="transaction-info">
                    <span class="transaction-type" style="color: ${typeColor}">
                        ${typeIcon} ${transaction.type.replace('_', ' ').toUpperCase()}
                    </span>
                    <span class="transaction-amount">
                        ${transaction.type === 'deposit' || transaction.type === 'win' ? '+' : '-'}${amount} ${transaction.currency}
                    </span>
                </div>
                <div class="transaction-meta">
                    <span class="transaction-date">${date.toLocaleDateString()}</span>
                    <span class="transaction-status">${transaction.status}</span>
                </div>
            </div>
        `;
    }

    // Get transaction icon
    getTransactionIcon(type) {
        const icons = {
            deposit: 'deposit',
            withdrawal: 'withdrawal',
            bet: 'bet',
            win: 'win',
            loss: 'loss',
            nft_purchase: 'nft_purchase',
            nft_sale: 'nft_sale',
            nft_mint: 'nft_mint',
            fee: 'fee'
        };
        
        const iconMap = {
            deposit: 'fa-arrow-down',
            withdrawal: 'fa-arrow-up',
            bet: 'fa-dice',
            win: 'fa-trophy',
            loss: 'fa-times-circle',
            nft_purchase: 'fa-shopping-cart',
            nft_sale: 'fa-tag',
            nft_mint: 'fa-plus-circle',
            fee: 'fa-coins'
        };
        
        return `<i class="fas ${iconMap[type] || 'fa-circle'}"></i>`;
    }

    // Get transaction color
    getTransactionColor(type) {
        const colors = {
            deposit: '#00ff88',
            withdrawal: '#ff4444',
            bet: '#ffaa00',
            win: '#00ff88',
            loss: '#ff4444',
            nft_purchase: '#00d4ff',
            nft_sale: '#00ff88',
            nft_mint: '#ffaa00',
            fee: '#888888'
        };
        return colors[type] || '#ffffff';
    }

    // Update betting history chart
    updateBettingHistory() {
        const canvas = document.getElementById('bettingChart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        
        // Get betting stats
        const stats = bettingManager.getBettingStats();
        
        // Destroy existing chart if it exists
        if (this.bettingChart) {
            this.bettingChart.destroy();
        }

        // Create new chart
        this.bettingChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Won', 'Lost', 'Pending'],
                datasets: [{
                    data: [stats.wonBets, stats.lostBets, stats.pendingBets],
                    backgroundColor: [
                        '#00ff88',
                        '#ff4444',
                        '#ffaa00'
                    ],
                    borderColor: '#1a1a3e',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#ffffff',
                            padding: 20
                        }
                    },
                    title: {
                        display: true,
                        text: `Win Rate: ${stats.winRate}% | Total Bets: ${stats.totalBets}`,
                        color: '#ffffff',
                        font: {
                            size: 16
                        }
                    }
                }
            }
        });
    }

    // Update NFT portfolio
    updateNFTPortfolio() {
        const nftPortfolio = document.getElementById('nftPortfolio');
        if (!nftPortfolio) return;

        if (!nftManager.userNFTs || nftManager.userNFTs.length === 0) {
            nftPortfolio.innerHTML = '<p>No NFTs in your portfolio</p>';
            return;
        }

        const portfolioValue = nftManager.userNFTs.reduce((total, nft) => {
            return total + (parseFloat(nft.current_price) || 0);
        }, 0);

        nftPortfolio.innerHTML = `
            <div class="portfolio-summary">
                <p><strong>Total NFTs:</strong> ${nftManager.userNFTs.length}</p>
                <p><strong>Portfolio Value:</strong> ${portfolioValue.toFixed(4)} ETH</p>
            </div>
            <div class="nft-grid-small">
                ${nftManager.userNFTs.slice(0, 4).map(nft => `
                    <div class="nft-thumb">
                        <img src="${nft.image_url || '/assets/placeholder-nft.png'}" 
                             alt="${nft.name}"
                             onerror="this.src='/assets/placeholder-nft.png'">
                        <span class="nft-name">${nft.name}</span>
                    </div>
                `).join('')}
            </div>
            ${nftManager.userNFTs.length > 4 ? `
                <button class="btn btn-secondary btn-sm" onclick="showSection('nft')">
                    View All NFTs
                </button>
            ` : ''}
        `;
    }

    // Create statistics cards
    updateStatistics() {
        const stats = bettingManager.getBettingStats();
        
        // This would update various statistics displays
        console.log('Betting Statistics:', stats);
    }

    // Refresh dashboard data
    async refresh() {
        await Promise.all([
            this.loadUserData(),
            this.loadTransactions(),
            bettingManager.loadUserBets(),
            nftManager.loadUserNFTs()
        ]);

        this.updateBettingHistory();
        this.updateNFTPortfolio();
        this.updateStatistics();
    }

    // Setup event listeners
    setupEventListeners() {
        // Auto-refresh every 30 seconds
        setInterval(() => {
            if (document.getElementById('dashboard').classList.contains('active')) {
                this.refresh();
            }
        }, 30000);

        // Manual refresh button (if added)
        const refreshBtn = document.getElementById('refreshDashboard');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                this.refresh();
            });
        }
    }

    // Initialize dashboard
    init() {
        this.setupEventListeners();
        this.refresh();
    }
}

// Initialize dashboard manager
const dashboardManager = new DashboardManager();
