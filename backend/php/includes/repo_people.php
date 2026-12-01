<?php
declare(strict_types=1);

/**
 * RVITians Command Center — People Directory, Onboarding/Offboarding & Admin Workforce Control Center
 */

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/auth.php';
require_once __DIR__ . '/crew_auth.php';

function rvit_people_generate_employee_code(PDO $pdo): string
{
    $stmt = $pdo->query("SELECT employee_code FROM employees WHERE employee_code LIKE 'RVT-EMP-%' ORDER BY id DESC LIMIT 1");
    $last = $stmt->fetchColumn();
    $nextNum = 1001;
    if (is_string($last) && preg_match('/RVT-EMP-(\d+)/', $last, $m)) {
        $nextNum = max(1001, ((int)$m[1]) + 1);
    }
    for ($i = 0; $i < 25; $i++) {
        $candidate = sprintf('RVT-EMP-%04d', $nextNum + $i);
        $chk = $pdo->prepare('SELECT 1 FROM employees WHERE employee_code = ? LIMIT 1');
        $chk->execute([$candidate]);
        if (!$chk->fetch()) {
            return $candidate;
        }
    }
    return 'RVT-EMP-' . strtoupper(bin2hex(random_bytes(3)));
}

function rvit_people_list_taxonomy(): array
{
    $pdo = rvit_db();
    $depts = $pdo->query('SELECT * FROM departments WHERE is_active = 1 ORDER BY name ASC')->fetchAll();
    $desigs = $pdo->query(
        'SELECT dg.*, d.name AS department_name
         FROM designations dg
         LEFT JOIN departments d ON d.id = dg.department_id
         WHERE dg.is_active = 1
         ORDER BY dg.level_rank DESC, dg.title ASC'
    )->fetchAll();
    $leads = $pdo->query(
        'SELECT e.id, e.employee_code, e.full_name, dg.title AS designation_title, d.name AS department_name
         FROM employees e
         LEFT JOIN departments d ON d.id = e.department_id
         LEFT JOIN designations dg ON dg.id = e.designation_id
         WHERE e.account_status IN ("active","invited")
         ORDER BY e.full_name ASC'
    )->fetchAll();

    return [
        'departments' => $depts,
        'designations' => $desigs,
        'teamLeads' => $leads,
    ];
}

function rvit_people_save_department(array $data, array $actor): array
{
    $name = trim((string)($data['name'] ?? ''));
    if ($name === '') {
        return ['ok' => false, 'error' => 'Department name is required.'];
    }
    $id = (int)($data['id'] ?? 0);
    $desc = trim((string)($data['description'] ?? ''));
    $slug = rvit_slugify($name, 'dept');
    $pdo = rvit_db();

    if ($id > 0) {
        $pdo->prepare('UPDATE departments SET name = ?, slug = ?, description = ? WHERE id = ?')
            ->execute([$name, $slug, $desc, $id]);
    } else {
        $pdo->prepare('INSERT INTO departments (name, slug, description) VALUES (?, ?, ?)')
            ->execute([$name, $slug, $desc]);
        $id = (int)$pdo->lastInsertId();
    }
    rvit_log_activity('department.saved', 'department', (string)$id, ['name' => $name], $actor);
    return ['ok' => true, 'id' => $id];
}

function rvit_people_save_designation(array $data, array $actor): array
{
    $title = trim((string)($data['title'] ?? ''));
    if ($title === '') {
        return ['ok' => false, 'error' => 'Designation title is required.'];
    }
    $id = (int)($data['id'] ?? 0);
    $deptId = !empty($data['department_id']) ? (int)$data['department_id'] : null;
    $rank = max(1, min(100, (int)($data['level_rank'] ?? 20)));
    $pdo = rvit_db();

    if ($id > 0) {
        $pdo->prepare('UPDATE designations SET department_id = ?, title = ?, level_rank = ? WHERE id = ?')
            ->execute([$deptId, $title, $rank, $id]);
    } else {
        $pdo->prepare('INSERT INTO designations (department_id, title, level_rank) VALUES (?, ?, ?)')
            ->execute([$deptId, $title, $rank]);
        $id = (int)$pdo->lastInsertId();
    }
    rvit_log_activity('designation.saved', 'designation', (string)$id, ['title' => $title], $actor);
    return ['ok' => true, 'id' => $id];
}

function rvit_people_create_invitation(int $employeeId, string $email, string $role, array $actor, int $ttlHours = 72): array
{
    $pdo = rvit_db();
    $roleClean = in_array($role, ['crew_member', 'team_lead'], true) ? $role : 'crew_member';
    $rawToken = bin2hex(random_bytes(24));
    $tokenHash = hash('sha256', $rawToken);
    $expiresAt = gmdate('Y-m-d H:i:s', time() + max(1, $ttlHours) * 3600);

    // Revoke previous open invitations
    $pdo->prepare(
        'UPDATE employee_invitations SET revoked_at = UTC_TIMESTAMP()
         WHERE employee_id = ? AND accepted_at IS NULL AND revoked_at IS NULL'
    )->execute([$employeeId]);

    $pdo->prepare(
        'INSERT INTO employee_invitations (employee_id, email, token_hash, invited_by_admin_id, role, expires_at)
         VALUES (?, ?, ?, ?, ?, ?)'
    )->execute([$employeeId, strtolower(trim($email)), $tokenHash, (int)($actor['id'] ?? 0) ?: null, $roleClean, $expiresAt]);

    return [
        'token' => $rawToken,
        'expires_at' => $expiresAt,
        'invite_path' => '../crew/accept-invite.php?token=' . $rawToken,
        'role' => $roleClean,
    ];
}

