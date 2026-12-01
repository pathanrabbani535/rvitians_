<?php
declare(strict_types=1);

/**
 * RVITians Command Center — System Administration, RBAC Users, Audit Logs, CSV & Backup Exports (Phase 3)
 */

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/auth.php';
require_once __DIR__ . '/scoping_engine.php';

// ---------------------------------------------------------------------------
// Admin Users & Role Management (Super Admin)
// ---------------------------------------------------------------------------

function rvit_repo_list_admin_users(): array
{
    $pdo = rvit_db();
    $rows = $pdo->query(
        'SELECT u.id, u.full_name, u.email, u.role, u.is_active, u.must_change_password, u.last_login_at, u.created_at,
                (SELECT COUNT(*) FROM admin_sessions s WHERE s.admin_user_id = u.id AND s.revoked_at IS NULL AND s.expires_at > UTC_TIMESTAMP()) AS active_sessions
         FROM admin_users u
         ORDER BY u.id ASC'
    )->fetchAll() ?: [];

    return array_map(static function (array $r): array {
        $r['id'] = (int)$r['id'];
        $r['is_active'] = (bool)$r['is_active'];
        $r['must_change_password'] = (bool)$r['must_change_password'];
        $r['active_sessions'] = (int)$r['active_sessions'];
        $r['role_label'] = rvit_role_label((string)$r['role']);
        return $r;
    }, $rows);
}

function rvit_repo_main_super_admin_id(): int
{
    $pdo = rvit_db();
    $mainId = (int)($pdo->query("SELECT id FROM admin_users WHERE role = 'super_admin' ORDER BY id ASC LIMIT 1")->fetchColumn() ?: 0);
    return $mainId > 0 ? $mainId : 1;
}

function rvit_repo_save_admin_user(array $input, array $actor): array
{
    $id = (int)($input['id'] ?? 0);
    $fullName = rvit_clean_text($input['full_name'] ?? '', 120);
    $email = strtolower(trim((string)($input['email'] ?? '')));
    $role = (string)($input['role'] ?? 'member');
    $isActive = array_key_exists('is_active', $input) ? (!empty($input['is_active']) ? 1 : 0) : 1;
    $password = (string)($input['password'] ?? '');

    if ($fullName === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return ['ok' => false, 'error' => 'Valid full name and email address are required.'];
    }
    if (!array_key_exists($role, RVIT_ROLES)) {
        return ['ok' => false, 'error' => 'Invalid role selected.'];
    }

    $pdo = rvit_db();
    $mainSuperId = rvit_repo_main_super_admin_id();
    if ($id > 0) {
        if ($id === $mainSuperId && ($role !== 'super_admin' || $isActive === 0)) {
            return ['ok' => false, 'error' => 'The main Super Admin cannot be removed, suspended, or demoted by anyone (including himself).'];
        }
        if ($id === (int)($actor['id'] ?? 0) && ($role !== 'super_admin' || $isActive === 0)) {
            return ['ok' => false, 'error' => 'You cannot deactivate or demote your own Super Admin account.'];
        }
        if ($role !== 'super_admin' || $isActive === 0) {
            $stSup = $pdo->prepare('SELECT COUNT(*) FROM admin_users WHERE role = "super_admin" AND is_active = 1 AND id <> ?');
            $stSup->execute([$id]);
            $otherSupers = (int)$stSup->fetchColumn();
            if ($otherSupers === 0) {
                return ['ok' => false, 'error' => 'At least one active Super Admin account must remain.'];
            }
        }

        if ($password !== '') {
            if (mb_strlen($password) < 10) {
                return ['ok' => false, 'error' => 'Password must be at least 10 characters long.'];
            }
            $pdo->prepare('UPDATE admin_users SET full_name = ?, email = ?, role = ?, is_active = ?, password_hash = ? WHERE id = ?')
                ->execute([$fullName, $email, $role, $isActive, rvit_password_hash($password), $id]);
        } else {
            $pdo->prepare('UPDATE admin_users SET full_name = ?, email = ?, role = ?, is_active = ? WHERE id = ?')
                ->execute([$fullName, $email, $role, $isActive, $id]);
        }
        if ($isActive === 0) {
            $pdo->prepare('UPDATE admin_sessions SET revoked_at = UTC_TIMESTAMP() WHERE admin_user_id = ? AND revoked_at IS NULL')->execute([$id]);
        }
        rvit_log_activity('ADMIN_USER_UPDATED', 'admin_user', $email, ['role' => $role, 'is_active' => (bool)$isActive], $actor);
    } else {
        if (mb_strlen($password) < 10) {
            return ['ok' => false, 'error' => 'Initial password must be at least 10 characters long.'];
        }
        $dup = $pdo->prepare('SELECT id FROM admin_users WHERE email = ? LIMIT 1');
        $dup->execute([$email]);
        if ($dup->fetchColumn()) {
            return ['ok' => false, 'error' => 'An admin account with that email already exists.'];
        }
        $pdo->prepare(
            'INSERT INTO admin_users (full_name, email, password_hash, role, is_active, must_change_password)
             VALUES (?, ?, ?, ?, ?, 1)'
        )->execute([$fullName, $email, rvit_password_hash($password), $role, $isActive]);
        $id = (int)$pdo->lastInsertId();
        rvit_log_activity('ADMIN_USER_CREATED', 'admin_user', $email, ['role' => $role], $actor);
    }

    return ['ok' => true, 'id' => $id, 'users' => rvit_repo_list_admin_users()];
}

