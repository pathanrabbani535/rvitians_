<?php
declare(strict_types=1);

/**
 * RVITians Command Center — Project Team Allocation, Task Workflow & Deliverable Review Engine
 *
 * Enforces strict workflow:
 *   assigned -> accepted -> in_progress -> submitted_for_review -> changes_requested / approved -> completed
 * Crew members cannot mark work as approved or completed when requires_approval = 1.
 * Maintains immutable task_activity_logs for traceable individual contribution history.
 */

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/auth.php';

function rvit_tasks_generate_code(PDO $pdo): string
{
    $stmt = $pdo->query("SELECT task_code FROM project_tasks WHERE task_code LIKE 'RVT-TSK-%' ORDER BY id DESC LIMIT 1");
    $last = $stmt->fetchColumn();
    $next = 1001;
    if (is_string($last) && preg_match('/RVT-TSK-(\d+)/', $last, $m)) {
        $next = max(1001, ((int)$m[1]) + 1);
    }
    for ($i = 0; $i < 25; $i++) {
        $cand = sprintf('RVT-TSK-%04d', $next + $i);
        $chk = $pdo->prepare('SELECT 1 FROM project_tasks WHERE task_code = ? LIMIT 1');
        $chk->execute([$cand]);
        if (!$chk->fetch()) {
            return $cand;
        }
    }
    return 'RVT-TSK-' . strtoupper(bin2hex(random_bytes(3)));
}

function rvit_tasks_log_event(
    int $taskId,
    int $projectId,
    string $actorType,
    ?int $actorId,
    string $actorName,
    string $eventType,
    string $summary,
    array $details = []
): void {
    $pdo = rvit_db();
    $pdo->prepare(
        'INSERT INTO task_activity_logs (task_id, active_project_id, actor_type, actor_id, actor_name, event_type, summary, details_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )->execute([
        $taskId,
        $projectId,
        in_array($actorType, ['admin', 'employee', 'system'], true) ? $actorType : 'system',
        $actorId,
        $actorName,
        $eventType,
        mb_substr($summary, 0, 255),
        !empty($details) ? json_encode($details, JSON_UNESCAPED_UNICODE) : null,
    ]);
}

function rvit_tasks_notify_employee(int $employeeId, string $category, string $entityType, ?int $entityId, string $title, string $subtitle = ''): void
{
    try {
        $pdo = rvit_db();
        $pdo->prepare(
            'INSERT INTO employee_notifications (employee_id, category, entity_type, entity_id, title, subtitle)
             VALUES (?, ?, ?, ?, ?, ?)'
        )->execute([$employeeId, $category, $entityType, $entityId, mb_substr($title, 0, 200), mb_substr($subtitle, 0, 255)]);
    } catch (Throwable) {
        // Non-blocking notification
    }
}

function rvit_tasks_notify_admin(string $category, string $entityType, ?int $entityId, string $title, string $message = ''): void
{
    try {
        if (function_exists('rvit_repo_create_notification')) {
            rvit_repo_create_notification($category, $title, $message, $entityType, $entityId);
            return;
        }
        $pdo = rvit_db();
        $pdo->prepare(
            'INSERT INTO admin_notifications (category, title, message, entity_type, entity_id) VALUES (?, ?, ?, ?, ?)'
        )->execute([$category, mb_substr($title, 0, 180), mb_substr($message, 0, 255), $entityType, $entityId]);
    } catch (Throwable) {
        // Non-blocking
    }
}

// =========================================================================
// PROJECT TEAM MEMBERS
// =========================================================================

function rvit_tasks_employee_is_project_member(int $projectId, int $employeeId): ?array
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'SELECT * FROM project_team_members WHERE active_project_id = ? AND employee_id = ? AND is_active = 1 LIMIT 1'
    );
    $stmt->execute([$projectId, $employeeId]);
    $row = $stmt->fetch();
    return $row ?: null;
}

function rvit_tasks_list_project_team(int $projectId): array
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'SELECT ptm.*, e.employee_code, e.full_name, e.official_email, e.availability_status, e.account_status,
                d.name AS department_name, dg.title AS designation_title
         FROM project_team_members ptm
         INNER JOIN employees e ON e.id = ptm.employee_id
         LEFT JOIN departments d ON d.id = e.department_id
         LEFT JOIN designations dg ON dg.id = e.designation_id
         WHERE ptm.active_project_id = ? AND ptm.is_active = 1
         ORDER BY ptm.is_project_lead DESC, e.full_name ASC'
    );
    $stmt->execute([$projectId]);
    return $stmt->fetchAll();
}

function rvit_tasks_assign_project_member(int $projectId, array $data, array $actor): array
{
    $empId = (int)($data['employee_id'] ?? 0);
    if ($projectId <= 0 || $empId <= 0) {
        return ['ok' => false, 'error' => 'Valid project and team member are required.'];
    }

    $pdo = rvit_db();
    $pChk = $pdo->prepare('SELECT id, project_code, title FROM active_projects WHERE id = ? LIMIT 1');
    $pChk->execute([$projectId]);
    $proj = $pChk->fetch();
    if (!$proj) {
        return ['ok' => false, 'error' => 'Active project not found.'];
    }

    $eChk = $pdo->prepare('SELECT id, employee_code, full_name, account_status FROM employees WHERE id = ? LIMIT 1');
    $eChk->execute([$empId]);
    $emp = $eChk->fetch();
    if (!$emp || in_array($emp['account_status'], ['offboarded', 'suspended'], true)) {
        return ['ok' => false, 'error' => 'Team member is not eligible for assignment.'];
    }

    $roleInProject = trim((string)($data['role_in_project'] ?? 'Engineer')) ?: 'Engineer';
    $responsibilities = trim((string)($data['responsibilities'] ?? ''));
    $isLead = !empty($data['is_project_lead']) ? 1 : 0;
    $canViewClient = !empty($data['can_view_client_info']) ? 1 : 0;

    if ($isLead === 1) {
        $pdo->prepare('UPDATE project_team_members SET is_project_lead = 0 WHERE active_project_id = ?')->execute([$projectId]);
        $pdo->prepare('UPDATE active_projects SET project_lead_employee_id = ?, lead_developer = ? WHERE id = ?')
            ->execute([$empId, (string)$emp['full_name'], $projectId]);
    }

    $pdo->prepare(
        'INSERT INTO project_team_members
         (active_project_id, employee_id, role_in_project, responsibilities, is_project_lead, can_view_client_info, assigned_by_admin_id, is_active, removed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, NULL)
         ON DUPLICATE KEY UPDATE
           role_in_project = VALUES(role_in_project),
           responsibilities = VALUES(responsibilities),
           is_project_lead = VALUES(is_project_lead),
           can_view_client_info = VALUES(can_view_client_info),
           is_active = 1,
           removed_at = NULL'
    )->execute([$projectId, $empId, $roleInProject, $responsibilities, $isLead, $canViewClient, (int)($actor['id'] ?? 0) ?: null]);

    // Mark onboarding checklist item if pending
    rvit_tasks_notify_employee(
        $empId,
        'project',
        'active_project',
        $projectId,
        'Assigned to project ' . $proj['project_code'],
        $proj['title'] . ' — Role: ' . $roleInProject
    );

    rvit_log_activity('project_team.assigned', 'active_project', (string)$proj['project_code'], [
        'employee_id' => $empId,
        'employee_code' => $emp['employee_code'],
        'role_in_project' => $roleInProject,
        'is_project_lead' => (bool)$isLead,
    ], $actor);

    return ['ok' => true, 'team' => rvit_tasks_list_project_team($projectId)];
}

