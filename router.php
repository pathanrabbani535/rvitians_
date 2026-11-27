<?php
declare(strict_types=1);

/**
 * Built-in PHP Development Server Router for RVITians
 * Run: php -S localhost:8080 router.php
 */

$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$cleanPath = '/' . trim($uriPath, '/');

// Block private directories & sensitive files
if (
    preg_match('#^/(src|storage|backups|node_modules|php/database|php/includes|php/storage|php/uploads|php/tests)(/|$)#i', $cleanPath) ||
    preg_match('#/\.(env|htaccess)$#i', $cleanPath) ||
    preg_match('#\.(sql|ts|tsx|log|bak)$#i', $cleanPath)
) {
    http_response_code(403);
    echo 'Forbidden';
    exit;
}

// Serve static files from root (e.g. /dist/assets/*) or public/ (e.g. /assets/*)
$rootFile = __DIR__ . $cleanPath;
if ($cleanPath !== '/' && is_file($rootFile)) {
    return false;
}
$publicFile = __DIR__ . '/public' . $cleanPath;
if ($cleanPath !== '/' && is_file($publicFile)) {
    $ext = strtolower(pathinfo($publicFile, PATHINFO_EXTENSION));
    $mimeMap = [
        'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png',
        'webp' => 'image/webp', 'svg' => 'image/svg+xml', 'gif' => 'image/gif',
        'mp4' => 'video/mp4', 'css' => 'text/css', 'js' => 'application/javascript',
        'json' => 'application/json', 'woff2' => 'font/woff2',
    ];
    if (isset($mimeMap[$ext])) {
        header('Content-Type: ' . $mimeMap[$ext]);
    }
    readfile($publicFile);
    exit;
}

require __DIR__ . '/index.php';

