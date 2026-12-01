<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/config.php';
require_once dirname(__DIR__) . '/includes/repository.php';

send_security_headers();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    if ($method === 'GET') {
        $referenceId = strtoupper(trim((string)($_GET['referenceId'] ?? '')));
        $record = rvit_repo_get_request_by_ref($referenceId, true);
        if ($record === null) {
            rvit_json_response(['ok' => false, 'error' => "Project request {$referenceId} was not found."], 404);
        }

        $providedToken = $_SERVER['HTTP_X_RVIT_TOKEN'] ?? ($_GET['token'] ?? null);
        $authorized = is_admin_authenticated() || rvit_verify_client_token($record, is_string($providedToken) ? $providedToken : null);

        $response = [
            'ok' => true,
            'referenceId' => $record['referenceId'],
            'status' => $record['status'],
            'submittedAt' => $record['submittedAt'],
            'clientName' => $record['clientName'],
            'organization' => $record['organization'],
            'projectTitle' => $record['projectTitle'],
            'projectType' => $record['projectType'],
            'projectGoal' => $record['projectGoal'],
            'recommendedService' => $record['recommendedService'],
            'recommendedPlatform' => $record['recommendedPlatform'],
            'features' => $record['features'],
            'timeline' => $record['timeline'],
            'budgetRange' => $record['budgetRange'],
            'deploymentPreference' => $record['deploymentPreference'],
        ];
        if ($authorized) {
            $safeBundle = rvit_repo_get_client_tracking_bundle($referenceId);
            $response['messages'] = $safeBundle['messages'] ?? $record['messages'];
            $response['conceptualBrief'] = $safeBundle['conceptualBrief'] ?? $record['conceptualBrief'];
            $response['deliveryPhases'] = $safeBundle['deliveryPhases'] ?? $record['deliveryPhases'];
            if (!empty($safeBundle['activeProject'])) {
                $response['activeProject'] = $safeBundle['activeProject'];
            }
        }
        rvit_json_response($response);
    }

    if ($method !== 'POST') {
        rvit_json_response(['ok' => false, 'error' => 'Method not allowed.'], 405);
    }

    $data = rvit_read_json_input();
    if (!verify_csrf($data['csrf_token'] ?? null)) {
        rvit_json_response(['ok' => false, 'error' => 'Invalid security token. Please refresh and try again.'], 403);
    }

    $talksy = rvit_repo_get_talksy_config();
    if (empty($talksy['accept_new_requests']) || ($talksy['availability_status'] ?? '') === 'maintenance') {
        rvit_json_response([
            'ok' => false,
            'error' => ($talksy['status_notice'] ?? '') ?: 'Talksy AI project intake is temporarily paused. Please use the Contact form.',
        ], 503);
    }

    $draftInput = is_array($data['draft'] ?? null) ? $data['draft'] : $data;
    $attachmentIds = is_array($data['attachmentIds'] ?? null) ? $data['attachmentIds'] : [];
    $result = rvit_repo_create_project_request($draftInput, null, null, $attachmentIds);

    if (!$result['ok']) {
        rvit_json_response($result, !empty($result['errors']) ? 422 : 500);
    }

    $rec = $result['record'];
    rvit_json_response([
        'ok' => true,
        'duplicateSuppressed' => $result['duplicateSuppressed'],
        'referenceId' => $result['referenceId'],
        'trackingToken' => $result['trackingToken'],
        'status' => $rec['status'],
        'submittedAt' => $rec['submittedAt'],
        'record' => $rec,
    ], 201);
} catch (Throwable) {
    rvit_json_response(['ok' => false, 'error' => 'Unable to process project request right now. Please verify database setup.'], 500);
}
