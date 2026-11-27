<?php
declare(strict_types=1);

/**
 * Pure PHP 8.1+ RVIT AI Scoping, Validation, Repository & Triage Engine
 * Used by api/chat.php, api/submit.php, api/request.php, api/admin.php, and tests/run_e2e_tests.php.
 */

function rvit_clean_text(mixed $value, int $max = 1500): string
{
    $str = str_replace("\0", '', trim((string)($value ?? '')));
    return mb_substr($str, 0, $max);
}

function rvit_empty_draft(): array
{
    return [
        'clientName'             => '',
        'organization'           => '',
        'email'                  => '',
        'phone'                  => '',
        'projectTitle'           => '',
        'projectType'            => '',
        'projectGoal'            => '',
        'recommendedService'     => 'Custom Software Development',
        'recommendedPlatform'    => 'RVITians OpsSuite',
        'features'               => [],
        'additionalRequirements' => '',
        'attachments'            => [],
        'budgetRange'            => '',
        'timeline'               => '',
        'deploymentPreference'   => 'Cloud (AWS / Azure)',
    ];
}

function rvit_sanitize_draft(array $raw): array
{
    $features = [];
    if (!empty($raw['features']) && is_array($raw['features'])) {
        foreach (array_slice($raw['features'], 0, 20) as $feat) {
            $clean = rvit_clean_text($feat, 120);
            if ($clean !== '' && !in_array($clean, $features, true)) {
                $features[] = $clean;
            }
        }
    }

    $attachments = [];
    if (!empty($raw['attachments']) && is_array($raw['attachments'])) {
        foreach (array_slice($raw['attachments'], 0, 8) as $att) {
            if (is_array($att) && !empty($att['name'])) {
                $attachments[] = [
                    'name' => rvit_clean_text($att['name'], 120),
                    'size' => max(0, (int)($att['size'] ?? 0)),
                    'type' => rvit_clean_text($att['type'] ?? 'application/octet-stream', 80),
                ];
            }
        }
    }

    return [
        'clientName'             => rvit_clean_text($raw['clientName'] ?? '', 120),
        'organization'           => rvit_clean_text($raw['organization'] ?? '', 120),
        'email'                  => rvit_clean_text($raw['email'] ?? '', 160),
        'phone'                  => rvit_clean_text($raw['phone'] ?? '', 40),
        'projectTitle'           => rvit_clean_text($raw['projectTitle'] ?? '', 120),
        'projectType'            => rvit_clean_text($raw['projectType'] ?? '', 120),
        'projectGoal'            => rvit_clean_text($raw['projectGoal'] ?? '', 1000),
        'recommendedService'     => rvit_clean_text($raw['recommendedService'] ?? 'Custom Software Development', 120) ?: 'Custom Software Development',
        'recommendedPlatform'    => rvit_clean_text($raw['recommendedPlatform'] ?? 'RVITians OpsSuite', 120) ?: 'RVITians OpsSuite',
        'features'               => $features,
        'additionalRequirements' => rvit_clean_text($raw['additionalRequirements'] ?? '', 600),
        'attachments'            => $attachments,
        'budgetRange'            => rvit_clean_text($raw['budgetRange'] ?? '', 80),
        'timeline'               => rvit_clean_text($raw['timeline'] ?? '', 80),
        'deploymentPreference'   => rvit_clean_text($raw['deploymentPreference'] ?? 'Cloud (AWS / Azure)', 120) ?: 'Cloud (AWS / Azure)',
    ];
}

function rvit_clean_assistant_reply(?string $replyText): ?string
{
    if ($replyText === null || trim($replyText) === '') {
        return null;
    }

    $cleaned = preg_replace(
        '/<(?:think|thought|reasoning|reflection|internal|planning)>[\s\S]*?<\/(?:think|thought|reasoning|reflection|internal|planning)>/i',
        '',
        $replyText
    );
    $cleaned = preg_replace('/```(?:thought|thinking|reasoning)[\s\S]*?```/i', '', (string)$cleaned);
    $cleaned = trim((string)$cleaned);

    if ($cleaned === '') {
        return null;
    }

    $thinkingRegex = '/(\blet[\'’]?s\s*see\b|\bthinking\s*process\b|\bthought\s*process\b|\binternal\s*monologue\b|\baccording\s+to\s+the\s+rules\b|\bi\s+need\s+to\s+(?:ask|follow|clarify|confirm)\b|^(?:user|client|assistant|system):\s*)/i';
    $paragraphs = array_values(array_filter(array_map('trim', preg_split('/\n{2,}/', $cleaned) ?: [])));
    if (empty($paragraphs)) {
        return null;
    }

    $kept = [];
    foreach ($paragraphs as $p) {
        if (!preg_match($thinkingRegex, $p) && !preg_match('/(Project Summary|Recommended (?:Tools|Tech Stack))/i', $p)) {
            $kept[] = $p;
        }
    }

    $final = trim(implode("\n\n", $kept));
    if ($final === '' || mb_strlen($final) < 12 || preg_match($thinkingRegex, $final)) {
        return null;
    }
    return $final;
}

