<?php
declare(strict_types=1);

/**
 * RVITians Command Center — Operations, CRM, ATS & Active Projects PDO Repository
 */

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/auth.php';
require_once __DIR__ . '/scoping_engine.php';

function rvit_default_delivery_phases(): array
{
    return [
        ['phase' => 'Phase 1: Discovery & Architecture', 'duration' => 'Weeks 1-2', 'deliverables' => 'System blueprint, database schema, UI wireframes'],
        ['phase' => 'Phase 2: Core Engineering', 'duration' => 'Weeks 3-6', 'deliverables' => 'Backend APIs, responsive frontend, auth & role workflows'],
        ['phase' => 'Phase 3: QA & Security Hardening', 'duration' => 'Weeks 7-8', 'deliverables' => 'Automated testing, load tuning, vulnerability review'],
        ['phase' => 'Phase 4: Production Launch & Handover', 'duration' => 'Week 9+', 'deliverables' => 'SSL deployment, backups, documentation & SLA support'],
    ];
}

function rvit_infer_tech_stack(array $draft): array
{
    $service = strtolower((string)($draft['recommendedService'] ?? '') . ' ' . (string)($draft['projectType'] ?? ''));
    if (str_contains($service, 'mobile')) {
        return ['React Native', 'PHP 8.2+ REST API', 'MySQL / MariaDB', 'Firebase Push'];
    }
    if (str_contains($service, 'ai') || str_contains($service, 'automation')) {
        return ['Python', 'PHP 8.2+ API', 'MySQL / MariaDB', 'LLM / OCR Pipelines'];
    }
    if (str_contains($service, 'enterprise') || str_contains($service, 'erp')) {
        return ['PHP 8.2+ / PDO', 'MySQL / MariaDB', 'Apache / Nginx', 'RBAC & Audit Core'];
    }
    return ['PHP 8.2+ / PDO', 'HTML5 / CSS3 / Vanilla JS', 'MySQL / MariaDB', 'Cloud / cPanel Hosting'];
}

function rvit_generate_next_ref(PDO $pdo, string $table, string $column, string $prefix, int $pad = 5): string
{
    $stmt = $pdo->prepare("SELECT {$column} FROM {$table} WHERE {$column} LIKE ? ORDER BY id DESC LIMIT 1");
    $stmt->execute([$prefix . '%']);
    $last = (string)($stmt->fetchColumn() ?: '');
    $seq = 1;
    if ($last !== '' && preg_match('/(\d+)$/', $last, $m)) {
        $seq = (int)$m[1] + 1;
    }
    return sprintf('%s%0' . $pad . 'd', $prefix, $seq);
}

// ---------------------------------------------------------------------------
// Internal Notes (Unified Polymorphic Notes)
// ---------------------------------------------------------------------------

function rvit_repo_get_notes(string $entityType, int $entityId): array
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'SELECT id, entity_type, entity_id, author_admin_id, author_name, note_body, created_at
         FROM internal_notes
         WHERE entity_type = ? AND entity_id = ?
         ORDER BY created_at DESC, id DESC'
    );
    $stmt->execute([$entityType, $entityId]);
    return $stmt->fetchAll() ?: [];
}

function rvit_repo_add_note(string $entityType, int $entityId, string $noteBody, array $actor): array
{
    $allowed = ['inquiry', 'project_request', 'career_application', 'active_project'];
    if (!in_array($entityType, $allowed, true)) {
        return ['ok' => false, 'error' => 'Invalid entity type for note.'];
    }
    $clean = rvit_clean_text($noteBody, 2000);
    if ($clean === '') {
        return ['ok' => false, 'error' => 'Note text cannot be empty.'];
    }
    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'INSERT INTO internal_notes (entity_type, entity_id, author_admin_id, author_name, note_body)
         VALUES (?, ?, ?, ?, ?)'
    );
    $stmt->execute([$entityType, $entityId, (int)$actor['id'], (string)$actor['full_name'], $clean]);
    $id = (int)$pdo->lastInsertId();
    rvit_log_activity('NOTE_ADDED', $entityType, (string)$entityId, ['note_id' => $id], $actor);
    return ['ok' => true, 'notes' => rvit_repo_get_notes($entityType, $entityId)];
}

// ---------------------------------------------------------------------------
// Centralized Notifications (MySQL Backed, Deduplicated, Read/Unread History)
// ---------------------------------------------------------------------------

