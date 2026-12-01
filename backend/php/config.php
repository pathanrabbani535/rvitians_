<?php
declare(strict_types=1);

/**
 * RVITians Technologies — Production Configuration & Security Helpers (PHP 8.2+)
 * Pure PHP + MySQL/MariaDB PDO, cPanel/Apache compatible.
 */

define('APP_NAME', 'RVITians');
define('APP_TITLE', 'RVITians Technologies | Software Engineering & Technology Solutions');
define('APP_DESCRIPTION', 'RVITians engineers intelligent digital solutions, custom software products, cloud architectures and modern web and mobile platforms.');
define('BASE_PATH', __DIR__);
define('STORAGE_DIR', BASE_PATH . '/storage');
define('UPLOADS_DIR', BASE_PATH . '/uploads');
define('REQUESTS_DIR', STORAGE_DIR . '/requests');
define('REQUESTS_INDEX_FILE', REQUESTS_DIR . '/index.json');
define('INQUIRIES_FILE', STORAGE_DIR . '/inquiries.json');
define('CAREERS_FILE', STORAGE_DIR . '/careers.json');

// Load .env from outside webroot (recommended on cPanel: /home/user/.env.rvitians) or php/.env
(function (): void {
    $candidates = [
        dirname(BASE_PATH, 2) . '/.env.rvitians',
        dirname(BASE_PATH, 3) . '/.env.rvitians',
        dirname(BASE_PATH) . '/.env.rvitians',
        BASE_PATH . '/.env',
        dirname(BASE_PATH) . '/.env',
    ];
    foreach ($candidates as $envPath) {
        if (!is_file($envPath) || !is_readable($envPath)) {
            continue;
        }
        $lines = file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        if (!is_array($lines)) {
            continue;
        }
        foreach ($lines as $line) {
            $trimmed = trim($line);
            if ($trimmed === '' || str_starts_with($trimmed, '#') || !str_contains($trimmed, '=')) {
                continue;
            }
            [$k, $v] = explode('=', $trimmed, 2);
            $key = trim($k);
            $val = trim($v, " \t\n\r\0\x0B\"'");
            if ($key !== '' && getenv($key) === false) {
                putenv("{$key}={$val}");
                $_ENV[$key] = $val;
            }
        }
        break;
    }
})();

function env_val(string $key, string $default = ''): string
{
    $val = getenv($key);
    return ($val !== false && $val !== '') ? (string)$val : $default;
}

function rvit_is_production_env(): bool
{
    return strtolower(env_val('APP_ENV', 'development')) === 'production';
}

function rvit_validate_production_env(): array
{
    if (!rvit_is_production_env()) {
        return ['ok' => true, 'errors' => []];
    }
    $errors = [];
    $dbPass = env_val('DB_PASS', '');
    if ($dbPass === '' || $dbPass === 'change_this_strong_database_password') {
        $errors[] = 'DB_PASS must be configured with a non-placeholder password in production.';
    }
    $adminPass = env_val('RVIT_ADMIN_PASSWORD', '');
    if ($adminPass !== '' && in_array($adminPass, ['ChangeMe!2026#Rvit', 'RVITians@Admin2026', 'rvit-admin-2026', 'CHANGE_ME_BEFORE_PRODUCTION'], true)) {
        $errors[] = 'RVIT_ADMIN_PASSWORD cannot use a known placeholder value in production.';
    }
    return ['ok' => empty($errors), 'errors' => $errors];
}

