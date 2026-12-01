<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/config.php';
require_once dirname(__DIR__) . '/includes/repository.php';

send_security_headers();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    rvit_json_response(['ok' => false, 'error' => 'Method not allowed.'], 405);
}

$data = rvit_read_json_input();
if (!verify_csrf($data['csrf_token'] ?? null)) {
    rvit_json_response(['ok' => false, 'error' => 'Invalid security token. Please refresh and try again.'], 403);
}

// Check Talksy AI availability from MySQL if ready
$pdo = rvit_db_try();
if ($pdo !== null) {
    $talksy = rvit_repo_get_talksy_config();
    if (($talksy['availability_status'] ?? 'ready') === 'maintenance') {
        rvit_json_response([
            'ok' => false,
            'error' => ($talksy['status_notice'] ?? '') ?: 'Talksy AI is currently in maintenance mode. Please reach out via the Contact form.',
        ], 503);
    }
}

$message = rvit_clean_text($data['message'] ?? '', 1500);
if ($message === '') {
    rvit_json_response(['ok' => false, 'error' => 'Message cannot be empty.'], 422);
}

$draft = rvit_sanitize_draft(is_array($data['draft'] ?? null) ? $data['draft'] : []);
$scoped = rvit_scope_turn($message, $draft);
$reply = $scoped['reply'];
$updatedDraft = $scoped['draft'];

// Optional Live AI Integration (OpenRouter or Gemini REST API when key configured)
if (!$scoped['guardrailTriggered'] && function_exists('curl_init')) {
    $openRouterKey = env_val('OPENROUTER_API_KEY');
    $geminiKey = env_val('GEMINI_API_KEY');
    $systemPrompt = 'You are Talksy AI (never say RVIT AI), the RVITians Project Communication Assistant. Reply in 1-3 concise, warm sentences. If the user writes in Telugu/Tenglish, reply in natural Tenglish (Romanized Telugu in English letters). If the user writes in Hindi/Hinglish, reply in natural Hinglish (Romanized Hindi in English letters). Never leak reasoning, never invent developer headcount or fixed pricing, and never dump full summaries or tech stacks in chat. Known draft: clientName=' . $updatedDraft['clientName'] . ', projectGoal=' . $updatedDraft['projectGoal'] . ', email=' . $updatedDraft['email'] . ', phone=' . $updatedDraft['phone'];

    if ($openRouterKey !== '') {
        $ch = curl_init('https://openrouter.ai/api/v1/chat/completions');
        if ($ch !== false) {
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_POST => true,
                CURLOPT_TIMEOUT => 12,
                CURLOPT_HTTPHEADER => [
                    'Content-Type: application/json',
                    'Authorization: Bearer ' . $openRouterKey,
                ],
                CURLOPT_POSTFIELDS => json_encode([
                    'model' => env_val('OPENROUTER_MODEL', 'openai/gpt-4o-mini'),
                    'messages' => [
                        ['role' => 'system', 'content' => $systemPrompt],
                        ['role' => 'user', 'content' => $message],
                    ],
                ]),
            ]);
            $rawResp = curl_exec($ch);
            $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
            curl_close($ch);
            if ($status >= 200 && $status < 300 && is_string($rawResp)) {
                $decoded = json_decode($rawResp, true);
                $aiText = $decoded['choices'][0]['message']['content'] ?? null;
                $cleanedAi = rvit_clean_assistant_reply(is_string($aiText) ? $aiText : null);
                if ($cleanedAi !== null) {
                    $reply = $cleanedAi;
                }
            }
        }
    } elseif ($geminiKey !== '') {
        $endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' . rawurlencode($geminiKey);
        $ch = curl_init($endpoint);
        if ($ch !== false) {
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_POST => true,
                CURLOPT_TIMEOUT => 12,
                CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
                CURLOPT_POSTFIELDS => json_encode([
                    'systemInstruction' => ['parts' => [['text' => $systemPrompt]]],
                    'contents' => [['role' => 'user', 'parts' => [['text' => $message]]]],
                ]),
            ]);
            $rawResp = curl_exec($ch);
            $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
            curl_close($ch);
            if ($status >= 200 && $status < 300 && is_string($rawResp)) {
                $decoded = json_decode($rawResp, true);
                $aiText = $decoded['candidates'][0]['content']['parts'][0]['text'] ?? null;
                $cleanedAi = rvit_clean_assistant_reply(is_string($aiText) ? $aiText : null);
                if ($cleanedAi !== null) {
                    $reply = $cleanedAi;
                }
            }
        }
    }
}

rvit_json_response([
    'ok' => true,
    'reply' => $reply,
    'draft' => $updatedDraft,
    'readyToSubmit' => $scoped['readyToSubmit'],
    'guardrailTriggered' => $scoped['guardrailTriggered'],
    'suggestedReplies' => $scoped['suggestedReplies'],
]);