function rvit_people_list_directory(array $filters = [], ?array $viewer = null): array
{
    $pdo = rvit_db();
    $where = ['1=1'];
    $params = [];

    $q = trim((string)($filters['q'] ?? ''));
    if ($q !== '') {
        $like = '%' . $q . '%';
        $where[] = '(e.full_name LIKE ? OR e.employee_code LIKE ? OR e.official_email LIKE ? OR e.assigned_team LIKE ? OR EXISTS (SELECT 1 FROM employee_skills es WHERE es.employee_id = e.id AND es.skill_name LIKE ?))';
        array_push($params, $like, $like, $like, $like, $like);
    }
    if (!empty($filters['department_id']) && $filters['department_id'] !== 'all') {
        $where[] = 'e.department_id = ?';
        $params[] = (int)$filters['department_id'];
    }
    if (!empty($filters['designation_id']) && $filters['designation_id'] !== 'all') {
        $where[] = 'e.designation_id = ?';
        $params[] = (int)$filters['designation_id'];
    }
    if (!empty($filters['employment_type']) && $filters['employment_type'] !== 'all') {
        $where[] = 'e.employment_type = ?';
        $params[] = (string)$filters['employment_type'];
    }
    if (!empty($filters['availability']) && $filters['availability'] !== 'all') {
        $where[] = 'e.availability_status = ?';
        $params[] = (string)$filters['availability'];
    }
    if (!empty($filters['status']) && $filters['status'] !== 'all') {
        $where[] = 'e.account_status = ?';
        $params[] = (string)$filters['status'];
    }

    $sql = 'SELECT e.id, e.employee_code, e.full_name, e.official_email, e.phone, e.avatar_stored_name,
                   e.department_id, e.designation_id, e.employment_type, e.assigned_team, e.team_lead_id,
                   e.availability_status, e.account_status, e.joining_date, e.experience_years, e.created_at,
                   e.academic_year, e.branch,
                   d.name AS department_name, dg.title AS designation_title,
                   ep.bio, ep.location, ep.github_url, ep.linkedin_url, ep.portfolio_url,
                   tl.full_name AS team_lead_name,
                   ea.role AS crew_role, ea.is_active AS account_active, ea.is_suspended AS account_suspended, ea.last_login_at,
                   (SELECT COUNT(*) FROM project_team_members ptm WHERE ptm.employee_id = e.id AND ptm.is_active = 1) AS active_projects_count,
                   (SELECT COUNT(*) FROM task_assignments ta
                    INNER JOIN project_tasks pt ON pt.id = ta.task_id
                    WHERE ta.employee_id = e.id AND ta.is_active = 1 AND pt.status NOT IN ("approved","completed")) AS active_tasks_count,
                   (SELECT COUNT(*) FROM task_assignments ta
                    INNER JOIN project_tasks pt ON pt.id = ta.task_id
                    WHERE ta.employee_id = e.id AND ta.is_active = 1 AND pt.status NOT IN ("approved","completed")
                      AND pt.due_date IS NOT NULL AND pt.due_date < CURDATE()) AS overdue_tasks_count
            FROM employees e
            LEFT JOIN departments d ON d.id = e.department_id
            LEFT JOIN designations dg ON dg.id = e.designation_id
            LEFT JOIN employee_profiles ep ON ep.employee_id = e.id
            LEFT JOIN employees tl ON tl.id = e.team_lead_id
            LEFT JOIN employee_accounts ea ON ea.employee_id = e.id
            WHERE ' . implode(' AND ', $where) . '
            ORDER BY FIELD(e.account_status, "active","invited","inactive","suspended","offboarded"), e.full_name ASC';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    // Attach skills in one query
    if (!empty($rows)) {
        $ids = array_map(static fn(array $r): int => (int)$r['id'], $rows);
        $in = implode(',', array_fill(0, count($ids), '?'));
        $sStmt = $pdo->prepare("SELECT employee_id, skill_name, proficiency, years_experience FROM employee_skills WHERE employee_id IN ({$in}) ORDER BY skill_name ASC");
        $sStmt->execute($ids);
        $byEmp = [];
        foreach ($sStmt->fetchAll() as $sk) {
            $byEmp[(int)$sk['employee_id']][] = $sk;
        }
        $canViewPrivate = $viewer !== null && rvit_user_can($viewer, 'team.private_view');
        foreach ($rows as &$r) {
            $r['skills'] = $byEmp[(int)$r['id']] ?? [];
            if (!$canViewPrivate) {
                $r['phone'] = '';
            }
        }
        unset($r);
    }

    return $rows;
}

