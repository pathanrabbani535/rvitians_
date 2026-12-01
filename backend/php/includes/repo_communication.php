<?php
declare(strict_types=1);

/**
 * RVITians Command Center — Team Communication Repository
 * Covers: Direct Messages (1:1), Project Discussions (participant-scoped with @mentions),
 * Targeted Announcements (org / department / members / project with read acknowledgements),
 * and Employee Notifications + Deadline Alert Sync.
 */

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/auth.php';
require_once __DIR__ . '/repo_tasks.php';

// =========================================================================
// A. DIRECT MESSAGES (1:1 between Admins and Crew Members)
// =========================================================================

function rvit_comm_make_dm_key(string $t1, int $id1, string $t2, int $id2): string
{
    $a = "{$t1}:{$id1}";
    $b = "{$t2}:{$id2}";
    return strcmp($a, $b) <= 0 ? "{$a}|{$b}" : "{$b}|{$a}";
}

function rvit_comm_resolve_actor_name(string $type, int $id): ?string
{
    $pdo = rvit_db();
    if ($type === 'admin') {
        $stmt = $pdo->prepare('SELECT full_name FROM admin_users WHERE id = ? AND is_active = 1 LIMIT 1');
        $stmt->execute([$id]);
        $val = $stmt->fetchColumn();
        return is_string($val) ? $val : null;
    }
    $stmt = $pdo->prepare('SELECT full_name FROM employees WHERE id = ? AND account_status IN ("active","invited") LIMIT 1');
    $stmt->execute([$id]);
    $val = $stmt->fetchColumn();
    return is_string($val) ? $val : null;
}

function rvit_comm_get_or_create_dm(
    string $selfType,
    int $selfId,
    string $selfName,
    string $peerType,
    int $peerId
): array {
    if (!in_array($selfType, ['admin', 'employee'], true) || !in_array($peerType, ['admin', 'employee'], true)) {
        return ['ok' => false, 'error' => 'Invalid participant type.'];
    }
    if ($selfType === $peerType && $selfId === $peerId) {
        return ['ok' => false, 'error' => 'Cannot start a direct conversation with yourself.'];
    }

    $peerName = rvit_comm_resolve_actor_name($peerType, $peerId);
    if ($peerName === null) {
        return ['ok' => false, 'error' => 'Recipient is not active or does not exist.'];
    }

    $key = rvit_comm_make_dm_key($selfType, $selfId, $peerType, $peerId);
    $pdo = rvit_db();
    $stmt = $pdo->prepare('SELECT id FROM direct_conversations WHERE conversation_key = ? LIMIT 1');
    $stmt->execute([$key]);
    $convId = (int)$stmt->fetchColumn();

    if ($convId <= 0) {
        $pdo->prepare('INSERT INTO direct_conversations (conversation_key, subject, last_message_at) VALUES (?, "", UTC_TIMESTAMP())')
            ->execute([$key]);
        $convId = (int)$pdo->lastInsertId();

        $ins = $pdo->prepare(
            'INSERT IGNORE INTO conversation_participants (conversation_id, participant_type, participant_id, participant_name, last_read_at)
             VALUES (?, ?, ?, ?, ?)'
        );
        $ins->execute([$convId, $selfType, $selfId, $selfName, gmdate('Y-m-d H:i:s')]);
        $ins->execute([$convId, $peerType, $peerId, $peerName, null]);
    }

    return ['ok' => true, 'conversation_id' => $convId, 'peer_name' => $peerName];
}

function rvit_comm_list_conversations(string $selfType, int $selfId, string $search = ''): array
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'SELECT dc.id, dc.last_message_at,
                cp_self.last_read_at,
                cp_peer.participant_type AS peer_type,
                cp_peer.participant_id AS peer_id,
                cp_peer.participant_name AS peer_name,
                (SELECT dm.body FROM direct_messages dm WHERE dm.conversation_id = dc.id ORDER BY dm.created_at DESC LIMIT 1) AS last_message_body,
                (SELECT COUNT(*) FROM direct_messages dm
                 WHERE dm.conversation_id = dc.id
                   AND NOT (dm.sender_type = ? AND dm.sender_id = ?)
                   AND (cp_self.last_read_at IS NULL OR dm.created_at > cp_self.last_read_at)) AS unread_count
         FROM conversation_participants cp_self
         INNER JOIN direct_conversations dc ON dc.id = cp_self.conversation_id
         INNER JOIN conversation_participants cp_peer
           ON cp_peer.conversation_id = dc.id
          AND NOT (cp_peer.participant_type = ? AND cp_peer.participant_id = ?)
         WHERE cp_self.participant_type = ? AND cp_self.participant_id = ?
         ORDER BY dc.last_message_at DESC'
    );
    $stmt->execute([$selfType, $selfId, $selfType, $selfId, $selfType, $selfId]);
    $rows = $stmt->fetchAll();

    $q = strtolower(trim($search));
    if ($q !== '') {
        $rows = array_values(array_filter($rows, static function (array $r) use ($q): bool {
            return str_contains(strtolower((string)$r['peer_name']), $q)
                || str_contains(strtolower((string)($r['last_message_body'] ?? '')), $q);
        }));
    }
    return $rows;
}

