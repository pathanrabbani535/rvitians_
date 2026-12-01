<?php
declare(strict_types=1);

/**
 * RVITians Command Center — Unified Enterprise Admin API (Phases 1, 2 & 3)
 * Pure PHP 8.2+ + MySQL/MariaDB PDO, CSRF-protected, RBAC-enforced, audit-logged.
 */

require_once dirname(__DIR__) . '/config.php';
require_once dirname(__DIR__) . '/includes/repository.php';

send_security_headers();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$resource = strtolower(trim((string)($_GET['resource'] ?? 'overview')));

try {
    // Public auth actions (login / logout / session check)
    if ($resource === 'auth') {
        if ($method === 'GET') {
            $user = rvit_auth_current_user();
            rvit_json_response([
                'ok' => true,
                'authenticated' => $user !== null,
                'user' => $user,
                'csrf_token' => csrf_token(),
            ]);
        }
        if ($method === 'POST') {
            $data = rvit_read_json_input();
            $action = strtolower(trim((string)($data['action'] ?? 'login')));
            if ($action === 'logout') {
                if (!verify_csrf($data['csrf_token'] ?? null)) {
                    rvit_json_response(['ok' => false, 'error' => 'Invalid CSRF security token.'], 403);
                }
                rvit_auth_logout();
                rvit_json_response(['ok' => true, 'csrf_token' => csrf_token()]);
            }
            if ($action === 'login') {
                if (!verify_csrf($data['csrf_token'] ?? null)) {
                    rvit_json_response(['ok' => false, 'error' => 'Invalid CSRF security token.'], 403);
                }
                $identifier = (string)($data['identifier'] ?? $data['email'] ?? '');
                $res = rvit_auth_login($identifier, (string)($data['password'] ?? ''));
                rvit_json_response($res, $res['ok'] ? 200 : (int)($res['status'] ?? 401));
            }
            rvit_json_response(['ok' => false, 'error' => 'Unknown auth action.'], 400);
        }
        rvit_json_response(['ok' => false, 'error' => 'Method not allowed.'], 405);
    }

    // All remaining resources require an authenticated admin session
    $user = rvit_auth_require_api();

    // -----------------------------------------------------------------------
    // GET: Read Views, Detail Panels, Global Search, CSV & Backup Downloads
    // -----------------------------------------------------------------------
    if ($method === 'GET') {
        switch ($resource) {
            case 'overview':
                rvit_auth_require_api('dashboard.view');
                $range = strtolower(trim((string)($_GET['range'] ?? 'all')));
                rvit_json_response([
                    'ok' => true,
                    'user' => $user,
                    'csrf_token' => csrf_token(),
                    'overview' => rvit_repo_dashboard_overview($range),
                ]);

            case 'notifications':
                rvit_auth_require_api('dashboard.view');
                $notif = rvit_repo_list_notifications(!empty($_GET['unread_only']), (int)($_GET['limit'] ?? 40));
                rvit_json_response([
                    'ok' => true,
                    'items' => $notif['items'],
                    'unreadCount' => $notif['unreadCount'],
                ]);

            case 'search':
                rvit_auth_require_api('dashboard.view');
                $q = (string)($_GET['q'] ?? '');
                rvit_json_response(['ok' => true, 'results' => rvit_repo_global_search($q)]);

            case 'inquiries':
                rvit_auth_require_api('inquiries.manage');
                $id = (int)($_GET['id'] ?? 0);
                if ($id > 0) {
                    $rec = rvit_repo_get_inquiry($id);
                    if ($rec === null) {
                        rvit_json_response(['ok' => false, 'error' => 'Inquiry not found.'], 404);
                    }
                    rvit_json_response(['ok' => true, 'record' => $rec]);
                }
                $paged = rvit_repo_list_inquiries_paged([
                    'status' => $_GET['status'] ?? '',
                    'priority' => $_GET['priority'] ?? '',
                    'service' => $_GET['service'] ?? '',
                    'date_from' => $_GET['date_from'] ?? '',
                    'date_to' => $_GET['date_to'] ?? '',
                    'sort_by' => $_GET['sort_by'] ?? 'created_at',
                    'sort_dir' => $_GET['sort_dir'] ?? 'DESC',
                    'page' => $_GET['page'] ?? 1,
                    'per_page' => $_GET['per_page'] ?? 25,
                    'q' => $_GET['q'] ?? '',
                    'archived' => !empty($_GET['archived']),
                ]);
                rvit_json_response(array_merge(['ok' => true], $paged));

            case 'requests':
                rvit_auth_require_api('requests.manage');
                $id = (int)($_GET['id'] ?? 0);
                if ($id > 0) {
                    $rec = rvit_repo_get_request_by_id($id);
                    if ($rec === null) {
                        rvit_json_response(['ok' => false, 'error' => 'Project request not found.'], 404);
                    }
                    unset($rec['trackingTokenHash']);
                    rvit_json_response(['ok' => true, 'record' => $rec]);
                }
                rvit_json_response([
                    'ok' => true,
                    'items' => rvit_repo_list_requests([
                        'status' => $_GET['status'] ?? '',
                        'priority' => $_GET['priority'] ?? '',
                        'q' => $_GET['q'] ?? '',
                        'archived' => !empty($_GET['archived']),
                    ]),
                ]);

            case 'active_projects':
                rvit_auth_require_api('active_projects.manage');
                $id = (int)($_GET['id'] ?? 0);
                if ($id > 0) {
                    $rec = rvit_repo_get_active_project($id);
                    if ($rec === null) {
                        rvit_json_response(['ok' => false, 'error' => 'Active project not found.'], 404);
                    }
                    rvit_json_response(['ok' => true, 'record' => $rec]);
                }
                rvit_json_response([
                    'ok' => true,
                    'items' => rvit_repo_list_active_projects([
                        'status' => $_GET['status'] ?? '',
                        'q' => $_GET['q'] ?? '',
                        'archived' => !empty($_GET['archived']),
                    ]),
                ]);

            case 'clients':
                rvit_auth_require_api('clients.view');
                rvit_json_response([
                    'ok' => true,
                    'items' => rvit_repo_list_clients((string)($_GET['q'] ?? '')),
                ]);

            case 'careers':
                rvit_auth_require_api('careers.manage');
                $id = (int)($_GET['id'] ?? 0);
                if ($id > 0) {
                    $rec = rvit_repo_get_career($id);
                    if ($rec === null) {
                        rvit_json_response(['ok' => false, 'error' => 'Application not found.'], 404);
                    }
                    rvit_json_response(['ok' => true, 'record' => $rec]);
                }
                $careerItems = rvit_repo_list_careers([
                    'status' => $_GET['status'] ?? '',
                    'position' => $_GET['position'] ?? '',
                    'q' => $_GET['q'] ?? '',
                    'archived' => !empty($_GET['archived']),
                ]);
                $positions = rvit_db()->query('SELECT DISTINCT track FROM career_applications WHERE track <> "" ORDER BY track ASC')->fetchAll(PDO::FETCH_COLUMN) ?: [];
                rvit_json_response([
                    'ok' => true,
                    'items' => $careerItems,
                    'positions' => $positions,
                ]);

            case 'positions':
                rvit_auth_require_api('positions.manage');
                rvit_json_response(['ok' => true, 'items' => rvit_repo_list_positions(false)]);

            case 'portfolio':
                rvit_auth_require_api('portfolio.manage');
                rvit_json_response(['ok' => true, 'items' => rvit_repo_list_portfolio(false)]);

            case 'services':
                rvit_auth_require_api('services.manage');
                rvit_json_response(['ok' => true, 'items' => rvit_repo_list_services(false)]);

            case 'faqs':
                rvit_auth_require_api('faqs.manage');
                rvit_json_response(['ok' => true, 'items' => rvit_repo_list_faqs(false)]);

            case 'company':
                rvit_auth_require_api('company.manage');
                rvit_json_response(['ok' => true, 'settings' => rvit_repo_get_company_settings()]);

            case 'socials':
                rvit_auth_require_api('social.manage');
                rvit_json_response(['ok' => true, 'items' => rvit_repo_list_social_links(false)]);

            case 'talksy':
                if (!rvit_user_can($user, 'talksy.manage') && !rvit_user_can($user, 'talksy.view')) {
                    rvit_json_response(['ok' => false, 'error' => 'Insufficient permissions for Talksy AI controls.'], 403);
                }
                rvit_json_response([
                    'ok' => true,
                    'canEdit' => rvit_user_can($user, 'talksy.manage'),
                    'config' => rvit_repo_get_talksy_config(),
                ]);

            case 'admin_users':
                rvit_auth_require_api('system.manage');
                rvit_json_response([
                    'ok' => true,
                    'roles' => RVIT_ROLES,
                    'users' => rvit_repo_list_admin_users(),
                ]);

            case 'activity_logs':
                rvit_auth_require_api('system.manage');
                rvit_json_response([
                    'ok' => true,
                    'items' => rvit_repo_list_activity_logs([
                        'action' => $_GET['action_filter'] ?? '',
                        'admin_user_id' => $_GET['admin_user_id'] ?? 0,
                        'date_from' => $_GET['date_from'] ?? '',
                        'date_to' => $_GET['date_to'] ?? '',
                        'q' => $_GET['q'] ?? '',
                        'limit' => $_GET['limit'] ?? 150,
                    ]),
                    'adminUsers' => rvit_db()->query('SELECT id, full_name, role FROM admin_users ORDER BY full_name ASC')->fetchAll() ?: [],
                    'posture' => rvit_repo_system_posture(),
                ]);

            case 'settings':
                rvit_auth_require_api('profile.manage');
                $canManageSystem = rvit_user_can($user, 'system.manage');
                rvit_json_response([
                    'ok' => true,
                    'user' => $user,
                    'canManageSystem' => $canManageSystem,
                    'posture' => rvit_repo_system_posture(),
                    'backupManifest' => $canManageSystem ? rvit_repo_backup_manifest() : null,
                ]);

            case 'export':
                rvit_auth_require_api('exports.run');
                $dataset = strtolower(trim((string)($_GET['dataset'] ?? 'requests')));
                $allowed = ['requests', 'inquiries', 'careers', 'active_projects', 'activity_logs'];
                if (!in_array($dataset, $allowed, true)) {
                    $dataset = 'requests';
                }
                if ($dataset === 'activity_logs') {
                    rvit_auth_require_api('system.manage');
                }
                $csv = rvit_repo_export_csv($dataset);
                rvit_log_activity('CSV_EXPORTED', 'export', $dataset, [], $user);
                header('Content-Type: text/csv; charset=utf-8');
                header('Content-Disposition: attachment; filename="rvitians-' . $dataset . '-' . gmdate('Ymd-His') . '.csv"');
                echo $csv;
                exit;

            case 'backup':
                rvit_auth_require_api('system.manage');
                $format = strtolower(trim((string)($_GET['format'] ?? 'sql')));
                rvit_log_activity('DATABASE_BACKUP_DOWNLOADED', 'backup', $format, [], $user);
                if ($format === 'json') {
                    $json = rvit_repo_generate_backup_json();
                    header('Content-Type: application/json; charset=utf-8');
                    header('Content-Disposition: attachment; filename="rvitians-backup-' . gmdate('Ymd-His') . '.json"');
                    echo json_encode($json, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
                    exit;
                }
                $sql = rvit_repo_generate_backup_sql();
                header('Content-Type: application/sql; charset=utf-8');
                header('Content-Disposition: attachment; filename="rvitians-backup-' . gmdate('Ymd-His') . '.sql"');
                echo $sql;
                exit;

            default:
                rvit_json_response(['ok' => false, 'error' => 'Unknown Command Center resource.'], 404);
        }
    }

    // -----------------------------------------------------------------------
    // POST: All Mutations (CSRF Verified + RBAC Checked + Audit Logged)
    // -----------------------------------------------------------------------
    if ($method === 'POST') {
        $data = rvit_read_json_input();
        if (!verify_csrf($data['csrf_token'] ?? null)) {
            rvit_json_response(['ok' => false, 'error' => 'Invalid CSRF security token. Please refresh and retry.'], 403);
        }
        $action = strtolower(trim((string)($data['action'] ?? '')));

        switch ($resource) {
            case 'notifications':
                rvit_auth_require_api('dashboard.view');
                if ($action === 'mark_read') {
                    $notif = rvit_repo_mark_notification_read((int)($data['id'] ?? 0));
                    rvit_json_response(['ok' => true, 'items' => $notif['items'], 'unreadCount' => $notif['unreadCount']]);
                }
                if ($action === 'mark_all_read') {
                    $notif = rvit_repo_mark_all_notifications_read();
                    rvit_json_response(['ok' => true, 'items' => $notif['items'], 'unreadCount' => $notif['unreadCount']]);
                }
                rvit_json_response(['ok' => false, 'error' => 'Unsupported notifications action.'], 400);

            case 'inquiries':
                rvit_auth_require_api('inquiries.manage');
                $id = (int)($data['id'] ?? 0);
                if ($action === 'update') {
                    rvit_json_response(rvit_repo_update_inquiry($id, $data, $user));
                }
                if ($action === 'add_note') {
                    rvit_json_response(rvit_repo_add_note('inquiry', $id, (string)($data['note'] ?? ''), $user));
                }
                if ($action === 'archive' || $action === 'restore') {
                    rvit_json_response(rvit_repo_archive_inquiry($id, $action === 'archive', $user));
                }
                if ($action === 'delete') {
                    rvit_json_response(rvit_repo_delete_inquiry_permanent($id, $user));
                }
                if ($action === 'convert_to_request') {
                    rvit_json_response(rvit_repo_convert_inquiry_to_request($id, $user));
                }
                rvit_json_response(['ok' => false, 'error' => 'Unsupported inquiries action.'], 400);

            case 'requests':
                rvit_auth_require_api('requests.manage');
                $id = (int)($data['id'] ?? 0);
                if ($action === 'update') {
                    rvit_json_response(rvit_repo_update_request($id, $data, $user));
                }
                if ($action === 'triage') {
                    rvit_json_response(rvit_repo_triage_request(
                        (string)($data['referenceId'] ?? ''),
                        (string)($data['triageAction'] ?? ''),
                        (string)($data['note'] ?? ''),
                        $user
                    ));
                }
                if ($action === 'message') {
                    rvit_json_response(rvit_repo_post_request_message(
                        (string)($data['referenceId'] ?? ''),
                        'developer',
                        (string)$user['full_name'],
                        (string)($data['content'] ?? ''),
                        $user
                    ));
                }
                if ($action === 'add_note') {
                    rvit_json_response(rvit_repo_add_note('project_request', $id, (string)($data['note'] ?? ''), $user));
                }
                if ($action === 'promote_active_project') {
                    rvit_auth_require_api('active_projects.manage');
                    rvit_json_response(rvit_repo_promote_request_to_active_project($id, $user));
                }
                if ($action === 'archive' || $action === 'restore') {
                    rvit_json_response(rvit_repo_archive_request($id, $action === 'archive', $user));
                }
                if ($action === 'delete') {
                    rvit_json_response(rvit_repo_delete_request_permanent($id, $user));
                }
                rvit_json_response(['ok' => false, 'error' => 'Unsupported requests action.'], 400);

            case 'active_projects':
                rvit_auth_require_api('active_projects.manage');
                $id = (int)($data['id'] ?? 0);
                if ($action === 'create') {
                    rvit_json_response(rvit_repo_create_active_project($data, $user), 201);
                }
                if ($action === 'update') {
                    rvit_json_response(rvit_repo_update_active_project($id, $data, $user));
                }
                if ($action === 'save_milestone') {
                    rvit_json_response(rvit_repo_save_milestone($id, $data, $user));
                }
                if ($action === 'delete_milestone') {
                    rvit_json_response(rvit_repo_delete_milestone($id, (int)($data['milestone_id'] ?? 0), $user));
                }
                if ($action === 'add_update') {
                    rvit_json_response(rvit_repo_add_project_update(
                        $id,
                        (string)($data['content'] ?? ''),
                        (string)($data['update_type'] ?? 'note'),
                        $user,
                        !empty($data['is_client_visible'])
                    ));
                }
                if ($action === 'toggle_attachment_confidential') {
                    rvit_json_response(rvit_repo_toggle_attachment_confidential(
                        $id,
                        (int)($data['attachment_id'] ?? 0),
                        !empty($data['is_confidential']),
                        $user
                    ));
                }
                if ($action === 'archive' || $action === 'restore') {
                    $pdo = rvit_db();
                    $pdo->prepare('UPDATE active_projects SET is_archived = ? WHERE id = ?')->execute([$action === 'archive' ? 1 : 0, $id]);
                    rvit_log_activity($action === 'archive' ? 'ACTIVE_PROJECT_ARCHIVED' : 'ACTIVE_PROJECT_RESTORED', 'active_project', (string)$id, [], $user);
                    rvit_json_response(['ok' => true]);
                }
                rvit_json_response(['ok' => false, 'error' => 'Unsupported active_projects action.'], 400);

            case 'careers':
                rvit_auth_require_api('careers.manage');
                $id = (int)($data['id'] ?? 0);
                if ($action === 'update') {
                    rvit_json_response(rvit_repo_update_career($id, $data, $user));
                }
                if ($action === 'add_note') {
                    rvit_json_response(rvit_repo_add_note('career_application', $id, (string)($data['note'] ?? ''), $user));
                }
                if ($action === 'archive' || $action === 'restore') {
                    rvit_json_response(rvit_repo_archive_career($id, $action === 'archive', $user));
                }
                rvit_json_response(['ok' => false, 'error' => 'Unsupported careers action.'], 400);

            case 'positions':
                rvit_auth_require_api('positions.manage');
                if ($action === 'save') {
                    $res = rvit_repo_save_position($data, $user);
                    rvit_json_response($res, $res['ok'] ? 200 : 422);
                }
                if ($action === 'delete') {
                    rvit_json_response(rvit_repo_delete_position((int)($data['id'] ?? 0), $user));
                }
                rvit_json_response(['ok' => false, 'error' => 'Unsupported positions action.'], 400);

            case 'portfolio':
                rvit_auth_require_api('portfolio.manage');
                if ($action === 'save') {
                    $res = rvit_repo_save_portfolio($data, $user);
                    rvit_json_response($res, $res['ok'] ? 200 : 422);
                }
                if ($action === 'delete') {
                    rvit_json_response(rvit_repo_delete_portfolio((int)($data['id'] ?? 0), $user));
                }
                rvit_json_response(['ok' => false, 'error' => 'Unsupported portfolio action.'], 400);

            case 'services':
                rvit_auth_require_api('services.manage');
                if ($action === 'save') {
                    $res = rvit_repo_save_service($data, $user);
                    rvit_json_response($res, $res['ok'] ? 200 : 422);
                }
                if ($action === 'delete') {
                    rvit_json_response(rvit_repo_delete_service((int)($data['id'] ?? 0), $user));
                }
                rvit_json_response(['ok' => false, 'error' => 'Unsupported services action.'], 400);

            case 'faqs':
                rvit_auth_require_api('faqs.manage');
                if ($action === 'save') {
                    $res = rvit_repo_save_faq($data, $user);
                    rvit_json_response($res, $res['ok'] ? 200 : 422);
                }
                if ($action === 'delete') {
                    rvit_json_response(rvit_repo_delete_faq((int)($data['id'] ?? 0), $user));
                }
                rvit_json_response(['ok' => false, 'error' => 'Unsupported faqs action.'], 400);

            case 'company':
                rvit_auth_require_api('company.manage');
                rvit_json_response(rvit_repo_save_company_settings($data, $user));

            case 'socials':
                rvit_auth_require_api('social.manage');
                $links = is_array($data['links'] ?? null) ? $data['links'] : [];
                $res = rvit_repo_save_social_links($links, $user);
                rvit_json_response($res, $res['ok'] ? 200 : 422);

            case 'talksy':
                rvit_auth_require_api('talksy.manage');
                rvit_json_response(rvit_repo_save_talksy_config($data, $user));

            case 'admin_users':
                rvit_auth_require_api('system.manage');
                if ($action === 'save') {
                    $res = rvit_repo_save_admin_user($data, $user);
                    rvit_json_response($res, $res['ok'] ? 200 : 422);
                }
                if ($action === 'revoke_sessions') {
                    rvit_json_response(rvit_repo_revoke_user_sessions((int)($data['id'] ?? 0), $user));
                }
                rvit_json_response(['ok' => false, 'error' => 'Unsupported admin_users action.'], 400);

            case 'settings':
                rvit_auth_require_api('profile.manage');
                if ($action === 'change_password') {
                    $res = rvit_auth_change_password(
                        (int)$user['id'],
                        (string)($data['current_password'] ?? ''),
                        (string)($data['new_password'] ?? '')
                    );
                    rvit_json_response($res, $res['ok'] ? 200 : 422);
                }
                if ($action === 'verify_backup') {
                    rvit_auth_require_api('system.manage');
                    $payload = is_array($data['backup'] ?? null) ? $data['backup'] : [];
                    $res = rvit_repo_verify_backup_json($payload);
                    rvit_log_activity('BACKUP_INTEGRITY_CHECKED', 'backup', 'json', ['ok' => $res['ok']], $user);
                    rvit_json_response($res, $res['ok'] ? 200 : 422);
                }
                rvit_json_response(['ok' => false, 'error' => 'Unsupported settings action.'], 400);

            default:
                rvit_json_response(['ok' => false, 'error' => 'Unknown resource.'], 404);
        }
    }

    rvit_json_response(['ok' => false, 'error' => 'Method not allowed.'], 405);
} catch (PDOException $e) {
    rvit_json_response([
        'ok' => false,
        'error' => 'Database error. Ensure MySQL credentials in .env are configured and php/database/migrate.php has been executed.',
    ], 500);
} catch (Throwable $e) {
    rvit_json_response(['ok' => false, 'error' => 'Unexpected server error occurred.'], 500);
}
