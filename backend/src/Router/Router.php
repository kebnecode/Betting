<?php

namespace App\Router;

class Router {
    private $routes = [];
    private $currentGroup = '';

    public function get($path, $handler) {
        $this->addRoute('GET', $path, $handler);
    }

    public function post($path, $handler) {
        $this->addRoute('POST', $path, $handler);
    }

    public function put($path, $handler) {
        $this->addRoute('PUT', $path, $handler);
    }

    public function delete($path, $handler) {
        $this->addRoute('DELETE', $path, $handler);
    }

    public function group($prefix, $callback) {
        $oldGroup = $this->currentGroup;
        $this->currentGroup = $prefix;
        $callback($this);
        $this->currentGroup = $oldGroup;
    }

    private function addRoute($method, $path, $handler) {
        $fullPath = $this->currentGroup . $path;
        $this->routes[] = [
            'method' => $method,
            'path' => $fullPath,
            'handler' => $handler
        ];
    }

    public function dispatch() {
        $method = $_SERVER['REQUEST_METHOD'];
        $uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
        $uri = str_replace('/index.php', '', $uri);

        foreach ($this->routes as $route) {
            if ($route['method'] === $method && $this->matchPath($route['path'], $uri)) {
                $this->callHandler($route['handler'], $uri);
                return;
            }
        }

        http_response_code(404);
        echo json_encode([
            'success' => false,
            'message' => 'Route not found'
        ]);
    }

    private function matchPath($routePath, $requestUri) {
        $routePath = preg_replace('/{[^}]+}/', '([^/]+)', $routePath);
        $routePath = '#^' . $routePath . '$#';
        return preg_match($routePath, $requestUri);
    }

    private function callHandler($handler, $uri) {
        list($controllerName, $methodName) = explode('@', $handler);
        $controllerClass = "App\\Controllers\\{$controllerName}";
        
        if (!class_exists($controllerClass)) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Controller not found'
            ]);
            return;
        }

        $controller = new $controllerClass();
        
        if (!method_exists($controller, $methodName)) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Method not found'
            ]);
            return;
        }

        $params = $this->extractParams($uri);
        call_user_func_array([$controller, $methodName], $params);
    }

    private function extractParams($uri) {
        // Extract parameters from URI for routes with placeholders
        // This is a simplified version - in production, you'd want more robust parameter extraction
        return [];
    }
}