function rvit_is_https(): bool
{
    if (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off') {
        return true;
    }
    if ((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https') {
        return true;
    }
    return ((int)($_SERVER['SERVER_PORT'] ?? 80)) === 443;
}

if (PHP_SAPI !== 'cli' && session_status() === PHP_SESSION_NONE) {
    $cookieSecureEnv = strtolower(env_val('COOKIE_SECURE', 'auto'));
    $cookieSecure = match ($cookieSecureEnv) {
        'true', '1', 'yes' => true,
        'false', '0', 'no' => false,
        default => rvit_is_https(),
    };
    $lifetime = max(900, (int)env_val('SESSION_LIFETIME', '28800'));

    session_name('RVIT_SESSID');
    session_start([
        'cookie_httponly' => true,
        'cookie_secure' => $cookieSecure,
        'cookie_samesite' => 'Lax',
        'cookie_lifetime' => 0,
        'gc_maxlifetime' => $lifetime,
        'use_strict_mode' => true,
        'use_only_cookies' => true,
    ]);
}

function e(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function rvit_client_ip(): string
{
    $ip = (string)($_SERVER['REMOTE_ADDR'] ?? '127.0.0.1');
    return mb_substr(trim($ip), 0, 45);
}

function rvit_user_agent(): string
{
    return mb_substr(trim((string)($_SERVER['HTTP_USER_AGENT'] ?? '')), 0, 255);
}

function csrf_token(): string
{
    if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function verify_csrf(?string $token): bool
{
    if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
        return false;
    }
    $candidate = $token;
    if ($candidate === null || $candidate === '') {
        $candidate = isset($_SERVER['HTTP_X_CSRF_TOKEN']) ? (string)$_SERVER['HTTP_X_CSRF_TOKEN'] : '';
    }
    if ($candidate === '') {
        return false;
    }
    return hash_equals($_SESSION['csrf_token'], $candidate);
}

function send_security_headers(): void
{
    if (headers_sent() || PHP_SAPI === 'cli') {
        return;
    }
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: SAMEORIGIN');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Permissions-Policy: camera=(), microphone=(self), geolocation=()');
}

function rvit_json_response(array $payload, int $status = 200): never
{
    send_security_headers();
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate');
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function rvit_read_json_input(): array
{
    $rawBody = file_get_contents('php://input');
    if (is_string($rawBody) && trim($rawBody) !== '') {
        $decoded = json_decode($rawBody, true);
        if (is_array($decoded)) {
            return $decoded;
        }
    }
    return is_array($_POST) ? $_POST : [];
}

function ensure_storage(): void
{
    foreach ([STORAGE_DIR, REQUESTS_DIR, UPLOADS_DIR] as $dir) {
        if (!is_dir($dir)) {
            @mkdir($dir, 0755, true);
        }
    }
}

function verify_dev_api_key(string $secret): bool
{
    $devKey = env_val('RVIT_DEV_KEY', '');
    return $devKey !== '' && $secret !== '' && hash_equals($devKey, $secret);
}

function verify_admin_credentials(string $secret): bool
{
    if ($secret === '') {
        return false;
    }
    if (verify_dev_api_key($secret)) {
        return true;
    }
    $adminPass = env_val('RVIT_ADMIN_PASSWORD', '');
    return $adminPass !== '' && hash_equals($adminPass, $secret);
}

function is_admin_authenticated(): bool
{
    if (function_exists('rvit_auth_current_user')) {
        return rvit_auth_current_user() !== null;
    }
    return !empty($_SESSION['rvit_admin_auth']) && $_SESSION['rvit_admin_auth'] === true;
}

function rvit_slugify(string $text, string $fallback = 'item'): string
{
    $slug = strtolower(trim($text));
    $slug = (string)preg_replace('/[^a-z0-9]+/', '-', $slug);
    $slug = trim($slug, '-');
    return $slug !== '' ? mb_substr($slug, 0, 140) : $fallback . '-' . bin2hex(random_bytes(3));
}

function rvit_normalize_datetime(?string $iso): string
{
    if ($iso === null || trim($iso) === '') {
        return gmdate('Y-m-d H:i:s');
    }
    $ts = strtotime($iso);
    return $ts !== false ? gmdate('Y-m-d H:i:s', $ts) : gmdate('Y-m-d H:i:s');
}