function rvit_people_get_member(int $employeeId, ?array $viewer = null, bool $isSelf = false): ?array
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'SELECT e.*, d.name AS department_name, dg.title AS designation_title,
                tl.full_name AS team_lead_name, tl.employee_code AS team_lead_code,
                ea.id AS account_id, ea.role AS crew_role, ea.is_active AS account_active,
                ea.is_suspended AS account_suspended, ea.last_login_at, ea.password_set_at,
                ca.reference_id AS source_application_ref, ca.track AS source_application_track
         FROM employees e
         LEFT JOIN departments d ON d.id = e.department_id
         LEFT JOIN designations dg ON dg.id = e.designation_id
         LEFT JOIN employees tl ON tl.id = e.team_lead_id
         LEFT JOIN employee_accounts ea ON ea.employee_id = e.id
         LEFT JOIN career_applications ca ON ca.id = e.source_application_id
         WHERE e.id = ?
         LIMIT 1'
    );
    $stmt->execute([$employeeId]);
    $emp = $stmt->fetch();
    if (!$emp) {
        return null;
    }

    $canViewPrivate = $isSelf || ($viewer !== null && rvit_user_can($viewer, 'team.private_view'));

    // Profile details (private fields strictly redacted unless HR/Super Admin/Self)
    $pStmt = $pdo->prepare('SELECT * FROM employee_profiles WHERE employee_id = ? LIMIT 1');
    $pStmt->execute([$employeeId]);
    $profile = $pStmt->fetch() ?: [];
    $workHistory = [];
    if (!empty($profile['work_history_json'])) {
        $decoded = json_decode((string)$profile['work_history_json'], true);
        if (is_array($decoded)) {
            $workHistory = $decoded;
        }
    }

    if ($canViewPrivate) {
        $emp['profile'] = [
            'bio' => (string)($profile['bio'] ?? ''),
            'location' => (string)($profile['location'] ?? ''),
            'emergency_contact_name' => (string)($profile['emergency_contact_name'] ?? ''),
            'emergency_contact_phone' => (string)($profile['emergency_contact_phone'] ?? ''),
            'address' => (string)($profile['address'] ?? ''),
            'github_url' => (string)($profile['github_url'] ?? ''),
            'linkedin_url' => (string)($profile['linkedin_url'] ?? ''),
            'portfolio_url' => (string)($profile['portfolio_url'] ?? ''),
            'work_history' => $workHistory,
            'notes_private' => $isSelf ? '' : (string)($profile['notes_private'] ?? ''),
        ];
    } else {
        $emp['personal_email'] = '';
        $emp['phone'] = '';
        $emp['profile'] = [
            'bio' => (string)($profile['bio'] ?? ''),
            'location' => (string)($profile['location'] ?? ''),
            'github_url' => (string)($profile['github_url'] ?? ''),
            'linkedin_url' => (string)($profile['linkedin_url'] ?? ''),
            'portfolio_url' => (string)($profile['portfolio_url'] ?? ''),
            'work_history' => $workHistory,
            'private_redacted' => true,
        ];
    }

    // Skills
    $skStmt = $pdo->prepare('SELECT id, skill_name, proficiency, years_experience FROM employee_skills WHERE employee_id = ? ORDER BY skill_name ASC');
    $skStmt->execute([$employeeId]);
    $emp['skills'] = $skStmt->fetchAll();

    // Project participation (current + completed)
    $projStmt = $pdo->prepare(
        'SELECT ptm.id AS membership_id, ptm.role_in_project, ptm.responsibilities, ptm.is_project_lead,
                ptm.can_view_client_info, ptm.assigned_at, ptm.removed_at, ptm.is_active,
                ap.id AS active_project_id, ap.project_code, ap.title, ap.status, ap.progress_percent, ap.target_date
         FROM project_team_members ptm
         INNER JOIN active_projects ap ON ap.id = ptm.active_project_id
         WHERE ptm.employee_id = ?
         ORDER BY ptm.is_active DESC, ap.updated_at DESC'
    );
    $projStmt->execute([$employeeId]);
    $projects = $projStmt->fetchAll();
    $emp['current_projects'] = array_values(array_filter($projects, static fn(array $p): bool => (int)$p['is_active'] === 1 && $p['status'] !== 'completed'));
    $emp['completed_projects'] = array_values(array_filter($projects, static fn(array $p): bool => $p['status'] === 'completed'));

    // Task workload & metrics
    $tStmt = $pdo->prepare(
        'SELECT pt.id, pt.task_code, pt.title, pt.status, pt.priority, pt.due_date, pt.completed_at,
                ap.project_code, ap.title AS project_title
         FROM task_assignments ta
         INNER JOIN project_tasks pt ON pt.id = ta.task_id
         INNER JOIN active_projects ap ON ap.id = pt.active_project_id
         WHERE ta.employee_id = ? AND ta.is_active = 1
         ORDER BY FIELD(pt.status, "changes_requested","in_progress","accepted","assigned","submitted_for_review","approved","completed"), pt.due_date ASC'
    );
    $tStmt->execute([$employeeId]);
    $tasks = $tStmt->fetchAll();
    $emp['tasks'] = $tasks;

    $today = gmdate('Y-m-d');
    $activeTasks = 0;
    $overdueTasks = 0;
    $pendingReview = 0;
    $completedTasks = 0;
    foreach ($tasks as $t) {
        if (in_array($t['status'], ['approved', 'completed'], true)) {
            $completedTasks++;
        } else {
            $activeTasks++;
            if ($t['status'] === 'submitted_for_review') {
                $pendingReview++;
            }
            if (!empty($t['due_date']) && $t['due_date'] < $today) {
                $overdueTasks++;
            }
        }
    }
    $emp['workload'] = [
        'active_tasks' => $activeTasks,
        'overdue_tasks' => $overdueTasks,
        'pending_reviews' => $pendingReview,
        'completed_tasks' => $completedTasks,
        'overloaded' => $activeTasks >= 6 || $overdueTasks >= 2,
    ];

    // Individual contribution history (traceable events)
    $histStmt = $pdo->prepare(
        'SELECT tal.*, pt.task_code, pt.title AS task_title, ap.project_code
         FROM task_activity_logs tal
         INNER JOIN project_tasks pt ON pt.id = tal.task_id
         INNER JOIN active_projects ap ON ap.id = tal.active_project_id
         LEFT JOIN task_assignments ta ON ta.task_id = pt.id AND ta.employee_id = ?
         WHERE (tal.actor_type = "employee" AND tal.actor_id = ?) OR ta.employee_id = ?
         ORDER BY tal.created_at DESC
         LIMIT 50'
    );
    $histStmt->execute([$employeeId, $employeeId, $employeeId]);
    $emp['contribution_history'] = $histStmt->fetchAll();

    // Onboarding / offboarding / active invitation metadata (HR / Super Admin)
    if ($canViewPrivate && !$isSelf) {
        $onbStmt = $pdo->prepare('SELECT * FROM employee_onboarding WHERE employee_id = ? LIMIT 1');
        $onbStmt->execute([$employeeId]);
        $emp['onboarding'] = $onbStmt->fetch() ?: null;

        $offStmt = $pdo->prepare('SELECT * FROM employee_offboarding WHERE employee_id = ? ORDER BY created_at DESC LIMIT 3');
        $offStmt->execute([$employeeId]);
        $emp['offboarding'] = $offStmt->fetchAll();

        $invStmt = $pdo->prepare(
            'SELECT id, email, role, expires_at, accepted_at, revoked_at, created_at
             FROM employee_invitations WHERE employee_id = ? ORDER BY created_at DESC LIMIT 5'
        );
        $invStmt->execute([$employeeId]);
        $emp['invitations'] = $invStmt->fetchAll();

        $nStmt = $pdo->prepare(
            'SELECT id, author_name, note_body, created_at FROM internal_notes WHERE entity_type = "employee" AND entity_id = ? ORDER BY created_at DESC'
        );
        $nStmt->execute([$employeeId]);
        $emp['notes'] = $nStmt->fetchAll();
    }

    return $emp;
}