function rvit_is_sensitive_query(string $msg): bool
{
    return (bool)preg_match(
        '/\b(employee count|how many employees|how many rvitians|how many developers|how many students|number of rvitians|number of developers|headcount|staff count|internal salary|hourly rate|pricing sheet|private rate card|exact price|how much does it cost|admin password|api key|source code leak|secret token)\b/i',
        $msg
    );
}

function rvit_scope_turn(string $message, array $currentDraft): array
{
    $msg = rvit_clean_text($message, 1500);
    $draft = rvit_sanitize_draft($currentDraft);
    $lower = mb_strtolower($msg);

    if (rvit_is_sensitive_query($msg)) {
        if (preg_match('/\b(how many|headcount|employee count|staff count|number of)\b/i', $lower)) {
            $reply = 'Information on exact developer headcount and individual pod rosters is determined during project allocation and is not currently available. We assign dedicated developer pods once your project request is submitted. Would you like to continue scoping your software requirements?';
        } elseif (preg_match('/\b(price|pricing|cost|rate|how much)\b/i', $lower)) {
            $reply = 'Pricing and cost estimates are determined directly by the RVITian team after evaluating your finalized project specifications, and are not currently available here. Do you have a target budget range you would like noted in your Project Request?';
        } else {
            $reply = 'I can help scope your software project, features, timeline, and delivery goals, but I cannot share internal credentials or private operational records. Tell me what application or system you would like to build.';
        }

        return [
            'reply' => $reply,
            'draft' => $draft,
            'readyToSubmit' => ($draft['clientName'] !== '' && ($draft['email'] !== '' || $draft['phone'] !== '') && $draft['projectGoal'] !== ''),
            'guardrailTriggered' => true,
            'suggestedReplies' => [
                'Build an online store with checkout and inventory tracking',
                'Create a restaurant ordering and reservation website',
                'How does the process work?',
            ],
        ];
    }

    if (preg_match('/\b(capital of|weather in|weather today|tell me a joke|write a poem|who won the|recipe for|president of|prime minister of|translate to|solve this math|trivia|meaning of life)\b/i', $lower)) {
        return [
            'reply' => 'I am the **RVIT AI Project Communication Assistant**. I help you plan websites, apps, and software projects and connect you directly with our RVITian developers. What project would you like to build today?',
            'draft' => $draft,
            'readyToSubmit' => ($draft['clientName'] !== '' && ($draft['email'] !== '' || $draft['phone'] !== '') && $draft['projectGoal'] !== ''),
            'guardrailTriggered' => false,
            'suggestedReplies' => [
                'Build an online store',
                'Create a restaurant ordering website',
                'Who are RVITians?',
            ],
        ];
    }

    if (preg_match('/\b(who are rvit|tell me about rvit|about rvit|what is rvit|what are rvit)\b/i', $lower)) {
        return [
            'reply' => '**RVITians** are the specialized software engineers, student developers, and technical innovators at RVIT College guided by experienced technical leads and mentors. To start scoping your project, what is your **Name** and **Organization / Company**?',
            'draft' => $draft,
            'readyToSubmit' => ($draft['clientName'] !== '' && ($draft['email'] !== '' || $draft['phone'] !== '') && $draft['projectGoal'] !== ''),
            'guardrailTriggered' => false,
            'suggestedReplies' => [
                'My name is Rahul Kumar from Bella Italia Bistro',
                'How does the process work?',
            ],
        ];
    }

    if (preg_match('/\b(how does the process work|how do you work|steps|workflow)\b/i', $lower) && str_contains($lower, '?')) {
        return [
            'reply' => "Working with us takes 4 simple steps:\n1. **Share your idea** right here in chat.\n2. **Review your plan** in the Project Request panel on the left.\n3. **Connect with our pod** once you click Confirm & Send.\n4. **Agile delivery** with staging demos and production release.\n\nTo begin, what is your **Name** and **Organization / Company**?",
            'draft' => $draft,
            'readyToSubmit' => ($draft['clientName'] !== '' && ($draft['email'] !== '' || $draft['phone'] !== '') && $draft['projectGoal'] !== ''),
            'guardrailTriggered' => false,
            'suggestedReplies' => [
                'My name is Priya Sharma from Apex Logistics',
                'Build a restaurant website with table booking',
            ],
        ];
    }

    $emailMatch = [];
    if (preg_match('/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i', $msg, $emailMatch)) {
        $draft['email'] = $emailMatch[0];
    } elseif (str_contains($msg, '@') && $draft['email'] === '') {
        return [
            'reply' => "That doesn't look like a complete email address. Could you double-check it and share your email address or mobile phone number?",
            'draft' => $draft,
            'readyToSubmit' => false,
            'guardrailTriggered' => false,
            'suggestedReplies' => [],
        ];
    }

    $msgNoEmail = preg_replace('/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i', '', $msg);
    $phoneMatch = [];
    if (preg_match('/(?:\+?\d[\d\s().-]{6,18}\d)/', (string)$msgNoEmail, $phoneMatch) && $draft['phone'] === '') {
        $draft['phone'] = trim($phoneMatch[0]);
    }

    $orgMatch = [];
    if (preg_match('/(?:from|at|representing|company(?: is)?|organization(?: is)?|brand(?: is)?)\s+([A-Za-z0-9][A-Za-z0-9\s&.-]{1,40}?)(?=[,.;(]|$|\s+(?:and|we|looking|need|with))/i', $msg, $orgMatch) && $draft['organization'] === '') {
        $candOrg = rtrim(trim($orgMatch[1]), '.,');
        if (!preg_match('/\b(scratch|today|rvit|here|now|the)\b/i', $candOrg)) {
            $draft['organization'] = $candOrg;
        }
    }

    $msgForName = trim((string)preg_replace('/\b(?:from|at|company:?|organization:?|representing)\s+.*/i', '', $msg));
    $nameMatch = [];
    if (preg_match('/(?:my name is|i[\'’]?m|i am|this is|call me)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i', $msgForName, $nameMatch) && $draft['clientName'] === '') {
        $draft['clientName'] = trim($nameMatch[1]);
    } elseif ($draft['clientName'] === '' && empty($emailMatch) && empty($phoneMatch) && empty($orgMatch)) {
        $words = array_values(array_filter(preg_split('/\s+/', $msgForName) ?: []));
        if (count($words) >= 1 && count($words) <= 3 &&
            !preg_match('/\b(build|website|app|want|need|yes|no|hi|hello|hey|start|project|thanks|thank|software|store|saas|portal|fast)\b/i', $lower) &&
            preg_match('/^[A-Za-z\s.\'-]+$/', $msgForName)
        ) {
            $draft['clientName'] = ucwords(mb_strtolower($msgForName));
        }
    }

    if (preg_match('/(?:called|named|project is|website for)\s+["\']?([A-Za-z0-9][A-Za-z0-9\s&.-]{1,36})["\']?/i', $msg, $titleMatch) && $draft['projectTitle'] === '') {
        $draft['projectTitle'] = trim($titleMatch[1]);
    }

    if (preg_match('/([$₹€]\s?\d[\d,.]*\s?(?:k|K|m|M|L|lakhs?|cr)?|\b\d+k\b)/i', $msg, $budgetMatch)) {
        $draft['budgetRange'] = trim($budgetMatch[0]);
    }

    if (preg_match('/\b(\d+\s*(?:weeks?|months?|days?)|q[1-4]\s*\d{0,4}|asap|urgent)\b/i', $msg, $timeMatch)) {
        $draft['timeline'] = trim($timeMatch[0]);
    }

    if (preg_match('/on-?prem|private server|self-host/i', $msg)) {
        $draft['deploymentPreference'] = 'On-Premise / Private VPC';
    } elseif (preg_match('/aws|azure|cloud|saas/i', $msg)) {
        $draft['deploymentPreference'] = 'Cloud (AWS / Azure)';
    }

    if (preg_match('/restaurant|cafe|food|dining|bistro|table reservation/i', $lower)) {
        $draft['projectType'] = 'Restaurant & Hospitality Web Portal';
        $draft['recommendedService'] = 'Website Development';
        $draft['recommendedPlatform'] = 'RVITians LaunchPad';
    } elseif (preg_match('/mobile|android|ios|offline|field|tablet/i', $lower)) {
        $draft['projectType'] = 'Mobile Application (iOS / Android)';
        $draft['recommendedService'] = 'Mobile Application Development';
        $draft['recommendedPlatform'] = 'RVITians LaunchPad';
    } elseif (preg_match('/ai|ocr|llm|rag|document|extract|automat/i', $lower)) {
        $draft['projectType'] = 'AI & Intelligent Automation Solution';
        $draft['recommendedService'] = 'AI & Machine Learning';
        $draft['recommendedPlatform'] = 'RVITians FlowEngine';
    } elseif (preg_match('/ecommerce|e-commerce|online store|shop|store|cart|checkout/i', $lower)) {
        $draft['projectType'] = 'E-Commerce & Digital Storefront';
        $draft['recommendedService'] = 'Website Development';
        $draft['recommendedPlatform'] = 'RVITians LaunchPad';
    } elseif (preg_match('/erp|inventory|procurement|invoic|billing|operations/i', $lower)) {
        $draft['projectType'] = 'Enterprise SaaS Architecture';
        $draft['recommendedService'] = 'ERP & Business Automation';
        $draft['recommendedPlatform'] = 'RVITians OpsSuite';
    } elseif (preg_match('/saas|multi-?tenant|subscription|seat/i', $lower)) {
        $draft['projectType'] = 'Enterprise SaaS Architecture';
        $draft['recommendedService'] = 'Custom Software Development';
        $draft['recommendedPlatform'] = 'RVITians CloudPulse';
    } elseif (preg_match('/cloud|aws|azure|devops|kubernetes|legacy|moderniz/i', $lower)) {
        $draft['projectType'] = 'Cloud Modernization & Infrastructure';
        $draft['recommendedService'] = 'Digital Transformation';
        $draft['recommendedPlatform'] = 'RVITians Nexus Core';
    } elseif ($draft['projectType'] === '' && preg_match('/website|web app|portal/i', $lower)) {
        $draft['projectType'] = 'Custom Web Application';
        $draft['recommendedService'] = 'Website Development';
        $draft['recommendedPlatform'] = 'RVITians LaunchPad';
    }

    $featureMap = [
        '/offline|sync/i' => 'Offline-first sync',
        '/rbac|role|permission/i' => 'Role-based access control',
        '/ocr|pdf|document/i' => 'Document OCR & extraction',
        '/erp|inventory|stock/i' => 'Inventory & ERP integration',
        '/bill|invoic|gst|stripe|payment|checkout/i' => 'Online payments & billing',
        '/mobile|android|ios/i' => 'Android & iOS mobile app',
        '/dashboard|analytic|report/i' => 'Executive analytics dashboard',
        '/sso|saml|oidc/i' => 'Enterprise SSO authentication',
        '/api|webhook/i' => 'REST APIs & webhooks',
        '/menu|ordering|cart/i' => 'Interactive menu & online ordering',
        '/reserv|booking|appointment/i' => 'Online booking & reservations',
    ];
    foreach ($featureMap as $pattern => $label) {
        if (preg_match($pattern, $msg) && !in_array($label, $draft['features'], true)) {
            $draft['features'][] = $label;
        }
    }

    $hasProjectDescriptor = (bool)preg_match('/\b(build|develop|create|redesign|portal|platform|dashboard|system|application|software|store|shop|ecommerce|e-commerce|restaurant|saas|ordering|booking|tracking|management|inventory|marketplace|mobile app|offline|ocr|erp|workflow)\b/i', $lower);
    $isPureIntro = (!empty($nameMatch) || !empty($orgMatch)) && !$hasProjectDescriptor;
    $isPureContact = (!empty($emailMatch) || !empty($phoneMatch)) && !$hasProjectDescriptor;
    $isGenericGreeting = (bool)preg_match('/^(?:hi|hello|hey|good morning|good afternoon|good evening|start a project|new project|help me)[!.\s]*$/i', trim($lower));

    if (mb_strlen($msg) >= 16 && !str_contains($msg, '?') && !$isPureIntro && !$isPureContact && !$isGenericGreeting && ($draft['projectGoal'] === '' || mb_strlen($draft['projectGoal']) < 25)) {
        if ($hasProjectDescriptor || ($draft['clientName'] !== '' && count(preg_split('/\s+/', $msg) ?: []) >= 4)) {
            $draft['projectGoal'] = mb_substr($msg, 0, 500);
        }
    }

    $vaguePhrases = ['a website', 'build a website', 'make it fast', 'i want something good', 'an app', 'build an app', 'need software', 'software'];
    if (in_array(trim($lower), $vaguePhrases, true)) {
        $prefix = $draft['clientName'] !== '' ? "Understood, **{$draft['clientName']}**! " : 'Sounds great! ';
        return [
            'reply' => $prefix . "To help our developers plan this accurately, could you share:\n1. What kind of website or app you need (for example: online store, restaurant site, SaaS, or company portal)?\n2. What is the main goal or problem it solves for your users?\n3. What key features would you like included?",
            'draft' => $draft,
            'readyToSubmit' => false,
            'guardrailTriggered' => false,
            'suggestedReplies' => [
                'Build an online store with checkout and inventory dashboard',
                'Create a restaurant website with online ordering and table reservations',
                'Build a multi-branch ERP portal on AWS',
            ],
        ];
    }

    $hasClient = $draft['clientName'] !== '';
    $hasProject = ($draft['projectGoal'] !== '' || !empty($draft['features']));
    $hasContact = ($draft['email'] !== '' || $draft['phone'] !== '');
    $readyToSubmit = $hasClient && $hasProject && $hasContact;

    if (!$hasClient) {
        $reply = $hasProject
            ? "Great! I've noted your **" . ($draft['projectType'] ?: 'software') . "** details in the Project Request panel on the left. To get started, what is your **Name** and **Organization / Company**?"
            : "Hello! Welcome to **RVIT AI**. I'll help turn your idea into a clear project brief for our developer team. To get started, what is your **Name** and **Organization / Company**?";
    } elseif (!$hasProject) {
        $orgSuffix = $draft['organization'] !== '' ? " from **{$draft['organization']}**" : '';
        $reply = "Nice to meet you, **{$draft['clientName']}**{$orgSuffix}! What kind of website, app, or software do you want to build, and what key features would you like included?";
    } elseif (!$hasContact) {
        $orgSuffix = $draft['organization'] !== '' ? " from **{$draft['organization']}**" : '';
        $reply = "Great, **{$draft['clientName']}**{$orgSuffix}! I have saved your " . ($draft['projectType'] ?: 'project') . " details into the **Project Request** panel on the left. Could you share your **email address or phone number** so our RVITian developers can reach out?";
    } else {
        $contacts = implode(' • ', array_filter([$draft['email'], $draft['phone']]));
        $reply = "Thank you, **{$draft['clientName']}**! Your project details and contact info ({$contacts}) are saved in the **Project Request** panel on the left. Review your details there and click **[ CONFIRM & SEND TO RVITIANS ]** when you're ready to submit!";
    }

    $suggested = [];
    if (!$hasClient) {
        $suggested[] = 'My name is Priya Sharma at Apex Logistics';
    }
    if (!$hasProject) {
        $suggested[] = 'We need an offline field mobile app for Android and iOS syncing technician checklists';
        $suggested[] = 'Create a restaurant website with online ordering and table reservations';
    }
    if ($hasClient && $hasProject && !$hasContact) {
        $suggested[] = 'priya@apexlogistics.io, +91 98480 12345';
    }
    if ($readyToSubmit) {
        $suggested[] = 'Target launch in 12 weeks on AWS with Stripe payments';
    }

    return [
        'reply' => $reply,
        'draft' => $draft,
        'readyToSubmit' => $readyToSubmit,
        'guardrailTriggered' => false,
        'suggestedReplies' => array_slice($suggested, 0, 3),
    ];
}