function rvit_repo_delete_admin_user(int $targetUserId, array $actor): array
{
    if ($targetUserId <= 0) {
        return ['ok' => false, 'error' => 'Invalid user id.'];
    }
    $mainSuperId = rvit_repo_main_super_admin_id();
    if ($targetUserId === $mainSuperId) {
        return ['ok' => false, 'error' => 'The main Super Admin cannot be removed by anyone (including himself).'];
    }
    if ($targetUserId === (int)($actor['id'] ?? 0)) {
        return ['ok' => false, 'error' => 'You cannot remove your own currently active account.'];
    }

    $pdo = rvit_db();
    $st = $pdo->prepare('SELECT id, email, role FROM admin_users WHERE id = ? LIMIT 1');
    $st->execute([$targetUserId]);
    $target = $st->fetch();
    if (!$target) {
        return ['ok' => false, 'error' => 'User not found.'];
    }
    if ((string)($target['role'] ?? '') === 'super_admin') {
        $stSup = $pdo->prepare('SELECT COUNT(*) FROM admin_users WHERE role = "super_admin" AND is_active = 1 AND id <> ?');
        $stSup->execute([$targetUserId]);
        if ((int)$stSup->fetchColumn() === 0) {
            return ['ok' => false, 'error' => 'At least one active Super Admin account must remain.'];
        }
    }

    $pdo->prepare('DELETE FROM admin_sessions WHERE admin_user_id = ?')->execute([$targetUserId]);
    $pdo->prepare('DELETE FROM admin_users WHERE id = ?')->execute([$targetUserId]);
    rvit_log_activity('ADMIN_USER_DELETED', 'admin_user', (string)$target['email'], ['id' => $targetUserId], $actor);
    return ['ok' => true, 'users' => rvit_repo_list_admin_users()];
}

function rvit_repo_revoke_user_sessions(int $targetUserId, array $actor): array
{
    $pdo = rvit_db();
    $pdo->prepare('UPDATE admin_sessions SET revoked_at = UTC_TIMESTAMP() WHERE admin_user_id = ? AND revoked_at IS NULL')
        ->execute([$targetUserId]);
    rvit_log_activity('ADMIN_SESSIONS_REVOKED', 'admin_user', (string)$targetUserId, [], $actor);
    return ['ok' => true, 'users' => rvit_repo_list_admin_users()];
}

// ---------------------------------------------------------------------------
// Security & Activity Logs
// ---------------------------------------------------------------------------

function rvit_repo_list_activity_logs(array $filters = []): array
{
    $pdo = rvit_db();
    $where = ['1 = 1'];
    $params = [];

    $action = trim((string)($filters['action'] ?? ''));
    if ($action !== '' && $action !== 'all') {
        $where[] = 'action LIKE ?';
        $params[] = '%' . $action . '%';
    }

    $adminUserId = (int)($filters['admin_user_id'] ?? 0);
    if ($adminUserId > 0) {
        $where[] = 'admin_user_id = ?';
        $params[] = $adminUserId;
    }

    $dateFrom = trim((string)($filters['date_from'] ?? ''));
    if ($dateFrom !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $dateFrom)) {
        $where[] = 'created_at >= ?';
        $params[] = $dateFrom . ' 00:00:00';
    }

    $dateTo = trim((string)($filters['date_to'] ?? ''));
    if ($dateTo !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $dateTo)) {
        $where[] = 'created_at <= ?';
        $params[] = $dateTo . ' 23:59:59';
    }

    $q = trim((string)($filters['q'] ?? ''));
    if ($q !== '') {
        $like = '%' . $q . '%';
        $where[] = '(actor_name LIKE ? OR action LIKE ? OR entity_type LIKE ? OR entity_ref LIKE ? OR ip_address LIKE ?)';
        array_push($params, $like, $like, $like, $like, $like);
    }

    $limit = max(20, min(500, (int)($filters['limit'] ?? 150)));
    $stmt = $pdo->prepare(
        'SELECT id, admin_user_id, actor_name, actor_role, action, entity_type, entity_ref, details_json, ip_address, created_at
         FROM activity_logs
         WHERE ' . implode(' AND ', $where) . "
         ORDER BY id DESC
         LIMIT {$limit}"
    );
    $stmt->execute($params);
    return $stmt->fetchAll() ?: [];
}