function rvit_comm_list_contacts(): array
{
    $pdo = rvit_db();
    $admins = $pdo->query('SELECT id, full_name, email, role FROM admin_users WHERE is_active = 1 ORDER BY full_name ASC')->fetchAll();
    $employees = $pdo->query(
        'SELECT e.id, e.employee_code, e.full_name, e.official_email AS email, d.name AS department_name, dg.title AS designation_title
         FROM employees e
         LEFT JOIN departments d ON d.id = e.department_id
         LEFT JOIN designations dg ON dg.id = e.designation_id
         WHERE e.account_status IN ("active","invited")
         ORDER BY e.full_name ASC'
    )->fetchAll();

    return ['admins' => $admins, 'employees' => $employees];
}

function rvit_comm_verify_dm_participant(int $conversationId, string $selfType, int $selfId): bool
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'SELECT 1 FROM conversation_participants WHERE conversation_id = ? AND participant_type = ? AND participant_id = ? LIMIT 1'
    );
    $stmt->execute([$conversationId, $selfType, $selfId]);
    return (bool)$stmt->fetch();
}

function rvit_comm_get_dm_messages(int $conversationId, string $selfType, int $selfId, string $search = ''): array
{
    if (!rvit_comm_verify_dm_participant($conversationId, $selfType, $selfId)) {
        return ['ok' => false, 'error' => 'Unauthorized conversation access.'];
    }

    $pdo = rvit_db();
    $where = ['dm.conversation_id = ?'];
    $params = [$conversationId];
    $q = trim($search);
    if ($q !== '') {
        $where[] = '(dm.body LIKE ? OR dm.attachment_original_name LIKE ?)';
        $params[] = '%' . $q . '%';
        $params[] = '%' . $q . '%';
    }

    $stmt = $pdo->prepare(
        'SELECT dm.*, r.body AS reply_preview, r.sender_name AS reply_sender_name
         FROM direct_messages dm
         LEFT JOIN direct_messages r ON r.id = dm.reply_to_message_id
         WHERE ' . implode(' AND ', $where) . '
         ORDER BY dm.created_at ASC
         LIMIT 200'
    );
    $stmt->execute($params);
    $messages = $stmt->fetchAll();

    // Mark as read
    $pdo->prepare(
        'UPDATE conversation_participants SET last_read_at = UTC_TIMESTAMP()
         WHERE conversation_id = ? AND participant_type = ? AND participant_id = ?'
    )->execute([$conversationId, $selfType, $selfId]);

    return ['ok' => true, 'messages' => $messages];
}