function rvit_tasks_remove_project_member(int $projectId, int $employeeId, array $actor): array
{
    $pdo = rvit_db();
    $pdo->prepare(
        'UPDATE project_team_members SET is_active = 0, is_project_lead = 0, removed_at = UTC_TIMESTAMP()
         WHERE active_project_id = ? AND employee_id = ?'
    )->execute([$projectId, $employeeId]);

    $pdo->prepare('UPDATE active_projects SET project_lead_employee_id = NULL WHERE id = ? AND project_lead_employee_id = ?')
        ->execute([$projectId, $employeeId]);

    rvit_log_activity('project_team.removed', 'active_project', (string)$projectId, [
        'employee_id' => $employeeId,
    ], $actor);

    return ['ok' => true, 'team' => rvit_tasks_list_project_team($projectId)];
}

// =========================================================================
// TASK CREATION, LISTING & DETAIL
// =========================================================================

function rvit_tasks_create(array $data, array $actor, string $actorType = 'admin'): array
{
    $projectId = (int)($data['active_project_id'] ?? 0);
    $title = trim((string)($data['title'] ?? ''));
    $assigneeId = (int)($data['assigned_employee_id'] ?? $data['employee_id'] ?? 0);

    if ($projectId <= 0 || $title === '') {
        return ['ok' => false, 'error' => 'Project and task title are required.'];
    }
    if ($assigneeId <= 0) {
        return ['ok' => false, 'error' => 'Please select a team member to assign this task to.'];
    }

    $pdo = rvit_db();
    $pChk = $pdo->prepare('SELECT id, project_code, title FROM active_projects WHERE id = ? LIMIT 1');
    $pChk->execute([$projectId]);
    $proj = $pChk->fetch();
    if (!$proj) {
        return ['ok' => false, 'error' => 'Active project not found.'];
    }

    $eChk = $pdo->prepare('SELECT id, employee_code, full_name, account_status FROM employees WHERE id = ? LIMIT 1');
    $eChk->execute([$assigneeId]);
    $emp = $eChk->fetch();
    if (!$emp || in_array($emp['account_status'], ['offboarded', 'suspended'], true)) {
        return ['ok' => false, 'error' => 'Selected assignee is not eligible.'];
    }

    $milestoneId = !empty($data['milestone_id']) ? (int)$data['milestone_id'] : null;
    $priority = (string)($data['priority'] ?? 'normal');
    if (!in_array($priority, ['low', 'normal', 'high', 'urgent'], true)) {
        $priority = 'normal';
    }
    $requiresApproval = !array_key_exists('requires_approval', $data) || (bool)$data['requires_approval'];
    $startDate = !empty($data['start_date']) ? substr((string)$data['start_date'], 0, 10) : gmdate('Y-m-d');
    $dueDate = !empty($data['due_date']) ? substr((string)$data['due_date'], 0, 10) : null;
    $taskCode = rvit_tasks_generate_code($pdo);

    $pdo->beginTransaction();
    try {
        // Ensure assignee is an active member of the project automatically if not yet added
        if (!rvit_tasks_employee_is_project_member($projectId, $assigneeId)) {
            $pdo->prepare(
                'INSERT INTO project_team_members (active_project_id, employee_id, role_in_project, assigned_by_admin_id, is_active)
                 VALUES (?, ?, "Contributor", ?, 1)
                 ON DUPLICATE KEY UPDATE is_active = 1, removed_at = NULL'
            )->execute([$projectId, $assigneeId, $actorType === 'admin' ? ((int)($actor['id'] ?? 0) ?: null) : null]);
        }

        $pdo->prepare(
            'INSERT INTO project_tasks
             (task_code, active_project_id, milestone_id, title, description, instructions, priority, status,
              requires_approval, start_date, due_date, created_by_admin_id, created_by_employee_id)
             VALUES (?, ?, ?, ?, ?, ?, ?, "assigned", ?, ?, ?, ?, ?)'
        )->execute([
            $taskCode,
            $projectId,
            $milestoneId,
            $title,
            trim((string)($data['description'] ?? '')),
            trim((string)($data['instructions'] ?? '')),
            $priority,
            $requiresApproval ? 1 : 0,
            $startDate,
            $dueDate,
            $actorType === 'admin' ? ((int)($actor['id'] ?? 0) ?: null) : null,
            $actorType === 'employee' ? ((int)($actor['employee_id'] ?? 0) ?: null) : null,
        ]);
        $taskId = (int)$pdo->lastInsertId();

        $pdo->prepare(
            'INSERT INTO task_assignments (task_id, employee_id, assigned_by_admin_id, assigned_by_employee_id, is_primary, is_active)
             VALUES (?, ?, ?, ?, 1, 1)'
        )->execute([
            $taskId,
            $assigneeId,
            $actorType === 'admin' ? ((int)($actor['id'] ?? 0) ?: null) : null,
            $actorType === 'employee' ? ((int)($actor['employee_id'] ?? 0) ?: null) : null,
        ]);

        $actorName = (string)($actor['full_name'] ?? 'Administrator');
        $actorIdVal = $actorType === 'admin' ? ((int)($actor['id'] ?? 0) ?: null) : ((int)($actor['employee_id'] ?? 0) ?: null);

        rvit_tasks_log_event(
            $taskId,
            $projectId,
            $actorType,
            $actorIdVal,
            $actorName,
            'task_assigned',
            "Assigned task {$taskCode} to {$emp['full_name']}" . ($dueDate ? " (due {$dueDate})" : ''),
            ['assignee_id' => $assigneeId, 'priority' => $priority, 'due_date' => $dueDate, 'requires_approval' => $requiresApproval]
        );

        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        return ['ok' => false, 'error' => 'Failed to create task: ' . $e->getMessage()];
    }

    rvit_tasks_notify_employee(
        $assigneeId,
        'task_assigned',
        'project_task',
        $taskId,
        'New task assigned: ' . $title,
        $proj['project_code'] . ' · Priority: ' . strtoupper($priority) . ($dueDate ? ' · Due ' . $dueDate : '')
    );

    if ($actorType === 'admin') {
        rvit_log_activity('task.created', 'project_task', $taskCode, [
            'task_id' => $taskId,
            'project_code' => $proj['project_code'],
            'assignee_id' => $assigneeId,
        ], $actor);
    }

    return ['ok' => true, 'id' => $taskId, 'task_code' => $taskCode, 'record' => rvit_tasks_get($taskId)];
}

