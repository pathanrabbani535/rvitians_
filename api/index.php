<?php
declare(strict_types=1);

$requestUri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$cleanPath = '/' . trim($requestUri, '/');
if ($cleanPath !== '/') {
    $cleanPath = rtrim($cleanPath, '/');
}

$_GET['_api_path'] = $cleanPath;
require dirname(__DIR__) . '/backend/php/api/v2_router.php';

