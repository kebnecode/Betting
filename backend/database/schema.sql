-- Crypto Betting & NFT Platform Database Schema
-- Created for comprehensive betting and NFT marketplace

-- Users table
CREATE TABLE `users` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `wallet_address` varchar(42) DEFAULT NULL,
    `email` varchar(255) DEFAULT NULL,
    `username` varchar(50) NOT NULL,
    `password_hash` varchar(255) DEFAULT NULL,
    `two_factor_secret` varchar(32) DEFAULT NULL,
    `two_factor_enabled` tinyint(1) DEFAULT 0,
    `email_verified` tinyint(1) DEFAULT 0,
    `phone_number` varchar(20) DEFAULT NULL,
    `phone_verified` tinyint(1) DEFAULT 0,
    `kyc_status` enum('pending','verified','rejected') DEFAULT 'pending',
    `kyc_documents` json DEFAULT NULL,
    `profile_image` varchar(255) DEFAULT NULL,
    `referral_code` varchar(10) DEFAULT NULL,
    `referred_by` bigint(20) DEFAULT NULL,
    `status` enum('active','suspended','banned') DEFAULT 'active',
    `balance_eth` decimal(36,18) DEFAULT 0.000000000000000000,
    `balance_usdt` decimal(36,6) DEFAULT 0.000000,
    `balance_usdc` decimal(36,6) DEFAULT 0.000000,
    `total_winnings` decimal(36,18) DEFAULT 0.000000000000000000,
    `total_losses` decimal(36,18) DEFAULT 0.000000000000000000,
    `total_bets` bigint(20) DEFAULT 0,
    `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `wallet_address` (`wallet_address`),
    UNIQUE KEY `email` (`email`),
    UNIQUE KEY `username` (`username`),
    UNIQUE KEY `referral_code` (`referral_code`),
    KEY `referred_by` (`referred_by`),
    KEY `status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Games table
