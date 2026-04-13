-- Extended Database Schema for Advanced Features
-- Add these tables to the existing schema

-- Live Chat System
CREATE TABLE `chat_rooms` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` varchar(100) NOT NULL,
    `type` enum('public','private','game','general') NOT NULL DEFAULT 'public',
    `game_id` bigint(20) DEFAULT NULL,
    `created_by` bigint(20) UNSIGNED NOT NULL,
    `is_active` tinyint(1) DEFAULT 1,
    `max_users` int(11) DEFAULT 1000,
    `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `type` (`type`),
    KEY `game_id` (`game_id`),
    KEY `created_by` (`created_by`),
    FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `chat_messages` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `room_id` bigint(20) UNSIGNED NOT NULL,
    `user_id` bigint(20) UNSIGNED NOT NULL,
    `message` text NOT NULL,
    `message_type` enum('text','image','link','system') DEFAULT 'text',
    `reply_to` bigint(20) DEFAULT NULL,
    `is_edited` tinyint(1) DEFAULT 0,
    `edited_at` timestamp NULL DEFAULT NULL,
    `is_deleted` tinyint(1) DEFAULT 0,
    `deleted_at` timestamp NULL DEFAULT NULL,
    `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `room_id` (`room_id`),
    KEY `user_id` (`user_id`),
    KEY `created_at` (`created_at`),
    FOREIGN KEY (`room_id`) REFERENCES `chat_rooms` (`id`) ON DELETE CASCADE,
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `chat_room_members` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `room_id` bigint(20) UNSIGNED NOT NULL,
    `user_id` bigint(20) UNSIGNED NOT NULL,
    `role` enum('member','moderator','admin') DEFAULT 'member',
    `joined_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    `last_read_at` timestamp NULL DEFAULT NULL,
    `is_muted` tinyint(1) DEFAULT 0,
    `is_banned` tinyint(1) DEFAULT 0,
    PRIMARY KEY (`id`),
    UNIQUE KEY `room_user` (`room_id`,`user_id`),
    KEY `user_id` (`user_id`),
    FOREIGN KEY (`room_id`) REFERENCES `chat_rooms` (`id`) ON DELETE CASCADE,
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Notifications System
CREATE TABLE `notifications` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` bigint(20) UNSIGNED NOT NULL,
    `type` enum('bet_won','bet_lost','bet_placed','nft_sold','nft_purchased','chat_message','payment_received','game_started','system') NOT NULL,
    `title` varchar(255) NOT NULL,
    `message` text NOT NULL,
    `data` json DEFAULT NULL,
    `is_read` tinyint(1) DEFAULT 0,
    `read_at` timestamp NULL DEFAULT NULL,
    `priority` enum('low','medium','high','urgent') DEFAULT 'medium',
    `expires_at` timestamp NULL DEFAULT NULL,
    `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `user_id` (`user_id`),
    KEY `type` (`type`),
    KEY `is_read` (`is_read`),
    KEY `created_at` (`created_at`),
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `notification_preferences` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` bigint(20) UNSIGNED NOT NULL,
    `notification_type` varchar(50) NOT NULL,
    `email_enabled` tinyint(1) DEFAULT 1,
    `push_enabled` tinyint(1) DEFAULT 1,
    `in_app_enabled` tinyint(1) DEFAULT 1,
    `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `user_type` (`user_id`,`notification_type`),
    KEY `user_id` (`user_id`),
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Leaderboards and Rankings
CREATE TABLE `leaderboards` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` varchar(100) NOT NULL,
    `type` enum('winnings','bets','nfts','referrals','streak') NOT NULL,
    `period` enum('daily','weekly','monthly','all_time') NOT NULL,
    `is_active` tinyint(1) DEFAULT 1,
    `starts_at` timestamp NULL DEFAULT NULL,
    `ends_at` timestamp NULL DEFAULT NULL,
    `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `type` (`type`),
    KEY `period` (`period`),
    KEY `is_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `leaderboard_entries` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `leaderboard_id` bigint(20) UNSIGNED NOT NULL,
    `user_id` bigint(20) UNSIGNED NOT NULL,
    `score` decimal(36,18) NOT NULL DEFAULT 0.000000000000000000,
    `rank` int(11) DEFAULT NULL,
    `previous_rank` int(11) DEFAULT NULL,
    `data` json DEFAULT NULL,
    `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `leaderboard_user` (`leaderboard_id`,`user_id`),
    KEY `user_id` (`user_id`),
    KEY `score` (`score`),
    KEY `rank` (`rank`),
    FOREIGN KEY (`leaderboard_id`) REFERENCES `leaderboards` (`id`) ON DELETE CASCADE,
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Achievements and Badges System
CREATE TABLE `achievements` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` varchar(100) NOT NULL,
    `description` text NOT NULL,
    `icon` varchar(255) DEFAULT NULL,
    `badge_type` enum('bronze','silver','gold','platinum','diamond') NOT NULL,
    `category` enum('betting','nft','social','trading','referral') NOT NULL,
    `requirements` json NOT NULL,
    `reward` json DEFAULT NULL,
    `is_active` tinyint(1) DEFAULT 1,
    `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `category` (`category`),
    KEY `badge_type` (`badge_type`),
    KEY `is_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `user_achievements` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` bigint(20) UNSIGNED NOT NULL,
    `achievement_id` bigint(20) UNSIGNED NOT NULL,
    `progress` decimal(5,2) DEFAULT 0.00,
    `completed_at` timestamp NULL DEFAULT NULL,
    `reward_claimed` tinyint(1) DEFAULT 0,
    `claimed_at` timestamp NULL DEFAULT NULL,
    `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `user_achievement` (`user_id`,`achievement_id`),
    KEY `user_id` (`user_id`),
    KEY `achievement_id` (`achievement_id`),
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
    FOREIGN KEY (`achievement_id`) REFERENCES `achievements` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Social Features
CREATE TABLE `user_follows` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `follower_id` bigint(20) UNSIGNED NOT NULL,
    `following_id` bigint(20) UNSIGNED NOT NULL,
    `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `follow_relation` (`follower_id`,`following_id`),
    KEY `follower_id` (`follower_id`),
    KEY `following_id` (`following_id`),
    FOREIGN KEY (`follower_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
    FOREIGN KEY (`following_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `user_profiles_extended` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` bigint(20) UNSIGNED NOT NULL,
    `bio` text DEFAULT NULL,
    `website` varchar(255) DEFAULT NULL,
    `twitter_handle` varchar(50) DEFAULT NULL,
    `discord_username` varchar(50) DEFAULT NULL,
    `telegram_username` varchar(50) DEFAULT NULL,
    `is_public_profile` tinyint(1) DEFAULT 1,
    `show_winnings` tinyint(1) DEFAULT 1,
    `show_bets` tinyint(1) DEFAULT 1,
    `show_nfts` tinyint(1) DEFAULT 1,
    `theme_preference` enum('light','dark','auto') DEFAULT 'auto',
    `language_preference` varchar(10) DEFAULT 'en',
    `timezone` varchar(50) DEFAULT 'UTC',
    `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `user_id` (`user_id`),
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Advanced Analytics
CREATE TABLE `user_analytics` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` bigint(20) UNSIGNED NOT NULL,
    `event_type` varchar(50) NOT NULL,
    `event_data` json DEFAULT NULL,
    `session_id` varchar(100) DEFAULT NULL,
    `ip_address` varchar(45) DEFAULT NULL,
    `user_agent` varchar(500) DEFAULT NULL,
    `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `user_id` (`user_id`),
    KEY `event_type` (`event_type`),
    KEY `created_at` (`created_at`),
    KEY `session_id` (`session_id`),
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tournaments System
CREATE TABLE `tournaments` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` varchar(100) NOT NULL,
    `description` text DEFAULT NULL,
    `type` enum('betting','nft','prediction') NOT NULL,
    `entry_fee` decimal(36,18) DEFAULT 0.000000000000000000,
    `currency` enum('ETH','USDT','USDC') DEFAULT 'ETH',
    `prize_pool` decimal(36,18) DEFAULT 0.000000000000000000,
    `max_participants` int(11) DEFAULT NULL,
    `current_participants` int(11) DEFAULT 0,
    `start_time` timestamp NULL DEFAULT NULL,
    `end_time` timestamp NULL DEFAULT NULL,
    `status` enum('upcoming','active','completed','cancelled') DEFAULT 'upcoming',
    `rules` text DEFAULT NULL,
    `prize_distribution` json DEFAULT NULL,
    `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `type` (`type`),
    KEY `status` (`status`),
    KEY `start_time` (`start_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `tournament_participants` (
    `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    `tournament_id` bigint(20) UNSIGNED NOT NULL,
    `user_id` bigint(20) UNSIGNED NOT NULL,
    `joined_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    `score` decimal(36,18) DEFAULT 0.000000000000000000,
    `rank` int(11) DEFAULT NULL,
    `prize_won` decimal(36,18) DEFAULT 0.000000000000000000,
    `status` enum('registered','active','eliminated','finished') DEFAULT 'registered',
    PRIMARY KEY (`id`),
    UNIQUE KEY `tournament_user` (`tournament_id`,`user_id`),
    KEY `tournament_id` (`tournament_id`),
    KEY `user_id` (`user_id`),
    FOREIGN KEY (`tournament_id`) REFERENCES `tournaments` (`id`) ON DELETE CASCADE,
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert default achievements
INSERT INTO `achievements` (`name`, `description`, `badge_type`, `category`, `requirements`, `reward`) VALUES
('First Bet', 'Place your first bet', 'bronze', 'betting', '{"bets_placed": 1}', '{"bonus": 0.001, "currency": "ETH"}'),
('Lucky Streak', 'Win 5 bets in a row', 'silver', 'betting', '{"consecutive_wins": 5}', '{"bonus": 0.01, "currency": "ETH"}'),
('High Roller', 'Bet over 1 ETH in total', 'gold', 'betting', '{"total_bet_amount": 1.0}', '{"bonus": 0.05, "currency": "ETH"}'),
('NFT Collector', 'Own 10 NFTs', 'silver', 'nft', '{"nfts_owned": 10}', '{"bonus": 0.01, "currency": "ETH"}'),
('Social Butterfly', 'Follow 50 users', 'bronze', 'social', '{"follows_count": 50}', '{"bonus": 100, "currency": "USDT"}'),
('Tournament Champion', 'Win a tournament', 'platinum', 'betting', '{"tournaments_won": 1}', '{"bonus": 0.1, "currency": "ETH"}');

-- Insert default leaderboards
INSERT INTO `leaderboards` (`name`, `type`, `period`) VALUES
('Daily Winners', 'winnings', 'daily'),
('Weekly Champions', 'winnings', 'weekly'),
('All Time Legends', 'winnings', 'all_time'),
('NFT Collectors', 'nfts', 'all_time'),
('Referral Masters', 'referrals', 'monthly'),
('Betting Streaks', 'streak', 'weekly');

-- Insert default chat rooms
INSERT INTO `chat_rooms` (`name`, `type`, `created_by`) VALUES
('General Chat', 'general', 1),
('Sports Betting', 'public', 1),
('NFT Marketplace', 'public', 1),
('Casino Games', 'public', 1);

-- Insert default notification preferences
INSERT INTO `notification_preferences` (`user_id`, `notification_type`) 
SELECT id, 'bet_won' FROM users;
INSERT INTO `notification_preferences` (`user_id`, `notification_type`) 
SELECT id, 'bet_lost' FROM users;
INSERT INTO `notification_preferences` (`user_id`, `notification_type`) 
SELECT id, 'nft_sold' FROM users;
INSERT INTO `notification_preferences` (`user_id`, `notification_type`) 
SELECT id, 'chat_message' FROM users;
