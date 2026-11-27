<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/config.php';
require_once dirname(__DIR__) . '/includes/repository.php';

send_security_headers();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    if ($method === 'GET') {
        $refId = strtoupper(trim((string)($_GET['referenceId'] ?? '')));
        $token = $_SERVER['HTTP_X_RVIT_TOKEN'] ?? ($_GET['token'] ?? null);
        $authRecord = rvit_repo_get_request_by_ref($refId, true);
        if ($authRecord === null) {
            rvit_json_response(['ok' => false, 'error' => 'Project request not found.'], 404);
        }
        if (!is_admin_authenticated() && !rvit_verify_client_token($authRecord, is_string($token) ? $token : null)) {
            rvit_json_response(['ok' => false, 'error' => 'Valid tracking token is required for full thread access.'], 401);
        }
        $safeRecord = rvit_repo_get_client_tracking_bundle($refId);
        if ($safeRecord === null) {
            rvit_json_response(['ok' => false, 'error' => 'Project request not found.'], 404);
        }
        unset($safeRecord['notes'], $safeRecord['trackingTokenHash']);
        rvit_json_response(['ok' => true, 'record' => $safeRecord]);
    }

    if ($method === 'POST') {
        $data = rvit_read_json_input();
        $refId = strtoupper(trim((string)($data['referenceId'] ?? '')));
        $token = $_SERVER['HTTP_X_RVIT_TOKEN'] ?? ($data['trackingToken'] ?? null);
        $record = rvit_repo_get_request_by_ref($refId, true);
        if ($record === null) {
            rvit_json_response(['ok' => false, 'error' => 'Project request not found.'], 404);
        }
        if (!is_admin_authenticated() && !rvit_verify_client_token($record, is_string($token) ? $token : null)) {
            rvit_json_response(['ok' => false, 'error' => 'Unauthorized tracking token.'], 401);
        }
        $res = rvit_repo_post_request_message(
            $refId,
            'client',
            (string)($data['authorName'] ?? $record['clientName']),
            (string)($data['content'] ?? '')
        );
        rvit_json_response($res, $res['ok'] ? 200 : 422);
    }

    rvit_json_response(['ok' => false, 'error' => 'Method not allowed.'], 405);
} catch (Throwable) {
    rvit_json_response(['ok' => false, 'error' => 'Unable to access request thread right now.'], 500);
}