function rvit_people_sync_skills(PDO $pdo, int $employeeId, array|string $skillsInput): void
{
    $normalized = [];
    if (is_string($skillsInput)) {
        $parts = array_filter(array_map('trim', explode(',', $skillsInput)));
        foreach ($parts as $p) {
            $normalized[] = ['skill_name' => mb_substr($p, 0, 100), 'proficiency' => 'intermediate', 'years_experience' => 1.0];
        }
    } else {
        foreach ($skillsInput as $item) {
            if (is_string($item)) {
                $s = trim($item);
                if ($s !== '') {
                    $normalized[] = ['skill_name' => mb_substr($s, 0, 100), 'proficiency' => 'intermediate', 'years_experience' => 1.0];
                }
            } elseif (is_array($item) && trim((string)($item['skill_name'] ?? '')) !== '') {
                $prof = (string)($item['proficiency'] ?? 'intermediate');
                if (!in_array($prof, ['beginner', 'intermediate', 'advanced', 'expert'], true)) {
                    $prof = 'intermediate';
                }
                $normalized[] = [
                    'skill_name' => mb_substr(trim((string)$item['skill_name']), 0, 100),
                    'proficiency' => $prof,
                    'years_experience' => max(0.0, min(50.0, (float)($item['years_experience'] ?? 1.0))),
                ];
            }
        }
    }

    $pdo->prepare('DELETE FROM employee_skills WHERE employee_id = ?')->execute([$employeeId]);
    $ins = $pdo->prepare(
        'INSERT IGNORE INTO employee_skills (employee_id, skill_name, proficiency, years_experience) VALUES (?, ?, ?, ?)'
    );
    foreach ($normalized as $sk) {
        $ins->execute([$employeeId, $sk['skill_name'], $sk['proficiency'], $sk['years_experience']]);
    }
}

function rvit_people_create_member(array $data, array $actor): array
{
    $fullName = trim((string)($data['full_name'] ?? ''));
    $officialEmail = strtolower(trim((string)($data['official_email'] ?? '')));
    if ($fullName === '' || !filter_var($officialEmail, FILTER_VALIDATE_EMAIL)) {
        return ['ok' => false, 'error' => 'Full name and a valid official email address are required.'];
    }

    $pdo = rvit_db();
    $dup = $pdo->prepare('SELECT id FROM employees WHERE LOWER(official_email) = ? LIMIT 1');
    $dup->execute([$officialEmail]);
    if ($dup->fetch()) {
        return ['ok' => false, 'error' => 'An employee with this official email already exists.'];
    }

    $empType = (string)($data['employment_type'] ?? 'full_time');
    if (!in_array($empType, ['full_time', 'part_time', 'contract', 'intern'], true)) {
        $empType = 'full_time';
    }
    $avail = (string)($data['availability_status'] ?? 'available');
    if (!in_array($avail, ['available', 'busy', 'partially_available', 'on_leave', 'unavailable'], true)) {
        $avail = 'available';
    }
    $crewRole = in_array((string)($data['crew_role'] ?? 'crew_member'), ['crew_member', 'team_lead'], true)
        ? (string)$data['crew_role']
        : 'crew_member';

    $deptId = !empty($data['department_id']) ? (int)$data['department_id'] : null;
    $desigId = !empty($data['designation_id']) ? (int)$data['designation_id'] : null;
    $leadId = !empty($data['team_lead_id']) ? (int)$data['team_lead_id'] : null;
    $sourceAppId = !empty($data['source_application_id']) ? (int)$data['source_application_id'] : null;
    $joiningDate = !empty($data['joining_date']) ? substr((string)$data['joining_date'], 0, 10) : gmdate('Y-m-d');
    $empCode = rvit_people_generate_employee_code($pdo);

    $pdo->beginTransaction();
    try {
        $pdo->prepare(
            'INSERT INTO employees
             (employee_code, source_application_id, full_name, official_email, personal_email, phone,
              department_id, designation_id, employment_type, assigned_team, team_lead_id,
              availability_status, account_status, joining_date, experience_years, created_by_admin_id)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, "invited", ?, ?, ?)'
        )->execute([
            $empCode,
            $sourceAppId,
            $fullName,
            $officialEmail,
            trim((string)($data['personal_email'] ?? '')),
            trim((string)($data['phone'] ?? '')),
            $deptId,
            $desigId,
            $empType,
            trim((string)($data['assigned_team'] ?? '')),
            $leadId,
            $avail,
            $joiningDate,
            trim((string)($data['experience_years'] ?? '')),
            (int)($actor['id'] ?? 0) ?: null,
        ]);
        $empId = (int)$pdo->lastInsertId();

        // Create profile record
        $pdo->prepare(
            'INSERT INTO employee_profiles (employee_id, bio, location, emergency_contact_name, emergency_contact_phone, address, github_url, linkedin_url, portfolio_url, work_history_json, notes_private)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            $empId,
            trim((string)($data['bio'] ?? '')),
            trim((string)($data['location'] ?? '')),
            trim((string)($data['emergency_contact_name'] ?? '')),
            trim((string)($data['emergency_contact_phone'] ?? '')),
            trim((string)($data['address'] ?? '')),
            trim((string)($data['github_url'] ?? '')),
            trim((string)($data['linkedin_url'] ?? '')),
            trim((string)($data['portfolio_url'] ?? '')),
            json_encode($data['work_history'] ?? [], JSON_UNESCAPED_UNICODE),
            trim((string)($data['notes_private'] ?? '')),
        ]);

        // Create inactive crew account (never active until invitation password setup completes!)
        $pdo->prepare(
            'INSERT INTO employee_accounts (employee_id, email, password_hash, role, is_active, is_suspended)
             VALUES (?, ?, "", ?, 0, 0)'
        )->execute([$empId, $officialEmail, $crewRole]);

        // Team assignment record if assigned_team set
        $assignedTeam = trim((string)($data['assigned_team'] ?? ''));
        if ($assignedTeam !== '') {
            $pdo->prepare(
                'INSERT INTO employee_team_assignments (employee_id, team_name, team_lead_id, role_in_team, is_active)
                 VALUES (?, ?, ?, ?, 1)'
            )->execute([$empId, $assignedTeam, $leadId, $crewRole === 'team_lead' ? 'Team Lead' : 'Member']);
        }

        // Sync skills
        if (isset($data['skills'])) {
            rvit_people_sync_skills($pdo, $empId, $data['skills']);
        }

        // Create onboarding tracker
        $checklist = [
            ['key' => 'profile_created', 'label' => 'Employee profile & ID created', 'done' => true],
            ['key' => 'invitation_sent', 'label' => 'Crew workspace invitation generated', 'done' => true],
            ['key' => 'password_setup', 'label' => 'Crew member sets password & activates workspace', 'done' => false],
            ['key' => 'project_assigned', 'label' => 'Assigned to initial project or team', 'done' => false],
        ];
        $pdo->prepare(
            'INSERT INTO employee_onboarding (employee_id, career_application_id, initiated_by_admin_id, checklist_json, status, notes)
             VALUES (?, ?, ?, ?, "pending_invite", ?)'
        )->execute([
            $empId,
            $sourceAppId,
            (int)($actor['id'] ?? 0) ?: null,
            json_encode($checklist, JSON_UNESCAPED_UNICODE),
            trim((string)($data['onboarding_notes'] ?? '')),
        ]);

        $invitation = rvit_people_create_invitation($empId, $officialEmail, $crewRole, $actor);

        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        return ['ok' => false, 'error' => 'Failed to create team member: ' . $e->getMessage()];
    }

    rvit_log_activity('employee.created', 'employee', $empCode, [
        'employee_id' => $empId,
        'email' => $officialEmail,
        'crew_role' => $crewRole,
        'source_application_id' => $sourceAppId,
    ], $actor);

    return [
        'ok' => true,
        'id' => $empId,
        'employee_code' => $empCode,
        'invitation' => $invitation,
        'record' => rvit_people_get_member($empId, $actor),
    ];
}

