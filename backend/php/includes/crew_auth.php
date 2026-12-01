<?php
declare(strict_types=1);

/**
 * RVITians Crew Workspace — Dedicated Employee Authentication & Invitation Engine
 *
 * Strictly isolated from Command Center admin_users / admin_sessions.
 * Enforces Argon2id/Bcrypt passwords, login rate-limiting, HttpOnly session binding,
 * revocation on account suspension/offboarding, and secure invitation-based onboarding.
 */

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/auth.php';

function rvit_crew_login_throttle_key(string $email): string
{
    return 'crew:' . strtolower(trim($email));
}

function rvit_crew_record_attempt(string $email, bool $success): void
{
    rvit_record_login_attempt(rvit_db(), rvit_crew_login_throttle_key($email), rvit_client_ip(), $success);
}

function rvit_crew_is_throttled(string $email): bool
{
    $verdict = rvit_is_login_throttled(rvit_db(), rvit_crew_login_throttle_key($email), rvit_client_ip());
    return !empty($verdict['throttled']);
}

function rvit_crew_revoke_all_sessions(int $employeeId): void
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'UPDATE employee_sessions es
         INNER JOIN employee_accounts ea ON ea.id = es.employee_account_id
         SET es.revoked_at = UTC_TIMESTAMP()
         WHERE ea.employee_id = ? AND es.revoked_at IS NULL'
    );
    $stmt->execute([$employeeId]);
}

function rvit_crew_bootstrap_invited_account(PDO $pdo, array &$row, string $password): bool
{
    $initialPassword = env_val('RVIT_CREW_INITIAL_PASSWORD', '');
    if (
        strlen($initialPassword) < 10
        || !hash_equals(hash('sha256', $initialPassword), hash('sha256', $password))
        || (string)$row['account_status'] !== 'invited'
        || (int)$row['is_active'] === 1
        || (int)$row['is_suspended'] === 1
        || trim((string)$row['password_hash']) !== ''
    ) {
        return false;
    }

    $pdo->beginTransaction();
    try {
        $lock = $pdo->prepare(
            'SELECT is_active, is_suspended, password_hash
             FROM employee_accounts
             WHERE id = ?
             FOR UPDATE'
        );
        $lock->execute([(int)$row['id']]);
        $account = $lock->fetch();
        if (
            !$account
            || (int)$account['is_active'] === 1
            || (int)$account['is_suspended'] === 1
            || trim((string)$account['password_hash']) !== ''
        ) {
            $pdo->rollBack();
            return false;
        }

        $passwordHash = rvit_password_hash($password);
        $pdo->prepare(
            'UPDATE employee_accounts
             SET password_hash = ?, is_active = 1, must_change_password = 1,
                 password_set_at = UTC_TIMESTAMP()
             WHERE id = ?'
        )->execute([$passwordHash, (int)$row['id']]);
        $activateEmployee = $pdo->prepare(
            'UPDATE employees SET account_status = "active" WHERE id = ? AND account_status = "invited"'
        );
        $activateEmployee->execute([(int)$row['employee_id']]);
        if ($activateEmployee->rowCount() !== 1) {
            $pdo->rollBack();
            return false;
        }
        $pdo->commit();

        $row['password_hash'] = $passwordHash;
        $row['is_active'] = 1;
        $row['must_change_password'] = 1;
        $row['account_status'] = 'active';
        return true;
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e;
    }
}

