// Configuration constants
const CONFIG = {
    // API Configuration
    API_BASE_URL: 'http://localhost:8000',
    
    // Blockchain Configuration
    BLOCKCHAIN: {
        CHAIN_ID: 31337, // Localhost
        CHAIN_NAME: 'Localhost',
        RPC_URL: 'http://localhost:8545',
        BLOCK_EXPLORER_URL: 'http://localhost:8545'
    },
    
    // Contract Addresses (will be populated after deployment)
    CONTRACTS: {
        BETTING_PLATFORM: null,
        NFT_MARKETPLACE: null,
        USDT_TOKEN: null,
        USDC_TOKEN: null
    },
    
    // Game Configuration
    GAMES: {
        MIN_BET_AMOUNT: 0.001,
        MAX_BET_AMOUNT: 1000,
        PLATFORM_FEE: 0.05, // 5%
        REFERRAL_BONUS: 0.10 // 10%
    },
    
    // NFT Configuration
    NFT: {
        MINTING_FEE: 0.01, // ETH
        MARKETPLACE_FEE: 0.025, // 2.5%
        MIN_BID_INCREMENT: 0.05 // 5%
    },
    
    // UI Configuration
    UI: {
        TOAST_DURATION: 4000,
        LOADING_TIMEOUT: 30000,
        ANIMATION_DURATION: 300
    },
    
    // Payment Configuration
    PAYMENTS: {
        PAYSTACK_PUBLIC_KEY: 'pk_test_your_paystack_key',
        SUPPORTED_CURRENCIES: ['ETH', 'USDT', 'USDC'],
        MIN_DEPOSIT: 0.001,
        MAX_DEPOSIT: 10000
    }
};

// Game Types
const GAME_TYPES = {
    SPORTS: 'sports',
    CASINO: 'casino',
    PREDICTION: 'prediction',
    LIVE: 'live'
};

// Bet Status
const BET_STATUS = {
    PENDING: 'pending',
    WON: 'won',
    LOST: 'lost',
    VOID: 'void',
    CANCELLED: 'cancelled'
};

// NFT Rarity
const NFT_RARITY = {
    COMMON: 'common',
    UNCOMMON: 'uncommon',
    RARE: 'rare',
    EPIC: 'epic',
    LEGENDARY: 'legendary'
};

// Transaction Types
const TRANSACTION_TYPES = {
    DEPOSIT: 'deposit',
    WITHDRAWAL: 'withdrawal',
    BET: 'bet',
    WIN: 'win',
    LOSS: 'loss',
    NFT_PURCHASE: 'nft_purchase',
    NFT_SALE: 'nft_sale',
    NFT_MINT: 'nft_mint',
    FEE: 'fee'
};

// Error Messages
const ERROR_MESSAGES = {
    WALLET_NOT_CONNECTED: 'Please connect your wallet first',
    INSUFFICIENT_BALANCE: 'Insufficient balance',
    INVALID_AMOUNT: 'Invalid amount',
    TRANSACTION_FAILED: 'Transaction failed',
    NETWORK_ERROR: 'Network error. Please try again',
    INVALID_GAME: 'Invalid game selected',
    BET_ALREADY_PLACED: 'Bet already placed for this game',
    AUSSION_ENDED: 'Auction has ended',
    NFT_NOT_OWNED: 'You do not own this NFT',
    INVALID_SIGNATURE: 'Invalid signature'
};

// Success Messages
const SUCCESS_MESSAGES = {
    WALLET_CONNECTED: 'Wallet connected successfully',
    BET_PLACED: 'Bet placed successfully',
    TRANSACTION_CONFIRMED: 'Transaction confirmed',
    NFT_MINTED: 'NFT minted successfully',
    NFT_LISTED: 'NFT listed successfully',
    WITHDRAWAL_PROCESSED: 'Withdrawal processed successfully'
};

// Network Configuration
const NETWORKS = {
    1: {
        name: 'Ethereum Mainnet',
        rpcUrl: 'https://mainnet.infura.io/v3/',
        chainId: 1,
        nativeCurrency: {
            name: 'Ether',
            symbol: 'ETH',
            decimals: 18
        }
    },
    5: {
        name: 'Goerli Testnet',
        rpcUrl: 'https://goerli.infura.io/v3/',
        chainId: 5,
        nativeCurrency: {
            name: 'Goerli Ether',
            symbol: 'ETH',
            decimals: 18
        }
    },
    11155111: {
        name: 'Sepolia Testnet',
        rpcUrl: 'https://sepolia.infura.io/v3/',
        chainId: 11155111,
        nativeCurrency: {
            name: 'Sepolia Ether',
            symbol: 'ETH',
            decimals: 18
        }
    },
    137: {
        name: 'Polygon Mainnet',
        rpcUrl: 'https://polygon-rpc.com/',
        chainId: 137,
        nativeCurrency: {
            name: 'MATIC',
            symbol: 'MATIC',
            decimals: 18
        }
    },
    31337: {
        name: 'Localhost',
        rpcUrl: 'http://127.0.0.1:8545',
        chainId: 31337,
        nativeCurrency: {
            name: 'Ether',
            symbol: 'ETH',
            decimals: 18
        }
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CONFIG, GAME_TYPES, BET_STATUS, NFT_RARITY, TRANSACTION_TYPES, ERROR_MESSAGES, SUCCESS_MESSAGES, NETWORKS };
}