function rvit_comm_send_dm(
    int $conversationId,
    string $senderType,
    int $senderId,
    string $senderName,
    string $body,
    ?int $replyToId = null,
    ?array $attachment = null
): array {
    if (!rvit_comm_verify_dm_participant($conversationId, $senderType, $senderId)) {
        return ['ok' => false, 'error' => 'Unauthorized conversation access.'];
    }
    $clean = trim($body);
    if ($clean === '' && empty($attachment['stored_name'])) {
        return ['ok' => false, 'error' => 'Message text or attachment is required.'];
    }

    $pdo = rvit_db();
    $pdo->prepare(
        'INSERT INTO direct_messages
         (conversation_id, reply_to_message_id, sender_type, sender_id, sender_name, body,
          attachment_stored_name, attachment_original_name, attachment_mime_type, attachment_size)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )->execute([
        $conversationId,
        $replyToId ?: null,
        $senderType,
        $senderId,
        $senderName,
        $clean,
        (string)($attachment['stored_name'] ?? ''),
        (string)($attachment['original_name'] ?? ''),
        (string)($attachment['mime_type'] ?? ''),
        (int)($attachment['file_size'] ?? 0),
    ]);
    $msgId = (int)$pdo->lastInsertId();

    $pdo->prepare('UPDATE direct_conversations SET last_message_at = UTC_TIMESTAMP() WHERE id = ?')->execute([$conversationId]);
    $pdo->prepare(
        'UPDATE conversation_participants SET last_read_at = UTC_TIMESTAMP()
         WHERE conversation_id = ? AND participant_type = ? AND participant_id = ?'
    )->execute([$conversationId, $senderType, $senderId]);

    // Notify peer(s)
    $peers = $pdo->prepare(
        'SELECT participant_type, participant_id FROM conversation_participants
         WHERE conversation_id = ? AND NOT (participant_type = ? AND participant_id = ?)'
    );
    $peers->execute([$conversationId, $senderType, $senderId]);
    foreach ($peers->fetchAll() as $p) {
        $preview = $clean !== '' ? mb_substr($clean, 0, 120) : ('Sent attachment: ' . ($attachment['original_name'] ?? 'file'));
        if ($p['participant_type'] === 'employee') {
            rvit_tasks_notify_employee((int)$p['participant_id'], 'message', 'direct_conversation', $conversationId, 'New message from ' . $senderName, $preview);
        } else {
            rvit_tasks_notify_admin('message', 'direct_conversation', $conversationId, 'New message from ' . $senderName, $preview);
        }
    }

    return ['ok' => true, 'message_id' => $msgId];
}

// =========================================================================
// B. PROJECT DISCUSSIONS (Participant & Admin Scoped, with @mentions)
// =========================================================================

function rvit_comm_list_project_discussions(int $projectId, string $viewerType, int $viewerId, string $search = ''): array
{
    if ($viewerType === 'employee' && !rvit_tasks_employee_is_project_member($projectId, $viewerId)) {
        return ['ok' => false, 'error' => 'You are not authorized to access discussions for this project.'];
    }

    $pdo = rvit_db();
    $where = ['pd.active_project_id = ?'];
    $params = [$projectId];
    $q = trim($search);
    if ($q !== '') {
        $where[] = '(pd.title LIKE ? OR EXISTS (SELECT 1 FROM project_discussion_messages m WHERE m.discussion_id = pd.id AND m.body LIKE ?))';
        $params[] = '%' . $q . '%';
        $params[] = '%' . $q . '%';
    }

    $stmt = $pdo->prepare(
        'SELECT pd.*,
                (SELECT COUNT(*) FROM project_discussion_messages m WHERE m.discussion_id = pd.id) AS messages_count,
                (SELECT MAX(m.created_at) FROM project_discussion_messages m WHERE m.discussion_id = pd.id) AS last_reply_at
         FROM project_discussions pd
         WHERE ' . implode(' AND ', $where) . '
         ORDER BY pd.is_pinned DESC, pd.updated_at DESC'
    );
    $stmt->execute($params);

    return ['ok' => true, 'discussions' => $stmt->fetchAll()];
}

function rvit_comm_create_discussion(int $projectId, string $title, string $firstBody, string $authorType, int $authorId, string $authorName, ?array $attachment = null): array
{
    if ($authorType === 'employee' && !rvit_tasks_employee_is_project_member($projectId, $authorId)) {
        return ['ok' => false, 'error' => 'Only assigned project members and administrators can create discussions.'];
    }
    $cleanTitle = trim($title);
    if ($cleanTitle === '') {
        return ['ok' => false, 'error' => 'Discussion topic title is required.'];
    }

    $pdo = rvit_db();
    $pdo->prepare(
        'INSERT INTO project_discussions (active_project_id, title, created_by_type, created_by_id, created_by_name)
         VALUES (?, ?, ?, ?, ?)'
    )->execute([$projectId, $cleanTitle, $authorType, $authorId, $authorName]);
    $discId = (int)$pdo->lastInsertId();

    if (trim($firstBody) !== '' || !empty($attachment['stored_name'])) {
        rvit_comm_post_discussion_message($discId, $firstBody, $authorType, $authorId, $authorName, null, $attachment);
    }

    return ['ok' => true, 'id' => $discId];
}

