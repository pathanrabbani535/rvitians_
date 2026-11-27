<?php
declare(strict_types=1);

/**
 * RVITians Unified REST API Router (PHP 8.2+ & MySQL PDO)
 * Serves all /api/* and /api/rvit/* endpoints expected by the React/Three.js frontend.
 */

require_once dirname(__DIR__) . '/config.php';
require_once dirname(__DIR__) . '/includes/repository.php';

send_security_headers();

function rvit_v2_extract_bearer(): string
{
    $auth = (string)($_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
    if ($auth === '' && function_exists('apache_request_headers')) {
        $hdrs = apache_request_headers();
        if (is_array($hdrs)) {
            foreach ($hdrs as $k => $v) {
                if (strtolower((string)$k) === 'authorization') {
                    $auth = (string)$v;
                    break;
                }
            }
        }
    }
    if (preg_match('/^Bearer\s+(.+)$/i', trim($auth), $m)) {
        return trim($m[1]);
    }
    return '';
}

function rvit_v2_current_admin(): ?array
{
    $token = rvit_v2_extract_bearer();
    if ($token !== '') {
        try {
            $pdo = rvit_db();
            $stmt = $pdo->prepare(
                'SELECT u.id, u.full_name, u.email, u.role, u.is_active, u.must_change_password
                 FROM admin_sessions s
                 INNER JOIN admin_users u ON u.id = s.admin_user_id
                 WHERE s.session_token_hash = ?
                   AND s.revoked_at IS NULL
                   AND s.expires_at > UTC_TIMESTAMP()
                   AND u.is_active = 1
                 LIMIT 1'
            );
            $stmt->execute([hash('sha256', $token)]);
            $row = $stmt->fetch();
            if ($row) {
                return [
                    'id' => (int)$row['id'],
                    'full_name' => (string)$row['full_name'],
                    'email' => (string)$row['email'],
                    'role' => (string)$row['role'],
                    'role_label' => rvit_role_label((string)$row['role']),
                    'permissions' => rvit_user_permissions($row),
                    'must_change_password' => (bool)$row['must_change_password'],
                    'token' => $token,
                ];
            }
        } catch (Throwable) {
            return null;
        }
    }
    return rvit_auth_current_user();
}

function rvit_v2_require_admin(?string $permission = null): array
{
    $user = rvit_v2_current_admin();
    if ($user === null) {
        rvit_json_response(['ok' => false, 'error' => 'Authentication required.'], 401);
    }
    if ($permission !== null && !rvit_user_can($user, $permission)) {
        rvit_json_response(['ok' => false, 'error' => 'Insufficient permissions for this action.'], 403);
    }
    return $user;
}

function rvit_v2_format_user(array $u): array
{
    return [
        'id' => (string)$u['id'],
        'fullName' => (string)($u['full_name'] ?? $u['fullName'] ?? 'Admin'),
        'email' => (string)($u['email'] ?? ''),
        'role' => (string)($u['role'] ?? 'developer'),
        'authMode' => 'password',
    ];
}

function rvit_v2_require_method(string $actual, string ...$allowed): void
{
    if (!in_array($actual, $allowed, true)) {
        rvit_json_response(['ok' => false, 'error' => 'Method not allowed.'], 405);
    }
}

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$apiPath = (string)($_GET['_api_path'] ?? '');
if ($apiPath === '') {
    $uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    $basePrefix = rtrim((string)(defined('APP_BASE_PATH') ? APP_BASE_PATH : ''), '/');
    if ($basePrefix !== '' && str_starts_with($uriPath, $basePrefix)) {
        $uriPath = substr($uriPath, strlen($basePrefix)) ?: '/';
    }
    $apiPath = $uriPath;
}
$path = '/' . trim($apiPath, '/');

try {
    // -------------------------------------------------------------------------
    // 1. Health & Public Read Endpoints
    // -------------------------------------------------------------------------
    if ($path === '/api/health') {
        rvit_v2_require_method($method, 'GET');
        $dbOk = rvit_db_try() !== null;
        rvit_json_response([
            'ok' => true,
            'runtime' => 'php-' . PHP_VERSION,
            'database' => $dbOk ? 'connected' : 'unavailable',
            'timestamp' => gmdate('c'),
        ]);
    }

    if ($path === '/api/rvit/social-links') {
        rvit_v2_require_method($method, 'GET');
        $links = rvit_db_try() ? rvit_cc_format_social_links(rvit_repo_list_social_links()) : [];
        rvit_json_response(['ok' => true, 'links' => $links]);
    }

    if ($path === '/api/rvit/portfolio') {
        rvit_v2_require_method($method, 'GET');
        $portfolio = rvit_db_try() ? rvit_repo_get_portfolio_public() : [];
        rvit_json_response(['ok' => true, 'portfolio' => $portfolio]);
    }

    if ($path === '/api/rvit/vanguard') {
        rvit_v2_require_method($method, 'GET');
        $squad = rvit_db_try() ? rvit_repo_get_vanguard_squad() : null;
        rvit_json_response(['ok' => true, 'squad' => $squad]);
    }

    if ($path === '/api/rvit/talksy/status') {
        rvit_v2_require_method($method, 'GET');
        $cfg = rvit_db_try() ? rvit_cc_format_talksy(rvit_repo_get_talksy_config()) : [];
        $geminiKey = env_val('GEMINI_API_KEY');
        if ($geminiKey === 'MY_GEMINI_API_KEY') {
            $geminiKey = '';
        }
        $openRouterKey = env_val('OPENROUTER_API_KEY');
        $hasKey = ($geminiKey !== '' || $openRouterKey !== '');
        rvit_json_response([
            'ok' => true,
            'configured' => $hasKey,
            'requiredEnvVars' => ['GEMINI_API_KEY', 'OPENROUTER_API_KEY'],
            'isEnabled' => $cfg['isEnabled'] ?? true,
            'availabilityMode' => $cfg['availabilityMode'] ?? 'online',
            'statusMessage' => $cfg['statusMessage'] ?? 'Talksy AI Scoping Desk is Online',
            'acceptNewRequests' => $cfg['acceptNewRequests'] ?? true,
            'welcomePrompt' => $cfg['welcomePrompt'] ?? '',
        ]);
    }

    // -------------------------------------------------------------------------
    // 2. Public Intake & Talksy AI Endpoints
    // -------------------------------------------------------------------------
    if ($path === '/api/contact' || $path === '/api/rvit/contact') {
        rvit_v2_require_method($method, 'POST');
        $rl = rvit_check_rate_limit('contact_' . rvit_client_ip(), 20, 60);
        if (!$rl['allowed']) {
            rvit_json_response(['ok' => false, 'error' => 'Too many requests. Please wait a minute and try again.'], 429);
        }
        $data = rvit_read_json_input();
        if (!empty($data['websiteHoneypot'])) {
            rvit_json_response(['ok' => false, 'error' => 'Spam filter triggered.'], 400);
        }
        $fullName = rvit_clean_text($data['fullName'] ?? '', 120);
        $email = rvit_clean_text($data['email'] ?? '', 190);
        $phone = rvit_clean_text($data['phone'] ?? '', 40);
        $company = rvit_clean_text($data['companyName'] ?? '', 140);
        $service = rvit_clean_text($data['serviceRequired'] ?? 'Custom Software Development', 140);
        $desc = rvit_clean_text($data['projectDescription'] ?? '', 4000);

        $errors = [];
        if (mb_strlen($fullName) < 2) $errors['fullName'] = 'Please enter your full name.';
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Please enter a valid email address.';
        if (mb_strlen($desc) < 10) $errors['projectDescription'] = 'Please share a brief description of your project (at least 10 characters).';
        if ($errors !== []) {
            rvit_json_response(['ok' => false, 'errors' => $errors], 422);
        }

        $created = rvit_repo_create_inquiry([
            'fullName' => $fullName,
            'email' => $email,
            'phone' => $phone,
            'companyName' => $company,
            'serviceRequired' => $service,
            'projectDescription' => $desc,
        ]);
        rvit_json_response([
            'ok' => true,
            'referenceId' => $created['referenceId'],
            'message' => 'Your inquiry has been logged. Our engineering team will respond shortly.',
        ], 201);
    }

    if ($path === '/api/careers' || $path === '/api/rvit/careers') {
        rvit_v2_require_method($method, 'POST');
        $rl = rvit_check_rate_limit('careers_' . rvit_client_ip(), 15, 60);
        if (!$rl['allowed']) {
            rvit_json_response(['ok' => false, 'error' => 'Too many requests. Please wait a minute and try again.'], 429);
        }
        $data = rvit_read_json_input();
        if (!empty($data['websiteHoneypot'])) {
            rvit_json_response(['ok' => false, 'error' => 'Spam filter triggered.'], 400);
        }
        $fullName = rvit_clean_text($data['fullName'] ?? '', 120);
        $email = rvit_clean_text($data['email'] ?? '', 190);
        $phone = rvit_clean_text($data['phone'] ?? '', 40);
        $track = rvit_clean_text($data['track'] ?? '', 140);
        $portfolioUrl = rvit_clean_text($data['portfolioUrl'] ?? '', 255);
        $summary = rvit_clean_text($data['resumeSummary'] ?? '', 4000);

        $errors = [];
        if (mb_strlen($fullName) < 2) $errors['fullName'] = 'Please enter your full name.';
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Please enter a valid email address.';
        if (mb_strlen($summary) < 10) $errors['resumeSummary'] = 'Please share your experience summary (at least 10 characters).';
        if ($errors !== []) {
            rvit_json_response(['ok' => false, 'errors' => $errors], 422);
        }

        $created = rvit_repo_create_career_application([
            'fullName' => $fullName,
            'email' => $email,
            'phone' => $phone,
            'track' => $track,
            'portfolioUrl' => $portfolioUrl,
            'resumeSummary' => $summary,
        ]);
        rvit_json_response([
            'ok' => true,
            'referenceId' => $created['referenceId'],
            'message' => 'Application received! Our hiring team will review your profile.',
        ], 201);
    }

    if ($path === '/api/rvit/chat') {
        rvit_v2_require_method($method, 'POST');
        $rl = rvit_check_rate_limit('chat_' . rvit_client_ip(), 45, 60);
        if (!$rl['allowed']) {
            rvit_json_response(['ok' => false, 'error' => 'Rate limit exceeded. Please pause briefly before sending another message.'], 429);
        }

        $data = rvit_read_json_input();
        $pdo = rvit_db_try();
        if ($pdo !== null) {
            $talksy = rvit_repo_get_talksy_config();
            if (($talksy['availability_status'] ?? 'ready') === 'maintenance') {
                rvit_json_response([
                    'ok' => false,
                    'error' => ($talksy['status_notice'] ?? '') ?: 'Talksy AI is currently in maintenance mode.',
                ], 503);
            }
        }
        $message = rvit_clean_text($data['message'] ?? '', 1500);
        if ($message === '') {
            rvit_json_response(['ok' => false, 'error' => 'Message cannot be empty.'], 422);
        }

        $openRouterKey = env_val('OPENROUTER_API_KEY');
        $geminiKey = env_val('GEMINI_API_KEY');
        if ($geminiKey === 'MY_GEMINI_API_KEY') {
            $geminiKey = '';
        }

        $draft = rvit_sanitize_draft(is_array($data['draft'] ?? null) ? $data['draft'] : []);
        $scoped = rvit_scope_turn($message, $draft);
        $reply = $scoped['reply'];
        $updatedDraft = $scoped['draft'];
        $engineMode = 'heuristic';

        $history = [];
        if (is_array($data['history'] ?? null)) {
            foreach (array_slice($data['history'], -10) as $turn) {
                if (is_array($turn) && !empty($turn['content'])) {
                    $role = (($turn['role'] ?? 'user') === 'assistant') ? 'assistant' : 'user';
                    $history[] = ['role' => $role, 'content' => rvit_clean_text($turn['content'], 800)];
                }
            }
        }

        if (!$scoped['guardrailTriggered'] && function_exists('curl_init') && ($openRouterKey !== '' || $geminiKey !== '')) {
            $systemPrompt = 'You are Talksy AI, RVITians warm project scoping specialist. Reply in 1-3 clear, friendly sentences in everyday English. Never invent developer headcount, fixed pricing, or guaranteed deadlines. Known brief: clientName=' . $updatedDraft['clientName'] . ', organization=' . $updatedDraft['organization'] . ', service=' . $updatedDraft['recommendedService'] . ', projectGoal=' . $updatedDraft['projectGoal'] . ', email=' . $updatedDraft['email'] . ', phone=' . $updatedDraft['phone'];

            if ($openRouterKey !== '') {
                $msgs = [['role' => 'system', 'content' => $systemPrompt]];
                foreach ($history as $h) {
                    $msgs[] = $h;
                }
                $msgs[] = ['role' => 'user', 'content' => $message];
                $ch = curl_init('https://openrouter.ai/api/v1/chat/completions');
                if ($ch !== false) {
                    curl_setopt_array($ch, [
                        CURLOPT_RETURNTRANSFER => true,
                        CURLOPT_POST => true,
                        CURLOPT_CONNECTTIMEOUT => 5,
                        CURLOPT_TIMEOUT => 12,
                        CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'Authorization: Bearer ' . $openRouterKey],
                        CURLOPT_POSTFIELDS => json_encode([
                            'model' => env_val('OPENROUTER_MODEL', 'openai/gpt-4o-mini'),
                            'messages' => $msgs,
                        ]),
                    ]);
                    $rawResp = curl_exec($ch);
                    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
                    curl_close($ch);
                    if ($status >= 200 && $status < 300 && is_string($rawResp)) {
                        $decoded = json_decode($rawResp, true);
                        $cleaned = rvit_clean_assistant_reply($decoded['choices'][0]['message']['content'] ?? null);
                        if ($cleaned !== null) {
                            $reply = $cleaned;
                            $engineMode = 'gemini';
                        }
                    }
                }
            } elseif ($geminiKey !== '') {
                $contents = [];
                foreach ($history as $h) {
                    $contents[] = ['role' => $h['role'] === 'assistant' ? 'model' : 'user', 'parts' => [['text' => $h['content']]]];
                }
                $contents[] = ['role' => 'user', 'parts' => [['text' => $message]]];
                $ch = curl_init('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' . rawurlencode($geminiKey));
                if ($ch !== false) {
                    curl_setopt_array($ch, [
                        CURLOPT_RETURNTRANSFER => true,
                        CURLOPT_POST => true,
                        CURLOPT_CONNECTTIMEOUT => 5,
                        CURLOPT_TIMEOUT => 12,
                        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
                        CURLOPT_POSTFIELDS => json_encode([
                            'systemInstruction' => ['parts' => [['text' => $systemPrompt]]],
                            'contents' => $contents,
                        ]),
                    ]);
                    $rawResp = curl_exec($ch);
                    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
                    curl_close($ch);
                    if ($status >= 200 && $status < 300 && is_string($rawResp)) {
                        $decoded = json_decode($rawResp, true);
                        $cleaned = rvit_clean_assistant_reply($decoded['candidates'][0]['content']['parts'][0]['text'] ?? null);
                        if ($cleaned !== null) {
                            $reply = $cleaned;
                            $engineMode = 'gemini';
                        }
                    }
                }
            }
        }

        $readyToSubmit = $updatedDraft['clientName'] !== ''
            && $updatedDraft['projectGoal'] !== ''
            && ($updatedDraft['email'] !== '' || $updatedDraft['phone'] !== '');

        rvit_json_response([
            'ok' => true,
            'reply' => $reply,
            'draft' => $updatedDraft,
            'readyToSubmit' => $readyToSubmit,
            'guardrailTriggered' => $scoped['guardrailTriggered'],
            'suggestedReplies' => $scoped['suggestedReplies'] ?? [],
            'engineMode' => $engineMode,
            'aiConfigured' => ($openRouterKey !== '' || $geminiKey !== ''),
        ]);
    }

    if ($path === '/api/rvit/submit') {
        rvit_v2_require_method($method, 'POST');
        $rl = rvit_check_rate_limit('submit_' . rvit_client_ip(), 15, 60);
        if (!$rl['allowed']) {
            rvit_json_response(['ok' => false, 'error' => 'Too many submissions. Please wait briefly.'], 429);
        }
        $data = rvit_read_json_input();
        $draft = rvit_sanitize_draft(is_array($data['draft'] ?? null) ? $data['draft'] : []);
        $validation = rvit_validate_submission($draft);
        if (!$validation['valid']) {
            rvit_json_response(['ok' => false, 'errors' => $validation['errors'], 'error' => 'Please complete all required project brief fields.'], 422);
        }
        $created = rvit_repo_create_project_request($validation['draft']);
        if (empty($created['ok'])) {
            rvit_json_response(['ok' => false, 'errors' => $created['errors'] ?? [], 'error' => $created['error'] ?? 'Submission failed.'], 422);
        }
        rvit_json_response([
            'ok' => true,
            'referenceId' => $created['referenceId'],
            'sessionToken' => $created['sessionToken'],
            'record' => rvit_cc_format_request($created['record']),
        ], 201);
    }

    if ($path === '/api/rvit/request/status' || $path === '/api/rvit/request/messages') {
        rvit_v2_require_method($method, 'GET');
        $ref = strtoupper(trim((string)($_GET['referenceId'] ?? '')));
        $token = trim((string)($_SERVER['HTTP_X_RVIT_TOKEN'] ?? $_GET['token'] ?? ''));
        if ($ref === '' || $token === '') {
            rvit_json_response(['ok' => false, 'error' => 'Reference ID and tracking token are required.'], 422);
        }
        $rec = rvit_repo_get_request_by_ref($ref, true);
        if ($rec === null || !hash_equals((string)($rec['trackingTokenHash'] ?? ''), hash('sha256', $token))) {
            rvit_json_response(['ok' => false, 'error' => 'Invalid reference ID or tracking token.'], 403);
        }
        unset($rec['trackingTokenHash']);
        $formatted = rvit_cc_format_request($rec);
        rvit_json_response(['ok' => true, 'record' => $formatted, 'messages' => $formatted['messages']]);
    }

    if ($path === '/api/rvit/request/message') {
        rvit_v2_require_method($method, 'POST');
        $data = rvit_read_json_input();
        $ref = strtoupper(trim((string)($data['referenceId'] ?? '')));
        $token = trim((string)($_SERVER['HTTP_X_RVIT_TOKEN'] ?? $data['token'] ?? ''));
        $content = rvit_clean_text($data['content'] ?? '', 2000);
        if ($ref === '' || $token === '' || $content === '') {
            rvit_json_response(['ok' => false, 'error' => 'Reference ID, token, and message are required.'], 422);
        }
        $rec = rvit_repo_get_request_by_ref($ref, true);
        if ($rec === null || !hash_equals((string)($rec['trackingTokenHash'] ?? ''), hash('sha256', $token))) {
            rvit_json_response(['ok' => false, 'error' => 'Invalid reference ID or tracking token.'], 403);
        }
        $posted = rvit_repo_post_request_message($ref, 'client', rvit_clean_text($data['authorName'] ?? $rec['clientName'], 120), $content);
        if (empty($posted['ok'])) {
            rvit_json_response($posted, 422);
        }
        $updated = $posted['record'];
        unset($updated['trackingTokenHash']);
        rvit_json_response(['ok' => true, 'record' => rvit_cc_format_request($updated)]);
    }

    // -------------------------------------------------------------------------
    // 3. Admin Authentication Endpoints
    // -------------------------------------------------------------------------
    if ($path === '/api/rvit/admin/verify') {
        rvit_v2_require_method($method, 'GET');
        $user = rvit_v2_current_admin();
        if ($user === null) {
            rvit_json_response(['ok' => false, 'authenticated' => false, 'error' => 'Not authenticated.'], 401);
        }
        rvit_json_response(['ok' => true, 'authenticated' => true, 'user' => rvit_v2_format_user($user)]);
    }

    if ($path === '/api/rvit/admin/login') {
        rvit_v2_require_method($method, 'POST');
        $data = rvit_read_json_input();
        $email = strtolower(trim((string)($data['email'] ?? '')));
        $password = (string)($data['password'] ?? '');

        if (!empty($data['previewSession']) && $password === '') {
            rvit_json_response(['ok' => false, 'error' => 'Password authentication is required.'], 401);
        }

        if ($email === '' && $password !== '') {
            $pdo = rvit_db();
            $row = $pdo->query("SELECT email FROM admin_users WHERE role = 'super_admin' AND is_active = 1 ORDER BY id ASC LIMIT 1")->fetch();
            if ($row) {
                $email = (string)$row['email'];
            }
        }

        $res = rvit_auth_login($email, $password);
        if (empty($res['ok'])) {
            rvit_json_response($res, (int)($res['status'] ?? 401));
        }

        rvit_json_response([
            'ok' => true,
            'token' => (string)($_SESSION['rvit_admin_session_token'] ?? ''),
            'user' => rvit_v2_format_user($res['user']),
            'csrf_token' => $res['csrf_token'] ?? csrf_token(),
        ]);
    }

    if ($path === '/api/rvit/admin/logout') {
        rvit_v2_require_method($method, 'POST');
        $token = rvit_v2_extract_bearer();
        if ($token !== '') {
            try {
                rvit_db()->prepare('UPDATE admin_sessions SET revoked_at = UTC_TIMESTAMP() WHERE session_token_hash = ?')
                    ->execute([hash('sha256', $token)]);
            } catch (Throwable) {}
        }
        rvit_auth_logout();
        rvit_json_response(['ok' => true]);
    }

    // -------------------------------------------------------------------------
    // 4. Developer / Social / Triage Endpoints
    // -------------------------------------------------------------------------
    if ($path === '/api/rvit/developer/social-links') {
        rvit_v2_require_method($method, 'GET', 'PUT');
        $user = rvit_v2_require_admin('social.manage');
        if ($method === 'GET') {
            rvit_json_response(['ok' => true, 'links' => rvit_cc_format_social_links(rvit_repo_list_social_links())]);
        }
        $data = rvit_read_json_input();
        $incoming = is_array($data['links'] ?? null) ? $data['links'] : [];
        $existingRows = rvit_repo_list_social_links(false);
        $byPlatform = [];
        foreach ($existingRows as $r) {
            $byPlatform[strtolower((string)$r['platform_key'])] = $r;
        }
        $pdo = rvit_db();
        $toSave = [];
        foreach ($incoming as $idx => $item) {
            $key = strtolower(trim((string)($item['id'] ?? $item['platform'] ?? '')));
            if ($key === '') continue;
            $url = rvit_clean_text($item['url'] ?? '', 255);
            if ($url !== '' && !preg_match('#^https?://#i', $url)) {
                rvit_json_response(['ok' => false, 'error' => "Social URL for {$key} must start with https:// or http://."], 422);
            }
            $label = rvit_clean_text($item['label'] ?? ucfirst($key), 80);
            $enabled = !empty($item['enabled']);
            if (isset($byPlatform[$key])) {
                $toSave[] = [
                    'id' => (int)$byPlatform[$key]['id'],
                    'label' => $label,
                    'url' => $url,
                    'is_active' => $enabled ? 1 : 0,
                    'show_in_floating' => 1,
                    'show_in_footer' => 1,
                    'sort_order' => $idx + 1,
                ];
            } else {
                $pdo->prepare('INSERT INTO social_links (platform_key, label, url, is_active, show_in_floating, show_in_footer, sort_order) VALUES (?, ?, ?, ?, 1, 1, ?)')
                    ->execute([$key, $label, $url, $enabled ? 1 : 0, $idx + 1]);
            }
        }
        if ($toSave !== []) {
            $res = rvit_repo_save_social_links($toSave, $user);
            if (empty($res['ok'])) {
                rvit_json_response($res, 422);
            }
        }
        rvit_json_response(['ok' => true, 'links' => rvit_cc_format_social_links(rvit_repo_list_social_links(false))]);
    }

    if ($path === '/api/rvit/developer/requests') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('requests.manage');
        $rows = array_map('rvit_cc_format_request', rvit_repo_list_requests([]));
        rvit_json_response(['ok' => true, 'requests' => $rows]);
    }

    if ($path === '/api/rvit/developer/inquiries') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('inquiries.manage');
        $rows = array_map('rvit_cc_format_inquiry', rvit_repo_list_inquiries([]));
        rvit_json_response(['ok' => true, 'inquiries' => $rows]);
    }

    if (preg_match('#^/api/rvit/developer/requests/([^/]+)/(action|message)$#', $path, $m)) {
        rvit_v2_require_method($method, 'POST');
        $user = rvit_v2_require_admin('requests.manage');
        $ref = urldecode($m[1]);
        $sub = $m[2];
        $data = rvit_read_json_input();
        if ($sub === 'action') {
            $action = strtoupper(trim((string)($data['action'] ?? 'ACCEPT')));
            $note = rvit_clean_text($data['note'] ?? '', 2000);
            $res = rvit_repo_triage_request($ref, $action, $note, $user);
            if (empty($res['ok'])) {
                rvit_json_response($res, 422);
            }
            $rec = $res['record'];
            unset($rec['trackingTokenHash']);
            rvit_json_response(['ok' => true, 'record' => rvit_cc_format_request($rec)]);
        }
        if ($sub === 'message') {
            $content = rvit_clean_text($data['content'] ?? '', 2000);
            $author = rvit_clean_text($data['authorName'] ?? $user['full_name'], 120);
            $res = rvit_repo_post_request_message($ref, 'developer', $author, $content, $user);
            if (empty($res['ok'])) {
                rvit_json_response($res, 422);
            }
            $rec = $res['record'];
            unset($rec['trackingTokenHash']);
            rvit_json_response(['ok' => true, 'record' => rvit_cc_format_request($rec)]);
        }
    }

    // -------------------------------------------------------------------------
    // 5. Command Center (/api/rvit/cc/*)
    // -------------------------------------------------------------------------
    if ($path === '/api/rvit/cc/bootstrap') {
        rvit_v2_require_method($method, 'GET');
        $user = rvit_v2_require_admin('dashboard.view');
        $overview = rvit_cc_overview('30d');
        $notif = rvit_repo_list_notifications(false, 40);
        rvit_json_response([
            'ok' => true,
            'overview' => $overview,
            'counts' => $overview['kpis'],
            'notifications' => rvit_cc_format_notifications($notif['items'] ?? []),
            'unreadCount' => (int)($notif['unreadCount'] ?? 0),
            'currentUser' => rvit_v2_format_user($user),
            'socialLinks' => rvit_cc_format_social_links(rvit_repo_list_social_links()),
        ]);
    }

    if ($path === '/api/rvit/cc/overview') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('dashboard.view');
        $range = (string)($_GET['range'] ?? '30d');
        rvit_json_response(['ok' => true, 'overview' => rvit_cc_overview($range)]);
    }

    if ($path === '/api/rvit/cc/search') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('dashboard.view');
        rvit_json_response(['ok' => true, 'results' => rvit_cc_search((string)($_GET['q'] ?? ''))]);
    }

    if ($path === '/api/rvit/cc/notifications/read') {
        rvit_v2_require_method($method, 'POST');
        rvit_v2_require_admin('dashboard.view');
        $data = rvit_read_json_input();
        if (!empty($data['all']) || empty($data['id'])) {
            $notif = rvit_repo_mark_all_notifications_read();
        } else {
            $notif = rvit_repo_mark_notification_read((int)$data['id']);
        }
        rvit_json_response([
            'ok' => true,
            'notifications' => rvit_cc_format_notifications($notif['items'] ?? []),
            'unreadCount' => (int)($notif['unreadCount'] ?? 0),
        ]);
    }

    // Inquiries CRM
    if ($path === '/api/rvit/cc/inquiries') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('inquiries.manage');
        $paged = rvit_repo_list_inquiries_paged([
            'status' => $_GET['status'] ?? '',
            'priority' => $_GET['priority'] ?? '',
            'q' => $_GET['q'] ?? '',
            'archived' => !empty($_GET['archived']),
            'page' => $_GET['page'] ?? 1,
            'per_page' => $_GET['perPage'] ?? $_GET['per_page'] ?? 25,
        ]);
        rvit_json_response([
            'ok' => true,
            'items' => array_map('rvit_cc_format_inquiry', $paged['items'] ?? []),
            'total' => (int)($paged['total'] ?? 0),
            'totalPages' => (int)($paged['total_pages'] ?? 1),
        ]);
    }

    if ($path === '/api/rvit/cc/inquiries/export') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('exports.run');
        $csv = rvit_repo_export_csv('inquiries');
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="rvitians-inquiries.csv"');
        echo $csv;
        exit;
    }

    if (preg_match('#^/api/rvit/cc/inquiries/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH', 'DELETE');
        $user = rvit_v2_require_admin('inquiries.manage');
        $ref = urldecode($m[1]);
        $pdo = rvit_db();
        $st = $pdo->prepare('SELECT id FROM contact_inquiries WHERE reference_id = ? OR id = ? LIMIT 1');
        $st->execute([$ref, is_numeric($ref) ? (int)$ref : 0]);
        $id = (int)$st->fetchColumn();
        if ($id <= 0) {
            rvit_json_response(['ok' => false, 'error' => 'Inquiry not found.'], 404);
        }
        if ($method === 'PATCH') {
            $data = rvit_read_json_input();
            if (!empty($data['convertToRequest'])) {
                $conv = rvit_repo_convert_inquiry_to_request($id, $user);
                if (empty($conv['ok'])) {
                    rvit_json_response($conv, 422);
                }
                $req = $conv['request'];
                unset($req['trackingTokenHash']);
                rvit_json_response(['ok' => true, 'convertedRequest' => rvit_cc_format_request($req)]);
            }
            $patch = [
                'status' => ($data['status'] ?? '') === 'accepted' ? 'in_proposal' : ($data['status'] ?? null),
                'priority' => $data['priority'] ?? null,
                'budget' => $data['budget'] ?? null,
                'note' => $data['noteBody'] ?? $data['note'] ?? '',
            ];
            $upd = rvit_repo_update_inquiry($id, $patch, $user);
            if (empty($upd['ok'])) {
                rvit_json_response($upd, 422);
            }
            rvit_json_response(['ok' => true, 'record' => rvit_cc_format_inquiry($upd['record'])]);
        }
        $hard = !empty($_GET['hard']);
        $res = $hard ? rvit_repo_delete_inquiry_permanent($id, $user) : rvit_repo_archive_inquiry($id, true, $user);
        rvit_json_response($res, !empty($res['ok']) ? 200 : 422);
    }

    // Project Requests
    if ($path === '/api/rvit/cc/requests') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('requests.manage');
        $statusFilter = trim((string)($_GET['status'] ?? ''));
        $dbStatusFilter = match ($statusFilter) {
            'submitted' => 'pending_review',
            'reviewing' => 'in_review',
            default => $statusFilter,
        };
        $rows = rvit_repo_list_requests([
            'status' => $dbStatusFilter,
            'q' => $_GET['q'] ?? '',
            'archived' => !empty($_GET['archived']),
        ]);
        rvit_json_response(['ok' => true, 'requests' => array_map('rvit_cc_format_request', $rows)]);
    }

    if (preg_match('#^/api/rvit/cc/requests/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'GET', 'PATCH');
        $user = rvit_v2_require_admin('requests.manage');
        $ref = urldecode($m[1]);
        $rec = rvit_repo_get_request_by_ref($ref, true);
        if (!$rec) {
            rvit_json_response(['ok' => false, 'error' => 'Request not found.'], 404);
        }
        if ($method === 'GET') {
            $brief = $rec['conceptualBrief'] ?? rvit_build_conceptual_brief($rec);
            unset($rec['trackingTokenHash']);
            rvit_json_response(['ok' => true, 'record' => rvit_cc_format_request($rec), 'brief' => $brief]);
        }
        $data = rvit_read_json_input();
        if (!empty($data['promoteToActive'])) {
            $prom = rvit_repo_promote_request_to_active_project((int)$rec['id'], $user);
            if (empty($prom['ok'])) {
                rvit_json_response($prom, 422);
            }
            rvit_json_response(['ok' => true, 'project' => rvit_cc_format_active_project($prom['record'])]);
        }
        $upd = rvit_repo_update_request((int)$rec['id'], $data, $user);
        if (empty($upd['ok'])) {
            rvit_json_response($upd, 422);
        }
        $updated = $upd['record'];
        unset($updated['trackingTokenHash']);
        rvit_json_response(['ok' => true, 'record' => rvit_cc_format_request($updated)]);
    }

    // Active Projects
    if ($path === '/api/rvit/cc/projects') {
        rvit_v2_require_method($method, 'GET', 'POST');
        $user = rvit_v2_require_admin('active_projects.manage');
        if ($method === 'GET') {
            $rows = array_map('rvit_cc_format_active_project', rvit_repo_list_active_projects());
            rvit_json_response(['ok' => true, 'projects' => $rows]);
        }
        $data = rvit_read_json_input();
        $res = rvit_repo_create_active_project([
            'title' => $data['title'] ?? '',
            'client_name' => $data['clientName'] ?? $data['client_name'] ?? '',
            'organization' => $data['organization'] ?? '',
            'lead_developer' => $data['leadDeveloper'] ?? $data['lead_developer'] ?? $user['full_name'],
            'budget' => $data['budget'] ?? '',
            'target_date' => $data['targetDate'] ?? $data['target_date'] ?? '',
        ], $user);
        if (empty($res['ok'])) {
            rvit_json_response($res, 422);
        }
        rvit_json_response(['ok' => true, 'project' => rvit_cc_format_active_project($res['record'])], 201);
    }

    if (preg_match('#^/api/rvit/cc/projects/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH');
        $user = rvit_v2_require_admin('active_projects.manage');
        $id = (int)$m[1];
        $data = rvit_read_json_input();
        $pdo = rvit_db();

        if (!empty($data['toggleMilestoneId'])) {
            $mId = (int)$data['toggleMilestoneId'];
            $cur = $pdo->prepare('SELECT status FROM project_milestones WHERE id = ? AND active_project_id = ? LIMIT 1');
            $cur->execute([$mId, $id]);
            $st = (string)$cur->fetchColumn();
            $next = match ($st) {
                'pending' => 'in_progress',
                'in_progress' => 'completed',
                default => 'pending',
            };
            $res = rvit_repo_save_milestone($id, ['milestone_id' => $mId, 'status' => $next], $user);
            rvit_json_response(['ok' => !empty($res['ok']), 'project' => isset($res['record']) ? rvit_cc_format_active_project($res['record']) : null]);
        }
        if (!empty($data['addMilestone']) && is_array($data['addMilestone'])) {
            $ms = $data['addMilestone'];
            $res = rvit_repo_save_milestone($id, ['title' => $ms['title'] ?? '', 'due_date' => $ms['dueDate'] ?? ''], $user);
            rvit_json_response(['ok' => !empty($res['ok']), 'project' => isset($res['record']) ? rvit_cc_format_active_project($res['record']) : null]);
        }
        if (!empty($data['addUpdate']) && is_array($data['addUpdate'])) {
            $upd = $data['addUpdate'];
            $res = rvit_repo_add_project_update($id, (string)($upd['updateText'] ?? ''), (string)($upd['updateType'] ?? 'milestone'), $user, !empty($upd['isClientVisible']));
            rvit_json_response(['ok' => !empty($res['ok']), 'project' => isset($res['record']) ? rvit_cc_format_active_project($res['record']) : null]);
        }
        if (!empty($data['toggleFileConfidentialId'])) {
            $fId = (int)$data['toggleFileConfidentialId'];
            $cur = $pdo->prepare('SELECT is_confidential FROM project_attachments WHERE id = ? AND active_project_id = ? LIMIT 1');
            $cur->execute([$fId, $id]);
            $isConf = (int)$cur->fetchColumn() === 1;
            $res = rvit_repo_toggle_attachment_confidential($id, $fId, !$isConf, $user);
            rvit_json_response(['ok' => !empty($res['ok']), 'project' => isset($res['record']) ? rvit_cc_format_active_project($res['record']) : null]);
        }
        if (!empty($data['addFile']) && is_array($data['addFile'])) {
            $f = $data['addFile'];
            $name = rvit_clean_text($f['name'] ?? 'Deliverable.pdf', 180);
            $pdo->prepare(
                'INSERT INTO project_attachments (active_project_id, original_name, stored_name, mime_type, file_size, sha256_hash, uploaded_by_role, uploaded_by_name, is_confidential)
                 VALUES (?, ?, ?, "application/octet-stream", 1024, ?, "admin", ?, ?)'
            )->execute([$id, $name, bin2hex(random_bytes(8)), hash('sha256', $name), (string)$user['full_name'], !empty($f['isConfidential']) ? 1 : 0]);
            rvit_json_response(['ok' => true, 'project' => rvit_cc_format_active_project(rvit_repo_get_active_project($id) ?? [])]);
        }

        $patch = [];
        if (isset($data['status'])) {
            $patch['status'] = match ((string)$data['status']) {
                'in_development' => 'development',
                'delayed' => 'on_hold',
                default => (string)$data['status'],
            };
        }
        if (array_key_exists('delayReason', $data)) {
            $patch['delay_reason'] = $data['delayReason'];
        }
        $res = rvit_repo_update_active_project($id, $patch, $user);
        if (empty($res['ok'])) {
            rvit_json_response($res, 422);
        }
        rvit_json_response(['ok' => true, 'project' => rvit_cc_format_active_project($res['record'])]);
    }

    // Clients
    if ($path === '/api/rvit/cc/clients') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('clients.view');
        $rows = rvit_repo_list_clients((string)($_GET['q'] ?? ''));
        $clients = array_map(static fn(array $c): array => [
            'key' => strtolower((string)($c['email'] ?: $c['name'])),
            'name' => (string)$c['name'],
            'email' => (string)$c['email'],
            'phone' => (string)$c['phone'],
            'organization' => (string)$c['organization'],
            'inquiriesCount' => (int)$c['inquiriesCount'],
            'requestsCount' => (int)$c['requestsCount'],
            'activeProjectsCount' => (int)$c['activeProjectsCount'],
            'lastActivityAt' => (string)$c['lastActivityAt'],
        ], $rows);
        rvit_json_response(['ok' => true, 'clients' => $clients]);
    }

    // Careers ATS
    if ($path === '/api/rvit/cc/careers') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('careers.manage');
        $rows = rvit_repo_list_careers([
            'status' => $_GET['status'] ?? '',
            'q' => $_GET['q'] ?? '',
            'archived' => !empty($_GET['archived']),
        ]);
        rvit_json_response(['ok' => true, 'careers' => array_map('rvit_cc_format_career', $rows)]);
    }

    if (preg_match('#^/api/rvit/cc/careers/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH', 'DELETE');
        $user = rvit_v2_require_admin('careers.manage');
        $ref = urldecode($m[1]);
        $st = rvit_db()->prepare('SELECT id FROM career_applications WHERE reference_id = ? OR id = ? LIMIT 1');
        $st->execute([$ref, is_numeric($ref) ? (int)$ref : 0]);
        $id = (int)$st->fetchColumn();
        if ($id <= 0) {
            rvit_json_response(['ok' => false, 'error' => 'Application not found.'], 404);
        }
        if ($method === 'PATCH') {
            $data = rvit_read_json_input();
            $patch = [
                'status' => ($data['status'] ?? '') === 'in_review' ? 'shortlisted' : ($data['status'] ?? null),
                'interview_date' => $data['interviewDate'] ?? $data['interview_date'] ?? '',
                'skills' => $data['skills'] ?? '',
                'experience_years' => $data['experienceYears'] ?? $data['experience_years'] ?? '',
                'note' => $data['noteBody'] ?? $data['note'] ?? '',
            ];
            $res = rvit_repo_update_career($id, $patch, $user);
            if (empty($res['ok'])) {
                rvit_json_response($res, 422);
            }
            rvit_json_response(['ok' => true, 'record' => rvit_cc_format_career($res['record'])]);
        }
        $hard = !empty($_GET['hard']);
        if ($hard) {
            rvit_db()->prepare('DELETE FROM career_applications WHERE id = ?')->execute([$id]);
            rvit_log_activity('CAREER_DELETED', 'career_application', $ref, ['id' => $id], $user);
            rvit_json_response(['ok' => true]);
        }
        $res = rvit_repo_archive_career($id, true, $user);
        rvit_json_response($res, !empty($res['ok']) ? 200 : 422);
    }

    // Positions CMS
    if ($path === '/api/rvit/cc/positions') {
        rvit_v2_require_method($method, 'GET', 'POST');
        $user = rvit_v2_require_admin('positions.manage');
        if ($method === 'GET') {
            rvit_json_response(['ok' => true, 'positions' => array_map('rvit_cc_format_position', rvit_repo_list_positions())]);
        }
        $data = rvit_read_json_input();
        $res = rvit_repo_save_position([
            'title' => $data['title'] ?? '',
            'department' => $data['department'] ?? 'Engineering',
            'employment_type' => $data['arrangement'] ?? 'Full-Time',
            'location' => $data['location'] ?? 'Remote / Hybrid',
            'description' => $data['summary'] ?? $data['description'] ?? 'Engineering track role.',
            'requirements' => $data['skills'] ?? [],
            'responsibilities' => $data['responsibilities'] ?? [],
            'status' => $data['status'] ?? 'open',
        ], $user);
        if (empty($res['ok'])) {
            rvit_json_response($res, 422);
        }
        $items = array_map('rvit_cc_format_position', $res['items'] ?? []);
        rvit_json_response(['ok' => true, 'position' => $items[0] ?? null], 201);
    }

    if (preg_match('#^/api/rvit/cc/positions/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH', 'DELETE');
        $user = rvit_v2_require_admin('positions.manage');
        $id = (int)$m[1];
        if ($method === 'DELETE') {
            rvit_repo_delete_position($id, $user);
            rvit_json_response(['ok' => true]);
        }
        $data = rvit_read_json_input();
        $res = rvit_repo_save_position([
            'id' => $id,
            'title' => $data['title'] ?? '',
            'department' => $data['department'] ?? 'Engineering',
            'employment_type' => $data['arrangement'] ?? 'Full-Time',
            'location' => $data['location'] ?? 'Remote / Hybrid',
            'description' => $data['summary'] ?? $data['description'] ?? 'Engineering track role.',
            'requirements' => $data['skills'] ?? [],
            'responsibilities' => $data['responsibilities'] ?? [],
            'status' => $data['status'] ?? 'open',
        ], $user);
        if (empty($res['ok'])) {
            rvit_json_response($res, 422);
        }
        rvit_json_response(['ok' => true]);
    }

    // Portfolio CMS
    if ($path === '/api/rvit/cc/portfolio') {
        rvit_v2_require_method($method, 'GET', 'POST');
        $user = rvit_v2_require_admin('portfolio.manage');
        if ($method === 'GET') {
            rvit_json_response(['ok' => true, 'portfolio' => array_map('rvit_cc_format_portfolio_admin', rvit_repo_list_portfolio(false))]);
        }
        $data = rvit_read_json_input();
        $res = rvit_repo_save_portfolio([
            'slug' => $data['slug'] ?? '',
            'title' => $data['name'] ?? $data['title'] ?? '',
            'classification' => $data['classification'] ?? 'Featured Build',
            'type_label' => $data['categoryLabel'] ?? 'Real Production Project',
            'category' => $data['filterGroup'] ?? 'Web Applications',
            'short_description' => $data['summary'] ?? $data['problemContext'] ?? 'Production platform delivered by RVITians.',
            'full_description' => $data['technicalImplementation'] ?? $data['summary'] ?? '',
            'highlights' => $data['features'] ?? [],
            'stack' => $data['stack'] ?? [],
            'live_url' => $data['liveUrl'] ?? '',
            'github_url' => $data['githubUrl'] ?? '',
            'seo_title' => $data['seoTitle'] ?? '',
            'seo_description' => $data['seoDescription'] ?? '',
            'sort_order' => $data['displayOrder'] ?? 0,
            'status' => $data['status'] ?? 'published',
        ], $user);
        if (empty($res['ok'])) {
            rvit_json_response($res, 422);
        }
        rvit_json_response(['ok' => true, 'id' => $res['id']], 201);
    }

    if (preg_match('#^/api/rvit/cc/portfolio/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH', 'DELETE');
        $user = rvit_v2_require_admin('portfolio.manage');
        $id = (int)$m[1];
        if ($method === 'DELETE') {
            rvit_repo_delete_portfolio($id, $user);
            rvit_json_response(['ok' => true]);
        }
        $data = rvit_read_json_input();
        $res = rvit_repo_save_portfolio([
            'id' => $id,
            'slug' => $data['slug'] ?? '',
            'title' => $data['name'] ?? $data['title'] ?? '',
            'classification' => $data['classification'] ?? 'Featured Build',
            'type_label' => $data['categoryLabel'] ?? 'Real Production Project',
            'category' => $data['filterGroup'] ?? 'Web Applications',
            'short_description' => $data['summary'] ?? $data['problemContext'] ?? 'Production platform delivered by RVITians.',
            'full_description' => $data['technicalImplementation'] ?? $data['summary'] ?? '',
            'highlights' => $data['features'] ?? [],
            'stack' => $data['stack'] ?? [],
            'live_url' => $data['liveUrl'] ?? '',
            'github_url' => $data['githubUrl'] ?? '',
            'seo_title' => $data['seoTitle'] ?? '',
            'seo_description' => $data['seoDescription'] ?? '',
            'sort_order' => $data['displayOrder'] ?? 0,
            'status' => $data['status'] ?? 'published',
        ], $user);
        if (empty($res['ok'])) {
            rvit_json_response($res, 422);
        }
        rvit_json_response(['ok' => true]);
    }

    // Vanguard Squad CMS
    if ($path === '/api/rvit/cc/vanguard') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('dashboard.view');
        rvit_json_response(['ok' => true, 'squad' => rvit_repo_get_vanguard_squad()]);
    }
    if ($path === '/api/rvit/cc/vanguard/config') {
        rvit_v2_require_method($method, 'PUT');
        $user = rvit_v2_require_admin('company.manage');
        rvit_json_response(['ok' => true, 'squad' => rvit_repo_update_vanguard_config(rvit_read_json_input(), $user)]);
    }
    if ($path === '/api/rvit/cc/vanguard/members') {
        rvit_v2_require_method($method, 'POST');
        $user = rvit_v2_require_admin('company.manage');
        rvit_json_response(['ok' => true, 'squad' => rvit_repo_create_vanguard_member(rvit_read_json_input(), $user)], 201);
    }
    if (preg_match('#^/api/rvit/cc/vanguard/members/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH', 'DELETE');
        $user = rvit_v2_require_admin('company.manage');
        $idOrKey = urldecode($m[1]);
        if ($method === 'PATCH') {
            $squad = rvit_repo_update_vanguard_member($idOrKey, rvit_read_json_input(), $user);
            if ($squad === null) rvit_json_response(['ok' => false, 'error' => 'Member not found.'], 404);
            rvit_json_response(['ok' => true, 'squad' => $squad]);
        }
        $deleted = rvit_repo_delete_vanguard_member($idOrKey, $user);
        if (!$deleted) rvit_json_response(['ok' => false, 'error' => 'Member not found.'], 404);
        rvit_json_response(['ok' => true, 'squad' => rvit_repo_get_vanguard_squad()]);
    }

    // Services CMS
    if ($path === '/api/rvit/cc/services') {
        rvit_v2_require_method($method, 'GET', 'POST');
        $user = rvit_v2_require_admin('services.manage');
        if ($method === 'GET') {
            rvit_json_response(['ok' => true, 'services' => array_map('rvit_cc_format_service', rvit_repo_list_services(false))]);
        }
        $data = rvit_read_json_input();
        $res = rvit_repo_save_service([
            'title' => $data['title'] ?? '',
            'summary' => $data['tagline'] ?? $data['description'] ?? 'RVITians engineering service',
            'details' => $data['description'] ?? $data['tagline'] ?? '',
            'cta_text' => $data['ctaLabel'] ?? 'Discuss Service',
            'cta_url' => $data['ctaRoute'] ?? '/chat',
            'status' => $data['status'] ?? 'published',
        ], $user);
        rvit_json_response($res, !empty($res['ok']) ? 201 : 422);
    }
    if (preg_match('#^/api/rvit/cc/services/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH', 'DELETE');
        $user = rvit_v2_require_admin('services.manage');
        $id = (int)$m[1];
        if ($method === 'DELETE') {
            rvit_repo_delete_service($id, $user);
            rvit_json_response(['ok' => true]);
        }
        $data = rvit_read_json_input();
        $res = rvit_repo_save_service([
            'id' => $id,
            'service_number' => $data['number'] ?? '01',
            'title' => $data['title'] ?? '',
            'summary' => $data['tagline'] ?? $data['description'] ?? 'RVITians engineering service',
            'details' => $data['description'] ?? $data['tagline'] ?? '',
            'cta_text' => $data['ctaLabel'] ?? 'Discuss Service',
            'cta_url' => $data['ctaRoute'] ?? '/chat',
            'status' => $data['status'] ?? 'published',
        ], $user);
        rvit_json_response($res, !empty($res['ok']) ? 200 : 422);
    }

    // FAQs CMS
    if ($path === '/api/rvit/cc/faqs') {
        rvit_v2_require_method($method, 'GET', 'POST');
        $user = rvit_v2_require_admin('faqs.manage');
        if ($method === 'GET') {
            rvit_json_response(['ok' => true, 'faqs' => array_map('rvit_cc_format_faq', rvit_repo_list_faqs(false))]);
        }
        $data = rvit_read_json_input();
        $res = rvit_repo_save_faq([
            'question' => $data['question'] ?? '',
            'answer' => $data['answer'] ?? '',
            'category' => $data['category'] ?? 'General',
            'status' => !empty($data['isPublished']) ? 'published' : 'draft',
            'sort_order' => $data['displayOrder'] ?? 0,
        ], $user);
        rvit_json_response($res, !empty($res['ok']) ? 201 : 422);
    }
    if (preg_match('#^/api/rvit/cc/faqs/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH', 'DELETE');
        $user = rvit_v2_require_admin('faqs.manage');
        $id = (int)$m[1];
        if ($method === 'DELETE') {
            rvit_repo_delete_faq($id, $user);
            rvit_json_response(['ok' => true]);
        }
        $data = rvit_read_json_input();
        $res = rvit_repo_save_faq([
            'id' => $id,
            'question' => $data['question'] ?? '',
            'answer' => $data['answer'] ?? '',
            'category' => $data['category'] ?? 'General',
            'status' => !empty($data['isPublished']) ? 'published' : 'draft',
            'sort_order' => $data['displayOrder'] ?? 0,
        ], $user);
        rvit_json_response($res, !empty($res['ok']) ? 200 : 422);
    }

    // Products CMS
    if ($path === '/api/rvit/cc/products') {
        rvit_v2_require_method($method, 'GET', 'POST');
        $user = rvit_v2_require_admin('services.manage');
        if ($method === 'GET') {
            rvit_json_response(['ok' => true, 'products' => rvit_repo_list_products(false)]);
        }
        rvit_json_response(['ok' => true, 'product' => rvit_repo_create_product(rvit_read_json_input(), $user)], 201);
    }
    if (preg_match('#^/api/rvit/cc/products/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH');
        $user = rvit_v2_require_admin('services.manage');
        $updated = rvit_repo_update_product((int)$m[1], rvit_read_json_input(), $user);
        if ($updated === null) rvit_json_response(['ok' => false, 'error' => 'Product not found.'], 404);
        rvit_json_response(['ok' => true, 'product' => $updated]);
    }

    // Company Information
    if ($path === '/api/rvit/cc/company') {
        rvit_v2_require_method($method, 'GET', 'PUT');
        $user = rvit_v2_require_admin('company.manage');
        if ($method === 'GET') {
            rvit_json_response(['ok' => true, 'companyInfo' => rvit_cc_format_company(rvit_repo_get_company_settings())]);
        }
        $data = rvit_read_json_input();
        $res = rvit_repo_save_company_settings([
            'company_name' => $data['name'] ?? 'RVITians',
            'email' => $data['email'] ?? '',
            'phone' => $data['phone'] ?? '',
            'short_office' => $data['office'] ?? '',
            'office_address' => $data['location'] ?? '',
            'footer_copyright' => $data['announcementBanner'] ?? '',
            'description' => $data['positioning'] ?? '',
            'tagline' => $data['philosophy'] ?? $data['primaryStatement'] ?? '',
            'website_url' => $data['officialUrl'] ?? '',
        ], $user);
        rvit_json_response(['ok' => true, 'companyInfo' => rvit_cc_format_company($res['settings'])]);
    }

    // Talksy AI Controls
    if ($path === '/api/rvit/cc/talksy') {
        rvit_v2_require_method($method, 'GET', 'PUT');
        $user = rvit_v2_require_admin('talksy.manage');
        if ($method === 'GET') {
            rvit_json_response(['ok' => true, 'talksyConfig' => rvit_cc_format_talksy(rvit_repo_get_talksy_config())]);
        }
        $data = rvit_read_json_input();
        $mode = (string)($data['availabilityMode'] ?? 'online');
        $dbStatus = match ($mode) {
            'online' => 'ready',
            'busy' => 'busy',
            'waitlist' => 'waitlist',
            default => 'maintenance',
        };
        if (isset($data['isEnabled']) && !$data['isEnabled']) {
            $dbStatus = 'maintenance';
        }
        $res = rvit_repo_save_talksy_config([
            'availability_status' => $dbStatus,
            'status_notice' => $data['statusMessage'] ?? '',
            'greeting_message' => $data['welcomePrompt'] ?? '',
            'accept_new_requests' => !empty($data['acceptNewRequests']),
            'enable_file_uploads' => true,
            'max_attachment_mb' => 10,
            'require_phone_or_email' => true,
        ], $user);
        rvit_json_response(['ok' => true, 'talksyConfig' => rvit_cc_format_talksy($res['config'])]);
    }

    // Users, Password Rotation, Audit, Settings, Backups
    if ($path === '/api/rvit/cc/users') {
        rvit_v2_require_method($method, 'GET', 'POST');
        $user = rvit_v2_require_admin('users.manage');
        if ($method === 'GET') {
            rvit_json_response(['ok' => true, 'users' => array_map('rvit_cc_format_admin_user', rvit_repo_list_admin_users())]);
        }
        $data = rvit_read_json_input();
        $role = match ((string)($data['role'] ?? 'operations_manager')) {
            'developer_lead' => 'team_lead',
            'recruiter' => 'hr_manager',
            default => (string)($data['role'] ?? 'operations_manager'),
        };
        $tempPass = (string)($data['password'] ?? '') ?: ('Rvit!' . bin2hex(random_bytes(5)) . '9');
        $res = rvit_repo_save_admin_user([
            'full_name' => $data['fullName'] ?? $data['full_name'] ?? '',
            'email' => $data['email'] ?? '',
            'role' => $role,
            'password' => $tempPass,
            'is_active' => 1,
        ], $user);
        if (empty($res['ok'])) {
            rvit_json_response($res, 422);
        }
        $users = array_map('rvit_cc_format_admin_user', $res['users']);
        $created = null;
        foreach ($users as $u) {
            if ((int)$u['id'] === (int)$res['id']) {
                $created = $u;
                break;
            }
        }
        rvit_json_response(['ok' => true, 'user' => $created ?? $users[0]], 201);
    }

    if (preg_match('#^/api/rvit/cc/users/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH');
        $user = rvit_v2_require_admin('users.manage');
        $id = (int)$m[1];
        $stmt = rvit_db()->prepare('SELECT * FROM admin_users WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $existing = $stmt->fetch();
        if (!$existing) {
            rvit_json_response(['ok' => false, 'error' => 'User not found.'], 404);
        }
        $data = rvit_read_json_input();
        $role = isset($data['role']) ? match ((string)$data['role']) {
            'developer_lead' => 'team_lead',
            'recruiter' => 'hr_manager',
            default => (string)$data['role'],
        } : (string)$existing['role'];
        $isActive = isset($data['status']) ? ($data['status'] === 'active' ? 1 : 0) : (int)$existing['is_active'];
        $res = rvit_repo_save_admin_user([
            'id' => $id,
            'full_name' => $data['fullName'] ?? $existing['full_name'],
            'email' => $data['email'] ?? $existing['email'],
            'role' => $role,
            'is_active' => $isActive,
        ], $user);
        rvit_json_response($res, !empty($res['ok']) ? 200 : 422);
    }

    if ($path === '/api/rvit/cc/password') {
        rvit_v2_require_method($method, 'POST');
        $user = rvit_v2_require_admin('profile.manage');
        $data = rvit_read_json_input();
        $newPass = (string)($data['newPassphrase'] ?? $data['newPassword'] ?? '');
        $currentPass = (string)($data['currentPassword'] ?? '');
        if ($currentPass !== '') {
            $res = rvit_auth_change_password((int)$user['id'], $currentPass, $newPass);
            rvit_json_response($res, !empty($res['ok']) ? 200 : 422);
        }
        if (mb_strlen($newPass) < 10) {
            rvit_json_response(['ok' => false, 'error' => 'New passphrase must be at least 10 characters long.'], 422);
        }
        $pdo = rvit_db();
        $pdo->prepare('UPDATE admin_users SET password_hash = ?, must_change_password = 0 WHERE id = ?')
            ->execute([rvit_password_hash($newPass), (int)$user['id']]);
        rvit_log_activity('ADMIN_PASSWORD_ROTATED', 'admin_user', (string)$user['email'], [], $user);
        rvit_json_response(['ok' => true, 'message' => 'Administrator passphrase updated securely.']);
    }

    if ($path === '/api/rvit/cc/audit') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('audit.view');
        $rows = rvit_repo_list_activity_logs([
            'q' => $_GET['q'] ?? '',
            'date_from' => $_GET['dateFrom'] ?? $_GET['date_from'] ?? '',
        ]);
        $actorFilter = strtolower(trim((string)($_GET['actor'] ?? '')));
        $logs = array_map('rvit_cc_format_audit_log', $rows);
        if ($actorFilter !== '') {
            $logs = array_values(array_filter($logs, static fn($l) => str_contains(strtolower($l['actor']), $actorFilter)));
        }
        rvit_json_response(['ok' => true, 'logs' => $logs]);
    }

    if ($path === '/api/rvit/cc/settings') {
        rvit_v2_require_method($method, 'GET', 'PUT');
        $user = rvit_v2_require_admin('settings.manage');
        if ($method === 'GET') {
            rvit_json_response(['ok' => true, 'settings' => rvit_repo_get_system_settings()]);
        }
        rvit_json_response(['ok' => true, 'settings' => rvit_repo_update_system_settings(rvit_read_json_input(), $user)]);
    }

    if ($path === '/api/rvit/cc/backup/manifest') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('backup.run');
        $m = rvit_repo_backup_manifest();
        $sys = rvit_repo_get_system_settings();
        $tables = [];
        $total = 0;
        foreach (($m['tableCounts'] ?? $m['tables'] ?? []) as $t => $cnt) {
            if (is_array($cnt)) {
                $tables[] = $cnt;
                $total += (int)($cnt['count'] ?? 0);
            } else {
                $tables[] = ['table' => (string)$t, 'count' => (int)$cnt];
                $total += (int)$cnt;
            }
        }
        rvit_json_response([
            'ok' => true,
            'lastBackupAt' => $sys['lastBackupAt'] ?? ($m['generatedAt'] ?? null),
            'totalRecords' => $total,
            'tables' => $tables,
        ]);
    }

    if ($path === '/api/rvit/cc/backup/export') {
        rvit_v2_require_method($method, 'GET');
        $user = rvit_v2_require_admin('backup.run');
        $format = strtolower((string)($_GET['format'] ?? 'json'));
        if ($format === 'sql') {
            $payload = rvit_repo_generate_backup_sql();
        } else {
            $jsonArr = rvit_repo_generate_backup_json();
            $payload = json_encode($jsonArr, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?: '{}';
        }
        rvit_db()->prepare(
            "INSERT INTO system_settings (setting_key, setting_value) VALUES ('last_backup_at', ?)
             ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)"
        )->execute([gmdate('c')]);
        rvit_log_activity('BACKUP_EXPORTED', 'backup', $format, ['bytes' => strlen($payload)], $user);
        $sha = hash('sha256', $payload);
        header('X-Backup-SHA256: ' . $sha);
        header('Content-Type: ' . ($format === 'sql' ? 'application/sql' : 'application/json') . '; charset=utf-8');
        header('Content-Disposition: attachment; filename="rvitians-backup-' . gmdate('Ymd-His') . '.' . $format . '"');
        echo $payload;
        exit;
    }

    if ($path === '/api/rvit/cc/backup/verify') {
        rvit_v2_require_method($method, 'POST');
        rvit_v2_require_admin('backup.run');
        $data = rvit_read_json_input();
        $raw = (string)($data['rawJson'] ?? $data['payload'] ?? '');
        $decoded = json_decode($raw, true);
        if (!is_array($decoded)) {
            rvit_json_response(['ok' => false, 'checksumMatch' => false, 'computedSha256' => '', 'expectedSha256' => '', 'tableCounts' => [], 'error' => 'Invalid JSON backup payload.'], 422);
        }
        $verified = rvit_repo_verify_backup_json($decoded);
        $counts = [];
        foreach (($verified['tableCounts'] ?? $decoded['tables'] ?? []) as $t => $rows) {
            $counts[] = ['table' => (string)$t, 'count' => is_array($rows) ? count($rows) : (int)$rows];
        }
        rvit_json_response([
            'ok' => !empty($verified['ok']),
            'checksumMatch' => !empty($verified['checksumMatch'] ?? $verified['ok']),
            'computedSha256' => (string)($verified['computedSha256'] ?? $verified['sha256'] ?? ''),
            'expectedSha256' => (string)($verified['expectedSha256'] ?? ''),
            'tableCounts' => $counts,
            'error' => $verified['error'] ?? null,
        ]);
    }

    rvit_json_response(['ok' => false, 'error' => 'API endpoint not found: ' . $path], 404);
} catch (InvalidArgumentException $e) {
    rvit_json_response(['ok' => false, 'error' => $e->getMessage()], 422);
} catch (Throwable $e) {
    rvit_json_response(['ok' => false, 'error' => 'Server error: ' . $e->getMessage()], 500);
}