function rvit_tasks_list(array $filters = []): array
{
    $pdo = rvit_db();
    $where = ['1=1'];
    $params = [];

    if (!empty($filters['project_id']) && $filters['project_id'] !== 'all') {
        $where[] = 'pt.active_project_id = ?';
        $params[] = (int)$filters['project_id'];
    }
    if (!empty($filters['employee_id']) && $filters['employee_id'] !== 'all') {
        $where[] = 'EXISTS (SELECT 1 FROM task_assignments ta2 WHERE ta2.task_id = pt.id AND ta2.employee_id = ? AND ta2.is_active = 1)';
        $params[] = (int)$filters['employee_id'];
    }
    if (!empty($filters['department_id']) && $filters['department_id'] !== 'all') {
        $where[] = 'EXISTS (SELECT 1 FROM task_assignments ta2 INNER JOIN employees e2 ON e2.id = ta2.employee_id WHERE ta2.task_id = pt.id AND ta2.is_active = 1 AND e2.department_id = ?)';
        $params[] = (int)$filters['department_id'];
    }
    if (!empty($filters['status']) && $filters['status'] !== 'all') {
        if ($filters['status'] === 'overdue') {
            $where[] = 'pt.status NOT IN ("approved","completed") AND pt.due_date IS NOT NULL AND pt.due_date < CURDATE()';
        } elseif ($filters['status'] === 'open') {
            $where[] = 'pt.status NOT IN ("approved","completed")';
        } else {
            $where[] = 'pt.status = ?';
            $params[] = (string)$filters['status'];
        }
    }
    if (!empty($filters['priority']) && $filters['priority'] !== 'all') {
        $where[] = 'pt.priority = ?';
        $params[] = (string)$filters['priority'];
    }
    $q = trim((string)($filters['q'] ?? ''));
    if ($q !== '') {
        $like = '%' . $q . '%';
        $where[] = '(pt.title LIKE ? OR pt.task_code LIKE ? OR ap.title LIKE ? OR ap.project_code LIKE ?)';
        array_push($params, $like, $like, $like, $like);
    }

    $sql = 'SELECT pt.*, ap.project_code, ap.title AS project_title,
                   pm.title AS milestone_title,
                   ta.employee_id AS assignee_id, e.employee_code AS assignee_code, e.full_name AS assignee_name,
                   d.name AS assignee_department,
                   COALESCE(au.full_name, ce.full_name, "System") AS assigned_by_name,
                   (SELECT COUNT(*) FROM task_comments tc WHERE tc.task_id = pt.id) AS comments_count,
                   (SELECT COUNT(*) FROM task_attachments tatt WHERE tatt.task_id = pt.id) AS attachments_count,
                   (SELECT COUNT(*) FROM task_submissions tsub WHERE tsub.task_id = pt.id) AS submissions_count
            FROM project_tasks pt
            INNER JOIN active_projects ap ON ap.id = pt.active_project_id
            LEFT JOIN project_milestones pm ON pm.id = pt.milestone_id
            LEFT JOIN task_assignments ta ON ta.task_id = pt.id AND ta.is_primary = 1 AND ta.is_active = 1
            LEFT JOIN employees e ON e.id = ta.employee_id
            LEFT JOIN departments d ON d.id = e.department_id
            LEFT JOIN admin_users au ON au.id = pt.created_by_admin_id
            LEFT JOIN employees ce ON ce.id = pt.created_by_employee_id
            WHERE ' . implode(' AND ', $where) . '
            ORDER BY FIELD(pt.status, "submitted_for_review","changes_requested","in_progress","accepted","assigned","approved","completed"),
                     FIELD(pt.priority, "urgent","high","normal","low"),
                     COALESCE(pt.due_date, "2099-12-31") ASC, pt.id DESC
            LIMIT 250';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    return $stmt->fetchAll();
}

