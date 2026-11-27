<?php
declare(strict_types=1);

/**
 * RVITians Enterprise SaaS Platform (PHP 8.1+) Automated Verification Suite
 * Run from CLI: php php/tests/run_e2e_tests.php
 */

require_once dirname(__DIR__) . '/config.php';
require_once dirname(__DIR__) . '/includes/scoping_engine.php';

$passed = 0;
$failed = 0;

function assert_true(bool $condition, string $label): void
{
    global $passed, $failed;
    if ($condition) {
        $passed += 1;
        echo "[PASS] {$label}\n";
    } else {
        $failed += 1;
        echo "[FAIL] {$label}\n";
    }
}

// 1. Test 4-stage conversational scoping
$draft = rvit_empty_draft();
$t1 = rvit_scope_turn('My name is Rahul Kumar from Bella Italia Bistro', $draft);
assert_true($t1['draft']['clientName'] === 'Rahul Kumar', 'Stage 1 extracts clientName');
assert_true($t1['draft']['organization'] === 'Bella Italia Bistro', 'Stage 1 extracts organization');
assert_true($t1['readyToSubmit'] === false, 'Stage 1 is not readyToSubmit yet');

$t2 = rvit_scope_turn('Create a restaurant website with online ordering and table reservations', $t1['draft']);
assert_true($t2['draft']['projectType'] === 'Restaurant & Hospitality Web Portal', 'Stage 2 classifies restaurant portal');
assert_true(in_array('Interactive menu & online ordering', $t2['draft']['features'], true), 'Stage 2 extracts online ordering feature');
assert_true(str_contains($t2['reply'], 'email address or phone number'), 'Stage 2 asks for contact info');

$t3 = rvit_scope_turn('rahul@bellaitalia.com', $t2['draft']);
assert_true($t3['draft']['email'] === 'rahul@bellaitalia.com', 'Stage 3 extracts email');
assert_true($t3['readyToSubmit'] === true, 'Stage 3 reaches readyToSubmit=true');
assert_true(str_contains($t3['reply'], 'CONFIRM & SEND TO RVITIANS'), 'Stage 3 directs user to Confirm & Send');

// 2. Test guardrails & reply sanitization
$guard = rvit_scope_turn('How many developers work at RVITians and what is your exact hourly rate?', $draft);
assert_true($guard['guardrailTriggered'] === true, 'Guardrail triggers on headcount/pricing query');
assert_true(rvit_clean_assistant_reply('<think>Let me check internal notes</think>Hello Rahul! What would you like to build today?') === 'Hello Rahul! What would you like to build today?', 'clean_assistant_reply strips <think> tags');

// 3. Test isolated submission, duplicate suppression, token auth, triage & messaging
$tmpDir = sys_get_temp_dir() . '/rvit-php-test-' . bin2hex(random_bytes(4));
mkdir($tmpDir, 0755, true);

$sub1 = rvit_submit_project_request($t3['draft'], $tmpDir);
assert_true($sub1['ok'] === true && str_starts_with($sub1['referenceId'], 'RVIT-'), 'Submission creates valid RVIT-YYYY-XXXXX record');
assert_true(strlen($sub1['trackingToken']) === 32, 'Submission issues 32-char client tracking token');

$dup = rvit_submit_project_request($t3['draft'], $tmpDir);
assert_true($dup['ok'] === true && $dup['duplicateSuppressed'] === true && $dup['referenceId'] === $sub1['referenceId'], 'Duplicate submission is suppressed cleanly');

$loaded = rvit_load_request($sub1['referenceId'], $tmpDir);
assert_true($loaded !== null && rvit_verify_client_token($loaded, $sub1['trackingToken']), 'Tracking token verifies against stored hash');
assert_true($loaded !== null && !rvit_verify_client_token($loaded, 'invalid-token'), 'Wrong tracking token is rejected');

$triage = rvit_triage_project_request($sub1['referenceId'], 'ACCEPT', 'Pod assigned for kickoff.', 'Lead Architect', $tmpDir);
assert_true($triage['ok'] === true && $triage['record']['status'] === 'accepted', 'Admin triage transitions request status to accepted');

$msgRes = rvit_post_request_message($sub1['referenceId'], 'client', 'Rahul Kumar', 'Ready for kickoff Monday.', $tmpDir);
assert_true($msgRes['ok'] === true && count($msgRes['record']['messages']) >= 3, 'Client follow-up message appends to thread');

// 4. Test rate limiter
$rlDir = $tmpDir . '/rl';
$r1 = rvit_check_rate_limit('test-bucket', 2, 60, $rlDir);
$r2 = rvit_check_rate_limit('test-bucket', 2, 60, $rlDir);
$r3 = rvit_check_rate_limit('test-bucket', 2, 60, $rlDir);
assert_true($r1['allowed'] === true && $r2['allowed'] === true && $r3['allowed'] === false, 'Sliding-window rate limiter blocks 3rd call when limit=2');

// 5. Test lead CRM CRUD, CSV formula-injection escaping & telemetry stats
$crmStorage = $tmpDir . '/crm';
mkdir($crmStorage . '/requests', 0755, true);
file_put_contents($crmStorage . '/requests/index.json', '[]');
file_put_contents($crmStorage . '/careers.json', '[]');
file_put_contents($crmStorage . '/inquiries.json', json_encode([
    [
        'referenceId' => 'RVT-20260101-0001',
        'fullName' => '=CMD("calc")',
        'companyName' => 'Test Corp',
        'email' => 'lead@testcorp.example',
        'phone' => '+919900112233',
        'serviceRequired' => 'Cloud Solutions',
        'projectDescription' => 'Need Kubernetes migration.',
        'submittedAt' => gmdate('c'),
    ],
]));

$upd = rvit_update_inquiry('RVT-20260101-0001', ['status' => 'qualified', 'internalNotes' => 'Discovery scheduled'], $crmStorage);
assert_true($upd['ok'] === true && $upd['record']['status'] === 'qualified', 'Lead inquiry update transitions status and notes');

$csv = rvit_export_records_csv('inquiries', $crmStorage);
assert_true(str_contains($csv, "\"'=CMD("), 'CSV export neutralizes spreadsheet formula injection');

$stats = rvit_system_stats($crmStorage);
assert_true($stats['totalInquiries'] === 1 && $stats['storageWritable'] === true, 'System stats reports accurate counts and writable storage');

$del = rvit_delete_record('inquiry', 'RVT-20260101-0001', $crmStorage);
assert_true($del['ok'] === true && count(rvit_read_json_list($crmStorage . '/inquiries.json')) === 0, 'Lead inquiry delete removes target record');

// Cleanup temp directory
$cleanTree = static function (string $path) use (&$cleanTree): void {
    foreach (glob($path . '/*') ?: [] as $item) {
        if (is_dir($item)) {
            $cleanTree($item);
        } else {
            @unlink($item);
        }
    }
    @rmdir($path);
};
$cleanTree($tmpDir);

echo "\nResults: {$passed} passed, {$failed} failed.\n";
exit($failed > 0 ? 1 : 0);

