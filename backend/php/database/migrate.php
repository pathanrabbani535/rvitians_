<?php
declare(strict_types=1);

/**
 * RVITians Command Center — Database Migration & Legacy JSON Import Utility
 *
 * CLI usage (recommended on cPanel SSH / Terminal):
 *   php php/database/migrate.php
 *
 * Also exposes rvit_run_migrations(PDO $pdo) for programmatic execution in tests.
 */

require_once dirname(__DIR__) . '/config.php';
require_once dirname(__DIR__) . '/includes/db.php';

/**
 * Split a SQL file into executable statements safely (handles single/double quotes and comments).
 *
 * @return string[]
 */
function rvit_split_sql_statements(string $sql): array
{
    $statements = [];
    $buffer = '';
    $inSingle = false;
    $inDouble = false;
    $inLineComment = false;
    $inBlockComment = false;
    $len = strlen($sql);

    for ($i = 0; $i < $len; $i++) {
        $ch = $sql[$i];
        $next = ($i + 1 < $len) ? $sql[$i + 1] : '';

        if ($inLineComment) {
            if ($ch === "\n") {
                $inLineComment = false;
            }
            continue;
        }
        if ($inBlockComment) {
            if ($ch === '*' && $next === '/') {
                $inBlockComment = false;
                $i++;
            }
            continue;
        }

        if (!$inSingle && !$inDouble) {
            if ($ch === '-' && $next === '-' && (($i + 2 >= $len) || ctype_space($sql[$i + 2]))) {
                $inLineComment = true;
                $i++;
                continue;
            }
            if ($ch === '/' && $next === '*') {
                $inBlockComment = true;
                $i++;
                continue;
            }
        }

        if ($ch === "'" && !$inDouble) {
            $escaped = ($i > 0 && $sql[$i - 1] === '\\');
            if (!$escaped) {
                $inSingle = !$inSingle;
            }
        } elseif ($ch === '"' && !$inSingle) {
            $escaped = ($i > 0 && $sql[$i - 1] === '\\');
            if (!$escaped) {
                $inDouble = !$inDouble;
            }
        }

        if ($ch === ';' && !$inSingle && !$inDouble) {
            $stmt = trim($buffer);
            if ($stmt !== '') {
                $statements[] = $stmt;
            }
            $buffer = '';
            continue;
        }

        $buffer .= $ch;
    }

    $tail = trim($buffer);
    if ($tail !== '') {
        $statements[] = $tail;
    }
    return $statements;
}

function rvit_hash_password_secure(string $plainPassword): string
{
    if (defined('PASSWORD_ARGON2ID')) {
        return password_hash($plainPassword, PASSWORD_ARGON2ID);
    }
    return password_hash($plainPassword, PASSWORD_BCRYPT, ['cost' => 12]);
}

function rvit_bootstrap_super_admin(PDO $pdo): array
{
    $count = (int)$pdo->query('SELECT COUNT(*) FROM admin_users')->fetchColumn();
    if ($count > 0) {
        return ['created' => false, 'email' => null];
    }

    $name = env_val('RVIT_ADMIN_NAME', 'RVITians Super Admin');
    $email = strtolower(trim(env_val('RVIT_ADMIN_EMAIL', 'admin@rvitians.com')));
    $configuredPass = env_val('RVIT_ADMIN_PASSWORD', '');
    $insecurePlaceholders = [
        '',
        'rvit-admin-2026',
        'CHANGE_ME_BEFORE_PRODUCTION',
        'ChangeMe!2026#Rvit',
        'RVITians@Admin2026',
        'change_this_strong_database_password',
    ];
    $generated = false;
    if (in_array($configuredPass, $insecurePlaceholders, true) || mb_strlen($configuredPass) < 10) {
        if (strtolower(env_val('APP_ENV', 'development')) === 'production') {
            throw new RuntimeException('Refusing to bootstrap production super_admin with missing or placeholder RVIT_ADMIN_PASSWORD.');
        }
        $pass = bin2hex(random_bytes(8));
        $generated = true;
    } else {
        $pass = $configuredPass;
    }
    $hash = rvit_hash_password_secure($pass);

    $stmt = $pdo->prepare(
        'INSERT INTO admin_users (full_name, email, password_hash, role, is_active, must_change_password)
         VALUES (:name, :email, :hash, :role, 1, :must_change)'
    );
    $stmt->execute([
        ':name' => $name,
        ':email' => $email,
        ':hash' => $hash,
        ':role' => 'super_admin',
        ':must_change' => $generated ? 1 : 0,
    ]);

    return [
        'created' => true,
        'email' => $email,
        'generated_password' => $generated ? $pass : null,
    ];
}

