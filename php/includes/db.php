<?php
declare(strict_types=1);

/**
 * RVITians Command Center — MySQL / MariaDB PDO Singleton
 * Strictly enforces prepared statements (ATTR_EMULATE_PREPARES = false) and utf8mb4.
 */

function rvit_db_config(): array
{
    return [
        'host'    => env_val('DB_HOST', '127.0.0.1'),
        'port'    => (int)env_val('DB_PORT', '3306'),
        'name'    => env_val('DB_NAME', 'rvitians_db'),
        'user'    => env_val('DB_USER', 'root'),
        'pass'    => env_val('DB_PASS', ''),
        'charset' => env_val('DB_CHARSET', 'utf8mb4'),
    ];
}

function rvit_db(bool $reset = false): PDO
{
    static $pdo = null;
    if ($reset) {
        $pdo = null;
    }
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $cfg = rvit_db_config();
    $dsn = sprintf(
        'mysql:host=%s;port=%d;dbname=%s;charset=%s',
        $cfg['host'],
        $cfg['port'],
        $cfg['name'],
        $cfg['charset']
    );

    $pdo = new PDO($dsn, $cfg['user'], $cfg['pass'], [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
        PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci",
    ]);

    return $pdo;
}

/**
 * Safely checks whether MySQL is reachable and core schema tables exist.
 */
function rvit_db_try(): ?PDO
{
    static $checked = false;
    static $cached = null;

    if ($checked) {
        return $cached;
    }
    $checked = true;

    try {
        $pdo = rvit_db();
        $pdo->query('SELECT 1 FROM company_settings LIMIT 1');
        $cached = $pdo;
    } catch (Throwable) {
        $cached = null;
    }

    return $cached;
}