function rvit_tasks_get(int $taskId): ?array
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'SELECT pt.*, ap.project_code, ap.title AS project_title, ap.status AS project_status,
                pm.title AS milestone_title,
                ta.employee_id AS assignee_id, e.employee_code AS assignee_code, e.full_name AS assignee_name,
                e.official_email AS assignee_email, d.name AS assignee_department,
                COALESCE(au.full_name, ce.full_name, "System") AS assigned_by_name,
                COALESCE(apu.full_name, ape.full_name, "") AS approved_by_name
         FROM project_tasks pt
         INNER JOIN active_projects ap ON ap.id = pt.active_project_id
         LEFT JOIN project_milestones pm ON pm.id = pt.milestone_id
         LEFT JOIN task_assignments ta ON ta.task_id = pt.id AND ta.is_primary = 1 AND ta.is_active = 1
         LEFT JOIN employees e ON e.id = ta.employee_id
         LEFT JOIN departments d ON d.id = e.department_id
         LEFT JOIN admin_users au ON au.id = pt.created_by_admin_id
         LEFT JOIN employees ce ON ce.id = pt.created_by_employee_id
         LEFT JOIN admin_users apu ON apu.id = pt.approved_by_admin_id
         LEFT JOIN employees ape ON ape.id = pt.approved_by_employee_id
         WHERE pt.id = ?
         LIMIT 1'
    );
    $stmt->execute([$taskId]);
    $task = $stmt->fetch();
    if (!$task) {
        return null;
    }

    $cStmt = $pdo->prepare('SELECT * FROM task_comments WHERE task_id = ? ORDER BY created_at ASC');
    $cStmt->execute([$taskId]);
    $comments = $cStmt->fetchAll();
    foreach ($comments as &$c) {
        $c['edit_history'] = !empty($c['edit_history_json']) ? (json_decode((string)$c['edit_history_json'], true) ?: []) : [];
    }
    unset($c);
    $task['comments'] = $comments;

    $aStmt = $pdo->prepare('SELECT * FROM task_attachments WHERE task_id = ? ORDER BY created_at DESC');
    $aStmt->execute([$taskId]);
    $task['attachments'] = $aStmt->fetchAll();

    $sStmt = $pdo->prepare(
        'SELECT ts.*, e.full_name AS employee_name, e.employee_code
         FROM task_submissions ts
         INNER JOIN employees e ON e.id = ts.employee_id
         WHERE ts.task_id = ?
         ORDER BY ts.version_number DESC, ts.created_at DESC'
    );
    $sStmt->execute([$taskId]);
    $task['submissions'] = $sStmt->fetchAll();

    $rStmt = $pdo->prepare('SELECT * FROM task_reviews WHERE task_id = ? ORDER BY created_at DESC');
    $rStmt->execute([$taskId]);
    $task['reviews'] = $rStmt->fetchAll();

    $lStmt = $pdo->prepare('SELECT * FROM task_activity_logs WHERE task_id = ? ORDER BY created_at DESC LIMIT 80');
    $lStmt->execute([$taskId]);
    $task['activity'] = $lStmt->fetchAll();

    return $task;
}

function rvit_tasks_employee_can_access(int $taskId, int $employeeId): ?array
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'SELECT pt.*, ta.employee_id AS assigned_emp_id
         FROM project_tasks pt
         LEFT JOIN task_assignments ta ON ta.task_id = pt.id AND ta.employee_id = ? AND ta.is_active = 1
         LEFT JOIN project_team_members ptm ON ptm.active_project_id = pt.active_project_id AND ptm.employee_id = ? AND ptm.is_active = 1
         WHERE pt.id = ? AND (ta.id IS NOT NULL OR ptm.id IS NOT NULL)
         LIMIT 1'
    );
    $stmt->execute([$employeeId, $employeeId, $taskId]);
    $row = $stmt->fetch();
    return $row ?: null;
}

function rvit_tasks_update_admin(int $taskId, array $data, array $actor): array
{
    $task = rvit_tasks_get($taskId);
    if (!$task) {
        return ['ok' => false, 'error' => 'Task not found.'];
    }

    $pdo = rvit_db();
    $title = trim((string)($data['title'] ?? $task['title']));
    $desc = trim((string)($data['description'] ?? $task['description'] ?? ''));
    $instr = trim((string)($data['instructions'] ?? $task['instructions'] ?? ''));
    $priority = (string)($data['priority'] ?? $task['priority']);
    if (!in_array($priority, ['low', 'normal', 'high', 'urgent'], true)) {
        $priority = (string)$task['priority'];
    }
    $startDate = array_key_exists('start_date', $data) ? (!empty($data['start_date']) ? substr((string)$data['start_date'], 0, 10) : null) : $task['start_date'];
    $dueDate = array_key_exists('due_date', $data) ? (!empty($data['due_date']) ? substr((string)$data['due_date'], 0, 10) : null) : $task['due_date'];
    $milestoneId = array_key_exists('milestone_id', $data) ? (!empty($data['milestone_id']) ? (int)$data['milestone_id'] : null) : ($task['milestone_id'] ? (int)$task['milestone_id'] : null);
    $requiresApproval = array_key_exists('requires_approval', $data) ? ((bool)$data['requires_approval'] ? 1 : 0) : (int)$task['requires_approval'];

    $pdo->prepare(
        'UPDATE project_tasks SET title = ?, description = ?, instructions = ?, priority = ?, start_date = ?, due_date = ?, milestone_id = ?, requires_approval = ?
         WHERE id = ?'
    )->execute([$title, $desc, $instr, $priority, $startDate, $dueDate, $milestoneId, $requiresApproval, $taskId]);

    // Log deadline changes explicitly
    if (($task['due_date'] ?? null) !== $dueDate) {
        rvit_tasks_log_event(
            $taskId,
            (int)$task['active_project_id'],
            'admin',
            (int)($actor['id'] ?? 0) ?: null,
            (string)$actor['full_name'],
            'deadline_changed',
            'Deadline updated from ' . ($task['due_date'] ?: 'none') . ' to ' . ($dueDate ?: 'none'),
            ['from' => $task['due_date'], 'to' => $dueDate]
        );
    }

    // Reassignment support
    if (!empty($data['assigned_employee_id']) && (int)$data['assigned_employee_id'] !== (int)($task['assignee_id'] ?? 0)) {
        $newEmpId = (int)$data['assigned_employee_id'];
        $pdo->prepare('UPDATE task_assignments SET is_active = 0, is_primary = 0 WHERE task_id = ?')->execute([$taskId]);
        $pdo->prepare(
            'INSERT INTO task_assignments (task_id, employee_id, assigned_by_admin_id, is_primary, is_active)
             VALUES (?, ?, ?, 1, 1)
             ON DUPLICATE KEY UPDATE is_primary = 1, is_active = 1, assigned_at = UTC_TIMESTAMP()'
        )->execute([$taskId, $newEmpId, (int)($actor['id'] ?? 0) ?: null]);

        if (!rvit_tasks_employee_is_project_member((int)$task['active_project_id'], $newEmpId)) {
            $pdo->prepare(
                'INSERT INTO project_team_members (active_project_id, employee_id, role_in_project, assigned_by_admin_id, is_active)
                 VALUES (?, ?, "Contributor", ?, 1)
                 ON DUPLICATE KEY UPDATE is_active = 1, removed_at = NULL'
            )->execute([(int)$task['active_project_id'], $newEmpId, (int)($actor['id'] ?? 0) ?: null]);
        }

        rvit_tasks_log_event(
            $taskId,
            (int)$task['active_project_id'],
            'admin',
            (int)($actor['id'] ?? 0) ?: null,
            (string)$actor['full_name'],
            'reassigned',
            'Task reassigned to employee #' . $newEmpId,
            ['from_employee_id' => $task['assignee_id'], 'to_employee_id' => $newEmpId]
        );

        rvit_tasks_notify_employee(
            $newEmpId,
            'task_assigned',
            'project_task',
            $taskId,
            'Task reassigned to you: ' . $title,
            $task['project_code']
        );
    }

    rvit_log_activity('task.updated', 'project_task', (string)$task['task_code'], ['task_id' => $taskId], $actor);
    return ['ok' => true, 'record' => rvit_tasks_get($taskId)];
}

