<?php
declare(strict_types=1);

/**
 * RVITians Command Center — Production Authentication, RBAC & Audit Logger (Phase 3)
 */

require_once __DIR__ . '/db.php';

const RVIT_ROLES = [
    'super_admin'        => 'Super Admin',
    'admin'              => 'Admin',
    'member'             => 'Member',
    'operations_manager' => 'Operations Manager',
    'hr_manager'         => 'HR Manager',
    'team_lead'          => 'Team Lead',
    'content_manager'    => 'Content Manager',
    'developer'          => 'Developer',
    'crm'                => 'CRM Team',
];

const RVIT_ROLE_PERMISSIONS = [
    'super_admin' => ['*'],
    'admin' => [
        'dashboard.view',
        'inquiries.manage',
        'requests.manage',
        'active_projects.manage',
        'clients.view',
        'portfolio.manage',
        'services.manage',
        'faqs.manage',
        'company.manage',
        'social.manage',
        'talksy.manage',
        'careers.manage',
        'positions.manage',
        'team.view',
        'team.manage',
        'team.private_view',
        'onboarding.manage',
        'workforce.view',
        'tasks.manage',
        'tasks.review',
        'communication.manage',
        'announcements.manage',
        'exports.run',
        'profile.manage',
    ],
    'member' => [
        'dashboard.view',
        'team.view',
        'tasks.manage',
        'communication.manage',
        'profile.manage',
    ],
    'operations_manager' => [
        'dashboard.view',
        'inquiries.manage',
        'requests.manage',
        'active_projects.manage',
        'clients.view',
        'social.manage',
        'exports.run',
        'profile.manage',
        'team.view',
        'workforce.view',
        'tasks.manage',
        'tasks.review',
        'communication.manage',
    ],
    'hr_manager' => [
        'dashboard.view',
        'careers.manage',
        'exports.run',
        'profile.manage',
        'team.view',
        'team.manage',
        'team.private_view',
        'onboarding.manage',
        'workforce.view',
        'communication.manage',
    ],
    'team_lead' => [
        'dashboard.view',
        'active_projects.manage',
        'team.view',
        'workforce.view',
        'tasks.manage',
        'tasks.review',
        'communication.manage',
        'profile.manage',
    ],
    'content_manager' => [
        'dashboard.view',
        'portfolio.manage',
        'services.manage',
        'faqs.manage',
        'company.manage',
        'social.manage',
        'talksy.manage',
        'profile.manage',
    ],
    'developer' => [
        'dashboard.view',
        'requests.manage',
        'active_projects.manage',
        'talksy.view',
        'team.view',
        'tasks.manage',
        'communication.manage',
        'profile.manage',
    ],
    'crm' => [
        'dashboard.view',
        'inquiries.manage',
        'requests.manage',
        'clients.view',
        'team.view',
        'communication.manage',
        'exports.run',
        'profile.manage',
    ],
];

function rvit_password_hash(string $plain): string
{
    if (defined('PASSWORD_ARGON2ID')) {
        return password_hash($plain, PASSWORD_ARGON2ID);
    }
    return password_hash($plain, PASSWORD_BCRYPT, ['cost' => 12]);
}

function rvit_role_label(string $role): string
{
    return RVIT_ROLES[$role] ?? ucwords(str_replace('_', ' ', $role));
}

function rvit_user_can(?array $user, string $permission): bool
{
    if ($user === null) {
        return false;
    }
    if ((!empty($user['is_crm']) || !empty($user['isCrm']))
        && in_array($permission, ['dashboard.view', 'inquiries.manage', 'requests.manage', 'clients.view', 'exports.run', 'team.view', 'communication.manage', 'profile.manage'], true)) {
        return true;
    }
    $role = (string)($user['role'] ?? '');
    $perms = RVIT_ROLE_PERMISSIONS[$role] ?? [];
    return in_array('*', $perms, true) || in_array($permission, $perms, true);
}