function rvit_people_update_member(int $employeeId, array $data, array $actor): array
{
    $pdo = rvit_db();
    $existing = $pdo->prepare('SELECT * FROM employees WHERE id = ? LIMIT 1');
    $existing->execute([$employeeId]);
    $row = $existing->fetch();
    if (!$row) {
        return ['ok' => false, 'error' => 'Team member not found.'];
    }

    $fullName = trim((string)($data['full_name'] ?? $row['full_name']));
    $officialEmail = strtolower(trim((string)($data['official_email'] ?? $row['official_email'])));
    if ($fullName === '' || !filter_var($officialEmail, FILTER_VALIDATE_EMAIL)) {
        return ['ok' => false, 'error' => 'Valid full name and official email are required.'];
    }

    $empType = (string)($data['employment_type'] ?? $row['employment_type']);
    if (!in_array($empType, ['full_time', 'part_time', 'contract', 'intern'], true)) {
        $empType = (string)$row['employment_type'];
    }
    $avail = (string)($data['availability_status'] ?? $row['availability_status']);
    if (!in_array($avail, ['available', 'busy', 'partially_available', 'on_leave', 'unavailable'], true)) {
        $avail = (string)$row['availability_status'];
    }

    $deptId = array_key_exists('department_id', $data) ? (!empty($data['department_id']) ? (int)$data['department_id'] : null) : $row['department_id'];
    $desigId = array_key_exists('designation_id', $data) ? (!empty($data['designation_id']) ? (int)$data['designation_id'] : null) : $row['designation_id'];
    $leadId = array_key_exists('team_lead_id', $data) ? (!empty($data['team_lead_id']) && (int)$data['team_lead_id'] !== $employeeId ? (int)$data['team_lead_id'] : null) : $row['team_lead_id'];
    $joiningDate = array_key_exists('joining_date', $data) ? (!empty($data['joining_date']) ? substr((string)$data['joining_date'], 0, 10) : null) : $row['joining_date'];

    $pdo->prepare(
        'UPDATE employees
         SET full_name = ?, official_email = ?, personal_email = ?, phone = ?,
             department_id = ?, designation_id = ?, employment_type = ?, assigned_team = ?,
             team_lead_id = ?, availability_status = ?, joining_date = ?, experience_years = ?
         WHERE id = ?'
    )->execute([
        $fullName,
        $officialEmail,
        trim((string)($data['personal_email'] ?? $row['personal_email'])),
        trim((string)($data['phone'] ?? $row['phone'])),
        $deptId,
        $desigId,
        $empType,
        trim((string)($data['assigned_team'] ?? $row['assigned_team'])),
        $leadId,
        $avail,
        $joiningDate,
        trim((string)($data['experience_years'] ?? $row['experience_years'])),
        $employeeId,
    ]);

    // Sync crew account email & role if provided
    $crewRole = isset($data['crew_role']) && in_array((string)$data['crew_role'], ['crew_member', 'team_lead'], true)
        ? (string)$data['crew_role']
        : null;
    if ($crewRole !== null) {
        $pdo->prepare('UPDATE employee_accounts SET email = ?, role = ? WHERE employee_id = ?')
            ->execute([$officialEmail, $crewRole, $employeeId]);
    } else {
        $pdo->prepare('UPDATE employee_accounts SET email = ? WHERE employee_id = ?')
            ->execute([$officialEmail, $employeeId]);
    }

    // Update profile fields
    $profileFields = ['bio', 'location', 'emergency_contact_name', 'emergency_contact_phone', 'address', 'github_url', 'linkedin_url', 'portfolio_url', 'notes_private'];
    $hasProfileUpdate = false;
    foreach ($profileFields as $pf) {
        if (array_key_exists($pf, $data)) {
            $hasProfileUpdate = true;
            break;
        }
    }
    if ($hasProfileUpdate || array_key_exists('work_history', $data)) {
        $pCur = $pdo->prepare('SELECT * FROM employee_profiles WHERE employee_id = ? LIMIT 1');
        $pCur->execute([$employeeId]);
        $curP = $pCur->fetch() ?: [];
        $whJson = array_key_exists('work_history', $data)
            ? json_encode(is_array($data['work_history']) ? $data['work_history'] : [], JSON_UNESCAPED_UNICODE)
            : (string)($curP['work_history_json'] ?? '[]');

        $pdo->prepare(
            'INSERT INTO employee_profiles (employee_id, bio, location, emergency_contact_name, emergency_contact_phone, address, github_url, linkedin_url, portfolio_url, work_history_json, notes_private)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               bio = VALUES(bio), location = VALUES(location),
               emergency_contact_name = VALUES(emergency_contact_name),
               emergency_contact_phone = VALUES(emergency_contact_phone),
               address = VALUES(address), github_url = VALUES(github_url),
               linkedin_url = VALUES(linkedin_url), portfolio_url = VALUES(portfolio_url),
               work_history_json = VALUES(work_history_json), notes_private = VALUES(notes_private)'
        )->execute([
            $employeeId,
            trim((string)($data['bio'] ?? $curP['bio'] ?? '')),
            trim((string)($data['location'] ?? $curP['location'] ?? '')),
            trim((string)($data['emergency_contact_name'] ?? $curP['emergency_contact_name'] ?? '')),
            trim((string)($data['emergency_contact_phone'] ?? $curP['emergency_contact_phone'] ?? '')),
            trim((string)($data['address'] ?? $curP['address'] ?? '')),
            trim((string)($data['github_url'] ?? $curP['github_url'] ?? '')),
            trim((string)($data['linkedin_url'] ?? $curP['linkedin_url'] ?? '')),
            trim((string)($data['portfolio_url'] ?? $curP['portfolio_url'] ?? '')),
            $whJson,
            trim((string)($data['notes_private'] ?? $curP['notes_private'] ?? '')),
        ]);
    }

    if (array_key_exists('skills', $data)) {
        rvit_people_sync_skills($pdo, $employeeId, $data['skills']);
    }

    rvit_log_activity('employee.updated', 'employee', (string)$row['employee_code'], [
        'employee_id' => $employeeId,
        'crew_role' => $crewRole,
    ], $actor);

    return ['ok' => true, 'record' => rvit_people_get_member($employeeId, $actor)];
}

