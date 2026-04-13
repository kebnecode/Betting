#!/bin/bash

# Crypto Betting & NFT Platform Setup Script
# This script sets up the entire platform including database, contracts, and frontend

echo "=== Crypto Betting & NFT Platform Setup ==="
echo "This script will set up the complete platform including:"
echo "1. Database setup"
echo "2. Smart contract deployment"
echo "3. Backend configuration"
echo "4. Frontend setup"
echo ""

# Check if required tools are installed
check_requirements() {
    echo "Checking requirements..."
    
    # Check Node.js
    if ! command -v node &> /dev/null; then
        echo "Node.js is required but not installed. Please install Node.js first."
        exit 1
    fi
    
    # Check npm
    if ! command -v npm &> /dev/null; then
        echo "npm is required but not installed. Please install npm first."
        exit 1
    fi
    
    # Check PHP
    if ! command -v php &> /dev/null; then
        echo "PHP is required but not installed. Please install PHP first."
        exit 1
    fi
    
    # Check MySQL
    if ! command -v mysql &> /dev/null; then
        echo "MySQL is required but not installed. Please install MySQL first."
        exit 1
    fi
    
    echo "All requirements satisfied!"
}

# Setup database
setup_database() {
    echo "Setting up database..."
    
    # Create database
    mysql -u root -e "CREATE DATABASE IF NOT EXISTS crypto_betting;"
    
    # Import schema
    mysql -u root crypto_betting < backend/database/schema.sql
    
    echo "Database setup completed!"
}

# Setup backend
setup_backend() {
    echo "Setting up backend..."
    
    cd backend
    
    # Install dependencies
    composer install
    
    # Copy environment file
    if [ ! -f .env ]; then
        cp ../.env.example .env
        echo "Please edit backend/.env with your configuration"
    fi
    
    cd ..
    echo "Backend setup completed!"
}

# Setup smart contracts
setup_contracts() {
    echo "Setting up smart contracts..."
    
    cd contracts
    
    # Install dependencies
    npm install
    
    # Compile contracts
    npx hardhat compile
    
    # Start local blockchain node in background
    npx hardhat node &
    NODE_PID=$!
    
    # Wait for node to start
    sleep 5
    
    # Deploy contracts
    npx hardhat run scripts/deploy.js --network localhost
    
    # Kill the node
    kill $NODE_PID
    
    cd ..
    echo "Smart contracts setup completed!"
}

# Setup frontend
setup_frontend() {
    echo "Setting up frontend..."
    
    cd frontend
    
    # Install dependencies
    npm install
    
    # Update config with deployed contract addresses
    if [ -f ../contracts/deployment-info.json ]; then
        echo "Updating frontend configuration with contract addresses..."
        # This would be automated in a real setup
        echo "Please manually update frontend/js/config.js with contract addresses"
    fi
    
    cd ..
    echo "Frontend setup completed!"
}

# Create startup scripts
create_startup_scripts() {
    echo "Creating startup scripts..."
    
    # Create start script
    cat > start.sh << 'EOF'
#!/bin/bash

echo "Starting Crypto Betting & NFT Platform..."

# Start backend
echo "Starting backend..."
cd backend
php -S localhost:8000 &
BACKEND_PID=$!

# Start blockchain node
echo "Starting blockchain node..."
cd ../contracts
npx hardhat node &
NODE_PID=$!

# Wait for services to start
sleep 5

# Deploy contracts if not already deployed
if [ ! -f deployment-info.json ]; then
    echo "Deploying contracts..."
    npx hardhat run scripts/deploy.js --network localhost
fi

# Start frontend
echo "Starting frontend..."
cd ../frontend
npm run dev &
FRONTEND_PID=$!

echo "Platform started!"
echo "Frontend: http://localhost:3000"
echo "Backend API: http://localhost:8000"
echo "Blockchain: http://localhost:8545"
echo ""
echo "Press Ctrl+C to stop all services"

# Wait for interrupt
trap "echo 'Stopping services...'; kill $BACKEND_PID $NODE_PID $FRONTEND_PID; exit" INT
wait
EOF

    chmod +x start.sh
    
    echo "Startup scripts created!"
}

# Run setup
main() {
    check_requirements
    setup_database
    setup_backend
    setup_contracts
    setup_frontend
    create_startup_scripts
    
    echo ""
    echo "=== Setup Complete! ==="
    echo "To start the platform, run: ./start.sh"
    echo ""
    echo "Before starting, please:"
    echo "1. Edit backend/.env with your database and API credentials"
    echo "2. Update frontend/js/config.js with deployed contract addresses"
    echo "3. Ensure MetaMask is installed in your browser"
    echo ""
    echo "Then run: ./start.sh"
}

# Run main function
main