function rvit_repo_system_posture(): array
{
    $pdo = rvit_db();
    $dbVersion = (string)$pdo->query('SELECT VERSION()')->fetchColumn();
    $migrations = $pdo->query('SELECT version, applied_at FROM schema_migrations ORDER BY version ASC')->fetchAll() ?: [];
    $activeSessions = (int)$pdo->query('SELECT COUNT(*) FROM admin_sessions WHERE revoked_at IS NULL AND expires_at > UTC_TIMESTAMP()')->fetchColumn();
    $recentFailures = (int)$pdo->query('SELECT COUNT(*) FROM login_attempts WHERE succeeded = 0 AND attempted_at >= (UTC_TIMESTAMP() - INTERVAL 24 HOUR)')->fetchColumn();

    return [
        'phpVersion' => PHP_VERSION,
        'mysqlVersion' => $dbVersion,
        'uploadsWritable' => is_dir(UPLOADS_DIR) && is_writable(UPLOADS_DIR),
        'storageWritable' => is_dir(STORAGE_DIR) && is_writable(STORAGE_DIR),
        'activeSessions' => $activeSessions,
        'failedLogins24h' => $recentFailures,
        'migrations' => $migrations,
        'integrations' => [
            'openrouterConfigured' => env_val('OPENROUTER_API_KEY') !== '',
            'geminiConfigured' => env_val('GEMINI_API_KEY') !== '',
            'devKeyConfigured' => env_val('RVIT_DEV_KEY') !== '',
        ],
        'checkedAt' => gmdate('c'),
    ];
}

// ---------------------------------------------------------------------------
// CSV Exports (Formula-Injection Hardened)
// ---------------------------------------------------------------------------

