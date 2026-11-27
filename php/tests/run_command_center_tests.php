<?php
declare(strict_types=1);

/**
 * RVITians Command Center — Pure PHP 8.2+ Integration Test Suite (MySQL/MariaDB PDO)
 *
 * Run on your PHP 8.2+ / MySQL 8.0+ or MariaDB 10.6+ environment:
 *   php php/tests/run_command_center_tests.php
 *
 * Verifies Schema Migrations (001-003), RBAC, Notifications, Inquiry CRM, Project Request Triage,
 * Active Projects, Client-Visible Update/Attachment Redaction, Career ATS, Website CMS, CSV Hardening,
 * and Pure-PHP Logical Backup + Integrity Verification, cleaning up synthetic records afterward.
 */

require_once dirname(__DIR__) . '/config.php';
require_once dirname(__DIR__) . '/database/migrate.php';
require_once dirname(__DIR__) . '/includes/repository.php';

$passed = 0;
$failed = 0;
$cleanup = [
    'inquiries' => [],
    'requests' => [],
    'active_projects' => [],
    'careers' => [],
    'portfolio' => [],
    'services' => [],
    'positions' => [],
    'faqs' => [],
    'attachments' => [],
    'notifications' => [],
];

function rvit_assert(bool $condition, string $label): void
{
    global $passed, $failed;
    if ($condition) {
        $passed++;
        echo "  [PASS] {$label}\n";
    } else {
        $failed++;
        fwrite(STDERR, "  [FAIL] {$label}\n");
    }
}

echo "=== RVITians Command Center — Pure PHP + MySQL Verification Suite ===\n";