function rvit_crew_login(string $identifier, string $password): array
{
    $identifierClean = strtolower(trim($identifier));
    if ($identifierClean === '' || $password === '') {
        return ['ok' => false, 'error' => 'Roll number/user ID and password are required.'];
    }

    if (rvit_crew_is_throttled($identifierClean)) {
        return ['ok' => false, 'error' => 'Too many failed sign-in attempts. Please wait 15 minutes before retrying.'];
    }

    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'SELECT ea.*, e.employee_code, e.full_name, e.official_email, e.phone, e.avatar_stored_name,
                e.department_id, e.designation_id, e.employment_type, e.assigned_team,
                e.team_lead_id, e.availability_status, e.account_status, e.joining_date,
                e.academic_year, e.branch,
                d.name AS department_name, dg.title AS designation_title
         FROM employee_accounts ea
         INNER JOIN employees e ON e.id = ea.employee_id
         LEFT JOIN departments d ON d.id = e.department_id
         LEFT JOIN designations dg ON dg.id = e.designation_id
         WHERE LOWER(ea.email) = ?
            OR LOWER(e.official_email) = ?
            OR LOWER(e.employee_code) = ?
         LIMIT 1'
    );
    $stmt->execute([$identifierClean, $identifierClean, $identifierClean]);
    $row = $stmt->fetch();

    if (!$row) {
        rvit_crew_record_attempt($identifierClean, false);
        return ['ok' => false, 'error' => 'Invalid crew credentials.'];
    }

    if ((int)$row['is_suspended'] === 1 || $row['account_status'] === 'suspended') {
        rvit_crew_record_attempt($identifierClean, false);
        return ['ok' => false, 'error' => 'Your crew account has been suspended. Please contact HR or your administrator.'];
    }

    if ($row['account_status'] === 'offboarded' || $row['account_status'] === 'inactive') {
        rvit_crew_record_attempt($identifierClean, false);
        return ['ok' => false, 'error' => 'Your crew account is not active. Please contact HR for assistance.'];
    }

    if (
        ((int)$row['is_active'] !== 1 || $row['account_status'] === 'invited' || trim((string)$row['password_hash']) === '')
        && !rvit_crew_bootstrap_invited_account($pdo, $row, $password)
    ) {
        rvit_crew_record_attempt($identifierClean, false);
        return ['ok' => false, 'error' => 'Account onboarding is not complete. Use your invitation link or the temporary crew password provided by your administrator.'];
    }

    if (!password_verify($password, (string)$row['password_hash'])) {
        rvit_crew_record_attempt($identifierClean, false);
        return ['ok' => false, 'error' => 'Invalid crew credentials.'];
    }

    rvit_crew_record_attempt($identifierClean, true);

    $rawToken = bin2hex(random_bytes(32));
    $tokenHash = hash('sha256', $rawToken);
    $ttl = max(900, (int)env_val('SESSION_LIFETIME', '28800'));
    $expiresAt = gmdate('Y-m-d H:i:s', time() + $ttl);

    $pdo->prepare(
        'INSERT INTO employee_sessions (employee_account_id, session_token_hash, ip_address, user_agent, expires_at)
         VALUES (?, ?, ?, ?, ?)'
    )->execute([(int)$row['id'], $tokenHash, rvit_client_ip(), rvit_user_agent(), $expiresAt]);

    $pdo->prepare('UPDATE employee_accounts SET last_login_at = UTC_TIMESTAMP() WHERE id = ?')
        ->execute([(int)$row['id']]);

    if (PHP_SAPI !== 'cli' && session_status() === PHP_SESSION_ACTIVE) {
        session_regenerate_id(true);
        $_SESSION['rvit_crew_auth'] = true;
        $_SESSION['rvit_crew_account_id'] = (int)$row['id'];
        $_SESSION['rvit_crew_employee_id'] = (int)$row['employee_id'];
        $_SESSION['rvit_crew_session_token'] = $rawToken;
        $_SESSION['rvit_crew_role'] = (string)$row['role'];
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }

    rvit_log_activity('crew.login', 'employee', (string)$row['employee_code'], [
        'employee_id' => (int)$row['employee_id'],
        'email' => $identifierClean,
        'role' => $row['role'],
    ], ['id' => null, 'full_name' => (string)$row['full_name'], 'role' => (string)$row['role']]);

    return [
        'ok' => true,
        'crew' => rvit_crew_sanitize_session_user($row),
        'csrfToken' => PHP_SAPI !== 'cli' ? csrf_token() : '',
    ];
}

function rvit_crew_sanitize_session_user(array $row): array
{
    return [
        'account_id' => (int)($row['id'] ?? $row['account_id'] ?? 0),
        'employee_id' => (int)($row['employee_id'] ?? 0),
        'employee_code' => (string)($row['employee_code'] ?? ''),
        'full_name' => (string)($row['full_name'] ?? ''),
        'email' => (string)($row['email'] ?? $row['official_email'] ?? ''),
        'phone' => (string)($row['phone'] ?? ''),
        'avatar_stored_name' => (string)($row['avatar_stored_name'] ?? ''),
        'role' => (string)($row['role'] ?? 'crew_member'),
        'department_id' => isset($row['department_id']) ? (int)$row['department_id'] : null,
        'department_name' => (string)($row['department_name'] ?? ''),
        'academic_year' => (string)($row['academic_year'] ?? '3rd Year'),
        'branch' => (string)($row['branch'] ?? 'CSE'),
        'designation_id' => isset($row['designation_id']) ? (int)$row['designation_id'] : null,
        'designation_title' => (string)($row['designation_title'] ?? ''),
        'employment_type' => (string)($row['employment_type'] ?? 'full_time'),
        'assigned_team' => (string)($row['assigned_team'] ?? ''),
        'availability_status' => (string)($row['availability_status'] ?? 'available'),
        'account_status' => (string)($row['account_status'] ?? 'active'),
        'joining_date' => $row['joining_date'] ?? null,
        'must_change_password' => (bool)($row['must_change_password'] ?? false),
        'last_login_at' => $row['last_login_at'] ?? null,
    ];
}

