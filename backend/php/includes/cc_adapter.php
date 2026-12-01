<?php
declare(strict_types=1);

/**
 * RVITians Command Center — Type-Safe Adapter Layer
 * Maps MySQL PDO repository rows/structures to the exact JSON shapes expected
 * by the React/TypeScript Command Center & Talksy AI frontend.
 */

function rvit_cc_map_notes(array $rows): array
{
    return array_map(static fn(array $n): array => [
        'id' => (string)($n['id'] ?? ''),
        'authorName' => (string)($n['author_name'] ?? $n['authorName'] ?? 'Admin'),
        'body' => (string)($n['body'] ?? ''),
        'createdAt' => (string)($n['created_at'] ?? $n['createdAt'] ?? ''),
    ], $rows);
}

function rvit_cc_format_inquiry(array $r): array
{
    $notes = is_array($r['notes'] ?? null) ? rvit_cc_map_notes($r['notes']) : [];
    if ($notes === [] && !empty($r['id'])) {
        $notes = rvit_cc_map_notes(rvit_repo_get_notes('inquiry', (int)$r['id']));
    }
    return [
        'id' => (string)($r['id'] ?? ''),
        'referenceId' => (string)($r['reference_id'] ?? ''),
        'fullName' => (string)($r['full_name'] ?? ''),
        'email' => (string)($r['email'] ?? ''),
        'phone' => (string)($r['phone'] ?? ''),
        'companyName' => (string)($r['company_name'] ?? ''),
        'serviceRequired' => (string)($r['service_required'] ?? ''),
        'budget' => (string)($r['budget'] ?? ''),
        'projectDescription' => (string)($r['project_description'] ?? ''),
        'status' => (string)($r['status'] ?? 'new'),
        'priority' => (string)($r['priority'] ?? 'normal'),
        'isArchived' => (bool)($r['is_archived'] ?? false),
        'notes' => $notes,
        'submittedAt' => (string)($r['created_at'] ?? ''),
        'updatedAt' => (string)($r['updated_at'] ?? $r['created_at'] ?? ''),
    ];
}

function rvit_cc_map_request_status_to_ui(string $dbStatus): string
{
    return match ($dbStatus) {
        'pending_review' => 'submitted',
        'in_review', 'proposal_sent' => 'reviewing',
        'in_development', 'completed' => 'accepted',
        default => $dbStatus,
    };
}