function rvit_validate_submission(array $draft): array
{
    $clean = rvit_sanitize_draft($draft);
    $errors = [];

    if ($clean['clientName'] === '') {
        $errors['clientName'] = 'Client name is required before submitting.';
    }
    $hasValidEmail = ($clean['email'] !== '' && filter_var($clean['email'], FILTER_VALIDATE_EMAIL));
    $hasValidPhone = ($clean['phone'] !== '' && (bool)preg_match('/^[+\d][\d\s().-]{6,20}$/', $clean['phone']));
    if ($clean['email'] !== '' && !$hasValidEmail) {
        $errors['email'] = 'Enter a valid email address for project updates.';
    } elseif (!$hasValidEmail && !$hasValidPhone) {
        $errors['email'] = 'A valid email address or phone number is required.';
    }
    if ($clean['phone'] !== '' && !$hasValidPhone) {
        $errors['phone'] = 'Enter a valid phone number.';
    }
    if (mb_strlen($clean['projectGoal']) < 10) {
        $errors['projectGoal'] = 'Describe the primary project goal (at least 10 characters).';
    }

    return ['valid' => empty($errors), 'errors' => $errors, 'draft' => $clean];
}

function rvit_requests_dir(?string $baseDir = null): string
{
    return $baseDir ? rtrim($baseDir, '/') : REQUESTS_DIR;
}