function rvit_people_set_account_status(int $employeeId, string $status, array $actor, string $reason = ''): array
{
    $allowed = ['active', 'inactive', 'suspended'];
    if (!in_array($status, $allowed, true)) {
        return ['ok' => false, 'error' => 'Invalid account status.'];
    }

    $pdo = rvit_db();
    $stmt = $pdo->prepare('SELECT e.employee_code, e.account_status, ea.password_hash FROM employees e LEFT JOIN employee_accounts ea ON ea.employee_id = e.id WHERE e.id = ? LIMIT 1');
    $stmt->execute([$employeeId]);
    $row = $stmt->fetch();
    if (!$row) {
        return ['ok' => false, 'error' => 'Team member not found.'];
    }

    if ($status === 'active' && trim((string)($row['password_hash'] ?? '')) === '') {
        return ['ok' => false, 'error' => 'Cannot activate account before the crew member completes invitation password setup.'];
    }

    $pdo->prepare('UPDATE employees SET account_status = ? WHERE id = ?')->execute([$status, $employeeId]);
    $isActive = $status === 'active' ? 1 : 0;
    $isSuspended = $status === 'suspended' ? 1 : 0;
    $pdo->prepare('UPDATE employee_accounts SET is_active = ?, is_suspended = ? WHERE employee_id = ?')
        ->execute([$isActive, $isSuspended, $employeeId]);

    if ($status !== 'active') {
        rvit_crew_revoke_all_sessions($employeeId);
    }

    rvit_log_activity('employee.status_changed', 'employee', (string)$row['employee_code'], [
        'from' => $row['account_status'],
        'to' => $status,
        'reason' => $reason,
    ], $actor);

    return ['ok' => true, 'record' => rvit_people_get_member($employeeId, $actor)];
}

function rvit_people_initiate_offboarding(int $employeeId, array $data, array $actor): array
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare('SELECT employee_code, full_name FROM employees WHERE id = ? LIMIT 1');
    $stmt->execute([$employeeId]);
    $row = $stmt->fetch();
    if (!$row) {
        return ['ok' => false, 'error' => 'Team member not found.'];
    }

    $reason = trim((string)($data['reason'] ?? 'Role concluded'));
    $lastDay = !empty($data['last_working_date']) ? substr((string)$data['last_working_date'], 0, 10) : gmdate('Y-m-d');
    $handover = trim((string)($data['handover_notes'] ?? ''));
    $revokeNow = !array_key_exists('revoke_immediately', $data) || (bool)$data['revoke_immediately'];

    $pdo->prepare(
        'INSERT INTO employee_offboarding (employee_id, initiated_by_admin_id, reason, last_working_date, access_revoked_at, handover_notes, status, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )->execute([
        $employeeId,
        (int)($actor['id'] ?? 0) ?: null,
        $reason,
        $lastDay,
        $revokeNow ? gmdate('Y-m-d H:i:s') : null,
        $handover,
        $revokeNow ? 'completed' : 'initiated',
        $revokeNow ? gmdate('Y-m-d H:i:s') : null,
    ]);

    if ($revokeNow) {
        $pdo->prepare('UPDATE employees SET account_status = "offboarded", availability_status = "unavailable" WHERE id = ?')
            ->execute([$employeeId]);
        $pdo->prepare('UPDATE employee_accounts SET is_active = 0, is_suspended = 1 WHERE employee_id = ?')
            ->execute([$employeeId]);
        $pdo->prepare('UPDATE project_team_members SET is_active = 0, removed_at = UTC_TIMESTAMP() WHERE employee_id = ? AND is_active = 1')
            ->execute([$employeeId]);
        rvit_crew_revoke_all_sessions($employeeId);
    }

    rvit_log_activity('employee.offboarding_initiated', 'employee', (string)$row['employee_code'], [
        'reason' => $reason,
        'last_working_date' => $lastDay,
        'revoked_immediately' => $revokeNow,
    ], $actor);

    return ['ok' => true, 'record' => rvit_people_get_member($employeeId, $actor)];
}

