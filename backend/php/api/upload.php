<?php
declare(strict_types=1);

/**
 * RVITians Command Center — Secure File Upload & Authenticated Streaming Endpoint
 *
 * POST (multipart/form-data):
 *   - scope=talksy   (public with CSRF, respects Talksy upload settings)
 *   - scope=career   (public with CSRF, resume upload)
 *   - scope=portfolio (admin portfolio.manage, images only)
 *   - scope=active_project (admin active_projects.manage, attaches to active_project_id)
 *
 * GET:
 *   - ?download=<attachment_id> (admin authenticated streaming download)
 *   - ?portfolio_image=<stored_name> (safe image streaming for CMS-uploaded portfolio thumbnails)
 */

require_once dirname(__DIR__) . '/config.php';
require_once dirname(__DIR__) . '/includes/repository.php';

send_security_headers();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    // Public safe image serving for CMS-uploaded portfolio or brand assets (under uploads/portfolio/ or uploads/brand/)
    if (!empty($_GET['portfolio_image']) || !empty($_GET['brand_image'])) {
        $isBrand = !empty($_GET['brand_image']);
        $expectedPrefix = $isBrand ? 'brand/' : 'portfolio/';
        $expectedSub = $isBrand ? 'brand' : 'portfolio';
        $rawParam = (string)($isBrand ? $_GET['brand_image'] : $_GET['portfolio_image']);
        $rel = ltrim(str_replace(['..', '\\'], '', $rawParam), '/');
        if (!str_starts_with($rel, $expectedPrefix)) {
            http_response_code(403);
            exit;
        }
        $fullPath = realpath(UPLOADS_DIR . '/' . $rel);
        $baseReal = realpath(UPLOADS_DIR . '/' . $expectedSub);
        if ($fullPath === false || $baseReal === false || !str_starts_with($fullPath, $baseReal) || !is_file($fullPath)) {
            http_response_code(404);
            exit;
        }
        $mime = 'application/octet-stream';
        if (function_exists('finfo_open')) {
            $fi = finfo_open(FILEINFO_MIME_TYPE);
            if ($fi !== false) {
                $m = finfo_file($fi, $fullPath);
                finfo_close($fi);
                if (is_string($m)) {
                    $mime = $m;
                }
            }
        }
        if (!isset(RVIT_ALLOWED_IMAGE_MIMES[$mime])) {
            http_response_code(403);
            exit;
        }
        header('Content-Type: ' . $mime);
        header('Cache-Control: public, max-age=86400');
        readfile($fullPath);
        exit;
    }

    // Authenticated attachment download
    $attId = (int)($_GET['download'] ?? 0);
    $user = rvit_auth_current_user();
    if ($user === null) {
        rvit_json_response(['ok' => false, 'error' => 'Admin authentication required to download attachments.'], 401);
    }
    if ($attId <= 0) {
        rvit_json_response(['ok' => false, 'error' => 'Invalid attachment ID.'], 400);
    }

    $pdo = rvit_db();
    $stmt = $pdo->prepare('SELECT * FROM project_attachments WHERE id = ? LIMIT 1');
    $stmt->execute([$attId]);
    $att = $stmt->fetch();
    if (!$att || empty($att['stored_name'])) {
        rvit_json_response(['ok' => false, 'error' => 'Attachment file not found on server.'], 404);
    }

    $fullPath = realpath(UPLOADS_DIR . '/' . ltrim((string)$att['stored_name'], '/'));
    $baseReal = realpath(UPLOADS_DIR);
    if ($fullPath === false || $baseReal === false || !str_starts_with($fullPath, $baseReal) || !is_file($fullPath)) {
        rvit_json_response(['ok' => false, 'error' => 'Stored attachment file is missing.'], 404);
    }

    rvit_log_activity('ATTACHMENT_DOWNLOADED', 'attachment', (string)$attId, ['name' => $att['original_name']], $user);
    header('Content-Type: ' . ((string)$att['mime_type'] ?: 'application/octet-stream'));
    header('Content-Disposition: attachment; filename="' . str_replace('"', '', (string)$att['original_name']) . '"');
    header('Content-Length: ' . (string)filesize($fullPath));
    readfile($fullPath);
    exit;
}

if ($method !== 'POST') {
    rvit_json_response(['ok' => false, 'error' => 'Method not allowed.'], 405);
}

$csrf = (string)($_POST['csrf_token'] ?? '');
if (!verify_csrf($csrf)) {
    rvit_json_response(['ok' => false, 'error' => 'Invalid CSRF security token.'], 403);
}