function rvit_build_conceptual_brief(array $draft): array
{
    $modules = !empty($draft['features']) ? $draft['features'] : ['Core client portal & dashboard', 'Role-based access & audit trail'];
    return [
        'headline' => ($draft['projectTitle'] ?: ($draft['projectType'] ?: 'Custom Software Platform')),
        'recommendedService' => $draft['recommendedService'],
        'recommendedPlatform' => $draft['recommendedPlatform'],
        'architectureTrack' => $draft['deploymentPreference'],
        'proposedModules' => $modules,
        'timelineHorizon' => $draft['timeline'] ?: 'To be finalized during pod kickoff',
        'budgetHorizon' => $draft['budgetRange'] ?: 'Milestone estimate upon technical triage',
    ];
}

function rvit_submit_project_request(array $rawDraft, ?string $baseDir = null): array
{
    $validation = rvit_validate_submission($rawDraft);
    if (!$validation['valid']) {
        return ['ok' => false, 'errors' => $validation['errors']];
    }

    $draft = $validation['draft'];
    $dir = rvit_requests_dir($baseDir);
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    $indexFile = $dir . '/index.json';
    if (!file_exists($indexFile)) {
        file_put_contents($indexFile, json_encode([], JSON_PRETTY_PRINT));
    }

    $fp = fopen($indexFile, 'c+');
    if ($fp === false) {
        return ['ok' => false, 'error' => 'Unable to open project request storage.'];
    }

    flock($fp, LOCK_EX);
    $contents = stream_get_contents($fp);
    $existing = json_decode($contents ?: '[]', true);
    if (!is_array($existing)) {
        $existing = [];
    }

    $dedupeKey = hash('sha256', strtolower($draft['clientName'] . '|' . $draft['email'] . '|' . $draft['phone'] . '|' . $draft['projectGoal']));
    foreach ($existing as $entry) {
        if (!empty($entry['dedupeKey']) && hash_equals((string)$entry['dedupeKey'], $dedupeKey)) {
            $existingFile = $dir . '/' . $entry['referenceId'] . '.json';
            if (is_file($existingFile)) {
                $loaded = json_decode((string)file_get_contents($existingFile), true);
                if (is_array($loaded)) {
                    flock($fp, LOCK_UN);
                    fclose($fp);
                    return [
                        'ok' => true,
                        'duplicateSuppressed' => true,
                        'referenceId' => $loaded['referenceId'],
                        'trackingToken' => '',
                        'record' => $loaded,
                    ];
                }
            }
        }
    }

    $sequence = count($existing) + 1;
    $referenceId = sprintf('RVIT-%s-%05d', gmdate('Y'), $sequence);
    $rawToken = bin2hex(random_bytes(16));
    $tokenHash = hash('sha256', $rawToken);
    $now = gmdate('c');

    $record = [
        'referenceId' => $referenceId,
        'status' => 'pending_review',
        'submittedAt' => $now,
        'updatedAt' => $now,
        'trackingTokenHash' => $tokenHash,
        'clientName' => $draft['clientName'],
        'organization' => $draft['organization'],
        'email' => $draft['email'],
        'phone' => $draft['phone'],
        'projectTitle' => $draft['projectTitle'],
        'projectType' => $draft['projectType'],
        'projectGoal' => $draft['projectGoal'],
        'recommendedService' => $draft['recommendedService'],
        'recommendedPlatform' => $draft['recommendedPlatform'],
        'features' => $draft['features'],
        'additionalRequirements' => $draft['additionalRequirements'],
        'attachments' => $draft['attachments'],
        'budgetRange' => $draft['budgetRange'],
        'timeline' => $draft['timeline'],
        'deploymentPreference' => $draft['deploymentPreference'],
        'conceptualBrief' => rvit_build_conceptual_brief($draft),
        'messages' => [
            [
                'id' => 'msg-sys-1',
                'senderRole' => 'system',
                'authorName' => 'RVIT Intake Desk',
                'content' => "Project Request {$referenceId} logged and queued for RVITian pod triage.",
                'timestamp' => $now,
            ],
        ],
        'auditLog' => [
            [
                'event' => 'SUBMITTED',
                'actor' => $draft['clientName'],
                'note' => 'Client confirmed scoping brief via RVIT AI Chatboard.',
                'timestamp' => $now,
            ],
        ],
    ];

    file_put_contents($dir . '/' . $referenceId . '.json', json_encode($record, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));

    $existing[] = [
        'referenceId' => $referenceId,
        'clientName' => $draft['clientName'],
        'organization' => $draft['organization'],
        'projectType' => $draft['projectType'],
        'status' => 'pending_review',
        'submittedAt' => $now,
        'dedupeKey' => $dedupeKey,
    ];

    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($existing, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);

    return [
        'ok' => true,
        'duplicateSuppressed' => false,
        'referenceId' => $referenceId,
        'trackingToken' => $rawToken,
        'record' => $record,
    ];
}