function rvit_crew_logout(): void
{
    $token = $_SESSION['rvit_crew_session_token'] ?? null;
    if (is_string($token) && $token !== '') {
        try {
            $pdo = rvit_db();
            $pdo->prepare('UPDATE employee_sessions SET revoked_at = UTC_TIMESTAMP() WHERE session_token_hash = ?')
                ->execute([hash('sha256', $token)]);
        } catch (Throwable) {
            // Best-effort revocation
        }
    }

    unset(
        $_SESSION['rvit_crew_auth'],
        $_SESSION['rvit_crew_account_id'],
        $_SESSION['rvit_crew_employee_id'],
        $_SESSION['rvit_crew_session_token'],
        $_SESSION['rvit_crew_role']
    );
}

function rvit_crew_current_user(): ?array
{
    if (empty($_SESSION['rvit_crew_auth']) || empty($_SESSION['rvit_crew_account_id']) || empty($_SESSION['rvit_crew_session_token'])) {
        return null;
    }

    try {
        $pdo = rvit_db();
        $tokenHash = hash('sha256', (string)$_SESSION['rvit_crew_session_token']);
        $stmt = $pdo->prepare(
            'SELECT ea.*, e.employee_code, e.full_name, e.official_email, e.phone, e.avatar_stored_name,
                    e.department_id, e.designation_id, e.employment_type, e.assigned_team,
                    e.team_lead_id, e.availability_status, e.account_status, e.joining_date,
                    e.academic_year, e.branch,
                    d.name AS department_name, dg.title AS designation_title
             FROM employee_sessions es
             INNER JOIN employee_accounts ea ON ea.id = es.employee_account_id
             INNER JOIN employees e ON e.id = ea.employee_id
             LEFT JOIN departments d ON d.id = e.department_id
             LEFT JOIN designations dg ON dg.id = e.designation_id
             WHERE es.session_token_hash = ?
               AND es.revoked_at IS NULL
               AND es.expires_at > UTC_TIMESTAMP()
               AND ea.is_active = 1
               AND ea.is_suspended = 0
               AND e.account_status = "active"
             LIMIT 1'
        );
        $stmt->execute([$tokenHash]);
        $row = $stmt->fetch();
        if (!$row) {
            rvit_crew_logout();
            return null;
        }
        return rvit_crew_sanitize_session_user($row);
    } catch (Throwable) {
        return null;
    }
}

function rvit_crew_require_api(): array
{
    $crew = rvit_crew_current_user();
    if ($crew === null) {
        rvit_json_response(['ok' => false, 'error' => 'Crew authentication required.'], 401);
    }
    return $crew;
}

function rvit_crew_validate_invitation(string $rawToken): ?array
{
    $clean = trim($rawToken);
    if ($clean === '' || strlen($clean) < 16) {
        return null;
    }
    $hash = hash('sha256', $clean);
    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'SELECT inv.*, e.employee_code, e.full_name, e.official_email, e.account_status,
                d.name AS department_name, dg.title AS designation_title
         FROM employee_invitations inv
         INNER JOIN employees e ON e.id = inv.employee_id
         LEFT JOIN departments d ON d.id = e.department_id
         LEFT JOIN designations dg ON dg.id = e.designation_id
         WHERE inv.token_hash = ?
           AND inv.accepted_at IS NULL
           AND inv.revoked_at IS NULL
           AND inv.expires_at > UTC_TIMESTAMP()
         LIMIT 1'
    );
    $stmt->execute([$hash]);
    $row = $stmt->fetch();
    return $row ?: null;
}