function rvit_sync_notifications(): void
{
    try {
        $pdo = rvit_db();
        $ins = $pdo->prepare(
            'INSERT IGNORE INTO admin_notifications
            (notif_key, category, entity_type, entity_id, entity_ref, title, subtitle, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );

        foreach ($pdo->query("SELECT id, reference_id, full_name, company_name, service_required, created_at FROM contact_inquiries WHERE is_archived = 0 AND status = 'new' ORDER BY created_at DESC LIMIT 20")->fetchAll() as $r) {
            $ins->execute([
                'inq:' . $r['id'],
                'inquiry',
                'inquiry',
                (int)$r['id'],
                $r['reference_id'],
                'New inquiry from ' . $r['full_name'],
                ($r['company_name'] ?: 'Individual') . ' · ' . $r['service_required'],
                $r['created_at'],
            ]);
        }

        foreach ($pdo->query("SELECT id, reference_id, client_name, project_type, status, created_at FROM project_requests WHERE is_archived = 0 AND status IN ('pending_review','in_review') ORDER BY created_at DESC LIMIT 20")->fetchAll() as $r) {
            $ins->execute([
                'req:' . $r['id'],
                'project_request',
                'project_request',
                (int)$r['id'],
                $r['reference_id'],
                'Project brief awaiting triage: ' . $r['client_name'],
                ($r['project_type'] ?: 'Custom Software') . ' · ' . str_replace('_', ' ', $r['status']),
                $r['created_at'],
            ]);
        }

        foreach ($pdo->query("SELECT id, reference_id, full_name, track, created_at FROM career_applications WHERE is_archived = 0 AND status = 'new' ORDER BY created_at DESC LIMIT 20")->fetchAll() as $r) {
            $ins->execute([
                'car:' . $r['id'],
                'career_application',
                'career_application',
                (int)$r['id'],
                $r['reference_id'],
                'New applicant: ' . $r['full_name'],
                $r['track'],
                $r['created_at'],
            ]);
        }

        foreach ($pdo->query(
            "SELECT m.id, m.title, m.due_date, ap.id AS project_id, ap.project_code
             FROM project_milestones m
             INNER JOIN active_projects ap ON ap.id = m.active_project_id
             WHERE ap.is_archived = 0
               AND m.status <> 'completed'
               AND m.due_date IS NOT NULL
               AND m.due_date <= DATE_ADD(CURDATE(), INTERVAL 3 DAY)
             LIMIT 15"
        )->fetchAll() as $m) {
            $ins->execute([
                'ms_due:' . $m['id'] . ':' . $m['due_date'],
                'milestone_deadline',
                'active_project',
                (int)$m['project_id'],
                $m['project_code'],
                'Milestone due soon: ' . $m['title'],
                $m['project_code'] . ' · Due ' . $m['due_date'],
                gmdate('Y-m-d H:i:s'),
            ]);
        }

        $failed24h = (int)$pdo->query('SELECT COUNT(*) FROM login_attempts WHERE succeeded = 0 AND attempted_at >= (UTC_TIMESTAMP() - INTERVAL 24 HOUR)')->fetchColumn();
        if ($failed24h >= 5) {
            $ins->execute([
                'sec_fail:' . gmdate('Y-m-d'),
                'security',
                'security',
                null,
                'AUTH',
                'Security alert: ' . $failed24h . ' failed sign-in attempts in 24h',
                'Review Security & Activity Logs',
                gmdate('Y-m-d H:i:s'),
            ]);
        }
    } catch (Throwable) {
        // Ignore gracefully if notifications table not yet migrated
    }
}

function rvit_repo_list_notifications(bool $unreadOnly = false, int $limit = 30): array
{
    rvit_sync_notifications();
    $pdo = rvit_db();
    $lim = max(5, min(100, $limit));
    $sql = $unreadOnly
        ? "SELECT * FROM admin_notifications WHERE is_read = 0 ORDER BY created_at DESC, id DESC LIMIT {$lim}"
        : "SELECT * FROM admin_notifications ORDER BY is_read ASC, created_at DESC, id DESC LIMIT {$lim}";
    $items = $pdo->query($sql)->fetchAll() ?: [];
    $unread = (int)$pdo->query('SELECT COUNT(*) FROM admin_notifications WHERE is_read = 0')->fetchColumn();
    return ['items' => $items, 'unreadCount' => $unread];
}

function rvit_repo_mark_notification_read(int $id): array
{
    $pdo = rvit_db();
    $pdo->prepare('UPDATE admin_notifications SET is_read = 1, read_at = UTC_TIMESTAMP() WHERE id = ?')->execute([$id]);
    return rvit_repo_list_notifications(false, 30);
}

function rvit_repo_mark_all_notifications_read(): array
{
    $pdo = rvit_db();
    $pdo->exec('UPDATE admin_notifications SET is_read = 1, read_at = UTC_TIMESTAMP() WHERE is_read = 0');
    return rvit_repo_list_notifications(false, 30);
}

// ---------------------------------------------------------------------------
// Overview Dashboard, Notifications & Global Search
// ---------------------------------------------------------------------------

function rvit_repo_dashboard_overview(string $range = 'all'): array
{
    $pdo = rvit_db();
    rvit_sync_notifications();

    $daysMap = ['7d' => 7, '30d' => 30, '90d' => 90];
    $days = $daysMap[$range] ?? null;
    $dateClause = static fn(string $col): string => $days !== null ? " AND {$col} >= (UTC_TIMESTAMP() - INTERVAL {$days} DAY)" : '';

    $totalInquiries = (int)$pdo->query('SELECT COUNT(*) FROM contact_inquiries WHERE is_archived = 0' . $dateClause('created_at'))->fetchColumn();
    $newInquiries = (int)$pdo->query("SELECT COUNT(*) FROM contact_inquiries WHERE is_archived = 0 AND status = 'new'" . $dateClause('created_at'))->fetchColumn();
    $totalRequests = (int)$pdo->query('SELECT COUNT(*) FROM project_requests WHERE is_archived = 0' . $dateClause('created_at'))->fetchColumn();
    $pendingRequests = (int)$pdo->query("SELECT COUNT(*) FROM project_requests WHERE is_archived = 0 AND status IN ('pending_review','in_review','questions_sent')" . $dateClause('created_at'))->fetchColumn();
    $acceptedRequests = (int)$pdo->query("SELECT COUNT(*) FROM project_requests WHERE is_archived = 0 AND status IN ('accepted','in_development','completed')" . $dateClause('created_at'))->fetchColumn();
    $activeProjects = (int)$pdo->query("SELECT COUNT(*) FROM active_projects WHERE is_archived = 0 AND status NOT IN ('completed')")->fetchColumn();
    $completedProjects = (int)$pdo->query("SELECT COUNT(*) FROM active_projects WHERE is_archived = 0 AND status = 'completed'")->fetchColumn();
    $totalCareers = (int)$pdo->query('SELECT COUNT(*) FROM career_applications WHERE is_archived = 0' . $dateClause('created_at'))->fetchColumn();
    $newCareers = (int)$pdo->query("SELECT COUNT(*) FROM career_applications WHERE is_archived = 0 AND status = 'new'" . $dateClause('created_at'))->fetchColumn();
    $openPositions = (int)$pdo->query("SELECT COUNT(*) FROM career_positions WHERE status = 'open'")->fetchColumn();
    $publishedPortfolio = (int)$pdo->query("SELECT COUNT(*) FROM portfolio_projects WHERE status = 'published'")->fetchColumn();
    $publishedServices = (int)$pdo->query("SELECT COUNT(*) FROM services WHERE status = 'published'")->fetchColumn();
    $activeSocials = (int)$pdo->query('SELECT COUNT(*) FROM social_links WHERE is_active = 1')->fetchColumn();

    $pendingActions = $newInquiries + $pendingRequests + $newCareers;

    $notifData = rvit_repo_list_notifications(false, 15);
    $notifications = $notifData['items'];
    $unreadNotifCount = $notifData['unreadCount'];

    $recentInquiries = $pdo->query(
        'SELECT id, reference_id, full_name, company_name, service_required, budget, status, priority, created_at
         FROM contact_inquiries WHERE is_archived = 0' . $dateClause('created_at') . ' ORDER BY created_at DESC LIMIT 5'
    )->fetchAll() ?: [];

    $recentRequests = $pdo->query(
        'SELECT id, reference_id, client_name, organization, project_title, project_type, status, priority, created_at
         FROM project_requests WHERE is_archived = 0' . $dateClause('created_at') . ' ORDER BY created_at DESC LIMIT 5'
    )->fetchAll() ?: [];

    $recentCareers = $pdo->query(
        'SELECT id, reference_id, full_name, track, status, created_at
         FROM career_applications WHERE is_archived = 0' . $dateClause('created_at') . ' ORDER BY created_at DESC LIMIT 5'
    )->fetchAll() ?: [];

    $requestBreakdown = $pdo->query(
        'SELECT status, COUNT(*) AS cnt FROM project_requests WHERE is_archived = 0' . $dateClause('created_at') . ' GROUP BY status'
    )->fetchAll() ?: [];

    $recruitmentOverview = $pdo->query(
        'SELECT status, COUNT(*) AS cnt FROM career_applications WHERE is_archived = 0' . $dateClause('created_at') . ' GROUP BY status'
    )->fetchAll() ?: [];

    $inquiryTrends = $pdo->query(
        'SELECT DATE(created_at) AS day, COUNT(*) AS cnt
         FROM contact_inquiries
         WHERE is_archived = 0 AND created_at >= (UTC_TIMESTAMP() - INTERVAL 14 DAY)
         GROUP BY DATE(created_at)
         ORDER BY day ASC'
    )->fetchAll() ?: [];

    $recentActivity = $pdo->query(
        'SELECT id, actor_name, actor_role, action, entity_type, entity_ref, created_at
         FROM activity_logs ORDER BY id DESC LIMIT 10'
    )->fetchAll() ?: [];

    $talksy = $pdo->query('SELECT availability_status, status_headline, accept_new_requests FROM talksy_config WHERE id = 1 LIMIT 1')->fetch() ?: [
        'availability_status' => 'ready',
        'status_headline' => 'Talksy AI Scoping Desk is Online',
        'accept_new_requests' => 1,
    ];

    return [
        'range' => $days !== null ? $range : 'all',
        'kpis' => [
            'totalInquiries' => $totalInquiries,
            'newInquiries' => $newInquiries,
            'pendingActions' => $pendingActions,
            'totalRequests' => $totalRequests,
            'pendingRequests' => $pendingRequests,
            'acceptedRequests' => $acceptedRequests,
            'activeProjects' => $activeProjects,
            'completedProjects' => $completedProjects,
            'totalCareers' => $totalCareers,
            'newCareers' => $newCareers,
            'pendingCareers' => $newCareers,
            'openPositions' => $openPositions,
            'publishedPortfolio' => $publishedPortfolio,
            'publishedServices' => $publishedServices,
            'activeSocials' => $activeSocials,
        ],
        'badges' => [
            'inquiries' => $newInquiries,
            'requests' => $pendingRequests,
            'careers' => $newCareers,
            'activeProjects' => $activeProjects,
        ],
        'talksy' => $talksy,
        'notifications' => $notifications,
        'unreadNotificationsCount' => $unreadNotifCount,
        'recentInquiries' => $recentInquiries,
        'recentRequests' => $recentRequests,
        'recentCareers' => $recentCareers,
        'requestBreakdown' => $requestBreakdown,
        'recruitmentOverview' => $recruitmentOverview,
        'inquiryTrends' => $inquiryTrends,
        'recentActivity' => $recentActivity,
    ];
}

function rvit_repo_global_search(string $query): array
{
    $q = trim($query);
    if (mb_strlen($q) < 2) {
        return ['inquiries' => [], 'requests' => [], 'careers' => [], 'activeProjects' => [], 'portfolio' => []];
    }
    $like = '%' . $q . '%';
    $pdo = rvit_db();

    $run = static function (string $sql, array $params) use ($pdo): array {
        $st = $pdo->prepare($sql);
        $st->execute($params);
        return $st->fetchAll() ?: [];
    };

    return [
        'inquiries' => $run(
            'SELECT id, reference_id, full_name, company_name, email, status FROM contact_inquiries
             WHERE reference_id LIKE ? OR full_name LIKE ? OR email LIKE ? OR company_name LIKE ? OR service_required LIKE ?
             ORDER BY created_at DESC LIMIT 8',
            [$like, $like, $like, $like, $like]
        ),
        'requests' => $run(
            'SELECT id, reference_id, client_name, organization, project_title, project_type, status FROM project_requests
             WHERE reference_id LIKE ? OR client_name LIKE ? OR organization LIKE ? OR email LIKE ? OR project_title LIKE ? OR project_goal LIKE ?
             ORDER BY created_at DESC LIMIT 8',
            [$like, $like, $like, $like, $like, $like]
        ),
        'careers' => $run(
            'SELECT id, reference_id, full_name, email, track, status FROM career_applications
             WHERE reference_id LIKE ? OR full_name LIKE ? OR email LIKE ? OR track LIKE ?
             ORDER BY created_at DESC LIMIT 8',
            [$like, $like, $like, $like]
        ),
        'activeProjects' => $run(
            'SELECT id, project_code, title, client_name, organization, status, progress_percent FROM active_projects
             WHERE project_code LIKE ? OR title LIKE ? OR client_name LIKE ? OR organization LIKE ?
             ORDER BY updated_at DESC LIMIT 8',
            [$like, $like, $like, $like]
        ),
        'portfolio' => $run(
            'SELECT id, slug, title, category, status FROM portfolio_projects
             WHERE title LIKE ? OR category LIKE ? OR slug LIKE ?
             ORDER BY sort_order ASC LIMIT 6',
            [$like, $like, $like]
        ),
    ];
}

// ---------------------------------------------------------------------------
// Contact Inquiries CRM
// ---------------------------------------------------------------------------

function rvit_repo_create_inquiry(array $input): array
{
    $fullName = rvit_clean_text($input['fullName'] ?? '', 120);
    $email = rvit_clean_text($input['email'] ?? '', 190);
    $phone = rvit_clean_text($input['phone'] ?? '', 40);
    $company = rvit_clean_text($input['companyName'] ?? '', 140);
    $service = rvit_clean_text($input['serviceRequired'] ?? '', 140);
    $budget = rvit_clean_text($input['budget'] ?? '', 100);
    $desc = rvit_clean_text($input['projectDescription'] ?? '', 4000);

    $errors = [];
    if ($fullName === '') $errors['fullName'] = 'Full name is required.';
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Enter a valid email address.';
    if ($phone !== '' && !preg_match('/^[+\d][\d\s().-]{6,20}$/', $phone)) $errors['phone'] = 'Enter a valid phone number.';
    if ($phone === '') $errors['phone'] = 'Phone number is required.';
    if ($service === '') $errors['serviceRequired'] = 'Please select a service or inquiry area.';
    if (mb_strlen($desc) < 10) $errors['projectDescription'] = 'Please describe your project (at least 10 characters).';

    if (!empty($errors)) {
        return ['ok' => false, 'errors' => $errors];
    }

    $pdo = rvit_db();
    $prefix = 'RVT-' . gmdate('Ymd') . '-';
    $refId = rvit_generate_next_ref($pdo, 'contact_inquiries', 'reference_id', $prefix, 4);

    $stmt = $pdo->prepare(
        'INSERT INTO contact_inquiries
        (reference_id, full_name, email, phone, company_name, service_required, budget, project_description, status, priority, source)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, "new", "normal", ?)'
    );
    $stmt->execute([$refId, $fullName, $email, $phone, $company, $service, $budget, $desc, rvit_clean_text($input['source'] ?? 'website_contact', 60)]);
    $id = (int)$pdo->lastInsertId();

    rvit_sync_notifications();
    rvit_log_activity('INQUIRY_CREATED', 'inquiry', $refId, ['email' => $email, 'service' => $service]);

    return [
        'ok' => true,
        'id' => $id,
        'referenceId' => $refId,
        'message' => 'Thank you for connecting with RVITians Technologies. Our engineering team will review your inquiry and respond promptly.',
    ];
}

function rvit_repo_list_inquiries_paged(array $filters = []): array
{
    $pdo = rvit_db();
    $where = [];
    $params = [];

    $archived = !empty($filters['archived']) ? 1 : 0;
    $where[] = 'ci.is_archived = ?';
    $params[] = $archived;

    $status = trim((string)($filters['status'] ?? ''));
    if ($status !== '' && $status !== 'all') {
        $where[] = 'ci.status = ?';
        $params[] = $status;
    }

    $priority = trim((string)($filters['priority'] ?? ''));
    if ($priority !== '' && $priority !== 'all') {
        $where[] = 'ci.priority = ?';
        $params[] = $priority;
    }

    $service = trim((string)($filters['service'] ?? ''));
    if ($service !== '' && $service !== 'all') {
        $where[] = 'ci.service_required = ?';
        $params[] = $service;
    }

    $dateFrom = trim((string)($filters['date_from'] ?? ''));
    if ($dateFrom !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $dateFrom)) {
        $where[] = 'ci.created_at >= ?';
        $params[] = $dateFrom . ' 00:00:00';
    }

    $dateTo = trim((string)($filters['date_to'] ?? ''));
    if ($dateTo !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $dateTo)) {
        $where[] = 'ci.created_at <= ?';
        $params[] = $dateTo . ' 23:59:59';
    }

    $q = trim((string)($filters['q'] ?? ''));
    if ($q !== '') {
        $like = '%' . $q . '%';
        $where[] = '(ci.reference_id LIKE ? OR ci.full_name LIKE ? OR ci.email LIKE ? OR ci.company_name LIKE ? OR ci.service_required LIKE ? OR ci.budget LIKE ? OR ci.project_description LIKE ?)';
        array_push($params, $like, $like, $like, $like, $like, $like, $like);
    }

    $sortCols = [
        'created_at' => 'ci.created_at',
        'full_name' => 'ci.full_name',
        'status' => 'ci.status',
        'priority' => "FIELD(ci.priority, 'urgent', 'high', 'normal', 'low')",
    ];
    $sortKey = (string)($filters['sort_by'] ?? 'created_at');
    $orderExpr = $sortCols[$sortKey] ?? 'ci.created_at';
    $dir = strtoupper((string)($filters['sort_dir'] ?? 'DESC')) === 'ASC' ? 'ASC' : 'DESC';

    $page = max(1, (int)($filters['page'] ?? 1));
    $perPage = max(10, min(100, (int)($filters['per_page'] ?? 25)));
    $offset = ($page - 1) * $perPage;

    $whereSql = implode(' AND ', $where);
    $cntStmt = $pdo->prepare("SELECT COUNT(*) FROM contact_inquiries ci WHERE {$whereSql}");
    $cntStmt->execute($params);
    $total = (int)$cntStmt->fetchColumn();

    $sql = "SELECT ci.*, pr.reference_id AS converted_request_ref,
                   (SELECT COUNT(*) FROM internal_notes n WHERE n.entity_type = \"inquiry\" AND n.entity_id = ci.id) AS notes_count
            FROM contact_inquiries ci
            LEFT JOIN project_requests pr ON pr.id = ci.converted_request_id
            WHERE {$whereSql}
            ORDER BY {$orderExpr} {$dir}, ci.id DESC
            LIMIT {$perPage} OFFSET {$offset}";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $items = $stmt->fetchAll() ?: [];
    $services = $pdo->query('SELECT DISTINCT service_required FROM contact_inquiries WHERE service_required <> "" ORDER BY service_required ASC')->fetchAll(PDO::FETCH_COLUMN) ?: [];

    return [
        'items' => $items,
        'total' => $total,
        'page' => $page,
        'per_page' => $perPage,
        'total_pages' => max(1, (int)ceil($total / $perPage)),
        'services' => $services,
    ];
}