function rvit_comm_get_discussion(int $discussionId, string $viewerType, int $viewerId): array
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'SELECT pd.*, ap.project_code, ap.title AS project_title
         FROM project_discussions pd
         INNER JOIN active_projects ap ON ap.id = pd.active_project_id
         WHERE pd.id = ? LIMIT 1'
    );
    $stmt->execute([$discussionId]);
    $disc = $stmt->fetch();
    if (!$disc) {
        return ['ok' => false, 'error' => 'Discussion not found.'];
    }
    if ($viewerType === 'employee' && !rvit_tasks_employee_is_project_member((int)$disc['active_project_id'], $viewerId)) {
        return ['ok' => false, 'error' => 'Unauthorized access to project discussion.'];
    }

    $mStmt = $pdo->prepare(
        'SELECT m.*, r.body AS reply_preview, r.author_name AS reply_author_name
         FROM project_discussion_messages m
         LEFT JOIN project_discussion_messages r ON r.id = m.reply_to_id
         WHERE m.discussion_id = ?
         ORDER BY m.created_at ASC'
    );
    $mStmt->execute([$discussionId]);
    $msgs = $mStmt->fetchAll();
    foreach ($msgs as &$m) {
        $m['mentions'] = !empty($m['mentions_json']) ? (json_decode((string)$m['mentions_json'], true) ?: []) : [];
    }
    unset($m);

    return ['ok' => true, 'discussion' => $disc, 'messages' => $msgs];
}

function rvit_comm_post_discussion_message(
    int $discussionId,
    string $body,
    string $authorType,
    int $authorId,
    string $authorName,
    ?int $replyToId = null,
    ?array $attachment = null
): array {
    $pdo = rvit_db();
    $dStmt = $pdo->prepare('SELECT id, active_project_id, title FROM project_discussions WHERE id = ? LIMIT 1');
    $dStmt->execute([$discussionId]);
    $disc = $dStmt->fetch();
    if (!$disc) {
        return ['ok' => false, 'error' => 'Discussion thread not found.'];
    }
    $projectId = (int)$disc['active_project_id'];
    if ($authorType === 'employee' && !rvit_tasks_employee_is_project_member($projectId, $authorId)) {
        return ['ok' => false, 'error' => 'Unauthorized project discussion access.'];
    }

    $clean = trim($body);
    if ($clean === '' && empty($attachment['stored_name'])) {
        return ['ok' => false, 'error' => 'Message content or attachment is required.'];
    }

    // Parse @mentions matching employee codes (e.g. @RVT-EMP-1001) or first/full names
    $mentions = [];
    if (preg_match_all('/@([A-Za-z0-9._-]{2,40})/', $clean, $matches)) {
        $tokens = array_unique($matches[1]);
        $team = rvit_tasks_list_project_team($projectId);
        foreach ($team as $member) {
            $first = strtolower(explode(' ', (string)$member['full_name'])[0]);
            $code = strtolower((string)$member['employee_code']);
            foreach ($tokens as $tok) {
                $tLow = strtolower($tok);
                if ($tLow === $code || $tLow === $first) {
                    $mentions[] = ['employee_id' => (int)$member['employee_id'], 'name' => $member['full_name'], 'code' => $member['employee_code']];
                    break;
                }
            }
        }
    }

    $pdo->prepare(
        'INSERT INTO project_discussion_messages
         (discussion_id, active_project_id, reply_to_id, author_type, author_id, author_name, body, mentions_json,
          attachment_stored_name, attachment_original_name, attachment_mime_type, attachment_size)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )->execute([
        $discussionId,
        $projectId,
        $replyToId ?: null,
        $authorType,
        $authorId,
        $authorName,
        $clean,
        !empty($mentions) ? json_encode($mentions, JSON_UNESCAPED_UNICODE) : null,
        (string)($attachment['stored_name'] ?? ''),
        (string)($attachment['original_name'] ?? ''),
        (string)($attachment['mime_type'] ?? ''),
        (int)($attachment['file_size'] ?? 0),
    ]);
    $msgId = (int)$pdo->lastInsertId();
    $pdo->prepare('UPDATE project_discussions SET updated_at = UTC_TIMESTAMP() WHERE id = ?')->execute([$discussionId]);

    // Notify mentioned employees
    foreach ($mentions as $m) {
        if (!($authorType === 'employee' && $m['employee_id'] === $authorId)) {
            rvit_tasks_notify_employee(
                $m['employee_id'],
                'mention',
                'project_discussion',
                $discussionId,
                $authorName . ' mentioned you in "' . $disc['title'] . '"',
                mb_substr($clean, 0, 140)
            );
        }
    }

    return ['ok' => true, 'message_id' => $msgId, 'mentions' => $mentions];
}