function rvit_load_request(string $referenceId, ?string $baseDir = null): ?array
{
    $cleanId = strtoupper(trim($referenceId));
    if (!preg_match('/^RVIT-\d{4}-\d{5}$/', $cleanId)) {
        return null;
    }
    $file = rvit_requests_dir($baseDir) . '/' . $cleanId . '.json';
    if (!is_file($file)) {
        return null;
    }
    $decoded = json_decode((string)file_get_contents($file), true);
    return is_array($decoded) ? $decoded : null;
}

function rvit_save_request(array $record, ?string $baseDir = null): void
{
    $dir = rvit_requests_dir($baseDir);
    $refId = $record['referenceId'];
    file_put_contents($dir . '/' . $refId . '.json', json_encode($record, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));

    $indexFile = $dir . '/index.json';
    if (is_file($indexFile)) {
        $fp = fopen($indexFile, 'c+');
        if ($fp !== false) {
            flock($fp, LOCK_EX);
            $idx = json_decode((string)stream_get_contents($fp) ?: '[]', true);
            if (is_array($idx)) {
                foreach ($idx as &$item) {
                    if (($item['referenceId'] ?? '') === $refId) {
                        $item['status'] = $record['status'];
                    }
                }
                unset($item);
                ftruncate($fp, 0);
                rewind($fp);
                fwrite($fp, json_encode($idx, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
                fflush($fp);
            }
            flock($fp, LOCK_UN);
            fclose($fp);
        }
    }
}

function rvit_verify_client_token(array $record, ?string $token): bool
{
    $storedHash = (string)($record['trackingTokenHash'] ?? '');
    if ($storedHash === '' || $token === null || trim($token) === '') {
        return false;
    }
    return hash_equals($storedHash, hash('sha256', trim($token)));
}

function rvit_triage_project_request(string $referenceId, string $action, string $note = '', string $actor = 'RVIT Admin', ?string $baseDir = null): array
{
    $record = rvit_load_request($referenceId, $baseDir);
    if ($record === null) {
        return ['ok' => false, 'error' => 'Project request not found.'];
    }

    $statusMap = [
        'ACCEPT' => 'accepted',
        'ASK_QUESTIONS' => 'questions_sent',
        'DECLINE' => 'declined',
    ];
    $upperAction = strtoupper(trim($action));
    if (!isset($statusMap[$upperAction])) {
        return ['ok' => false, 'error' => 'Invalid triage action.'];
    }

    $now = gmdate('c');
    $record['status'] = $statusMap[$upperAction];
    $record['updatedAt'] = $now;
    if ($note !== '') {
        $record['messages'][] = [
            'id' => 'msg-' . bin2hex(random_bytes(4)),
            'senderRole' => 'developer',
            'authorName' => $actor,
            'content' => rvit_clean_text($note, 1500),
            'timestamp' => $now,
        ];
    }
    $record['auditLog'][] = [
        'event' => $upperAction,
        'actor' => $actor,
        'note' => rvit_clean_text($note ?: "Status updated to {$record['status']}.", 400),
        'timestamp' => $now,
    ];

    rvit_save_request($record, $baseDir);
    return ['ok' => true, 'record' => $record];
}

function rvit_post_request_message(string $referenceId, string $senderRole, string $authorName, string $content, ?string $baseDir = null): array
{
    $record = rvit_load_request($referenceId, $baseDir);
    if ($record === null) {
        return ['ok' => false, 'error' => 'Project request not found.'];
    }
    $cleanContent = rvit_clean_text($content, 1500);
    if ($cleanContent === '') {
        return ['ok' => false, 'error' => 'Message content cannot be empty.'];
    }

    $now = gmdate('c');
    $record['updatedAt'] = $now;
    $record['messages'][] = [
        'id' => 'msg-' . bin2hex(random_bytes(4)),
        'senderRole' => $senderRole,
        'authorName' => rvit_clean_text($authorName ?: ($senderRole === 'developer' ? 'RVIT Developer Pod' : $record['clientName']), 120),
        'content' => $cleanContent,
        'timestamp' => $now,
    ];
    $record['auditLog'][] = [
        'event' => strtoupper($senderRole) . '_MESSAGE',
        'actor' => $authorName,
        'note' => mb_substr($cleanContent, 0, 120),
        'timestamp' => $now,
    ];

    rvit_save_request($record, $baseDir);
    return ['ok' => true, 'record' => $record];
}

function rvit_check_rate_limit(string $bucketKey, int $limit = 60, int $windowSec = 60, ?string $stateDir = null): array
{
    $dir = $stateDir ?? (sys_get_temp_dir() . '/rvit-rate-limits');
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    $hash = hash('sha256', $bucketKey);
    $file = $dir . '/' . $hash . '.json';
    $now = time();
    $cutoff = $now - max(1, $windowSec);

    $fp = @fopen($file, 'c+');
    if ($fp === false) {
        return ['allowed' => true, 'remaining' => $limit, 'limit' => $limit, 'resetAt' => $now + $windowSec];
    }

    flock($fp, LOCK_EX);
    $raw = stream_get_contents($fp);
    $timestamps = json_decode($raw ?: '[]', true);
    if (!is_array($timestamps)) {
        $timestamps = [];
    }
    $active = array_values(array_filter($timestamps, static fn($ts): bool => is_int($ts) && $ts > $cutoff));

    $allowed = count($active) < $limit;
    if ($allowed) {
        $active[] = $now;
    }

    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($active));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);

    $oldest = $active[0] ?? $now;
    return [
        'allowed' => $allowed,
        'remaining' => max(0, $limit - count($active)),
        'limit' => $limit,
        'resetAt' => (int)$oldest + $windowSec,
    ];
}