function rvit_repo_list_inquiries(array $filters = []): array
{
    return rvit_repo_list_inquiries_paged($filters)['items'];
}

function rvit_repo_get_inquiry(int $id): ?array
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'SELECT ci.*, pr.reference_id AS converted_request_ref
         FROM contact_inquiries ci
         LEFT JOIN project_requests pr ON pr.id = ci.converted_request_id
         WHERE ci.id = ? LIMIT 1'
    );
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) {
        return null;
    }
    $row['notes'] = rvit_repo_get_notes('inquiry', $id);
    return $row;
}

function rvit_repo_update_inquiry(int $id, array $patch, array $actor): array
{
    $pdo = rvit_db();
    $existing = rvit_repo_get_inquiry($id);
    if ($existing === null) {
        return ['ok' => false, 'error' => 'Inquiry not found.'];
    }

    $allowedStatus = ['new', 'contacted', 'in_proposal', 'closed'];
    $allowedPriority = ['low', 'normal', 'high', 'urgent'];

    $status = in_array($patch['status'] ?? '', $allowedStatus, true) ? (string)$patch['status'] : (string)$existing['status'];
    $priority = in_array($patch['priority'] ?? '', $allowedPriority, true) ? (string)$patch['priority'] : (string)$existing['priority'];
    $budget = array_key_exists('budget', $patch) ? rvit_clean_text($patch['budget'], 100) : (string)($existing['budget'] ?? '');

    $stmt = $pdo->prepare('UPDATE contact_inquiries SET status = ?, priority = ?, budget = ? WHERE id = ?');
    $stmt->execute([$status, $priority, $budget, $id]);

    if (!empty($patch['note']) && trim((string)$patch['note']) !== '') {
        rvit_repo_add_note('inquiry', $id, (string)$patch['note'], $actor);
    }

    rvit_log_activity('INQUIRY_UPDATED', 'inquiry', (string)$existing['reference_id'], ['status' => $status, 'priority' => $priority], $actor);
    return ['ok' => true, 'record' => rvit_repo_get_inquiry($id)];
}

function rvit_repo_archive_inquiry(int $id, bool $archive, array $actor): array
{
    $pdo = rvit_db();
    $existing = rvit_repo_get_inquiry($id);
    if ($existing === null) {
        return ['ok' => false, 'error' => 'Inquiry not found.'];
    }
    $stmt = $pdo->prepare('UPDATE contact_inquiries SET is_archived = ?, archived_at = ? WHERE id = ?');
    $stmt->execute([$archive ? 1 : 0, $archive ? gmdate('Y-m-d H:i:s') : null, $id]);
    rvit_log_activity($archive ? 'INQUIRY_ARCHIVED' : 'INQUIRY_RESTORED', 'inquiry', (string)$existing['reference_id'], [], $actor);
    return ['ok' => true, 'record' => rvit_repo_get_inquiry($id)];
}

function rvit_repo_delete_inquiry_permanent(int $id, array $actor): array
{
    $pdo = rvit_db();
    $existing = rvit_repo_get_inquiry($id);
    if ($existing === null) {
        return ['ok' => false, 'error' => 'Inquiry not found.'];
    }
    $pdo->prepare('DELETE FROM internal_notes WHERE entity_type = "inquiry" AND entity_id = ?')->execute([$id]);
    $pdo->prepare('DELETE FROM contact_inquiries WHERE id = ?')->execute([$id]);
    rvit_log_activity('INQUIRY_DELETED', 'inquiry', (string)$existing['reference_id'], [], $actor);
    return ['ok' => true];
}

function rvit_repo_convert_inquiry_to_request(int $inquiryId, array $actor): array
{
    $inq = rvit_repo_get_inquiry($inquiryId);
    if ($inq === null) {
        return ['ok' => false, 'error' => 'Inquiry not found.'];
    }
    if (!empty($inq['converted_request_id'])) {
        $existingReq = rvit_repo_get_request_by_id((int)$inq['converted_request_id']);
        if ($existingReq !== null) {
            return ['ok' => true, 'alreadyConverted' => true, 'request' => $existingReq];
        }
    }

    $draft = [
        'clientName' => $inq['full_name'],
        'organization' => $inq['company_name'],
        'email' => $inq['email'],
        'phone' => $inq['phone'],
        'projectTitle' => ($inq['company_name'] ?: $inq['full_name']) . ' — ' . ($inq['service_required'] ?: 'Software Project'),
        'projectType' => $inq['service_required'] ?: 'Custom Software Development',
        'projectGoal' => $inq['project_description'],
        'recommendedService' => $inq['service_required'] ?: 'Custom Software Development',
        'recommendedPlatform' => 'RVITians OpsSuite',
        'features' => [],
        'additionalRequirements' => 'Converted from Contact Inquiry ' . $inq['reference_id'],
        'budgetRange' => (string)($inq['budget'] ?? ''),
        'timeline' => '',
        'deploymentPreference' => 'Cloud (AWS / Azure)',
    ];

    $created = rvit_repo_create_project_request($draft, $inquiryId, $actor['full_name']);
    if (!$created['ok']) {
        return $created;
    }

    $pdo = rvit_db();
    $pdo->prepare('UPDATE contact_inquiries SET converted_request_id = ?, status = "in_proposal" WHERE id = ?')
        ->execute([(int)$created['id'], $inquiryId]);

    rvit_log_activity('INQUIRY_CONVERTED', 'inquiry', (string)$inq['reference_id'], ['request_ref' => $created['referenceId']], $actor);
    return ['ok' => true, 'alreadyConverted' => false, 'request' => $created['record']];
}

// ---------------------------------------------------------------------------
// Project Requests (Talksy AI & Engineering Triage Pipeline)
// ---------------------------------------------------------------------------

function rvit_hydrate_project_request(PDO $pdo, array $row, bool $includePrivate = true): array
{
    $id = (int)$row['id'];
    $features = json_decode((string)($row['features_json'] ?? '[]'), true);
    $brief = json_decode((string)($row['conceptual_brief_json'] ?? 'null'), true);
    $phases = json_decode((string)($row['delivery_phases_json'] ?? '[]'), true);
    $stack = json_decode((string)($row['tech_stack_json'] ?? '[]'), true);

    $msgStmt = $pdo->prepare(
        'SELECT id, sender_role AS senderRole, author_name AS authorName, content, created_at AS timestamp
         FROM project_messages WHERE project_request_id = ? ORDER BY created_at ASC, id ASC'
    );
    $msgStmt->execute([$id]);
    $messages = $msgStmt->fetchAll() ?: [];

    $attStmt = $pdo->prepare(
        'SELECT id, original_name AS name, stored_name, mime_type AS type, file_size AS size, uploaded_by_role, uploaded_by_name, created_at
         FROM project_attachments WHERE project_request_id = ? ORDER BY created_at DESC'
    );
    $attStmt->execute([$id]);
    $attachments = $attStmt->fetchAll() ?: [];

    $apStmt = $pdo->prepare('SELECT id, project_code, status, progress_percent FROM active_projects WHERE source_request_id = ? LIMIT 1');
    $apStmt->execute([$id]);
    $activeProject = $apStmt->fetch() ?: null;

    $record = [
        'id' => $id,
        'referenceId' => (string)$row['reference_id'],
        'status' => (string)$row['status'],
        'priority' => (string)$row['priority'],
        'clientName' => (string)$row['client_name'],
        'organization' => (string)$row['organization'],
        'email' => (string)$row['email'],
        'phone' => (string)$row['phone'],
        'projectTitle' => (string)$row['project_title'],
        'projectType' => (string)$row['project_type'],
        'projectGoal' => (string)$row['project_goal'],
        'recommendedService' => (string)$row['recommended_service'],
        'recommendedPlatform' => (string)$row['recommended_platform'],
        'features' => is_array($features) ? $features : [],
        'additionalRequirements' => (string)($row['additional_requirements'] ?? ''),
        'budgetRange' => (string)$row['budget_range'],
        'timeline' => (string)$row['timeline'],
        'deploymentPreference' => (string)$row['deployment_preference'],
        'conceptualBrief' => is_array($brief) ? $brief : null,
        'deliveryPhases' => is_array($phases) && !empty($phases) ? $phases : rvit_default_delivery_phases(),
        'techStack' => is_array($stack) && !empty($stack) ? $stack : [],
        'attachments' => $attachments,
        'messages' => $messages,
        'activeProject' => $activeProject,
        'isArchived' => (bool)$row['is_archived'],
        'submittedAt' => (string)$row['created_at'],
        'updatedAt' => (string)$row['updated_at'],
    ];

    if ($includePrivate) {
        $record['notes'] = rvit_repo_get_notes('project_request', $id);
        $record['trackingTokenHash'] = (string)$row['tracking_token_hash'];
    }

    return $record;
}

