// NFT Module
class NFTManager {
    constructor() {
        this.nfts = [];
        this.collections = [];
        this.userNFTs = [];
        this.currentFilter = 'all';
        this.selectedNFT = null;
    }

    // Load NFT collections
    async loadCollections() {
        try {
            const response = await safeAPICall(api.getNFTCollections.bind(api));
            if (response.success) {
                this.collections = response.data;
            }
        } catch (error) {
            console.error('Error loading collections:', error);
        }
    }

    // Load NFTs
    async loadNFTs() {
        try {
            const response = await safeAPICall(api.getNFT.bind(api, ''));
            if (response.success) {
                this.nfts = response.data;
                this.renderNFTs();
            }
        } catch (error) {
            console.error('Error loading NFTs:', error);
        }
    }

    // Load user NFTs
    async loadUserNFTs() {
        try {
            const response = await safeAPICall(api.getNFTs.bind(api));
            if (response.success) {
                this.userNFTs = response.data;
            }
        } catch (error) {
            console.error('Error loading user NFTs:', error);
        }
    }

    // Render NFTs grid
    renderNFTs() {
        const nftGrid = document.getElementById('nftGrid');
        if (!nftGrid) return;

        const filteredNFTs = this.filterNFTs(this.nfts, this.currentFilter);
        
        nftGrid.innerHTML = filteredNFTs.map(nft => this.createNFTCard(nft)).join('');
        
        // Add click handlers
        nftGrid.querySelectorAll('.nft-card').forEach(card => {
            card.addEventListener('click', () => {
                const nftId = card.dataset.nftId;
                this.showNFTDetails(nftId);
            });
        });
    }

    // Create NFT card HTML
    createNFTCard(nft) {
        const rarityColor = this.getRarityColor(nft.rarity);
        const priceDisplay = nft.current_price ? 
            `${parseFloat(nft.current_price).toFixed(4)} ${nft.currency}` : 
            'Not for sale';

        return `
            <div class="nft-card fade-in" data-nft-id="${nft.id}">
                <div class="nft-image-container">
                    <img src="${nft.image_url || '/assets/placeholder-nft.png'}" 
                         alt="${nft.name}" 
                         class="nft-image"
                         onerror="this.src='/assets/placeholder-nft.png'">
                    <div class="nft-overlay">
                        <span class="nft-rarity" style="color: ${rarityColor}">
                            ${nft.rarity.toUpperCase()}
                        </span>
                    </div>
                </div>
                <div class="nft-info">
                    <h4 class="nft-name">${nft.name}</h4>
                    <p class="nft-collection">Collection ID: ${nft.collection_id}</p>
                    <div class="nft-price">
                        <i class="fas fa-tag"></i> ${priceDisplay}
                    </div>
                    ${nft.is_for_sale ? '<span class="sale-badge">FOR SALE</span>' : ''}
                </div>
            </div>
        `;
    }

    // Show NFT details modal
    async showNFTDetails(nftId) {
        try {
            const response = await safeAPICall(api.getNFT.bind(api, nftId));
            if (response.success) {
                this.selectedNFT = response.data;
                this.renderNFTModal(response.data);
                const modal = document.getElementById('nftModal');
                modal.style.display = 'block';
            }
        } catch (error) {
            console.error('Error loading NFT details:', error);
        }
    }

