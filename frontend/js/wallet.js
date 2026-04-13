// Wallet Management Module
class WalletManager {
    constructor() {
        this.provider = null;
        this.signer = null;
        this.address = null;
        this.chainId = null;
        this.balance = '0';
        this.isConnected = false;
        this.listeners = new Map();
    }

    // Initialize wallet connection
    async init() {
        if (typeof window.ethereum !== 'undefined') {
            this.provider = new ethers.BrowserProvider(window.ethereum);
            await this.checkExistingConnection();
            this.setupEventListeners();
        } else {
            console.warn('MetaMask is not installed');
        }
    }

    // Check if wallet is already connected
    async checkExistingConnection() {
        try {
            const accounts = await this.provider.send('eth_accounts');
            if (accounts.length > 0) {
                await this.connect();
            }
        } catch (error) {
            console.error('Error checking existing connection:', error);
        }
    }

    // Connect wallet
    async connect() {
        try {
            if (!this.provider) {
                throw new Error('Wallet provider not available');
            }

            const accounts = await this.provider.send('eth_requestAccounts');
            if (accounts.length === 0) {
                throw new Error('No accounts found');
            }

            this.signer = await this.provider.getSigner();
            this.address = await this.signer.getAddress();
            this.chainId = await this.getChainId();
            this.balance = await this.getBalance();
            this.isConnected = true;

            this.updateUI();
            this.emit('connected', { address: this.address, chainId: this.chainId });
            showToast('Wallet connected successfully!', 'success');
            
            return true;
        } catch (error) {
            console.error('Error connecting wallet:', error);
            showToast(error.message || 'Failed to connect wallet', 'error');
            return false;
        }
    }

    // Disconnect wallet
    disconnect() {
        this.provider = null;
        this.signer = null;
        this.address = null;
        this.chainId = null;
        this.balance = '0';
        this.isConnected = false;
        
        this.updateUI();
        this.emit('disconnected');
        showToast('Wallet disconnected', 'success');
    }

    // Get chain ID
    async getChainId() {
        try {
            const network = await this.provider.getNetwork();
            return Number(network.chainId);
        } catch (error) {
            console.error('Error getting chain ID:', error);
            return null;
        }
    }

    // Get balance
    async getBalance() {
        try {
            if (!this.address || !this.provider) return '0';
            const balance = await this.provider.getBalance(this.address);
            return ethers.formatEther(balance);
        } catch (error) {
            console.error('Error getting balance:', error);
            return '0';
        }
    }

    // Update balance
    async updateBalance() {
        this.balance = await this.getBalance();
        this.updateUI();
        this.emit('balanceUpdated', this.balance);
    }

    // Switch network
    async switchNetwork(targetChainId) {
        try {
            await this.provider.send('wallet_switchEthereumChain', [
                { chainId: `0x${targetChainId.toString(16)}` }
            ]);
            this.chainId = targetChainId;
            this.emit('networkChanged', targetChainId);
            return true;
        } catch (error) {
            if (error.code === 4902) {
                // Network not found, try to add it
                return await this.addNetwork(targetChainId);
            }
            console.error('Error switching network:', error);
            showToast('Failed to switch network', 'error');
            return false;
        }
    }

    // Add network
    async addNetwork(chainId) {
        const network = NETWORKS[chainId];
        if (!network) {
            showToast('Unknown network', 'error');
            return false;
        }

        try {
            await this.provider.send('wallet_addEthereumChain', [
                {
                    chainId: `0x${chainId.toString(16)}`,
                    chainName: network.name,
                    rpcUrls: [network.rpcUrl],
                    nativeCurrency: network.nativeCurrency
                }
            ]);
            this.chainId = chainId;
            this.emit('networkChanged', chainId);
            return true;
        } catch (error) {
            console.error('Error adding network:', error);
            showToast('Failed to add network', 'error');
            return false;
        }
    }