function rvit_list_all_requests(?string $baseDir = null): array
{
    $dir = rvit_requests_dir($baseDir);
    $indexFile = $dir . '/index.json';
    if (!is_file($indexFile)) {
        return [];
    }
    $index = json_decode((string)file_get_contents($indexFile) ?: '[]', true);
    if (!is_array($index)) {
        return [];
    }
    $requests = [];
    foreach (array_reverse($index) as $item) {
        if (!empty($item['referenceId'])) {
            $full = rvit_load_request((string)$item['referenceId'], $baseDir);
            if ($full !== null) {
                unset($full['trackingTokenHash']);
                $requests[] = $full;
            }
        }
    }
    return $requests;
}

function rvit_read_json_list(string $filePath): array
{
    if (!is_file($filePath)) {
        return [];
    }
    $decoded = json_decode((string)file_get_contents($filePath) ?: '[]', true);
    return is_array($decoded) ? $decoded : [];
}

function rvit_update_inquiry(string $referenceId, array $patch, ?string $storageDir = null): array
{
    $dir = $storageDir ?? STORAGE_DIR;
    $file = $dir . '/inquiries.json';
    $cleanRef = trim($referenceId);
    if ($cleanRef === '') {
        return ['ok' => false, 'error' => 'Reference ID is required.'];
    }

    $fp = @fopen($file, 'c+');
    if ($fp === false) {
        return ['ok' => false, 'error' => 'Unable to open inquiries storage.'];
    }
    flock($fp, LOCK_EX);
    $records = json_decode((string)stream_get_contents($fp) ?: '[]', true);
    if (!is_array($records)) {
        $records = [];
    }

    $allowedStatuses = ['new', 'contacted', 'qualified', 'archived'];
    $found = null;
    foreach ($records as &$rec) {
        if (($rec['referenceId'] ?? '') === $cleanRef) {
            if (isset($patch['status'])) {
                $st = strtolower(trim((string)$patch['status']));
                if (in_array($st, $allowedStatuses, true)) {
                    $rec['status'] = $st;
                }
            }
            if (isset($patch['internalNotes'])) {
                $rec['internalNotes'] = rvit_clean_text((string)$patch['internalNotes'], 1000);
            }
            $rec['updatedAt'] = gmdate('c');
            $found = $rec;
            break;
        }
    }
    unset($rec);

    if ($found === null) {
        flock($fp, LOCK_UN);
        fclose($fp);
        return ['ok' => false, 'error' => 'Inquiry not found.'];
    }

    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($records, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);

    return ['ok' => true, 'record' => $found];
}