// =========================================================================
// C. ANNOUNCEMENTS (Org / Department / Selected Members / Project Teams)
// =========================================================================

function rvit_comm_create_announcement(array $data, array $actor): array
{
    $title = trim((string)($data['title'] ?? ''));
    $body = trim((string)($data['body'] ?? ''));
    if ($title === '' || $body === '') {
        return ['ok' => false, 'error' => 'Announcement title and message body are required.'];
    }

    $targetType = (string)($data['target_type'] ?? 'organization');
    if (!in_array($targetType, ['organization', 'department', 'members', 'project'], true)) {
        $targetType = 'organization';
    }
    $targetDeptId = $targetType === 'department' && !empty($data['target_department_id']) ? (int)$data['target_department_id'] : null;
    $targetProjId = $targetType === 'project' && !empty($data['target_project_id']) ? (int)$data['target_project_id'] : null;
    $publishedAt = !empty($data['published_at']) ? rvit_normalize_datetime((string)$data['published_at']) : gmdate('Y-m-d H:i:s');
    $expiresAt = !empty($data['expires_at']) ? rvit_normalize_datetime((string)$data['expires_at']) : null;

    $pdo = rvit_db();
    $pdo->beginTransaction();
    try {
        $pdo->prepare(
            'INSERT INTO announcements
             (title, body, target_type, target_department_id, target_project_id,
              attachment_stored_name, attachment_original_name, attachment_mime_type, attachment_size,
              published_at, expires_at, created_by_admin_id, created_by_name)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            $title,
            $body,
            $targetType,
            $targetDeptId,
            $targetProjId,
            (string)($data['attachment_stored_name'] ?? ''),
            (string)($data['attachment_original_name'] ?? ''),
            (string)($data['attachment_mime_type'] ?? ''),
            (int)($data['attachment_size'] ?? 0),
            $publishedAt,
            $expiresAt,
            (int)($actor['id'] ?? 0) ?: null,
            (string)($actor['full_name'] ?? 'Administrator'),
        ]);
        $annId = (int)$pdo->lastInsertId();

        // Resolve target employees
        $recipientIds = [];
        if ($targetType === 'organization') {
            $recipientIds = array_map('intval', $pdo->query('SELECT id FROM employees WHERE account_status IN ("active","invited")')->fetchAll(PDO::FETCH_COLUMN));
        } elseif ($targetType === 'department' && $targetDeptId) {
            $s = $pdo->prepare('SELECT id FROM employees WHERE department_id = ? AND account_status IN ("active","invited")');
            $s->execute([$targetDeptId]);
            $recipientIds = array_map('intval', $s->fetchAll(PDO::FETCH_COLUMN));
        } elseif ($targetType === 'project' && $targetProjId) {
            $s = $pdo->prepare('SELECT employee_id FROM project_team_members WHERE active_project_id = ? AND is_active = 1');
            $s->execute([$targetProjId]);
            $recipientIds = array_map('intval', $s->fetchAll(PDO::FETCH_COLUMN));
        } elseif ($targetType === 'members' && !empty($data['member_ids']) && is_array($data['member_ids'])) {
            $recipientIds = array_values(array_unique(array_filter(array_map('intval', $data['member_ids']))));
        }

        $insRec = $pdo->prepare('INSERT IGNORE INTO announcement_recipients (announcement_id, employee_id) VALUES (?, ?)');
        foreach ($recipientIds as $empId) {
            $insRec->execute([$annId, $empId]);
            rvit_tasks_notify_employee($empId, 'announcement', 'announcement', $annId, 'Announcement: ' . $title, mb_substr($body, 0, 140));
        }

        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        return ['ok' => false, 'error' => 'Failed to publish announcement: ' . $e->getMessage()];
    }

    rvit_log_activity('announcement.published', 'announcement', (string)$annId, [
        'title' => $title,
        'target_type' => $targetType,
        'recipients_count' => count($recipientIds),
    ], $actor);

    return ['ok' => true, 'id' => $annId, 'recipients_count' => count($recipientIds)];
}