if (empty($_FILES['file']) || !is_array($_FILES['file'])) {
    rvit_json_response(['ok' => false, 'error' => 'No file uploaded.'], 422);
}

$scope = strtolower(trim((string)($_POST['scope'] ?? 'talksy')));

try {
    if ($scope === 'portfolio') {
        $user = rvit_auth_require_api('portfolio.manage');
        $res = rvit_handle_file_upload($_FILES['file'], ['imagesOnly' => true, 'maxMb' => 5, 'subDir' => 'portfolio']);
        if (!$res['ok']) {
            rvit_json_response($res, 422);
        }
        rvit_log_activity('PORTFOLIO_IMAGE_UPLOADED', 'portfolio', $res['original_name'], [], $user);
        rvit_json_response([
            'ok' => true,
            'imageUrl' => 'api/upload.php?portfolio_image=' . rawurlencode($res['stored_name']),
            'file' => $res,
        ], 201);
    }

    if ($scope === 'brand') {
        $user = rvit_auth_require_api('company.manage');
        $res = rvit_handle_file_upload($_FILES['file'], ['imagesOnly' => true, 'maxMb' => 3, 'subDir' => 'brand']);
        if (!$res['ok']) {
            rvit_json_response($res, 422);
        }
        rvit_log_activity('BRAND_ASSET_UPLOADED', 'company_settings', $res['original_name'], [], $user);
        rvit_json_response([
            'ok' => true,
            'imageUrl' => 'api/upload.php?brand_image=' . rawurlencode($res['stored_name']),
            'file' => $res,
        ], 201);
    }

    if ($scope === 'active_project') {
        $user = rvit_auth_require_api('active_projects.manage');
        $projectId = (int)($_POST['active_project_id'] ?? 0);
        if ($projectId <= 0) {
            rvit_json_response(['ok' => false, 'error' => 'Active project ID is required.'], 422);
        }
        $res = rvit_handle_file_upload($_FILES['file'], ['imagesOnly' => false, 'maxMb' => 15, 'subDir' => 'projects']);
        if (!$res['ok']) {
            rvit_json_response($res, 422);
        }
        $isConfidential = !isset($_POST['is_confidential']) || $_POST['is_confidential'] !== '0';
        $attId = rvit_save_attachment_record($res, [
            'active_project_id' => $projectId,
            'uploaded_by_role' => 'admin',
            'uploaded_by_name' => $user['full_name'],
            'is_confidential' => $isConfidential,
        ]);
        rvit_log_activity('ACTIVE_PROJECT_FILE_UPLOADED', 'active_project', (string)$projectId, ['file' => $res['original_name']], $user);
        rvit_json_response(['ok' => true, 'attachmentId' => $attId, 'file' => $res], 201);
    }

    if ($scope === 'career') {
        $res = rvit_handle_file_upload($_FILES['file'], ['imagesOnly' => false, 'maxMb' => 8, 'subDir' => 'resumes']);
        if (!$res['ok']) {
            rvit_json_response($res, 422);
        }
        $attId = rvit_save_attachment_record($res, [
            'uploaded_by_role' => 'candidate',
            'uploaded_by_name' => rvit_clean_text($_POST['uploaderName'] ?? 'Candidate', 120),
        ]);
        rvit_json_response(['ok' => true, 'attachmentId' => $attId, 'file' => $res], 201);
    }

    // Default: Talksy AI brief attachment
    $talksy = rvit_repo_get_talksy_config();
    if (empty($talksy['enable_file_uploads'])) {
        rvit_json_response(['ok' => false, 'error' => 'File attachments are currently paused by the RVITians team.'], 403);
    }
    $maxMb = (int)($talksy['max_attachment_mb'] ?? 10);
    $res = rvit_handle_file_upload($_FILES['file'], ['imagesOnly' => false, 'maxMb' => $maxMb, 'subDir' => 'briefs']);
    if (!$res['ok']) {
        rvit_json_response($res, 422);
    }
    $attId = rvit_save_attachment_record($res, [
        'uploaded_by_role' => 'client',
        'uploaded_by_name' => rvit_clean_text($_POST['uploaderName'] ?? 'Client', 120),
    ]);
    rvit_json_response([
        'ok' => true,
        'attachmentId' => $attId,
        'name' => $res['original_name'],
        'size' => $res['file_size'],
        'type' => $res['mime_type'],
    ], 201);
} catch (Throwable $e) {
    rvit_json_response(['ok' => false, 'error' => 'Upload service unavailable. Verify database migration and upload folder permissions.'], 500);
}
