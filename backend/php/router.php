<?php
declare(strict_types=1);

/**
 * Built-in PHP Development Server Router
 * Run: php -S localhost:8000 router.php (from inside php/)
 */

$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$cleanPath = '/' . trim($uriPath, '/');
$fullFile = __DIR__ . $uriPath;

// Block direct HTTP access to private directories even on built-in PHP dev server
if (preg_match('#^/(database|includes|storage|uploads|tests)(/|$)#i', $cleanPath) || preg_match('#/\.(env|htaccess)#i', $cleanPath)) {
    http_response_code(403);
    echo 'Forbidden';
    exit;
}

// Serve existing static assets (CSS, JS, MP4, images) directly
if ($uriPath !== '/' && is_file($fullFile)) {
    return false;
}

$routes = [
    '/'                                => __DIR__ . '/index.php',
    '/site'                            => __DIR__ . '/site.php',
    '/about'                           => __DIR__ . '/about.php',
    '/careers'                         => __DIR__ . '/careers.php',
    '/alumni'                          => __DIR__ . '/alumni.php',
    '/investors'                       => __DIR__ . '/investors.php',
    '/newsroom'                        => __DIR__ . '/newsroom.php',
    '/country'                         => __DIR__ . '/country.php',
    '/chat'                            => __DIR__ . '/chat.php',
    '/start-project'                   => __DIR__ . '/start-project.php',
    '/offering'                        => __DIR__ . '/offering.php',
    '/project'                         => __DIR__ . '/project.php',
    '/pages'                           => __DIR__ . '/pages/page.php',
    '/privacy'                         => __DIR__ . '/legal.php',
    '/terms'                           => __DIR__ . '/legal.php',
    '/cookies'                         => __DIR__ . '/legal.php',
    '/esg'                             => __DIR__ . '/legal.php',
    '/sitemap'                         => __DIR__ . '/legal.php',
    '/admin'                           => __DIR__ . '/admin/index.php',
    '/admin-console'                   => __DIR__ . '/admin/index.php',
    '/admin/login'                     => __DIR__ . '/admin/login.php',
    '/crew'                            => __DIR__ . '/index.php',
    '/api/rvit/crew/login'             => __DIR__ . '/api/v2_router.php',
    '/api/rvit/crew/session'           => __DIR__ . '/api/v2_router.php',
    '/api/rvit/crew/profile'           => __DIR__ . '/api/v2_router.php',
    '/api/rvit/crew/logout'            => __DIR__ . '/api/v2_router.php',
    '/api/rvit/crew/dashboard'         => __DIR__ . '/api/v2_router.php',
    '/api/rvit/crew/password'          => __DIR__ . '/api/v2_router.php',
    '/api/rvit/command-center'         => __DIR__ . '/api/command_center.php',
    '/api/rvit/public'                 => __DIR__ . '/api/public.php',
    '/api/rvit/upload'                 => __DIR__ . '/api/upload.php',
    '/api/rvit/chat'                   => __DIR__ . '/api/chat.php',
    '/api/rvit/submit'                 => __DIR__ . '/api/submit.php',
    '/api/rvit/request'                => __DIR__ . '/api/request.php',
    '/api/rvit/request/status'         => __DIR__ . '/api/request.php',
    '/api/rvit/request/message'        => __DIR__ . '/api/request.php',
    '/api/rvit/developer'              => __DIR__ . '/api/developer.php',
    '/api/rvit/developer/requests'     => __DIR__ . '/api/developer.php',
    '/api/rvit/admin'                  => __DIR__ . '/api/admin.php',
    '/api/rvit/admin/login'            => __DIR__ . '/api/admin.php',
    '/api/rvit/admin/logout'           => __DIR__ . '/api/admin.php',
    '/api/rvit/admin/stats'            => __DIR__ . '/api/admin.php',
    '/api/rvit/contact'                => __DIR__ . '/api/contact.php',
    '/api/contact'                     => __DIR__ . '/api/contact.php',
    '/api/rvit/careers'                => __DIR__ . '/api/careers.php',
    '/api/careers'                     => __DIR__ . '/api/careers.php',
];

if (isset($routes[$cleanPath])) {
    if (in_array($cleanPath, ['/privacy', '/terms', '/cookies', '/esg', '/sitemap'], true) && empty($_GET['page'])) {
        $_GET['page'] = ltrim($cleanPath, '/');
    }
    if ($cleanPath === '/api/rvit/admin/stats' && empty($_GET['view'])) {
        $_GET['view'] = 'stats';
    }
    require $routes[$cleanPath];
    exit;
}

if (preg_match('#^/api/rvit/(?:crew|cc)/#i', $cleanPath)) {
    require __DIR__ . '/api/v2_router.php';
    exit;
}

if (preg_match('#^/api/rvit/developer/requests/([^/]+)/(action|message)$#i', $cleanPath)) {
    require __DIR__ . '/api/v2_router.php';
    exit;
}

if (preg_match('#^/api/rvit/developer/requests/(RVIT-\d{4}-\d{5})(?:/message)?$#i', $cleanPath)) {
    require __DIR__ . '/api/developer.php';
    exit;
}

if (preg_match('#^/pages/([a-z0-9-]+)$#i', $cleanPath, $m)) {
    $_GET['slug'] = $m[1];
    require __DIR__ . '/pages/page.php';
    exit;
}

http_response_code(404);
require __DIR__ . '/site.php';