function rvit_repo_export_csv(string $dataset): string
{
    $pdo = rvit_db();
    $rows = [];

    if ($dataset === 'inquiries') {
        $rows[] = ['Reference ID', 'Full Name', 'Company', 'Email', 'Phone', 'Service', 'Budget', 'Status', 'Priority', 'Archived', 'Submitted At', 'Description'];
        foreach ($pdo->query('SELECT * FROM contact_inquiries ORDER BY created_at DESC')->fetchAll() as $r) {
            $rows[] = [
                $r['reference_id'], $r['full_name'], $r['company_name'], $r['email'], $r['phone'],
                $r['service_required'], (string)($r['budget'] ?? ''), $r['status'], $r['priority'], $r['is_archived'] ? 'Yes' : 'No',
                $r['created_at'], $r['project_description'],
            ];
        }
    } elseif ($dataset === 'careers') {
        $rows[] = ['Reference ID', 'Full Name', 'Track', 'Email', 'Phone', 'Skills', 'Experience', 'Status', 'Interview Date', 'Portfolio URL', 'GitHub URL', 'LinkedIn URL', 'Submitted At', 'Summary'];
        foreach ($pdo->query('SELECT * FROM career_applications ORDER BY created_at DESC')->fetchAll() as $r) {
            $rows[] = [
                $r['reference_id'], $r['full_name'], $r['track'], $r['email'], $r['phone'],
                (string)($r['skills'] ?? ''), (string)($r['experience_years'] ?? ''),
                $r['status'], (string)($r['interview_date'] ?? ''), $r['portfolio_url'], $r['github_url'], $r['linkedin_url'],
                $r['created_at'], $r['resume_summary'],
            ];
        }
    } elseif ($dataset === 'active_projects') {
        $rows[] = ['Project Code', 'Title', 'Client', 'Organization', 'Team', 'Lead', 'Status', 'Progress %', 'Budget', 'Start Date', 'Target Date'];
        foreach ($pdo->query('SELECT * FROM active_projects ORDER BY updated_at DESC')->fetchAll() as $r) {
            $rows[] = [
                $r['project_code'], $r['title'], $r['client_name'], $r['organization'], $r['assigned_team'],
                $r['lead_developer'], $r['status'], $r['progress_percent'] . '%', $r['budget'],
                (string)($r['start_date'] ?? ''), (string)($r['target_date'] ?? ''),
            ];
        }
    } elseif ($dataset === 'team_directory') {
        $rows[] = ['Employee ID', 'Full Name', 'Official Email', 'Department', 'Designation', 'Employment Type', 'Assigned Team', 'Availability', 'Account Status', 'Joining Date'];
        foreach ($pdo->query(
            'SELECT e.employee_code, e.full_name, e.official_email, COALESCE(d.name,"") AS dept, COALESCE(dg.title,"") AS desig,
                    e.employment_type, e.assigned_team, e.availability_status, e.account_status, COALESCE(e.joining_date,"") AS joining_date
             FROM employees e
             LEFT JOIN departments d ON d.id = e.department_id
             LEFT JOIN designations dg ON dg.id = e.designation_id
             ORDER BY e.employee_code ASC'
        )->fetchAll() as $r) {
            $rows[] = [
                $r['employee_code'], $r['full_name'], $r['official_email'], $r['dept'], $r['desig'],
                $r['employment_type'], $r['assigned_team'], $r['availability_status'], $r['account_status'], $r['joining_date'],
            ];
        }
    } elseif ($dataset === 'activity_logs') {
        $rows[] = ['ID', 'Timestamp', 'Actor', 'Role', 'Action', 'Entity Type', 'Entity Ref', 'IP Address'];
        foreach ($pdo->query('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 1000')->fetchAll() as $r) {
            $rows[] = [
                $r['id'], $r['created_at'], $r['actor_name'], $r['actor_role'],
                $r['action'], $r['entity_type'], $r['entity_ref'], $r['ip_address'],
            ];
        }
    } else {
        $rows[] = ['Reference ID', 'Status', 'Priority', 'Client Name', 'Organization', 'Email', 'Phone', 'Project Title', 'Project Type', 'Service', 'Platform', 'Budget', 'Timeline', 'Submitted At', 'Project Goal'];
        foreach ($pdo->query('SELECT * FROM project_requests ORDER BY created_at DESC')->fetchAll() as $r) {
            $rows[] = [
                $r['reference_id'], $r['status'], $r['priority'], $r['client_name'], $r['organization'],
                $r['email'], $r['phone'], $r['project_title'], $r['project_type'], $r['recommended_service'],
                $r['recommended_platform'], $r['budget_range'], $r['timeline'], $r['created_at'], $r['project_goal'],
            ];
        }
    }

    $lines = [];
    foreach ($rows as $row) {
        $lines[] = implode(',', array_map(static fn($cell): string => rvit_escape_csv_cell((string)($cell ?? '')), $row));
    }
    return implode("\r\n", $lines) . "\r\n";
}

// ---------------------------------------------------------------------------
// Database Backups (Pure PHP SQL Dump & JSON Snapshot — No exec() needed on shared hosting)
// ---------------------------------------------------------------------------

function rvit_repo_backup_table_list(bool $includeSecrets = true): array
{
    $base = [
        'company_settings', 'social_links', 'talksy_config',
        'services', 'portfolio_projects', 'career_positions', 'faqs',
        'project_requests', 'contact_inquiries', 'project_messages',
        'active_projects', 'project_milestones', 'project_updates',
        'career_applications', 'career_application_status_history',
        'project_attachments', 'internal_notes', 'admin_notifications', 'activity_logs',
        'departments', 'designations', 'employees', 'employee_profiles', 'employee_skills',
        'employee_team_assignments', 'employee_onboarding', 'employee_offboarding',
        'project_team_members', 'project_tasks', 'task_assignments', 'task_submissions',
        'task_reviews', 'task_comments', 'task_attachments', 'task_activity_logs',
        'direct_conversations', 'conversation_participants', 'direct_messages',
        'project_discussions', 'project_discussion_messages',
        'announcements', 'announcement_recipients', 'employee_notifications',
    ];
    if ($includeSecrets) {
        array_unshift($base, 'admin_users');
        $base[] = 'employee_accounts';
        $base[] = 'employee_invitations';
    }
    return $base;
}