function rvit_cc_format_request(array $r): array
{
    $messages = array_map(static fn(array $m): array => [
        'id' => (string)($m['id'] ?? ''),
        'sender' => (string)($m['senderRole'] ?? $m['sender_role'] ?? $m['sender'] ?? 'system'),
        'authorName' => (string)($m['authorName'] ?? $m['author_name'] ?? 'RVITians'),
        'content' => (string)($m['content'] ?? ''),
        'createdAt' => (string)($m['timestamp'] ?? $m['created_at'] ?? $m['createdAt'] ?? ''),
    ], is_array($r['messages'] ?? null) ? $r['messages'] : []);

    $attachments = array_map(static fn(array $a): array => [
        'name' => (string)($a['name'] ?? $a['original_name'] ?? 'file'),
        'sizeLabel' => isset($a['size']) ? (round(((int)$a['size']) / 1024, 1) . ' KB') : (string)($a['sizeLabel'] ?? 'File'),
    ], is_array($r['attachments'] ?? null) ? $r['attachments'] : []);

    $notes = is_array($r['notes'] ?? null) ? rvit_cc_map_notes($r['notes']) : [];
    $dbStatus = (string)($r['status'] ?? 'pending_review');

    $summaryParts = array_filter([
        'Service: ' . ((string)($r['recommendedService'] ?? 'Custom Software Development')),
        !empty($r['projectGoal']) ? 'Purpose: ' . (string)$r['projectGoal'] : '',
        !empty($r['features']) && is_array($r['features']) ? 'Features: ' . implode(', ', $r['features']) : '',
    ]);

    return [
        'referenceId' => (string)($r['referenceId'] ?? ''),
        'status' => rvit_cc_map_request_status_to_ui($dbStatus),
        'source' => (string)($r['source'] ?? 'Talksy AI'),
        'conversationSummary' => (string)($r['conversationSummary'] ?? implode(' | ', $summaryParts)),
        'draft' => [
            'clientName' => (string)($r['clientName'] ?? ''),
            'organization' => (string)($r['organization'] ?? ''),
            'email' => (string)($r['email'] ?? ''),
            'phone' => (string)($r['phone'] ?? ''),
            'projectTitle' => (string)($r['projectTitle'] ?? ''),
            'projectType' => (string)($r['projectType'] ?? ''),
            'projectGoal' => (string)($r['projectGoal'] ?? ''),
            'recommendedService' => (string)($r['recommendedService'] ?? 'Custom Software Development'),
            'recommendedPlatform' => (string)($r['recommendedPlatform'] ?? 'RVITians OpsSuite'),
            'features' => is_array($r['features'] ?? null) ? array_values($r['features']) : [],
            'additionalRequirements' => (string)($r['additionalRequirements'] ?? ''),
            'attachments' => $attachments,
            'budgetRange' => (string)($r['budgetRange'] ?? ''),
            'timeline' => (string)($r['timeline'] ?? ''),
            'deploymentPreference' => (string)($r['deploymentPreference'] ?? 'Cloud (AWS / Azure)'),
        ],
        'payloadHash' => (string)($r['dedupe_key'] ?? ''),
        'createdAt' => (string)($r['submittedAt'] ?? ''),
        'updatedAt' => (string)($r['updatedAt'] ?? ''),
        'triageNote' => (string)($r['triageNote'] ?? ''),
        'messages' => $messages,
        'meta' => [
            'assignedTo' => 'RVITians Core Pod',
            'priority' => (string)($r['priority'] ?? 'normal'),
            'isArchived' => (bool)($r['isArchived'] ?? false),
            'notes' => $notes,
            'updatedAt' => (string)($r['updatedAt'] ?? ''),
        ],
    ];
}

function rvit_cc_format_career(array $r): array
{
    $notes = is_array($r['notes'] ?? null) ? rvit_cc_map_notes($r['notes']) : [];
    if ($notes === [] && !empty($r['id'])) {
        $notes = rvit_cc_map_notes(rvit_repo_get_notes('career_application', (int)$r['id']));
    }
    return [
        'id' => (string)($r['id'] ?? ''),
        'referenceId' => (string)($r['reference_id'] ?? ''),
        'fullName' => (string)($r['full_name'] ?? ''),
        'email' => (string)($r['email'] ?? ''),
        'phone' => (string)($r['phone'] ?? ''),
        'track' => (string)($r['track'] ?? ''),
        'skills' => (string)($r['skills'] ?? ''),
        'experienceYears' => (string)($r['experience_years'] ?? ''),
        'portfolioUrl' => (string)($r['portfolio_url'] ?? ''),
        'githubUrl' => (string)($r['github_url'] ?? ''),
        'linkedinUrl' => (string)($r['linkedin_url'] ?? ''),
        'resumeSummary' => (string)($r['resume_summary'] ?? ''),
        'status' => (string)($r['status'] ?? 'new'),
        'interviewDate' => (string)($r['interview_date'] ?? ''),
        'isArchived' => (bool)($r['is_archived'] ?? false),
        'notes' => $notes,
        'submittedAt' => (string)($r['created_at'] ?? ''),
        'updatedAt' => (string)($r['updated_at'] ?? $r['created_at'] ?? ''),
    ];
}

