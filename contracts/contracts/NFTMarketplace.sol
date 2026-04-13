// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Royalty.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/utils/math/SafeMath.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/**
 * @title NFTMarketplace
 * @dev A comprehensive NFT marketplace with minting, buying, selling, and auction features
 */
contract NFTMarketplace is ERC721URIStorage, ERC721Royalty, Ownable, ReentrancyGuard, Pausable {
    using SafeMath for uint256;
    using SafeERC20 for IERC20;

    // Enums
    enum Currency { ETH, USDT, USDC }
    enum Rarity { COMMON, UNCOMMON, RARE, EPIC, LEGENDARY }

    // Structs
    struct NFTMetadata {
        string name;
        string description;
        string image;
        Rarity rarity;
        uint256 mintDate;
        address creator;
        uint256 royaltyFee;
    }

    struct Listing {
        uint256 tokenId;
        address seller;
        uint256 price;
        Currency currency;
        bool isActive;
        uint256 listedAt;
    }

    struct Auction {
        uint256 tokenId;
        address seller;
        uint256 startPrice;
        uint256 currentBid;
        address currentBidder;
        uint256 endTime;
        bool isActive;
        Currency currency;
    }

    // State variables
    uint256 public tokenIdCounter;
    uint256 public marketplaceFee = 250; // 2.5% in basis points
    uint256 public minBidIncrement = 500; // 5% minimum bid increment

    address public usdtToken;
    address public usdcToken;

    mapping(uint256 => NFTMetadata) public nftMetadata;
    mapping(uint256 => Listing) public listings;
    mapping(uint256 => Auction) public auctions;
    mapping(uint256 => uint256) public tokenPrices;
    mapping(address => uint256[]) public userNFTs;

    // Events
    event NFTMinted(uint256 indexed tokenId, address indexed creator, string name, Rarity rarity);
    event NFTListed(uint256 indexed tokenId, address indexed seller, uint256 price, Currency currency);
    event NFTSold(uint256 indexed tokenId, address indexed seller, address indexed buyer, uint256 price);
    event AuctionCreated(uint256 indexed tokenId, address indexed seller, uint256 startPrice);
    event BidPlaced(uint256 indexed tokenId, address indexed bidder, uint256 amount);
    event AuctionEnded(uint256 indexed tokenId, address indexed winner, uint256 winningBid);

    // Modifiers
    modifier onlyTokenOwner(uint256 _tokenId) {
        require(ownerOf(_tokenId) == msg.sender, "Not token owner");
        _;
    }

    modifier validToken(uint256 _tokenId) {
        require(_exists(_tokenId), "Token does not exist");
        _;
    }

    modifier activeListing(uint256 _tokenId) {
        require(listings[_tokenId].isActive, "Listing not active");
        require(listings[_tokenId].seller == ownerOf(_tokenId), "Listing seller mismatch");
        _;
    }

    modifier activeAuction(uint256 _tokenId) {
        require(auctions[_tokenId].isActive, "Auction not active");
        require(block.timestamp < auctions[_tokenId].endTime, "Auction ended");
        _;
    }

    constructor(address _usdtToken, address _usdcToken) ERC721("CryptoBetting NFT", "CBNFT") {
        usdtToken = _usdtToken;
        usdcToken = _usdcToken;
        tokenIdCounter = 1;
    }

    // Minting Functions
    function mintNFT(
        string memory _name,
        string memory _description,
        string memory _image,
        Rarity _rarity,
        uint256 _royaltyFee
    ) external whenNotPaused returns (uint256) {
        require(_royaltyFee <= 1000, "Royalty fee too high"); // Max 10%

        uint256 tokenId = tokenIdCounter;
        _safeMint(msg.sender, tokenId);

        nftMetadata[tokenId] = NFTMetadata({
            name: _name,
            description: _description,
            image: _image,
            rarity: _rarity,
            mintDate: block.timestamp,
            creator: msg.sender,
            royaltyFee: _royaltyFee
        });

        // Set royalty for ERC2981
        _setTokenRoyalty(tokenId, msg.sender, _royaltyFee);

        userNFTs[msg.sender].push(tokenId);

        emit NFTMinted(tokenId, msg.sender, _name, _rarity);
        return tokenId;
    }

    // Marketplace Functions
    function listNFT(
        uint256 _tokenId,
        uint256 _price,
        Currency _currency
    ) external onlyTokenOwner(_tokenId) validToken(_tokenId) nonReentrant {
        require(_price > 0, "Price must be greater than 0");
        require(!listings[_tokenId].isActive, "Already listed");
        require(!auctions[_tokenId].isActive, "Token in auction");

        listings[_tokenId] = Listing({
            tokenId: _tokenId,
            seller: msg.sender,
            price: _price,
            currency: _currency,
            isActive: true,
            listedAt: block.timestamp
        });

        tokenPrices[_tokenId] = _price;

        emit NFTListed(_tokenId, msg.sender, _price, _currency);
    }

    function buyNFT(uint256 _tokenId) external payable nonReentrant validToken(_tokenId) activeListing(_tokenId) {
        Listing storage listing = listings[_tokenId];
        address seller = listing.seller;
        uint256 price = listing.price;
        Currency currency = listing.currency;

        require(msg.sender != seller, "Cannot buy your own NFT");

        // Handle payment
        if (currency == Currency.ETH) {
            require(msg.value >= price, "Insufficient ETH sent");
            uint256 fee = price.mul(marketplaceFee).div(10000);
            uint256 sellerAmount = price.sub(fee);
            
            payable(seller).transfer(sellerAmount);
        } else if (currency == Currency.USDT) {
            IERC20(usdtToken).safeTransferFrom(msg.sender, address(this), price);
            uint256 fee = price.mul(marketplaceFee).div(10000);
            uint256 sellerAmount = price.sub(fee);
            
            IERC20(usdtToken).safeTransfer(seller, sellerAmount);
        } else if (currency == Currency.USDC) {
            IERC20(usdcToken).safeTransferFrom(msg.sender, address(this), price);
            uint256 fee = price.mul(marketplaceFee).div(10000);
            uint256 sellerAmount = price.sub(fee);
            
            IERC20(usdcToken).safeTransfer(seller, sellerAmount);
        }

        // Transfer NFT
        _transfer(seller, msg.sender, _tokenId);

        // Update user NFT lists
        _removeFromUserNFTs(seller, _tokenId);
        userNFTs[msg.sender].push(_tokenId);

        // Deactivate listing
        listings[_tokenId].isActive = false;

        emit NFTSold(_tokenId, seller, msg.sender, price);
    }

    function cancelListing(uint256 _tokenId) external onlyTokenOwner(_tokenId) activeListing(_tokenId) {
        listings[_tokenId].isActive = false;
    }

    // Auction Functions
    function createAuction(
        uint256 _tokenId,
        uint256 _startPrice,
        uint256 _duration,
        Currency _currency
    ) external onlyTokenOwner(_tokenId) validToken(_tokenId) nonReentrant {
        require(_startPrice > 0, "Start price must be greater than 0");
        require(!listings[_tokenId].isActive, "Token is listed");
        require(!auctions[_tokenId].isActive, "Auction already exists");

        uint256 endTime = block.timestamp.add(_duration);

        auctions[_tokenId] = Auction({
            tokenId: _tokenId,
            seller: msg.sender,
            startPrice: _startPrice,
            currentBid: 0,
            currentBidder: address(0),
            endTime: endTime,
            isActive: true,
            currency: _currency
        });

        emit AuctionCreated(_tokenId, msg.sender, _startPrice);
    }

    function placeBid(uint256 _tokenId) external payable nonReentrant validToken(_tokenId) activeAuction(_tokenId) {
        Auction storage auction = auctions[_tokenId];
        uint256 bidAmount = auction.currency == Currency.ETH ? msg.value : 0;

        require(msg.sender != auction.seller, "Seller cannot bid");
        require(msg.sender != auction.currentBidder, "Already highest bidder");

        if (auction.currency == Currency.USDT) {
            bidAmount = msg.value; // This would need to be handled differently for ERC20 tokens
            IERC20(usdtToken).safeTransferFrom(msg.sender, address(this), msg.value);
        } else if (auction.currency == Currency.USDC) {
            bidAmount = msg.value; // This would need to be handled differently for ERC20 tokens
            IERC20(usdcToken).safeTransferFrom(msg.sender, address(this), msg.value);
        }

        uint256 minBid = auction.currentBid.add(
            auction.currentBid.mul(minBidIncrement).div(10000)
        ).add(1);

        if (auction.currentBid == 0) {
            minBid = auction.startPrice;
        }

        require(bidAmount >= minBid, "Bid too low");

        // Refund previous bidder if exists
        if (auction.currentBidder != address(0)) {
            if (auction.currency == Currency.ETH) {
                payable(auction.currentBidder).transfer(auction.currentBid);
            } else if (auction.currency == Currency.USDT) {
                IERC20(usdtToken).safeTransfer(auction.currentBidder, auction.currentBid);
            } else if (auction.currency == Currency.USDC) {
                IERC20(usdcToken).safeTransfer(auction.currentBidder, auction.currentBid);
            }
        }

        // Update auction
        auction.currentBid = bidAmount;
        auction.currentBidder = msg.sender;

        emit BidPlaced(_tokenId, msg.sender, bidAmount);
    }

    function endAuction(uint256 _tokenId) external nonReentrant validToken(_tokenId) {
        Auction storage auction = auctions[_tokenId];
        require(auction.isActive, "Auction not active");
        require(block.timestamp >= auction.endTime, "Auction not ended");

        address seller = auction.seller;
        address winner = auction.currentBidder;
        uint256 winningBid = auction.currentBid;

        if (winner != address(0)) {
            // Handle payment to seller
            uint256 fee = winningBid.mul(marketplaceFee).div(10000);
            uint256 sellerAmount = winningBid.sub(fee);

            if (auction.currency == Currency.ETH) {
                payable(seller).transfer(sellerAmount);
            } else if (auction.currency == Currency.USDT) {
                IERC20(usdtToken).safeTransfer(seller, sellerAmount);
            } else if (auction.currency == Currency.USDC) {
                IERC20(usdcToken).safeTransfer(seller, sellerAmount);
            }

            // Transfer NFT to winner
            _transfer(seller, winner, _tokenId);

            // Update user NFT lists
            _removeFromUserNFTs(seller, _tokenId);
            userNFTs[winner].push(_tokenId);

            emit AuctionEnded(_tokenId, winner, winningBid);
        }

        // Deactivate auction
        auction.isActive = false;
    }

    // View Functions
    function getUserNFTs(address _user) external view returns (uint256[] memory) {
        return userNFTs[_user];
    }

    function getActiveListings() external view returns (uint256[] memory) {
        uint256[] memory activeListings = new uint256[](tokenIdCounter);
        uint256 count = 0;

        for (uint256 i = 1; i < tokenIdCounter; i++) {
            if (listings[i].isActive) {
                activeListings[count] = i;
                count++;
            }
        }

        // Resize array
        uint256[] memory result = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = activeListings[i];
        }

        return result;
    }

    function getActiveAuctions() external view returns (uint256[] memory) {
        uint256[] memory activeAuctions = new uint256[](tokenIdCounter);
        uint256 count = 0;

        for (uint256 i = 1; i < tokenIdCounter; i++) {
            if (auctions[i].isActive && block.timestamp < auctions[i].endTime) {
                activeAuctions[count] = i;
                count++;
            }
        }

        // Resize array
        uint256[] memory result = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = activeAuctions[i];
        }

        return result;
    }

    // Internal Functions
    function _removeFromUserNFTs(address _user, uint256 _tokenId) internal {
        uint256[] storage userTokens = userNFTs[_user];
        for (uint256 i = 0; i < userTokens.length; i++) {
            if (userTokens[i] == _tokenId) {
                userTokens[i] = userTokens[userTokens.length - 1];
                userTokens.pop();
                break;
            }
        }
    }

    // Admin Functions
    function setMarketplaceFee(uint256 _fee) external onlyOwner {
        require(_fee <= 1000, "Fee too high"); // Max 10%
        marketplaceFee = _fee;
    }

    function setMinBidIncrement(uint256 _increment) external onlyOwner {
        require(_increment <= 5000, "Increment too high"); // Max 50%
        minBidIncrement = _increment;
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    // Override required functions
    function tokenURI(uint256 tokenId) public view override(ERC721URIStorage) returns (string memory) {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId) public view override(ERC721, ERC721Royalty) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