function rvit_people_update_self_profile(int $employeeId, array $data): array
{
    $pdo = rvit_db();
    $avail = (string)($data['availability_status'] ?? '');
    if (in_array($avail, ['available', 'busy', 'partially_available', 'on_leave'], true)) {
        $pdo->prepare('UPDATE employees SET availability_status = ? WHERE id = ?')->execute([$avail, $employeeId]);
    }
    if (isset($data['phone'])) {
        $pdo->prepare('UPDATE employees SET phone = ? WHERE id = ?')->execute([trim((string)$data['phone']), $employeeId]);
    }
    $pdo->prepare(
        'INSERT INTO employee_profiles (employee_id, bio, location, github_url, linkedin_url, portfolio_url)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           bio = VALUES(bio), location = VALUES(location),
           github_url = VALUES(github_url), linkedin_url = VALUES(linkedin_url), portfolio_url = VALUES(portfolio_url)'
    )->execute([
        $employeeId,
        trim((string)($data['bio'] ?? '')),
        trim((string)($data['location'] ?? '')),
        trim((string)($data['github_url'] ?? '')),
        trim((string)($data['linkedin_url'] ?? '')),
        trim((string)($data['portfolio_url'] ?? '')),
    ]);
    return ['ok' => true, 'record' => rvit_people_get_member($employeeId, null, true)];
}

/**
 * Admin Workforce Control Center — Real DB-driven Metrics & Workload Matrix
 */
