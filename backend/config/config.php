<?php

require_once __DIR__ . '/../vendor/autoload.php';

use Dotenv\Dotenv;

$dotenv = Dotenv::createImmutable(__DIR__ . '/..');
$dotenv->load();

class Config {
    public static function get($key, $default = null) {
        return $_ENV[$key] ?? $default;
    }

    public static function getDatabaseConfig() {
        return [
            'host' => $_ENV['DB_HOST'] ?? 'localhost',
            'name' => $_ENV['DB_NAME'] ?? 'crypto_betting',
            'user' => $_ENV['DB_USER'] ?? 'root',
            'password' => $_ENV['DB_PASSWORD'] ?? '',
            'charset' => 'utf8mb4'
        ];
    }

    public static function getJWTConfig() {
        return [
            'secret' => $_ENV['JWT_SECRET'] ?? 'your-super-secret-jwt-key-change-this-in-production',
            'algorithm' => 'HS256',
            'expiration' => 3600 * 24 * 7 // 7 days
        ];
    }

    public static function getBlockchainConfig() {
        return [
            'ethereum_rpc' => $_ENV['ETHEREUM_RPC'] ?? 'http://localhost:8545',
            'chain_id' => $_ENV['CHAIN_ID'] ?? 1337, // Localhost
            'contract_address' => $_ENV['CONTRACT_ADDRESS'] ?? null,
            'ipfs_gateway' => $_ENV['IPFS_GATEWAY'] ?? 'https://ipfs.io/ipfs/'
        ];
    }

    public static function getPaymentConfig() {
        return [
            'paystack_secret' => $_ENV['PAYSTACK_SECRET'] ?? '',
            'paystack_public' => $_ENV['PAYSTACK_PUBLIC'] ?? '',
            'stripe_secret' => $_ENV['STRIPE_SECRET'] ?? '',
            'stripe_public' => $_ENV['STRIPE_PUBLIC'] ?? ''
        ];
    }

    public static function getEmailConfig() {
        return [
            'smtp_host' => $_ENV['SMTP_HOST'] ?? 'smtp.gmail.com',
            'smtp_port' => $_ENV['SMTP_PORT'] ?? 587,
            'smtp_username' => $_ENV['SMTP_USERNAME'] ?? '',
            'smtp_password' => $_ENV['SMTP_PASSWORD'] ?? '',
            'from_email' => $_ENV['FROM_EMAIL'] ?? 'noreply@cryptobetting.com',
            'from_name' => $_ENV['FROM_NAME'] ?? 'Crypto Betting Platform'
        ];
    }

    public static function getSecurityConfig() {
        return [
            '2fa_issuer' => $_ENV['2FA_ISSUER'] ?? 'Crypto Betting Platform',
            'encryption_key' => $_ENV['ENCRYPTION_KEY'] ?? 'your-32-character-encryption-key-here',
            'rate_limit' => [
                'requests_per_minute' => (int)($_ENV['RATE_LIMIT_PER_MINUTE'] ?? 60),
                'burst_limit' => (int)($_ENV['RATE_LIMIT_BURST'] ?? 10)
            ]
        ];
    }
}