CREATE TABLE `games` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` varchar(100) NOT NULL,
    `type` enum('sports','casino','prediction','live') NOT NULL,
    `category` varchar(50) DEFAULT NULL,
    `description` text DEFAULT NULL,
    `home_team` varchar(100) DEFAULT NULL,
    `away_team` varchar(100) DEFAULT NULL,
    `start_time` timestamp NULL DEFAULT NULL,
    `end_time` timestamp NULL DEFAULT NULL,
    `status` enum('upcoming','live','finished','cancelled') DEFAULT 'upcoming',
    `result` json DEFAULT NULL,
    `odds` json DEFAULT NULL,
    `min_bet` decimal(36,18) DEFAULT 0.000000000000000000,
    `max_bet` decimal(36,18) DEFAULT 100000000000000000000.000000000000000000,
    `liquidity_pool` decimal(36,18) DEFAULT 0.000000000000000000,
    `total_volume` decimal(36,18) DEFAULT 0.000000000000000000,
    `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `type` (`type`),
    KEY `status` (`status`),
    KEY `start_time` (`start_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bets table
CREATE TABLE `bets` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` bigint(20) UNSIGNED NOT NULL,
    `game_id` bigint(20) UNSIGNED NOT NULL,
    `bet_type` enum('single','parlay','system') NOT NULL,
    `selection` json NOT NULL,
    `amount` decimal(36,18) NOT NULL,
    `currency` enum('ETH','USDT','USDC') NOT NULL,
    `odds` decimal(18,8) NOT NULL,
    `potential_win` decimal(36,18) NOT NULL,
    `status` enum('pending','won','lost','void','cancelled') DEFAULT 'pending',
    `result` json DEFAULT NULL,
    `payout` decimal(36,18) DEFAULT 0.000000000000000000,
    `transaction_hash` varchar(66) DEFAULT NULL,
    `blockchain_confirmed` tinyint(1) DEFAULT 0,
    `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `user_id` (`user_id`),
    KEY `game_id` (`game_id`),
    KEY `status` (`status`),
    KEY `currency` (`currency`),
    KEY `created_at` (`created_at`),
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
    FOREIGN KEY (`game_id`) REFERENCES `games` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- NFT Collections
CREATE TABLE `nft_collections` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` varchar(100) NOT NULL,
    `description` text DEFAULT NULL,
    `contract_address` varchar(42) DEFAULT NULL,
    `creator_id` bigint(20) UNSIGNED NOT NULL,
    `chain_id` int(11) DEFAULT 1,
    `total_supply` bigint(20) DEFAULT 0,
    `max_supply` bigint(20) DEFAULT NULL,
    `floor_price` decimal(36,18) DEFAULT 0.000000000000000000,
    `total_volume` decimal(36,18) DEFAULT 0.000000000000000000,
    `royalty_fee` decimal(5,2) DEFAULT 0.00,
    `metadata_uri` varchar(500) DEFAULT NULL,
    `is_verified` tinyint(1) DEFAULT 0,
    `status` enum('active','inactive','suspended') DEFAULT 'active',
    `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `creator_id` (`creator_id`),
    KEY `contract_address` (`contract_address`),
    KEY `status` (`status`),
    FOREIGN KEY (`creator_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- NFTs table
CREATE TABLE `nfts` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `collection_id` bigint(20) UNSIGNED NOT NULL,
    `token_id` bigint(20) NOT NULL,
    `name` varchar(100) NOT NULL,
    `description` text DEFAULT NULL,
    `image_url` varchar(500) DEFAULT NULL,
    `metadata_uri` varchar(500) DEFAULT NULL,
    `owner_id` bigint(20) UNSIGNED DEFAULT NULL,
    `creator_id` bigint(20) UNSIGNED NOT NULL,
    `current_price` decimal(36,18) DEFAULT NULL,
    `currency` enum('ETH','USDT','USDC') DEFAULT 'ETH',
    `is_for_sale` tinyint(1) DEFAULT 0,
    `auction_end` timestamp NULL DEFAULT NULL,
    `highest_bid` decimal(36,18) DEFAULT NULL,
    `highest_bidder` bigint(20) DEFAULT NULL,
    `attributes` json DEFAULT NULL,
    `rarity` enum('common','uncommon','rare','epic','legendary') DEFAULT 'common',
    `mint_date` timestamp DEFAULT CURRENT_TIMESTAMP,
    `last_sale_price` decimal(36,18) DEFAULT NULL,
    `last_sale_date` timestamp NULL DEFAULT NULL,
    `transaction_hash` varchar(66) DEFAULT NULL,
    `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `collection_token` (`collection_id`,`token_id`),
    KEY `owner_id` (`owner_id`),
    KEY `creator_id` (`creator_id`),
    KEY `is_for_sale` (`is_for_sale`),
    KEY `rarity` (`rarity`),
    FOREIGN KEY (`collection_id`) REFERENCES `nft_collections` (`id`) ON DELETE CASCADE,
    FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
    FOREIGN KEY (`creator_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Transactions table
CREATE TABLE `transactions` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` bigint(20) UNSIGNED NOT NULL,
    `type` enum('deposit','withdrawal','bet','win','loss','nft_purchase','nft_sale','nft_mint','fee') NOT NULL,
    `amount` decimal(36,18) NOT NULL,
    `currency` enum('ETH','USDT','USDC','USD') NOT NULL,
    `status` enum('pending','completed','failed','cancelled') DEFAULT 'pending',
    `from_address` varchar(42) DEFAULT NULL,
    `to_address` varchar(42) DEFAULT NULL,
    `transaction_hash` varchar(66) DEFAULT NULL,
    `block_number` bigint(20) DEFAULT NULL,
    `blockchain_confirmed` tinyint(1) DEFAULT 0,
    `related_id` bigint(20) DEFAULT NULL,
    `related_type` varchar(50) DEFAULT NULL,
    `fee` decimal(36,18) DEFAULT 0.000000000000000000,
    `description` varchar(255) DEFAULT NULL,
    `metadata` json DEFAULT NULL,
    `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `user_id` (`user_id`),
    KEY `type` (`type`),
    KEY `status` (`status`),
    KEY `currency` (`currency`),
    KEY `transaction_hash` (`transaction_hash`),
    KEY `created_at` (`created_at`),
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Payment Methods
CREATE TABLE `payment_methods` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` bigint(20) UNSIGNED NOT NULL,
    `type` enum('crypto','card','bank','paystack') NOT NULL,
    `provider` varchar(50) DEFAULT NULL,
    `address` varchar(500) DEFAULT NULL,
    `card_last4` varchar(4) DEFAULT NULL,
    `is_default` tinyint(1) DEFAULT 0,
    `is_active` tinyint(1) DEFAULT 1,
    `metadata` json DEFAULT NULL,
    `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `user_id` (`user_id`),
    KEY `type` (`type`),
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Audit Log
CREATE TABLE `audit_log` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` bigint(20) DEFAULT NULL,
    `action` varchar(100) NOT NULL,
    `resource_type` varchar(50) DEFAULT NULL,
    `resource_id` bigint(20) DEFAULT NULL,
    `ip_address` varchar(45) DEFAULT NULL,
    `user_agent` varchar(500) DEFAULT NULL,
    `old_values` json DEFAULT NULL,
    `new_values` json DEFAULT NULL,
    `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `user_id` (`user_id`),
    KEY `action` (`action`),
    KEY `resource_type` (`resource_type`),
    KEY `created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Settings table
CREATE TABLE `settings` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `key` varchar(100) NOT NULL,
    `value` text DEFAULT NULL,
    `description` varchar(255) DEFAULT NULL,
    `is_public` tinyint(1) DEFAULT 0,
    `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `key` (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert default settings
INSERT INTO `settings` (`key`, `value`, `description`, `is_public`) VALUES
('site_name', 'Crypto Betting & NFT Platform', 'Platform name', 1),
('min_bet_amount', '0.001', 'Minimum bet amount in ETH', 1),
('max_bet_amount', '1000', 'Maximum bet amount in ETH', 1),
('platform_fee', '0.05', 'Platform fee percentage', 0),
('nft_minting_fee', '0.01', 'NFT minting fee in ETH', 1),
('referral_bonus', '0.1', 'Referral bonus percentage', 0),
('maintenance_mode', 'false', 'Maintenance mode status', 1);
