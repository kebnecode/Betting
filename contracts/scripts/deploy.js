const { ethers } = require("hardhat");

async function main() {
    console.log("Starting deployment of Crypto Betting Platform contracts...");

    // Get deployer account
    const [deployer] = await ethers.getSigners();
    console.log("Deploying contracts with the account:", deployer.address);
    console.log("Account balance:", (await deployer.provider.getBalance(deployer.address)).toString());

    // Deploy Betting Platform
    console.log("\n1. Deploying BettingPlatform...");
    const BettingPlatform = await ethers.getContractFactory("BettingPlatform");
    
    // Mock token addresses for testing (replace with real token addresses in production)
    const mockUSDT = "0x0000000000000000000000000000000000000000";
    const mockUSDC = "0x0000000000000000000000000000000000000000";
    
    const bettingPlatform = await BettingPlatform.deploy(mockUSDT, mockUSDC);
    await bettingPlatform.waitForDeployment();
    const bettingPlatformAddress = await bettingPlatform.getAddress();
    console.log("BettingPlatform deployed to:", bettingPlatformAddress);

    // Deploy NFT Marketplace
    console.log("\n2. Deploying NFTMarketplace...");
    const NFTMarketplace = await ethers.getContractFactory("NFTMarketplace");
    const nftMarketplace = await NFTMarketplace.deploy(mockUSDT, mockUSDC);
    await nftMarketplace.waitForDeployment();
    const nftMarketplaceAddress = await nftMarketplace.getAddress();
    console.log("NFTMarketplace deployed to:", nftMarketplaceAddress);

    // Create sample games for testing
    console.log("\n3. Creating sample games...");
    const currentTime = Math.floor(Date.now() / 1000);
    const futureTime = currentTime + 86400; // 24 hours from now

    // Create a sports game
    const sportsGameTx = await bettingPlatform.createGame(
        "Ethereum vs Bitcoin",
        0, // GameType.SPORTS
        "Crypto Championship",
        currentTime + 3600, // Start in 1 hour
        futureTime, // End in 24 hours
        ethers.parseEther("0.001"), // Min bet
        ethers.parseEther("10"), // Max bet
        ethers.parseEther("100") // Liquidity pool
    );
    await sportsGameTx.wait();
    console.log("Sports game created");

    // Create a casino game
    const casinoGameTx = await bettingPlatform.createGame(
        "Lucky Slots",
        1, // GameType.CASINO
        "Slots",
        currentTime,
        futureTime,
        ethers.parseEther("0.001"),
        ethers.parseEther("5"),
        ethers.parseEther("50")
    );
    await casinoGameTx.wait();
    console.log("Casino game created");

    // Create a prediction game
    const predictionGameTx = await bettingPlatform.createGame(
        "BTC Price Prediction",
        2, // GameType.PREDICTION
        "Crypto Markets",
        currentTime + 1800, // Start in 30 minutes
        futureTime,
        ethers.parseEther("0.01"),
        ethers.parseEther("100"),
        ethers.parseEther("200")
    );
    await predictionGameTx.wait();
    console.log("Prediction game created");

    // Create sample NFT collection
    console.log("\n4. Creating sample NFT collection...");
    const collectionTx = await nftMarketplace.createNFTCollection(
        "Crypto Betting Collection",
        "Exclusive NFTs for crypto betting enthusiasts",
        100, // Max supply
        250 // 2.5% royalty fee
    );
    await collectionTx.wait();
    console.log("NFT collection created");

    // Mint sample NFTs
    console.log("\n5. Minting sample NFTs...");
    for (let i = 1; i <= 5; i++) {
        const mintTx = await nftMarketplace.mintNFT(
            `Crypto Betting NFT #${i}`,
            `Exclusive NFT from the Crypto Betting Platform - Edition ${i}`,
            `https://gateway.ipfs.io/ipfs/QmSample${i}`, // Mock IPFS URL
            i <= 2 ? 0 : i <= 4 ? 1 : 2, // Rarity: 0=Common, 1=Uncommon, 2=Rare
            250 // 2.5% royalty
        );
        await mintTx.wait();
        console.log(`NFT #${i} minted`);
    }

    // List some NFTs for sale
    console.log("\n6. Listing NFTs for sale...");
    const listTx1 = await nftMarketplace.listNFT(1, ethers.parseEther("0.1"), 0); // ETH
    await listTx1.wait();
    console.log("NFT #1 listed for 0.1 ETH");

    const listTx2 = await nftMarketplace.listNFT(2, ethers.parseEther("0.05"), 0); // ETH
    await listTx2.wait();
    console.log("NFT #2 listed for 0.05 ETH");

    // Create auction
    console.log("\n7. Creating auction...");
    const auctionTx = await nftMarketplace.createAuction(
        3, // Token ID
        ethers.parseEther("0.2"), // Start price
        3600, // 1 hour duration
        0 // ETH currency
    );
    await auctionTx.wait();
    console.log("Auction created for NFT #3");

    // Save deployment information
    const deploymentInfo = {
        network: (await ethers.provider.getNetwork()).name,
        chainId: (await ethers.provider.getNetwork()).chainId.toString(),
        deployer: deployer.address,
        timestamp: new Date().toISOString(),
        contracts: {
            BettingPlatform: {
                address: bettingPlatformAddress,
                deploymentHash: bettingPlatform.deploymentTransaction()?.hash
            },
            NFTMarketplace: {
                address: nftMarketplaceAddress,
                deploymentHash: nftMarketplace.deploymentTransaction()?.hash
            }
        },
        mockTokens: {
            USDT: mockUSDT,
            USDC: mockUSDC
        }
    };

    // Write deployment info to file
    const fs = require("fs");
    fs.writeFileSync(
        "../frontend/js/deployment-info.json",
        JSON.stringify(deploymentInfo, null, 2)
    );

    console.log("\n=== Deployment Summary ===");
    console.log("BettingPlatform:", bettingPlatformAddress);
    console.log("NFTMarketplace:", nftMarketplaceAddress);
    console.log("Deployment info saved to frontend/js/deployment-info.json");
    console.log("\n=== Sample Data Created ===");
    console.log("3 games created");
    console.log("1 NFT collection created");
    console.log("5 NFTs minted");
    console.log("2 NFTs listed for sale");
    console.log("1 auction created");
    console.log("\n=== Next Steps ===");
    console.log("1. Update frontend/js/config.js with contract addresses");
    console.log("2. Start the frontend: cd frontend && npm run dev");
    console.log("3. Start the backend: cd backend && php -S localhost:8000");
    console.log("4. Connect your wallet and start using the platform!");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("Deployment failed:", error);
        process.exit(1);
    });