function rvit_delete_record(string $type, string $referenceId, ?string $storageDir = null): array
{
    $dir = $storageDir ?? STORAGE_DIR;
    $file = $type === 'career' ? ($dir . '/careers.json') : ($dir . '/inquiries.json');
    $cleanRef = trim($referenceId);
    if ($cleanRef === '') {
        return ['ok' => false, 'error' => 'Reference ID is required.'];
    }

    $fp = @fopen($file, 'c+');
    if ($fp === false) {
        return ['ok' => false, 'error' => 'Unable to open record storage.'];
    }
    flock($fp, LOCK_EX);
    $records = json_decode((string)stream_get_contents($fp) ?: '[]', true);
    if (!is_array($records)) {
        $records = [];
    }

    $before = count($records);
    $filtered = array_values(array_filter($records, static fn($r): bool => ($r['referenceId'] ?? '') !== $cleanRef));
    if (count($filtered) === $before) {
        flock($fp, LOCK_UN);
        fclose($fp);
        return ['ok' => false, 'error' => 'Record not found.'];
    }

    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($filtered, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);

    return ['ok' => true, 'deletedReferenceId' => $cleanRef];
}

function rvit_escape_csv_cell(string $value): string
{
    $normalized = str_replace(["\r\n", "\r", "\n"], ' ', $value);
    if ($normalized !== '' && in_array($normalized[0], ['=', '+', '-', '@', "\t"], true)) {
        $normalized = "'" . $normalized;
    }
    return '"' . str_replace('"', '""', $normalized) . '"';
}