function rvit_cc_format_active_project(array $r): array
{
    $id = (int)($r['id'] ?? 0);
    if (!isset($r['milestones']) && $id > 0) {
        $full = rvit_repo_get_active_project($id);
        if ($full !== null) {
            $r = $full;
        }
    }
    $dbStatus = (string)($r['status'] ?? 'planning');
    $uiStatus = match ($dbStatus) {
        'development', 'in_progress' => 'in_development',
        'deployment', 'qa_review' => 'testing',
        'deployed' => 'completed',
        'kickoff' => 'planning',
        default => $dbStatus,
    };

    $milestones = array_map(static fn(array $m): array => [
        'id' => (string)$m['id'],
        'title' => (string)$m['title'],
        'status' => ($m['status'] ?? 'pending') === 'blocked' ? 'pending' : (string)($m['status'] ?? 'pending'),
        'dueDate' => (string)($m['due_date'] ?? ''),
        'notes' => (string)($m['phase_name'] ?? ''),
    ], is_array($r['milestones'] ?? null) ? $r['milestones'] : []);

    $updates = array_map(static fn(array $u): array => [
        'id' => (string)$u['id'],
        'updateText' => (string)($u['content'] ?? ''),
        'updateType' => in_array($u['update_type'] ?? '', ['general', 'milestone', 'blocker', 'deployment'], true) ? (string)$u['update_type'] : 'general',
        'authorName' => (string)($u['author_name'] ?? 'Admin'),
        'isClientVisible' => (bool)($u['is_client_visible'] ?? false),
        'createdAt' => (string)($u['created_at'] ?? ''),
    ], is_array($r['updates'] ?? null) ? $r['updates'] : []);

    $files = array_map(static fn(array $f): array => [
        'id' => (string)$f['id'],
        'name' => (string)($f['original_name'] ?? 'file'),
        'sizeLabel' => isset($f['file_size']) ? (round(((int)$f['file_size']) / 1024, 1) . ' KB') : 'Spec',
        'uploadedBy' => (string)($f['uploaded_by_name'] ?? 'Admin'),
        'isConfidential' => (bool)($f['is_confidential'] ?? false),
        'createdAt' => (string)($f['created_at'] ?? ''),
    ], is_array($r['attachments'] ?? null) ? $r['attachments'] : []);

    return [
        'id' => (string)$r['id'],
        'projectCode' => (string)($r['project_code'] ?? ''),
        'sourceRequestRef' => (string)($r['source_request_ref'] ?? ''),
        'title' => (string)($r['title'] ?? ''),
        'clientName' => (string)($r['client_name'] ?? ''),
        'organization' => (string)($r['organization'] ?? ''),
        'assignedTeam' => (string)($r['assigned_team'] ?? ''),
        'leadDeveloper' => (string)($r['lead_developer'] ?? ''),
        'status' => $uiStatus,
        'delayReason' => (string)($r['delay_reason'] ?? ''),
        'progressPercent' => (int)($r['progress_percent'] ?? 0),
        'budget' => (string)($r['budget'] ?? ''),
        'startDate' => (string)($r['start_date'] ?? ''),
        'targetDate' => (string)($r['target_date'] ?? ''),
        'isArchived' => (bool)($r['is_archived'] ?? false),
        'milestones' => $milestones,
        'updates' => $updates,
        'files' => $files,
        'updatedAt' => (string)($r['updated_at'] ?? ''),
    ];
}

function rvit_cc_format_position(array $r): array
{
    $st = (string)($r['status'] ?? 'open');
    $applicantsCount = (int)($r['applicants_count'] ?? 0);
    $maxApplications = (int)($r['max_applications'] ?? 20);
    return [
        'id' => (string)$r['id'],
        'title' => (string)$r['title'],
        'department' => (string)($r['department'] ?? 'Engineering'),
        'arrangement' => (string)($r['employment_type'] ?? $r['experience_level'] ?? 'Full-Time'),
        'location' => (string)($r['location'] ?? 'Remote / Hybrid'),
        'summary' => (string)($r['description'] ?? ''),
        'skills' => is_array($r['requirements'] ?? null) ? array_values($r['requirements']) : [],
        'responsibilities' => is_array($r['responsibilities'] ?? null) ? array_values($r['responsibilities']) : [],
        'status' => in_array($st, ['open', 'paused', 'closed'], true) ? $st : 'open',
        'applicantsCount' => $applicantsCount,
        'maxApplications' => $maxApplications,
        'isFull' => $applicantsCount >= $maxApplications,
        'updatedAt' => (string)($r['updated_at'] ?? ''),
    ];
}