/**
 * Crew task workflow transitions — strictly forbids crew from marking approved/completed when requires_approval = 1.
 */
function rvit_tasks_crew_transition(int $taskId, array $crew, string $newStatus, string $note = '', string $delayReason = ''): array
{
    $empId = (int)$crew['employee_id'];
    $task = rvit_tasks_get($taskId);
    if (!$task) {
        return ['ok' => false, 'error' => 'Task not found.'];
    }
    if ((int)($task['assignee_id'] ?? 0) !== $empId) {
        return ['ok' => false, 'error' => 'Only the assigned team member can update this task status.'];
    }

    $requiresApproval = (int)$task['requires_approval'] === 1;
    if (in_array($newStatus, ['approved', 'completed'], true) && $requiresApproval) {
        return ['ok' => false, 'error' => 'Approval is required. Submit this task for review; only an authorized reviewer or admin can approve or complete it.'];
    }

    $allowedCrewStatuses = $requiresApproval
        ? ['accepted', 'in_progress', 'submitted_for_review']
        : ['accepted', 'in_progress', 'submitted_for_review', 'completed'];

    if (!in_array($newStatus, $allowedCrewStatuses, true)) {
        return ['ok' => false, 'error' => 'Invalid status transition for crew member.'];
    }

    $pdo = rvit_db();
    $sets = ['status = ?'];
    $params = [$newStatus];

    if ($newStatus === 'accepted') {
        $sets[] = 'accepted_at = COALESCE(accepted_at, UTC_TIMESTAMP())';
        $pdo->prepare('UPDATE task_assignments SET accepted_at = COALESCE(accepted_at, UTC_TIMESTAMP()) WHERE task_id = ? AND employee_id = ?')
            ->execute([$taskId, $empId]);
    } elseif ($newStatus === 'in_progress') {
        $sets[] = 'accepted_at = COALESCE(accepted_at, UTC_TIMESTAMP())';
        $sets[] = 'started_at = COALESCE(started_at, UTC_TIMESTAMP())';
    } elseif ($newStatus === 'submitted_for_review') {
        $sets[] = 'submitted_at = UTC_TIMESTAMP()';
    } elseif ($newStatus === 'completed' && !$requiresApproval) {
        $sets[] = 'completed_at = UTC_TIMESTAMP()';
    }

    if (trim($delayReason) !== '') {
        $sets[] = 'delay_reason = ?';
        $params[] = trim($delayReason);
    }

    $params[] = $taskId;
    $pdo->prepare('UPDATE project_tasks SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($params);

    $eventType = match ($newStatus) {
        'accepted' => 'task_accepted',
        'in_progress' => 'work_started',
        'submitted_for_review' => 'review_requested',
        'completed' => 'task_completed',
        default => 'status_changed',
    };
    $summary = match ($newStatus) {
        'accepted' => 'Accepted task assignment',
        'in_progress' => 'Started working on task',
        'submitted_for_review' => 'Submitted task for review',
        'completed' => 'Marked task completed (no approval required)',
        default => 'Updated status to ' . $newStatus,
    };
    if (trim($note) !== '') {
        $summary .= ' — ' . mb_substr(trim($note), 0, 140);
    }

    rvit_tasks_log_event($taskId, (int)$task['active_project_id'], 'employee', $empId, (string)$crew['full_name'], $eventType, $summary, [
        'from' => $task['status'],
        'to' => $newStatus,
        'note' => trim($note),
        'delay_reason' => trim($delayReason),
    ]);

    if (trim($delayReason) !== '') {
        rvit_tasks_log_event($taskId, (int)$task['active_project_id'], 'employee', $empId, (string)$crew['full_name'], 'delay_reported', 'Reported blocker / delay: ' . mb_substr(trim($delayReason), 0, 180));
        rvit_tasks_notify_admin('workforce', 'project_task', $taskId, 'Delay/blocker reported on ' . $task['task_code'], $crew['full_name'] . ': ' . trim($delayReason));
    }

    if ($newStatus === 'submitted_for_review') {
        rvit_tasks_notify_admin('task_review', 'project_task', $taskId, 'Deliverable awaiting review: ' . $task['task_code'], $crew['full_name'] . ' submitted "' . $task['title'] . '"');
    }

    return ['ok' => true, 'record' => rvit_tasks_get($taskId)];
}

/**
 * Submit deliverable/progress update (creates versioned task_submissions record + optional review request)
 */
function rvit_tasks_submit_deliverable(int $taskId, array $crew, array $data): array
{
    $empId = (int)$crew['employee_id'];
    $task = rvit_tasks_get($taskId);
    if (!$task) {
        return ['ok' => false, 'error' => 'Task not found.'];
    }
    if ((int)($task['assignee_id'] ?? 0) !== $empId) {
        return ['ok' => false, 'error' => 'Only the assigned crew member can submit deliverables for this task.'];
    }

    $summary = trim((string)($data['summary'] ?? ''));
    if ($summary === '') {
        return ['ok' => false, 'error' => 'Please provide a work description / deliverable summary.'];
    }

    $deliverablesNote = trim((string)($data['deliverables_note'] ?? ''));
    $blockerNote = trim((string)($data['blocker_note'] ?? ''));
    $requestReview = !array_key_exists('request_review', $data) || (bool)$data['request_review'];

    $pdo = rvit_db();
    $vStmt = $pdo->prepare('SELECT COALESCE(MAX(version_number), 0) FROM task_submissions WHERE task_id = ?');
    $vStmt->execute([$taskId]);
    $nextVer = ((int)$vStmt->fetchColumn()) + 1;

    $pdo->prepare(
        'INSERT INTO task_submissions (task_id, employee_id, version_number, summary, deliverables_note, blocker_note, status)
         VALUES (?, ?, ?, ?, ?, ?, "submitted")'
    )->execute([$taskId, $empId, $nextVer, $summary, $deliverablesNote, $blockerNote]);
    $submissionId = (int)$pdo->lastInsertId();

    // Link any already-uploaded attachment IDs to this submission
    if (!empty($data['attachment_ids']) && is_array($data['attachment_ids'])) {
        $updAtt = $pdo->prepare('UPDATE task_attachments SET submission_id = ? WHERE id = ? AND task_id = ?');
        foreach ($data['attachment_ids'] as $attId) {
            $updAtt->execute([$submissionId, (int)$attId, $taskId]);
        }
    }

    if ($blockerNote !== '') {
        $pdo->prepare('UPDATE project_tasks SET delay_reason = ? WHERE id = ?')->execute([$blockerNote, $taskId]);
    }

    if ($requestReview) {
        $pdo->prepare('UPDATE project_tasks SET status = "submitted_for_review", submitted_at = UTC_TIMESTAMP() WHERE id = ?')
            ->execute([$taskId]);
    }

    rvit_tasks_log_event(
        $taskId,
        (int)$task['active_project_id'],
        'employee',
        $empId,
        (string)$crew['full_name'],
        $requestReview ? 'review_requested' : 'progress_submitted',
        "Submitted deliverable v{$nextVer}" . ($requestReview ? ' and requested review' : ''),
        ['submission_id' => $submissionId, 'version' => $nextVer]
    );

    if ($requestReview) {
        rvit_tasks_notify_admin(
            'task_review',
            'project_task',
            $taskId,
            'Review requested: ' . $task['task_code'] . ' (v' . $nextVer . ')',
            $crew['full_name'] . ' submitted "' . $task['title'] . '"'
        );
    }

    return ['ok' => true, 'submission_id' => $submissionId, 'version' => $nextVer, 'record' => rvit_tasks_get($taskId)];
}

/**
 * Admin / Operations Manager / Team Lead reviews deliverable: Approve (and optionally mark completed) or Request Changes
 */
function rvit_tasks_review(int $taskId, array $data, array $actor, string $reviewerType = 'admin'): array
{
    $task = rvit_tasks_get($taskId);
    if (!$task) {
        return ['ok' => false, 'error' => 'Task not found.'];
    }

    $decision = (string)($data['decision'] ?? '');
    if (!in_array($decision, ['approved', 'changes_requested'], true)) {
        return ['ok' => false, 'error' => 'Review decision must be approved or changes_requested.'];
    }
    $feedback = trim((string)($data['feedback'] ?? ''));
    if ($decision === 'changes_requested' && $feedback === '') {
        return ['ok' => false, 'error' => 'Please provide actionable feedback when requesting changes.'];
    }
    $markCompleted = $decision === 'approved' && (!array_key_exists('mark_completed', $data) || (bool)$data['mark_completed']);

    $pdo = rvit_db();
    $latestSubStmt = $pdo->prepare('SELECT id FROM task_submissions WHERE task_id = ? ORDER BY version_number DESC LIMIT 1');
    $latestSubStmt->execute([$taskId]);
    $submissionId = !empty($data['submission_id']) ? (int)$data['submission_id'] : ((int)$latestSubStmt->fetchColumn() ?: null);

    $reviewerId = $reviewerType === 'admin' ? ((int)($actor['id'] ?? 0) ?: null) : ((int)($actor['employee_id'] ?? 0) ?: null);
    $reviewerName = (string)($actor['full_name'] ?? 'Reviewer');

    $pdo->prepare(
        'INSERT INTO task_reviews (task_id, submission_id, reviewer_type, reviewer_admin_id, reviewer_employee_id, reviewer_name, decision, feedback)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )->execute([
        $taskId,
        $submissionId,
        $reviewerType,
        $reviewerType === 'admin' ? $reviewerId : null,
        $reviewerType === 'employee' ? $reviewerId : null,
        $reviewerName,
        $decision,
        $feedback !== '' ? $feedback : 'Deliverable approved.',
    ]);

    if ($submissionId !== null) {
        $pdo->prepare('UPDATE task_submissions SET status = ? WHERE id = ?')->execute([$decision, $submissionId]);
    }

    if ($decision === 'approved') {
        $finalStatus = $markCompleted ? 'completed' : 'approved';
        $pdo->prepare(
            'UPDATE project_tasks
             SET status = ?,
                 approved_by_admin_id = ?,
                 approved_by_employee_id = ?,
                 approved_at = UTC_TIMESTAMP(),
                 completed_at = ' . ($markCompleted ? 'UTC_TIMESTAMP()' : 'completed_at') . '
             WHERE id = ?'
        )->execute([
            $finalStatus,
            $reviewerType === 'admin' ? $reviewerId : null,
            $reviewerType === 'employee' ? $reviewerId : null,
            $taskId,
        ]);
    } else {
        $pdo->prepare('UPDATE project_tasks SET status = "changes_requested" WHERE id = ?')->execute([$taskId]);
    }

    $eventType = $decision === 'approved' ? ($markCompleted ? 'task_completed' : 'work_approved') : 'changes_requested';
    $summary = $decision === 'approved'
        ? ($markCompleted ? 'Approved deliverable and marked task completed' : 'Approved deliverable')
        : 'Requested changes: ' . mb_substr($feedback, 0, 160);

    rvit_tasks_log_event($taskId, (int)$task['active_project_id'], $reviewerType, $reviewerId, $reviewerName, $eventType, $summary, [
        'decision' => $decision,
        'mark_completed' => $markCompleted,
        'submission_id' => $submissionId,
    ]);

    if (!empty($task['assignee_id'])) {
        rvit_tasks_notify_employee(
            (int)$task['assignee_id'],
            'review',
            'project_task',
            $taskId,
            $decision === 'approved' ? ('Task approved: ' . $task['task_code']) : ('Changes requested on ' . $task['task_code']),
            $reviewerName . ': ' . ($feedback !== '' ? mb_substr($feedback, 0, 160) : 'Approved')
        );
    }

    if ($reviewerType === 'admin') {
        rvit_log_activity('task.reviewed', 'project_task', (string)$task['task_code'], [
            'decision' => $decision,
            'mark_completed' => $markCompleted,
        ], $actor);
    }

    return ['ok' => true, 'record' => rvit_tasks_get($taskId)];
}

