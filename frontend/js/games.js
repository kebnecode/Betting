// Games Module
class GamesManager {
    constructor() {
        this.games = [];
        this.currentFilter = 'all';
        this.selectedGame = null;
    }

    // Load games from API
    async loadGames() {
        try {
            const response = await safeAPICall(api.getGames.bind(api));
            if (response.success) {
                this.games = response.data;
                this.renderGames();
            }
        } catch (error) {
            console.error('Error loading games:', error);
        }
    }

    // Render games grid
    renderGames() {
        const gamesGrid = document.getElementById('gamesGrid');
        if (!gamesGrid) return;

        const filteredGames = this.filterGames(this.games, this.currentFilter);
        
        gamesGrid.innerHTML = filteredGames.map(game => this.createGameCard(game)).join('');
        
        // Add click handlers
        gamesGrid.querySelectorAll('.game-card').forEach(card => {
            card.addEventListener('click', () => {
                const gameId = card.dataset.gameId;
                this.selectGame(gameId);
            });
        });
    }

    // Create game card HTML
    createGameCard(game) {
        const startTime = new Date(game.start_time);
        const statusColor = this.getStatusColor(game.status);
        const gameTypeLabel = this.getGameTypeLabel(game.type);

        return `
            <div class="game-card fade-in" data-game-id="${game.id}">
                <div class="game-header">
                    <h3 class="game-title">${game.name}</h3>
                    <span class="game-type">${gameTypeLabel}</span>
                </div>
                <div class="game-details">
                    <p><i class="fas fa-clock"></i> ${startTime.toLocaleString()}</p>
                    <p><i class="fas fa-trophy"></i> ${game.category}</p>
                    ${game.home_team && game.away_team ? `
                        <p><i class="fas fa-users"></i> ${game.home_team} vs ${game.away_team}</p>
                    ` : ''}
                </div>
                <div class="game-status">
                    <span class="status-badge" style="color: ${statusColor}">${game.status.toUpperCase()}</span>
                </div>
                <div class="game-odds">
                    ${this.renderOdds(game.odds)}
                </div>
                <div class="game-stats">
                    <p><i class="fas fa-coins"></i> Pool: ${parseFloat(game.liquidity_pool).toFixed(4)} ETH</p>
                    <p><i class="fas fa-chart-line"></i> Volume: ${parseFloat(game.total_volume).toFixed(4)} ETH</p>
                </div>
            </div>
        `;
    }

    // Render odds display
    renderOdds(odds) {
        if (!odds || typeof odds !== 'object') return '<p>Odds not available</p>';
        
        return Object.entries(odds).map(([key, value]) => `
            <div class="odd-item">
                <span class="odd-label">${key.replace('_', ' ').toUpperCase()}</span>
                <span class="odd-value">${value}</span>
            </div>
        `).join('');
    }

    // Filter games
    filterGames(games, filter) {
        if (filter === 'all') return games;
        return games.filter(game => game.type === filter);
    }

    // Get status color
    getStatusColor(status) {
        const colors = {
            upcoming: '#00d4ff',
            live: '#00ff88',
            finished: '#ffaa00',
            cancelled: '#ff4444'
        };
        return colors[status] || '#ffffff';
    }

    // Get game type label
    getGameTypeLabel(type) {
        const labels = {
            sports: 'Sports',
            casino: 'Casino',
            prediction: 'Prediction',
            live: 'Live'
        };
        return labels[type] || type;
    }

    // Select game for betting
    selectGame(gameId) {
        const game = this.games.find(g => g.id == gameId);
        if (!game) return;

        this.selectedGame = game;
        this.showGameDetails(game);
        showSection('betting');
    }