function rvit_cc_format_portfolio_admin(array $r): array
{
    $short = (string)($r['short_description'] ?? '');
    $full = (string)($r['full_description'] ?? '');
    return [
        'id' => (string)$r['id'],
        'slug' => (string)$r['slug'],
        'name' => (string)$r['title'],
        'classification' => (string)($r['classification'] ?? 'Featured Build'),
        'categoryLabel' => (string)($r['type_label'] ?? ''),
        'filterGroup' => rvit_repo_normalize_filter_group((string)$r['slug'], (string)($r['category'] ?? '')),
        'summary' => $short,
        'problemContext' => $short,
        'technicalImplementation' => $full ?: $short,
        'features' => is_array($r['highlights'] ?? null) ? array_values($r['highlights']) : [],
        'stack' => is_array($r['stack'] ?? null) ? array_values($r['stack']) : [],
        'teamMembers' => !empty($r['team_members']) && is_array($r['team_members'])
            ? array_values($r['team_members'])
            : (function_exists('rvit_portfolio_default_team')
                ? rvit_portfolio_default_team((string)($r['slug'] ?? ''), (string)($r['id'] ?? ''))
                : ['RVITians Engineering Pod']),
        'githubUrl' => (string)($r['github_url'] ?? ''),
        'liveUrl' => (string)($r['live_url'] ?? ''),
        'seoTitle' => (string)($r['seo_title'] ?? ''),
        'seoDescription' => (string)($r['seo_description'] ?? ''),
        'displayOrder' => (int)($r['sort_order'] ?? 0),
        'status' => (string)($r['status'] ?? 'published'),
        'updatedAt' => (string)($r['updated_at'] ?? ''),
    ];
}

function rvit_cc_read_ops(): array
{
    $opsFile = dirname(__DIR__) . '/storage/crew_ops.json';
    if (!is_file($opsFile)) {
        return [];
    }
    $raw = @file_get_contents($opsFile);
    $decoded = is_string($raw) ? json_decode($raw, true) : null;
    return is_array($decoded) ? $decoded : [];
}

function rvit_cc_format_service(array $r): array
{
    $extras = rvit_cc_read_ops()['cmsExtras'] ?? [];
    $featuredMap = is_array($extras['serviceFeatured'] ?? null) ? $extras['serviceFeatured'] : [];
    $idKey = (string)$r['id'];
    $isFeatured = array_key_exists($idKey, $featuredMap)
        ? (bool)$featuredMap[$idKey]
        : ((int)($r['sort_order'] ?? 99) <= 6);

    return [
        'id' => $idKey,
        'number' => (string)($r['service_number'] ?? '01'),
        'title' => (string)$r['title'],
        'tagline' => (string)$r['summary'],
        'description' => (string)($r['details'] ?: $r['summary']),
        'capabilities' => [],
        'technologies' => [],
        'ctaLabel' => (string)($r['cta_text'] ?? 'Discuss Service'),
        'ctaRoute' => (string)($r['cta_url'] ?? '/chat'),
        'isFeatured' => $isFeatured,
        'status' => ($r['status'] ?? 'published') === 'published' ? 'published' : 'draft',
        'updatedAt' => (string)($r['updated_at'] ?? ''),
    ];
}

function rvit_cc_format_faq(array $r): array
{
    return [
        'id' => (string)$r['id'],
        'question' => (string)$r['question'],
        'answer' => (string)$r['answer'],
        'category' => (string)($r['category'] ?? 'General'),
        'displayOrder' => (int)($r['sort_order'] ?? 0),
        'isPublished' => ($r['status'] ?? 'published') === 'published',
        'updatedAt' => (string)($r['updated_at'] ?? ''),
    ];
}

function rvit_cc_format_company(array $s): array
{
    $ext = rvit_cc_read_ops()['cmsExtras']['company'] ?? [];
    $ext = is_array($ext) ? $ext : [];
    return [
        'name' => (string)($s['company_name'] ?? 'RVITians'),
        'category' => (string)(($ext['category'] ?? '') !== '' ? $ext['category'] : 'Software Engineering & Technology Solutions'),
        'officialUrl' => (string)($s['website_url'] ?? 'https://rvitians.com'),
        'philosophy' => (string)($s['tagline'] ?? 'Building Technology. Creating Possibilities.'),
        'primaryStatement' => (string)(($ext['primaryStatement'] ?? '') !== '' ? $ext['primaryStatement'] : ($s['tagline'] ?? '')),
        'positioning' => (string)($s['description'] ?? ''),
        'email' => (string)($s['email'] ?? 'ravilla.vamsikrishna@gmail.com'),
        'phone' => (string)($s['phone'] ?? '+91 99512 22238'),
        'office' => (string)($s['short_office'] ?? 'RV Institute of Technology, Chebrolu'),
        'location' => (string)($s['office_address'] ?? ''),
        'businessHours' => (string)(($ext['businessHours'] ?? '') !== '' ? $ext['businessHours'] : 'Mon – Sat · 9:30 AM – 6:30 PM IST'),
        'heroCtaLabel' => (string)(($ext['heroCtaLabel'] ?? '') !== '' ? $ext['heroCtaLabel'] : 'Start a Project'),
        'announcementBanner' => (string)($s['footer_copyright'] ?? ''),
        'updatedAt' => gmdate('c'),
    ];
}