function rvit_user_permissions(array $user): array
{
    $role = (string)($user['role'] ?? '');
    return RVIT_ROLE_PERMISSIONS[$role] ?? [];
}

function rvit_admin_role_for_crew_access(string $accessRole): ?string
{
    return match ($accessRole) {
        'super_admin' => 'super_admin',
        'admin' => 'admin',
        'team_leader', 'team_lead' => 'team_lead',
        'crm' => 'crm',
        'member', 'crew_member' => 'member',
        default => null,
    };
}

function rvit_log_activity(
    string $action,
    string $entityType = '',
    string $entityRef = '',
    array $details = [],
    ?array $actorOverride = null
): void {
    try {
        $pdo = rvit_db();
        $actor = $actorOverride ?? rvit_auth_current_user();
        $stmt = $pdo->prepare(
            'INSERT INTO activity_logs
            (admin_user_id, actor_name, actor_role, action, entity_type, entity_ref, details_json, ip_address, user_agent)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $actor ? (int)$actor['id'] : null,
            $actor ? (string)$actor['full_name'] : 'System',
            $actor ? (string)$actor['role'] : 'system',
            mb_substr($action, 0, 80),
            mb_substr($entityType, 0, 60),
            mb_substr($entityRef, 0, 80),
            !empty($details) ? json_encode($details, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) : null,
            rvit_client_ip(),
            rvit_user_agent(),
        ]);
    } catch (Throwable) {
        // Audit logging must never crash the primary operation.
    }
}

function rvit_is_login_throttled(PDO $pdo, string $identifier, string $ip): array
{
    $windowMinutes = 15;
    $maxFailures = 8;

    $stmt = $pdo->prepare(
        'SELECT COUNT(*) FROM login_attempts
         WHERE succeeded = 0
           AND attempted_at >= (UTC_TIMESTAMP() - INTERVAL ? MINUTE)
           AND (ip_address = ? OR identifier = ?)'
    );
    $stmt->execute([$windowMinutes, $ip, strtolower(trim($identifier))]);
    $failures = (int)$stmt->fetchColumn();

    return [
        'throttled' => $failures >= $maxFailures,
        'failures' => $failures,
        'maxFailures' => $maxFailures,
        'windowMinutes' => $windowMinutes,
    ];
}

function rvit_record_login_attempt(PDO $pdo, string $identifier, string $ip, bool $succeeded): void
{
    $stmt = $pdo->prepare(
        'INSERT INTO login_attempts (identifier, ip_address, succeeded, attempted_at)
         VALUES (?, ?, ?, UTC_TIMESTAMP())'
    );
    $stmt->execute([strtolower(trim($identifier)), $ip, $succeeded ? 1 : 0]);
}

