@echo off
REM Crypto Betting & NFT Platform Startup Script for Windows

echo === Starting Crypto Betting & NFT Platform ===

REM Start backend
echo Starting backend...
cd backend
start "Backend" cmd /k "php -S localhost:8000"

REM Start blockchain node
echo Starting blockchain node...
cd ../contracts
start "Blockchain" cmd /k "npx hardhat node"

REM Wait for services to start
timeout /t 10 /nobreak

REM Deploy contracts if not already deployed
if not exist deployment-info.json (
    echo Deploying contracts...
    npx hardhat run scripts/deploy.js --network localhost
)

REM Start frontend
echo Starting frontend...
cd ../frontend
start "Frontend" cmd /k "npm run dev"

echo.
echo === Platform Started! ===
echo Frontend: http://localhost:3000
echo Backend API: http://localhost:8000
echo Blockchain: http://localhost:8545
echo.
echo Press any key to open the platform in your browser...
pause > nul
start http://localhost:3000

echo.
echo Platform is running! Close this window to stop all services.
pause