function rvit_cc_format_talksy(array $cfg): array
{
    $ext = rvit_cc_read_ops()['cmsExtras']['talksy'] ?? [];
    $ext = is_array($ext) ? $ext : [];
    $mode = match ((string)($cfg['availability_status'] ?? 'ready')) {
        'ready' => 'online',
        'busy' => 'busy',
        'waitlist' => 'waitlist',
        default => 'maintenance',
    };
    $quickReplies = array_key_exists('quickReplies', $ext) && is_array($ext['quickReplies'])
        ? array_values($ext['quickReplies'])
        : ['Build a SaaS Platform', 'Mobile App Development', 'AI & Workflow Automation', 'Enterprise ERP'];

    return [
        'isEnabled' => ($cfg['availability_status'] ?? 'ready') !== 'maintenance',
        'availabilityMode' => $mode,
        'statusMessage' => (string)($cfg['status_notice'] ?? ''),
        'acceptNewRequests' => (bool)($cfg['accept_new_requests'] ?? true),
        'intakeMode' => (string)(($ext['intakeMode'] ?? '') !== '' ? $ext['intakeMode'] : 'guided_scoping'),
        'welcomePrompt' => (string)($cfg['greeting_message'] ?? ''),
        'quickReplies' => $quickReplies,
        'dailyRequestLimit' => isset($ext['dailyRequestLimit']) ? (int)$ext['dailyRequestLimit'] : 40,
        'escalationEmail' => (string)(($ext['escalationEmail'] ?? '') !== '' ? $ext['escalationEmail'] : 'ravilla.vamsikrishna@gmail.com'),
        'updatedAt' => (string)($cfg['updated_at'] ?? gmdate('c')),
    ];
}

function rvit_cc_format_social_links(array $rows): array
{
    $allowed = ['instagram', 'facebook', 'youtube', 'github', 'linkedin', 'whatsapp'];
    $defaults = [
        'instagram' => ['label' => 'Instagram', 'url' => 'https://www.instagram.com/rvitians/', 'enabled' => true],
        'facebook' => ['label' => 'Facebook', 'url' => 'https://www.facebook.com/rvitians/', 'enabled' => true],
        'youtube' => ['label' => 'YouTube', 'url' => 'https://www.youtube.com/@rvitians', 'enabled' => true],
        'github' => ['label' => 'GitHub', 'url' => 'https://github.com/rvitians', 'enabled' => true],
        'linkedin' => ['label' => 'LinkedIn', 'url' => 'https://www.linkedin.com/company/rvitians/', 'enabled' => true],
        'whatsapp' => ['label' => 'WhatsApp Channel', 'url' => 'https://whatsapp.com/channel/0029VaRVITians', 'enabled' => true],
    ];
    $byKey = [];
    foreach ($rows as $r) {
        $key = strtolower((string)($r['platform_key'] ?? ''));
        if (in_array($key, $allowed, true)) {
            $byKey[$key] = [
                'id' => $key,
                'label' => (string)$r['label'],
                'url' => (string)$r['url'],
                'enabled' => (bool)$r['is_active'],
            ];
        }
    }
    $out = [];
    foreach ($allowed as $key) {
        $out[] = $byKey[$key] ?? ['id' => $key, 'label' => $defaults[$key]['label'], 'url' => $defaults[$key]['url'], 'enabled' => $defaults[$key]['enabled']];
    }
    return $out;
}