    // Send transaction
    async sendTransaction(to, value, data = '0x') {
        try {
            if (!this.signer) {
                throw new Error('Wallet not connected');
            }

            const tx = await this.signer.sendTransaction({
                to,
                value: ethers.parseEther(value),
                data
            });

            showToast('Transaction sent, waiting for confirmation...', 'success');
            const receipt = await tx.wait();
            showToast('Transaction confirmed!', 'success');
            this.emit('transactionConfirmed', receipt);
            return receipt;
        } catch (error) {
            console.error('Error sending transaction:', error);
            showToast(error.message || 'Transaction failed', 'error');
            return null;
        }
    }

    // Sign message
    async signMessage(message) {
        try {
            if (!this.signer) {
                throw new Error('Wallet not connected');
            }

            const signature = await this.signer.signMessage(message);
            return signature;
        } catch (error) {
            console.error('Error signing message:', error);
            showToast(error.message || 'Failed to sign message', 'error');
            return null;
        }
    }

    // Setup event listeners
    setupEventListeners() {
        if (window.ethereum) {
            window.ethereum.on('accountsChanged', (accounts) => {
                if (accounts.length === 0) {
                    this.disconnect();
                } else {
                    this.connect();
                }
            });

            window.ethereum.on('chainChanged', () => {
                window.location.reload();
            });

            window.ethereum.on('disconnect', () => {
                this.disconnect();
            });
        }
    }

    // Update UI elements
    updateUI() {
        const connectBtn = document.getElementById('connectWallet');
        const walletInfoBtn = document.getElementById('walletInfo');
        const walletAddressSpan = document.getElementById('walletAddress');

        if (this.isConnected && this.address) {
            connectBtn.style.display = 'none';
            walletInfoBtn.style.display = 'flex';
            walletAddressSpan.textContent = this.formatAddress(this.address);
        } else {
            connectBtn.style.display = 'flex';
            walletInfoBtn.style.display = 'none';
        }

        // Update balance displays
        this.updateBalanceDisplays();
    }

    // Update balance displays
    updateBalanceDisplays() {
        const ethBalance = document.getElementById('ethBalance');
        if (ethBalance) {
            ethBalance.textContent = parseFloat(this.balance).toFixed(4);
        }
    }

    // Format address for display
    formatAddress(address) {
        if (!address) return '';
        return `${address.slice(0, 6)}...${address.slice(-4)}`;
    }

    // Event system
    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
    }

    emit(event, data) {
        if (this.listeners.has(event)) {
            this.listeners.get(event).forEach(callback => callback(data));
        }
    }

    // Get wallet info
    getWalletInfo() {
        return {
            address: this.address,
            chainId: this.chainId,
            balance: this.balance,
            connected: this.isConnected
        };
    }
}

// Initialize wallet manager
const wallet = new WalletManager();

// Connect wallet button handler
async function connectMetaMask() {
    const modal = document.getElementById('connectModal');
    modal.style.display = 'none';
    
    const success = await wallet.connect();
    if (success) {
        // Check if connected to correct network
        if (wallet.chainId !== CONFIG.BLOCKCHAIN.CHAIN_ID) {
            await wallet.switchNetwork(CONFIG.BLOCKCHAIN.CHAIN_ID);
        }
    }
}

// WalletConnect handler (placeholder for future implementation)
function connectWalletConnect() {
    showToast('WalletConnect integration coming soon!', 'warning');
}

// Show connect modal
function showConnectModal() {
    const modal = document.getElementById('connectModal');
    modal.style.display = 'block';
}

// Initialize wallet on page load
document.addEventListener('DOMContentLoaded', () => {
    wallet.init();
    
    // Setup connect wallet button
    const connectBtn = document.getElementById('connectWallet');
    if (connectBtn) {
        connectBtn.addEventListener('click', showConnectModal);
    }

    // Setup modal close buttons
    const closeButtons = document.querySelectorAll('.close');
    closeButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.target.closest('.modal').style.display = 'none';
        });
    });

    // Close modal on outside click
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.style.display = 'none';
        }
    });
});