function rvit_migrate_legacy_json_storage(PDO $pdo, ?string $storageDir = null): array
{
    $dir = $storageDir ?? STORAGE_DIR;
    $summary = ['inquiries' => 0, 'careers' => 0, 'requests' => 0];

    // 1. Migrate inquiries.json
    $inqFile = $dir . '/inquiries.json';
    if (is_file($inqFile)) {
        $rows = json_decode((string)file_get_contents($inqFile), true);
        if (is_array($rows)) {
            $statusMap = [
                'new' => 'new',
                'contacted' => 'contacted',
                'qualified' => 'in_proposal',
                'in_proposal' => 'in_proposal',
                'closed' => 'closed',
                'archived' => 'closed',
            ];
            $check = $pdo->prepare('SELECT id FROM contact_inquiries WHERE reference_id = ? LIMIT 1');
            $ins = $pdo->prepare(
                'INSERT INTO contact_inquiries
                (reference_id, full_name, email, phone, company_name, service_required, project_description, status, priority, is_archived, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $insNote = $pdo->prepare(
                'INSERT INTO internal_notes (entity_type, entity_id, author_name, note_body, created_at)
                 VALUES ("inquiry", ?, "Legacy JSON Import", ?, ?)'
            );
            foreach ($rows as $r) {
                $ref = trim((string)($r['referenceId'] ?? ''));
                if ($ref === '') {
                    continue;
                }
                $check->execute([$ref]);
                if ($check->fetchColumn()) {
                    continue;
                }
                $rawStatus = strtolower((string)($r['status'] ?? 'new'));
                $mappedStatus = $statusMap[$rawStatus] ?? 'new';
                $isArchived = $rawStatus === 'archived' ? 1 : 0;
                $createdAt = rvit_normalize_datetime($r['submittedAt'] ?? null);
                $updatedAt = rvit_normalize_datetime($r['updatedAt'] ?? ($r['submittedAt'] ?? null));
                $ins->execute([
                    $ref,
                    (string)($r['fullName'] ?? 'Unknown'),
                    (string)($r['email'] ?? ''),
                    (string)($r['phone'] ?? ''),
                    (string)($r['companyName'] ?? ''),
                    (string)($r['serviceRequired'] ?? ''),
                    (string)($r['projectDescription'] ?? ''),
                    $mappedStatus,
                    'normal',
                    $isArchived,
                    $createdAt,
                    $updatedAt,
                ]);
                $newId = (int)$pdo->lastInsertId();
                $legacyNote = trim((string)($r['internalNotes'] ?? ''));
                if ($legacyNote !== '') {
                    $insNote->execute([$newId, $legacyNote, $updatedAt]);
                }
                $summary['inquiries']++;
            }
        }
    }

    // 2. Migrate careers.json
    $carFile = $dir . '/careers.json';
    if (is_file($carFile)) {
        $rows = json_decode((string)file_get_contents($carFile), true);
        if (is_array($rows)) {
            $check = $pdo->prepare('SELECT id FROM career_applications WHERE reference_id = ? LIMIT 1');
            $ins = $pdo->prepare(
                'INSERT INTO career_applications
                (reference_id, full_name, email, phone, track, portfolio_url, resume_summary, status, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, "new", ?, ?)'
            );
            foreach ($rows as $r) {
                $ref = trim((string)($r['referenceId'] ?? ''));
                if ($ref === '') {
                    continue;
                }
                $check->execute([$ref]);
                if ($check->fetchColumn()) {
                    continue;
                }
                $createdAt = rvit_normalize_datetime($r['submittedAt'] ?? null);
                $ins->execute([
                    $ref,
                    (string)($r['fullName'] ?? 'Candidate'),
                    (string)($r['email'] ?? ''),
                    (string)($r['phone'] ?? ''),
                    (string)($r['track'] ?? 'Engineering'),
                    (string)($r['portfolioUrl'] ?? ''),
                    (string)($r['resumeSummary'] ?? ''),
                    $createdAt,
                    $createdAt,
                ]);
                $summary['careers']++;
            }
        }
    }

    // 3. Migrate requests/RVIT-*.json
    $reqDir = $dir . '/requests';
    if (is_dir($reqDir)) {
        $files = glob($reqDir . '/RVIT-*.json') ?: [];
        $check = $pdo->prepare('SELECT id FROM project_requests WHERE reference_id = ? LIMIT 1');
        $insReq = $pdo->prepare(
            'INSERT INTO project_requests
            (reference_id, status, priority, client_name, organization, email, phone, project_title, project_type, project_goal,
             recommended_service, recommended_platform, features_json, additional_requirements, budget_range, timeline,
             deployment_preference, conceptual_brief_json, tracking_token_hash, created_at, updated_at)
            VALUES (?, ?, "normal", ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $insMsg = $pdo->prepare(
            'INSERT INTO project_messages (project_request_id, sender_role, author_name, content, created_at)
             VALUES (?, ?, ?, ?, ?)'
        );
        $insAtt = $pdo->prepare(
            'INSERT INTO project_attachments (project_request_id, original_name, stored_name, mime_type, file_size, uploaded_by_role, uploaded_by_name, created_at)
             VALUES (?, ?, "", ?, ?, "client", ?, ?)'
        );
        $allowedReqStatuses = ['pending_review', 'in_review', 'questions_sent', 'proposal_sent', 'accepted', 'declined', 'archived'];

        foreach ($files as $file) {
            $rec = json_decode((string)file_get_contents($file), true);
            if (!is_array($rec) || empty($rec['referenceId'])) {
                continue;
            }
            $ref = strtoupper(trim((string)$rec['referenceId']));
            $check->execute([$ref]);
            if ($check->fetchColumn()) {
                continue;
            }
            $st = strtolower((string)($rec['status'] ?? 'pending_review'));
            if (!in_array($st, $allowedReqStatuses, true)) {
                $st = 'pending_review';
            }
            $createdAt = rvit_normalize_datetime($rec['submittedAt'] ?? null);
            $updatedAt = rvit_normalize_datetime($rec['updatedAt'] ?? ($rec['submittedAt'] ?? null));

            $insReq->execute([
                $ref,
                $st,
                (string)($rec['clientName'] ?? 'Client'),
                (string)($rec['organization'] ?? ''),
                (string)($rec['email'] ?? ''),
                (string)($rec['phone'] ?? ''),
                (string)($rec['projectTitle'] ?? ''),
                (string)($rec['projectType'] ?? ''),
                (string)($rec['projectGoal'] ?? ''),
                (string)($rec['recommendedService'] ?? 'Custom Software Development'),
                (string)($rec['recommendedPlatform'] ?? 'RVITians OpsSuite'),
                json_encode($rec['features'] ?? [], JSON_UNESCAPED_SLASHES),
                (string)($rec['additionalRequirements'] ?? ''),
                (string)($rec['budgetRange'] ?? ''),
                (string)($rec['timeline'] ?? ''),
                (string)($rec['deploymentPreference'] ?? 'Cloud (AWS / Azure)'),
                json_encode($rec['conceptualBrief'] ?? null, JSON_UNESCAPED_SLASHES),
                (string)($rec['trackingTokenHash'] ?? ''),
                $createdAt,
                $updatedAt,
            ]);
            $reqId = (int)$pdo->lastInsertId();

            if (!empty($rec['messages']) && is_array($rec['messages'])) {
                foreach ($rec['messages'] as $m) {
                    $role = in_array($m['senderRole'] ?? '', ['client', 'developer', 'system'], true) ? $m['senderRole'] : 'system';
                    $insMsg->execute([
                        $reqId,
                        $role,
                        (string)($m['authorName'] ?? 'System'),
                        (string)($m['content'] ?? ''),
                        rvit_normalize_datetime($m['timestamp'] ?? $createdAt),
                    ]);
                }
            }

            if (!empty($rec['attachments']) && is_array($rec['attachments'])) {
                foreach ($rec['attachments'] as $att) {
                    if (!empty($att['name'])) {
                        $insAtt->execute([
                            $reqId,
                            (string)$att['name'],
                            (string)($att['type'] ?? 'application/octet-stream'),
                            max(0, (int)($att['size'] ?? 0)),
                            (string)($rec['clientName'] ?? 'Client'),
                            $createdAt,
                        ]);
                    }
                }
            }
            $summary['requests']++;
        }
    }

    return $summary;
}

function rvit_run_migrations(PDO $pdo, ?string $storageDir = null): array
{
    $migrationsDir = __DIR__ . '/migrations';
    $files = glob($migrationsDir . '/*.sql') ?: [];
    sort($files, SORT_STRING);

    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS `schema_migrations` (
            `version` VARCHAR(80) NOT NULL,
            `applied_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`version`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );

    $appliedStmt = $pdo->query('SELECT version FROM schema_migrations');
    $applied = $appliedStmt ? $appliedStmt->fetchAll(PDO::FETCH_COLUMN) : [];
    $appliedMap = array_flip(is_array($applied) ? $applied : []);

    $newlyApplied = [];
    foreach ($files as $file) {
        $version = basename($file);
        if (isset($appliedMap[$version])) {
            continue;
        }
        $sql = (string)file_get_contents($file);
        $statements = rvit_split_sql_statements($sql);
        foreach ($statements as $statement) {
            $pdo->exec($statement);
        }
        $ins = $pdo->prepare('INSERT INTO schema_migrations (version) VALUES (?)');
        $ins->execute([$version]);
        $newlyApplied[] = $version;
    }

    $adminBootstrap = rvit_bootstrap_super_admin($pdo);
    $jsonImport = rvit_migrate_legacy_json_storage($pdo, $storageDir);

    return [
        'appliedMigrations' => $newlyApplied,
        'adminBootstrap' => $adminBootstrap,
        'legacyJsonImported' => $jsonImport,
    ];
}

// Execute immediately if invoked via CLI
if (PHP_SAPI === 'cli' && realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) {
    try {
        $pdo = rvit_db();
        $result = rvit_run_migrations($pdo);
        echo "RVITians Command Center Migration Complete:\n";
        echo json_encode($result, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n";
        exit(0);
    } catch (Throwable $e) {
        fwrite(STDERR, "Migration failed: " . $e->getMessage() . "\n");
        exit(1);
    }
}