function rvit_auth_login(string $identifier, string $password): array
{
    $cleanIdentifier = strtolower(trim($identifier));
    $ip = rvit_client_ip();
    $pdo = rvit_db();

    $throttle = rvit_is_login_throttled($pdo, $cleanIdentifier ?: 'passcode', $ip);
    if ($throttle['throttled']) {
        rvit_log_activity('AUTH_THROTTLED', 'admin_user', $cleanIdentifier, ['ip' => $ip]);
        return [
            'ok' => false,
            'status' => 429,
            'error' => "Too many failed sign-in attempts. Please wait {$throttle['windowMinutes']} minutes before retrying.",
        ];
    }

    if ($cleanIdentifier === '' || $password === '') {
        return ['ok' => false, 'status' => 422, 'error' => 'Administrator ID/email and password are required.'];
    }

    if (ctype_digit($cleanIdentifier) && (int)$cleanIdentifier > 0) {
        $stmt = $pdo->prepare('SELECT * FROM admin_users WHERE id = ? LIMIT 1');
        $stmt->execute([(int)$cleanIdentifier]);
    } else {
        $stmt = $pdo->prepare('SELECT * FROM admin_users WHERE email = ? LIMIT 1');
        $stmt->execute([$cleanIdentifier]);
    }
    $user = $stmt->fetch();

    if (!$user || (int)$user['is_active'] !== 1 || !password_verify($password, (string)$user['password_hash'])) {
        rvit_record_login_attempt($pdo, $cleanIdentifier, $ip, false);
        rvit_log_activity('AUTH_LOGIN_FAILED', 'admin_user', $cleanIdentifier, ['ip' => $ip]);
        return ['ok' => false, 'status' => 401, 'error' => 'Invalid administrator ID/email or password.'];
    }

    // Rehash seamlessly if PHP algorithm cost upgraded
    $preferredAlgo = defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_BCRYPT;
    if (password_needs_rehash((string)$user['password_hash'], $preferredAlgo)) {
        $newHash = rvit_password_hash($password);
        $pdo->prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?')->execute([$newHash, (int)$user['id']]);
    }

    rvit_record_login_attempt($pdo, $cleanIdentifier, $ip, true);
    $pdo->prepare('UPDATE admin_users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?')->execute([(int)$user['id']]);

    if (PHP_SAPI !== 'cli' && session_status() === PHP_SESSION_ACTIVE) {
        session_regenerate_id(true);
    }

    $rawSessionToken = bin2hex(random_bytes(32));
    $tokenHash = hash('sha256', $rawSessionToken);
    $ttl = max(900, (int)env_val('SESSION_LIFETIME', '28800'));

    $insSess = $pdo->prepare(
        'INSERT INTO admin_sessions (admin_user_id, session_token_hash, ip_address, user_agent, expires_at)
         VALUES (?, ?, ?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND))'
    );
    $insSess->execute([(int)$user['id'], $tokenHash, $ip, rvit_user_agent(), $ttl]);

    $_SESSION['rvit_admin_auth'] = true;
    $_SESSION['rvit_admin_user_id'] = (int)$user['id'];
    $_SESSION['rvit_admin_session_token'] = $rawSessionToken;
    $_SESSION['rvit_admin_role'] = (string)$user['role'];

    $safeUser = [
        'id' => (int)$user['id'],
        'full_name' => (string)$user['full_name'],
        'email' => (string)$user['email'],
        'role' => (string)$user['role'],
        'role_label' => rvit_role_label((string)$user['role']),
        'permissions' => rvit_user_permissions($user),
        'must_change_password' => (bool)$user['must_change_password'],
    ];

    rvit_log_activity('AUTH_LOGIN_SUCCESS', 'admin_user', (string)$user['email'], ['role' => $user['role']], $safeUser);

    return ['ok' => true, 'user' => $safeUser, 'csrf_token' => csrf_token()];
}

function rvit_auth_logout(): void
{
    $user = rvit_auth_current_user();
    $token = (string)($_SESSION['rvit_admin_session_token'] ?? '');
    if ($token !== '') {
        try {
            $pdo = rvit_db();
            $pdo->prepare('UPDATE admin_sessions SET revoked_at = UTC_TIMESTAMP() WHERE session_token_hash = ?')
                ->execute([hash('sha256', $token)]);
        } catch (Throwable) {
            // Ignore DB errors during logout cleanup
        }
    }
    if ($user !== null) {
        rvit_log_activity('AUTH_LOGOUT', 'admin_user', (string)$user['email'], [], $user);
    }

    unset(
        $_SESSION['rvit_admin_auth'],
        $_SESSION['rvit_admin_user_id'],
        $_SESSION['rvit_admin_session_token'],
        $_SESSION['rvit_admin_role']
    );
    if (PHP_SAPI !== 'cli' && session_status() === PHP_SESSION_ACTIVE) {
        session_regenerate_id(true);
    }
}

