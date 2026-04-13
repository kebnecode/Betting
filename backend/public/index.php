<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../vendor/autoload.php';
require_once '../config/database.php';
require_once '../config/config.php';

use App\Middleware\AuthMiddleware;
use App\Middleware\CorsMiddleware;
use App\Middleware\RateLimitMiddleware;
use App\Router\Router;

// Apply middleware
CorsMiddleware::handle();
RateLimitMiddleware::handle();

// Initialize router
$router = new Router();

// Public routes
$router->get('/', 'App\Controllers\HomeController@index');
$router->post('/auth/connect-wallet', 'App\Controllers\AuthController@connectWallet');
$router->post('/auth/register', 'App\Controllers\AuthController@register');
$router->post('/auth/login', 'App\Controllers\AuthController@login');
$router->post('/auth/refresh', 'App\Controllers\AuthController@refreshToken');
$router->get('/games', 'App\Controllers\GameController@index');
$router->get('/games/{id}', 'App\Controllers\GameController@show');
$router->get('/nft/collections', 'App\Controllers\NFTController@collections');
$router->get('/nft/collections/{id}', 'App\Controllers\NFTController@collection');
$router->get('/nft/{id}', 'App\Controllers\NFTController@show');
$router->get('/settings/public', 'App\Controllers\SettingsController@publicSettings');

// Protected routes (require authentication)
$router->group('/api', function($router) {
    $router->get('/user/profile', 'App\Controllers\UserController@profile');
    $router->put('/user/profile', 'App\Controllers\UserController@updateProfile');
    $router->post('/user/2fa/setup', 'App\Controllers\UserController@setup2FA');
    $router->post('/user/2fa/verify', 'App\Controllers\UserController@verify2FA');
    $router->get('/user/balance', 'App\Controllers\UserController@balance');
    $router->get('/user/transactions', 'App\Controllers\UserController@transactions');
    $router->get('/user/bets', 'App\Controllers\UserController@bets');
    $router->get('/user/nfts', 'App\Controllers\UserController@nfts');
    
    // Betting routes
    $router->post('/bets', 'App\Controllers\BetController@place');
    $router->get('/bets/{id}', 'App\Controllers\BetController@show');
    $router->get('/bets/history', 'App\Controllers\BetController@history');
    
    // NFT routes
    $router->post('/nft/mint', 'App\Controllers\NFTController@mint');
    $router->post('/nft/{id}/buy', 'App\Controllers\NFTController@buy');
    $router->post('/nft/{id}/sell', 'App\Controllers\NFTController@sell');
    $router->post('/nft/{id}/bid', 'App\Controllers\NFTController@bid');
    $router->put('/nft/{id}', 'App\Controllers\NFTController@update');
    
    // Payment routes
    $router->post('/payments/deposit', 'App\Controllers\PaymentController@deposit');
    $router->post('/payments/withdraw', 'App\Controllers\PaymentController@withdraw');
    $router->post('/payments/paystack', 'App\Controllers\PaymentController@paystack');
    $router->get('/payments/methods', 'App\Controllers\PaymentController@methods');
    $router->post('/payments/methods', 'App\Controllers\PaymentController@addMethod');
    
    // Admin routes
    $router->group('/admin', function($router) {
        $router->get('/dashboard', 'App\Controllers\AdminController@dashboard');
        $router->get('/users', 'App\Controllers\AdminController@users');
        $router->put('/users/{id}', 'App\Controllers\AdminController@updateUser');
        $router->get('/games', 'App\Controllers\AdminController@games');
        $router->post('/games', 'App\Controllers\AdminController@createGame');
        $router->put('/games/{id}', 'App\Controllers\AdminController@updateGame');
        $router->get('/transactions', 'App\Controllers\AdminController@transactions');
        $router->get('/audit-log', 'App\Controllers\AdminController@auditLog');
        $router->get('/settings', 'App\Controllers\AdminController@settings');
        $router->put('/settings', 'App\Controllers\AdminController@updateSettings');
    });
});

// Handle request
try {
    $router->dispatch();
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Internal server error',
        'error' => $e->getMessage()
    ]);
}