function rvit_export_records_csv(string $dataset = 'requests', ?string $storageDir = null): string
{
    $dir = $storageDir ?? STORAGE_DIR;
    $rows = [];

    if ($dataset === 'inquiries') {
        $rows[] = ['Reference ID', 'Full Name', 'Company', 'Email', 'Phone', 'Service Required', 'Status', 'Internal Notes', 'Submitted At', 'Description'];
        foreach (array_reverse(rvit_read_json_list($dir . '/inquiries.json')) as $r) {
            $rows[] = [
                (string)($r['referenceId'] ?? ''),
                (string)($r['fullName'] ?? ''),
                (string)($r['companyName'] ?? ''),
                (string)($r['email'] ?? ''),
                (string)($r['phone'] ?? ''),
                (string)($r['serviceRequired'] ?? ''),
                (string)($r['status'] ?? 'new'),
                (string)($r['internalNotes'] ?? ''),
                (string)($r['submittedAt'] ?? ''),
                (string)($r['projectDescription'] ?? ''),
            ];
        }
    } elseif ($dataset === 'careers') {
        $rows[] = ['Reference ID', 'Full Name', 'Track', 'Email', 'Phone', 'Portfolio URL', 'Submitted At', 'Summary'];
        foreach (array_reverse(rvit_read_json_list($dir . '/careers.json')) as $r) {
            $rows[] = [
                (string)($r['referenceId'] ?? ''),
                (string)($r['fullName'] ?? ''),
                (string)($r['track'] ?? ''),
                (string)($r['email'] ?? ''),
                (string)($r['phone'] ?? ''),
                (string)($r['portfolioUrl'] ?? ''),
                (string)($r['submittedAt'] ?? ''),
                (string)($r['resumeSummary'] ?? ''),
            ];
        }
    } else {
        $reqBase = $storageDir !== null ? ($storageDir . '/requests') : null;
        $rows[] = ['Reference ID', 'Status', 'Client Name', 'Organization', 'Email', 'Phone', 'Project Type', 'Recommended Service', 'Platform', 'Deployment', 'Timeline', 'Budget', 'Submitted At', 'Features'];
        foreach (rvit_list_all_requests($reqBase) as $r) {
            $rows[] = [
                (string)($r['referenceId'] ?? ''),
                (string)($r['status'] ?? ''),
                (string)($r['clientName'] ?? ''),
                (string)($r['organization'] ?? ''),
                (string)($r['email'] ?? ''),
                (string)($r['phone'] ?? ''),
                (string)($r['projectType'] ?? ''),
                (string)($r['recommendedService'] ?? ''),
                (string)($r['recommendedPlatform'] ?? ''),
                (string)($r['deploymentPreference'] ?? ''),
                (string)($r['timeline'] ?? ''),
                (string)($r['budgetRange'] ?? ''),
                (string)($r['submittedAt'] ?? ''),
                implode('; ', is_array($r['features'] ?? null) ? $r['features'] : []),
            ];
        }
    }

    $lines = [];
    foreach ($rows as $row) {
        $lines[] = implode(',', array_map(static fn($cell): string => rvit_escape_csv_cell((string)$cell), $row));
    }
    return implode("\r\n", $lines) . "\r\n";
}

function rvit_system_stats(?string $storageDir = null): array
{
    $dir = $storageDir ?? STORAGE_DIR;
    $reqBase = $storageDir !== null ? ($storageDir . '/requests') : null;
    $requests = rvit_list_all_requests($reqBase);
    $inquiries = rvit_read_json_list($dir . '/inquiries.json');
    $careers = rvit_read_json_list($dir . '/careers.json');

    $byStatus = [
        'pending_review' => 0,
        'accepted' => 0,
        'questions_sent' => 0,
        'declined' => 0,
    ];
    foreach ($requests as $req) {
        $st = (string)($req['status'] ?? 'pending_review');
        if (isset($byStatus[$st])) {
            $byStatus[$st] += 1;
        }
    }

    return [
        'phpVersion' => PHP_VERSION,
        'storageWritable' => is_dir($dir) && is_writable($dir),
        'totalRequests' => count($requests),
        'totalInquiries' => count($inquiries),
        'totalCareers' => count($careers),
        'statusBreakdown' => $byStatus,
        'integrations' => [
            'openrouterConfigured' => env_val('OPENROUTER_API_KEY') !== '',
            'geminiConfigured' => env_val('GEMINI_API_KEY') !== '',
            'supabaseConfigured' => env_val('SUPABASE_URL') !== '' && env_val('SUPABASE_SERVICE_ROLE_KEY') !== '',
            'devKeyConfigured' => env_val('RVIT_DEV_KEY') !== '',
        ],
        'checkedAt' => gmdate('c'),
    ];
}