    // Show game details in betting interface
    showGameDetails(game) {
        const gameTitle = document.getElementById('gameTitle');
        const gameDetails = document.getElementById('gameDetails');
        const betForm = document.getElementById('betForm');
        const betOptions = document.getElementById('betOptions');

        if (!gameTitle || !gameDetails || !betForm || !betOptions) return;

        gameTitle.textContent = game.name;
        
        const startTime = new Date(game.start_time);
        gameDetails.innerHTML = `
            <div class="game-info">
                <p><strong>Type:</strong> ${this.getGameTypeLabel(game.type)}</p>
                <p><strong>Category:</strong> ${game.category}</p>
                <p><strong>Start Time:</strong> ${startTime.toLocaleString()}</p>
                ${game.home_team && game.away_team ? `
                    <p><strong>Teams:</strong> ${game.home_team} vs ${game.away_team}</p>
                ` : ''}
                <p><strong>Liquidity Pool:</strong> ${parseFloat(game.liquidity_pool).toFixed(4)} ETH</p>
                <p><strong>Min Bet:</strong> ${parseFloat(game.min_bet).toFixed(4)} ETH</p>
                <p><strong>Max Bet:</strong> ${parseFloat(game.max_bet).toFixed(4)} ETH</p>
            </div>
        `;

        // Render betting options
        this.renderBettingOptions(game.odds);
        
        // Show betting form
        betForm.style.display = 'block';
    }

    // Render betting options
    renderBettingOptions(odds) {
        const betOptions = document.getElementById('betOptions');
        if (!betOptions) return;

        if (!odds || typeof odds !== 'object') {
            betOptions.innerHTML = '<p>No betting options available</p>';
            return;
        }

        betOptions.innerHTML = Object.entries(odds).map(([key, value]) => `
            <div class="bet-option" data-selection="${key}" data-odds="${value}">
                <div class="option-header">
                    <span class="option-name">${key.replace('_', ' ').toUpperCase()}</span>
                    <span class="option-odds">${value}x</span>
                </div>
                <div class="option-description">
                    ${this.getOptionDescription(key)}
                </div>
            </div>
        `).join('');

        // Add click handlers for bet options
        betOptions.querySelectorAll('.bet-option').forEach(option => {
            option.addEventListener('click', () => {
                // Remove previous selection
                betOptions.querySelectorAll('.bet-option').forEach(opt => {
                    opt.classList.remove('selected');
                });
                
                // Add selection to clicked option
                option.classList.add('selected');
                
                // Update potential win calculation
                this.updatePotentialWin();
            });
        });
    }

    // Get option description
    getOptionDescription(key) {
        const descriptions = {
            home_win: 'Bet on the home team to win',
            away_win: 'Bet on the away team to win',
            draw: 'Bet on a draw',
            over_2_5: 'Bet on over 2.5 goals',
            under_2_5: 'Bet on under 2.5 goals',
            yes: 'Bet on yes',
            no: 'Bet on no'
        };
        return descriptions[key] || 'Place your bet on this outcome';
    }

    // Update potential win calculation
    updatePotentialWin() {
        const selectedOption = document.querySelector('.bet-option.selected');
        const betAmountInput = document.getElementById('betAmount');
        const potentialWinSpan = document.getElementById('potentialWin');

        if (!selectedOption || !betAmountInput || !potentialWinSpan) return;

        const odds = parseFloat(selectedOption.dataset.odds);
        const amount = parseFloat(betAmountInput.value) || 0;
        const potentialWin = amount * odds;

        potentialWinSpan.textContent = potentialWin.toFixed(4);
    }

    // Setup event listeners
    setupEventListeners() {
        // Filter buttons
        const filterButtons = document.querySelectorAll('.filter-btn');
        filterButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                // Remove active class from all buttons
                filterButtons.forEach(b => b.classList.remove('active'));
                // Add active class to clicked button
                btn.classList.add('active');
                
                // Update filter and re-render
                this.currentFilter = btn.dataset.filter;
                this.renderGames();
            });
        });

        // Bet amount input
        const betAmountInput = document.getElementById('betAmount');
        if (betAmountInput) {
            betAmountInput.addEventListener('input', () => {
                this.updatePotentialWin();
            });
        }

        // Currency selector
        const currencySelect = document.getElementById('betCurrency');
        if (currencySelect) {
            currencySelect.addEventListener('change', () => {
                this.updatePotentialWin();
            });
        }
    }

    // Initialize games module
    init() {
        this.loadGames();
        this.setupEventListeners();
    }
}

// Initialize games manager
const gamesManager = new GamesManager();

// Auto-refresh games every 30 seconds
setInterval(() => {
    if (document.getElementById('games').classList.contains('active')) {
        gamesManager.loadGames();
    }
}, 30000);