function rvit_comm_list_announcements_admin(bool $includeArchived = false): array
{
    $pdo = rvit_db();
    $where = $includeArchived ? '1=1' : 'a.is_archived = 0';
    $stmt = $pdo->query(
        "SELECT a.*, d.name AS target_department_name, ap.project_code AS target_project_code, ap.title AS target_project_title,
                (SELECT COUNT(*) FROM announcement_recipients ar WHERE ar.announcement_id = a.id) AS total_recipients,
                (SELECT COUNT(*) FROM announcement_recipients ar WHERE ar.announcement_id = a.id AND ar.acknowledged_at IS NOT NULL) AS acknowledged_count
         FROM announcements a
         LEFT JOIN departments d ON d.id = a.target_department_id
         LEFT JOIN active_projects ap ON ap.id = a.target_project_id
         WHERE {$where}
         ORDER BY a.published_at DESC
         LIMIT 100"
    );
    return $stmt->fetchAll();
}

function rvit_comm_list_announcements_crew(int $employeeId): array
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'SELECT a.*, ar.acknowledged_at, d.name AS target_department_name, ap.project_code AS target_project_code
         FROM announcements a
         LEFT JOIN announcement_recipients ar
           ON ar.announcement_id = a.id AND ar.employee_id = ?
         LEFT JOIN departments d ON d.id = a.target_department_id
         LEFT JOIN active_projects ap ON ap.id = a.target_project_id
         WHERE (ar.employee_id IS NOT NULL OR a.target_type = "organization")
           AND a.is_archived = 0
           AND a.published_at <= UTC_TIMESTAMP()
           AND (a.expires_at IS NULL OR a.expires_at > UTC_TIMESTAMP())
         ORDER BY a.published_at DESC
         LIMIT 60'
    );
    $stmt->execute([$employeeId]);
    return $stmt->fetchAll();
}

function rvit_comm_acknowledge_announcement(int $announcementId, int $employeeId): array
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'INSERT INTO announcement_recipients (announcement_id, employee_id, acknowledged_at)
         VALUES (?, ?, UTC_TIMESTAMP())
         ON DUPLICATE KEY UPDATE acknowledged_at = COALESCE(acknowledged_at, UTC_TIMESTAMP())'
    );
    $stmt->execute([$announcementId, $employeeId]);
    return ['ok' => true];
}

function rvit_comm_archive_announcement(int $announcementId, bool $archive, array $actor): array
{
    $pdo = rvit_db();
    $pdo->prepare('UPDATE announcements SET is_archived = ? WHERE id = ?')->execute([$archive ? 1 : 0, $announcementId]);
    rvit_log_activity($archive ? 'announcement.archived' : 'announcement.restored', 'announcement', (string)$announcementId, [], $actor);
    return ['ok' => true];
}

// =========================================================================
// D. EMPLOYEE NOTIFICATIONS & DEADLINE ALERT SYNC
// =========================================================================

function rvit_comm_list_employee_notifications(int $employeeId, bool $unreadOnly = false, int $limit = 40): array
{
    $pdo = rvit_db();
    $where = $unreadOnly ? 'employee_id = ? AND is_read = 0' : 'employee_id = ?';
    $stmt = $pdo->prepare("SELECT * FROM employee_notifications WHERE {$where} ORDER BY is_read ASC, created_at DESC LIMIT " . max(1, min(100, $limit)));
    $stmt->execute([$employeeId]);
    $items = $stmt->fetchAll();
    $cntStmt = $pdo->prepare('SELECT COUNT(*) FROM employee_notifications WHERE employee_id = ? AND is_read = 0');
    $cntStmt->execute([$employeeId]);
    return ['items' => $items, 'unreadCount' => (int)$cntStmt->fetchColumn()];
}

function rvit_comm_mark_employee_notification_read(int $employeeId, ?int $notificationId = null): array
{
    $pdo = rvit_db();
    if ($notificationId !== null && $notificationId > 0) {
        $pdo->prepare('UPDATE employee_notifications SET is_read = 1, read_at = UTC_TIMESTAMP() WHERE id = ? AND employee_id = ?')
            ->execute([$notificationId, $employeeId]);
    } else {
        $pdo->prepare('UPDATE employee_notifications SET is_read = 1, read_at = UTC_TIMESTAMP() WHERE employee_id = ? AND is_read = 0')
            ->execute([$employeeId]);
    }
    return ['ok' => true];
}