function rvit_tasks_add_comment(int $taskId, string $authorType, ?int $authorId, string $authorName, string $body, ?int $parentId = null): array
{
    $clean = trim($body);
    if ($clean === '') {
        return ['ok' => false, 'error' => 'Comment body cannot be empty.'];
    }
    $task = rvit_tasks_get($taskId);
    if (!$task) {
        return ['ok' => false, 'error' => 'Task not found.'];
    }

    $pdo = rvit_db();
    $pdo->prepare(
        'INSERT INTO task_comments (task_id, parent_comment_id, author_type, author_admin_id, author_employee_id, author_name, body)
         VALUES (?, ?, ?, ?, ?, ?, ?)'
    )->execute([
        $taskId,
        $parentId ?: null,
        $authorType,
        $authorType === 'admin' ? $authorId : null,
        $authorType === 'employee' ? $authorId : null,
        $authorName,
        $clean,
    ]);
    $commentId = (int)$pdo->lastInsertId();

    rvit_tasks_log_event($taskId, (int)$task['active_project_id'], $authorType, $authorId, $authorName, 'comment_added', 'Commented on task: ' . mb_substr($clean, 0, 140));

    if ($authorType === 'admin' && !empty($task['assignee_id'])) {
        rvit_tasks_notify_employee((int)$task['assignee_id'], 'task_updated', 'project_task', $taskId, 'New comment on ' . $task['task_code'], $authorName . ': ' . mb_substr($clean, 0, 140));
    } elseif ($authorType === 'employee') {
        rvit_tasks_notify_admin('workforce', 'project_task', $taskId, 'Crew comment on ' . $task['task_code'], $authorName . ': ' . mb_substr($clean, 0, 140));
    }

    return ['ok' => true, 'comment_id' => $commentId, 'record' => rvit_tasks_get($taskId)];
}