function rvit_auth_current_user(bool $refresh = false): ?array
{
    static $cached = null;
    static $loaded = false;
    if ($refresh) {
        $loaded = false;
        $cached = null;
    }
    if ($loaded) {
        return $cached;
    }
    $loaded = true;

    $token = (string)($_SESSION['rvit_admin_session_token'] ?? '');
    $uid = (int)($_SESSION['rvit_admin_user_id'] ?? 0);
    if ($token === '' || $uid <= 0) {
        return null;
    }

    try {
        $pdo = rvit_db();
        $stmt = $pdo->prepare(
            'SELECT u.id, u.full_name, u.email, u.role, u.is_active, u.must_change_password, u.last_login_at, s.id AS session_id
             FROM admin_sessions s
             INNER JOIN admin_users u ON u.id = s.admin_user_id
             WHERE s.session_token_hash = ?
               AND s.admin_user_id = ?
               AND s.revoked_at IS NULL
               AND s.expires_at > UTC_TIMESTAMP()
               AND u.is_active = 1
             LIMIT 1'
        );
        $stmt->execute([hash('sha256', $token), $uid]);
        $row = $stmt->fetch();
        if (!$row) {
            unset($_SESSION['rvit_admin_auth'], $_SESSION['rvit_admin_user_id'], $_SESSION['rvit_admin_session_token']);
            return null;
        }
        $cached = [
            'id' => (int)$row['id'],
            'session_id' => (int)$row['session_id'],
            'full_name' => (string)$row['full_name'],
            'email' => (string)$row['email'],
            'role' => (string)$row['role'],
            'role_label' => rvit_role_label((string)$row['role']),
            'permissions' => rvit_user_permissions($row),
            'must_change_password' => (bool)$row['must_change_password'],
            'last_login_at' => $row['last_login_at'],
        ];
        return $cached;
    } catch (Throwable) {
        return null;
    }
}

function rvit_auth_require_api(?string $permission = null): array
{
    $user = rvit_auth_current_user();
    if ($user === null) {
        rvit_json_response(['ok' => false, 'error' => 'Authentication required. Please sign in again.'], 401);
    }
    if ($permission !== null && !rvit_user_can($user, $permission)) {
        rvit_json_response([
            'ok' => false,
            'error' => 'You do not have permission for this action (' . $permission . ').',
        ], 403);
    }
    return $user;
}

function rvit_auth_change_password(
    int $userId,
    string $currentPassword,
    string $newPassword,
    ?string $keepSessionToken = null
): array {
    if ($currentPassword === '') {
        return ['ok' => false, 'error' => 'Current password is required.'];
    }
    if (mb_strlen($newPassword) < 10) {
        return ['ok' => false, 'error' => 'New password must be at least 10 characters long.'];
    }
    $pdo = rvit_db();
    $stmt = $pdo->prepare('SELECT id, email, full_name, role, password_hash FROM admin_users WHERE id = ? LIMIT 1');
    $stmt->execute([$userId]);
    $row = $stmt->fetch();
    if (!$row) {
        return ['ok' => false, 'error' => 'Account not found.'];
    }
    if (!password_verify($currentPassword, (string)$row['password_hash'])) {
        return ['ok' => false, 'error' => 'Current password is incorrect.'];
    }

    $hash = rvit_password_hash($newPassword);
    $pdo->prepare('UPDATE admin_users SET password_hash = ?, must_change_password = 0 WHERE id = ?')
        ->execute([$hash, $userId]);

    // Revoke all other active sessions for this user after password rotation
    if ($keepSessionToken !== null && $keepSessionToken !== '') {
        $pdo->prepare(
            'UPDATE admin_sessions SET revoked_at = UTC_TIMESTAMP()
             WHERE admin_user_id = ? AND session_token_hash != ? AND revoked_at IS NULL'
        )->execute([$userId, hash('sha256', $keepSessionToken)]);
    } else {
        $pdo->prepare(
            'UPDATE admin_sessions SET revoked_at = UTC_TIMESTAMP()
             WHERE admin_user_id = ? AND revoked_at IS NULL'
        )->execute([$userId]);
    }

    rvit_log_activity('PASSWORD_CHANGED', 'admin_user', (string)$row['email'], [], [
        'id' => (int)$row['id'],
        'full_name' => (string)$row['full_name'],
        'role' => (string)$row['role'],
    ]);
    return ['ok' => true, 'message' => 'Password updated successfully.'];
}
