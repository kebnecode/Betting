// Betting Module
class BettingManager {
    constructor() {
        this.currentGame = null;
        this.selectedBet = null;
        this.userBets = [];
    }

    // Place bet
    async placeBet() {
        try {
            if (!wallet.isConnected) {
                showToast(ERROR_MESSAGES.WALLET_NOT_CONNECTED, 'error');
                return;
            }

            const selectedOption = document.querySelector('.bet-option.selected');
            const betAmountInput = document.getElementById('betAmount');
            const currencySelect = document.getElementById('betCurrency');

            if (!selectedOption) {
                showToast('Please select a betting option', 'error');
                return;
            }

            const amount = parseFloat(betAmountInput.value);
            const currency = currencySelect.value;

            if (!amount || amount <= 0) {
                showToast(ERROR_MESSAGES.INVALID_AMOUNT, 'error');
                return;
            }

            // Check minimum bet
            if (amount < CONFIG.GAMES.MIN_BET_AMOUNT) {
                showToast(`Minimum bet amount is ${CONFIG.GAMES.MIN_BET_AMOUNT} ${currency}`, 'error');
                return;
            }

            // Check maximum bet
            if (amount > CONFIG.GAMES.MAX_BET_AMOUNT) {
                showToast(`Maximum bet amount is ${CONFIG.GAMES.MAX_BET_AMOUNT} ${currency}`, 'error');
                return;
            }

            // Get game data from games manager
            const gameData = gamesManager.selectedGame;
            if (!gameData) {
                showToast(ERROR_MESSAGES.INVALID_GAME, 'error');
                return;
            }

            // Prepare bet data
            const betData = {
                game_id: gameData.id,
                amount: amount.toString(),
                currency: currency,
                selection: selectedOption.dataset.selection,
                odds: parseFloat(selectedOption.dataset.odds),
                potential_win: (amount * parseFloat(selectedOption.dataset.odds)).toString()
            };

            // Sign message for backend verification
            const message = `Place bet on game ${gameData.id} for ${amount} ${currency}`;
            const signature = await wallet.signMessage(message);

            if (!signature) {
                showToast('Failed to sign message', 'error');
                return;
            }

            // Send bet to backend
            const response = await safeAPICall(api.placeBet.bind(api), {
                ...betData,
                signature,
                message,
                wallet_address: wallet.address
            });

            if (response.success) {
                showToast(SUCCESS_MESSAGES.BET_PLACED, 'success');
                this.clearBetForm();
                await this.loadUserBets();
                
                // Update dashboard if active
                if (document.getElementById('dashboard').classList.contains('active')) {
                    dashboardManager.updateBettingHistory();
                }
            }

        } catch (error) {
            console.error('Error placing bet:', error);
        }
    }

    // Load user bets
    async loadUserBets() {
        try {
            const response = await safeAPICall(api.getBets.bind(api));
            if (response.success) {
                this.userBets = response.data;
                this.renderBets();
            }
        } catch (error) {
            console.error('Error loading bets:', error);
        }
    }

    // Render bets list
    renderBets() {
        const betsList = document.getElementById('betsList');
        if (!betsList) return;

        if (this.userBets.length === 0) {
            betsList.innerHTML = '<p>No bets placed yet</p>';
            return;
        }

        betsList.innerHTML = this.userBets.map(bet => this.createBetItem(bet)).join('');
    }

    // Create bet item HTML
    createBetItem(bet) {
        const createdDate = new Date(bet.created_at);
        const statusColor = this.getBetStatusColor(bet.status);
        const statusIcon = this.getBetStatusIcon(bet.status);

        return `
            <div class="bet-item">
                <div class="bet-header">
                    <span class="bet-game">Game ID: ${bet.game_id}</span>
                    <span class="bet-status" style="color: ${statusColor}">
                        ${statusIcon} ${bet.status.toUpperCase()}
                    </span>
                </div>
                <div class="bet-details">
                    <p><strong>Amount:</strong> ${parseFloat(bet.amount).toFixed(4)} ${bet.currency}</p>
                    <p><strong>Odds:</strong> ${bet.odds}x</p>
                    <p><strong>Potential Win:</strong> ${parseFloat(bet.potential_win).toFixed(4)} ${bet.currency}</p>
                    <p><strong>Placed:</strong> ${createdDate.toLocaleString()}</p>
                </div>
                ${bet.payout ? `
                    <div class="bet-payout">
                        <strong>Payout:</strong> ${parseFloat(bet.payout).toFixed(4)} ${bet.currency}
                    </div>
                ` : ''}
            </div>
        `;
    }

    // Get bet status color
    getBetStatusColor(status) {
        const colors = {
            pending: '#ffaa00',
            won: '#00ff88',
            lost: '#ff4444',
            void: '#888888',
            cancelled: '#ff4444'
        };
        return colors[status] || '#ffffff';
    }

    // Get bet status icon
    getBetStatusIcon(status) {
        const icons = {
            pending: '⏳',
            won: '🏆',
            lost: '❌',
            void: '⚪',
            cancelled: '🚫'
        };
        return icons[status] || '❓';
    }

    // Clear bet form
    clearBetForm() {
        const selectedOption = document.querySelector('.bet-option.selected');
        const betAmountInput = document.getElementById('betAmount');
        const potentialWinSpan = document.getElementById('potentialWin');

        if (selectedOption) {
            selectedOption.classList.remove('selected');
        }
        if (betAmountInput) {
            betAmountInput.value = '';
        }
        if (potentialWinSpan) {
            potentialWinSpan.textContent = '0.000';
        }
    }

    // Get betting statistics
    getBettingStats() {
        const totalBets = this.userBets.length;
        const wonBets = this.userBets.filter(bet => bet.status === 'won').length;
        const lostBets = this.userBets.filter(bet => bet.status === 'lost').length;
        const pendingBets = this.userBets.filter(bet => bet.status === 'pending').length;
        
        const totalWagered = this.userBets.reduce((sum, bet) => 
            sum + parseFloat(bet.amount), 0);
        const totalWon = this.userBets
            .filter(bet => bet.status === 'won')
            .reduce((sum, bet) => sum + parseFloat(bet.payout || 0), 0);
        const totalLost = this.userBets
            .filter(bet => bet.status === 'lost')
            .reduce((sum, bet) => sum + parseFloat(bet.amount), 0);

        const winRate = totalBets > 0 ? (wonBets / totalBets * 100).toFixed(1) : 0;
        const profit = totalWon - totalLost;

        return {
            totalBets,
            wonBets,
            lostBets,
            pendingBets,
            totalWagered,
            totalWon,
            totalLost,
            winRate,
            profit
        };
    }

    // Setup event listeners
    setupEventListeners() {
        // Place bet button
        const placeBetBtn = document.getElementById('placeBet');
        if (placeBetBtn) {
            placeBetBtn.addEventListener('click', () => {
                this.placeBet();
            });
        }

        // Enter key on bet amount
        const betAmountInput = document.getElementById('betAmount');
        if (betAmountInput) {
            betAmountInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.placeBet();
                }
            });
        }
    }

    // Initialize betting module
    init() {
        this.setupEventListeners();
        this.loadUserBets();
    }
}

// Initialize betting manager
const bettingManager = new BettingManager();