function rvit_tasks_edit_comment(int $commentId, string $authorType, int $authorId, string $newBody): array
{
    $clean = trim($newBody);
    if ($clean === '') {
        return ['ok' => false, 'error' => 'Comment body cannot be empty.'];
    }
    $pdo = rvit_db();
    $stmt = $pdo->prepare('SELECT * FROM task_comments WHERE id = ? LIMIT 1');
    $stmt->execute([$commentId]);
    $c = $stmt->fetch();
    if (!$c) {
        return ['ok' => false, 'error' => 'Comment not found.'];
    }
    $ownerMatch = ($authorType === 'admin' && $c['author_type'] === 'admin' && (int)$c['author_admin_id'] === $authorId)
        || ($authorType === 'employee' && $c['author_type'] === 'employee' && (int)$c['author_employee_id'] === $authorId);
    if (!$ownerMatch) {
        return ['ok' => false, 'error' => 'You can only edit your own comments.'];
    }

    $history = !empty($c['edit_history_json']) ? (json_decode((string)$c['edit_history_json'], true) ?: []) : [];
    $history[] = ['previous_body' => $c['body'], 'edited_at' => gmdate('Y-m-d H:i:s')];

    $pdo->prepare('UPDATE task_comments SET body = ?, edit_history_json = ?, edited_at = UTC_TIMESTAMP() WHERE id = ?')
        ->execute([$clean, json_encode($history, JSON_UNESCAPED_UNICODE), $commentId]);

    return ['ok' => true, 'record' => rvit_tasks_get((int)$c['task_id'])];
}

function rvit_tasks_add_attachment(int $taskId, array $fileMeta, string $uploadedByType, ?int $uploadedById, string $uploadedByName, ?int $submissionId = null, ?int $commentId = null): int
{
    $pdo = rvit_db();
    $pdo->prepare(
        'INSERT INTO task_attachments (task_id, comment_id, submission_id, original_name, stored_name, mime_type, file_size, uploaded_by_type, uploaded_by_id, uploaded_by_name)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )->execute([
        $taskId,
        $commentId,
        $submissionId,
        (string)$fileMeta['original_name'],
        (string)$fileMeta['stored_name'],
        (string)($fileMeta['mime_type'] ?? 'application/octet-stream'),
        (int)($fileMeta['file_size'] ?? 0),
        $uploadedByType,
        $uploadedById,
        $uploadedByName,
    ]);
    $attId = (int)$pdo->lastInsertId();

    $pStmt = $pdo->prepare('SELECT active_project_id FROM project_tasks WHERE id = ? LIMIT 1');
    $pStmt->execute([$taskId]);
    $projId = (int)$pStmt->fetchColumn();
    if ($projId > 0) {
        rvit_tasks_log_event($taskId, $projId, $uploadedByType, $uploadedById, $uploadedByName, 'deliverable_uploaded', 'Uploaded file: ' . $fileMeta['original_name'], ['attachment_id' => $attId]);
    }
    return $attId;
}

// =========================================================================
// CREW WORKSPACE PERSONAL QUERIES (STRICTLY SCOPED TO SESSION EMPLOYEE_ID)
// =========================================================================

function rvit_tasks_crew_projects(int $employeeId): array
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'SELECT ap.id, ap.project_code, ap.title, ap.summary, ap.status, ap.progress_percent,
                ap.start_date, ap.target_date, ap.repository_url, ap.staging_url,
                CASE WHEN ptm.can_view_client_info = 1 THEN ap.client_name ELSE "Authorized Client" END AS client_display_name,
                CASE WHEN ptm.can_view_client_info = 1 THEN ap.organization ELSE "" END AS client_organization,
                ptm.role_in_project, ptm.responsibilities, ptm.is_project_lead, ptm.can_view_client_info,
                COALESCE(lead_emp.full_name, ap.lead_developer, "Unassigned") AS project_lead_name,
                (SELECT COUNT(*) FROM project_team_members p2 WHERE p2.active_project_id = ap.id AND p2.is_active = 1) AS team_count,
                (SELECT COUNT(*) FROM project_tasks pt INNER JOIN task_assignments ta ON ta.task_id = pt.id
                 WHERE pt.active_project_id = ap.id AND ta.employee_id = ? AND ta.is_active = 1 AND pt.status NOT IN ("approved","completed")) AS my_open_tasks
         FROM project_team_members ptm
         INNER JOIN active_projects ap ON ap.id = ptm.active_project_id
         LEFT JOIN employees lead_emp ON lead_emp.id = ap.project_lead_employee_id
         WHERE ptm.employee_id = ? AND ptm.is_active = 1 AND ap.is_archived = 0
         ORDER BY ap.updated_at DESC'
    );
    $stmt->execute([$employeeId, $employeeId]);
    return $stmt->fetchAll();
}