function rvit_repo_create_project_request(array $rawDraft, ?int $sourceInquiryId = null, ?string $actorName = null, array $attachmentIds = []): array
{
    $validation = rvit_validate_submission($rawDraft);
    if (!$validation['valid']) {
        return ['ok' => false, 'errors' => $validation['errors']];
    }

    $draft = $validation['draft'];
    $pdo = rvit_db();

    $dedupeKey = hash('sha256', strtolower($draft['clientName'] . '|' . $draft['email'] . '|' . $draft['phone'] . '|' . $draft['projectGoal']));
    if ($sourceInquiryId === null) {
        $dupStmt = $pdo->prepare('SELECT * FROM project_requests WHERE dedupe_key = ? LIMIT 1');
        $dupStmt->execute([$dedupeKey]);
        $dup = $dupStmt->fetch();
        if ($dup) {
            $hydrated = rvit_hydrate_project_request($pdo, $dup, false);
            return [
                'ok' => true,
                'duplicateSuppressed' => true,
                'id' => (int)$dup['id'],
                'referenceId' => (string)$dup['reference_id'],
                'trackingToken' => '',
                'record' => $hydrated,
            ];
        }
    }

    // Load default delivery phases from talksy_config if present
    $phases = rvit_default_delivery_phases();
    $cfgRow = $pdo->query('SELECT default_delivery_phases_json FROM talksy_config WHERE id = 1 LIMIT 1')->fetch();
    if ($cfgRow && !empty($cfgRow['default_delivery_phases_json'])) {
        $decodedPhases = json_decode((string)$cfgRow['default_delivery_phases_json'], true);
        if (is_array($decodedPhases) && !empty($decodedPhases)) {
            $phases = $decodedPhases;
        }
    }

    $prefix = 'RVIT-' . gmdate('Y') . '-';
    $refId = rvit_generate_next_ref($pdo, 'project_requests', 'reference_id', $prefix, 5);
    $rawToken = bin2hex(random_bytes(16));
    $tokenHash = hash('sha256', $rawToken);
    $brief = rvit_build_conceptual_brief($draft);
    $stack = rvit_infer_tech_stack($draft);

    $stmt = $pdo->prepare(
        'INSERT INTO project_requests
        (reference_id, status, priority, client_name, organization, email, phone, project_title, project_type, project_goal,
         recommended_service, recommended_platform, features_json, additional_requirements, budget_range, timeline,
         deployment_preference, conceptual_brief_json, delivery_phases_json, tech_stack_json, tracking_token_hash, dedupe_key, source_inquiry_id)
        VALUES (?, "pending_review", "normal", ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        $refId,
        $draft['clientName'],
        $draft['organization'],
        $draft['email'],
        $draft['phone'],
        $draft['projectTitle'] ?: ($draft['projectType'] ?: 'Custom Software Project'),
        $draft['projectType'] ?: 'Custom Web Application',
        $draft['projectGoal'],
        $draft['recommendedService'],
        $draft['recommendedPlatform'],
        json_encode($draft['features'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
        $draft['additionalRequirements'],
        $draft['budgetRange'],
        $draft['timeline'],
        $draft['deploymentPreference'],
        json_encode($brief, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
        json_encode($phases, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
        json_encode($stack, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
        $tokenHash,
        $dedupeKey,
        $sourceInquiryId,
    ]);
    $reqId = (int)$pdo->lastInsertId();

    $pdo->prepare(
        'INSERT INTO project_messages (project_request_id, sender_role, author_name, content) VALUES (?, "system", "RVIT Intake Desk", ?)'
    )->execute([$reqId, "Project Request {$refId} logged and queued for RVITian engineering triage."]);

    // Link pre-uploaded attachment IDs if provided
    if (!empty($attachmentIds)) {
        $updAtt = $pdo->prepare('UPDATE project_attachments SET project_request_id = ? WHERE id = ? AND project_request_id IS NULL');
        foreach ($attachmentIds as $attId) {
            if ((int)$attId > 0) {
                $updAtt->execute([$reqId, (int)$attId]);
            }
        }
    } elseif (!empty($draft['attachments'])) {
        $insAtt = $pdo->prepare(
            'INSERT INTO project_attachments (project_request_id, original_name, stored_name, mime_type, file_size, uploaded_by_role, uploaded_by_name)
             VALUES (?, ?, "", ?, ?, "client", ?)'
        );
        foreach ($draft['attachments'] as $att) {
            if (!empty($att['attachmentId'])) {
                $pdo->prepare('UPDATE project_attachments SET project_request_id = ? WHERE id = ? AND project_request_id IS NULL')
                    ->execute([$reqId, (int)$att['attachmentId']]);
            } elseif (!empty($att['name'])) {
                $insAtt->execute([$reqId, $att['name'], $att['type'] ?? 'application/octet-stream', (int)($att['size'] ?? 0), $draft['clientName']]);
            }
        }
    }

    rvit_sync_notifications();
    rvit_log_activity('REQUEST_CREATED', 'project_request', $refId, ['client' => $draft['clientName'], 'source_inquiry' => $sourceInquiryId]);

    $row = $pdo->prepare('SELECT * FROM project_requests WHERE id = ? LIMIT 1');
    $row->execute([$reqId]);
    $hydrated = rvit_hydrate_project_request($pdo, $row->fetch(), false);

    return [
        'ok' => true,
        'duplicateSuppressed' => false,
        'id' => $reqId,
        'referenceId' => $refId,
        'trackingToken' => $rawToken,
        'record' => $hydrated,
    ];
}

function rvit_repo_get_request_by_ref(string $refId, bool $includePrivate = true): ?array
{
    $clean = strtoupper(trim($refId));
    if (!preg_match('/^RVIT-\d{4}-\d{5}$/', $clean)) {
        return null;
    }
    $pdo = rvit_db();
    $stmt = $pdo->prepare('SELECT * FROM project_requests WHERE reference_id = ? LIMIT 1');
    $stmt->execute([$clean]);
    $row = $stmt->fetch();
    return $row ? rvit_hydrate_project_request($pdo, $row, $includePrivate) : null;
}

function rvit_repo_get_request_by_id(int $id, bool $includePrivate = true): ?array
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare('SELECT * FROM project_requests WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    return $row ? rvit_hydrate_project_request($pdo, $row, $includePrivate) : null;
}

function rvit_repo_list_requests(array $filters = []): array
{
    $pdo = rvit_db();
    $where = [];
    $params = [];

    $archived = !empty($filters['archived']) ? 1 : 0;
    $where[] = 'pr.is_archived = ?';
    $params[] = $archived;

    $status = trim((string)($filters['status'] ?? ''));
    if ($status !== '' && $status !== 'all') {
        $where[] = 'pr.status = ?';
        $params[] = $status;
    }

    $priority = trim((string)($filters['priority'] ?? ''));
    if ($priority !== '' && $priority !== 'all') {
        $where[] = 'pr.priority = ?';
        $params[] = $priority;
    }

    $q = trim((string)($filters['q'] ?? ''));
    if ($q !== '') {
        $like = '%' . $q . '%';
        $where[] = '(pr.reference_id LIKE ? OR pr.client_name LIKE ? OR pr.organization LIKE ? OR pr.email LIKE ? OR pr.project_title LIKE ? OR pr.project_type LIKE ?)';
        array_push($params, $like, $like, $like, $like, $like, $like);
    }

    $sql = 'SELECT pr.*,
                   (SELECT COUNT(*) FROM project_messages m WHERE m.project_request_id = pr.id) AS messages_count,
                   (SELECT COUNT(*) FROM project_attachments a WHERE a.project_request_id = pr.id) AS attachments_count,
                   (SELECT id FROM active_projects ap WHERE ap.source_request_id = pr.id LIMIT 1) AS active_project_id
            FROM project_requests pr
            WHERE ' . implode(' AND ', $where) . '
            ORDER BY pr.created_at DESC, pr.id DESC
            LIMIT 300';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll() ?: [];
    return array_map(static function (array $r): array {
        return [
            'id' => (int)$r['id'],
            'referenceId' => $r['reference_id'],
            'status' => $r['status'],
            'priority' => $r['priority'],
            'clientName' => $r['client_name'],
            'organization' => $r['organization'],
            'email' => $r['email'],
            'phone' => $r['phone'],
            'projectTitle' => $r['project_title'],
            'projectType' => $r['project_type'],
            'projectGoal' => $r['project_goal'],
            'recommendedService' => $r['recommended_service'],
            'recommendedPlatform' => $r['recommended_platform'],
            'budgetRange' => $r['budget_range'],
            'timeline' => $r['timeline'],
            'deploymentPreference' => $r['deployment_preference'],
            'messagesCount' => (int)$r['messages_count'],
            'attachmentsCount' => (int)$r['attachments_count'],
            'activeProjectId' => $r['active_project_id'] ? (int)$r['active_project_id'] : null,
            'isArchived' => (bool)$r['is_archived'],
            'submittedAt' => $r['created_at'],
            'updatedAt' => $r['updated_at'],
        ];
    }, $rows);
}

function rvit_repo_update_request(int $id, array $patch, array $actor): array
{
    $pdo = rvit_db();
    $existing = rvit_repo_get_request_by_id($id);
    if ($existing === null) {
        return ['ok' => false, 'error' => 'Project request not found.'];
    }

    $allowedStatuses = ['pending_review', 'in_review', 'questions_sent', 'proposal_sent', 'accepted', 'in_development', 'completed', 'declined', 'archived'];
    $allowedPriorities = ['low', 'normal', 'high', 'urgent'];

    $status = in_array($patch['status'] ?? '', $allowedStatuses, true) ? (string)$patch['status'] : $existing['status'];
    $priority = in_array($patch['priority'] ?? '', $allowedPriorities, true) ? (string)$patch['priority'] : $existing['priority'];
    $budget = isset($patch['budgetRange']) ? rvit_clean_text($patch['budgetRange'], 100) : $existing['budgetRange'];
    $timeline = isset($patch['timeline']) ? rvit_clean_text($patch['timeline'], 100) : $existing['timeline'];
    $stack = isset($patch['techStack']) && is_array($patch['techStack'])
        ? array_values(array_filter(array_map(static fn($s) => rvit_clean_text($s, 60), $patch['techStack'])))
        : $existing['techStack'];
    $phases = isset($patch['deliveryPhases']) && is_array($patch['deliveryPhases'])
        ? $patch['deliveryPhases']
        : $existing['deliveryPhases'];

    $stmt = $pdo->prepare(
        'UPDATE project_requests
         SET status = ?, priority = ?, budget_range = ?, timeline = ?, tech_stack_json = ?, delivery_phases_json = ?
         WHERE id = ?'
    );
    $stmt->execute([
        $status,
        $priority,
        $budget,
        $timeline,
        json_encode($stack, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
        json_encode($phases, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
        $id,
    ]);

    if (!empty($patch['note']) && trim((string)$patch['note']) !== '') {
        rvit_repo_add_note('project_request', $id, (string)$patch['note'], $actor);
    }

    rvit_log_activity('REQUEST_UPDATED', 'project_request', $existing['referenceId'], ['status' => $status, 'priority' => $priority], $actor);
    $updated = rvit_repo_get_request_by_id($id);
    unset($updated['trackingTokenHash']);
    return ['ok' => true, 'record' => $updated];
}

function rvit_repo_triage_request(string $referenceId, string $action, string $note, array $actor): array
{
    $existing = rvit_repo_get_request_by_ref($referenceId);
    if ($existing === null) {
        return ['ok' => false, 'error' => 'Project request not found.'];
    }
    $map = [
        'ACCEPT' => 'accepted',
        'ASK_QUESTIONS' => 'questions_sent',
        'DECLINE' => 'declined',
        'IN_REVIEW' => 'in_review',
        'PROPOSAL_SENT' => 'proposal_sent',
    ];
    $upper = strtoupper(trim($action));
    if (!isset($map[$upper])) {
        return ['ok' => false, 'error' => 'Invalid triage action.'];
    }

    $pdo = rvit_db();
    $newStatus = $map[$upper];
    $pdo->prepare('UPDATE project_requests SET status = ? WHERE id = ?')->execute([$newStatus, $existing['id']]);

    $cleanNote = rvit_clean_text($note, 2000);
    if ($cleanNote !== '') {
        $pdo->prepare(
            'INSERT INTO project_messages (project_request_id, sender_role, author_name, content) VALUES (?, "developer", ?, ?)'
        )->execute([$existing['id'], (string)$actor['full_name'], $cleanNote]);
    }

    rvit_log_activity('REQUEST_TRIAGE_' . $upper, 'project_request', $existing['referenceId'], ['status' => $newStatus], $actor);
    $updated = rvit_repo_get_request_by_id($existing['id']);
    unset($updated['trackingTokenHash']);
    return ['ok' => true, 'record' => $updated];
}

function rvit_repo_post_request_message(string $referenceId, string $senderRole, string $authorName, string $content, ?array $actor = null): array
{
    $existing = rvit_repo_get_request_by_ref($referenceId);
    if ($existing === null) {
        return ['ok' => false, 'error' => 'Project request not found.'];
    }
    $clean = rvit_clean_text($content, 2000);
    if ($clean === '') {
        return ['ok' => false, 'error' => 'Message content cannot be empty.'];
    }
    $role = in_array($senderRole, ['client', 'developer', 'system'], true) ? $senderRole : 'developer';
    $pdo = rvit_db();
    $pdo->prepare(
        'INSERT INTO project_messages (project_request_id, sender_role, author_name, content) VALUES (?, ?, ?, ?)'
    )->execute([$existing['id'], $role, rvit_clean_text($authorName ?: 'RVIT Engineering Pod', 120), $clean]);

    $pdo->prepare('UPDATE project_requests SET updated_at = CURRENT_TIMESTAMP WHERE id = ?')->execute([$existing['id']]);
    rvit_log_activity('REQUEST_MESSAGE_' . strtoupper($role), 'project_request', $existing['referenceId'], ['preview' => mb_substr($clean, 0, 120)], $actor);

    $updated = rvit_repo_get_request_by_id($existing['id']);
    unset($updated['trackingTokenHash']);
    return ['ok' => true, 'record' => $updated];
}

function rvit_repo_archive_request(int $id, bool $archive, array $actor): array
{
    $existing = rvit_repo_get_request_by_id($id);
    if ($existing === null) {
        return ['ok' => false, 'error' => 'Project request not found.'];
    }
    $pdo = rvit_db();
    $pdo->prepare('UPDATE project_requests SET is_archived = ?, archived_at = ? WHERE id = ?')
        ->execute([$archive ? 1 : 0, $archive ? gmdate('Y-m-d H:i:s') : null, $id]);
    rvit_log_activity($archive ? 'REQUEST_ARCHIVED' : 'REQUEST_RESTORED', 'project_request', $existing['referenceId'], [], $actor);
    return ['ok' => true];
}

function rvit_repo_delete_request_permanent(int $id, array $actor): array
{
    $existing = rvit_repo_get_request_by_id($id);
    if ($existing === null) {
        return ['ok' => false, 'error' => 'Project request not found.'];
    }
    $pdo = rvit_db();
    $pdo->prepare('DELETE FROM internal_notes WHERE entity_type = "project_request" AND entity_id = ?')->execute([$id]);
    $pdo->prepare('DELETE FROM project_requests WHERE id = ?')->execute([$id]);
    rvit_log_activity('REQUEST_DELETED', 'project_request', $existing['referenceId'], [], $actor);
    return ['ok' => true];
}

function rvit_repo_get_client_tracking_bundle(string $refId): ?array
{
    $record = rvit_repo_get_request_by_ref($refId, false);
    if ($record === null) {
        return null;
    }
    unset($record['notes'], $record['trackingTokenHash']);
    if (!empty($record['activeProject']['id'])) {
        $pdo = rvit_db();
        $apId = (int)$record['activeProject']['id'];
        $ms = $pdo->prepare('SELECT title, phase_name, due_date, status FROM project_milestones WHERE active_project_id = ? ORDER BY sort_order ASC, id ASC');
        $ms->execute([$apId]);
        $upd = $pdo->prepare('SELECT author_name, update_type, content, created_at FROM project_updates WHERE active_project_id = ? AND is_client_visible = 1 ORDER BY created_at DESC LIMIT 20');
        $upd->execute([$apId]);
        $files = $pdo->prepare('SELECT id, original_name, mime_type, file_size, created_at FROM project_attachments WHERE active_project_id = ? AND is_confidential = 0 ORDER BY created_at DESC LIMIT 20');
        $files->execute([$apId]);
        $record['activeProject']['milestones'] = $ms->fetchAll() ?: [];
        $record['activeProject']['clientUpdates'] = $upd->fetchAll() ?: [];
        $record['activeProject']['clientFiles'] = $files->fetchAll() ?: [];
    }
    return $record;
}

// ---------------------------------------------------------------------------
// Career Applications ATS
// ---------------------------------------------------------------------------

function rvit_repo_create_career_application(array $input, ?int $resumeAttachmentId = null): array
{
    $fullName = rvit_clean_text($input['fullName'] ?? '', 120);
    $email = rvit_clean_text($input['email'] ?? '', 190);
    $phone = rvit_clean_text($input['phone'] ?? '', 40);
    $track = rvit_clean_text($input['track'] ?? '', 140);
    $portfolioUrl = rvit_clean_text($input['portfolioUrl'] ?? '', 255);
    $githubUrl = rvit_clean_text($input['githubUrl'] ?? '', 255);
    $linkedinUrl = rvit_clean_text($input['linkedinUrl'] ?? '', 255);
    $skills = rvit_clean_text($input['skills'] ?? '', 255);
    $experienceYears = rvit_clean_text($input['experienceYears'] ?? '', 60);
    $summary = rvit_clean_text($input['resumeSummary'] ?? '', 4000);
    $positionId = !empty($input['positionId']) ? (int)$input['positionId'] : null;

    $errors = [];
    if ($fullName === '') $errors['fullName'] = 'Full name is required.';
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Enter a valid email address.';
    if (!preg_match('/^[+\d][\d\s().-]{6,20}$/', $phone)) $errors['phone'] = 'Enter a valid phone number.';
    if ($track === '') $errors['track'] = 'Please select an engineering track or position.';
    foreach (['portfolioUrl' => $portfolioUrl, 'githubUrl' => $githubUrl, 'linkedinUrl' => $linkedinUrl] as $field => $val) {
        if ($val !== '' && !filter_var($val, FILTER_VALIDATE_URL)) {
            $errors[$field] = 'Enter a valid URL (including https://).';
        }
    }
    if (mb_strlen($summary) < 20) {
        $errors['resumeSummary'] = 'Share a brief summary of your engineering background (at least 20 characters).';
    }
    if (!empty($errors)) {
        return ['ok' => false, 'errors' => $errors];
    }

    $pdo = rvit_db();
    $prefix = 'CAR-' . gmdate('Ymd') . '-';
    $refId = rvit_generate_next_ref($pdo, 'career_applications', 'reference_id', $prefix, 4);

    if ($positionId !== null) {
        $posChk = $pdo->prepare('SELECT id, title, status, is_published, is_archived, application_deadline FROM career_positions WHERE id = ? LIMIT 1');
        $posChk->execute([$positionId]);
        $posRow = $posChk->fetch();
        if (!$posRow || $posRow['status'] !== 'open' || (int)$posRow['is_published'] !== 1 || (int)$posRow['is_archived'] === 1 || (!empty($posRow['application_deadline']) && $posRow['application_deadline'] < gmdate('Y-m-d'))) {
            return ['ok' => false, 'errors' => ['track' => 'This position is no longer accepting applications. Please select an open position.']];
        }
        if ($track === '') {
            $track = (string)$posRow['title'];
        }
    } elseif ($track !== '') {
        $posStmt = $pdo->prepare('SELECT id, status, is_published, is_archived, application_deadline FROM career_positions WHERE title = ? LIMIT 1');
        $posStmt->execute([$track]);
        $foundPos = $posStmt->fetch();
        if ($foundPos) {
            if ($foundPos['status'] !== 'open' || (int)$foundPos['is_published'] !== 1 || (int)$foundPos['is_archived'] === 1 || (!empty($foundPos['application_deadline']) && $foundPos['application_deadline'] < gmdate('Y-m-d'))) {
                return ['ok' => false, 'errors' => ['track' => 'Applications for this position are currently closed or paused.']];
            }
            $positionId = (int)$foundPos['id'];
        }
    }

    $maxApplications = function_exists('rvit_get_position_max_applications') ? rvit_get_position_max_applications($positionId) : 20;
    if ($positionId !== null) {
        $cntStmt = $pdo->prepare('SELECT COUNT(*) FROM career_applications WHERE is_archived = 0 AND (position_id = ? OR LOWER(TRIM(track)) = LOWER(TRIM(?)))');
        $cntStmt->execute([$positionId, $track]);
    } else {
        $cntStmt = $pdo->prepare('SELECT COUNT(*) FROM career_applications WHERE is_archived = 0 AND LOWER(TRIM(track)) = LOWER(TRIM(?))');
        $cntStmt->execute([$track]);
    }
    $existingAppsCount = (int)$cntStmt->fetchColumn();
    if ($existingAppsCount >= $maxApplications) {
        return [
            'ok' => false,
            'error' => "Applications for this position have reached the maximum limit of {$maxApplications} and are now closed.",
            'errors' => ['track' => "This position has reached the {$maxApplications}-application limit ({$maxApplications}/{$maxApplications}) and is now full."],
        ];
    }

    $stmt = $pdo->prepare(
        'INSERT INTO career_applications
        (reference_id, position_id, full_name, email, phone, track, portfolio_url, github_url, linkedin_url, skills, experience_years, resume_summary, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, "new")'
    );
    $stmt->execute([$refId, $positionId, $fullName, $email, $phone, $track, $portfolioUrl, $githubUrl, $linkedinUrl, $skills, $experienceYears, $summary]);
    $appId = (int)$pdo->lastInsertId();

    try {
        $pdo->prepare(
            'INSERT INTO career_application_status_history (career_application_id, from_status, to_status, note, changed_by_name)
             VALUES (?, "", "new", "Application received via Careers portal", "Careers Portal")'
        )->execute([$appId]);
    } catch (Throwable) {
        // Backward-safe if migration 004 not yet run
    }

    if ($resumeAttachmentId !== null && $resumeAttachmentId > 0) {
        $pdo->prepare('UPDATE project_attachments SET career_application_id = ? WHERE id = ? AND career_application_id IS NULL')
            ->execute([$appId, $resumeAttachmentId]);
    }

    rvit_sync_notifications();
    rvit_log_activity('CAREER_APPLICATION_CREATED', 'career_application', $refId, ['track' => $track, 'email' => $email]);

    return [
        'ok' => true,
        'id' => $appId,
        'referenceId' => $refId,
        'message' => 'Your engineering application has been logged with the RVITians talent desk.',
    ];
}

function rvit_repo_list_careers(array $filters = []): array
{
    $pdo = rvit_db();
    $where = [];
    $params = [];

    $archived = !empty($filters['archived']) ? 1 : 0;
    $where[] = 'ca.is_archived = ?';
    $params[] = $archived;

    $status = trim((string)($filters['status'] ?? ''));
    if ($status !== '' && $status !== 'all') {
        $where[] = 'ca.status = ?';
        $params[] = $status;
    }

    $position = trim((string)($filters['position'] ?? ''));
    if ($position !== '' && $position !== 'all') {
        $where[] = 'ca.track = ?';
        $params[] = $position;
    }

    $q = trim((string)($filters['q'] ?? ''));
    if ($q !== '') {
        $like = '%' . $q . '%';
        $where[] = '(ca.reference_id LIKE ? OR ca.full_name LIKE ? OR ca.email LIKE ? OR ca.track LIKE ? OR ca.skills LIKE ? OR ca.resume_summary LIKE ?)';
        array_push($params, $like, $like, $like, $like, $like, $like);
    }

    $sql = 'SELECT ca.*,
                   (SELECT COUNT(*) FROM internal_notes n WHERE n.entity_type = "career_application" AND n.entity_id = ca.id) AS notes_count,
                   (SELECT COUNT(*) FROM project_attachments a WHERE a.career_application_id = ca.id) AS resume_count
            FROM career_applications ca
            WHERE ' . implode(' AND ', $where) . '
            ORDER BY ca.created_at DESC, ca.id DESC
            LIMIT 300';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    return $stmt->fetchAll() ?: [];
}

function rvit_repo_get_career(int $id): ?array
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare('SELECT * FROM career_applications WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) {
        return null;
    }
    $row['notes'] = rvit_repo_get_notes('career_application', $id);
    $attStmt = $pdo->prepare('SELECT id, original_name, mime_type, file_size, created_at FROM project_attachments WHERE career_application_id = ? ORDER BY created_at DESC');
    $attStmt->execute([$id]);
    $row['attachments'] = $attStmt->fetchAll() ?: [];

    try {
        $hStmt = $pdo->prepare('SELECT * FROM career_application_status_history WHERE career_application_id = ? ORDER BY created_at DESC');
        $hStmt->execute([$id]);
        $row['status_history'] = $hStmt->fetchAll() ?: [];
    } catch (Throwable) {
        $row['status_history'] = [];
    }

    $row['hired_employee'] = null;
    if (!empty($row['hired_employee_id'])) {
        try {
            $eStmt = $pdo->prepare(
                'SELECT e.id, e.employee_code, e.full_name, e.official_email, e.account_status, e.joining_date,
                        d.name AS department_name, dg.title AS designation_title
                 FROM employees e
                 LEFT JOIN departments d ON d.id = e.department_id
                 LEFT JOIN designations dg ON dg.id = e.designation_id
                 WHERE e.id = ? LIMIT 1'
            );
            $eStmt->execute([(int)$row['hired_employee_id']]);
            $row['hired_employee'] = $eStmt->fetch() ?: null;
        } catch (Throwable) {
            $row['hired_employee'] = null;
        }
    }

    return $row;
}

function rvit_repo_update_career(int $id, array $patch, array $actor): array
{
    $existing = rvit_repo_get_career($id);
    if ($existing === null) {
        return ['ok' => false, 'error' => 'Career application not found.'];
    }
    $allowed = ['new', 'shortlisted', 'interview_scheduled', 'interview_completed', 'selected', 'hired', 'rejected'];
    $status = in_array($patch['status'] ?? '', $allowed, true) ? (string)$patch['status'] : (string)$existing['status'];
    $interviewDate = array_key_exists('interview_date', $patch)
        ? (trim((string)$patch['interview_date']) !== '' ? rvit_normalize_datetime((string)$patch['interview_date']) : null)
        : $existing['interview_date'];
    $skills = array_key_exists('skills', $patch) ? rvit_clean_text($patch['skills'], 255) : (string)($existing['skills'] ?? '');
    $expYears = array_key_exists('experience_years', $patch) ? rvit_clean_text($patch['experience_years'], 60) : (string)($existing['experience_years'] ?? '');
    $interviewNotes = array_key_exists('interview_notes', $patch) ? rvit_clean_text($patch['interview_notes'], 4000) : (string)($existing['interview_notes'] ?? '');
    $evalScore = array_key_exists('evaluation_score', $patch)
        ? ($patch['evaluation_score'] !== '' && $patch['evaluation_score'] !== null ? max(1, min(100, (int)$patch['evaluation_score'])) : null)
        : ($existing['evaluation_score'] ?? null);
    $evalSummary = array_key_exists('evaluation_summary', $patch) ? rvit_clean_text($patch['evaluation_summary'], 2000) : (string)($existing['evaluation_summary'] ?? '');

    $pdo = rvit_db();
    $pdo->prepare(
        'UPDATE career_applications
         SET status = ?, interview_date = ?, interview_notes = ?, evaluation_score = ?, evaluation_summary = ?, skills = ?, experience_years = ?
         WHERE id = ?'
    )->execute([$status, $interviewDate, $interviewNotes, $evalScore, $evalSummary, $skills, $expYears, $id]);

    if ($status !== (string)$existing['status']) {
        try {
            $pdo->prepare(
                'INSERT INTO career_application_status_history (career_application_id, from_status, to_status, note, changed_by_admin_id, changed_by_name)
                 VALUES (?, ?, ?, ?, ?, ?)'
            )->execute([
                $id,
                (string)$existing['status'],
                $status,
                rvit_clean_text($patch['status_note'] ?? '', 255),
                (int)($actor['id'] ?? 0) ?: null,
                (string)($actor['full_name'] ?? 'Admin'),
            ]);
        } catch (Throwable) {
            // Non-blocking
        }
    }

    if (!empty($patch['note']) && trim((string)$patch['note']) !== '') {
        rvit_repo_add_note('career_application', $id, (string)$patch['note'], $actor);
    }

    rvit_log_activity('CAREER_UPDATED', 'career_application', (string)$existing['reference_id'], ['status' => $status], $actor);
    return ['ok' => true, 'record' => rvit_repo_get_career($id)];
}

/**
 * Hiring Integration: Convert a hired/selected candidate into an invited Team Member without duplicate creation.
 */
function rvit_repo_initiate_hire_onboarding(int $careerId, array $data, array $actor): array
{
    $app = rvit_repo_get_career($careerId);
    if ($app === null) {
        return ['ok' => false, 'error' => 'Career application not found.'];
    }
    if (!empty($app['hired_employee_id'])) {
        return ['ok' => false, 'error' => 'This candidate has already been onboarded into the Team Directory (Employee ID already assigned).'];
    }

    $pdo = rvit_db();
    $dupApp = $pdo->prepare('SELECT id, employee_code FROM employees WHERE source_application_id = ? LIMIT 1');
    $dupApp->execute([$careerId]);
    if ($existingEmp = $dupApp->fetch()) {
        return ['ok' => false, 'error' => 'Duplicate prevention: Employee ' . $existingEmp['employee_code'] . ' already exists for this application.'];
    }

    $officialEmail = strtolower(trim((string)($data['official_email'] ?? $app['email'])));
    if (!filter_var($officialEmail, FILTER_VALIDATE_EMAIL)) {
        return ['ok' => false, 'error' => 'A valid official email address is required for onboarding.'];
    }

    $createPayload = [
        'source_application_id' => $careerId,
        'full_name' => trim((string)($data['full_name'] ?? $app['full_name'])),
        'official_email' => $officialEmail,
        'personal_email' => strtolower(trim((string)$app['email'])) !== $officialEmail ? (string)$app['email'] : '',
        'phone' => (string)$app['phone'],
        'department_id' => !empty($data['department_id']) ? (int)$data['department_id'] : null,
        'designation_id' => !empty($data['designation_id']) ? (int)$data['designation_id'] : null,
        'employment_type' => (string)($data['employment_type'] ?? 'full_time'),
        'assigned_team' => trim((string)($data['assigned_team'] ?? '')),
        'team_lead_id' => !empty($data['team_lead_id']) ? (int)$data['team_lead_id'] : null,
        'joining_date' => !empty($data['joining_date']) ? substr((string)$data['joining_date'], 0, 10) : gmdate('Y-m-d'),
        'experience_years' => (string)($app['experience_years'] ?? ''),
        'crew_role' => (string)($data['crew_role'] ?? 'crew_member'),
        'skills' => (string)($app['skills'] ?? ''),
        'github_url' => (string)($app['github_url'] ?? ''),
        'linkedin_url' => (string)($app['linkedin_url'] ?? ''),
        'portfolio_url' => (string)($app['portfolio_url'] ?? ''),
        'bio' => mb_substr((string)($app['resume_summary'] ?? ''), 0, 1000),
        'onboarding_notes' => trim((string)($data['onboarding_notes'] ?? ('Onboarded from application ' . $app['reference_id']))),
    ];

    $created = rvit_people_create_member($createPayload, $actor);
    if (empty($created['ok'])) {
        return $created;
    }

    $empId = (int)$created['id'];
    $prevStatus = (string)$app['status'];
    $pdo->prepare('UPDATE career_applications SET status = "hired", hired_employee_id = ? WHERE id = ?')
        ->execute([$empId, $careerId]);

    if ($prevStatus !== 'hired') {
        $pdo->prepare(
            'INSERT INTO career_application_status_history (career_application_id, from_status, to_status, note, changed_by_admin_id, changed_by_name)
             VALUES (?, ?, "hired", ?, ?, ?)'
        )->execute([
            $careerId,
            $prevStatus,
            'Onboarding initiated — Employee ' . $created['employee_code'] . ' invited',
            (int)($actor['id'] ?? 0) ?: null,
            (string)($actor['full_name'] ?? 'HR Admin'),
        ]);
    }

    rvit_log_activity('CAREER_ONBOARDING_INITIATED', 'career_application', (string)$app['reference_id'], [
        'employee_id' => $empId,
        'employee_code' => $created['employee_code'],
    ], $actor);

    return [
        'ok' => true,
        'employee_id' => $empId,
        'employee_code' => $created['employee_code'],
        'invitation' => $created['invitation'],
        'application' => rvit_repo_get_career($careerId),
        'employee' => $created['record'],
    ];
}

function rvit_repo_archive_career(int $id, bool $archive, array $actor): array
{
    $existing = rvit_repo_get_career($id);
    if ($existing === null) {
        return ['ok' => false, 'error' => 'Career application not found.'];
    }
    $pdo = rvit_db();
    $pdo->prepare('UPDATE career_applications SET is_archived = ?, archived_at = ? WHERE id = ?')
        ->execute([$archive ? 1 : 0, $archive ? gmdate('Y-m-d H:i:s') : null, $id]);
    rvit_log_activity($archive ? 'CAREER_ARCHIVED' : 'CAREER_RESTORED', 'career_application', (string)$existing['reference_id'], [], $actor);
    return ['ok' => true];
}

// ---------------------------------------------------------------------------
// Active Projects & Milestone Delivery Tracking (Phase 3)
// ---------------------------------------------------------------------------

function rvit_repo_list_active_projects(array $filters = []): array
{
    $pdo = rvit_db();
    $where = ['ap.is_archived = ?'];
    $params = [!empty($filters['archived']) ? 1 : 0];

    $status = trim((string)($filters['status'] ?? ''));
    if ($status !== '' && $status !== 'all') {
        $where[] = 'ap.status = ?';
        $params[] = $status;
    }

    $q = trim((string)($filters['q'] ?? ''));
    if ($q !== '') {
        $like = '%' . $q . '%';
        $where[] = '(ap.project_code LIKE ? OR ap.title LIKE ? OR ap.client_name LIKE ? OR ap.organization LIKE ? OR ap.assigned_team LIKE ?)';
        array_push($params, $like, $like, $like, $like, $like);
    }

    $sql = 'SELECT ap.*, pr.reference_id AS source_request_ref,
                   (SELECT COUNT(*) FROM project_milestones m WHERE m.active_project_id = ap.id) AS milestones_total,
                   (SELECT COUNT(*) FROM project_milestones m WHERE m.active_project_id = ap.id AND m.status = "completed") AS milestones_done
            FROM active_projects ap
            LEFT JOIN project_requests pr ON pr.id = ap.source_request_id
            WHERE ' . implode(' AND ', $where) . '
            ORDER BY ap.updated_at DESC, ap.id DESC';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    return $stmt->fetchAll() ?: [];
}

function rvit_repo_get_active_project(int $id): ?array
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'SELECT ap.*, pr.reference_id AS source_request_ref
         FROM active_projects ap
         LEFT JOIN project_requests pr ON pr.id = ap.source_request_id
         WHERE ap.id = ? LIMIT 1'
    );
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) {
        return null;
    }

    $ms = $pdo->prepare('SELECT * FROM project_milestones WHERE active_project_id = ? ORDER BY sort_order ASC, id ASC');
    $ms->execute([$id]);
    $row['milestones'] = $ms->fetchAll() ?: [];

    $upd = $pdo->prepare('SELECT * FROM project_updates WHERE active_project_id = ? ORDER BY created_at DESC, id DESC LIMIT 40');
    $upd->execute([$id]);
    $row['updates'] = $upd->fetchAll() ?: [];

    $att = $pdo->prepare('SELECT id, original_name, mime_type, file_size, uploaded_by_name, is_confidential, created_at FROM project_attachments WHERE active_project_id = ? ORDER BY created_at DESC');
    $att->execute([$id]);
    $row['attachments'] = $att->fetchAll() ?: [];

    $row['notes'] = rvit_repo_get_notes('active_project', $id);
    $row['team_members'] = function_exists('rvit_tasks_list_project_team') ? rvit_tasks_list_project_team($id) : [];
    $row['tasks'] = function_exists('rvit_tasks_list') ? rvit_tasks_list(['project_id' => $id]) : [];
    return $row;
}

function rvit_repo_create_active_project(array $input, array $actor): array
{
    $title = rvit_clean_text($input['title'] ?? '', 180);
    $clientName = rvit_clean_text($input['client_name'] ?? '', 120);
    if ($title === '' || $clientName === '') {
        return ['ok' => false, 'error' => 'Project title and client name are required.'];
    }

    $pdo = rvit_db();
    $prefix = 'PRJ-' . gmdate('Y') . '-';
    $code = rvit_generate_next_ref($pdo, 'active_projects', 'project_code', $prefix, 4);

    $allowedStatus = ['planning', 'design', 'development', 'testing', 'deployment', 'kickoff', 'in_progress', 'qa_review', 'deployed', 'on_hold', 'completed'];
    $status = in_array($input['status'] ?? '', $allowedStatus, true) ? (string)$input['status'] : 'planning';
    $progress = max(0, min(100, (int)($input['progress_percent'] ?? 0)));

    $stmt = $pdo->prepare(
        'INSERT INTO active_projects
        (project_code, source_request_id, title, client_name, organization, client_email, client_phone,
         service_category, assigned_team, lead_developer, status, progress_percent, budget, start_date, target_date,
         repository_url, staging_url, summary, delay_reason)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        $code,
        !empty($input['source_request_id']) ? (int)$input['source_request_id'] : null,
        $title,
        $clientName,
        rvit_clean_text($input['organization'] ?? '', 140),
        rvit_clean_text($input['client_email'] ?? '', 190),
        rvit_clean_text($input['client_phone'] ?? '', 40),
        rvit_clean_text($input['service_category'] ?? 'Custom Software Development', 120),
        rvit_clean_text($input['assigned_team'] ?? 'Core Engineering Pod', 255),
        rvit_clean_text($input['lead_developer'] ?? $actor['full_name'], 120),
        $status,
        $progress,
        rvit_clean_text($input['budget'] ?? '', 100),
        !empty($input['start_date']) ? (string)$input['start_date'] : gmdate('Y-m-d'),
        !empty($input['target_date']) ? (string)$input['target_date'] : null,
        rvit_clean_text($input['repository_url'] ?? '', 255),
        rvit_clean_text($input['staging_url'] ?? '', 255),
        rvit_clean_text($input['summary'] ?? '', 3000),
        rvit_clean_text($input['delay_reason'] ?? '', 1000),
    ]);
    $projectId = (int)$pdo->lastInsertId();

    // Seed initial delivery milestones
    $defaultMilestones = is_array($input['milestones'] ?? null) && !empty($input['milestones'])
        ? $input['milestones']
        : [
            ['title' => 'Discovery & System Architecture Sign-Off', 'phase_name' => 'Phase 1'],
            ['title' => 'Core Backend & Database Implementation', 'phase_name' => 'Phase 2'],
            ['title' => 'Frontend UI & End-to-End Integration', 'phase_name' => 'Phase 2'],
            ['title' => 'QA Verification & Security Audit', 'phase_name' => 'Phase 3'],
            ['title' => 'Production Deployment & Handover', 'phase_name' => 'Phase 4'],
        ];

    $insMs = $pdo->prepare('INSERT INTO project_milestones (active_project_id, title, phase_name, status, sort_order) VALUES (?, ?, ?, "pending", ?)');
    foreach ($defaultMilestones as $idx => $ms) {
        $mTitle = rvit_clean_text($ms['title'] ?? ($ms['phase'] ?? ''), 180);
        if ($mTitle !== '') {
            $insMs->execute([$projectId, $mTitle, rvit_clean_text($ms['phase_name'] ?? ('Phase ' . ($idx + 1)), 80), $idx + 1]);
        }
    }

    $pdo->prepare('INSERT INTO project_updates (active_project_id, author_admin_id, author_name, update_type, content) VALUES (?, ?, ?, "status", ?)')
        ->execute([$projectId, (int)$actor['id'], (string)$actor['full_name'], "Active project {$code} initialized."]);

    rvit_log_activity('ACTIVE_PROJECT_CREATED', 'active_project', $code, ['title' => $title], $actor);
    return ['ok' => true, 'record' => rvit_repo_get_active_project($projectId)];
}

function rvit_repo_promote_request_to_active_project(int $requestId, array $actor): array
{
    $req = rvit_repo_get_request_by_id($requestId);
    if ($req === null) {
        return ['ok' => false, 'error' => 'Project request not found.'];
    }
    if (!empty($req['activeProject'])) {
        return ['ok' => true, 'alreadyPromoted' => true, 'record' => rvit_repo_get_active_project((int)$req['activeProject']['id'])];
    }

    $pdo = rvit_db();
    $pdo->prepare('UPDATE project_requests SET status = "accepted" WHERE id = ?')->execute([$requestId]);

    $milestones = [];
    foreach ($req['deliveryPhases'] as $idx => $p) {
        $milestones[] = [
            'title' => (string)($p['phase'] ?? ('Phase ' . ($idx + 1))) . (!empty($p['deliverables']) ? ' — ' . $p['deliverables'] : ''),
            'phase_name' => (string)($p['duration'] ?? ('Phase ' . ($idx + 1))),
        ];
    }

    $created = rvit_repo_create_active_project([
        'source_request_id' => $requestId,
        'title' => $req['projectTitle'] ?: ($req['organization'] ?: $req['clientName']) . ' Platform',
        'client_name' => $req['clientName'],
        'organization' => $req['organization'],
        'client_email' => $req['email'],
        'client_phone' => $req['phone'],
        'service_category' => $req['recommendedService'],
        'budget' => $req['budgetRange'],
        'summary' => $req['projectGoal'],
        'milestones' => $milestones,
    ], $actor);

    if ($created['ok']) {
        $code = (string)$created['record']['project_code'];
        $pdo->prepare('INSERT INTO project_messages (project_request_id, sender_role, author_name, content) VALUES (?, "system", "RVIT Delivery Desk", ?)')
            ->execute([$requestId, "Accepted request promoted to Active Delivery Project {$code}."]);
        rvit_log_activity('REQUEST_PROMOTED_TO_PROJECT', 'project_request', $req['referenceId'], ['project_code' => $code], $actor);
    }

    return $created;
}

function rvit_repo_update_active_project(int $id, array $patch, array $actor): array
{
    $existing = rvit_repo_get_active_project($id);
    if ($existing === null) {
        return ['ok' => false, 'error' => 'Active project not found.'];
    }

    $allowedStatus = ['planning', 'design', 'development', 'testing', 'deployment', 'kickoff', 'in_progress', 'qa_review', 'deployed', 'on_hold', 'completed'];
    $status = in_array($patch['status'] ?? '', $allowedStatus, true) ? (string)$patch['status'] : (string)$existing['status'];
    $progress = isset($patch['progress_percent']) ? max(0, min(100, (int)$patch['progress_percent'])) : (int)$existing['progress_percent'];

    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'UPDATE active_projects
         SET title = ?, assigned_team = ?, lead_developer = ?, status = ?, progress_percent = ?,
             budget = ?, start_date = ?, target_date = ?, repository_url = ?, staging_url = ?, summary = ?, delay_reason = ?
         WHERE id = ?'
    );
    $stmt->execute([
        isset($patch['title']) ? rvit_clean_text($patch['title'], 180) : $existing['title'],
        isset($patch['assigned_team']) ? rvit_clean_text($patch['assigned_team'], 255) : $existing['assigned_team'],
        isset($patch['lead_developer']) ? rvit_clean_text($patch['lead_developer'], 120) : $existing['lead_developer'],
        $status,
        $progress,
        isset($patch['budget']) ? rvit_clean_text($patch['budget'], 100) : $existing['budget'],
        array_key_exists('start_date', $patch) ? ($patch['start_date'] ?: null) : $existing['start_date'],
        array_key_exists('target_date', $patch) ? ($patch['target_date'] ?: null) : $existing['target_date'],
        isset($patch['repository_url']) ? rvit_clean_text($patch['repository_url'], 255) : $existing['repository_url'],
        isset($patch['staging_url']) ? rvit_clean_text($patch['staging_url'], 255) : $existing['staging_url'],
        isset($patch['summary']) ? rvit_clean_text($patch['summary'], 3000) : $existing['summary'],
        array_key_exists('delay_reason', $patch) ? rvit_clean_text($patch['delay_reason'], 1000) : (string)($existing['delay_reason'] ?? ''),
        $id,
    ]);

    rvit_log_activity('ACTIVE_PROJECT_UPDATED', 'active_project', (string)$existing['project_code'], ['status' => $status, 'progress' => $progress], $actor);
    return ['ok' => true, 'record' => rvit_repo_get_active_project($id)];
}

function rvit_repo_recalculate_project_progress(int $projectId): int
{
    $pdo = rvit_db();
    $st = $pdo->prepare('SELECT COUNT(*) AS total, SUM(CASE WHEN status = "completed" THEN 1 ELSE 0 END) AS done FROM project_milestones WHERE active_project_id = ?');
    $st->execute([$projectId]);
    $row = $st->fetch();
    $total = (int)($row['total'] ?? 0);
    $done = (int)($row['done'] ?? 0);
    if ($total === 0) {
        return 0;
    }
    $pct = (int)round(($done / $total) * 100);
    // Explicitly update progress_percent only — never auto-mark a project completed based solely on %
    $pdo->prepare('UPDATE active_projects SET progress_percent = ? WHERE id = ?')->execute([$pct, $projectId]);
    return $pct;
}

function rvit_repo_save_milestone(int $projectId, array $input, array $actor): array
{
    $project = rvit_repo_get_active_project($projectId);
    if ($project === null) {
        return ['ok' => false, 'error' => 'Active project not found.'];
    }
    $pdo = rvit_db();
    $milestoneId = (int)($input['milestone_id'] ?? 0);
    $allowedStatus = ['pending', 'in_progress', 'completed', 'blocked'];

    if ($milestoneId > 0) {
        $curStmt = $pdo->prepare('SELECT * FROM project_milestones WHERE id = ? AND active_project_id = ? LIMIT 1');
        $curStmt->execute([$milestoneId, $projectId]);
        $cur = $curStmt->fetch();
        if (!$cur) {
            return ['ok' => false, 'error' => 'Milestone not found.'];
        }
        $status = in_array($input['status'] ?? '', $allowedStatus, true) ? (string)$input['status'] : (string)$cur['status'];
        $title = isset($input['title']) ? rvit_clean_text($input['title'], 180) : (string)$cur['title'];
        $phase = isset($input['phase_name']) ? rvit_clean_text($input['phase_name'], 80) : (string)$cur['phase_name'];
        $due = array_key_exists('due_date', $input) ? ($input['due_date'] ?: null) : $cur['due_date'];
        $completedAt = $status === 'completed' ? ($cur['completed_at'] ?: gmdate('Y-m-d H:i:s')) : null;

        $pdo->prepare('UPDATE project_milestones SET title = ?, phase_name = ?, due_date = ?, status = ?, completed_at = ? WHERE id = ?')
            ->execute([$title, $phase, $due, $status, $completedAt, $milestoneId]);
    } else {
        $title = rvit_clean_text($input['title'] ?? '', 180);
        if ($title === '') {
            return ['ok' => false, 'error' => 'Milestone title is required.'];
        }
        $status = in_array($input['status'] ?? '', $allowedStatus, true) ? (string)$input['status'] : 'pending';
        $maxOrder = (int)$pdo->query("SELECT COALESCE(MAX(sort_order), 0) FROM project_milestones WHERE active_project_id = {$projectId}")->fetchColumn();
        $pdo->prepare('INSERT INTO project_milestones (active_project_id, title, phase_name, due_date, status, sort_order, completed_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
            ->execute([
                $projectId,
                $title,
                rvit_clean_text($input['phase_name'] ?? 'Delivery', 80),
                !empty($input['due_date']) ? (string)$input['due_date'] : null,
                $status,
                $maxOrder + 1,
                $status === 'completed' ? gmdate('Y-m-d H:i:s') : null,
            ]);
    }

    rvit_repo_recalculate_project_progress($projectId);
    rvit_log_activity('MILESTONE_SAVED', 'active_project', (string)$project['project_code'], [], $actor);
    return ['ok' => true, 'record' => rvit_repo_get_active_project($projectId)];
}

function rvit_repo_delete_milestone(int $projectId, int $milestoneId, array $actor): array
{
    $project = rvit_repo_get_active_project($projectId);
    if ($project === null) {
        return ['ok' => false, 'error' => 'Active project not found.'];
    }
    $pdo = rvit_db();
    $pdo->prepare('DELETE FROM project_milestones WHERE id = ? AND active_project_id = ?')->execute([$milestoneId, $projectId]);
    rvit_repo_recalculate_project_progress($projectId);
    rvit_log_activity('MILESTONE_DELETED', 'active_project', (string)$project['project_code'], ['milestone_id' => $milestoneId], $actor);
    return ['ok' => true, 'record' => rvit_repo_get_active_project($projectId)];
}

function rvit_repo_add_project_update(int $projectId, string $content, string $type, array $actor, bool $clientVisible = false): array
{
    $project = rvit_repo_get_active_project($projectId);
    if ($project === null) {
        return ['ok' => false, 'error' => 'Active project not found.'];
    }
    $clean = rvit_clean_text($content, 2000);
    if ($clean === '') {
        return ['ok' => false, 'error' => 'Update message cannot be empty.'];
    }
    $allowedTypes = ['milestone', 'status', 'client_sync', 'release', 'note'];
    $uType = in_array($type, $allowedTypes, true) ? $type : 'note';

    $pdo = rvit_db();
    $pdo->prepare('INSERT INTO project_updates (active_project_id, author_admin_id, author_name, update_type, is_client_visible, content) VALUES (?, ?, ?, ?, ?, ?)')
        ->execute([$projectId, (int)$actor['id'], (string)$actor['full_name'], $uType, $clientVisible ? 1 : 0, $clean]);
    rvit_log_activity('ACTIVE_PROJECT_UPDATE_POSTED', 'active_project', (string)$project['project_code'], ['type' => $uType, 'client_visible' => $clientVisible], $actor);
    return ['ok' => true, 'record' => rvit_repo_get_active_project($projectId)];
}

function rvit_repo_toggle_attachment_confidential(int $projectId, int $attId, bool $isConfidential, array $actor): array
{
    $project = rvit_repo_get_active_project($projectId);
    if ($project === null) {
        return ['ok' => false, 'error' => 'Active project not found.'];
    }
    $pdo = rvit_db();
    $pdo->prepare('UPDATE project_attachments SET is_confidential = ? WHERE id = ? AND active_project_id = ?')
        ->execute([$isConfidential ? 1 : 0, $attId, $projectId]);
    rvit_log_activity('ATTACHMENT_VISIBILITY_UPDATED', 'active_project', (string)$project['project_code'], ['att_id' => $attId, 'is_confidential' => $isConfidential], $actor);
    return ['ok' => true, 'record' => rvit_repo_get_active_project($projectId)];
}

// ---------------------------------------------------------------------------
// Unified Clients & Leads Directory (Aggregated Across Inquiries, Requests, Active Projects)
// ---------------------------------------------------------------------------

function rvit_repo_list_clients(string $q = ''): array
{
    $pdo = rvit_db();
    $clients = [];

    $ingest = static function (array $row, string $source) use (&$clients): void {
        $email = strtolower(trim((string)($row['email'] ?? '')));
        $key = $email !== '' ? $email : strtolower(trim((string)($row['name'] ?? '') . '|' . (string)($row['phone'] ?? '')));
        if ($key === '|' || $key === '') {
            return;
        }
        if (!isset($clients[$key])) {
            $clients[$key] = [
                'name' => (string)($row['name'] ?? 'Unknown'),
                'organization' => (string)($row['organization'] ?? ''),
                'email' => (string)($row['email'] ?? ''),
                'phone' => (string)($row['phone'] ?? ''),
                'inquiriesCount' => 0,
                'requestsCount' => 0,
                'activeProjectsCount' => 0,
                'lastActivityAt' => (string)($row['created_at'] ?? ''),
            ];
        }
        if ($clients[$key]['organization'] === '' && !empty($row['organization'])) {
            $clients[$key]['organization'] = (string)$row['organization'];
        }
        if ($clients[$key]['phone'] === '' && !empty($row['phone'])) {
            $clients[$key]['phone'] = (string)$row['phone'];
        }
        if ((string)($row['created_at'] ?? '') > $clients[$key]['lastActivityAt']) {
            $clients[$key]['lastActivityAt'] = (string)$row['created_at'];
        }
        if ($source === 'inquiry') $clients[$key]['inquiriesCount']++;
        if ($source === 'request') $clients[$key]['requestsCount']++;
        if ($source === 'project') $clients[$key]['activeProjectsCount']++;
    };

    foreach ($pdo->query('SELECT full_name AS name, company_name AS organization, email, phone, created_at FROM contact_inquiries WHERE is_archived = 0')->fetchAll() as $r) {
        $ingest($r, 'inquiry');
    }
    foreach ($pdo->query('SELECT client_name AS name, organization, email, phone, created_at FROM project_requests WHERE is_archived = 0')->fetchAll() as $r) {
        $ingest($r, 'request');
    }
    foreach ($pdo->query('SELECT client_name AS name, organization, client_email AS email, client_phone AS phone, created_at FROM active_projects WHERE is_archived = 0')->fetchAll() as $r) {
        $ingest($r, 'project');
    }

    $list = array_values($clients);
    if (trim($q) !== '') {
        $needle = mb_strtolower(trim($q));
        $list = array_values(array_filter($list, static function (array $c) use ($needle): bool {
            return str_contains(mb_strtolower($c['name'] . ' ' . $c['organization'] . ' ' . $c['email'] . ' ' . $c['phone']), $needle);
        }));
    }

    usort($list, static fn(array $a, array $b): int => strcmp($b['lastActivityAt'], $a['lastActivityAt']));
    return $list;
}

function rvit_repo_update_client(array $match, array $patch, array $actor): array
{
    $origEmail = strtolower(trim((string)($match['email'] ?? '')));
    $origName = trim((string)($match['name'] ?? ''));
    $origPhone = trim((string)($match['phone'] ?? ''));
    if ($origEmail === '' && $origName === '') {
        return ['ok' => false, 'error' => 'Original client identifier is required.'];
    }

    $newName = trim((string)($patch['name'] ?? $origName));
    $newOrg = trim((string)($patch['organization'] ?? ''));
    $newEmail = strtolower(trim((string)($patch['email'] ?? $origEmail)));
    $newPhone = trim((string)($patch['phone'] ?? $origPhone));
    if ($newName === '') {
        return ['ok' => false, 'error' => 'Client name is required.'];
    }

    $pdo = rvit_db();
    $pdo->beginTransaction();
    try {
        $updatedRows = 0;
        if ($origEmail !== '') {
            $st1 = $pdo->prepare('UPDATE contact_inquiries SET full_name = ?, company_name = ?, email = ?, phone = ? WHERE LOWER(email) = ? AND is_archived = 0');
            $st1->execute([$newName, $newOrg, $newEmail, $newPhone, $origEmail]);
            $updatedRows += $st1->rowCount();

            $st2 = $pdo->prepare('UPDATE project_requests SET client_name = ?, organization = ?, email = ?, phone = ? WHERE LOWER(email) = ? AND is_archived = 0');
            $st2->execute([$newName, $newOrg, $newEmail, $newPhone, $origEmail]);
            $updatedRows += $st2->rowCount();

            $st3 = $pdo->prepare('UPDATE active_projects SET client_name = ?, organization = ?, client_email = ?, client_phone = ? WHERE LOWER(client_email) = ? AND is_archived = 0');
            $st3->execute([$newName, $newOrg, $newEmail, $newPhone, $origEmail]);
            $updatedRows += $st3->rowCount();
        } else {
            $st1 = $pdo->prepare('UPDATE contact_inquiries SET full_name = ?, company_name = ?, email = ?, phone = ? WHERE full_name = ? AND phone = ? AND is_archived = 0');
            $st1->execute([$newName, $newOrg, $newEmail, $newPhone, $origName, $origPhone]);
            $updatedRows += $st1->rowCount();

            $st2 = $pdo->prepare('UPDATE project_requests SET client_name = ?, organization = ?, email = ?, phone = ? WHERE client_name = ? AND phone = ? AND is_archived = 0');
            $st2->execute([$newName, $newOrg, $newEmail, $newPhone, $origName, $origPhone]);
            $updatedRows += $st2->rowCount();

            $st3 = $pdo->prepare('UPDATE active_projects SET client_name = ?, organization = ?, client_email = ?, client_phone = ? WHERE client_name = ? AND client_phone = ? AND is_archived = 0');
            $st3->execute([$newName, $newOrg, $newEmail, $newPhone, $origName, $origPhone]);
            $updatedRows += $st3->rowCount();
        }
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        return ['ok' => false, 'error' => 'Failed to update client record.'];
    }

    rvit_log_activity('client.updated', 'client', $newEmail !== '' ? $newEmail : $newName, [
        'name' => $newName,
        'organization' => $newOrg,
        'updatedRows' => $updatedRows,
    ], $actor);

    return ['ok' => true, 'updatedRows' => $updatedRows];
}

function rvit_repo_decline_client_projects(array $match, array $actor): array
{
    $origEmail = strtolower(trim((string)($match['email'] ?? '')));
    $origName = trim((string)($match['name'] ?? ''));
    $origPhone = trim((string)($match['phone'] ?? ''));
    if ($origEmail === '' && $origName === '') {
        return ['ok' => false, 'error' => 'Client identifier is required.'];
    }
    $pdo = rvit_db();
    $affected = 0;
    if ($origEmail !== '') {
        $s1 = $pdo->prepare('UPDATE project_requests SET status = "declined", updated_at = UTC_TIMESTAMP() WHERE LOWER(email) = ? AND is_archived = 0');
        $s1->execute([$origEmail]);
        $affected += $s1->rowCount();
        $s2 = $pdo->prepare('UPDATE active_projects SET status = "on_hold", is_archived = 1 WHERE LOWER(client_email) = ? AND is_archived = 0');
        $s2->execute([$origEmail]);
        $affected += $s2->rowCount();
    } else {
        $s1 = $pdo->prepare('UPDATE project_requests SET status = "declined", updated_at = UTC_TIMESTAMP() WHERE client_name = ? AND phone = ? AND is_archived = 0');
        $s1->execute([$origName, $origPhone]);
        $affected += $s1->rowCount();
        $s2 = $pdo->prepare('UPDATE active_projects SET status = "on_hold", is_archived = 1 WHERE client_name = ? AND client_phone = ? AND is_archived = 0');
        $s2->execute([$origName, $origPhone]);
        $affected += $s2->rowCount();
    }
    rvit_log_activity('client.projects_declined', 'client', $origEmail !== '' ? $origEmail : $origName, ['affected' => $affected], $actor);
    return ['ok' => true, 'affected' => $affected];
}

function rvit_repo_delete_client(array $match, array $actor): array
{
    $origEmail = strtolower(trim((string)($match['email'] ?? '')));
    $origName = trim((string)($match['name'] ?? ''));
    $origPhone = trim((string)($match['phone'] ?? ''));
    if ($origEmail === '' && $origName === '') {
        return ['ok' => false, 'error' => 'Client identifier is required.'];
    }
    $pdo = rvit_db();
    $pdo->beginTransaction();
    try {
        $deleted = 0;
        if ($origEmail !== '') {
            $s1 = $pdo->prepare('DELETE FROM contact_inquiries WHERE LOWER(email) = ?');
            $s1->execute([$origEmail]);
            $deleted += $s1->rowCount();
            $s2 = $pdo->prepare('DELETE FROM project_requests WHERE LOWER(email) = ?');
            $s2->execute([$origEmail]);
            $deleted += $s2->rowCount();
            $s3 = $pdo->prepare('DELETE FROM active_projects WHERE LOWER(client_email) = ?');
            $s3->execute([$origEmail]);
            $deleted += $s3->rowCount();
        } else {
            $s1 = $pdo->prepare('DELETE FROM contact_inquiries WHERE full_name = ? AND phone = ?');
            $s1->execute([$origName, $origPhone]);
            $deleted += $s1->rowCount();
            $s2 = $pdo->prepare('DELETE FROM project_requests WHERE client_name = ? AND phone = ?');
            $s2->execute([$origName, $origPhone]);
            $deleted += $s2->rowCount();
            $s3 = $pdo->prepare('DELETE FROM active_projects WHERE client_name = ? AND client_phone = ?');
            $s3->execute([$origName, $origPhone]);
            $deleted += $s3->rowCount();
        }
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        return ['ok' => false, 'error' => 'Failed to delete client records.'];
    }
    rvit_log_activity('client.deleted', 'client', $origEmail !== '' ? $origEmail : $origName, ['deleted' => $deleted], $actor);
    return ['ok' => true, 'deleted' => $deleted];
}
