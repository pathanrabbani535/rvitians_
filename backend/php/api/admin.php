<?php
declare(strict_types=1);

/**
 * Backward-Compatible Admin API Adapter (MySQL PDO-backed)
 * Preserves existing /api/rvit/admin, /api/rvit/admin/login, /logout, /stats, and export URLs.
 */

require_once dirname(__DIR__) . '/config.php';
require_once dirname(__DIR__) . '/includes/repository.php';

send_security_headers();

$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH) ?: '';
$actionParam = strtolower(trim((string)($_GET['action'] ?? '')));

if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($actionParam === 'login' || str_ends_with($uriPath, '/login'))) {
    $data = rvit_read_json_input();
    if (!verify_csrf($data['csrf_token'] ?? null)) {
        rvit_json_response(['ok' => false, 'error' => 'Invalid CSRF security token.'], 403);
    }
    $identifier = trim((string)($data['identifier'] ?? $data['email'] ?? env_val('RVIT_ADMIN_EMAIL', 'admin@rvitians.com')));
    $pass = trim((string)($data['password'] ?? ($data['passcode'] ?? '')));
    $res = rvit_auth_login($identifier, $pass);
    rvit_json_response($res, $res['ok'] ? 200 : (int)($res['status'] ?? 401));
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($actionParam === 'logout' || str_ends_with($uriPath, '/logout'))) {
    $data = rvit_read_json_input();
    if (!verify_csrf($data['csrf_token'] ?? null)) {
        rvit_json_response(['ok' => false, 'error' => 'Invalid CSRF security token.'], 403);
    }
    rvit_auth_logout();
    rvit_json_response(['ok' => true, 'csrf_token' => csrf_token()]);
}

$devKeyHeader = (string)($_SERVER['HTTP_X_RVIT_DEV_KEY'] ?? '');
$usedDevKey = $devKeyHeader !== '' && verify_dev_api_key($devKeyHeader);
$user = rvit_auth_current_user();

if (!$usedDevKey && $user === null) {
    rvit_json_response(['ok' => false, 'error' => 'Admin authentication required.'], 401);
}

$actor = $user ?? ['id' => null, 'full_name' => 'Developer API Key', 'role' => 'developer'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $view = strtolower(trim((string)($_GET['view'] ?? 'all')));
    if ($view === 'export') {
        $dataset = strtolower(trim((string)($_GET['dataset'] ?? 'requests')));
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="rvitians-' . $dataset . '-' . gmdate('Ymd') . '.csv"');
        echo rvit_repo_export_csv($dataset);
        exit;
    }

    $overview = rvit_repo_dashboard_overview();
    $posture = rvit_repo_system_posture();
    if ($view === 'stats') {
        rvit_json_response(['ok' => true, 'stats' => array_merge($overview['kpis'], $posture)]);
    }

    rvit_json_response([
        'ok' => true,
        'csrf_token' => csrf_token(),
        'stats' => array_merge($overview['kpis'], $posture),
        'requests' => rvit_repo_list_requests(),
        'inquiries' => rvit_repo_list_inquiries(),
        'careers' => rvit_repo_list_careers(),
    ]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = rvit_read_json_input();
    if (!$usedDevKey && !verify_csrf($data['csrf_token'] ?? null)) {
        rvit_json_response(['ok' => false, 'error' => 'Invalid CSRF security token.'], 403);
    }

    $op = strtolower(trim((string)($data['operation'] ?? '')));
    $refId = trim((string)($data['referenceId'] ?? ''));

    if ($op === 'triage') {
        $res = rvit_repo_triage_request(strtoupper($refId), (string)($data['action'] ?? ''), (string)($data['note'] ?? ''), $actor);
        rvit_json_response($res, $res['ok'] ? 200 : 422);
    }
    if ($op === 'message') {
        $res = rvit_repo_post_request_message(strtoupper($refId), 'developer', (string)($data['authorName'] ?? $actor['full_name']), (string)($data['content'] ?? ''), $actor);
        rvit_json_response($res, $res['ok'] ? 200 : 422);
    }
    if ($op === 'update_inquiry') {
        $pdo = rvit_db();
        $st = $pdo->prepare('SELECT id FROM contact_inquiries WHERE reference_id = ? LIMIT 1');
        $st->execute([$refId]);
        $id = (int)$st->fetchColumn();
        $res = rvit_repo_update_inquiry($id, ['status' => $data['status'] ?? null, 'note' => $data['internalNotes'] ?? null], $actor);
        rvit_json_response($res, $res['ok'] ? 200 : 422);
    }
    if ($op === 'delete_inquiry') {
        $pdo = rvit_db();
        $st = $pdo->prepare('SELECT id FROM contact_inquiries WHERE reference_id = ? LIMIT 1');
        $st->execute([$refId]);
        $id = (int)$st->fetchColumn();
        $res = rvit_repo_archive_inquiry($id, true, $actor);
        rvit_json_response($res, $res['ok'] ? 200 : 404);
    }
    if ($op === 'delete_career') {
        $pdo = rvit_db();
        $st = $pdo->prepare('SELECT id FROM career_applications WHERE reference_id = ? LIMIT 1');
        $st->execute([$refId]);
        $id = (int)$st->fetchColumn();
        $res = rvit_repo_archive_career($id, true, $actor);
        rvit_json_response($res, $res['ok'] ? 200 : 404);
    }

    rvit_json_response(['ok' => false, 'error' => 'Unsupported admin operation.'], 400);
}

rvit_json_response(['ok' => false, 'error' => 'Method not allowed.'], 405);