try {
    $pdo = rvit_db();
    rvit_assert(true, 'PDO MySQL/MariaDB connection established');

    // 1. Migrations & idempotency (001, 002, 003)
    $mig1 = rvit_run_migrations($pdo);
    $mig2 = rvit_run_migrations($pdo);
    rvit_assert(empty($mig2['appliedMigrations']), 'SQL migrations (001-003) are idempotent on re-run');

    // 2. Super Admin bootstrap & RBAC permission matrix
    $superAdmin = $pdo->query("SELECT * FROM admin_users WHERE role = 'super_admin' AND is_active = 1 LIMIT 1")->fetch();
    rvit_assert($superAdmin !== false, 'At least one active Super Admin exists');
    $actor = [
        'id' => (int)$superAdmin['id'],
        'full_name' => (string)$superAdmin['full_name'],
        'email' => (string)$superAdmin['email'],
        'role' => (string)$superAdmin['role'],
    ];

    rvit_assert(rvit_user_can($actor, 'system.manage'), 'Super Admin has wildcard RBAC permission');
    rvit_assert(rvit_user_can(['role' => 'hr_manager'], 'careers.manage'), 'HR Manager can manage careers');
    rvit_assert(!rvit_user_can(['role' => 'hr_manager'], 'system.manage'), 'HR Manager cannot access system/backup administration');
    rvit_assert(rvit_user_can(['role' => 'content_manager'], 'portfolio.manage'), 'Content Manager can manage portfolio CMS');
    rvit_assert(!rvit_user_can(['role' => 'developer'], 'system.manage'), 'Developer cannot manage admin users or backups');

    // 3. Password hashing & verification
    $testHash = rvit_password_hash('RVIT-Strong-Pass-2026!');
    rvit_assert(password_verify('RVIT-Strong-Pass-2026!', $testHash), 'Argon2id/Bcrypt password hash verifies cleanly');
    rvit_assert(!password_verify('wrong-password', $testHash), 'Wrong password rejected');

    // 4. Inquiry CRM: Budget + Pagination + Filters + Notes + Archive/Restore + Convert + Permanent Delete
    $uniq = bin2hex(random_bytes(4));
    $inqRes = rvit_repo_create_inquiry([
        'fullName' => 'Test Client ' . $uniq,
        'email' => "client.{$uniq}@example.com",
        'phone' => '+91 98765 43210',
        'companyName' => 'Acme Test Corp',
        'serviceRequired' => 'Custom Software Development',
        'budget' => '$15,000 - $50,000',
        'projectDescription' => 'We need an enterprise multi-tenant ERP and client portal built with PHP and MySQL.',
    ]);
    rvit_assert(!empty($inqRes['ok']) && !empty($inqRes['id']), 'Contact Inquiry with budget created in MySQL');
    $inqId = (int)$inqRes['id'];
    $cleanup['inquiries'][] = $inqId;

    $pagedInq = rvit_repo_list_inquiries_paged([
        'q' => $uniq,
        'service' => 'Custom Software Development',
        'sort_by' => 'created_at',
        'sort_dir' => 'DESC',
        'page' => 1,
        'per_page' => 10,
    ]);
    rvit_assert(
        $pagedInq['total'] >= 1
        && count($pagedInq['items']) >= 1
        && ($pagedInq['items'][0]['budget'] ?? '') === '$15,000 - $50,000',
        'Paged Inquiry CRM query returns budget, total count, and filtered rows'
    );

    $updInq = rvit_repo_update_inquiry($inqId, [
        'status' => 'contacted',
        'priority' => 'high',
        'budget' => '$20,000 - $40,000',
        'note' => 'Initial discovery call completed.',
    ], $actor);
    rvit_assert(
        !empty($updInq['ok'])
        && $updInq['record']['status'] === 'contacted'
        && $updInq['record']['priority'] === 'high'
        && $updInq['record']['budget'] === '$20,000 - $40,000'
        && count($updInq['record']['notes']) >= 1,
        'Inquiry status, priority, budget, and internal note persisted'
    );

    $archInq = rvit_repo_archive_inquiry($inqId, true, $actor);
    rvit_assert(!empty($archInq['ok']) && (int)$archInq['record']['is_archived'] === 1, 'Inquiry archived');
    $restInq = rvit_repo_archive_inquiry($inqId, false, $actor);
    rvit_assert(!empty($restInq['ok']) && (int)$restInq['record']['is_archived'] === 0, 'Inquiry restored');

    // Temporary inquiry & request permanent deletion check
    $tmpInq = rvit_repo_create_inquiry([
        'fullName' => 'Delete Me ' . $uniq,
        'email' => "del.{$uniq}@example.com",
        'phone' => '+91 90000 00000',
        'serviceRequired' => 'General Technology Inquiry',
        'projectDescription' => 'Temporary synthetic inquiry specifically for permanent delete test.',
    ]);
    $delInqRes = rvit_repo_delete_inquiry_permanent((int)$tmpInq['id'], $actor);
    rvit_assert(!empty($delInqRes['ok']) && rvit_repo_get_inquiry((int)$tmpInq['id']) === null, 'Permanent inquiry delete removes record cleanly');

    $convRes = rvit_repo_convert_inquiry_to_request($inqId, $actor);
    rvit_assert(!empty($convRes['ok']) && !empty($convRes['request']['id']), 'Inquiry converted to Project Request');
    $reqId = (int)$convRes['request']['id'];
    $reqRef = (string)$convRes['request']['referenceId'];
    $cleanup['requests'][] = $reqId;

    $tmpReq = rvit_repo_create_project_request([
        'clientName' => 'Delete Req ' . $uniq,
        'email' => "delreq.{$uniq}@example.com",
        'projectTitle' => 'Disposable Test Brief ' . $uniq,
        'projectGoal' => 'Disposable project request for verifying permanent delete support.',
    ]);
    $delReqRes = rvit_repo_delete_request_permanent((int)$tmpReq['id'], $actor);
    rvit_assert(!empty($delReqRes['ok']) && rvit_repo_get_request_by_id((int)$tmpReq['id']) === null, 'Permanent project request delete removes record cleanly');

    // 5. Notifications check (generated automatically for inquiry & request)
    $notifs = rvit_repo_list_notifications(false, 50);
    $matchedNotifs = array_values(array_filter($notifs['items'], static fn(array $n): bool => str_contains((string)($n['message'] ?? ''), $uniq)));
    rvit_assert(count($matchedNotifs) >= 1, 'Admin notification persisted for new inquiry / request');
    if (!empty($matchedNotifs[0]['id'])) {
        $nid = (int)$matchedNotifs[0]['id'];
        $cleanup['notifications'][] = $nid;
        $markOne = rvit_repo_mark_notification_read($nid);
        rvit_assert(!empty($markOne['ok']), 'Notification mark-as-read succeeds');
    }

    // 6. Project Request Triage, Messaging, Promotion & Client-Visible Tracking Redaction
    $triage = rvit_repo_triage_request($reqRef, 'ASK_QUESTIONS', 'Please confirm expected concurrent user count.', $actor);
    rvit_assert(!empty($triage['ok']) && $triage['record']['status'] === 'questions_sent', 'Project Request triage updated status and logged developer message');

    $msg = rvit_repo_post_request_message($reqRef, 'client', 'Test Client', 'Expected concurrency is 2,500 daily users.', null);
    rvit_assert(!empty($msg['ok']) && count($msg['record']['messages']) >= 3, 'Client/Developer conversation thread persisted');

    $promoted = rvit_repo_promote_request_to_active_project($reqId, $actor);
    rvit_assert(!empty($promoted['ok']) && !empty($promoted['record']['id']), 'Accepted Project Request promoted to Active Project');
    $apId = (int)$promoted['record']['id'];
    $cleanup['active_projects'][] = $apId;

    $apUpdStatus = rvit_repo_update_active_project($apId, [
        'status' => 'delayed',
        'delay_reason' => 'Waiting on client SSO sandbox credentials.',
    ], $actor);
    rvit_assert(!empty($apUpdStatus['ok']) && $apUpdStatus['record']['delay_reason'] === 'Waiting on client SSO sandbox credentials.', 'Active Project delay_reason and lifecycle status persisted');

    $apRecord = rvit_repo_get_active_project($apId);
    rvit_assert($apRecord !== null && count($apRecord['milestones']) >= 1, 'Active Project initialized with delivery milestones');
    $firstMsId = (int)$apRecord['milestones'][0]['id'];
    $msUpd = rvit_repo_save_milestone($apId, ['milestone_id' => $firstMsId, 'status' => 'completed'], $actor);
    rvit_assert(!empty($msUpd['ok']) && (int)$msUpd['record']['progress_percent'] > 0, 'Completing milestone recalculates project progress % automatically');

    $internalMarker = 'INTERNAL_SECRET_' . $uniq;
    $clientMarker = 'CLIENT_MILESTONE_' . $uniq;
    rvit_repo_add_project_update($apId, $internalMarker, 'general', $actor, false);
    rvit_repo_add_project_update($apId, $clientMarker, 'milestone', $actor, true);

    $confAttId = rvit_save_attachment_record([
        'original_name' => "internal-audit-{$uniq}.pdf",
        'stored_name' => "projects/internal-audit-{$uniq}.pdf",
        'mime_type' => 'application/pdf',
        'file_size' => 1024,
    ], ['active_project_id' => $apId, 'uploaded_by_role' => 'admin', 'uploaded_by_name' => $actor['full_name'], 'is_confidential' => true]);
    $sharedAttId = rvit_save_attachment_record([
        'original_name' => "client-spec-{$uniq}.pdf",
        'stored_name' => "projects/client-spec-{$uniq}.pdf",
        'mime_type' => 'application/pdf',
        'file_size' => 2048,
    ], ['active_project_id' => $apId, 'uploaded_by_role' => 'admin', 'uploaded_by_name' => $actor['full_name'], 'is_confidential' => true]);
    $cleanup['attachments'][] = $confAttId;
    $cleanup['attachments'][] = $sharedAttId;
    rvit_repo_toggle_attachment_confidential($apId, $sharedAttId, false, $actor);

    $trackBundle = rvit_repo_get_client_tracking_bundle($reqRef);
    $clientTexts = implode(' ', array_column($trackBundle['activeProject']['clientUpdates'] ?? [], 'update_text'));
    $clientFiles = implode(' ', array_column($trackBundle['activeProject']['clientFiles'] ?? [], 'original_name'));
    rvit_assert(
        $trackBundle !== null
        && !array_key_exists('notes', $trackBundle)
        && !array_key_exists('trackingTokenHash', $trackBundle)
        && !empty($trackBundle['activeProject'])
        && str_contains($clientTexts, $clientMarker)
        && !str_contains($clientTexts, $internalMarker)
        && str_contains($clientFiles, "client-spec-{$uniq}.pdf")
        && !str_contains($clientFiles, "internal-audit-{$uniq}.pdf"),
        'Client tracking bundle redacts internal notes, internal project updates, and confidential attachments'
    );

    // 7. Career Applications ATS (skills, experienceYears, position filter, interview scheduling)
    $carRes = rvit_repo_create_career_application([
        'fullName' => 'Candidate ' . $uniq,
        'email' => "candidate.{$uniq}@example.com",
        'phone' => '+91 91234 56789',
        'track' => 'Full-Stack Software Engineer',
        'skills' => 'PHP 8.2, MySQL, React, Docker',
        'experienceYears' => '5 Years',
        'portfolioUrl' => 'https://example.com/portfolio',
        'githubUrl' => 'https://github.com/example-dev',
        'linkedinUrl' => 'https://linkedin.com/in/example-dev',
        'resumeSummary' => 'Senior PHP 8.2, MySQL, distributed architecture and frontend engineering experience over 5 years.',
    ]);
    rvit_assert(!empty($carRes['ok']) && !empty($carRes['id']), 'Career Application with skills & experience persisted');
    $carId = (int)$carRes['id'];
    $cleanup['careers'][] = $carId;

    $filteredCareers = rvit_repo_list_careers(['q' => $uniq, 'position' => 'Full-Stack Software Engineer']);
    rvit_assert(
        count($filteredCareers) === 1
        && ($filteredCareers[0]['skills'] ?? '') === 'PHP 8.2, MySQL, React, Docker'
        && ($filteredCareers[0]['experience_years'] ?? '') === '5 Years',
        'Career ATS filters by position and returns skills + experience_years'
    );

    $carUpd = rvit_repo_update_career($carId, [
        'status' => 'interview_scheduled',
        'interview_date' => '2026-06-15 10:30:00',
        'note' => 'Strong systems design background; scheduled technical panel.',
    ], $actor);
    rvit_assert(
        !empty($carUpd['ok'])
        && $carUpd['record']['status'] === 'interview_scheduled'
        && !empty($carUpd['record']['interview_date'])
        && count($carUpd['record']['notes']) >= 1,
        'Career ATS stage, normalized interview date, and note persisted'
    );

    // 8. CMS Publishing Workflow, SEO, GitHub URLs, CTAs & Attribution
    $portRes = rvit_repo_save_portfolio([
        'title' => 'Synthetic Case Study ' . $uniq,
        'short_description' => 'Automated integration test portfolio project.',
        'category' => 'Enterprise Systems',
        'github_url' => 'https://github.com/rvitians/synthetic-case-study',
        'seo_title' => 'Synthetic Case Study SEO | RVITians',
        'seo_description' => 'SEO meta summary for synthetic portfolio project.',
        'status' => 'unpublished',
    ], $actor);
    rvit_assert(!empty($portRes['ok']) && !empty($portRes['id']), 'Portfolio CMS saves unpublished state, GitHub URL, and SEO fields');
    $cleanup['portfolio'][] = (int)$portRes['id'];

    $svcRes = rvit_repo_save_service([
        'title' => 'Synthetic Service ' . $uniq,
        'summary' => 'Automated integration test service.',
        'cta_text' => 'Book Architecture Call',
        'cta_url' => 'chat.php?service=architecture',
        'status' => 'draft',
    ], $actor);
    rvit_assert(!empty($svcRes['ok']) && !empty($svcRes['id']), 'Service CMS saves custom CTA text/URL and draft workflow state');
    $cleanup['services'][] = (int)$svcRes['id'];

    $posRes = rvit_repo_save_position([
        'title' => 'Synthetic Engineer ' . $uniq,
        'employment_type' => 'Contract',
        'description' => 'Automated integration test open position.',
        'status' => 'paused',
    ], $actor);
    rvit_assert(!empty($posRes['ok']) && !empty($posRes['id']), 'Open Position CMS saves employment_type and paused state');
    $cleanup['positions'][] = (int)$posRes['id'];

    $faqRes = rvit_repo_save_faq([
        'question' => 'Synthetic FAQ ' . $uniq . '?',
        'answer' => 'Synthetic FAQ answer body.',
        'status' => 'archived',
    ], $actor);
    rvit_assert(!empty($faqRes['ok']) && !empty($faqRes['id']), 'FAQ CMS saves archived state');
    $cleanup['faqs'][] = (int)$faqRes['id'];

    $bundle = rvit_public_site_bundle();
    rvit_assert(!empty($bundle['dbReady']) && is_array($bundle['services']) && is_array($bundle['socials']), 'Public website live CMS bundle returns structured MySQL data');

    // 9. Dashboard Range Trends, Global Search, Clients, CSV Hardening, Backup Manifest & Verifier
    $overview30 = rvit_repo_dashboard_overview('30d');
    rvit_assert(
        isset($overview30['kpis']['totalInquiries'], $overview30['kpis']['activeProjects'], $overview30['trends']['inquiries14d'], $overview30['breakdowns']['requestsByStatus']),
        'Dashboard 30d overview computes KPIs, 14-day inquiry trend, and status breakdowns'
    );

    $search = rvit_repo_global_search($uniq);
    rvit_assert(count($search['inquiries']) >= 1 && count($search['careers']) >= 1, 'Global search locates inquiries and career records');

    $clients = rvit_repo_list_clients($uniq);
    rvit_assert(count($clients) >= 1 && $clients[0]['activeProjectsCount'] >= 1, 'Unified Clients & Leads directory aggregates inquiries, requests, and active projects');

    $safeCell = rvit_escape_csv_cell('=CMD|"/C calc"!A0');
    rvit_assert(str_starts_with($safeCell, '"\''), 'CSV export neutralizes spreadsheet formula injection');

    $csv = rvit_repo_export_csv('inquiries');
    rvit_assert(str_contains($csv, 'Budget') && str_contains($csv, $uniq), 'CSV export includes budget column and real MySQL inquiry rows');

    $manifest = rvit_repo_backup_manifest();
    rvit_assert($manifest['tableCount'] >= 19 && $manifest['totalRows'] >= 1, 'Backup manifest reports table inventory and row counts');

    $backupSql = rvit_repo_generate_backup_sql();
    rvit_assert(str_contains($backupSql, 'SET FOREIGN_KEY_CHECKS = 0;') && str_contains($backupSql, 'INSERT INTO `company_settings`'), 'Pure-PHP SQL logical backup generates valid dump');

    $backupJson = rvit_repo_generate_backup_json();
    $verifyGood = rvit_repo_verify_backup_json($backupJson);
    $tamperedJson = $backupJson;
    $tamperedJson['checksumSha256'] = str_repeat('0', 64);
    $verifyBad = rvit_repo_verify_backup_json($tamperedJson);
    rvit_assert(
        isset($backupJson['tables']['project_requests'], $backupJson['checksumSha256'])
        && !empty($verifyGood['ok'])
        && empty($verifyBad['ok']),
        'Pure-PHP JSON backup passes valid SHA-256 verification and rejects tampered checksums'
    );

    $logs = rvit_repo_list_activity_logs(['q' => $reqRef, 'admin_user_id' => (int)$actor['id']]);
    rvit_assert(count($logs) >= 1, 'Audit trail filters activity logs by query and admin_user_id');
} catch (Throwable $e) {
    $failed++;
    fwrite(STDERR, "  [EXCEPTION] " . $e->getMessage() . " in " . $e->getFile() . ":" . $e->getLine() . "\n");
} finally {
    // Cleanup synthetic test data cleanly
    try {
        $pdo = rvit_db();
        foreach ($cleanup['attachments'] as $id) {
            $pdo->prepare('DELETE FROM project_attachments WHERE id = ?')->execute([$id]);
        }
        foreach ($cleanup['notifications'] as $id) {
            $pdo->prepare('DELETE FROM admin_notifications WHERE id = ?')->execute([$id]);
        }
        foreach ($cleanup['active_projects'] as $id) {
            $pdo->prepare('DELETE FROM active_projects WHERE id = ?')->execute([$id]);
        }
        foreach ($cleanup['inquiries'] as $id) {
            $pdo->prepare('DELETE FROM internal_notes WHERE entity_type = "inquiry" AND entity_id = ?')->execute([$id]);
            $pdo->prepare('DELETE FROM contact_inquiries WHERE id = ?')->execute([$id]);
        }
        foreach ($cleanup['requests'] as $id) {
            $pdo->prepare('DELETE FROM internal_notes WHERE entity_type = "project_request" AND entity_id = ?')->execute([$id]);
            $pdo->prepare('DELETE FROM project_requests WHERE id = ?')->execute([$id]);
        }
        foreach ($cleanup['careers'] as $id) {
            $pdo->prepare('DELETE FROM internal_notes WHERE entity_type = "career_application" AND entity_id = ?')->execute([$id]);
            $pdo->prepare('DELETE FROM career_applications WHERE id = ?')->execute([$id]);
        }
        foreach ($cleanup['portfolio'] as $id) {
            $pdo->prepare('DELETE FROM portfolio_projects WHERE id = ?')->execute([$id]);
        }
        foreach ($cleanup['services'] as $id) {
            $pdo->prepare('DELETE FROM services WHERE id = ?')->execute([$id]);
        }
        foreach ($cleanup['positions'] as $id) {
            $pdo->prepare('DELETE FROM career_positions WHERE id = ?')->execute([$id]);
        }
        foreach ($cleanup['faqs'] as $id) {
            $pdo->prepare('DELETE FROM faqs WHERE id = ?')->execute([$id]);
        }
    } catch (Throwable $cleanupErr) {
        fwrite(STDERR, "  [WARN] Cleanup warning: " . $cleanupErr->getMessage() . "\n");
    }
}

echo "\nSummary: {$passed} passed, {$failed} failed.\n";
exit($failed === 0 ? 0 : 1);