function rvit_tasks_crew_project_detail(int $projectId, int $employeeId): ?array
{
    $membership = rvit_tasks_employee_is_project_member($projectId, $employeeId);
    if (!$membership) {
        return null;
    }

    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'SELECT ap.id, ap.project_code, ap.title, ap.summary, ap.status, ap.progress_percent,
                ap.start_date, ap.target_date, ap.repository_url, ap.staging_url, ap.delay_reason,
                ap.client_name, ap.organization, ap.lead_developer,
                COALESCE(lead_emp.full_name, ap.lead_developer, "Unassigned") AS project_lead_name
         FROM active_projects ap
         LEFT JOIN employees lead_emp ON lead_emp.id = ap.project_lead_employee_id
         WHERE ap.id = ? LIMIT 1'
    );
    $stmt->execute([$projectId]);
    $proj = $stmt->fetch();
    if (!$proj) {
        return null;
    }

    // Strict client visibility authorization
    if ((int)$membership['can_view_client_info'] !== 1) {
        $proj['client_name'] = 'Authorized Client (Restricted)';
        $proj['organization'] = '';
    }
    $proj['my_membership'] = $membership;
    $proj['team_members'] = rvit_tasks_list_project_team($projectId);

    $msStmt = $pdo->prepare('SELECT id, title, phase_name, due_date, status FROM project_milestones WHERE active_project_id = ? ORDER BY sort_order ASC, id ASC');
    $msStmt->execute([$projectId]);
    $proj['milestones'] = $msStmt->fetchAll();

    $attStmt = $pdo->prepare('SELECT id, original_name, mime_type, file_size, uploaded_by_name, created_at FROM project_attachments WHERE active_project_id = ? ORDER BY created_at DESC');
    $attStmt->execute([$projectId]);
    $proj['files'] = $attStmt->fetchAll();

    $updStmt = $pdo->prepare('SELECT id, author_name, update_type, content, created_at FROM project_updates WHERE active_project_id = ? ORDER BY created_at DESC LIMIT 20');
    $updStmt->execute([$projectId]);
    $proj['updates'] = $updStmt->fetchAll();

    $proj['my_tasks'] = rvit_tasks_list(['project_id' => $projectId, 'employee_id' => $employeeId]);

    return $proj;
}

function rvit_tasks_crew_dashboard(int $employeeId): array
{
    $pdo = rvit_db();
    $tasks = rvit_tasks_list(['employee_id' => $employeeId]);
    $projects = rvit_tasks_crew_projects($employeeId);
    $today = gmdate('Y-m-d');
    $nextWeek = gmdate('Y-m-d', strtotime('+7 days'));

    $dueToday = [];
    $upcoming = [];
    $overdue = [];
    $pendingReviews = [];
    $completed = [];
    $active = [];

    foreach ($tasks as $t) {
        if (in_array($t['status'], ['approved', 'completed'], true)) {
            $completed[] = $t;
            continue;
        }
        $active[] = $t;
        if ($t['status'] === 'submitted_for_review') {
            $pendingReviews[] = $t;
        }
        if (!empty($t['due_date'])) {
            if ($t['due_date'] < $today) {
                $overdue[] = $t;
            } elseif ($t['due_date'] === $today) {
                $dueToday[] = $t;
            } elseif ($t['due_date'] <= $nextWeek) {
                $upcoming[] = $t;
            }
        }
    }

    // Recent personal activity
    $actStmt = $pdo->prepare(
        'SELECT tal.*, pt.task_code, pt.title AS task_title, ap.project_code
         FROM task_activity_logs tal
         INNER JOIN project_tasks pt ON pt.id = tal.task_id
         INNER JOIN active_projects ap ON ap.id = tal.active_project_id
         LEFT JOIN task_assignments ta ON ta.task_id = pt.id AND ta.employee_id = ?
         WHERE (tal.actor_type = "employee" AND tal.actor_id = ?) OR ta.employee_id = ?
         ORDER BY tal.created_at DESC
         LIMIT 15'
    );
    $actStmt->execute([$employeeId, $employeeId, $employeeId]);
    $recentActivity = $actStmt->fetchAll();

    // Unread notifications
    $notifStmt = $pdo->prepare('SELECT * FROM employee_notifications WHERE employee_id = ? ORDER BY is_read ASC, created_at DESC LIMIT 20');
    $notifStmt->execute([$employeeId]);
    $notifications = $notifStmt->fetchAll();
    $unreadNotifs = count(array_filter($notifications, static fn(array $n): bool => (int)$n['is_read'] === 0));

    // Unread DMs count
    $dmStmt = $pdo->prepare(
        'SELECT COUNT(*) FROM direct_messages dm
         INNER JOIN conversation_participants cp ON cp.conversation_id = dm.conversation_id
         WHERE cp.participant_type = "employee" AND cp.participant_id = ?
           AND NOT (dm.sender_type = "employee" AND dm.sender_id = ?)
           AND (cp.last_read_at IS NULL OR dm.created_at > cp.last_read_at)'
    );
    $dmStmt->execute([$employeeId, $employeeId]);
    $unreadMessages = (int)$dmStmt->fetchColumn();

    // Active announcements for this employee
    $annStmt = $pdo->prepare(
        'SELECT a.id, a.title, a.body, a.target_type, a.published_at, a.expires_at, a.created_by_name,
                a.attachment_original_name, a.attachment_stored_name, ar.acknowledged_at
         FROM announcement_recipients ar
         INNER JOIN announcements a ON a.id = ar.announcement_id
         WHERE ar.employee_id = ? AND a.is_archived = 0
           AND a.published_at <= UTC_TIMESTAMP()
           AND (a.expires_at IS NULL OR a.expires_at > UTC_TIMESTAMP())
         ORDER BY a.published_at DESC
         LIMIT 8'
    );
    $annStmt->execute([$employeeId]);
    $announcements = $annStmt->fetchAll();

    return [
        'counts' => [
            'assignedProjects' => count($projects),
            'activeTasks' => count($active),
            'dueToday' => count($dueToday),
            'upcomingDeadlines' => count($upcoming),
            'overdueTasks' => count($overdue),
            'pendingReviews' => count($pendingReviews),
            'completedTasks' => count($completed),
            'unreadMessages' => $unreadMessages,
            'unreadNotifications' => $unreadNotifs,
        ],
        'projects' => $projects,
        'dueToday' => $dueToday,
        'upcomingDeadlines' => $upcoming,
        'overdueTasks' => $overdue,
        'pendingReviews' => $pendingReviews,
        'recentActivity' => $recentActivity,
        'announcements' => $announcements,
        'notifications' => $notifications,
    ];
}
