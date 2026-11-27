<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/config.php';
require_once dirname(__DIR__) . '/includes/repository.php';

send_security_headers();

$clientIp = rvit_client_ip();
$rate = rvit_check_rate_limit('dev_api_' . $clientIp, 90, 60);
header('X-RateLimit-Limit: ' . $rate['limit']);
header('X-RateLimit-Remaining: ' . $rate['remaining']);
if (!$rate['allowed']) {
    rvit_json_response(['ok' => false, 'error' => 'Rate limit exceeded. Try again shortly.'], 429);
}

$devKeyHeader = (string)($_SERVER['HTTP_X_RVIT_DEV_KEY'] ?? '');
$usedDevKey = $devKeyHeader !== '' && verify_dev_api_key($devKeyHeader);
$user = rvit_auth_current_user();

if (!$usedDevKey && $user === null) {
    rvit_json_response(['ok' => false, 'error' => 'Valid X-RVIT-Dev-Key header or Admin session required.'], 401);
}
if (!$usedDevKey && !rvit_user_can($user, 'requests.manage')) {
    rvit_json_response(['ok' => false, 'error' => 'Insufficient permissions for developer triage API.'], 403);
}

$actor = $user ?? ['id' => null, 'full_name' => 'RVIT Developer API Key', 'role' => 'developer'];

$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH) ?: '';
$pathRef = '';
if (preg_match('#/api/rvit/developer/requests/(RVIT-\d{4}-\d{5})#i', $uriPath, $m)) {
    $pathRef = strtoupper($m[1]);
}

try {
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
        $ref = strtoupper(trim((string)($_GET['ref'] ?? $pathRef)));
        if ($ref !== '') {
            $record = rvit_repo_get_request_by_ref($ref, false);
            if ($record === null) {
                rvit_json_response(['ok' => false, 'error' => 'Project request not found.'], 404);
            }
            rvit_json_response(['ok' => true, 'request' => $record]);
        }

        $requests = rvit_repo_list_requests([
            'status' => $_GET['status'] ?? '',
            'q' => $_GET['q'] ?? '',
        ]);
        rvit_json_response(['ok' => true, 'count' => count($requests), 'requests' => $requests]);
    }

    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
        $data = rvit_read_json_input();
        if (!$usedDevKey && !verify_csrf($data['csrf_token'] ?? null)) {
            rvit_json_response(['ok' => false, 'error' => 'Invalid CSRF security token.'], 403);
        }

        $refId = strtoupper(trim((string)($data['referenceId'] ?? $pathRef)));
        $op = strtolower(trim((string)($data['operation'] ?? '')));

        if ($op === 'message' || str_ends_with($uriPath, '/message')) {
            $res = rvit_repo_post_request_message(
                $refId,
                'developer',
                (string)($data['authorName'] ?? $actor['full_name']),
                (string)($data['content'] ?? ''),
                $actor
            );
            rvit_json_response($res, $res['ok'] ? 200 : 422);
        }

        $action = (string)($data['action'] ?? '');
        if ($op === 'triage' || $action !== '') {
            $res = rvit_repo_triage_request($refId, $action, (string)($data['note'] ?? ''), $actor);
            rvit_json_response($res, $res['ok'] ? 200 : 422);
        }

        rvit_json_response(['ok' => false, 'error' => 'Specify triage action (ACCEPT|ASK_QUESTIONS|DECLINE) or operation=message.'], 400);
    }

    rvit_json_response(['ok' => false, 'error' => 'Method not allowed.'], 405);
} catch (Throwable) {
    rvit_json_response(['ok' => false, 'error' => 'Developer API database error.'], 500);
}
