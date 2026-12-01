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
        'discoveryState'         => [
            'stage'                 => 'GREETING',
            'intent'                => 'greeting',
            'projectCategory'       => '',
            'categoryLocked'        => false,
            'projectPurpose'        => '',
            'preferredLanguage'     => 'en',
            'teluguStyle'           => 'script',
            'preferredTone'         => 'respectful',
            'answeredTopics'        => [],
            'confirmedRequirements' => [],
            'summaryShown'          => false,
            'summaryConfirmed'      => false,
            'askedForName'          => false,
            'leadStep'              => 'none',
            'readyToConfirmEnquiry' => false,
            'submissionStatus'      => 'idle',
        ],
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

    $rawState = is_array($raw['discoveryState'] ?? null) ? $raw['discoveryState'] : [];
    $validStages = ['GREETING', 'PROJECT_DISCOVERY', 'BUSINESS_PURPOSE', 'REQUIREMENTS_DISCOVERY', 'REQUIREMENTS_CONFIRMATION', 'LEAD_CAPTURE', 'ENQUIRY_SUBMISSION', 'COMPLETED'];
    $stage = in_array((string)($rawState['stage'] ?? ''), $validStages, true) ? (string)$rawState['stage'] : 'GREETING';
    $prefLang = in_array((string)($rawState['preferredLanguage'] ?? ''), ['en', 'te', 'hi'], true) ? (string)$rawState['preferredLanguage'] : 'en';
    $telStyle = (($rawState['teluguStyle'] ?? 'script') === 'transliteration') ? 'transliteration' : 'script';
    $validLeadSteps = ['none', 'full_name', 'business_name', 'phone', 'email', 'done'];
    $leadStep = in_array((string)($rawState['leadStep'] ?? ''), $validLeadSteps, true) ? (string)$rawState['leadStep'] : 'none';

    $answeredTopics = [];
    if (!empty($rawState['answeredTopics']) && is_array($rawState['answeredTopics'])) {
        foreach (array_slice($rawState['answeredTopics'], 0, 20) as $topic) {
            $ct = rvit_clean_text($topic, 60);
            if ($ct !== '' && !in_array($ct, $answeredTopics, true)) {
                $answeredTopics[] = $ct;
            }
        }
    }

    $confirmedReqs = [];
    if (!empty($rawState['confirmedRequirements']) && is_array($rawState['confirmedRequirements'])) {
        foreach (array_slice($rawState['confirmedRequirements'], 0, 20) as $req) {
            $cr = rvit_clean_text($req, 120);
            if ($cr !== '' && !in_array($cr, $confirmedReqs, true)) {
                $confirmedReqs[] = $cr;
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
        'discoveryState'         => [
            'stage'                 => $stage,
            'intent'                => rvit_clean_text($rawState['intent'] ?? 'greeting', 60) ?: 'greeting',
            'projectCategory'       => rvit_clean_text($rawState['projectCategory'] ?? '', 60),
            'categoryLocked'        => !empty($rawState['categoryLocked']),
            'projectPurpose'        => rvit_clean_text($rawState['projectPurpose'] ?? '', 240),
            'preferredLanguage'     => $prefLang,
            'teluguStyle'           => $telStyle,
            'preferredTone'         => 'respectful',
            'answeredTopics'        => $answeredTopics,
            'confirmedRequirements' => $confirmedReqs,
            'summaryShown'          => !empty($rawState['summaryShown']),
            'summaryConfirmed'      => !empty($rawState['summaryConfirmed']),
            'askedForName'          => !empty($rawState['askedForName']),
            'leadStep'              => $leadStep,
            'readyToConfirmEnquiry' => !empty($rawState['readyToConfirmEnquiry']),
            'submissionStatus'      => rvit_clean_text($rawState['submissionStatus'] ?? 'idle', 30) ?: 'idle',
        ],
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

function rvit_detect_chat_language(string $msg): string
{
    if (preg_match('/[\x{0C00}-\x{0C7F}]|\b(naaku|naku|nenu|maku|maaku|kavali|kavala|kavalanukuntunnaru|cheyali|cheyyali|cheppandi|cheppagalara|cheppu|kaadu|kadu|avunu|avnu|entha|emi|emiti|em|unnay|unnai|unnayi|ela|ekkada|enduku|bagundi|manchidi|namaskaram|andi|telugu|matladu|matladandi|peru|naa|meeku|meeru|manaki|undhi|undi|chuddam|tvaraga|oka|ra|rey|tammudu|thammudu|annaya|annayya|mava|garu|chestanu|chesanu|anali|maryada|mariyada|vyaparam|pandla|pandlu|pandi|kosam|dhanyavadalu|kshaminchandi|santosham|nirdharinchandi|pampandi)\b/iu', $msg)) {
        return 'te';
    }
    if (preg_match('/[\x{0900}-\x{097F}]|\b(mujhe|muze|humko|hame|hume|chahiye|chaahiye|karna|banana|banwana|batao|bataiye|kya|kitna|kaise|kahan|kyun|naam|mera|hamara|aapka|namaste|haan|nahi|nahin|acha|accha|theek|thik|samjhao|hindi|bolo|boliye|hoon|hai|hain|karo|kijiye)\b/iu', $msg)) {
        return 'hi';
    }
    return 'en';
}

function rvit_get_lead_capture_step(array $draft): string
{
    if (trim((string)($draft['clientName'] ?? '')) === '') {
        return 'full_name';
    }
    if (trim((string)($draft['organization'] ?? '')) === '') {
        return 'business_name';
    }
    if (trim((string)($draft['phone'] ?? '')) === '') {
        return 'phone';
    }
    if (trim((string)($draft['email'] ?? '')) === '') {
        return 'email';
    }
    return 'done';
}

function rvit_enforce_respectful_reply(string $reply, string $lang = 'en'): string
{
    $clean = (string)preg_replace('/\b(?:hey\s+)?bro\b[,!]?/i', $lang === 'te' ? 'అండి' : '', $reply);
    $clean = (string)preg_replace('/\b(?:dude|macha|machan|ra|rey|ba|be)\b(?=[,!\s.?]|$)/i', '', $clean);
    if ($lang === 'te') {
        $clean = str_replace(['ఏం చేస్తున్నాం మనం', 'మా మజా'], ['మనం ఎలా ముందుకు వెళ్దాము', ''], $clean);
        $clean = (string)preg_replace('/(^|\s)నువ్వు(?=[\s,!.?]|$)/u', '$1మీరు', $clean);
        $clean = (string)preg_replace('/(^|\s)నీకు(?=[\s,!.?]|$)/u', '$1మీకు', $clean);
        $clean = (string)preg_replace('/(^|\s)నీ(?=\s)/u', '$1మీ', $clean);
        $clean = (string)preg_replace('/(^|\s)రా(?=[\s,!.?]|$)/u', '$1అండి', $clean);
        $clean = (string)preg_replace('/(^|\s)బే(?=[\s,!.?]|$)/u', '$1', $clean);
        $clean = (string)preg_replace('/(^|\s)చెప్పు(?=[\s,!.?]|$)/u', '$1చెప్పగలరా', $clean);
    }
    $clean = (string)preg_replace('/\s{2,}/u', ' ', $clean);
    $clean = (string)preg_replace('/\s+([,.!?])/u', '$1', $clean);
    return trim($clean);
}

function rvit_category_label_te(string $category, string $recommendedService): string
{
    if (preg_match('/e-?commerce/i', $category) || preg_match('/e-?commerce/i', $recommendedService)) {
        return 'వెబ్‌సైట్ & ఆన్‌లైన్ స్టోర్ (Website Development)';
    }
    if (stripos($recommendedService, 'Website') !== false) {
        return 'వెబ్‌సైట్ (Website Development)';
    }
    if (stripos($recommendedService, 'Mobile') !== false) {
        return 'మొబైల్ యాప్ (Mobile Application Development)';
    }
    if (stripos($recommendedService, 'ERP') !== false) {
        return 'ERP & బిజినెస్ ఆటోమేషన్';
    }
    if (stripos($recommendedService, 'AI') !== false) {
        return 'AI & ఆటోమేషన్';
    }
    return $recommendedService !== '' ? $recommendedService : 'కస్టమ్ సాఫ్ట్‌వేర్';
}

function rvit_scope_turn(string $message, array $currentDraft): array
{
    $msg = rvit_clean_text($message, 1500);
    $draft = rvit_sanitize_draft($currentDraft);
    $lower = mb_strtolower($msg);
    $prevState = is_array($draft['discoveryState'] ?? null) ? $draft['discoveryState'] : [];

    $wantsEnglishLettersTe = (bool)preg_match('/\b(?:tenglish|english\s+letters|roman\s+telugu|english\s+script)\b/i', $lower);
    $wantsTeluguSwitch = !$wantsEnglishLettersTe && (
        preg_match('/^\s*(?:telugu(?:\s+please)?|తెలుగు|telugu\s+lo(?:\s+(?:cheppu|cheppandi|matladu|matladandi))?|speak\s+(?:in\s+)?telugu|talk\s+in\s+telugu|switch\s+to\s+telugu|use\s+telugu)\s*[!.]*$/iu', $lower)
        || preg_match('/\b(?:telugu\s+lo\s+(?:cheppandi|matladandi|rayandi)|use\s+telugu\s+script)\b/i', $lower)
    );
    $wantsHindiSwitch = (bool)preg_match('/^\s*(?:hindi(?:\s+please)?|hindi\s+me(?:in)?\s+(?:bolo|boliye|baat\s+karo|batao)|speak\s+(?:in\s+)?hindi|switch\s+to\s+hindi)\s*[!.]*$/i', $lower);
    $wantsEnglishSwitch = !$wantsEnglishLettersTe && (bool)preg_match('/^\s*(?:english(?:\s+please)?|speak\s+(?:in\s+)?english|switch\s+to\s+english|talk\s+in\s+english|english\s+lo\s+(?:cheppandi|matladandi))\s*[!.]*$/i', $lower);

    $detectedLang = rvit_detect_chat_language($msg);
    $activeLang = (string)($prevState['preferredLanguage'] ?? 'en');
    if ($wantsTeluguSwitch || $wantsEnglishLettersTe) {
        $activeLang = 'te';
    } elseif ($wantsHindiSwitch) {
        $activeLang = 'hi';
    } elseif ($wantsEnglishSwitch) {
        $activeLang = 'en';
    } elseif ($detectedLang !== 'en') {
        $activeLang = $detectedLang;
    }

    $teluguStyle = (string)($prevState['teluguStyle'] ?? 'script');
    if ($wantsEnglishLettersTe) {
        $teluguStyle = 'transliteration';
    } elseif ($wantsTeluguSwitch || preg_match('/[\x{0C00}-\x{0C7F}]/u', $msg)) {
        $teluguStyle = 'script';
    }

    $prevStage = (string)($prevState['stage'] ?? (($draft['projectType'] !== '' || $draft['projectGoal'] !== '') ? 'REQUIREMENTS_DISCOVERY' : 'GREETING'));
    $answeredTopics = is_array($prevState['answeredTopics'] ?? null) ? $prevState['answeredTopics'] : [];
    $confirmedReqs = is_array($prevState['confirmedRequirements'] ?? null) ? $prevState['confirmedRequirements'] : [];
    $currentStage = $prevStage;
    $summaryShown = !empty($prevState['summaryShown']);
    $summaryConfirmed = !empty($prevState['summaryConfirmed']);
    $categoryLocked = !empty($prevState['categoryLocked']) || $draft['projectType'] !== '';
    $leadStep = (string)($prevState['leadStep'] ?? 'none');
    $readyToConfirmEnquiry = !empty($prevState['readyToConfirmEnquiry']);
    $projectCategory = (string)($prevState['projectCategory'] ?? '');
    $projectPurpose = (string)($prevState['projectPurpose'] ?? '');

    $buildState = function (array $overrides = []) use (
        &$prevState, &$currentStage, &$projectCategory, &$categoryLocked, &$projectPurpose,
        &$activeLang, &$teluguStyle, &$answeredTopics, &$confirmedReqs,
        &$summaryShown, &$summaryConfirmed, &$leadStep, &$readyToConfirmEnquiry
    ): array {
        return array_merge($prevState, [
            'stage'                 => $currentStage,
            'intent'                => (string)($prevState['intent'] ?? 'greeting'),
            'projectCategory'       => $projectCategory,
            'categoryLocked'        => $categoryLocked,
            'projectPurpose'        => $projectPurpose,
            'preferredLanguage'     => $activeLang,
            'teluguStyle'           => $teluguStyle,
            'preferredTone'         => 'respectful',
            'answeredTopics'        => array_values(array_unique($answeredTopics)),
            'confirmedRequirements' => array_values(array_unique($confirmedReqs)),
            'summaryShown'          => $summaryShown,
            'summaryConfirmed'      => $summaryConfirmed,
            'askedForName'          => ($leadStep === 'full_name'),
            'leadStep'              => $leadStep,
            'readyToConfirmEnquiry' => $readyToConfirmEnquiry,
            'submissionStatus'      => (string)($prevState['submissionStatus'] ?? 'idle'),
        ], $overrides);
    };

    if (rvit_is_sensitive_query($msg)) {
        if ($activeLang === 'te') {
            $reply = 'క్షమించండి అండి, అంతర్గత సిబ్బంది వివరాలు లేదా ప్రైవేట్ ధరల పట్టికలు ఇక్కడ పంచుకోలేము. మీరు మీ ప్రాజెక్ట్ అవసరాలు పంచుకుంటే, మా RVITians బృందం ఖచ్చితమైన అంచనాతో సహాయం చేస్తుంది.';
        } elseif (preg_match('/\b(how many|headcount|employee count|staff count|number of)\b/i', $lower)) {
            $reply = 'Information on exact developer headcount and individual pod rosters is determined during project allocation and is not currently available. We assign dedicated developer pods once your project request is submitted. Would you like to continue shaping your project brief?';
        } elseif (preg_match('/\b(price|pricing|cost|rate|how much)\b/i', $lower)) {
            $reply = 'Pricing and cost estimates are determined directly by the RVITians team after evaluating your finalized project specifications, and are not currently available here. Do you have a target budget range you would like noted in your Project Request?';
        } else {
            $reply = 'I can help scope your software project, features, timeline, and delivery goals, but I cannot share internal credentials or private operational records. Tell me what application or system you would like to build.';
        }
        $draft['discoveryState'] = $buildState();
        return [
            'reply' => rvit_enforce_respectful_reply($reply, $activeLang),
            'draft' => $draft,
            'readyToSubmit' => ($draft['clientName'] !== '' && ($draft['email'] !== '' || $draft['phone'] !== '') && $draft['projectGoal'] !== ''),
            'guardrailTriggered' => true,
            'suggestedReplies' => [],
        ];
    }

    // Handle explicit respect demand ("Maryada.", "Respectfully matladu.") without resetting stage or polluting entities
    $isPureRespectRequest = preg_match('/\b(maryada|mariyada|respect|respectful|respectfully|gauravam|gauravanga|polite|politely)\b/i', $lower)
        && !preg_match('/\b(website|mobile|app|erp|software|saas|cloud|api|ecommerce|e-commerce|pandla|fruit)\b/i', $lower);
    if ($isPureRespectRequest) {
        $repeatRespect = in_array('respect_acknowledged', $answeredTopics, true);
        if (!$repeatRespect) {
            $answeredTopics[] = 'respect_acknowledged';
        }
        $draft['discoveryState'] = $buildState(['intent' => 'respect_acknowledgment']);
        if ($activeLang === 'te') {
            if ($teluguStyle === 'transliteration') {
                $reply = $repeatRespect
                    ? 'Khachitanga andi, nenu eppudu meeru korukunna maryada mariyu gauravam tho ne matladutanu. Meere edaina website, app leda business project gurinchi telusukovalani anukuntunnara?'
                    : 'Kshaminchandi, tappakunda andi! Ikapai eppudu poorthi maryada mariyu gauravam tho ne matladutanu. Meeku RVITians nundi elanti sahayam kavalano cheppagalara?';
            } else {
                $reply = $repeatRespect
                    ? 'ఖచ్చితంగా అండి. నేను ఎల్లప్పుడూ పూర్తి మర్యాద మరియు గౌరవంతోనే మాట్లాడుతాను. మీరు ఏదైనా వెబ్‌సైట్, యాప్ లేదా వ్యాపార అవసరాల గురించి మాట్లాడాలనుకుంటున్నారా?'
                    : 'క్షమించండి, తప్పకుండా అండి! ఇకపై ఎల్లప్పుడూ పూర్తి మర్యాదతో మరియు గౌరవంగానే మాట్లాడుతాను. నేను మీకు ఏ విధంగా సహాయం చేయగలనో దయచేసి చెప్పగలరా?';
            }
        } else {
            $reply = $repeatRespect
                ? 'Of course — I will always speak with complete respect and courtesy. How may I assist you with RVITians today?'
                : 'I sincerely apologize if anything sounded casual. Going forward, I will always communicate with full respect and professionalism. How may I help you today?';
        }
        return [
            'reply' => rvit_enforce_respectful_reply($reply, $activeLang),
            'draft' => $draft,
            'readyToSubmit' => ($draft['clientName'] !== '' && ($draft['email'] !== '' || $draft['phone'] !== '') && $draft['projectGoal'] !== ''),
            'guardrailTriggered' => false,
            'suggestedReplies' => [],
        ];
    }

    // Explicit language switch while keeping stage & project context intact
    if ($wantsTeluguSwitch || $wantsEnglishLettersTe || $wantsHindiSwitch || $wantsEnglishSwitch) {
        $draft['discoveryState'] = $buildState(['intent' => 'language_preference']);
        if ($activeLang === 'te') {
            if ($teluguStyle === 'transliteration') {
                $reply = 'Tappakunda andi! Meeru cheppinatlu English aksharallo (Tenglish) lo ne matladukundam. Meeku RVITians services gurinchi kavala leda project gurinchi cheppagalara?';
            } else {
                $reply = $currentStage === 'BUSINESS_PURPOSE'
                    ? 'తప్పకుండా అండి! మీరు ఈ ' . rvit_category_label_te($projectCategory, $draft['recommendedService']) . ' ఏ వ్యాపారం లేదా అవసరం కోసం రూపొందించాలనుకుంటున్నారో చెప్పగలరా?'
                    : 'తప్పకుండా అండి! ఇకపై మనం తెలుగులోనే గౌరవంగా మాట్లాడుకుందాం. మీకు RVITians సేవల గురించి తెలియజేయాలా, లేదా మీరు ఏదైనా ప్రాజెక్ట్ గురించి చర్చించాలనుకుంటున్నారా?';
            }
        } elseif ($activeLang === 'hi') {
            $reply = 'Bilkul! Ab se hum Hindi mein aadar ke saath baat karenge. Batayein main RVITians ki taraf se aapki kya madad kar sakta hoon?';
        } else {
            $reply = 'Certainly! We can continue in English from here. How may I assist you with your project or RVITians services?';
        }
        return [
            'reply' => rvit_enforce_respectful_reply($reply, $activeLang),
            'draft' => $draft,
            'readyToSubmit' => ($draft['clientName'] !== '' && ($draft['email'] !== '' || $draft['phone'] !== '') && $draft['projectGoal'] !== ''),
            'guardrailTriggered' => false,
            'suggestedReplies' => [],
        ];
    }

    // Grammar/wording correction handling
    if (preg_match('/\b(?:chesanu\s+kaadu|kaadu|you\s+said|i\s+meant)\b/i', $lower) && !preg_match('/\b(website|mobile|app|erp|software|saas|cloud|api|ecommerce|e-commerce|portal|dashboard)\b/i', $lower)) {
        $draft['discoveryState'] = $buildState(['intent' => 'correction']);
        $corrReply = $activeLang === 'te'
            ? ($teluguStyle === 'transliteration'
                ? "Chala dhanyavadalu andi, 'chestanu' ane cheppali! Sare, meeru ye rakamaina website, app leda vyapara avasaram gurinchi alochistunnaru cheppagalara?"
                : "సరిచేసినందుకు ధన్యవాదాలు అండి — 'చేస్తాను' అనే అనాలి! దయచేసి మీరు ఏ రకమైన వెబ్‌సైట్, యాప్ లేదా వ్యాపార అవసరం గురించి ఆలోచిస్తున్నారో చెప్పగలరా?")
            : 'Thank you for pointing that out! How may I assist you further — or what kind of project would you like to explore?';
        return [
            'reply' => rvit_enforce_respectful_reply($corrReply, $activeLang),
            'draft' => $draft,
            'readyToSubmit' => ($draft['clientName'] !== '' && ($draft['email'] !== '' || $draft['phone'] !== '') && $draft['projectGoal'] !== ''),
            'guardrailTriggered' => false,
            'suggestedReplies' => [],
        ];
    }

    // Direct service info / capabilities / process questions
    if (preg_match('/\b(what is|explain|tell me about|how does)\b/i', $lower) && preg_match('/\b(e-?commerce|ecommerce|mobile app|custom software|erp|ai automation|cloud|api integration|ui\/?ux)\b/i', $lower)) {
        $infoReply = '**RVITians** engineers tailored digital products across web, mobile, cloud, ERP, and AI. What specific capability would you like to know more about?';
        if (preg_match('/e-?commerce|ecommerce/i', $lower)) {
            $infoReply = $activeLang === 'te'
                ? '**E-Commerce Development** అంటే మీ ఉత్పత్తుల కేటలాగ్, కార్ట్ & చెకౌట్, ఆన్‌లైన్ చెల్లింపులు (UPI/కార్డులు), ఆర్డర్ ట్రాకింగ్ మరియు అడ్మిన్ డ్యాష్‌బోర్డ్‌తో పూర్తిస్థాయి ఆన్‌లైన్ స్టోర్‌ను నిర్మించడం.'
                : '**E-Commerce Development** covers building an online storefront with product catalogs, categories, cart & checkout, online payments (UPI/cards/Stripe/Razorpay), inventory management, order tracking, shipping integrations, and an admin dashboard. Feel free to ask more or tell me what products you plan to sell!';
        } elseif (preg_match('/mobile/i', $lower)) {
            $infoReply = '**Mobile Application Development** covers Android and iOS apps (native or cross-platform with React Native / Flutter), including user accounts, push notifications, offline-first sync, and API integrations.';
        } elseif (preg_match('/erp/i', $lower)) {
            $infoReply = '**ERP & Business Automation** unifies billing/GST invoicing, inventory, approvals, HR/operations, and role-based dashboards into one custom platform.';
        } elseif (preg_match('/ai/i', $lower)) {
            $infoReply = '**AI & Machine Learning** includes intelligent chatbots/assistants, document OCR & extraction, workflow automation, and predictive analytics.';
        }
        $draft['discoveryState'] = $buildState(['intent' => 'service_info']);
        return [
            'reply' => rvit_enforce_respectful_reply($infoReply, $activeLang),
            'draft' => $draft,
            'readyToSubmit' => ($draft['clientName'] !== '' && ($draft['email'] !== '' || $draft['phone'] !== '') && $draft['projectGoal'] !== ''),
            'guardrailTriggered' => false,
            'suggestedReplies' => [],
        ];
    }

    if (preg_match('/\b(what services|which services|services do you|what do you offer|what do you provide|em\s+em\s+services|emi\s+services|services\s+unnay\w*|kya\s+services)\b/i', $lower)) {
        $draft['discoveryState'] = $buildState(['intent' => 'services_overview']);
        $svcReply = $activeLang === 'te'
            ? ($teluguStyle === 'transliteration'
                ? 'At **RVITians**, memu **Website & E-Commerce Development**, **Mobile Apps (Android & iOS)**, **Custom Software**, **ERP & Business Automation**, **AI & Machine Learning**, mariyu **Cloud Solutions** andistamu. Meeru ye service gurinchi telusukovalani anukuntunnaru leda mee project idea cheppagalara?'
                : 'మా **RVITians** ద్వారా మేము **Website Development**, **E-Commerce**, **Mobile Apps (Android & iOS)**, **Custom Software**, **ERP & Business Automation**, **AI & Machine Learning**, మరియు **Cloud Solutions** వంటి సేవలను అందిస్తున్నాము. మీరు వీటి గురించి తెలుసుకోవాలనుకుంటున్నారా లేదా మీ వ్యాపారం కోసం ఏదైనా ప్రాజెక్ట్ ప్రారంభించాలనుకుంటున్నారా?')
            : "I'd be happy to share! At **RVITians**, we offer **Website Development & E-Commerce**, **Custom Software**, **Mobile App Development (Android & iOS)**, **ERP & Business Automation**, **AI & Machine Learning**, **Cloud Solutions**, **API Integrations**, **UI/UX Design**, and **IT Consulting**. Are you exploring something for customers or your team?";
        return [
            'reply' => rvit_enforce_respectful_reply($svcReply, $activeLang),
            'draft' => $draft,
            'readyToSubmit' => ($draft['clientName'] !== '' && ($draft['email'] !== '' || $draft['phone'] !== '') && $draft['projectGoal'] !== ''),
            'guardrailTriggered' => false,
            'suggestedReplies' => [],
        ];
    }

    // Playful casual banter ("Cooking?", "How r u") & neutral acknowledgments ("That's good.")
    if (preg_match('/^(?:how\s+(?:r|are)\s+(?:u|you)|how[\'’]?s\s+it\s+going|how\s+do\s+you\s+do|what[\'’]?s\s+up|wassup|sup|ela\s+unnavu?|bagunnava|bagunnara|kaise\s+ho|kya\s+haal(?:\s+hai)?)[?!.\s]*$/i', trim($lower))) {
        $draft['discoveryState'] = $buildState(['intent' => 'small_talk']);
        $smallTalkReply = $activeLang === 'te'
            ? 'నేను చాలా బాగున్నాను, ధన్యవాదాలు అండి! మీరు ఎలా ఉన్నారు? RVITians సేవల గురించి తెలుసుకోవాలన్నా లేదా మీ ప్రాజెక్ట్ ఆలోచన గురించి మాట్లాడాలన్నా దయచేసి చెప్పగలరా.'
            : "I'm doing great, thank you for asking! How are you doing today? Feel free to ask about RVITians services or anything you're looking to build.";
        return [
            'reply' => rvit_enforce_respectful_reply($smallTalkReply, $activeLang),
            'draft' => $draft,
            'readyToSubmit' => ($draft['clientName'] !== '' && ($draft['email'] !== '' || $draft['phone'] !== '') && $draft['projectGoal'] !== ''),
            'guardrailTriggered' => false,
            'suggestedReplies' => [],
        ];
    }

    if (preg_match('/^\s*(?:cooking\??|what[\'’]?s\s+cooking\??)\s*$/i', trim($lower)) || preg_match('/\b(capital of|weather in|weather today|tell me a joke|write a poem|who won the|recipe for|president of|prime minister of|translate to|solve this math|trivia|meaning of life)\b/i', $lower)) {
        $draft['discoveryState'] = $buildState(['intent' => 'casual_banter']);
        $banterReply = preg_match('/cooking/i', $lower)
            ? ($activeLang === 'te'
                ? 'హాహా, వంటలు అయితే కాదు కానీ మీ వ్యాపారానికి చక్కటి వెబ్‌సైట్ లేదా సాఫ్ట్‌వేర్ రూపొందించడంలో మేము సిద్ధంగా ఉన్నాము! మీరు ఏదైనా ఆలోచన లేదా ప్రాజెక్ట్ గురించి చర్చించాలనుకుంటున్నారా?'
                : "Ha, no cooking in the kitchen here — though we are always ready to help build great websites, apps, or software at **RVITians**! Are you just saying hello, or thinking about a project today?")
            : "I'm **Talksy AI**, your project guide at **RVITians**. While I can't answer general trivia, I can certainly help you explore websites, mobile apps, custom software, ERP, or AI solutions.";
        return [
            'reply' => rvit_enforce_respectful_reply($banterReply, $activeLang),
            'draft' => $draft,
            'readyToSubmit' => ($draft['clientName'] !== '' && ($draft['email'] !== '' || $draft['phone'] !== '') && $draft['projectGoal'] !== ''),
            'guardrailTriggered' => false,
            'suggestedReplies' => [],
        ];
    }

    if (preg_match('/\b(personal project|no company|don\'?t have a company|individual|solo|freelance|for myself)\b/i', $lower)) {
        $draft['organization'] = 'Personal Project';
    }

    if (preg_match('/\b(who are rvit|tell me about rvit|about rvit|what is rvit|what are rvit)\b/i', $lower)) {
        $draft['discoveryState'] = $buildState(['intent' => 'about_rvitians']);
        return [
            'reply' => '**RVITians** is a software engineering team building tailored websites, mobile apps, cloud platforms, ERP systems, and AI workflows. Please let me know what you would like to explore today!',
            'draft' => $draft,
            'readyToSubmit' => ($draft['clientName'] !== '' && ($draft['email'] !== '' || $draft['phone'] !== '') && $draft['projectGoal'] !== ''),
            'guardrailTriggered' => false,
            'suggestedReplies' => [],
        ];
    }

    if (preg_match('/\b(how does the process work|how do you work|steps|workflow)\b/i', $lower) && str_contains($lower, '?')) {
        $draft['discoveryState'] = $buildState(['intent' => 'process_info']);
        return [
            'reply' => "Here is how it works:\n1. **Share your goal** — Tell me what you want to build and for which business.\n2. **Shape requirements** — Features appear on the left as we discuss.\n3. **Submit enquiry** — Once confirmed with your contact details, our team follows up promptly.",
            'draft' => $draft,
            'readyToSubmit' => ($draft['clientName'] !== '' && ($draft['email'] !== '' || $draft['phone'] !== '') && $draft['projectGoal'] !== ''),
            'guardrailTriggered' => false,
            'suggestedReplies' => [],
        ];
    }

    // Contact extraction & validation
    $emailMatch = [];
    if (preg_match('/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i', $msg, $emailMatch)) {
        $draft['email'] = $emailMatch[0];
    } elseif (str_contains($msg, '@') && ($draft['email'] === '' || $currentStage === 'LEAD_CAPTURE')) {
        $draft['discoveryState'] = $buildState(['intent' => 'invalid_email']);
        $badEmailReply = $activeLang === 'te'
            ? 'క్షమించండి అండి, ఆ **ఇమెయిల్ అడ్రస్** సరైన ఫార్మాట్‌లో లేనట్లుంది. దయచేసి మరొకసారి చెక్ చేసి ఇవ్వగలరా?'
            : "That doesn't look like a complete email address yet. Could you double-check and share your email address again?";
        return [
            'reply' => rvit_enforce_respectful_reply($badEmailReply, $activeLang),
            'draft' => $draft,
            'readyToSubmit' => false,
            'guardrailTriggered' => false,
            'suggestedReplies' => [],
        ];
    }

    $msgNoEmail = (string)preg_replace('/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i', ' ', $msg);
    $phoneMatch = [];
    if (preg_match_all('/(?:\+?\d[\d\s().-]{6,20}\d)/', $msgNoEmail, $allPhones)) {
        foreach ($allPhones[0] as $candPhone) {
            $candTrimmed = trim($candPhone);
            if (preg_match('/^(?:19|20)\d{2}\s*[-–\/]\s*(?:19|20)\d{2}$/', $candTrimmed)) {
                continue;
            }
            $digitsOnly = preg_replace('/\D/', '', $candTrimmed);
            if (strlen((string)$digitsOnly) >= 7 && strlen((string)$digitsOnly) <= 15) {
                $phoneMatch = [$candTrimmed];
                if ($draft['phone'] === '' || preg_match('/\b(?:phone|mobile|cell|whatsapp|number|reach\s+me|call\s+me)\b/i', $msg)) {
                    $draft['phone'] = $candTrimmed;
                }
                break;
            }
        }
    } elseif ($currentStage === 'LEAD_CAPTURE' && $leadStep === 'phone' && preg_match('/\d{3,}/', $msg) && empty($emailMatch)) {
        $draft['discoveryState'] = $buildState(['intent' => 'invalid_phone']);
        $badPhoneReply = $activeLang === 'te'
            ? 'క్షమించండి అండి, అది సరైన **ఫోన్ నంబర్** లాగా లేదు (కనీసం 10 అంకెలు అవసరం). దయచేసి మీ సరైన ఫోన్ నంబర్ ఇవ్వగలరా?'
            : 'That does not look like a valid phone number (7 to 15 digits required). Could you please share a valid phone number?';
        return [
            'reply' => rvit_enforce_respectful_reply($badPhoneReply, $activeLang),
            'draft' => $draft,
            'readyToSubmit' => false,
            'guardrailTriggered' => false,
            'suggestedReplies' => [],
        ];
    }

    $industryList = 'healthcare|health care|medical|pharma|pharmaceuticals|telemedicine|fintech|finance|banking|insurance|accounting|education|edtech|e-learning|elearning|ecommerce|e-commerce|retail|d2c|logistics|supply chain|shipping|freight|manufacturing|real estate|proptech|construction|hospitality|food|dining|travel|tourism|saas|b2b|software|technology|tech|it|it services|media|entertainment|fitness|wellness|agriculture|agritech|legal|automotive|aviation|telecom|energy|fashion|grocery|beauty|salon|fruits|fruit|fruit business';
    $locationList = 'india|usa|us|uk|uae|dubai|singapore|canada|australia|hyderabad|bangalore|bengaluru|mumbai|delhi|new delhi|chennai|pune|kolkata|ahmedabad|jaipur|kochi|noida|gurgaon|gurugram|london|new york|san francisco|remote|home|office|abroad';
    $orgSuffixRegex = '/\b(?:ltd|llc|inc|pvt|corp|co|solutions|technologies|tech|systems|studio|studios|agency|labs|group|clinic|hospital|mart|store|shop|bistro|cafe|bakery|logistics|enterprises|services|digital|health|foods|fruits|orchards|ventures|consulting|networks|works|hub)\b/i';
    $nonEntityWords = 'maryada|mariyada|respect|respectful|respectfully|gauravam|cooking|cook|pandla|pandlu|pandi|vyaparam|kosam|next|confirmed|confirm|requirements|requirement|thats|tenglish|english|telugu|script|letters|fruit|fruits|manchidi|bagundi|dhanyavadalu|kshaminchandi|sare|sari|chalu|pampandi|nirdharinchandi';

    // Extract organization cleanly (with standalone fallback ONLY during LEAD_CAPTURE business_name step)
    $orgMatch = [];
    if (preg_match('/\b(?:from|at|representing|working\s+(?:at|for|with)|(?:my|our)?\s*(?:company|organization|organisation|org|brand|business|startup)(?:\s+name)?(?:\s+is|\s*[:=-])?)\s+([A-Za-z0-9][A-Za-z0-9\s&.-]{1,45}?)(?=[,.;(|]|$|\s+(?:and|we|i|looking\s+(?:to|for)|need|want|with|building|creating|interested)\b)/i', $msg, $orgMatch)) {
        $candOrg = rtrim(trim((string)preg_replace('/^(?:a|an|the|my|our)\s+/i', '', $orgMatch[1])), '.,');
        $candOrg = rtrim(trim((string)preg_replace('/\s+(?:industry|sector|domain|field|background|space|market)$/i', '', $candOrg)), '.,');
        $candWords = preg_split('/\s+/', $candOrg) ?: [''];
        $isGenericNonOrg = preg_match('/^(?:scratch|today|rvit|rvitians|here|now|the|moment|present|background|industry|sector|domain|' . $nonEntityWords . '|' . $industryList . '|' . $locationList . ')$/i', $candOrg)
            || preg_match('/^(?:' . $locationList . ')$/i', $candWords[0] ?? '');
        if ($candOrg !== '' && !$isGenericNonOrg && ($draft['organization'] === '' || preg_match('/\b(?:company|organization|organisation|brand|business|startup)\s+(?:name\s+)?(?:is|:)/i', $msg))) {
            $draft['organization'] = $candOrg;
        }
    }
    if ($draft['organization'] === '' && !str_contains($msg, '?')) {
        $cleanNoContact = trim((string)preg_replace('/(?:\+?\d[\d\s().-]{6,20}\d)/', ' ', $msgNoEmail));
        if ($currentStage === 'LEAD_CAPTURE' && $leadStep === 'business_name' && mb_strlen($cleanNoContact) >= 2 && !preg_match('/\b(?:personal project|no company|individual|solo)\b/i', $cleanNoContact)) {
            $candOrg = rtrim(trim((string)preg_replace('/^(?:business|company|shop|store|org|organization)(?:\s+name)?(?:\s+is|\s*[:=-])\s*/i', '', $cleanNoContact)), '.,;:!?');
            if ($candOrg !== '' && !preg_match('/^(?:' . $nonEntityWords . '|' . $industryList . '|' . $locationList . ')$/i', $candOrg)) {
                $draft['organization'] = $candOrg;
            }
        } else {
            $orgSegments = array_values(array_filter(array_map('trim', preg_split('/[,|\n]+/', $cleanNoContact) ?: [])));
            if (count($orgSegments) > 1) {
                foreach ($orgSegments as $seg) {
                    if (preg_match($orgSuffixRegex, $seg)) {
                        $candOrg = trim($seg, " \t\n\r\0\x0B.,;:");
                        if ($candOrg !== '' && !preg_match('/^(?:' . $nonEntityWords . '|' . $industryList . '|' . $locationList . ')$/i', $candOrg) && !preg_match('/\b(what|which|how|em|emi|emiti|unnay|unnai|unnayi|kavali|chahiye)\b/i', $candOrg)) {
                            $draft['organization'] = $candOrg;
                            break;
                        }
                    }
                }
            }
        }
    }

    $msgCleanedForName = trim((string)preg_replace('/(?:\+?\d[\d\s().-]{6,20}\d)/', ' ', $msgNoEmail));
    $msgForName = trim((string)preg_replace('/\b(?:from|at|company\s*:?|organization\s*:?|organisation\s*:?|representing)\s+.*/i', '', $msgCleanedForName));
    $nonNameRegex = '/\b(a|an|the|looking|building|trying|interested|unsure|not|from|at|in|here|working|running|starting|thinking|planning|owner|founder|cofounder|co-founder|ceo|cto|manager|director|developer|engineer|designer|consultant|student|doctor|entrepreneur|businessman|merchant|pharmacist|teacher|build|website|app|want|need|yes|no|hi|hello|hey|start|project|thanks|thank|software|store|saas|portal|fast|mobile|email|phone|contact|naaku|naku|nenu|maku|kavali|cheyali|kaadu|avunu|entha|emi|peru|naa|oka|telugu|mujhe|humko|chahiye|karna|banana|batao|kya|mera|naam|hai|hoon|hindi|ek|ra|rey|arey|oy|oye|tammudu|thammudu|anna|annaya|annayya|akka|chelli|babu|mama|mava|macha|machan|chicha|babai|garu|andi|sir|madam|maam|ji|bro|dude|buddy|mate|friend|boss|there|everyone|guys|folks|all|bhai|bhaiya|bhayya|bhaiyya|yaar|dost|talksy|ai|bot|assistant|how|what|why|when|where|who|which|r|u|ur|you|are|am|is|was|were|be|do|does|did|can|could|will|would|have|has|this|that|it|its|we|us|our|me|my|your|nothing|something|cool|nice|awesome|well|bad|ela|unnav|unnavu|unnaru|bagunnava|bagunna|em|cheppu|cheppandi|haal|kaise|ho|theek|thik|sab|badhiya|mast|' . $nonEntityWords . '|' . $industryList . '|' . $locationList . ')\b/i';

    $nameMatch = [];
    if (preg_match('/\b(?:my name is|na+\s+peru|mera\s+naam|myself|name\s*[:=-]|contact\s*[:=-]|call me|this is|it[\'’]?s|its|i[\'’]?m|i am|nenu|main)\s+([A-Za-z][A-Za-z\'.-]*(?:\s+[A-Za-z][A-Za-z\'.-]*){0,2})/i', $msgForName, $nameMatch)) {
        $candName = trim($nameMatch[1], " \t\n\r\0\x0B.,;:");
        $candName = trim((string)preg_replace('/\s+\b(?:from|at|with|in|for|and|looking|building|want|need|email|phone|mobile|contact|hai|hoon|andi)\b.*$/i', '', $candName));
        if ($candName !== '' && !preg_match($nonNameRegex, $candName) && !preg_match($orgSuffixRegex, $candName) && ($draft['clientName'] === '' || preg_match('/\bmy\s+name\s+is\b/i', $msg))) {
            $draft['clientName'] = ucwords(mb_strtolower($candName));
        }
    } elseif ($draft['clientName'] === '') {
        $allowStandaloneName = ($currentStage === 'LEAD_CAPTURE' && $leadStep === 'full_name') || !empty($prevState['askedForName']);
        $segments = array_values(array_filter(array_map('trim', preg_split('/[,|\n]+|\s+-\s+/', $msgCleanedForName) ?: [])));
        if (count($segments) > 1 || $allowStandaloneName || (!empty($emailMatch) || !empty($phoneMatch))) {
            foreach ($segments as $seg) {
                $segClean = trim((string)preg_replace('/^(?:name|my\s+name\s+is|client|contact|person)\s*[:=-]\s*/i', '', $seg));
                $segClean = trim((string)preg_replace('/\b(?:from|at|with|company|organization|organisation|org|representing|email|phone|mobile)\b.*/i', '', $segClean));
                $segClean = trim($segClean, " \t\n\r\0\x0B.,;:");
                $words = array_values(array_filter(preg_split('/\s+/', $segClean) ?: []));
                if (count($words) >= 1 && count($words) <= 3 && preg_match('/^[A-Za-z\s.\'-]+$/', $segClean) && !preg_match($nonNameRegex, $segClean) && !preg_match($orgSuffixRegex, $segClean)) {
                    $hasSingleLetter = false;
                    foreach ($words as $w) {
                        if (strlen((string)preg_replace('/[^A-Za-z]/', '', $w)) < 2) {
                            $hasSingleLetter = true;
                            break;
                        }
                    }
                    if (!$hasSingleLetter) {
                        $draft['clientName'] = ucwords(mb_strtolower($segClean));
                        break;
                    }
                }
            }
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

    $isFruitBusinessMsg = (bool)preg_match('/\b(pandla|pandlu|pandi|fruit|fruits|mango|apples|grapes|orchard|fresh\s+produce|పండ్ల|పండ్లు|ఫల)\b/iu', $lower);
    $explicitSwitch = (bool)preg_match('/\b(?:change|switch)\s+(?:service|category|project)\s+to\b|\binstead\s+of\s+website\b/i', $lower);
    $canUpdateService = !$categoryLocked || $explicitSwitch;
    $isContactOrMetaTurn = !empty($emailMatch) || !empty($phoneMatch) || $isPureRespectRequest
        || preg_match('/^\s*(?:next\??|requirements?\s+confirmed\.?|confirm(?:ed)?\.?|that[\'’]?s\s+good\.?|okay|ok|sure|yes|avunu|సరే|నిర్ధారించాను)\s*[!.]*$/iu', trim($lower));

    if ($canUpdateService && !$isContactOrMetaTurn) {
        if (preg_match('/\b(e-?commerce|ecommerce|online store|online\s+sell|sell\s+online|cart|checkout|marketplace)\b/i', $lower)) {
            $draft['projectType'] = 'E-Commerce & Digital Storefront';
            $draft['recommendedService'] = 'Website Development';
            $draft['recommendedPlatform'] = 'RVITians LaunchPad';
            $categoryLocked = true;
        } elseif (preg_match('/\b(mobile|android|ios|flutter|react native)\b/i', $lower) || (preg_match('/\bapp\b/i', $lower) && !preg_match('/\bweb\s*app\b/i', $lower))) {
            $draft['projectType'] = 'Mobile Application (Android & iOS)';
            $draft['recommendedService'] = 'Mobile Application Development';
            $draft['recommendedPlatform'] = 'RVITians LaunchPad';
            $categoryLocked = true;
        } elseif (preg_match('/\b(restaurant|cafe|bakery|food|dining|bistro|table reservation)\b/i', $lower) && $draft['projectType'] === '') {
            $draft['projectType'] = 'Restaurant & Hospitality Web Portal';
            $draft['recommendedService'] = 'Website Development';
            $draft['recommendedPlatform'] = 'RVITians LaunchPad';
            $categoryLocked = true;
        } elseif (preg_match('/\b(ai|ocr|llm|rag|chatbot|machine learning|artificial intelligence|automat\w*)\b/i', $lower)) {
            $draft['projectType'] = 'AI & Intelligent Automation Solution';
            $draft['recommendedService'] = 'AI & Machine Learning';
            $draft['recommendedPlatform'] = 'RVITians FlowEngine';
            $categoryLocked = true;
        } elseif (preg_match('/\b(erp|inventory|procurement|invoic\w*|billing|payroll|clinic|hospital|school)\b/i', $lower)) {
            $draft['projectType'] = 'ERP & Business Automation';
            $draft['recommendedService'] = 'ERP & Business Automation';
            $draft['recommendedPlatform'] = 'RVITians OpsSuite';
            $categoryLocked = true;
        } elseif (preg_match('/\b(saas|multi-?tenant|subscription|custom software)\b/i', $lower)) {
            $draft['projectType'] = 'Custom Software / SaaS Platform';
            $draft['recommendedService'] = 'Custom Software Development';
            $draft['recommendedPlatform'] = 'RVITians CloudPulse';
            $categoryLocked = true;
        } elseif (preg_match('/\b(cloud|aws|azure|devops|kubernetes|legacy|moderniz\w*)\b/i', $lower)) {
            $draft['projectType'] = 'Cloud Modernization & Infrastructure';
            $draft['recommendedService'] = 'Digital Transformation';
            $draft['recommendedPlatform'] = 'RVITians Nexus Core';
            $categoryLocked = true;
        } elseif (preg_match('/\b(website|web app|portal|landing page|site|వెబ్‌సైట్|వెబ్సైట్)\b/iu', $lower)) {
            $draft['projectType'] = 'Website & Web Portal';
            $draft['recommendedService'] = 'Website Development';
            $draft['recommendedPlatform'] = 'RVITians LaunchPad';
            $categoryLocked = true;
        }
    }

    if ($isFruitBusinessMsg) {
        $projectPurpose = 'Fruit business (పండ్ల వ్యాపారం)';
        if ($draft['projectType'] === '' || $draft['projectType'] === 'Website & Web Portal') {
            $draft['projectType'] = 'E-Commerce Website Development';
            $draft['recommendedService'] = 'Website Development';
            $draft['recommendedPlatform'] = 'RVITians LaunchPad';
            $categoryLocked = true;
        }
        if ($draft['projectGoal'] === '' || mb_strlen($draft['projectGoal']) < 15) {
            $draft['projectGoal'] = 'పండ్ల వ్యాపారం కోసం వెబ్‌సైట్ (Fruit Business Website & Online Store)';
        }
        if (!in_array('Fruit catalog & pricing', $draft['features'], true)) {
            $draft['features'][] = 'Fruit catalog & pricing';
            $confirmedReqs[] = 'పండ్ల రకాలు & ధరల జాబితా (Fruit Catalog & Pricing)';
        }
    }

    $featureMap = [
        '/offline|sync/i' => 'Offline-first sync',
        '/rbac|role|permission/i' => 'Role-based access control',
        '/ocr|pdf|document/i' => 'Document OCR & extraction',
        '/erp|inventory|stock|స్టాక్/iu' => 'Inventory & stock management',
        '/bill|invoic|gst|stripe|payment|payments|upi|cod|checkout|పేమెంట్/iu' => 'Online payments & billing',
        '/mobile|android|ios|app/i' => 'Android & iOS mobile app',
        '/dashboard|analytic|report|admin|అడ్మిన్/iu' => 'Admin dashboard & analytics',
        '/sso|saml|oidc|login|account/i' => 'User authentication & accounts',
        '/api|webhook|integrat/i' => 'REST APIs & integrations',
        '/menu|ordering|order|cart|catalog|catalogue|fruits|pandla|ఆర్డర్|కేటలాగ్/iu' => 'Catalog & online ordering',
        '/delivery|track|dispatch|shipping|డెలివరీ/iu' => 'Order & delivery tracking',
    ];
    foreach ($featureMap as $pattern => $label) {
        if (preg_match($pattern, $msg) && !in_array($label, $draft['features'], true)) {
            $draft['features'][] = $label;
        }
    }

    $hasProjectDescriptor = (bool)preg_match('/\b(build|develop|create|redesign|portal|platform|dashboard|system|application|app|software|store|shop|ecommerce|e-commerce|restaurant|saas|ordering|booking|tracking|management|inventory|marketplace|mobile app|offline|ocr|erp|workflow|website|pandla|vyaparam|fruit|fruits|వెబ్‌సైట్|పండ్ల)\b/iu', $lower);
    $isPureIntro = (!empty($nameMatch) || !empty($orgMatch)) && !$hasProjectDescriptor;
    $isPureContact = (!empty($emailMatch) || !empty($phoneMatch)) && !$hasProjectDescriptor;
    $isGenericGreeting = (bool)preg_match('/^(?:hi|hello|hey|good morning|good afternoon|good evening|namaskaram|నమస్కారం|start a project|new project|help me)[!.\s]*$/iu', trim($lower));
    $isSimpleAck = (bool)preg_match('/^\s*(?:that[\'’]?s\s+good|thats\s+good|sounds\s+good|good|nice|great|ok|okay|alright|fine|cool|manchidi|bagundi|సరే|మంచిది)\s*[!.]*$/iu', trim($lower));

    $isBareCategoryRequest = (bool)preg_match('/^\s*(?:naaku|naku|maku|i|we|mujhe|memu)?\s*(?:oka|a|an|ek)?\s*(?:e-?commerce\s+)?(?:website|web\s*app|online\s*store|mobile\s*app|app|erp|software|saas|cloud)\s*(?:kavali|chahiye|banana\s+hai|cheyali|kavalanukuntunnanu|kavalanukuntunnaru|need|want)?[.!?\s]*$/i', $lower)
        || (bool)preg_match('/^\s*(?:i|we|naaku|naku|mujhe)\s+(?:want|need)\s+(?:to\s+(?:build|create|make|launch)\s+)?(?:a|an|oka)?\s*(?:website|online\s+store|mobile\s+app|app|erp|software)\s*[.!]*$/i', $lower);

    if (mb_strlen($msg) >= 10 && !$isPureIntro && !$isPureContact && !$isGenericGreeting && !$isSimpleAck && !$isContactOrMetaTurn && !$isBareCategoryRequest && ($draft['projectGoal'] === '' || mb_strlen($draft['projectGoal']) < 25)) {
        if ($hasProjectDescriptor || ($draft['clientName'] !== '' && count(preg_split('/\s+/', $msg) ?: []) >= 4)) {
            $draft['projectGoal'] = mb_substr($msg, 0, 500);
        }
    }

    $vaguePhrases = ['a website', 'build a website', 'make it fast', 'i want something good', 'an app', 'build an app', 'need software', 'software'];
    if (in_array(trim($lower), $vaguePhrases, true)) {
        $currentStage = 'PROJECT_DISCOVERY';
        $draft['discoveryState'] = $buildState(['intent' => 'project_discovery']);
        $vagueReply = $activeLang === 'te'
            ? 'తప్పకుండా అండి! మీకు ఏ రకమైన సేవ సరిపోతుందో తెలుసుకోవడానికి — దీనిని ఎవరు ఉపయోగిస్తారు మరియు దీని ద్వారా ఏమి చేయాలనుకుంటున్నారో చెప్పగలరా?'
            : "I'd be happy to help choose the right **RVITians** service! Who will use this solution, and what do you want it to do?";
        return [
            'reply' => rvit_enforce_respectful_reply($vagueReply, $activeLang),
            'draft' => $draft,
            'readyToSubmit' => false,
            'guardrailTriggered' => false,
            'suggestedReplies' => [],
        ];
    }

    if ($isGenericGreeting && $draft['projectType'] === '' && $draft['projectGoal'] === '' && $currentStage === 'GREETING') {
        $draft['discoveryState'] = $buildState(['intent' => 'greeting']);
        $greetReply = $activeLang === 'te'
            ? 'నమస్కారం! నేను **Talksy AI**, **RVITians** నుండి మీ ప్రాజెక్ట్ సహాయకుడిని. నేను మీకు ఏ విధంగా సహాయం చేయగలనో దయచేసి చెప్పగలరా?'
            : "Hello! Welcome to **RVITians**! I'm **Talksy AI**, your project guide. How may I assist you today — feel free to ask about our services or share anything you're looking to build.";
        return [
            'reply' => rvit_enforce_respectful_reply($greetReply, $activeLang),
            'draft' => $draft,
            'readyToSubmit' => false,
            'guardrailTriggered' => false,
            'suggestedReplies' => [],
        ];
    }

    if ($isSimpleAck && $currentStage === 'GREETING' && $draft['projectType'] === '' && $draft['projectGoal'] === '') {
        $draft['discoveryState'] = $buildState(['intent' => 'acknowledgment']);
        $ackReply = $activeLang === 'te'
            ? 'చాలా సంతోషం అండి! మీకు RVITians సేవల గురించి తెలుసుకోవాలన్నా లేదా ఏదైనా ప్రాజెక్ట్ ఆలోచన గురించి చర్చించాలన్నా ఎప్పుడైనా అడగవచ్చు.'
            : "Glad to hear that! Whenever you'd like to ask about **RVITians** services or share a project idea, please feel free to let me know.";
        return [
            'reply' => rvit_enforce_respectful_reply($ackReply, $activeLang),
            'draft' => $draft,
            'readyToSubmit' => false,
            'guardrailTriggered' => false,
            'suggestedReplies' => [],
        ];
    }

    if ($projectCategory === '') {
        if (stripos($draft['projectType'], 'e-commerce') !== false || $isFruitBusinessMsg) {
            $projectCategory = 'ecommerce';
        } elseif ($draft['recommendedService'] === 'Mobile Application Development') {
            $projectCategory = 'mobile_app';
        } elseif ($draft['recommendedService'] === 'ERP & Business Automation') {
            $projectCategory = 'erp';
        } elseif ($draft['recommendedService'] === 'AI & Machine Learning') {
            $projectCategory = 'ai_automation';
        } elseif ($draft['recommendedService'] === 'Website Development') {
            $projectCategory = 'website';
        } elseif ($draft['projectType'] !== '') {
            $projectCategory = 'custom_software';
        }
    }

    if (preg_match('/\b(sell|product|products|catalog|catalogue|categories|customers|clothing|electronics|grocery|కేటలాగ్|ధరలు|రకాలు)\b/iu', $lower)) {
        $answeredTopics[] = 'products';
    }
    if (preg_match('/\b(cart|checkout|payment|payments|upi|cod|login|register|పేమెంట్)\b/iu', $lower)) {
        $answeredTopics[] = 'checkout';
    }
    if (preg_match('/\b(inventory|stock|tracking|admin|dashboard|shipping|delivery|డెలివరీ)\b/iu', $lower)) {
        $answeredTopics[] = 'operations';
    }

    $isAskingNext = (bool)preg_match('/^\s*(?:next\??|what[\'’]?s\s+next\??|next\s+step\??|తదుపరి|ముందుకు)\s*[?!.]*$/iu', trim($lower));
    $isConfirmingReqs = preg_match('/\b(requirements?\s+confirmed|confirm\s+requirements?|looks\s+good|నిర్ధారించాను|సరిపోతాయి)\b/iu', $lower)
        || (($summaryShown || $currentStage === 'REQUIREMENTS_CONFIRMATION') && preg_match('/^(?:yes|yeah|yep|correct|confirm|confirmed|proceed|ok|okay|sure|avunu|అవును|సరే)\b/iu', trim($lower)));

    if ($isConfirmingReqs) {
        $summaryShown = true;
        $summaryConfirmed = true;
        if (empty($draft['features'])) {
            $draft['features'] = [
                'Catalog & online ordering',
                'Online payments & billing',
                'Order & delivery tracking',
                'Admin dashboard & stock management',
            ];
        }
        foreach ($draft['features'] as $f) {
            $confirmedReqs[] = $f;
        }
        if ($draft['projectGoal'] === '' || mb_strlen($draft['projectGoal']) < 15) {
            $draft['projectGoal'] = $projectPurpose !== ''
                ? $draft['recommendedService'] . ' for ' . $projectPurpose
                : $draft['recommendedService'] . ' project';
        }
    }

    $hasCategory = $projectCategory !== '' || $draft['projectType'] !== '';
    $hasPurpose = $projectPurpose !== '' || ($draft['projectGoal'] !== '' && mb_strlen(trim($draft['projectGoal'])) >= 10 && !$isGenericGreeting);
    $hasProjectScope = $hasCategory && $hasPurpose;
    $hasFullName = trim($draft['clientName']) !== '';
    $hasOrg = trim($draft['organization']) !== '';
    $hasPhone = trim($draft['phone']) !== '';
    $hasEmail = trim($draft['email']) !== '';
    $allLeadDone = $hasFullName && $hasOrg && $hasPhone && $hasEmail;
    $legacyMinimalReady = $hasFullName && ($hasPhone || $hasEmail) && $hasProjectScope;

    if ($prevStage === 'COMPLETED') {
        $currentStage = 'COMPLETED';
    } elseif ($allLeadDone && $hasProjectScope) {
        $currentStage = 'ENQUIRY_SUBMISSION';
        $leadStep = 'done';
        $readyToConfirmEnquiry = true;
        $summaryConfirmed = true;
        $summaryShown = true;
    } elseif ($summaryConfirmed || $prevStage === 'LEAD_CAPTURE' || ($hasFullName && $hasProjectScope)) {
        $currentStage = 'LEAD_CAPTURE';
        $leadStep = rvit_get_lead_capture_step($draft);
        if ($leadStep === 'done') {
            $currentStage = 'ENQUIRY_SUBMISSION';
            $readyToConfirmEnquiry = true;
        }
    } elseif ($hasProjectScope) {
        if ($prevStage === 'REQUIREMENTS_CONFIRMATION' || ($summaryShown && !$summaryConfirmed)) {
            $currentStage = 'REQUIREMENTS_CONFIRMATION';
            $summaryShown = true;
        } else {
            $currentStage = 'REQUIREMENTS_DISCOVERY';
        }
    } elseif ($hasCategory) {
        $currentStage = 'BUSINESS_PURPOSE';
    } elseif ($prevStage !== 'GREETING') {
        $currentStage = $prevStage;
    } else {
        $currentStage = 'PROJECT_DISCOVERY';
    }

    $readyToSubmit = $hasProjectScope && $hasFullName && ($hasEmail || $hasPhone) && ($allLeadDone || $legacyMinimalReady);

    if ($currentStage === 'PROJECT_DISCOVERY') {
        $reply = $activeLang === 'te'
            ? '**RVITians** ద్వారా మీరు ఏ రకమైన ప్రాజెక్ట్ చేయాలనుకుంటున్నారో దయచేసి చెప్పగలరా — **వెబ్‌సైట్**, **మొబైల్ యాప్**, **కస్టమ్ సాఫ్ట్‌వేర్ / ERP**, లేదా **AI ఆటోమేషన్**?'
            : 'What kind of product or business goal are you looking to build with **RVITians** — such as a **website**, **mobile app**, **custom software / ERP**, or **AI automation**?';
    } elseif ($currentStage === 'BUSINESS_PURPOSE') {
        $reply = $activeLang === 'te'
            ? 'చాలా సంతోషం అండి! మేము మీ కోసం **' . rvit_category_label_te($projectCategory, $draft['recommendedService']) . '** రూపొందించడంలో సహాయం చేయగలము. దయచేసి ఈ వెబ్‌సైట్ ఏ వ్యాపారం లేదా అవసరం కోసం కావాలనుకుంటున్నారో చెప్పగలరా?'
            : 'Certainly! We can help build your **' . $draft['recommendedService'] . '** solution. May I ask what business or purpose this project is for?';
    } elseif ($currentStage === 'REQUIREMENTS_DISCOVERY') {
        $isFruitFlow = $isFruitBusinessMsg || stripos($projectPurpose, 'fruit') !== false;
        if (!in_array('products', $answeredTopics, true) && !in_array('products_asked', $answeredTopics, true)) {
            $answeredTopics[] = 'products_asked';
            $reply = $activeLang === 'te'
                ? ($isFruitFlow
                    ? 'పండ్ల వ్యాపారం కోసం వెబ్‌సైట్ రూపొందించడం చాలా మంచి ఆలోచన అండి. మీ వెబ్‌సైట్‌లో కేవలం పండ్ల రకాలు మరియు వాటి ధరల జాబితా (Catalogue) మాత్రమే చూపించాలనుకుంటున్నారా, లేక కస్టమర్లు నేరుగా ఆన్‌లైన్‌లో ఆర్డర్ చేసి హోమ్ డెలివరీ పొందే సౌకర్యం కావాలనుకుంటున్నారా?'
                    : 'చాలా మంచిదండి! మీ వెబ్‌సైట్‌లో ఏ ఉత్పత్తులు లేదా సేవలు ఉంటాయో, మరియు ఆన్‌లైన్ ఆర్డరింగ్ కావాలా లేదా చెప్పగలరా?')
                : ($isFruitFlow
                    ? 'A website for your fruit business is a great idea! Would you like an informational fruit catalogue with daily prices, or online ordering with cart and home delivery?'
                    : 'What products or services will your platform feature, and do you need online ordering?');
        } elseif (!in_array('checkout', $answeredTopics, true) && !in_array('checkout_asked', $answeredTopics, true)) {
            $answeredTopics[] = 'checkout_asked';
            $reply = $activeLang === 'te'
                ? 'తప్పకుండా అండి! తదుపరి — మీ కస్టమర్ల కోసం **కిలోల/డజన్ల వారీగా ధరలు**, **ఆన్‌లైన్ పేమెంట్స్ (UPI / కార్డులు) లేదా క్యాష్ ఆన్ డెలివరీ (COD)**, మరియు **హోమ్ డెలివరీ ట్రాకింగ్** వంటి ఫీచర్లు కావాలనుకుంటున్నారా?'
                : 'Next, would you like **online payments (UPI / cards / COD)**, **weight-based pricing**, and **home delivery tracking** included?';
        } else {
            $answeredTopics[] = 'operations_asked';
            $reply = $activeLang === 'te'
                ? 'చాలా బాగుంది అండి! రోజూ స్టాక్ మరియు ధరలు అప్‌డేట్ చేయడానికి **అడ్మిన్ డ్యాష్‌బోర్డ్** కూడా కావాలా? మీ అవసరాలన్నీ పూర్తయితే "నిర్ధారించాను" (Requirements confirmed) అని చెప్పగలరు.'
                : 'Would you also like an **admin dashboard** to update daily stock and orders? Whenever ready, reply **"Requirements confirmed"**.';
        }
    } elseif ($currentStage === 'REQUIREMENTS_CONFIRMATION') {
        $reqList = !empty($draft['features']) ? implode(', ', $draft['features']) : 'Fruit catalog & pricing, Online ordering, Home delivery & Admin dashboard';
        $reply = $activeLang === 'te'
            ? "**మీ ప్రాజెక్ట్ వివరాల సారాంశం**\n- **సేవ:** " . rvit_category_label_te($projectCategory, $draft['recommendedService']) . "\n- **ఉద్దేశ్యం:** " . ($projectPurpose ?: $draft['projectGoal']) . "\n- **ఫీచర్లు:** {$reqList}\n\nఈ వివరాలు అన్నీ సరైనవేనా అండి? దయచేసి నిర్ధారించండి (Confirm)."
            : "**Requirements Summary**\n- **Service:** {$draft['recommendedService']}\n- **Purpose:** " . ($projectPurpose ?: $draft['projectGoal']) . "\n- **Features:** {$reqList}\n\nDoes everything look accurate? Reply **confirmed** to proceed.";
    } elseif ($currentStage === 'LEAD_CAPTURE') {
        if ($leadStep === 'full_name') {
            $reply = $activeLang === 'te'
                ? 'ధన్యవాదాలు అండి! మీ **' . rvit_category_label_te($projectCategory, $draft['recommendedService']) . '** అవసరాలను నమోదు చేసుకున్నాము. మీ ఎంక్వైరీని మా RVITians బృందానికి పంపడానికి ముందుగా, దయచేసి మీ **పూర్తి పేరు** (Full Name) చెప్పగలరా?'
                : 'Thank you! We have noted your **' . $draft['recommendedService'] . '** requirements. First, may I please have your **full name**?';
        } elseif ($leadStep === 'business_name') {
            $reply = $activeLang === 'te'
                ? "ధన్యవాదాలు, **{$draft['clientName']}** గారు! తదుపరి, దయచేసి మీ **వ్యాపారం లేదా కంపెనీ పేరు** (Business / Company Name) చెప్పగలరా? (వ్యక్తిగత ప్రాజెక్ట్ అయితే 'Personal Project' అని చెప్పవచ్చు.)"
                : "Thank you, **{$draft['clientName']}**! Next, what is your **business or company name**? (Or reply \"Personal Project\".)";
        } elseif ($leadStep === 'phone') {
            $reply = $activeLang === 'te'
                ? "చాలా మంచిదండి (**{$draft['organization']}**)! మా RVITians బృందం మిమ్మల్ని సంప్రదించడానికి దయచేసి మీ **ఫోన్ నంబర్** (Phone Number) ఇవ్వగలరా?"
                : "Got it (**{$draft['organization']}**)! Could you please share the best **phone number** for our RVITians team to reach you?";
        } else {
            $reply = $activeLang === 'te'
                ? 'ధన్యవాదాలు అండి! చివరిగా, ప్రాజెక్ట్ వివరాలు మరియు అప్‌డేట్స్ పంపడానికి మీ **ఇమెయిల్ అడ్రస్** (Email Address) చెప్పగలరా?'
                : 'Thank you! Finally, could you please share your **email address** so our team can send updates and your Reference ID?';
        }
    } elseif ($currentStage === 'ENQUIRY_SUBMISSION') {
        $contacts = implode(' · ', array_filter([$draft['phone'], $draft['email']]));
        $reply = $activeLang === 'te'
            ? "ధన్యవాదాలు, **{$draft['clientName']}** గారు! మీ ఎంక్వైరీ వివరాలన్నీ సిద్ధంగా ఉన్నాయి ({$contacts}). దయచేసి ఎడమవైపు ఉన్న వివరాలను పరిశీలించి **Confirm & Send to RVITians** బటన్ పై క్లిక్ చేయండి!"
            : "Thank you, **{$draft['clientName']}**! Your **{$draft['recommendedService']}** brief and contact details ({$contacts}) are saved on the left. Click **Confirm & Send to RVITians** when ready!";
    } else {
        $reply = $activeLang === 'te'
            ? 'మీ ప్రాజెక్ట్ ఎంక్వైరీ ఇప్పటికే విజయవంతంగా సమర్పించబడింది అండి! మీకు మరేదైనా సహాయం కావాలంటే దయచేసి చెప్పగలరా.'
            : 'Your project enquiry has already been submitted! Please let me know if there is anything else I can help with.';
    }

    $draft['discoveryState'] = $buildState([
        'intent'          => mb_strtolower($currentStage),
        'projectCategory' => $projectCategory,
        'projectPurpose'  => $projectPurpose,
        'categoryLocked'  => $categoryLocked,
        'askedForName'    => ($leadStep === 'full_name'),
    ]);

    return [
        'reply' => rvit_enforce_respectful_reply($reply, $activeLang),
        'draft' => $draft,
        'readyToSubmit' => $readyToSubmit,
        'guardrailTriggered' => false,
        'suggestedReplies' => [],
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
    $modules = !empty($draft['features']) && is_array($draft['features'])
        ? array_values($draft['features'])
        : ['Core client portal & dashboard', 'Role-based access & audit trail'];
    $platform = (string)($draft['recommendedPlatform'] ?? 'Web Application');
    $arch = (string)($draft['deploymentPreference'] ?? 'Cloud Production');
    $goal = htmlspecialchars((string)($draft['projectGoal'] ?? $draft['recommendedService'] ?? ''), ENT_QUOTES, 'UTF-8');
    $stack = array_values(array_filter([$platform, $arch]));
    return [
        'headline' => ($draft['projectTitle'] ?: ($draft['projectType'] ?: 'Custom Software Platform')),
        'recommendedService' => $draft['recommendedService'] ?? '',
        'recommendedPlatform' => $platform,
        'architectureTrack' => $arch,
        'proposedModules' => $modules,
        'recommendedStack' => $stack,
        'executiveSummaryHtml' => $goal !== '' ? '<p>' . $goal . '</p>' : '',
        'timelineHorizon' => ($draft['timeline'] ?? '') ?: 'To be finalized during pod kickoff',
        'budgetHorizon' => ($draft['budgetRange'] ?? '') ?: 'Milestone estimate upon technical triage',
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

    $summaryParts = array_filter([
        'Service: ' . ($draft['recommendedService'] ?: 'Custom Software Development'),
        'Purpose: ' . $draft['projectGoal'],
        !empty($draft['features']) ? 'Features: ' . implode(', ', $draft['features']) : '',
        $draft['timeline'] !== '' ? 'Timeline: ' . $draft['timeline'] : '',
    ]);

    $record = [
        'referenceId' => $referenceId,
        'source' => 'Talksy AI',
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
        'conversationSummary' => implode(' | ', $summaryParts),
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

    $storageWritable = is_dir($dir) && is_writable($dir);
    if (!$storageWritable && is_dir($dir)) {
        $probeFile = $dir . '/.rw_probe_' . bin2hex(random_bytes(3));
        if (@file_put_contents($probeFile, 'ok') !== false) {
            @unlink($probeFile);
            $storageWritable = true;
        }
    }

    return [
        'phpVersion' => PHP_VERSION,
        'storageWritable' => $storageWritable,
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

