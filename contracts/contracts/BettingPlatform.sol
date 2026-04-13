// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/utils/math/SafeMath.sol";

/**
 * @title BettingPlatform
 * @dev A comprehensive betting platform with multiple game types and NFT integration
 */
contract BettingPlatform is Ownable, ReentrancyGuard, Pausable {
    using SafeMath for uint256;
    using SafeERC20 for IERC20;

    // Game types
    enum GameType { SPORTS, CASINO, PREDICTION, LIVE }
    enum BetStatus { PENDING, WON, LOST, VOID, CANCELLED }
    enum Currency { ETH, USDT, USDC }

    // Structs
    struct Game {
        uint256 id;
        string name;
        GameType gameType;
        string category;
        uint256 startTime;
        uint256 endTime;
        BetStatus status;
        bytes32 resultHash;
        uint256 minBet;
        uint256 maxBet;
        uint256 liquidityPool;
        uint256 totalVolume;
        bool isActive;
    }

    struct Bet {
        uint256 id;
        uint256 gameId;
        address bettor;
        uint256 amount;
        Currency currency;
        uint256 odds;
        uint256 potentialWin;
        BetStatus status;
        bytes32 selection;
        uint256 timestamp;
    }

    struct NFTCollection {
        uint256 id;
        string name;
        string description;
        address creator;
        uint256 totalSupply;
        uint256 maxSupply;
        uint256 floorPrice;
        uint256 royaltyFee;
        bool isVerified;
        bool isActive;
    }

    // State variables
    uint256 public gameCounter;
    uint256 public betCounter;
    uint256 public collectionCounter;
    uint256 public platformFee = 500; // 5% in basis points
    uint256 public referralBonus = 1000; // 10% in basis points

    address public usdtToken;
    address public usdcToken;
    address public nftContract;

    mapping(uint256 => Game) public games;
    mapping(uint256 => Bet) public bets;
    mapping(uint256 => NFTCollection) public collections;
    mapping(address => uint256) public userReferrals;
    mapping(address => uint256) public userBalancesETH;
    mapping(address => uint256) public userBalancesUSDT;
    mapping(address => uint256) public userBalancesUSDC;

    // Events
    event GameCreated(uint256 indexed gameId, string name, GameType gameType);
    event BetPlaced(uint256 indexed betId, uint256 indexed gameId, address indexed bettor, uint256 amount);
    event BetResolved(uint256 indexed betId, BetStatus status, uint256 payout);
    event NFTCollectionCreated(uint256 indexed collectionId, string name, address indexed creator);
    event Withdrawal(address indexed user, uint256 amount, Currency currency);
    event Deposit(address indexed user, uint256 amount, Currency currency);

    // Modifiers
    modifier validGame(uint256 _gameId) {
        require(games[_gameId].isActive, "Game does not exist or is inactive");
        _;
    }

    modifier validBet(uint256 _betId) {
        require(bets[_betId].bettor != address(0), "Bet does not exist");
        _;
    }

    constructor(address _usdtToken, address _usdcToken) {
        usdtToken = _usdtToken;
        usdcToken = _usdcToken;
        gameCounter = 1;
        betCounter = 1;
        collectionCounter = 1;
    }

    // Game Management Functions
    function createGame(
        string memory _name,
        GameType _gameType,
        string memory _category,
        uint256 _startTime,
        uint256 _endTime,
        uint256 _minBet,
        uint256 _maxBet,
        uint256 _liquidityPool
    ) external onlyOwner returns (uint256) {
        require(_startTime < _endTime, "Invalid time range");
        require(_minBet <= _maxBet, "Invalid bet range");

        games[gameCounter] = Game({
            id: gameCounter,
            name: _name,
            gameType: _gameType,
            category: _category,
            startTime: _startTime,
            endTime: _endTime,
            status: BetStatus.PENDING,
            resultHash: bytes32(0),
            minBet: _minBet,
            maxBet: _maxBet,
            liquidityPool: _liquidityPool,
            totalVolume: 0,
            isActive: true
        });

        emit GameCreated(gameCounter, _name, _gameType);
        return gameCounter++;
    }

    function updateGameStatus(uint256 _gameId, BetStatus _status) external onlyOwner validGame(_gameId) {
        games[_gameId].status = _status;
    }

    function setGameResult(uint256 _gameId, bytes32 _resultHash) external onlyOwner validGame(_gameId) {
        games[_gameId].resultHash = _resultHash;
        games[_gameId].status = BetStatus.WON;
    }

    // Betting Functions
    function placeBet(
        uint256 _gameId,
        uint256 _amount,
        Currency _currency,
        bytes32 _selection,
        address _referral
    ) external payable nonReentrant whenNotPaused validGame(_gameId) returns (uint256) {
        Game storage game = games[_gameId];
        require(block.timestamp < game.endTime, "Betting period has ended");
        require(_amount >= game.minBet && _amount <= game.maxBet, "Bet amount out of range");

        uint256 odds = calculateOdds(_gameId, _selection);
        uint256 potentialWin = _amount.mul(odds).div(10000);

        // Handle payment based on currency
        if (_currency == Currency.ETH) {
            require(msg.value >= _amount, "Insufficient ETH sent");
            userBalancesETH[msg.sender] = userBalancesETH[msg.sender].add(_amount);
        } else if (_currency == Currency.USDT) {
            IERC20(usdtToken).safeTransferFrom(msg.sender, address(this), _amount);
            userBalancesUSDT[msg.sender] = userBalancesUSDT[msg.sender].add(_amount);
        } else if (_currency == Currency.USDC) {
            IERC20(usdcToken).safeTransferFrom(msg.sender, address(this), _amount);
            userBalancesUSDC[msg.sender] = userBalancesUSDC[msg.sender].add(_amount);
        }

        // Create bet
        bets[betCounter] = Bet({
            id: betCounter,
            gameId: _gameId,
            bettor: msg.sender,
            amount: _amount,
            currency: _currency,
            odds: odds,
            potentialWin: potentialWin,
            status: BetStatus.PENDING,
            selection: _selection,
            timestamp: block.timestamp
        });

        // Update game volume
        game.totalVolume = game.totalVolume.add(_amount);

        // Handle referral bonus
        if (_referral != address(0) && userReferrals[_referral] > 0) {
            uint256 referralAmount = _amount.mul(referralBonus).div(10000);
            distributeReferralBonus(_referral, referralAmount, _currency);
        }

        emit BetPlaced(betCounter, _gameId, msg.sender, _amount);
        return betCounter++;
    }

    function resolveBet(uint256 _betId, bool _won) external onlyOwner validBet(_betId) {
        Bet storage bet = bets[_betId];
        require(bet.status == BetStatus.PENDING, "Bet already resolved");

        bet.status = _won ? BetStatus.WON : BetStatus.LOST;

        if (_won) {
            uint256 payout = bet.potentialWin;
            uint256 fee = payout.mul(platformFee).div(10000);
            uint256 netPayout = payout.sub(fee);

            // Distribute winnings
            if (bet.currency == Currency.ETH) {
                userBalancesETH[bet.bettor] = userBalancesETH[bet.bettor].add(netPayout);
            } else if (bet.currency == Currency.USDT) {
                userBalancesUSDT[bet.bettor] = userBalancesUSDT[bet.bettor].add(netPayout);
            } else if (bet.currency == Currency.USDC) {
                userBalancesUSDC[bet.bettor] = userBalancesUSDC[bet.bettor].add(netPayout);
            }

            emit BetResolved(_betId, BetStatus.WON, netPayout);
        } else {
            emit BetResolved(_betId, BetStatus.LOST, 0);
        }
    }

    // NFT Collection Functions
    function createNFTCollection(
        string memory _name,
        string memory _description,
        uint256 _maxSupply,
        uint256 _royaltyFee
    ) external onlyOwner returns (uint256) {
        require(_royaltyFee <= 1000, "Royalty fee too high"); // Max 10%

        collections[collectionCounter] = NFTCollection({
            id: collectionCounter,
            name: _name,
            description: _description,
            creator: msg.sender,
            totalSupply: 0,
            maxSupply: _maxSupply,
            floorPrice: 0,
            royaltyFee: _royaltyFee,
            isVerified: false,
            isActive: true
        });

        emit NFTCollectionCreated(collectionCounter, _name, msg.sender);
        return collectionCounter++;
    }

    // Withdrawal Functions
    function withdraw(uint256 _amount, Currency _currency) external nonReentrant {
        require(_amount > 0, "Amount must be greater than 0");

        if (_currency == Currency.ETH) {
            require(userBalancesETH[msg.sender] >= _amount, "Insufficient ETH balance");
            userBalancesETH[msg.sender] = userBalancesETH[msg.sender].sub(_amount);
            payable(msg.sender).transfer(_amount);
        } else if (_currency == Currency.USDT) {
            require(userBalancesUSDT[msg.sender] >= _amount, "Insufficient USDT balance");
            userBalancesUSDT[msg.sender] = userBalancesUSDT[msg.sender].sub(_amount);
            IERC20(usdtToken).safeTransfer(msg.sender, _amount);
        } else if (_currency == Currency.USDC) {
            require(userBalancesUSDC[msg.sender] >= _amount, "Insufficient USDC balance");
            userBalancesUSDC[msg.sender] = userBalancesUSDC[msg.sender].sub(_amount);
            IERC20(usdcToken).safeTransfer(msg.sender, _amount);
        }

        emit Withdrawal(msg.sender, _amount, _currency);
    }

    // Utility Functions
    function calculateOdds(uint256 _gameId, bytes32 _selection) internal view returns (uint256) {
        // Simplified odds calculation - in production, this would be more sophisticated
        Game storage game = games[_gameId];
        uint256 baseOdds = 20000; // 2.0x in basis points
        
        // Adjust odds based on game type and liquidity
        if (game.gameType == GameType.SPORTS) {
            return baseOdds.add(5000); // 2.5x for sports
        } else if (game.gameType == GameType.CASINO) {
            return baseOdds.add(2000); // 2.2x for casino
        } else if (game.gameType == GameType.PREDICTION) {
            return baseOdds.add(10000); // 3.0x for prediction
        }
        
        return baseOdds;
    }

    function distributeReferralBonus(address _referral, uint256 _amount, Currency _currency) internal {
        if (_currency == Currency.ETH) {
            userBalancesETH[_referral] = userBalancesETH[_referral].add(_amount);
        } else if (_currency == Currency.USDT) {
            userBalancesUSDT[_referral] = userBalancesUSDT[_referral].add(_amount);
        } else if (_currency == Currency.USDC) {
            userBalancesUSDC[_referral] = userBalancesUSDC[_referral].add(_amount);
        }
    }

    // View Functions
    function getActiveGames() external view returns (uint256[] memory) {
        uint256[] memory activeGames = new uint256[](gameCounter);
        uint256 count = 0;
        
        for (uint256 i = 1; i < gameCounter; i++) {
            if (games[i].isActive && games[i].status == BetStatus.PENDING) {
                activeGames[count] = i;
                count++;
            }
        }
        
        // Resize array to actual count
        uint256[] memory result = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = activeGames[i];
        }
        
        return result;
    }

    function getUserBets(address _user) external view returns (uint256[] memory) {
        uint256[] memory userBets = new uint256[](betCounter);
        uint256 count = 0;
        
        for (uint256 i = 1; i < betCounter; i++) {
            if (bets[i].bettor == _user) {
                userBets[count] = i;
                count++;
            }
        }
        
        // Resize array to actual count
        uint256[] memory result = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = userBets[i];
        }
        
        return result;
    }

    // Admin Functions
    function setPlatformFee(uint256 _fee) external onlyOwner {
        require(_fee <= 2000, "Fee too high"); // Max 20%
        platformFee = _fee;
    }

    function setReferralBonus(uint256 _bonus) external onlyOwner {
        require(_bonus <= 5000, "Bonus too high"); // Max 50%
        referralBonus = _bonus;
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    function emergencyWithdraw() external onlyOwner {
        payable(owner()).transfer(address(this).balance);
    }

    // Receive function for ETH deposits
    receive() external payable {
        userBalancesETH[msg.sender] = userBalancesETH[msg.sender].add(msg.value);
        emit Deposit(msg.sender, msg.value, Currency.ETH);
    }
}