function rvit_cc_format_admin_user(array $r): array
{
    $role = (string)($r['role'] ?? 'member');
    $uiRole = match ($role) {
        'team_lead', 'developer' => 'developer_lead',
        'hr_manager' => 'recruiter',
        'content_manager' => 'operations_manager',
        default => $role,
    };
    $mainId = function_exists('rvit_repo_main_super_admin_id') ? rvit_repo_main_super_admin_id() : 1;
    return [
        'id' => (string)$r['id'],
        'fullName' => (string)($r['full_name'] ?? ''),
        'email' => (string)($r['email'] ?? ''),
        'role' => $uiRole,
        'isMainSuperAdmin' => (int)($r['id'] ?? 0) === $mainId,
        'status' => !empty($r['is_active']) ? 'active' : 'suspended',
        'lastLoginAt' => (string)($r['last_login_at'] ?? ''),
        'createdAt' => (string)($r['created_at'] ?? ''),
    ];
}

function rvit_cc_format_audit_log(array $r): array
{
    $details = json_decode((string)($r['details_json'] ?? '{}'), true);
    $summary = is_array($details) && $details !== []
        ? implode(', ', array_map(static fn($k, $v) => "{$k}: " . (is_scalar($v) ? (string)$v : json_encode($v)), array_keys($details), $details))
        : ((string)$r['entity_type'] . ($r['entity_ref'] ? " ({$r['entity_ref']})" : ''));
    return [
        'id' => (string)$r['id'],
        'actor' => (string)($r['actor_name'] ?? 'System'),
        'role' => (string)($r['actor_role'] ?? 'system'),
        'action' => (string)($r['action'] ?? ''),
        'entityType' => (string)($r['entity_type'] ?? ''),
        'entityRef' => (string)($r['entity_ref'] ?? ''),
        'summary' => $summary !== '' ? $summary : (string)$r['action'],
        'ipAddress' => (string)($r['ip_address'] ?? ''),
        'createdAt' => (string)($r['created_at'] ?? ''),
    ];
}

function rvit_cc_format_notifications(array $items): array
{
    return array_map(static function (array $n): array {
        $cat = (string)($n['category'] ?? 'system');
        $type = match ($cat) {
            'inquiry' => 'inquiry',
            'project_request' => 'project_request',
            'career_application' => 'career',
            'milestone_deadline' => 'active_project',
            default => 'security',
        };
        return [
            'id' => (string)$n['id'],
            'type' => $type,
            'title' => (string)($n['title'] ?? ''),
            'message' => (string)($n['subtitle'] ?? ''),
            'entityRef' => (string)($n['entity_ref'] ?? ''),
            'isRead' => (bool)($n['is_read'] ?? false),
            'createdAt' => (string)($n['created_at'] ?? ''),
        ];
    }, $items);
}