function rvit_people_workforce_overview(array $filters = []): array
{
    $pdo = rvit_db();
    $deptId = !empty($filters['department_id']) && $filters['department_id'] !== 'all' ? (int)$filters['department_id'] : null;
    $empId = !empty($filters['employee_id']) && $filters['employee_id'] !== 'all' ? (int)$filters['employee_id'] : null;
    $projId = !empty($filters['project_id']) && $filters['project_id'] !== 'all' ? (int)$filters['project_id'] : null;
    $taskStatus = !empty($filters['task_status']) && $filters['task_status'] !== 'all' ? (string)$filters['task_status'] : null;
    $dateFrom = !empty($filters['date_from']) ? substr((string)$filters['date_from'], 0, 10) : null;
    $dateTo = !empty($filters['date_to']) ? substr((string)$filters['date_to'], 0, 10) : null;

    // Member counts
    $empWhere = ['1=1'];
    $empParams = [];
    if ($deptId) {
        $empWhere[] = 'e.department_id = ?';
        $empParams[] = $deptId;
    }
    if ($empId) {
        $empWhere[] = 'e.id = ?';
        $empParams[] = $empId;
    }

    $mStmt = $pdo->prepare(
        'SELECT
           COUNT(*) AS total_members,
           SUM(CASE WHEN e.account_status = "active" THEN 1 ELSE 0 END) AS active_members,
           SUM(CASE WHEN e.account_status IN ("inactive","suspended","offboarded") THEN 1 ELSE 0 END) AS inactive_members,
           SUM(CASE WHEN e.account_status = "invited" THEN 1 ELSE 0 END) AS invited_members
         FROM employees e WHERE ' . implode(' AND ', $empWhere)
    );
    $mStmt->execute($empParams);
    $memberStats = $mStmt->fetch() ?: [];

    // Members by department & designation
    $byDept = $pdo->query(
        'SELECT COALESCE(d.name, "Unassigned") AS label, COUNT(e.id) AS cnt
         FROM employees e LEFT JOIN departments d ON d.id = e.department_id
         GROUP BY label ORDER BY cnt DESC'
    )->fetchAll();

    $byDesig = $pdo->query(
        'SELECT COALESCE(dg.title, "Unassigned") AS label, COUNT(e.id) AS cnt
         FROM employees e LEFT JOIN designations dg ON dg.id = e.designation_id
         GROUP BY label ORDER BY cnt DESC'
    )->fetchAll();

    // Task metrics with filters
    $tWhere = ['1=1'];
    $tParams = [];
    if ($projId) {
        $tWhere[] = 'pt.active_project_id = ?';
        $tParams[] = $projId;
    }
    if ($taskStatus) {
        $tWhere[] = 'pt.status = ?';
        $tParams[] = $taskStatus;
    }
    if ($deptId) {
        $tWhere[] = 'EXISTS (SELECT 1 FROM task_assignments ta JOIN employees e2 ON e2.id = ta.employee_id WHERE ta.task_id = pt.id AND ta.is_active = 1 AND e2.department_id = ?)';
        $tParams[] = $deptId;
    }
    if ($empId) {
        $tWhere[] = 'EXISTS (SELECT 1 FROM task_assignments ta WHERE ta.task_id = pt.id AND ta.is_active = 1 AND ta.employee_id = ?)';
        $tParams[] = $empId;
    }
    if ($dateFrom) {
        $tWhere[] = 'DATE(pt.created_at) >= ?';
        $tParams[] = $dateFrom;
    }
    if ($dateTo) {
        $tWhere[] = 'DATE(pt.created_at) <= ?';
        $tParams[] = $dateTo;
    }

    $tStmt = $pdo->prepare(
        'SELECT
           COUNT(*) AS total_tasks,
           SUM(CASE WHEN pt.status = "in_progress" THEN 1 ELSE 0 END) AS in_progress_tasks,
           SUM(CASE WHEN pt.status = "submitted_for_review" THEN 1 ELSE 0 END) AS awaiting_review_tasks,
           SUM(CASE WHEN pt.status IN ("approved","completed") THEN 1 ELSE 0 END) AS completed_tasks,
           SUM(CASE WHEN pt.status NOT IN ("approved","completed") AND pt.due_date IS NOT NULL AND pt.due_date < CURDATE() THEN 1 ELSE 0 END) AS overdue_tasks,
           SUM(CASE WHEN pt.status NOT IN ("approved","completed") AND pt.due_date IS NOT NULL AND pt.due_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) AS upcoming_deadlines
         FROM project_tasks pt WHERE ' . implode(' AND ', $tWhere)
    );
    $tStmt->execute($tParams);
    $taskStats = $tStmt->fetch() ?: [];

    $activeAssignments = (int)$pdo->query('SELECT COUNT(*) FROM project_team_members WHERE is_active = 1')->fetchColumn();
    $openPositions = (int)$pdo->query('SELECT COUNT(*) FROM career_positions WHERE status = "open" AND is_published = 1 AND is_archived = 0')->fetchColumn();
    $recruitmentPipeline = $pdo->query(
        'SELECT status, COUNT(*) AS cnt FROM career_applications WHERE is_archived = 0 GROUP BY status ORDER BY cnt DESC'
    )->fetchAll();

    // Workload matrix per active/invited member (never exposing private HR fields)
    $wWhere = ['e.account_status IN ("active","invited")'];
    $wParams = [];
    if ($deptId) {
        $wWhere[] = 'e.department_id = ?';
        $wParams[] = $deptId;
    }
    if ($empId) {
        $wWhere[] = 'e.id = ?';
        $wParams[] = $empId;
    }
    $wStmt = $pdo->prepare(
        'SELECT e.id, e.employee_code, e.full_name, e.availability_status, e.account_status,
                d.name AS department_name, dg.title AS designation_title,
                (SELECT GROUP_CONCAT(DISTINCT ap.project_code ORDER BY ap.project_code SEPARATOR ", ")
                 FROM project_team_members ptm INNER JOIN active_projects ap ON ap.id = ptm.active_project_id
                 WHERE ptm.employee_id = e.id AND ptm.is_active = 1 AND ap.is_archived = 0) AS active_project_codes,
                (SELECT COUNT(*) FROM project_team_members ptm WHERE ptm.employee_id = e.id AND ptm.is_active = 1) AS active_projects_count,
                (SELECT COUNT(*) FROM task_assignments ta INNER JOIN project_tasks pt ON pt.id = ta.task_id
                 WHERE ta.employee_id = e.id AND ta.is_active = 1 AND pt.status NOT IN ("approved","completed")) AS active_tasks_count,
                (SELECT COUNT(*) FROM task_assignments ta INNER JOIN project_tasks pt ON pt.id = ta.task_id
                 WHERE ta.employee_id = e.id AND ta.is_active = 1 AND pt.status = "submitted_for_review") AS pending_review_count,
                (SELECT COUNT(*) FROM task_assignments ta INNER JOIN project_tasks pt ON pt.id = ta.task_id
                 WHERE ta.employee_id = e.id AND ta.is_active = 1 AND pt.status NOT IN ("approved","completed")
                   AND pt.due_date IS NOT NULL AND pt.due_date < CURDATE()) AS overdue_tasks_count,
                (SELECT COUNT(*) FROM task_assignments ta INNER JOIN project_tasks pt ON pt.id = ta.task_id
                 WHERE ta.employee_id = e.id AND ta.is_active = 1 AND pt.status IN ("approved","completed")) AS completed_tasks_count
         FROM employees e
         LEFT JOIN departments d ON d.id = e.department_id
         LEFT JOIN designations dg ON dg.id = e.designation_id
         WHERE ' . implode(' AND ', $wWhere) . '
         ORDER BY overdue_tasks_count DESC, active_tasks_count DESC, e.full_name ASC'
    );
    $wStmt->execute($wParams);
    $workload = $wStmt->fetchAll();
    foreach ($workload as &$w) {
        $w['is_overloaded'] = ((int)$w['active_tasks_count'] >= 6) || ((int)$w['overdue_tasks_count'] >= 2);
    }
    unset($w);

    // Projects needing additional resources (active projects with 0-1 active team members or >=2 overdue tasks)
    $projectNeeds = $pdo->query(
        'SELECT ap.id, ap.project_code, ap.title, ap.status, ap.target_date,
                (SELECT COUNT(*) FROM project_team_members ptm WHERE ptm.active_project_id = ap.id AND ptm.is_active = 1) AS team_size,
                (SELECT COUNT(*) FROM project_tasks pt WHERE pt.active_project_id = ap.id AND pt.status NOT IN ("approved","completed")) AS open_tasks,
                (SELECT COUNT(*) FROM project_tasks pt WHERE pt.active_project_id = ap.id AND pt.status NOT IN ("approved","completed") AND pt.due_date IS NOT NULL AND pt.due_date < CURDATE()) AS overdue_tasks
         FROM active_projects ap
         WHERE ap.is_archived = 0 AND ap.status NOT IN ("completed","on_hold")
         ORDER BY overdue_tasks DESC, team_size ASC, ap.updated_at DESC
         LIMIT 20'
    )->fetchAll();

    return [
        'kpis' => [
            'totalMembers' => (int)($memberStats['total_members'] ?? 0),
            'activeMembers' => (int)($memberStats['active_members'] ?? 0),
            'inactiveMembers' => (int)($memberStats['inactive_members'] ?? 0),
            'invitedMembers' => (int)($memberStats['invited_members'] ?? 0),
            'activeProjectAssignments' => $activeAssignments,
            'totalTasks' => (int)($taskStats['total_tasks'] ?? 0),
            'tasksInProgress' => (int)($taskStats['in_progress_tasks'] ?? 0),
            'tasksAwaitingReview' => (int)($taskStats['awaiting_review_tasks'] ?? 0),
            'completedTasks' => (int)($taskStats['completed_tasks'] ?? 0),
            'overdueTasks' => (int)($taskStats['overdue_tasks'] ?? 0),
            'upcomingDeadlines' => (int)($taskStats['upcoming_deadlines'] ?? 0),
            'openPositions' => $openPositions,
        ],
        'byDepartment' => $byDept,
        'byDesignation' => $byDesig,
        'recruitmentPipeline' => $recruitmentPipeline,
        'workload' => $workload,
        'projectStaffing' => $projectNeeds,
    ];
}