    // Render NFT modal
    renderNFTModal(nft) {
        const modalTitle = document.getElementById('nftModalTitle');
        const modalContent = document.getElementById('nftModalContent');

        if (!modalTitle || !modalContent) return;

        modalTitle.textContent = nft.name;
        
        const rarityColor = this.getRarityColor(nft.rarity);
        const isOwner = wallet.address && nft.owner_id && this.checkOwnership(nft);
        
        modalContent.innerHTML = `
            <div class="nft-modal-content">
                <div class="nft-modal-image">
                    <img src="${nft.image_url || '/assets/placeholder-nft.png'}" 
                         alt="${nft.name}"
                         onerror="this.src='/assets/placeholder-nft.png'">
                </div>
                <div class="nft-modal-details">
                    <h3>${nft.name}</h3>
                    <p class="nft-description">${nft.description || 'No description available'}</p>
                    
                    <div class="nft-attributes">
                        <div class="attribute">
                            <span class="attribute-label">Rarity:</span>
                            <span class="attribute-value" style="color: ${rarityColor}">
                                ${nft.rarity.toUpperCase()}
                            </span>
                        </div>
                        <div class="attribute">
                            <span class="attribute-label">Collection:</span>
                            <span class="attribute-value">${nft.collection_id}</span>
                        </div>
                        <div class="attribute">
                            <span class="attribute-label">Token ID:</span>
                            <span class="attribute-value">${nft.token_id}</span>
                        </div>
                        <div class="attribute">
                            <span class="attribute-label">Minted:</span>
                            <span class="attribute-value">${new Date(nft.mint_date).toLocaleDateString()}</span>
                        </div>
                    </div>

                    ${nft.current_price ? `
                        <div class="nft-price-info">
                            <span class="price-label">Current Price:</span>
                            <span class="price-value">
                                ${parseFloat(nft.current_price).toFixed(4)} ${nft.currency}
                            </span>
                        </div>
                    ` : ''}

                    <div class="nft-actions">
                        ${isOwner ? `
                            ${!nft.is_for_sale ? `
                                <button class="btn btn-primary" onclick="nftManager.showListNFT(${nft.id})">
                                    <i class="fas fa-tag"></i> List for Sale
                                </button>
                            ` : `
                                <button class="btn btn-secondary" onclick="nftManager.unlistNFT(${nft.id})">
                                    <i class="fas fa-times"></i> Unlist
                                </button>
                            `}
                            <button class="btn btn-secondary" onclick="nftManager.transferNFT(${nft.id})">
                                <i class="fas fa-exchange-alt"></i> Transfer
                            </button>
                        ` : nft.is_for_sale ? `
                            <button class="btn btn-primary" onclick="nftManager.buyNFT(${nft.id})">
                                <i class="fas fa-shopping-cart"></i> Buy Now
                            </button>
                            <button class="btn btn-secondary" onclick="nftManager.makeBid(${nft.id})">
                                <i class="fas fa-gavel"></i> Make Bid
                            </button>
                        ` : `
                            <button class="btn btn-secondary" disabled>
                                <i class="fas fa-lock"></i> Not for Sale
                            </button>
                        `}
                    </div>
                </div>
            </div>
        `;
    }

    // Check if user owns NFT
    checkOwnership(nft) {
        return this.userNFTs.some(userNFT => userNFT.id === nft.id);
    }

    // Get rarity color
    getRarityColor(rarity) {
        const colors = {
            common: '#888888',
            uncommon: '#00ff88',
            rare: '#0088ff',
            epic: '#ff00ff',
            legendary: '#ffaa00'
        };
        return colors[rarity] || '#ffffff';
    }

    // Filter NFTs
    filterNFTs(nfts, filter) {
        if (filter === 'all') return nfts;
        return nfts.filter(nft => nft.category === filter);
    }

    // Mint new NFT
    async mintNFT(nftData) {
        try {
            if (!wallet.isConnected) {
                showToast(ERROR_MESSAGES.WALLET_NOT_CONNECTED, 'error');
                return;
            }

            // Sign message for verification
            const message = `Mint NFT: ${nftData.name}`;
            const signature = await wallet.signMessage(message);

            if (!signature) {
                showToast('Failed to sign message', 'error');
                return;
            }

            const response = await safeAPICall(api.mintNFT.bind(api), {
                ...nftData,
                signature,
                message,
                wallet_address: wallet.address
            });

            if (response.success) {
                showToast(SUCCESS_MESSAGES.NFT_MINTED, 'success');
                await this.loadUserNFTs();
                await this.loadNFTs();
                
                // Close mint modal if open
                const modal = document.getElementById('mintModal');
                if (modal) modal.style.display = 'none';
            }

        } catch (error) {
            console.error('Error minting NFT:', error);
        }
    }

    // Buy NFT
    async buyNFT(nftId) {
        try {
            if (!wallet.isConnected) {
                showToast(ERROR_MESSAGES.WALLET_NOT_CONNECTED, 'error');
                return;
            }

            const nft = this.nfts.find(n => n.id === nftId);
            if (!nft) return;

            // Confirm purchase
            const confirmed = confirm(`Are you sure you want to buy ${nft.name} for ${parseFloat(nft.current_price).toFixed(4)} ${nft.currency}?`);
            if (!confirmed) return;

            // Sign message
            const message = `Buy NFT ${nftId} for ${nft.current_price} ${nft.currency}`;
            const signature = await wallet.signMessage(message);

            if (!signature) {
                showToast('Failed to sign message', 'error');
                return;
            }

            const response = await safeAPICall(api.buyNFT.bind(api, nftId), {
                signature,
                message,
                wallet_address: wallet.address
            });

            if (response.success) {
                showToast('NFT purchased successfully!', 'success');
                await this.loadUserNFTs();
                await this.loadNFTs();
                
                // Close modal
                document.getElementById('nftModal').style.display = 'none';
            }

        } catch (error) {
            console.error('Error buying NFT:', error);
        }
    }

    // Show list NFT form
    showListNFT(nftId) {
        const nft = this.userNFTs.find(n => n.id === nftId);
        if (!nft) return;

        const price = prompt(`Enter listing price for ${nft.name} (in ETH):`);
        if (!price || parseFloat(price) <= 0) return;

        this.listNFT(nftId, price, 'ETH');
    }

