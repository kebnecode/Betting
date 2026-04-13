# Crypto Betting & NFT Platform - Deployment Guide

## Overview

This guide covers the complete deployment of the Crypto Betting & NFT Platform, including database setup, smart contract deployment, backend configuration, and frontend deployment.

## Prerequisites

### System Requirements
- **Node.js** 16.0 or higher
- **PHP** 8.1 or higher
- **MySQL** 8.0 or higher
- **Composer** for PHP package management
- **Git** for version control

### Required Software
- **MetaMask** browser extension
- **Web browser** (Chrome, Firefox, or Brave recommended)

## Quick Start (Windows)

1. **Clone and Setup**
   ```bash
   git clone <repository-url>
   cd Betting
   start.bat
   ```

2. **Follow the on-screen instructions**
   - The script will automatically start all services
   - Open your browser to http://localhost:3000
   - Connect your MetaMask wallet

## Manual Setup

### 1. Database Setup

```sql
-- Create database
CREATE DATABASE crypto_betting;

-- Import schema
mysql -u root -p crypto_betting < backend/database/schema.sql
```

### 2. Backend Configuration

```bash
cd backend
composer install
cp ../.env.example .env
```

Edit `.env` file with your credentials:
```env
DB_HOST=localhost
DB_NAME=crypto_betting
DB_USER=root
DB_PASSWORD=your_password
JWT_SECRET=your-secret-key
```

### 3. Smart Contract Deployment

```bash
cd contracts
npm install
npx hardhat compile
npx hardhat node
# In another terminal:
npx hardhat run scripts/deploy.js --network localhost
```

### 4. Frontend Setup

```bash
cd frontend
npm install
```

Update `frontend/js/config.js` with deployed contract addresses from the deployment output.

## Configuration

### Environment Variables

#### Backend (.env)
```env
# Database
DB_HOST=localhost
DB_NAME=crypto_betting
DB_USER=root
DB_PASSWORD=

# JWT
JWT_SECRET=your-super-secret-jwt-key

# Blockchain
ETHEREUM_RPC=http://localhost:8545
CHAIN_ID=31337

# Payments
PAYSTACK_SECRET=sk_test_your_key
STRIPE_SECRET=sk_test_your_key

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=your-email@gmail.com
SMTP_PASSWORD=your-app-password
```

#### Frontend (js/config.js)
```javascript
const CONFIG = {
    API_BASE_URL: 'http://localhost:8000',
    BLOCKCHAIN: {
        CHAIN_ID: 31337,
        RPC_URL: 'http://localhost:8545'
    },
    CONTRACTS: {
        BETTING_PLATFORM: '0x...', // From deployment
        NFT_MARKETPLACE: '0x...', // From deployment
    }
};
```

## Starting the Platform

### Windows
```bash
start.bat
```

### Linux/Mac
```bash
./start.sh
```

### Manual Start
```bash
# Terminal 1: Backend
cd backend
php -S localhost:8000

# Terminal 2: Blockchain
cd contracts
npx hardhat node

# Terminal 3: Frontend
cd frontend
npm run dev
```

## Access Points

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **Blockchain RPC**: http://localhost:8545
- **Contract Deployment**: Check deployment output

## Features Overview

### Core Features (40+ Total)

#### 1. **Wallet Integration**
- MetaMask connection
- WalletConnect support
- Multi-chain compatibility
- Balance tracking

#### 2. **Betting System**
- Sports betting
- Casino games
- Prediction markets
- Live betting
- Parlay bets
- Real-time odds

#### 3. **NFT Marketplace**
- NFT minting
- Buying/selling NFTs
- Auction system
- Rarity system
- Portfolio management

#### 4. **Payment Systems**
- Crypto payments (ETH, USDT, USDC)
- Paystack integration
- Fiat on-ramp
- Multiple payment networks

#### 5. **Security Features**
- 2FA authentication
- End-to-end encryption
- Audit logging
- Smart contract security
- Anti-fraud measures

#### 6. **User Features**
- Profile management
- Betting history
- Analytics dashboard
- Notifications
- Referral system

#### 7. **Admin Features**
- Admin dashboard
- User management
- Game management
- Financial reporting
- Risk management

## Smart Contracts

### BettingPlatform.sol
- Game creation and management
- Bet placement and resolution
- Liquidity pool management
- Referral system
- Platform fee collection

### NFTMarketplace.sol
- NFT minting with metadata
- Marketplace listing
- Auction functionality
- Royalty distribution
- Ownership transfer

## API Endpoints

### Authentication
- `POST /auth/connect-wallet` - Wallet connection
- `POST /auth/register` - User registration
- `POST /auth/login` - User login
- `POST /auth/refresh` - Token refresh

### Games
- `GET /games` - List all games
- `GET /games/{id}` - Get game details
- `POST /api/bets` - Place bet

### NFTs
- `GET /nft/collections` - List collections
- `POST /api/nft/mint` - Mint NFT
- `POST /api/nft/{id}/buy` - Buy NFT

### Payments
- `POST /api/payments/deposit` - Deposit funds
- `POST /api/payments/withdraw` - Withdraw funds
- `POST /api/payments/paystack` - Paystack payment

## Security Considerations

### Smart Contract Security
- OpenZeppelin libraries used
- Reentrancy protection
- Access control mechanisms
- Input validation
- Emergency functions

### Backend Security
- JWT authentication
- SQL injection prevention
- XSS protection
- CSRF protection
- Rate limiting

### Frontend Security
- Content Security Policy
- HTTPS enforcement
- Input sanitization
- Secure storage

## Monitoring and Maintenance

### Logs
- Application logs: `backend/logs/`
- Database logs: MySQL logs
- Blockchain logs: Hardhat logs

### Backups
- Database backups: Daily automated
- Contract backups: Immutable on-chain
- File backups: Weekly manual

### Updates
- Smart contract upgrades: Proxy pattern
- Backend updates: Rolling deployments
- Frontend updates: CDN distribution

## Troubleshooting

### Common Issues

#### 1. "Wallet not connected"
- Ensure MetaMask is installed
- Check network settings
- Refresh the page

#### 2. "Transaction failed"
- Check gas settings
- Verify contract addresses
- Check wallet balance

#### 3. "API not responding"
- Check backend service status
- Verify database connection
- Check network configuration

#### 4. "Contract not found"
- Verify deployment completed
- Check contract addresses in config
- Ensure blockchain node is running

### Debug Mode

Enable debug mode in `.env`:
```env
DEBUG=true
NODE_ENV=development
```

## Production Deployment

### Cloud Services

#### Database
- AWS RDS or Google Cloud SQL
- Read replicas for scaling
- Automated backups

#### Backend
- AWS EC2 or Google Compute Engine
- Load balancer for scaling
- Auto-scaling groups

#### Frontend
- AWS S3 or Cloud Storage
- CloudFront or CDN
- SSL certificates

#### Blockchain
- Infura or Alchemy for RPC
- Mainnet deployment
- Multi-sig wallets

### Security Hardening

#### Network Security
- VPC configuration
- Firewall rules
- DDoS protection

#### Application Security
- Environment variable encryption
- Secret management
- Security scanning

#### Compliance
- KYC/AML procedures
- Data protection (GDPR)
- Audit requirements

## Support

For support and issues:
1. Check the troubleshooting section
2. Review the documentation
3. Check the GitHub issues
4. Contact the development team

## License

This project is licensed under the MIT License. See LICENSE file for details.