function rvit_cc_overview(string $range = 'all'): array
{
    $raw = rvit_repo_dashboard_overview($range);
    $k = $raw['kpis'];

    $inDev = (int)rvit_db()->query(
        "SELECT COUNT(*) FROM active_projects WHERE is_archived = 0 AND status IN ('development','in_progress','in_development')"
    )->fetchColumn();

    $kpis = [
        'totalInquiries' => (int)$k['totalInquiries'],
        'newInquiries' => (int)$k['newInquiries'],
        'totalRequests' => (int)$k['totalRequests'],
        'awaitingTriage' => (int)$k['pendingRequests'],
        'activeProjects' => (int)$k['activeProjects'],
        'inDevelopmentProjects' => $inDev,
        'totalCareers' => (int)$k['totalCareers'],
        'newCareers' => (int)$k['newCareers'],
        'publishedPortfolio' => (int)$k['publishedPortfolio'],
        'openPositions' => (int)$k['openPositions'],
        'unreadNotifications' => (int)$raw['unreadNotificationsCount'],
        'activeSocials' => (int)$k['activeSocials'],
    ];

    $actionQueue = [
        ['id' => 'aq-inq', 'title' => 'New Contact Inquiries', 'count' => $kpis['newInquiries'], 'targetView' => 'inquiries', 'severity' => $kpis['newInquiries'] > 0 ? 'amber' : 'green'],
        ['id' => 'aq-req', 'title' => 'Project Requests Awaiting Triage', 'count' => $kpis['awaitingTriage'], 'targetView' => 'requests', 'severity' => $kpis['awaitingTriage'] > 0 ? 'blue' : 'green'],
        ['id' => 'aq-car', 'title' => 'Unreviewed Career Applications', 'count' => $kpis['newCareers'], 'targetView' => 'careers', 'severity' => $kpis['newCareers'] > 0 ? 'indigo' : 'green'],
        ['id' => 'aq-prj', 'title' => 'Active Delivery Projects', 'count' => $kpis['activeProjects'], 'targetView' => 'active_projects', 'severity' => 'blue'],
    ];

    // Build 14-day trend array
    $byDay = [];
    foreach ($raw['inquiryTrends'] as $row) {
        $byDay[(string)$row['day']] = (int)$row['cnt'];
    }
    $trendDays = [];
    for ($i = 13; $i >= 0; $i--) {
        $ts = strtotime("-{$i} days");
        $iso = gmdate('Y-m-d', $ts);
        $trendDays[] = [
            'date' => $iso,
            'label' => gmdate('m/d', $ts),
            'count' => $byDay[$iso] ?? 0,
        ];
    }

    $reqBreakdown = array_map(static fn(array $r): array => [
        'status' => rvit_cc_map_request_status_to_ui((string)$r['status']),
        'count' => (int)$r['cnt'],
    ], $raw['requestBreakdown']);

    $recBreakdown = array_map(static fn(array $r): array => [
        'status' => (string)$r['status'],
        'count' => (int)$r['cnt'],
    ], $raw['recruitmentOverview']);

    $recentInquiries = array_map('rvit_cc_format_inquiry', $raw['recentInquiries']);

    $recentRequests = [];
    foreach ($raw['recentRequests'] as $rr) {
        $fullReq = rvit_repo_get_request_by_ref((string)$rr['reference_id'], false);
        if ($fullReq) {
            $recentRequests[] = rvit_cc_format_request($fullReq);
        }
    }

    $recentAudit = array_map('rvit_cc_format_audit_log', $raw['recentActivity']);

    return [
        'range' => (string)$raw['range'],
        'kpis' => $kpis,
        'actionQueue' => $actionQueue,
        'trendDays' => $trendDays,
        'requestBreakdown' => $reqBreakdown,
        'recruitmentBreakdown' => $recBreakdown,
        'recentInquiries' => $recentInquiries,
        'recentRequests' => $recentRequests,
        'recentAudit' => $recentAudit,
    ];
}

function rvit_cc_search(string $q): array
{
    $raw = rvit_repo_global_search($q);
    $results = [];
    foreach ($raw['inquiries'] ?? [] as $r) {
        $results[] = ['type' => 'Inquiry', 'id' => (string)$r['reference_id'], 'title' => (string)$r['full_name'], 'subtitle' => (string)$r['reference_id'] . ' · ' . (string)$r['service_required'], 'view' => 'inquiries'];
    }
    foreach ($raw['requests'] ?? [] as $r) {
        $results[] = ['type' => 'Project Request', 'id' => (string)$r['reference_id'], 'title' => (string)($r['project_title'] ?: $r['client_name']), 'subtitle' => (string)$r['reference_id'] . ' · ' . (string)$r['status'], 'view' => 'requests'];
    }
    foreach ($raw['activeProjects'] ?? [] as $r) {
        $results[] = ['type' => 'Active Project', 'id' => (string)$r['id'], 'title' => (string)$r['title'], 'subtitle' => (string)$r['project_code'] . ' · ' . (string)$r['status'], 'view' => 'active_projects'];
    }
    foreach ($raw['careers'] ?? [] as $r) {
        $results[] = ['type' => 'Candidate', 'id' => (string)$r['reference_id'], 'title' => (string)$r['full_name'], 'subtitle' => (string)$r['track'], 'view' => 'careers'];
    }
    foreach ($raw['portfolio'] ?? [] as $r) {
        $results[] = ['type' => 'Portfolio', 'id' => (string)$r['id'], 'title' => (string)$r['title'], 'subtitle' => (string)$r['category'], 'view' => 'portfolio'];
    }
    return $results;
}

