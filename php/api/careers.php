<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/config.php';
require_once dirname(__DIR__) . '/includes/repository.php';

send_security_headers();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    rvit_json_response(['ok' => false, 'error' => 'Method not allowed.'], 405);
}

$data = rvit_read_json_input();
if (!verify_csrf($data['csrf_token'] ?? null)) {
    rvit_json_response(['ok' => false, 'error' => 'Invalid security token. Please refresh and try again.'], 403);
}

try {
    $resumeAttId = !empty($data['resumeAttachmentId']) ? (int)$data['resumeAttachmentId'] : null;
    $result = rvit_repo_create_career_application($data, $resumeAttId);
    if (!$result['ok']) {
        rvit_json_response($result, !empty($result['errors']) ? 422 : 500);
    }
    rvit_json_response($result, 201);
} catch (Throwable) {
    rvit_json_response(['ok' => false, 'error' => 'Unable to record career application right now. Please verify database setup.'], 500);
}
