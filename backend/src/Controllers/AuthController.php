<?php

namespace App\Controllers;

use App\Models\User;
use Firebase\JWT\JWT;
use App\Middleware\AuthMiddleware;

class AuthController {
    private $userModel;

    public function __construct() {
        $this->userModel = new User();
    }

    public function connectWallet() {
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($input['wallet_address']) || !isset($input['signature'])) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => 'Wallet address and signature are required'
            ]);
            return;
        }

        $walletAddress = strtolower($input['wallet_address']);
        $signature = $input['signature'];
        $message = $input['message'] ?? 'Connect to Crypto Betting Platform';

        // Verify signature (simplified - in production, use proper Web3 verification)
        if (!$this->verifySignature($walletAddress, $signature, $message)) {
            http_response_code(401);
            echo json_encode([
                'success' => false,
                'message' => 'Invalid signature'
            ]);
            return;
        }

        // Find or create user
        $user = $this->userModel->findByWallet($walletAddress);
        
        if (!$user) {
            // Create new user
            $userId = $this->userModel->create([
                'wallet_address' => $walletAddress,
                'username' => 'user_' . substr($walletAddress, -8),
                'status' => 'active'
            ]);
            $user = $this->userModel->findById($userId);
        }

        if ($user['status'] !== 'active') {
            http_response_code(403);
            echo json_encode([
                'success' => false,
                'message' => 'Account is suspended'
            ]);
            return;
        }

        // Generate JWT tokens
        $tokens = $this->generateTokens($user);

        // Log the connection
        $this->logAudit($user['id'], 'wallet_connect', 'user', $user['id']);

        echo json_encode([
            'success' => true,
            'data' => [
                'user' => $this->sanitizeUser($user),
                'tokens' => $tokens
            ]
        ]);
    }

    public function register() {
        $input = json_decode(file_get_contents('php://input'), true);
        
        $required = ['username', 'email', 'password'];
        foreach ($required as $field) {
            if (!isset($input[$field]) || empty($input[$field])) {
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'message' => ucfirst($field) . ' is required'
                ]);
                return;
            }
        }

        // Validate email
        if (!filter_var($input['email'], FILTER_VALIDATE_EMAIL)) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => 'Invalid email address'
            ]);
            return;
        }

        // Check if user exists
        if ($this->userModel->findByEmail($input['email'])) {
            http_response_code(409);
            echo json_encode([
                'success' => false,
                'message' => 'Email already registered'
            ]);
            return;
        }

        if ($this->userModel->findByUsername($input['username'])) {
            http_response_code(409);
            echo json_encode([
                'success' => false,
                'message' => 'Username already taken'
            ]);
            return;
        }

        // Create user
        $userData = [
            'username' => $input['username'],
            'email' => $input['email'],
            'password_hash' => password_hash($input['password'], PASSWORD_DEFAULT),
            'referral_code' => $this->generateReferralCode(),
            'status' => 'active'
        ];

        if (isset($input['referred_by'])) {
            $userData['referred_by'] = $input['referred_by'];
        }

        $userId = $this->userModel->create($userData);
        $user = $this->userModel->findById($userId);

        // Generate tokens
        $tokens = $this->generateTokens($user);

        // Log registration
        $this->logAudit($user['id'], 'register', 'user', $user['id']);

        echo json_encode([
            'success' => true,
            'data' => [
                'user' => $this->sanitizeUser($user),
                'tokens' => $tokens
            ]
        ]);
    }

    public function login() {
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($input['email']) || !isset($input['password'])) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => 'Email and password are required'
            ]);
            return;
        }

        $user = $this->userModel->findByEmail($input['email']);
        
        if (!$user || !password_verify($input['password'], $user['password_hash'])) {
            http_response_code(401);
            echo json_encode([
                'success' => false,
                'message' => 'Invalid credentials'
            ]);
            return;
        }

        if ($user['status'] !== 'active') {
            http_response_code(403);
            echo json_encode([
                'success' => false,
                'message' => 'Account is suspended'
            ]);
            return;
        }

        // Generate tokens
        $tokens = $this->generateTokens($user);

        // Log login
        $this->logAudit($user['id'], 'login', 'user', $user['id']);

        echo json_encode([
            'success' => true,
            'data' => [
                'user' => $this->sanitizeUser($user),
                'tokens' => $tokens
            ]
        ]);
    }

    public function refreshToken() {
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($input['refresh_token'])) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => 'Refresh token is required'
            ]);
            return;
        }

        try {
            $decoded = JWT::decode($input['refresh_token'], Config::get('JWT_SECRET'), ['HS256']);
            $user = $this->userModel->findById($decoded->sub);
            
            if (!$user || $user['status'] !== 'active') {
                throw new Exception('User not found or inactive');
            }

            $tokens = $this->generateTokens($user);

            echo json_encode([
                'success' => true,
                'data' => [
                    'tokens' => $tokens
                ]
            ]);
        } catch (Exception $e) {
            http_response_code(401);
            echo json_encode([
                'success' => false,
                'message' => 'Invalid refresh token'
            ]);
        }
    }

    private function generateTokens($user) {
        $config = Config::getJWTConfig();
        $payload = [
            'iss' => 'crypto-betting-platform',
            'sub' => $user['id'],
            'iat' => time(),
            'exp' => time() + $config['expiration']
        ];

        $accessToken = JWT::encode($payload, $config['secret'], $config['algorithm']);
        
        $refreshPayload = [
            'iss' => 'crypto-betting-platform',
            'sub' => $user['id'],
            'iat' => time(),
            'exp' => time() + (3600 * 24 * 30) // 30 days
        ];

        $refreshToken = JWT::encode($refreshPayload, $config['secret'], $config['algorithm']);

        return [
            'access_token' => $accessToken,
            'refresh_token' => $refreshToken,
            'expires_in' => $config['expiration']
        ];
    }

    private function verifySignature($address, $signature, $message) {
        // Simplified signature verification
        // In production, use proper Web3.js or Ethers.js verification
        return true;
    }

    private function sanitizeUser($user) {
        unset($user['password_hash'], $user['two_factor_secret']);
        return $user;
    }

    private function generateReferralCode() {
        return substr(strtoupper(md5(uniqid())), 0, 8);
    }

    private function logAudit($userId, $action, $resourceType, $resourceId) {
        // Implementation for audit logging
    }
}