function rvit_repo_existing_tables(PDO $pdo, array $candidates): array
{
    $present = $pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN) ?: [];
    $lookup = array_flip(array_map('strtolower', $present));
    return array_values(array_filter($candidates, static fn(string $t): bool => isset($lookup[strtolower($t)])));
}

function rvit_repo_generate_backup_sql(): string
{
    $pdo = rvit_db();
    // Exclude authentication/credential tables (admin_users, employee_accounts, employee_invitations)
    // from downloadable logical SQL exports; back up credential tables separately via encrypted ops dumps.
    $tables = rvit_repo_existing_tables($pdo, rvit_repo_backup_table_list(false));

    $out = "-- RVITians Command Center Logical SQL Backup\n";
    $out .= "-- Generated UTC: " . gmdate('c') . "\n";
    $out .= "SET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS = 0;\n\n";

    foreach ($tables as $table) {
        $rows = $pdo->query("SELECT * FROM `{$table}`")->fetchAll();
        if (empty($rows)) {
            continue;
        }
        $out .= "-- Table: {$table} (" . count($rows) . " rows)\n";
        $cols = array_keys($rows[0]);
        $colSql = implode(', ', array_map(static fn(string $c): string => "`{$c}`", $cols));
        foreach ($rows as $row) {
            $vals = [];
            foreach ($cols as $c) {
                $v = $row[$c];
                $vals[] = $v === null ? 'NULL' : $pdo->quote((string)$v);
            }
            $out .= "INSERT INTO `{$table}` ({$colSql}) VALUES (" . implode(', ', $vals) . ");\n";
        }
        $out .= "\n";
    }

    $out .= "SET FOREIGN_KEY_CHECKS = 1;\n";
    return $out;
}

function rvit_repo_generate_backup_json(): array
{
    $pdo = rvit_db();
    $tables = rvit_repo_existing_tables($pdo, rvit_repo_backup_table_list(false));
    $snapshot = [
        'generatedAt' => gmdate('c'),
        'app' => 'RVITians Command Center',
        'tables' => [],
        'counts' => [],
    ];
    foreach ($tables as $table) {
        $rows = $pdo->query("SELECT * FROM `{$table}`")->fetchAll() ?: [];
        $snapshot['tables'][$table] = $rows;
        $snapshot['counts'][$table] = count($rows);
    }
    $snapshot['checksumSha256'] = hash('sha256', json_encode($snapshot['tables'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?: '');
    return $snapshot;
}

function rvit_repo_backup_manifest(): array
{
    $pdo = rvit_db();
    $tables = rvit_repo_existing_tables($pdo, rvit_repo_backup_table_list(false));
    $counts = [];
    $totalRows = 0;
    foreach ($tables as $t) {
        $c = (int)$pdo->query("SELECT COUNT(*) FROM `{$t}`")->fetchColumn();
        $counts[$t] = $c;
        $totalRows += $c;
    }
    return [
        'checkedAt' => gmdate('c'),
        'tableCount' => count($tables),
        'totalRows' => $totalRows,
        'tables' => $counts,
    ];
}

function rvit_repo_verify_backup_json(array $payload): array
{
    if (empty($payload['tables']) || !is_array($payload['tables'])) {
        return ['ok' => false, 'error' => 'Invalid backup JSON: missing tables object.'];
    }
    $expected = ['company_settings', 'services', 'portfolio_projects', 'project_requests', 'contact_inquiries'];
    foreach ($expected as $reqTable) {
        if (!isset($payload['tables'][$reqTable]) || !is_array($payload['tables'][$reqTable])) {
            return ['ok' => false, 'error' => "Backup snapshot is missing required table: {$reqTable}."];
        }
    }
    $computed = hash('sha256', json_encode($payload['tables'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?: '');
    $checksumValid = empty($payload['checksumSha256']) || hash_equals((string)$payload['checksumSha256'], $computed);
    if (!$checksumValid) {
        return ['ok' => false, 'error' => 'Backup checksum mismatch — file may be corrupted or modified.'];
    }
    $summary = [];
    $total = 0;
    foreach ($payload['tables'] as $name => $rows) {
        if (is_array($rows)) {
            $summary[(string)$name] = count($rows);
            $total += count($rows);
        }
    }
    return [
        'ok' => true,
        'generatedAt' => (string)($payload['generatedAt'] ?? ''),
        'checksumValid' => $checksumValid,
        'checksumSha256' => $computed,
        'totalRecords' => $total,
        'tableSummary' => $summary,
    ];
}