function rvit_crew_accept_invitation(string $rawToken, string $password, string $confirmPassword): array
{
    $inv = rvit_crew_validate_invitation($rawToken);
    if (!$inv) {
        return ['ok' => false, 'error' => 'This invitation link is invalid, expired, or has already been used.'];
    }

    if (strlen($password) < 10) {
        return ['ok' => false, 'error' => 'Password must be at least 10 characters long.'];
    }
    if (!preg_match('/[A-Za-z]/', $password) || !preg_match('/[0-9]/', $password)) {
        return ['ok' => false, 'error' => 'Password must include both letters and numbers.'];
    }
    if ($password !== $confirmPassword) {
        return ['ok' => false, 'error' => 'Passwords do not match.'];
    }

    $pdo = rvit_db();
    $empId = (int)$inv['employee_id'];
    $email = strtolower(trim((string)$inv['email']));
    $role = in_array((string)$inv['role'], ['crew_member', 'team_lead'], true) ? (string)$inv['role'] : 'crew_member';
    $hash = rvit_password_hash($password);

    $pdo->beginTransaction();
    try {
        // Activate or create employee_accounts record
        $accCheck = $pdo->prepare('SELECT id FROM employee_accounts WHERE employee_id = ? LIMIT 1');
        $accCheck->execute([$empId]);
        $acc = $accCheck->fetch();
        if ($acc) {
            $pdo->prepare(
                'UPDATE employee_accounts
                 SET email = ?, password_hash = ?, role = ?, is_active = 1, is_suspended = 0,
                     must_change_password = 0, password_set_at = UTC_TIMESTAMP()
                 WHERE employee_id = ?'
            )->execute([$email, $hash, $role, $empId]);
        } else {
            $pdo->prepare(
                'INSERT INTO employee_accounts (employee_id, email, password_hash, role, is_active, is_suspended, must_change_password, password_set_at)
                 VALUES (?, ?, ?, ?, 1, 0, 0, UTC_TIMESTAMP())'
            )->execute([$empId, $email, $hash, $role]);
        }

        // Activate employee status
        $pdo->prepare('UPDATE employees SET account_status = "active" WHERE id = ?')->execute([$empId]);

        // Mark invitation accepted & revoke any other pending invites for this employee
        $pdo->prepare('UPDATE employee_invitations SET accepted_at = UTC_TIMESTAMP() WHERE id = ?')
            ->execute([(int)$inv['id']]);
        $pdo->prepare('UPDATE employee_invitations SET revoked_at = UTC_TIMESTAMP() WHERE employee_id = ? AND id <> ? AND accepted_at IS NULL AND revoked_at IS NULL')
            ->execute([$empId, (int)$inv['id']]);

        // Complete onboarding record if present
        $pdo->prepare(
            'UPDATE employee_onboarding
             SET status = "completed", completed_at = UTC_TIMESTAMP()
             WHERE employee_id = ? AND status IN ("pending_invite","in_progress")'
        )->execute([$empId]);

        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        return ['ok' => false, 'error' => 'Could not complete account setup. Please try again.'];
    }

    rvit_log_activity('crew.invitation_accepted', 'employee', (string)$inv['employee_code'], [
        'employee_id' => $empId,
        'email' => $email,
        'role' => $role,
    ], ['id' => null, 'full_name' => (string)$inv['full_name'], 'role' => $role]);

    return [
        'ok' => true,
        'employee_id' => $empId,
        'employee_code' => (string)$inv['employee_code'],
        'email' => $email,
    ];
}

function rvit_crew_change_password(int $employeeId, string $currentPassword, string $newPassword): array
{
    if (strlen($newPassword) < 10) {
        return ['ok' => false, 'error' => 'New password must be at least 10 characters long.'];
    }
    $pdo = rvit_db();
    $stmt = $pdo->prepare('SELECT id, password_hash FROM employee_accounts WHERE employee_id = ? LIMIT 1');
    $stmt->execute([$employeeId]);
    $acc = $stmt->fetch();
    if (!$acc || !password_verify($currentPassword, (string)$acc['password_hash'])) {
        return ['ok' => false, 'error' => 'Current password is incorrect.'];
    }
    $pdo->prepare(
        'UPDATE employee_accounts SET password_hash = ?, must_change_password = 0, password_set_at = UTC_TIMESTAMP() WHERE id = ?'
    )->execute([rvit_password_hash($newPassword), (int)$acc['id']]);

    return ['ok' => true];
}