    // List NFT for sale
    async listNFT(nftId, price, currency) {
        try {
            const message = `List NFT ${nftId} for ${price} ${currency}`;
            const signature = await wallet.signMessage(message);

            if (!signature) {
                showToast('Failed to sign message', 'error');
                return;
            }

            const response = await safeAPICall(api.sellNFT.bind(api, nftId), {
                price: price.toString(),
                currency,
                signature,
                message,
                wallet_address: wallet.address
            });

            if (response.success) {
                showToast(SUCCESS_MESSAGES.NFT_LISTED, 'success');
                await this.loadUserNFTs();
                await this.loadNFTs();
            }

        } catch (error) {
            console.error('Error listing NFT:', error);
        }
    }

    // Unlist NFT
    async unlistNFT(nftId) {
        try {
            const confirmed = confirm('Are you sure you want to unlist this NFT?');
            if (!confirmed) return;

            const message = `Unlist NFT ${nftId}`;
            const signature = await wallet.signMessage(message);

            if (!signature) {
                showToast('Failed to sign message', 'error');
                return;
            }

            const response = await safeAPICall(api.sellNFT.bind(api, nftId), {
                is_for_sale: false,
                signature,
                message,
                wallet_address: wallet.address
            });

            if (response.success) {
                showToast('NFT unlisted successfully', 'success');
                await this.loadUserNFTs();
                await this.loadNFTs();
            }

        } catch (error) {
            console.error('Error unlisting NFT:', error);
        }
    }

    // Setup event listeners
    setupEventListeners() {
        // Filter buttons
        const filterButtons = document.querySelectorAll('.nft-filters .filter-btn');
        filterButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                filterButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                
                this.currentFilter = btn.dataset.filter;
                this.renderNFTs();
            });
        });

        // Mint NFT button
        const mintBtn = document.getElementById('mintNFT');
        if (mintBtn) {
            mintBtn.addEventListener('click', () => {
                this.showMintModal();
            });
        }

        // My NFTs button
        const myNFTsBtn = document.getElementById('myNFTs');
        if (myNFTsBtn) {
            myNFTsBtn.addEventListener('click', () => {
                this.showMyNFTs();
            });
        }
    }

    // Show mint modal
    showMintModal() {
        // Create mint modal HTML
        const modalHTML = `
            <div id="mintModal" class="modal">
                <div class="modal-content">
                    <span class="close" onclick="this.closest('.modal').style.display='none'">&times;</span>
                    <h2>Mint New NFT</h2>
                    <form id="mintForm" class="mint-form">
                        <div class="form-group">
                            <label for="nftName">NFT Name</label>
                            <input type="text" id="nftName" required>
                        </div>
                        <div class="form-group">
                            <label for="nftDescription">Description</label>
                            <textarea id="nftDescription" rows="3"></textarea>
                        </div>
                        <div class="form-group">
                            <label for="nftImage">Image URL</label>
                            <input type="url" id="nftImage" placeholder="https://example.com/image.png">
                        </div>
                        <div class="form-group">
                            <label for="nftRarity">Rarity</label>
                            <select id="nftRarity">
                                <option value="common">Common</option>
                                <option value="uncommon">Uncommon</option>
                                <option value="rare">Rare</option>
                                <option value="epic">Epic</option>
                                <option value="legendary">Legendary</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="nftRoyalty">Royalty Fee (%)</label>
                            <input type="number" id="nftRoyalty" min="0" max="10" step="0.1" value="2.5">
                        </div>
                        <button type="submit" class="btn btn-primary">
                            <i class="fas fa-plus"></i> Mint NFT
                        </button>
                    </form>
                </div>
            </div>
        `;

        // Add modal to body
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // Show modal
        document.getElementById('mintModal').style.display = 'block';

        // Setup form handler
        const form = document.getElementById('mintForm');
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleMintSubmit();
        });
    }

    // Handle mint form submission
    handleMintSubmit() {
        const formData = {
            name: document.getElementById('nftName').value,
            description: document.getElementById('nftDescription').value,
            image_url: document.getElementById('nftImage').value,
            rarity: document.getElementById('nftRarity').value,
            royalty_fee: parseFloat(document.getElementById('nftRoyalty').value)
        };

        if (!formData.name) {
            showToast('NFT name is required', 'error');
            return;
        }

        this.mintNFT(formData);
    }

    // Show user's NFTs
    showMyNFTs() {
        // This would navigate to a page showing only user's NFTs
        showToast('My NFTs view coming soon!', 'info');
    }

    // Initialize NFT module
    init() {
        this.setupEventListeners();
        this.loadCollections();
        this.loadNFTs();
        if (wallet.isConnected) {
            this.loadUserNFTs();
        }

        // Listen for wallet connection
        wallet.on('connected', () => {
            this.loadUserNFTs();
        });
    }
}

// Initialize NFT manager
const nftManager = new NFTManager();
