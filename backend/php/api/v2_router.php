<?php
declare(strict_types=1);

/**
 * RVITians Unified REST API Router (PHP 8.2+ & MySQL PDO)
 * Serves all /api/* and /api/rvit/* endpoints expected by the React/Three.js frontend.
 */

require_once dirname(__DIR__) . '/config.php';
require_once dirname(__DIR__) . '/includes/repository.php';

send_security_headers();

function rvit_crew_ops_path(): string
{
    $bundled = dirname(__DIR__) . '/storage/crew_ops.json';
    if (getenv('VERCEL')) {
        $tmpPath = sys_get_temp_dir() . '/rvit_crew_ops.json';
        if (!is_file($tmpPath) && is_file($bundled)) {
            @copy($bundled, $tmpPath);
        }
        return $tmpPath;
    }
    return $bundled;
}

function rvit_save_crew_ops(array $ops): void
{
    ensure_storage();
    @file_put_contents(rvit_crew_ops_path(), json_encode($ops, JSON_PRETTY_PRINT));
}

function rvit_load_crew_ops(): array
{
    $opsFile = rvit_crew_ops_path();
    $ops = is_file($opsFile) ? (json_decode((string)@file_get_contents($opsFile), true) ?: []) : [];
    if (empty($ops['teams']) || !is_array($ops['teams'])) {
        $ops['teams'] = [
            [
                'id' => 'team-r-nova',
                'name' => 'R-Nova',
                'projectName' => '',
                'status' => 'available',
                'leaderRollNumber' => '24HU1A05F2',
                'memberRollNumbers' => ['24HU1A05F2', '24HU1A05I6', '24HU1A44A7', '24HU1A4220'],
                'createdAt' => '2026-11-28T00:00:00+00:00',
            ],
            [
                'id' => 'team-fantastic-four',
                'name' => 'Fantastic Four',
                'projectName' => '',
                'status' => 'available',
                'leaderRollNumber' => '24HU1A42E1',
                'memberRollNumbers' => ['24HU1A42E1', '24HU1A42F8', '25HU1A05B3', '24HU1A4273'],
                'createdAt' => '2026-11-28T00:00:00+00:00',
            ],
            [
                'id' => 'team-vanguard-core',
                'name' => 'Vanguard Core Squad',
                'projectName' => '',
                'status' => 'available',
                'leaderRollNumber' => 'RVIT-VG-001',
                'memberRollNumbers' => ['RVIT-VG-001', 'RVIT-VG-002', 'RVIT-VG-003', 'RVIT-VG-004'],
                'createdAt' => '2026-11-28T00:00:00+00:00',
            ],
        ];
    }
    if (empty($ops['roles']) || !is_array($ops['roles'])) {
        $ops['roles'] = [
            '24HU1A05C6' => 'admin',
            '24HU1A05D2' => 'admin',
            '24HU1A05D9' => 'admin',
            '24HU1A05F2' => 'team_leader',
            '24HU1A42E1' => 'team_leader',
            'RVIT-VG-001' => 'team_leader',
        ];
    }
    return $ops;
}

function rvit_default_team_roster(): array
{
    return [
        ['id' => 'tm-vg-1', 'name' => 'Maha Lakshmi K.', 'rollNumber' => 'RVIT-VG-001', 'role' => 'Lead Full-Stack Architect', 'accessRole' => 'team_leader', 'department' => 'Engineering', 'email' => 'mahalakshmi@rvitians.com', 'currentProject' => 'Unassigned', 'status' => 'available'],
        ['id' => 'tm-vg-2', 'name' => 'K. Manoj', 'rollNumber' => 'RVIT-VG-002', 'role' => 'Senior Systems Engineer', 'accessRole' => 'member', 'department' => 'Engineering', 'email' => 'manoj.k@rvitians.com', 'currentProject' => 'Unassigned', 'status' => 'available'],
        ['id' => 'tm-vg-3', 'name' => 'M. Venkat Sai', 'rollNumber' => 'RVIT-VG-003', 'role' => 'UI/UX & Frontend Specialist', 'accessRole' => 'member', 'department' => 'Design & Product', 'email' => 'venkatsai@rvitians.com', 'currentProject' => 'Unassigned', 'status' => 'available'],
        ['id' => 'tm-vg-4', 'name' => 'Sai Kumar M.', 'rollNumber' => 'RVIT-VG-004', 'role' => 'Full-Stack & DevOps Engineer', 'accessRole' => 'member', 'department' => 'Cloud & DevOps', 'email' => 'saikumar@rvitians.com', 'currentProject' => 'Unassigned', 'status' => 'available'],
        ['id' => 'tm-24HU1A05C6', 'name' => 'K. Hari Chandra Sekhar', 'rollNumber' => '24HU1A05C6', 'role' => 'Tech Admin', 'accessRole' => 'admin', 'department' => 'Engineering', 'email' => '', 'currentProject' => 'Unassigned', 'status' => 'available'],
        ['id' => 'tm-24HU1A05D2', 'name' => 'M. Sai Vardhan', 'rollNumber' => '24HU1A05D2', 'role' => 'Tech Admin', 'accessRole' => 'admin', 'department' => 'Engineering', 'email' => '', 'currentProject' => 'Unassigned', 'status' => 'available'],
        ['id' => 'tm-24HU1A05D9', 'name' => 'Muhammad Ayyoob Sheik', 'rollNumber' => '24HU1A05D9', 'role' => 'HR & Operations Admin', 'accessRole' => 'admin', 'department' => 'Operations', 'email' => '', 'currentProject' => 'Unassigned', 'status' => 'available'],
        ['id' => 'tm-24HU1A4220', 'name' => 'Kavya Gunataka', 'rollNumber' => '24HU1A4220', 'role' => 'Team Member', 'accessRole' => 'member', 'department' => 'AI & Data', 'email' => '', 'currentProject' => 'Unassigned', 'status' => 'available'],
        ['id' => 'tm-24HU1A42E1', 'name' => 'KOMALSAI PODA', 'rollNumber' => '24HU1A42E1', 'role' => 'Team Leader · Fantastic Four', 'accessRole' => 'team_leader', 'department' => 'AI & Data', 'email' => '', 'currentProject' => 'Unassigned', 'status' => 'available'],
        ['id' => 'tm-25HU1A05B3', 'name' => 'DANIEL', 'rollNumber' => '25HU1A05B3', 'role' => 'Team Member', 'accessRole' => 'member', 'department' => 'Engineering', 'email' => '', 'currentProject' => 'Unassigned', 'status' => 'available'],
        ['id' => 'tm-24HU1A42A4', 'name' => 'Raviteja Javvadi', 'rollNumber' => '24HU1A42A4', 'role' => 'Team Member', 'accessRole' => 'member', 'department' => 'AI & Data', 'email' => '', 'currentProject' => 'Unassigned', 'status' => 'available'],
        ['id' => 'tm-24HU1A42D8', 'name' => 'Pendyala Sanjay', 'rollNumber' => '24HU1A42D8', 'role' => 'Team Member', 'accessRole' => 'member', 'department' => 'AI & Data', 'email' => '', 'currentProject' => 'Unassigned', 'status' => 'available'],
        ['id' => 'tm-24HU1A05I6', 'name' => 'Syed Ahad', 'rollNumber' => '24HU1A05I6', 'role' => 'Team Member', 'accessRole' => 'member', 'department' => 'Engineering', 'email' => '', 'currentProject' => 'Unassigned', 'status' => 'available'],
        ['id' => 'tm-24HU1A4273', 'name' => 'Vurlaganti Nagamani', 'rollNumber' => '24HU1A4273', 'role' => 'Team Member', 'accessRole' => 'member', 'department' => 'AI & Data', 'email' => '', 'currentProject' => 'Unassigned', 'status' => 'available'],
        ['id' => 'tm-24HU1A44A7', 'name' => 'SK Jafurulla', 'rollNumber' => '24HU1A44A7', 'role' => 'Team Member', 'accessRole' => 'member', 'department' => 'AI & Data', 'email' => '', 'currentProject' => 'Unassigned', 'status' => 'available'],
        ['id' => 'tm-24HU1A05F2', 'name' => 'Pathan Rabbani', 'rollNumber' => '24HU1A05F2', 'role' => 'Team Leader · R-Nova', 'accessRole' => 'team_leader', 'department' => 'Engineering', 'email' => '', 'currentProject' => 'Unassigned', 'status' => 'available'],
        ['id' => 'tm-24HU1A42F8', 'name' => 'Shaik Muhammad Asad', 'rollNumber' => '24HU1A42F8', 'role' => 'Team Member · Fantastic Four', 'accessRole' => 'member', 'department' => 'AI & Data', 'email' => '', 'currentProject' => 'Unassigned', 'status' => 'available'],
    ];
}

function rvit_extract_skill_names(mixed $skills): array
{
    if (!is_array($skills)) {
        return [];
    }
    $out = [];
    foreach ($skills as $entry) {
        $name = is_array($entry)
            ? trim((string)($entry['skill_name'] ?? $entry['name'] ?? ''))
            : trim((string)$entry);
        if ($name !== '' && !in_array($name, $out, true)) {
            $out[] = $name;
        }
    }
    return $out;
}

function rvit_status_crew_to_admin(string $avail): string
{
    return match (strtolower(trim($avail))) {
        'busy', 'in_sprint' => 'in_sprint',
        'partially_available', 'focus_mode' => 'focus_mode',
        'on_leave' => 'on_leave',
        default => 'available',
    };
}

function rvit_status_admin_to_crew(string $status): string
{
    return match (strtolower(trim($status))) {
        'in_sprint', 'busy' => 'busy',
        'focus_mode', 'partially_available' => 'partially_available',
        'on_leave' => 'on_leave',
        default => 'available',
    };
}

function rvit_sync_employee_profile_db(string $rollNumber, array $patch): void
{
    $roll = strtoupper(trim($rollNumber));
    if ($roll === '') {
        return;
    }
    try {
        $pdo = rvit_db();
        $stmt = $pdo->prepare('SELECT * FROM employees WHERE UPPER(employee_code) = ? LIMIT 1');
        $stmt->execute([$roll]);
        $emp = $stmt->fetch();
        if (!$emp) {
            return;
        }
        $empId = (int)$emp['id'];

        $updates = [];
        $params = [];

        $name = trim((string)($patch['name'] ?? $patch['full_name'] ?? ''));
        if ($name !== '') {
            $updates[] = 'full_name = ?';
            $params[] = $name;
        }
        if (array_key_exists('email', $patch) || array_key_exists('official_email', $patch)) {
            $updates[] = 'official_email = ?';
            $params[] = strtolower(trim((string)($patch['email'] ?? $patch['official_email'] ?? '')));
        }
        if (array_key_exists('phone', $patch)) {
            $updates[] = 'phone = ?';
            $params[] = trim((string)$patch['phone']);
        }
        if (array_key_exists('year', $patch) || array_key_exists('academic_year', $patch)) {
            $yr = trim((string)($patch['year'] ?? $patch['academic_year'] ?? ''));
            if ($yr !== '') {
                $updates[] = 'academic_year = ?';
                $params[] = $yr;
            }
        }
        if (array_key_exists('branch', $patch)) {
            $br = trim((string)$patch['branch']);
            if ($br !== '') {
                $updates[] = 'branch = ?';
                $params[] = $br;
            }
        }

        $nextDeptId = $emp['department_id'] ?? null;
        if (array_key_exists('department', $patch)) {
            $deptName = trim((string)$patch['department']);
            if ($deptName !== '') {
                $dStmt = $pdo->prepare('SELECT id FROM departments WHERE LOWER(name) = LOWER(?) LIMIT 1');
                $dStmt->execute([$deptName]);
                $dId = $dStmt->fetchColumn();
                if ($dId) {
                    $nextDeptId = (int)$dId;
                    $updates[] = 'department_id = ?';
                    $params[] = $nextDeptId;
                }
            }
        }

        if (array_key_exists('role', $patch)) {
            $roleTitle = trim((string)$patch['role']);
            if ($roleTitle !== '') {
                $rStmt = $pdo->prepare('SELECT id FROM designations WHERE LOWER(title) = LOWER(?) LIMIT 1');
                $rStmt->execute([$roleTitle]);
                $desigId = $rStmt->fetchColumn();
                if (!$desigId) {
                    $insDesig = $pdo->prepare('INSERT INTO designations (department_id, title, level_rank) VALUES (?, ?, 30)');
                    $insDesig->execute([$nextDeptId ?: null, $roleTitle]);
                    $desigId = (int)$pdo->lastInsertId();
                }
                if ($desigId) {
                    $updates[] = 'designation_id = ?';
                    $params[] = (int)$desigId;
                }
            }
        }

        if (array_key_exists('availabilityStatus', $patch) || array_key_exists('availability_status', $patch) || array_key_exists('status', $patch)) {
            $rawStatus = (string)($patch['availabilityStatus'] ?? $patch['availability_status'] ?? $patch['status'] ?? '');
            if ($rawStatus !== '') {
                $updates[] = 'availability_status = ?';
                $params[] = rvit_status_admin_to_crew($rawStatus);
            }
        }

        if (!empty($updates)) {
            $params[] = $empId;
            $pdo->prepare('UPDATE employees SET ' . implode(', ', $updates) . ' WHERE id = ?')->execute($params);
        }

        if (array_key_exists('email', $patch) || array_key_exists('official_email', $patch)) {
            $nextEmail = strtolower(trim((string)($patch['email'] ?? $patch['official_email'] ?? '')));
            if ($nextEmail !== '' && filter_var($nextEmail, FILTER_VALIDATE_EMAIL)) {
                try {
                    $pdo->prepare('UPDATE employee_accounts SET email = ? WHERE employee_id = ?')
                        ->execute([$nextEmail, $empId]);
                } catch (Throwable) {
                    // Ignore duplicate email conflict on employee_accounts
                }
            }
        }

        $profileKeys = ['bio', 'location', 'githubUrl', 'github_url', 'linkedinUrl', 'linkedin_url', 'portfolioUrl', 'portfolio_url'];
        $hasProfileTouch = false;
        foreach ($profileKeys as $pk) {
            if (array_key_exists($pk, $patch)) {
                $hasProfileTouch = true;
                break;
            }
        }
        if ($hasProfileTouch) {
            $curStmt = $pdo->prepare('SELECT * FROM employee_profiles WHERE employee_id = ? LIMIT 1');
            $curStmt->execute([$empId]);
            $curP = $curStmt->fetch() ?: [];
            $bio = array_key_exists('bio', $patch) ? trim((string)$patch['bio']) : (string)($curP['bio'] ?? '');
            $loc = array_key_exists('location', $patch) ? trim((string)$patch['location']) : (string)($curP['location'] ?? '');
            $gh = (array_key_exists('githubUrl', $patch) || array_key_exists('github_url', $patch))
                ? trim((string)($patch['githubUrl'] ?? $patch['github_url'] ?? ''))
                : (string)($curP['github_url'] ?? '');
            $li = (array_key_exists('linkedinUrl', $patch) || array_key_exists('linkedin_url', $patch))
                ? trim((string)($patch['linkedinUrl'] ?? $patch['linkedin_url'] ?? ''))
                : (string)($curP['linkedin_url'] ?? '');
            $pf = (array_key_exists('portfolioUrl', $patch) || array_key_exists('portfolio_url', $patch))
                ? trim((string)($patch['portfolioUrl'] ?? $patch['portfolio_url'] ?? ''))
                : (string)($curP['portfolio_url'] ?? '');
            $pdo->prepare(
                'INSERT INTO employee_profiles (employee_id, bio, location, github_url, linkedin_url, portfolio_url)
                 VALUES (?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                   bio = VALUES(bio), location = VALUES(location),
                   github_url = VALUES(github_url), linkedin_url = VALUES(linkedin_url), portfolio_url = VALUES(portfolio_url)'
            )->execute([$empId, $bio, $loc, $gh, $li, $pf]);
        }

        if (array_key_exists('skills', $patch) && is_array($patch['skills'])) {
            rvit_people_sync_skills($pdo, $empId, rvit_extract_skill_names($patch['skills']));
        }
    } catch (Throwable $e) {
        // Keep JSON persistence operational even if DB sync hits a transient constraint.
    }
}

function rvit_is_real_project_name(string $name): bool
{
    $clean = strtolower(trim($name));
    return $clean !== '' && !in_array($clean, ['unassigned', 'available', 'available — bench', 'available - bench', 'free', 'none'], true);
}

function rvit_release_deleted_project_from_crew_ops(array $projectTitles): void
{
    $targets = array_values(array_unique(array_filter(array_map(
        static fn($t) => strtolower(trim((string)$t)),
        $projectTitles
    ))));
    if (empty($targets)) {
        return;
    }
    ensure_storage();
    $ops = rvit_load_crew_ops();
    $changed = false;

    if (!empty($ops['teams']) && is_array($ops['teams'])) {
        foreach ($ops['teams'] as $idx => $t) {
            $pName = strtolower(trim((string)($t['projectName'] ?? '')));
            if ($pName !== '' && in_array($pName, $targets, true)) {
                $ops['teams'][$idx]['projectName'] = '';
                $ops['teams'][$idx]['status'] = 'available';
                $changed = true;
            }
        }
    }

    if (!empty($ops['projects']) && is_array($ops['projects'])) {
        foreach ($ops['projects'] as $roll => $proj) {
            $pName = strtolower(trim((string)$proj));
            if ($pName !== '' && in_array($pName, $targets, true)) {
                $ops['projects'][$roll] = 'Unassigned';
                $changed = true;
            }
        }
    }

    if (!empty($ops['soloProjects']) && is_array($ops['soloProjects'])) {
        foreach ($ops['soloProjects'] as $roll => $list) {
            if (!is_array($list)) continue;
            $filtered = array_values(array_filter(
                $list,
                static fn($sp) => !in_array(strtolower(trim((string)$sp)), $targets, true)
            ));
            if (count($filtered) !== count($list)) {
                $ops['soloProjects'][$roll] = $filtered;
                $alloc = rvit_crew_member_allocations($ops, (string)$roll);
                $ops['workModes'][(string)$roll] = $alloc['workMode'];
                $changed = true;
            }
        }
    }

    if ($changed) {
        rvit_save_crew_ops($ops);
    }
}

function rvit_crew_member_allocations(array $ops, string $roll, array $dbProjects = []): array
{
    $rollUpper = strtoupper(trim($roll));
    $teams = is_array($ops['teams'] ?? null) ? $ops['teams'] : [];
    $myTeams = array_values(array_filter($teams, static function ($t) use ($rollUpper): bool {
        return strtoupper((string)($t['leaderRollNumber'] ?? '')) === $rollUpper
            || in_array($rollUpper, array_map('strtoupper', (array)($t['memberRollNumbers'] ?? [])), true);
    }));

    $teamProjects = [];
    foreach ($myTeams as $t) {
        $tp = trim((string)($t['projectName'] ?? ''));
        if (rvit_is_real_project_name($tp) && !in_array($tp, $teamProjects, true)) {
            $teamProjects[] = $tp;
        }
    }

    $soloProjects = [];
    $rawSolo = $ops['soloProjects'][$rollUpper] ?? [];
    if (is_string($rawSolo)) {
        $rawSolo = [$rawSolo];
    }
    if (is_array($rawSolo)) {
        foreach ($rawSolo as $sp) {
            $clean = trim((string)$sp);
            if (rvit_is_real_project_name($clean) && !in_array($clean, $soloProjects, true)) {
                $soloProjects[] = $clean;
            }
        }
    }
    foreach ($dbProjects as $dp) {
        $title = trim((string)(is_array($dp) ? ($dp['title'] ?? $dp['name'] ?? '') : ''));
        if (rvit_is_real_project_name($title) && !in_array($title, $soloProjects, true)) {
            $soloProjects[] = $title;
        }
    }
    $storedMode = (string)($ops['workModes'][$rollUpper] ?? '');
    $legacyProj = trim((string)($ops['projects'][$rollUpper] ?? ''));
    if ($storedMode === 'solo' && rvit_is_real_project_name($legacyProj) && !in_array($legacyProj, $soloProjects, true)) {
        $soloProjects[] = $legacyProj;
    }

    $hasTeams = count($myTeams) > 0;
    $hasSolo = count($soloProjects) > 0;
    if ($hasTeams && $hasSolo) {
        $workMode = 'both';
    } elseif ($storedMode === 'both') {
        $workMode = 'both';
    } elseif ($hasSolo || $storedMode === 'solo') {
        $workMode = 'solo';
    } else {
        $workMode = 'team';
    }

    return [
        'teams' => $myTeams,
        'teamProjects' => $teamProjects,
        'soloProjects' => $soloProjects,
        'workMode' => $workMode,
    ];
}

function rvit_can_access_channel(string $channelId, string $role, string $rollUpper, array $ops): bool
{
    if ($channelId === 'admins-only') {
        return in_array($role, ['super_admin', 'admin'], true);
    }
    if (str_starts_with($channelId, 'team:')) {
        if (in_array($role, ['super_admin', 'admin'], true)) {
            return true;
        }
        $targetTeamId = substr($channelId, 5);
        foreach ((array)($ops['teams'] ?? []) as $t) {
            if ((string)($t['id'] ?? '') === $targetTeamId) {
                return strtoupper((string)($t['leaderRollNumber'] ?? '')) === $rollUpper
                    || in_array($rollUpper, array_map('strtoupper', (array)($t['memberRollNumbers'] ?? [])), true);
            }
        }
        return false;
    }
    return true;
}

function rvit_is_team_position_label(string $role): bool
{
    $clean = trim($role);
    if ($clean === '') return false;
    return (bool)preg_match('/^team\s+(leader|member)(\s*·.*)?$/i', $clean);
}

function rvit_merged_team_roster(array $ops, ?string $today = null): array
{
    $todayDate = $today ?: gmdate('Y-m-d');
    $removed = array_map(static fn($r) => strtoupper(trim((string)$r)), (array)($ops['removedMembers'] ?? []));
    $removed = array_values(array_diff($removed, ['RVIT-STAFF-001']));
    $byRoll = [];

    foreach (rvit_default_team_roster() as $item) {
        $roll = strtoupper((string)$item['rollNumber']);
        $byRoll[$roll] = $item;
    }

    $dir = rvit_people_list_directory([], null);
    foreach ($dir as $m) {
        $roll = strtoupper((string)($m['employee_code'] ?? ''));
        if ($roll === '') continue;
        $prev = $byRoll[$roll] ?? [];
        $mysqlSkills = rvit_extract_skill_names($m['skills'] ?? []);
        $byRoll[$roll] = array_merge($prev, [
            'id' => (string)($m['id'] ?? $prev['id'] ?? ('tm-' . $roll)),
            'name' => (string)(($m['full_name'] ?? '') !== '' ? $m['full_name'] : ($prev['name'] ?? '')),
            'rollNumber' => $roll,
            'year' => (string)(($m['academic_year'] ?? '') !== '' ? $m['academic_year'] : ($prev['year'] ?? '3rd Year')),
            'branch' => (string)(($m['branch'] ?? '') !== '' ? $m['branch'] : ($prev['branch'] ?? 'CSE')),
            'role' => (string)(($m['designation_title'] ?? '') !== '' ? $m['designation_title'] : ($prev['role'] ?? 'Team Member')),
            'department' => (string)(($m['department_name'] ?? '') !== '' ? $m['department_name'] : ($prev['department'] ?? 'Engineering')),
            'email' => (string)(($m['official_email'] ?? '') !== '' ? $m['official_email'] : ($prev['email'] ?? '')),
            'phone' => (string)(($m['phone'] ?? '') !== '' ? $m['phone'] : ($prev['phone'] ?? '')),
            'location' => (string)(($m['location'] ?? '') !== '' ? $m['location'] : ($prev['location'] ?? 'Guntur, AP')),
            'bio' => (string)(($m['bio'] ?? '') !== '' ? $m['bio'] : ($prev['bio'] ?? '')),
            'githubUrl' => (string)(($m['github_url'] ?? '') !== '' ? $m['github_url'] : ($prev['githubUrl'] ?? '')),
            'linkedinUrl' => (string)(($m['linkedin_url'] ?? '') !== '' ? $m['linkedin_url'] : ($prev['linkedinUrl'] ?? '')),
            'portfolioUrl' => (string)(($m['portfolio_url'] ?? '') !== '' ? $m['portfolio_url'] : ($prev['portfolioUrl'] ?? '')),
            'skills' => !empty($mysqlSkills) ? $mysqlSkills : rvit_extract_skill_names($prev['skills'] ?? []),
            'status' => rvit_status_crew_to_admin((string)($m['availability_status'] ?? ($prev['status'] ?? 'available'))),
            'currentProject' => (string)(($m['assigned_team'] ?? '') !== '' ? $m['assigned_team'] : ($prev['currentProject'] ?? 'Unassigned')),
        ]);
    }

    $profiles = is_array($ops['directoryProfiles'] ?? null) ? $ops['directoryProfiles'] : [];
    foreach ($profiles as $k => $p) {
        if (!is_array($p)) continue;
        $roll = strtoupper(trim((string)($p['rollNumber'] ?? $k)));
        if ($roll === '') continue;
        $isSynced = !empty($p['syncedAt']);
        $normalizedProfile = [];
        foreach ($p as $fieldKey => $fieldVal) {
            if ($fieldKey === 'skills') {
                $extracted = rvit_extract_skill_names($fieldVal);
                if ($isSynced || !empty($extracted)) {
                    $normalizedProfile['skills'] = $extracted;
                }
                continue;
            }
            if (!$isSynced && is_string($fieldVal) && trim($fieldVal) === '' && isset($byRoll[$roll][$fieldKey]) && trim((string)$byRoll[$roll][$fieldKey]) !== '') {
                continue;
            }
            $normalizedProfile[$fieldKey] = $fieldVal;
        }
        $byRoll[$roll] = array_merge($byRoll[$roll] ?? [], $normalizedProfile, ['rollNumber' => $roll]);
    }

    $crmRolls = array_values(array_unique(array_map(
        static fn($r) => strtoupper(trim((string)$r)),
        (array)($ops['crmMembers'] ?? [])
    )));
    $out = [];
    foreach ($byRoll as $roll => $rec) {
        if (in_array($roll, $removed, true)) continue;
        $att = $ops['attendance'][$todayDate . ':' . $roll] ?? ['rollNumber' => $roll, 'date' => $todayDate, 'status' => 'absent'];
        $defaultAccess = (string)($rec['accessRole'] ?? 'member');
        $resolvedAccess = $roll === 'RVIT-STAFF-001'
            ? 'super_admin'
            : (string)($ops['roles'][$roll] ?? $defaultAccess);
        $isCrmMember = in_array($roll, $crmRolls, true) || $resolvedAccess === 'crm';
        if ($resolvedAccess === 'crm') {
            $resolvedAccess = $defaultAccess !== 'crm' ? $defaultAccess : 'member';
        }
        $adminStatus = rvit_status_crew_to_admin((string)($rec['status'] ?? 'available'));
        $alloc = rvit_crew_member_allocations($ops, $roll);
        $combinedProjects = array_values(array_unique(array_merge($alloc['teamProjects'], $alloc['soloProjects'])));
        $displayProject = !empty($combinedProjects)
            ? implode(', ', $combinedProjects)
            : (string)($ops['projects'][$roll] ?? $rec['currentProject'] ?? 'Unassigned');
        $out[] = array_merge($rec, [
            'id' => (string)($rec['id'] ?? ('tm-' . $roll)),
            'name' => (string)($rec['name'] ?? ''),
            'rollNumber' => $roll,
            'year' => (string)($rec['year'] ?? '3rd Year'),
            'branch' => (string)($rec['branch'] ?? 'CSE'),
            'role' => (string)($rec['role'] ?? 'Team Member'),
            'department' => (string)($rec['department'] ?? 'Engineering'),
            'email' => (string)($rec['email'] ?? ''),
            'phone' => (string)($rec['phone'] ?? ''),
            'location' => (string)($rec['location'] ?? 'Guntur, AP'),
            'bio' => (string)($rec['bio'] ?? ''),
            'githubUrl' => (string)($rec['githubUrl'] ?? ''),
            'linkedinUrl' => (string)($rec['linkedinUrl'] ?? ''),
            'portfolioUrl' => (string)($rec['portfolioUrl'] ?? ''),
            'skills' => rvit_extract_skill_names($rec['skills'] ?? []),
            'accessRole' => $resolvedAccess,
            'isCrm' => $isCrmMember,
            'isMainSuperAdmin' => $roll === 'RVIT-STAFF-001',
            'workMode' => $alloc['workMode'],
            'soloProjects' => $alloc['soloProjects'],
            'currentProject' => $displayProject,
            'status' => $adminStatus,
            'availabilityStatus' => rvit_status_admin_to_crew($adminStatus),
            'attendance' => $att,
        ]);
    }
    return $out;
}

function rvit_v2_extract_bearer(): string
{
    $auth = (string)($_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
    if ($auth === '' && function_exists('apache_request_headers')) {
        $hdrs = apache_request_headers();
        if (is_array($hdrs)) {
            foreach ($hdrs as $k => $v) {
                if (strtolower((string)$k) === 'authorization') {
                    $auth = (string)$v;
                    break;
                }
            }
        }
    }
    if (preg_match('/^Bearer\s+(.+)$/i', trim($auth), $m)) {
        return trim($m[1]);
    }
    return '';
}

function rvit_v2_crew_admin_user(?string $token = null, ?bool &$viaCookie = null): ?array
{
    $viaCookie = false;
    $crew = rvit_crew_current_user();
    if ($crew === null) {
        return null;
    }

    $sessionToken = (string)($_SESSION['rvit_crew_session_token'] ?? '');
    if ($sessionToken === '' || ($token !== null && $token !== '' && !hash_equals($sessionToken, $token))) {
        return null;
    }

    $rollNumber = strtoupper(trim((string)($crew['employee_code'] ?? '')));
    $ops = rvit_load_crew_ops();
    $removedRolls = array_map('strtoupper', array_map('strval', (array)($ops['removedMembers'] ?? [])));
    if (in_array($rollNumber, $removedRolls, true)) {
        return null;
    }
    if ($rollNumber === 'RVIT-STAFF-001') {
        $accessRole = 'super_admin';
    } elseif (isset($ops['roles'][$rollNumber])) {
        $accessRole = (string)$ops['roles'][$rollNumber];
    } elseif (is_array($ops['directoryProfiles'][$rollNumber] ?? null) && !empty($ops['directoryProfiles'][$rollNumber]['accessRole'])) {
        $accessRole = (string)$ops['directoryProfiles'][$rollNumber]['accessRole'];
    } else {
        $accessRole = 'member';
        foreach (rvit_default_team_roster() as $member) {
            if (strtoupper((string)($member['rollNumber'] ?? '')) === $rollNumber) {
                $accessRole = (string)($member['accessRole'] ?? 'member');
                break;
            }
        }
    }
    $role = rvit_admin_role_for_crew_access($accessRole);
    if ($role === null) {
        return null;
    }

    $viaCookie = $token === null || $token === '';
    $crmRolls = array_map('strtoupper', array_map('strval', (array)($ops['crmMembers'] ?? [])));
    $isCrmMember = in_array($rollNumber, $crmRolls, true) || $accessRole === 'crm';
    $user = [
        'id' => null,
        'full_name' => (string)($crew['full_name'] ?? $rollNumber),
        'email' => (string)($crew['email'] ?? ''),
        'role' => $role,
        'role_label' => rvit_role_label($role),
        'permissions' => rvit_user_permissions(['role' => $role, 'is_crm' => $isCrmMember]),
        'is_crm' => $isCrmMember,
        'must_change_password' => (bool)($crew['must_change_password'] ?? false),
        'employee_code' => $rollNumber,
        'auth_source' => 'crew_admin',
        'token' => $sessionToken,
    ];
    return $user;
}

function rvit_v2_current_admin(?bool &$viaCookie = null): ?array
{
    $viaCookie = false;
    $token = rvit_v2_extract_bearer();
    if ($token !== '') {
        try {
            $pdo = rvit_db();
            $stmt = $pdo->prepare(
                'SELECT u.id, u.full_name, u.email, u.role, u.is_active, u.must_change_password
                 FROM admin_sessions s
                 INNER JOIN admin_users u ON u.id = s.admin_user_id
                 WHERE s.session_token_hash = ?
                   AND s.revoked_at IS NULL
                   AND s.expires_at > UTC_TIMESTAMP()
                   AND u.is_active = 1
                 LIMIT 1'
            );
            $stmt->execute([hash('sha256', $token)]);
            $row = $stmt->fetch();
            if ($row) {
                return [
                    'id' => (int)$row['id'],
                    'full_name' => (string)$row['full_name'],
                    'email' => (string)$row['email'],
                    'role' => (string)$row['role'],
                    'role_label' => rvit_role_label((string)$row['role']),
                    'permissions' => rvit_user_permissions($row),
                    'must_change_password' => (bool)$row['must_change_password'],
                    'token' => $token,
                ];
            }
        } catch (Throwable) {
            return null;
        }
    }
    $crewUser = rvit_v2_crew_admin_user($token !== '' ? $token : null, $crewViaCookie);
    if ($crewUser !== null) {
        $viaCookie = $crewViaCookie;
        return $crewUser;
    }
    $cookieUser = rvit_auth_current_user();
    if ($cookieUser !== null) {
        $viaCookie = true;
    }
    return $cookieUser;
}

function rvit_v2_require_csrf(): void
{
    $headerToken = (string)($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
    $postToken = (string)($_POST['csrf_token'] ?? '');
    $candidate = $headerToken !== '' ? $headerToken : $postToken;
    if ($candidate === '') {
        $json = rvit_read_json_input();
        $candidate = (string)($json['csrf_token'] ?? '');
    }
    if (!verify_csrf($candidate)) {
        rvit_json_response(['ok' => false, 'error' => 'Invalid or missing CSRF security token.', 'code' => 'CSRF_INVALID'], 403);
    }
}

function rvit_v2_require_admin(?string $permission = null): array
{
    $viaCookie = false;
    $user = rvit_v2_current_admin($viaCookie);
    if ($user === null) {
        rvit_json_response(['ok' => false, 'error' => 'Authentication required.'], 401);
    }
    $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    if ($viaCookie && in_array($method, ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
        rvit_v2_require_csrf();
    }
    if ($permission !== null && !rvit_user_can($user, $permission)) {
        rvit_json_response(['ok' => false, 'error' => 'Insufficient permissions for this action.'], 403);
    }
    return $user;
}

function rvit_v2_format_user(array $u): array
{
    return [
        'id' => (string)$u['id'],
        'fullName' => (string)($u['full_name'] ?? $u['fullName'] ?? 'Admin'),
        'email' => (string)($u['email'] ?? ''),
        'role' => (string)($u['role'] ?? 'developer'),
        'isCrm' => !empty($u['is_crm']) || !empty($u['isCrm']),
        'authMode' => 'password',
    ];
}

function rvit_v2_require_method(string $actual, string ...$allowed): void
{
    if (!in_array($actual, $allowed, true)) {
        rvit_json_response(['ok' => false, 'error' => 'Method not allowed.'], 405);
    }
}

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$apiPath = (string)($_GET['_api_path'] ?? '');
if ($apiPath === '') {
    $uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    $basePrefix = rtrim((string)(defined('APP_BASE_PATH') ? APP_BASE_PATH : ''), '/');
    if ($basePrefix !== '' && str_starts_with($uriPath, $basePrefix)) {
        $uriPath = substr($uriPath, strlen($basePrefix)) ?: '/';
    }
    $apiPath = $uriPath;
}
$path = '/' . trim($apiPath, '/');

try {
    $envCheck = rvit_validate_production_env();
    if (empty($envCheck['ok'])) {
        error_log('[rvit-api] Production environment validation failed: ' . implode(' ', $envCheck['errors']));
        rvit_json_response(['ok' => false, 'error' => 'Service configuration error.', 'code' => 'CONFIG_ERROR'], 503);
    }

    // -------------------------------------------------------------------------
    // 1. Health & Public Read Endpoints
    // -------------------------------------------------------------------------
    if ($path === '/api/rvit/csrf') {
        rvit_v2_require_method($method, 'GET');
        rvit_json_response(['ok' => true, 'csrfToken' => csrf_token()]);
    }

    if ($path === '/api/health') {
        rvit_v2_require_method($method, 'GET');
        $dbOk = rvit_db_try() !== null;
        rvit_json_response([
            'ok' => true,
            'runtime' => 'php-' . PHP_VERSION,
            'database' => $dbOk ? 'connected' : 'unavailable',
            'timestamp' => gmdate('c'),
        ]);
    }

    if ($path === '/api/rvit/social-links') {
        rvit_v2_require_method($method, 'GET');
        $hasDb = (bool)rvit_db_try();
        $links = $hasDb ? rvit_cc_format_social_links(rvit_repo_list_social_links(false)) : [];
        $sys = $hasDb ? rvit_repo_get_system_settings() : [];
        rvit_json_response([
            'ok' => true,
            'links' => $links,
            'seasonalAtmosphere' => $sys['seasonalAtmosphere'] ?? 'auto',
        ]);
    }

    if ($path === '/api/rvit/portfolio') {
        rvit_v2_require_method($method, 'GET');
        $portfolio = rvit_db_try() ? rvit_repo_get_portfolio_public() : [];
        rvit_json_response(['ok' => true, 'portfolio' => $portfolio]);
    }

    if ($path === '/api/rvit/faqs') {
        rvit_v2_require_method($method, 'GET');
        $faqs = rvit_db_try() ? array_map('rvit_cc_format_faq', rvit_repo_list_faqs(true)) : [];
        rvit_json_response(['ok' => true, 'faqs' => $faqs]);
    }

    if ($path === '/api/rvit/vanguard') {
        rvit_v2_require_method($method, 'GET');
        $squad = rvit_db_try() ? rvit_repo_get_vanguard_squad() : null;
        rvit_json_response(['ok' => true, 'squad' => $squad]);
    }

    if ($path === '/api/rvit/talksy/status') {
        rvit_v2_require_method($method, 'GET');
        $cfg = rvit_db_try() ? rvit_cc_format_talksy(rvit_repo_get_talksy_config()) : [];
        $geminiKey = env_val('GEMINI_API_KEY');
        if ($geminiKey === 'MY_GEMINI_API_KEY') {
            $geminiKey = '';
        }
        $openRouterKey = env_val('OPENROUTER_API_KEY');
        $hasKey = ($geminiKey !== '' || $openRouterKey !== '');
        rvit_json_response([
            'ok' => true,
            'configured' => $hasKey,
            'requiredEnvVars' => ['GEMINI_API_KEY', 'OPENROUTER_API_KEY'],
            'isEnabled' => $cfg['isEnabled'] ?? true,
            'availabilityMode' => $cfg['availabilityMode'] ?? 'online',
            'statusMessage' => $cfg['statusMessage'] ?? 'Talksy AI Scoping Desk is Online',
            'acceptNewRequests' => $cfg['acceptNewRequests'] ?? true,
            'welcomePrompt' => $cfg['welcomePrompt'] ?? '',
        ]);
    }

    // -------------------------------------------------------------------------
    // 2. Public Intake & Talksy AI Endpoints
    // -------------------------------------------------------------------------
    if ($path === '/api/contact' || $path === '/api/rvit/contact') {
        rvit_v2_require_method($method, 'POST');
        $rl = rvit_check_rate_limit('contact_' . rvit_client_ip(), 20, 60);
        if (!$rl['allowed']) {
            rvit_json_response(['ok' => false, 'error' => 'Too many requests. Please wait a minute and try again.'], 429);
        }
        $data = rvit_read_json_input();
        if (!empty($data['websiteHoneypot'])) {
            rvit_json_response(['ok' => false, 'error' => 'Spam filter triggered.'], 400);
        }
        $fullName = rvit_clean_text($data['fullName'] ?? '', 120);
        $email = rvit_clean_text($data['email'] ?? '', 190);
        $phone = rvit_clean_text($data['phone'] ?? '', 40);
        $company = rvit_clean_text($data['companyName'] ?? '', 140);
        $service = rvit_clean_text($data['serviceRequired'] ?? 'Custom Software Development', 140);
        $desc = rvit_clean_text($data['projectDescription'] ?? '', 4000);

        $errors = [];
        if (mb_strlen($fullName) < 2) $errors['fullName'] = 'Please enter your full name.';
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Please enter a valid email address.';
        if (mb_strlen($desc) < 10) $errors['projectDescription'] = 'Please share a brief description of your project (at least 10 characters).';
        if ($errors !== []) {
            rvit_json_response(['ok' => false, 'errors' => $errors], 422);
        }

        $created = rvit_repo_create_inquiry([
            'fullName' => $fullName,
            'email' => $email,
            'phone' => $phone,
            'companyName' => $company,
            'serviceRequired' => $service,
            'projectDescription' => $desc,
        ]);
        rvit_json_response([
            'ok' => true,
            'referenceId' => $created['referenceId'],
            'message' => 'Your inquiry has been logged. Our engineering team will respond shortly.',
        ], 201);
    }

    if ($path === '/api/rvit/positions') {
        rvit_v2_require_method($method, 'GET');
        rvit_json_response([
            'ok' => true,
            'positions' => array_map('rvit_cc_format_position', rvit_repo_list_positions(true)),
        ]);
    }

    if ($path === '/api/rvit/buildx/challenges') {
        rvit_v2_require_method($method, 'GET');
        rvit_json_response([
            'ok' => true,
            'challenges' => rvit_repo_list_buildx_challenges(true),
        ]);
    }

    if ($path === '/api/careers' || $path === '/api/rvit/careers') {
        rvit_v2_require_method($method, 'POST');
        $rl = rvit_check_rate_limit('careers_' . rvit_client_ip(), 15, 60);
        if (!$rl['allowed']) {
            rvit_json_response(['ok' => false, 'error' => 'Too many requests. Please wait a minute and try again.'], 429);
        }
        $data = rvit_read_json_input();
        if (!empty($data['websiteHoneypot'])) {
            rvit_json_response(['ok' => false, 'error' => 'Spam filter triggered.'], 400);
        }
        $fullName = rvit_clean_text($data['fullName'] ?? '', 120);
        $email = rvit_clean_text($data['email'] ?? '', 190);
        $phone = rvit_clean_text($data['phone'] ?? '', 40);
        $track = rvit_clean_text($data['track'] ?? '', 140);
        $portfolioUrl = rvit_clean_text($data['portfolioUrl'] ?? '', 255);
        $summary = rvit_clean_text($data['resumeSummary'] ?? '', 4000);

        $errors = [];
        if (mb_strlen($fullName) < 2) $errors['fullName'] = 'Please enter your full name.';
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Please enter a valid email address.';
        if (mb_strlen($summary) < 10) $errors['resumeSummary'] = 'Please share your experience summary (at least 10 characters).';
        if ($errors !== []) {
            rvit_json_response(['ok' => false, 'errors' => $errors], 422);
        }

        $created = rvit_repo_create_career_application([
            'fullName' => $fullName,
            'email' => $email,
            'phone' => $phone,
            'track' => $track,
            'portfolioUrl' => $portfolioUrl,
            'resumeSummary' => $summary,
        ]);
        if (empty($created['ok'])) {
            rvit_json_response([
                'ok' => false,
                'errors' => $created['errors'] ?? [],
                'error' => $created['error'] ?? ($created['errors']['track'] ?? 'Unable to submit application.'),
            ], 422);
        }
        rvit_json_response([
            'ok' => true,
            'referenceId' => $created['referenceId'],
            'message' => 'Application received! Our hiring team will review your profile.',
        ], 201);
    }

    if ($path === '/api/rvit/chat') {
        rvit_v2_require_method($method, 'POST');
        $rl = rvit_check_rate_limit('chat_' . rvit_client_ip(), 45, 60);
        if (!$rl['allowed']) {
            rvit_json_response(['ok' => false, 'error' => 'Rate limit exceeded. Please pause briefly before sending another message.'], 429);
        }

        $data = rvit_read_json_input();
        $pdo = rvit_db_try();
        if ($pdo !== null) {
            $talksy = rvit_repo_get_talksy_config();
            if (($talksy['availability_status'] ?? 'ready') === 'maintenance') {
                rvit_json_response([
                    'ok' => false,
                    'error' => ($talksy['status_notice'] ?? '') ?: 'Talksy AI is currently in maintenance mode.',
                ], 503);
            }
        }
        $message = rvit_clean_text($data['message'] ?? '', 1500);
        if ($message === '') {
            rvit_json_response(['ok' => false, 'error' => 'Message cannot be empty.'], 422);
        }

        $openRouterKey = env_val('OPENROUTER_API_KEY');
        $geminiKey = env_val('GEMINI_API_KEY');
        if ($geminiKey === 'MY_GEMINI_API_KEY') {
            $geminiKey = '';
        }

        $draft = rvit_sanitize_draft(is_array($data['draft'] ?? null) ? $data['draft'] : []);
        $prevDraftSnapshot = $draft;
        $scoped = rvit_scope_turn($message, $draft);
        $reply = $scoped['reply'];
        $updatedDraft = $scoped['draft'];
        $state = is_array($updatedDraft['discoveryState'] ?? null) ? $updatedDraft['discoveryState'] : [];
        $activeStage = (string)($state['stage'] ?? 'GREETING');
        $activeMode = (string)($state['conversationMode'] ?? 'greeting');
        $activeIntent = (string)($state['intent'] ?? mb_strtolower($activeStage));
        $activeLang = (string)($state['preferredLanguage'] ?? 'en');
        $teluguStyle = (string)($state['teluguStyle'] ?? 'script');
        $categoryLocked = !empty($state['categoryLocked']);
        $leadStep = (string)($state['leadStep'] ?? 'none');
        $engineMode = 'heuristic';

        $history = [];
        if (is_array($data['history'] ?? null)) {
            foreach (array_slice($data['history'], -10) as $turn) {
                if (is_array($turn) && !empty($turn['content'])) {
                    $role = (($turn['role'] ?? 'user') === 'assistant') ? 'assistant' : 'user';
                    $history[] = ['role' => $role, 'content' => rvit_clean_text($turn['content'], 800)];
                }
            }
        }

        $liveLlmEnabled = env_val('TALKSY_LIVE_LLM', '1') !== '0';
        $cooldownFile = STORAGE_DIR . '/llm_cooldown.txt';
        $llmInCooldown = is_file($cooldownFile) && ((int)@file_get_contents($cooldownFile) > time());
        $preserveDeterministicReply = $activeStage === 'LEAD_CAPTURE'
            || $activeStage === 'ENQUIRY_SUBMISSION'
            || $activeStage === 'COMPLETED'
            || $activeMode === 'advisory'
            || in_array($activeIntent, [
                'greeting',
                'advisory_entry',
                'repair',
                'language_preference',
                'project_scoping_start',
                'invalid_email',
                'invalid_phone',
                'invalid_name',
                'confirm_email_typo',
                'rectify_email',
                'rectify_phone',
                'rectify_name',
                'rectify_org',
                'business_advice',
                'budget_concern',
                'pricing_inquiry',
                'exploring',
                'technical_question',
                'service_comparison',
                'competitor_comparison',
                'customer_uncertainty',
                'contact_refusal',
                'project_change',
            ], true);

        if ($liveLlmEnabled && !$llmInCooldown && !$scoped['guardrailTriggered'] && !$preserveDeterministicReply && function_exists('curl_init') && ($openRouterKey !== '' || $geminiKey !== '')) {
            $teluguRule = $teluguStyle === 'transliteration'
                ? 'Visitor requested transliteration (Tenglish), so reply in respectful Telugu in English letters (Meeru, Meeku, Cheppagalara).'
                : 'DEFAULT TELUGU RULE: When preferredLanguage=te, respond in natural, grammatically fluent TELUGU SCRIPT (తెలుగు లిపి) with respectful forms (మీరు, మీకు, మీ, అండి, గారు, చెప్పగలరా?, కావాలనుకుంటున్నారా?). Never default to Tenglish unless requested.';

            $leadStageNote = $activeStage === 'LEAD_CAPTURE'
                ? match ($leadStep) {
                    'full_name'     => 'Ask ONLY for Full Name right now. Do NOT ask for business name, phone, or email yet.',
                    'business_name' => 'Full name is captured. Ask ONLY for Business or Company Name (or "Personal Project") right now. Do NOT ask for phone or email yet.',
                    'phone'         => 'Name and business are captured. Ask ONLY for Phone Number right now. Do NOT ask for email yet.',
                    default         => 'Name, business, and phone are captured. Ask ONLY for Email Address right now.',
                }
                : '';

            $systemPrompt = "You are Talksy AI (never say RVIT AI), RVITians' intelligent, deeply respectful project guide.\n"
                . "PERMANENT RESPECT POLICY (NON-NEGOTIABLE):\n"
                . "- ALWAYS speak with dignity and respect. NEVER use 'bro', 'dude', 'రా', 'బే', 'నువ్వు', 'నీకు', 'చెప్పు', 'ఏం చేస్తున్నాం మనం?', or 'మా మజా'.\n"
                . "- {$teluguRule}\n"
                . "- Keep preferredLanguage='{$activeLang}' across turns unless user explicitly switches languages.\n"
                . "- Directly acknowledge what the user just wrote, echo any newly captured details so they can double-check them, and invite correction if anything is inaccurate.\n"
                . "- NEVER guarantee business growth, customers, sales, profit, or ROI. Always explain both benefits and risks honestly.\n"
                . "- NEVER treat ordinary words, respect demands, or banter ('Maryada', 'Cooking', 'That\'s good', 'Next', 'Requirements confirmed', 'Pandla vyaparam', 'Ra tammudu') as clientName or organization.\n"
                . "- Current Workflow Stage: {$activeStage}. " . ($leadStageNote !== '' ? $leadStageNote . ' ' : '')
                . (($activeStage === 'GREETING' || $activeStage === 'PROJECT_DISCOVERY') ? "Do NOT ask for the user's name yet and do NOT assume a project type until the user tells you what they want to build. " : '')
                . ($categoryLocked ? "Category LOCKED to '" . $updatedDraft['recommendedService'] . "' — NEVER switch to AI & Machine Learning or unrelated services.\n" : "\n")
                . "Known draft: clientName=" . $updatedDraft['clientName']
                . ", organization=" . $updatedDraft['organization']
                . ", service=" . ($updatedDraft['projectType'] !== '' ? $updatedDraft['recommendedService'] : '(not selected yet)')
                . ", purpose=" . (string)($state['projectPurpose'] ?? '')
                . ", projectGoal=" . $updatedDraft['projectGoal']
                . ", email=" . $updatedDraft['email']
                . ", phone=" . $updatedDraft['phone']
                . ", features=" . implode(', ', $updatedDraft['features']);

            if ($openRouterKey !== '') {
                $msgs = [['role' => 'system', 'content' => $systemPrompt . ' Reply in 1-3 clear, respectful sentences.']];
                foreach ($history as $h) {
                    $msgs[] = $h;
                }
                $msgs[] = ['role' => 'user', 'content' => $message];
                $ch = curl_init('https://openrouter.ai/api/v1/chat/completions');
                if ($ch !== false) {
                    curl_setopt_array($ch, [
                        CURLOPT_RETURNTRANSFER => true,
                        CURLOPT_POST => true,
                        CURLOPT_CONNECTTIMEOUT_MS => 2000,
                        CURLOPT_TIMEOUT_MS => 7000,
                        CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'Authorization: Bearer ' . $openRouterKey],
                        CURLOPT_POSTFIELDS => json_encode([
                            'model' => env_val('OPENROUTER_MODEL', 'openai/gpt-4o-mini'),
                            'messages' => $msgs,
                        ]),
                    ]);
                    $rawResp = curl_exec($ch);
                    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
                    curl_close($ch);
                    if ($status >= 200 && $status < 300 && is_string($rawResp)) {
                        $decoded = json_decode($rawResp, true);
                        $cleaned = rvit_clean_assistant_reply($decoded['choices'][0]['message']['content'] ?? null);
                        if ($cleaned !== null) {
                            $reply = $cleaned;
                            $engineMode = 'gemini';
                            $candidateReply = rvit_enforce_respectful_reply($cleaned, $activeLang);
                            if (!($activeLang === 'te' && $teluguStyle === 'script' && !preg_match('/[\x{0C00}-\x{0C7F}]/u', $candidateReply))) {
                                $reply = $candidateReply;
                                $engineMode = 'gemini';
                            }
                        }
                    } else {
                        ensure_storage();
                        @file_put_contents($cooldownFile, (string)(time() + 15));
                    }
                }
            } elseif ($geminiKey !== '') {
                $jsonInstruction = $systemPrompt . "\n\nRespond ONLY with valid JSON matching this schema:\n"
                    . '{"reply":"string (1-3 respectful sentences strictly within stage ' . $activeStage . ')","clientName":"string or empty","organization":"string or empty","email":"string or empty","phone":"string or empty","projectType":"string or empty","recommendedService":"string or empty","projectGoal":"string or empty","featuresToAdd":["string"],"featuresToRemove":["string"]}';
                $contents = [];
                foreach ($history as $h) {
                    $contents[] = ['role' => $h['role'] === 'assistant' ? 'model' : 'user', 'parts' => [['text' => $h['content']]]];
                }
                $contents[] = ['role' => 'user', 'parts' => [['text' => "Latest message (Stage {$activeStage}, Lang {$activeLang}): " . $message]]];

                $primaryGeminiModel = env_val('GEMINI_MODEL', 'gemini-3-flash-preview');
                $candidateModels = array_values(array_unique([
                    $primaryGeminiModel,
                    'gemini-3-flash-preview',
                    'gemini-flash-lite-latest',
                    'gemini-3.5-flash',
                ]));

                $rawResp = false;
                $status = 0;
                foreach ($candidateModels as $geminiModel) {
                    $ch = curl_init('https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($geminiModel) . ':generateContent?key=' . rawurlencode($geminiKey));
                    if ($ch === false) {
                        continue;
                    }
                    $genConfig = [
                        'responseMimeType' => 'application/json',
                        'temperature' => 0.35,
                    ];
                    if (str_contains($geminiModel, 'gemini-3')) {
                        $genConfig['thinkingConfig'] = ['thinkingBudget' => 0];
                    }
                    curl_setopt_array($ch, [
                        CURLOPT_RETURNTRANSFER => true,
                        CURLOPT_POST => true,
                        CURLOPT_CONNECTTIMEOUT_MS => 2000,
                        CURLOPT_TIMEOUT_MS => 7000,
                        CURLOPT_TIMEOUT_MS => 8000,
                        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
                        CURLOPT_POSTFIELDS => json_encode([
                            'systemInstruction' => ['parts' => [['text' => $jsonInstruction]]],
                            'contents' => $contents,
                            'generationConfig' => [
                                'responseMimeType' => 'application/json',
                                'temperature' => 0.4,
                            ],
                            'generationConfig' => $genConfig,
                        ]),
                    ]);
                    $rawResp = curl_exec($ch);
                    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
                    curl_close($ch);
                    if ($status >= 200 && $status < 300 && is_string($rawResp)) {
                        break;
                    }
                }

                if ($status >= 200 && $status < 300 && is_string($rawResp)) {
                    $decoded = json_decode($rawResp, true);
                    $rawJsonText = (string)($decoded['candidates'][0]['content']['parts'][0]['text'] ?? '');
                    $parsedAi = json_decode($rawJsonText, true);
                    if (is_array($parsedAi)) {
                        $cleaned = rvit_clean_assistant_reply($parsedAi['reply'] ?? null);
                        if ($cleaned !== null) {
                            $candidateReply = rvit_enforce_respectful_reply($cleaned, $activeLang);
                            $missingTeScript = ($activeLang === 'te' && $teluguStyle === 'script' && !preg_match('/[\x{0C00}-\x{0C7F}]/u', $candidateReply));
                            $hasSlang = (bool)preg_match('/(\bbro\b|\bdude\b|\bరా\b|\bబే\b|నువ్వు|నీకు|చెప్పు)/iu', $candidateReply);
                            $violatesLeadOrder = false;
                            if ($activeStage === 'LEAD_CAPTURE') {
                                if ($leadStep === 'full_name' && preg_match('/\b(email|e-mail|phone|mobile|business\s+name)\b|ఇమెయిల్|ఫోన్/i', $candidateReply)) {
                                    $violatesLeadOrder = true;
                                } elseif ($leadStep === 'business_name' && preg_match('/\b(email|e-mail|phone|mobile)\b|ఇమెయిల్|ఫోన్|పూర్తి పేరు/i', $candidateReply)) {
                                    $violatesLeadOrder = true;
                                } elseif ($leadStep === 'phone' && preg_match('/\b(email|e-mail)\b|ఇమెయిల్/i', $candidateReply) && !preg_match('/\b(phone|mobile|number)\b|ఫోన్|నంబర్/i', $candidateReply)) {
                                    $violatesLeadOrder = true;
                                }
                            }
                            if (!$missingTeScript && !$hasSlang && !$violatesLeadOrder) {
                                $reply = $candidateReply;
                            }
                            $engineMode = 'gemini';
                        }
                        if (!empty($parsedAi['clientName']) && is_string($parsedAi['clientName']) && $updatedDraft['clientName'] === '') {
                            $aiName = rvit_clean_text($parsedAi['clientName'], 80);
                            if ($aiName !== '' && preg_match('/^[A-Za-z\s.\'-]{2,60}$/', $aiName) && !preg_match('/\b(hru|hr|hw|wyd|wbu|nm|sup|lol|omg|idk|thx|ty|ok|kk|hmm|test|none|tammudu|ra|bro|how|what|why|healthcare|fintech|education|chestanu|chesanu|anali|kavali|unnay|clothing|telugu|hindi|kaadu|avunu|maryada|mariyada|respectful|respectfully|cooking|pandla|vyaparam|kosam|next|confirmed|requirements|thats)\b/i', $aiName)) {
                                $updatedDraft['clientName'] = $aiName;
                            }
                        }
                        if (!empty($parsedAi['organization']) && is_string($parsedAi['organization']) && $updatedDraft['organization'] === '') {
                            $aiOrg = rvit_clean_text($parsedAi['organization'], 80);
                            if ($aiOrg !== '' && !preg_match('/^\d+$/', $aiOrg) && !preg_match('/^(?:maryada|mariyada|cooking|next|confirmed|requirements confirmed|pandla vyaparam)$/i', $aiOrg)) {
                                $updatedDraft['organization'] = $aiOrg;
                            }
                        }
                        if (!empty($parsedAi['email']) && is_string($parsedAi['email']) && filter_var($parsedAi['email'], FILTER_VALIDATE_EMAIL)) {
                            $updatedDraft['email'] = rvit_clean_text($parsedAi['email'], 190);
                        }
                        if (!empty($parsedAi['phone']) && is_string($parsedAi['phone'])) {
                            $aiPhoneClean = rvit_clean_text($parsedAi['phone'], 40);
                            $aiPhoneDigits = (string)preg_replace('/\D/', '', $aiPhoneClean);
                            if (strlen($aiPhoneDigits) >= 7 && strlen($aiPhoneDigits) <= 15 && !preg_match('/^(\d)\1{6,}$/', $aiPhoneDigits) && !preg_match('/^(?:19|20)\d{2}\s*[-–\/]\s*(?:19|20)\d{2}$/', $aiPhoneClean)) {
                                $updatedDraft['phone'] = $aiPhoneClean;
                            }
                        }
                        if (!$categoryLocked) {
                            if (!empty($parsedAi['projectType']) && is_string($parsedAi['projectType'])) {
                                $updatedDraft['projectType'] = rvit_clean_text($parsedAi['projectType'], 120);
                            }
                        }
                        if (!empty($parsedAi['projectGoal']) && is_string($parsedAi['projectGoal']) && $updatedDraft['projectGoal'] === '') {
                            $updatedDraft['projectGoal'] = rvit_clean_text($parsedAi['projectGoal'], 500);
                        }
                        if (!empty($parsedAi['featuresToRemove']) && is_array($parsedAi['featuresToRemove'])) {
                            $rmLower = array_map(fn($x) => mb_strtolower((string)$x), $parsedAi['featuresToRemove']);
                            $updatedDraft['features'] = array_values(array_filter(
                                $updatedDraft['features'],
                                fn($f) => !in_array(mb_strtolower((string)$f), $rmLower, true)
                            ));
                        }
                        if (!empty($parsedAi['featuresToAdd']) && is_array($parsedAi['featuresToAdd'])) {
                            foreach ($parsedAi['featuresToAdd'] as $feat) {
                                $cleanFeat = rvit_clean_text((string)$feat, 80);
                                if ($cleanFeat !== '' && !in_array($cleanFeat, $updatedDraft['features'], true)) {
                                    $updatedDraft['features'][] = $cleanFeat;
                                }
                            }
                        }
                    } else {
                        $cleaned = rvit_clean_assistant_reply($rawJsonText);
                        if ($cleaned !== null) {
                            $candidateReply = rvit_enforce_respectful_reply($cleaned, $activeLang);
                            if (!($activeLang === 'te' && $teluguStyle === 'script' && !preg_match('/[\x{0C00}-\x{0C7F}]/u', $candidateReply))) {
                                $reply = $candidateReply;
                            }
                            $engineMode = 'gemini';
                        }
                    }
                } else {
                    ensure_storage();
                    @file_put_contents($cooldownFile, (string)(time() + 15));
                }
            }
        }

        // Sync leadStep after AI merge so UI & next turn stay accurate
        $newLeadStep = rvit_get_lead_capture_step($updatedDraft);
        if (is_array($updatedDraft['discoveryState'] ?? null)) {
            $updatedDraft['discoveryState']['leadStep'] = $newLeadStep;
            $updatedDraft['discoveryState']['askedForName'] = (($updatedDraft['discoveryState']['stage'] ?? '') === 'LEAD_CAPTURE' && $newLeadStep === 'full_name');
            if ($activeStage === 'LEAD_CAPTURE' && $newLeadStep === 'done') {
                $updatedDraft['discoveryState']['stage'] = 'ENQUIRY_SUBMISSION';
                $updatedDraft['discoveryState']['readyToConfirmEnquiry'] = true;
            }
        }

        $phoneDeclinedNow = !empty($updatedDraft['discoveryState']['phoneDeclined']);
        $readyToSubmit = $updatedDraft['clientName'] !== ''
            && $updatedDraft['projectGoal'] !== ''
            && $updatedDraft['email'] !== ''
            && ($updatedDraft['phone'] !== '' || $phoneDeclinedNow);

        $fieldUpdates = [];
        foreach (['clientName', 'organization', 'email', 'phone', 'projectType', 'recommendedService', 'projectGoal', 'timeline', 'budgetRange'] as $fk) {
            if (($updatedDraft[$fk] ?? '') !== ($prevDraftSnapshot[$fk] ?? '')) {
                $fieldUpdates[$fk] = $updatedDraft[$fk];
            }
        }
        if (($updatedDraft['features'] ?? []) !== ($prevDraftSnapshot['features'] ?? [])) {
            $fieldUpdates['features'] = $updatedDraft['features'];
        }

        rvit_json_response([
            'ok' => true,
            'success' => true,
            'reply' => $reply,
            'intent' => $activeIntent,
            'field_updates' => $fieldUpdates,
            'project_state' => $updatedDraft['discoveryState'] ?? [],
            'draft' => $updatedDraft,
            'readyToSubmit' => $readyToSubmit,
            'guardrailTriggered' => $scoped['guardrailTriggered'],
            'suggestedReplies' => $scoped['suggestedReplies'] ?? [],
            'engineMode' => $engineMode,
            'aiConfigured' => ($openRouterKey !== '' || $geminiKey !== ''),
        ]);
    }

    if ($path === '/api/rvit/submit') {
        rvit_v2_require_method($method, 'POST');
        $rl = rvit_check_rate_limit('submit_' . rvit_client_ip(), 15, 60);
        if (!$rl['allowed']) {
            rvit_json_response(['ok' => false, 'error' => 'Too many submissions. Please wait briefly.'], 429);
        }
        $data = rvit_read_json_input();
        $draft = rvit_sanitize_draft(is_array($data['draft'] ?? null) ? $data['draft'] : []);
        $validation = rvit_validate_submission($draft);
        if (!$validation['valid']) {
            rvit_json_response(['ok' => false, 'errors' => $validation['errors'], 'error' => 'Please complete all required project brief fields.'], 422);
        }
        $created = rvit_repo_create_project_request($validation['draft']);
        if (empty($created['ok'])) {
            rvit_json_response(['ok' => false, 'errors' => $created['errors'] ?? [], 'error' => $created['error'] ?? 'Submission failed.'], 422);
        }
        rvit_json_response([
            'ok' => true,
            'duplicateSuppressed' => !empty($created['duplicateSuppressed']),
            'referenceId' => $created['referenceId'],
            'sessionToken' => (string)($created['trackingToken'] ?? $created['sessionToken'] ?? ''),
            'record' => rvit_cc_format_request($created['record']),
        ], 201);
    }

    if ($path === '/api/rvit/request/status' || $path === '/api/rvit/request/messages') {
        rvit_v2_require_method($method, 'GET');
        $ref = strtoupper(trim((string)($_GET['referenceId'] ?? '')));
        $token = trim((string)($_SERVER['HTTP_X_RVIT_TOKEN'] ?? $_GET['token'] ?? ''));
        if ($ref === '' || $token === '') {
            rvit_json_response(['ok' => false, 'error' => 'Reference ID and tracking token are required.'], 422);
        }
        $rec = rvit_repo_get_request_by_ref($ref, true);
        if ($rec === null || !hash_equals((string)($rec['trackingTokenHash'] ?? ''), hash('sha256', $token))) {
            rvit_json_response(['ok' => false, 'error' => 'Invalid reference ID or tracking token.'], 403);
        }
        unset($rec['trackingTokenHash']);
        $formatted = rvit_cc_format_request($rec);
        rvit_json_response(['ok' => true, 'record' => $formatted, 'messages' => $formatted['messages']]);
    }

    if ($path === '/api/rvit/request/message') {
        rvit_v2_require_method($method, 'POST');
        $data = rvit_read_json_input();
        $ref = strtoupper(trim((string)($data['referenceId'] ?? '')));
        $token = trim((string)($_SERVER['HTTP_X_RVIT_TOKEN'] ?? $data['token'] ?? ''));
        $content = rvit_clean_text($data['content'] ?? '', 2000);
        if ($ref === '' || $token === '' || $content === '') {
            rvit_json_response(['ok' => false, 'error' => 'Reference ID, token, and message are required.'], 422);
        }
        $rec = rvit_repo_get_request_by_ref($ref, true);
        if ($rec === null || !hash_equals((string)($rec['trackingTokenHash'] ?? ''), hash('sha256', $token))) {
            rvit_json_response(['ok' => false, 'error' => 'Invalid reference ID or tracking token.'], 403);
        }
        $posted = rvit_repo_post_request_message($ref, 'client', rvit_clean_text($data['authorName'] ?? $rec['clientName'], 120), $content);
        if (empty($posted['ok'])) {
            rvit_json_response($posted, 422);
        }
        $updated = $posted['record'];
        unset($updated['trackingTokenHash']);
        rvit_json_response(['ok' => true, 'record' => rvit_cc_format_request($updated)]);
    }

    // -------------------------------------------------------------------------
    // 3. Admin Authentication Endpoints
    // -------------------------------------------------------------------------
    if ($path === '/api/rvit/admin/verify') {
        rvit_v2_require_method($method, 'GET');
        $user = rvit_v2_current_admin();
        if ($user === null) {
            rvit_json_response(['ok' => false, 'authenticated' => false, 'csrfToken' => csrf_token(), 'error' => 'Not authenticated.'], 401);
        }
        rvit_json_response(['ok' => true, 'authenticated' => true, 'csrfToken' => csrf_token(), 'user' => rvit_v2_format_user($user)]);
    }

    if ($path === '/api/rvit/admin/login') {
        rvit_v2_require_method($method, 'POST');
        $data = rvit_read_json_input();
        $identifier = trim((string)($data['identifier'] ?? $data['email'] ?? ''));
        $password = (string)($data['password'] ?? '');

        if (!empty($data['previewSession']) && $password === '') {
            rvit_json_response(['ok' => false, 'error' => 'Administrator ID/email and password are required.'], 401);
        }
        if ($identifier === '' || $password === '') {
            rvit_json_response(['ok' => false, 'error' => 'Administrator ID/email and password are required.'], 422);
        }

        $tryCrewAdminLogin = static function (string $idOrEmail, string $pass): void {
            $crewRes = rvit_crew_login($idOrEmail, $pass);
            if (empty($crewRes['ok'])) {
                rvit_json_response(['ok' => false, 'error' => (string)($crewRes['error'] ?? 'Invalid administrator ID/email or password.')], 401);
            }

            $crewToken = (string)($_SESSION['rvit_crew_session_token'] ?? '');
            $crewAdmin = rvit_v2_crew_admin_user($crewToken);
            if ($crewAdmin === null) {
                rvit_crew_logout();
                rvit_json_response(['ok' => false, 'error' => 'This account does not currently have Admin access. Contact your Super Admin.'], 403);
            }

            rvit_json_response([
                'ok' => true,
                'token' => $crewToken,
                'user' => rvit_v2_format_user($crewAdmin),
                'csrfToken' => $crewRes['csrfToken'] ?? csrf_token(),
            ]);
        };

        if (!filter_var($identifier, FILTER_VALIDATE_EMAIL) && !ctype_digit($identifier)) {
            $tryCrewAdminLogin($identifier, $password);
        }

        if (filter_var($identifier, FILTER_VALIDATE_EMAIL)) {
            $chkAdminEmail = rvit_db()->prepare('SELECT 1 FROM admin_users WHERE LOWER(email) = LOWER(?) LIMIT 1');
            $chkAdminEmail->execute([$identifier]);
            if (!$chkAdminEmail->fetchColumn()) {
                $tryCrewAdminLogin($identifier, $password);
            }
        }

        $res = rvit_auth_login($identifier, $password);
        if (empty($res['ok'])) {
            rvit_json_response(['ok' => false, 'error' => (string)($res['error'] ?? 'Invalid administrator ID/email or password.')], (int)($res['status'] ?? 401));
        }

        rvit_json_response([
            'ok' => true,
            'token' => (string)($_SESSION['rvit_admin_session_token'] ?? ''),
            'user' => rvit_v2_format_user($res['user']),
            'csrfToken' => $res['csrf_token'] ?? csrf_token(),
        ]);
    }

    if ($path === '/api/rvit/admin/logout') {
        rvit_v2_require_method($method, 'POST');
        $viaCookie = false;
        $current = rvit_v2_current_admin($viaCookie);
        if ($current !== null && $viaCookie) {
            rvit_v2_require_csrf();
        }
        $token = rvit_v2_extract_bearer();
        if ($token !== '') {
            try {
                rvit_db()->prepare('UPDATE admin_sessions SET revoked_at = UTC_TIMESTAMP() WHERE session_token_hash = ?')
                    ->execute([hash('sha256', $token)]);
            } catch (Throwable) {}
        }
        if (($current['auth_source'] ?? '') === 'crew_admin') {
            rvit_crew_logout();
        } else {
            rvit_auth_logout();
        }
        rvit_json_response(['ok' => true]);
    }

    // -------------------------------------------------------------------------
    // 4. Developer / Social / Triage Endpoints
    // -------------------------------------------------------------------------
    if ($path === '/api/rvit/developer/social-links') {
        rvit_v2_require_method($method, 'GET', 'PUT');
        $user = rvit_v2_require_admin('social.manage');
        if ($method === 'GET') {
            rvit_json_response(['ok' => true, 'links' => rvit_cc_format_social_links(rvit_repo_list_social_links(false))]);
        }
        $data = rvit_read_json_input();
        $incoming = is_array($data['links'] ?? null) ? $data['links'] : [];
        $existingRows = rvit_repo_list_social_links(false);
        $byPlatform = [];
        foreach ($existingRows as $r) {
            $byPlatform[strtolower((string)$r['platform_key'])] = $r;
        }
        $pdo = rvit_db();
        $toSave = [];
        foreach ($incoming as $idx => $item) {
            $key = strtolower(trim((string)($item['id'] ?? $item['platform'] ?? '')));
            if ($key === '') continue;
            $url = rvit_clean_text($item['url'] ?? '', 255);
            if ($url !== '' && !preg_match('#^https?://#i', $url)) {
                rvit_json_response(['ok' => false, 'error' => "Social URL for {$key} must start with https:// or http://."], 422);
            }
            $label = rvit_clean_text($item['label'] ?? ucfirst($key), 80);
            $enabled = !empty($item['enabled']);
            if (isset($byPlatform[$key])) {
                $toSave[] = [
                    'id' => (int)$byPlatform[$key]['id'],
                    'label' => $label,
                    'url' => $url,
                    'is_active' => $enabled ? 1 : 0,
                    'show_in_floating' => 1,
                    'show_in_footer' => 1,
                    'sort_order' => $idx + 1,
                ];
            } else {
                $pdo->prepare('INSERT INTO social_links (platform_key, label, url, is_active, show_in_floating, show_in_footer, sort_order) VALUES (?, ?, ?, ?, 1, 1, ?)')
                    ->execute([$key, $label, $url, $enabled ? 1 : 0, $idx + 1]);
            }
        }
        if ($toSave !== []) {
            $res = rvit_repo_save_social_links($toSave, $user);
            if (empty($res['ok'])) {
                rvit_json_response($res, 422);
            }
        } elseif ($incoming !== []) {
            rvit_log_activity('SOCIAL_LINKS_UPDATED', 'social_links', 'global', ['count' => count($incoming)], $user);
        }
        rvit_json_response(['ok' => true, 'links' => rvit_cc_format_social_links(rvit_repo_list_social_links(false))]);
    }

    if ($path === '/api/rvit/developer/requests') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('requests.manage');
        $rows = array_map('rvit_cc_format_request', rvit_repo_list_requests([]));
        rvit_json_response(['ok' => true, 'requests' => $rows]);
    }

    if ($path === '/api/rvit/developer/inquiries') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('inquiries.manage');
        $rows = array_map('rvit_cc_format_inquiry', rvit_repo_list_inquiries([]));
        rvit_json_response(['ok' => true, 'inquiries' => $rows]);
    }

    if (preg_match('#^/api/rvit/developer/requests/([^/]+)/(action|message)$#', $path, $m)) {
        rvit_v2_require_method($method, 'POST');
        $user = rvit_v2_require_admin('requests.manage');
        $ref = urldecode($m[1]);
        $sub = $m[2];
        $data = rvit_read_json_input();
        if ($sub === 'action') {
            $action = strtoupper(trim((string)($data['action'] ?? 'ACCEPT')));
            $note = rvit_clean_text($data['note'] ?? '', 2000);
            $res = rvit_repo_triage_request($ref, $action, $note, $user);
            if (empty($res['ok'])) {
                rvit_json_response($res, 422);
            }
            $rec = $res['record'];
            unset($rec['trackingTokenHash']);
            rvit_json_response(['ok' => true, 'record' => rvit_cc_format_request($rec)]);
        }
        if ($sub === 'message') {
            $content = rvit_clean_text($data['content'] ?? '', 2000);
            $author = rvit_clean_text($data['authorName'] ?? $user['full_name'], 120);
            $res = rvit_repo_post_request_message($ref, 'developer', $author, $content, $user);
            if (empty($res['ok'])) {
                rvit_json_response($res, 422);
            }
            $rec = $res['record'];
            unset($rec['trackingTokenHash']);
            rvit_json_response(['ok' => true, 'record' => rvit_cc_format_request($rec)]);
        }
    }

    // -------------------------------------------------------------------------
    // 5. Command Center (/api/rvit/cc/*)
    // -------------------------------------------------------------------------
    if ($path === '/api/rvit/cc/bootstrap') {
        rvit_v2_require_method($method, 'GET');
        $user = rvit_v2_require_admin('dashboard.view');
        $overview = rvit_cc_overview('30d');
        $notif = rvit_repo_list_notifications(false, 40);
        rvit_json_response([
            'ok' => true,
            'overview' => $overview,
            'counts' => $overview['kpis'],
            'notifications' => rvit_cc_format_notifications($notif['items'] ?? []),
            'unreadCount' => (int)($notif['unreadCount'] ?? 0),
            'currentUser' => rvit_v2_format_user($user),
            'socialLinks' => rvit_cc_format_social_links(rvit_repo_list_social_links(false)),
        ]);
    }

    if ($path === '/api/rvit/cc/overview') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('dashboard.view');
        $range = (string)($_GET['range'] ?? '30d');
        rvit_json_response(['ok' => true, 'overview' => rvit_cc_overview($range)]);
    }

    if ($path === '/api/rvit/cc/search') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('dashboard.view');
        rvit_json_response(['ok' => true, 'results' => rvit_cc_search((string)($_GET['q'] ?? ''))]);
    }

    if ($path === '/api/rvit/cc/notifications/read') {
        rvit_v2_require_method($method, 'POST');
        rvit_v2_require_admin('dashboard.view');
        $data = rvit_read_json_input();
        if (!empty($data['all']) || empty($data['id'])) {
            $notif = rvit_repo_mark_all_notifications_read();
        } else {
            $notif = rvit_repo_mark_notification_read((int)$data['id']);
        }
        rvit_json_response([
            'ok' => true,
            'notifications' => rvit_cc_format_notifications($notif['items'] ?? []),
            'unreadCount' => (int)($notif['unreadCount'] ?? 0),
        ]);
    }

    // Inquiries CRM
    if ($path === '/api/rvit/cc/inquiries') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('inquiries.manage');
        $paged = rvit_repo_list_inquiries_paged([
            'status' => $_GET['status'] ?? '',
            'priority' => $_GET['priority'] ?? '',
            'q' => $_GET['q'] ?? '',
            'archived' => !empty($_GET['archived']),
            'page' => $_GET['page'] ?? 1,
            'per_page' => $_GET['perPage'] ?? $_GET['per_page'] ?? 25,
        ]);
        rvit_json_response([
            'ok' => true,
            'items' => array_map('rvit_cc_format_inquiry', $paged['items'] ?? []),
            'total' => (int)($paged['total'] ?? 0),
            'totalPages' => (int)($paged['total_pages'] ?? 1),
        ]);
    }

    if ($path === '/api/rvit/cc/inquiries/export') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('exports.run');
        $csv = rvit_repo_export_csv('inquiries');
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="rvitians-inquiries.csv"');
        echo $csv;
        exit;
    }

    if (preg_match('#^/api/rvit/cc/inquiries/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH', 'DELETE');
        $user = rvit_v2_require_admin('inquiries.manage');
        $ref = urldecode($m[1]);
        $pdo = rvit_db();
        $st = $pdo->prepare('SELECT id FROM contact_inquiries WHERE reference_id = ? OR id = ? LIMIT 1');
        $st->execute([$ref, is_numeric($ref) ? (int)$ref : 0]);
        $id = (int)$st->fetchColumn();
        if ($id <= 0) {
            rvit_json_response(['ok' => false, 'error' => 'Inquiry not found.'], 404);
        }
        if ($method === 'PATCH') {
            $data = rvit_read_json_input();
            if (!empty($data['convertToRequest'])) {
                $conv = rvit_repo_convert_inquiry_to_request($id, $user);
                if (empty($conv['ok'])) {
                    rvit_json_response($conv, 422);
                }
                $req = $conv['request'];
                unset($req['trackingTokenHash']);
                rvit_json_response(['ok' => true, 'convertedRequest' => rvit_cc_format_request($req)]);
            }
            $patch = [
                'status' => ($data['status'] ?? '') === 'accepted' ? 'in_proposal' : ($data['status'] ?? null),
                'priority' => $data['priority'] ?? null,
                'budget' => $data['budget'] ?? null,
                'note' => $data['noteBody'] ?? $data['note'] ?? '',
            ];
            $upd = rvit_repo_update_inquiry($id, $patch, $user);
            if (empty($upd['ok'])) {
                rvit_json_response($upd, 422);
            }
            rvit_json_response(['ok' => true, 'record' => rvit_cc_format_inquiry($upd['record'])]);
        }
        $hard = !empty($_GET['hard']);
        $res = $hard ? rvit_repo_delete_inquiry_permanent($id, $user) : rvit_repo_archive_inquiry($id, true, $user);
        rvit_json_response($res, !empty($res['ok']) ? 200 : 422);
    }

    // Project Requests
    if ($path === '/api/rvit/cc/requests') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('requests.manage');
        $statusFilter = trim((string)($_GET['status'] ?? ''));
        $dbStatusFilter = match ($statusFilter) {
            'submitted' => 'pending_review',
            'reviewing' => 'in_review',
            default => $statusFilter,
        };
        $rows = rvit_repo_list_requests([
            'status' => $dbStatusFilter,
            'q' => $_GET['q'] ?? '',
            'archived' => !empty($_GET['archived']),
        ]);
        rvit_json_response(['ok' => true, 'requests' => array_map('rvit_cc_format_request', $rows)]);
    }

    if (preg_match('#^/api/rvit/cc/requests/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'GET', 'PATCH', 'DELETE');
        $user = rvit_v2_require_admin('requests.manage');
        $ref = urldecode($m[1]);
        $rec = rvit_repo_get_request_by_ref($ref, true);
        if (!$rec) {
            rvit_json_response(['ok' => false, 'error' => 'Request not found.'], 404);
        }
        if ($method === 'GET') {
            $brief = $rec['conceptualBrief'] ?? rvit_build_conceptual_brief($rec);
            unset($rec['trackingTokenHash']);
            rvit_json_response(['ok' => true, 'record' => rvit_cc_format_request($rec), 'brief' => $brief]);
        }
        if ($method === 'DELETE') {
            rvit_v2_require_csrf();
            $pdo = rvit_db();
            $pdo->prepare('DELETE FROM project_requests WHERE id = ?')->execute([(int)$rec['id']]);
            rvit_log_activity('request.deleted', 'project_request', $ref, [], $user);
            rvit_json_response(['ok' => true]);
        }
        $data = rvit_read_json_input();
        if (!empty($data['promoteToActive'])) {
            $prom = rvit_repo_promote_request_to_active_project((int)$rec['id'], $user);
            if (empty($prom['ok'])) {
                rvit_json_response($prom, 422);
            }
            rvit_json_response(['ok' => true, 'project' => rvit_cc_format_active_project($prom['record'])]);
        }
        $upd = rvit_repo_update_request((int)$rec['id'], $data, $user);
        if (empty($upd['ok'])) {
            rvit_json_response($upd, 422);
        }
        $updated = $upd['record'];
        unset($updated['trackingTokenHash']);
        rvit_json_response(['ok' => true, 'record' => rvit_cc_format_request($updated)]);
    }

    // Active Projects
    if ($path === '/api/rvit/cc/projects') {
        rvit_v2_require_method($method, 'GET', 'POST');
        $user = rvit_v2_require_admin('active_projects.manage');
        if ($method === 'GET') {
            $rows = array_map('rvit_cc_format_active_project', rvit_repo_list_active_projects());
            rvit_json_response(['ok' => true, 'projects' => $rows]);
        }
        $data = rvit_read_json_input();
        $res = rvit_repo_create_active_project([
            'title' => $data['title'] ?? '',
            'client_name' => $data['clientName'] ?? $data['client_name'] ?? '',
            'organization' => $data['organization'] ?? '',
            'lead_developer' => $data['leadDeveloper'] ?? $data['lead_developer'] ?? $user['full_name'],
            'budget' => $data['budget'] ?? '',
            'target_date' => $data['targetDate'] ?? $data['target_date'] ?? '',
        ], $user);
        if (empty($res['ok'])) {
            rvit_json_response($res, 422);
        }
        rvit_json_response(['ok' => true, 'project' => rvit_cc_format_active_project($res['record'])], 201);
    }

    if (preg_match('#^/api/rvit/cc/projects/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH', 'DELETE');
        $user = rvit_v2_require_admin('active_projects.manage');
        $id = (int)$m[1];
        $pdo = rvit_db();
        $stProjTitle = $pdo->prepare('SELECT title FROM active_projects WHERE id = ? LIMIT 1');
        $stProjTitle->execute([$id]);
        $projTitle = (string)($stProjTitle->fetchColumn() ?: '');
        if ($method === 'DELETE') {
            rvit_v2_require_csrf();
            $pdo->prepare('DELETE FROM active_projects WHERE id = ?')->execute([$id]);
            if ($projTitle !== '') {
                rvit_release_deleted_project_from_crew_ops([$projTitle]);
            }
            rvit_log_activity('project.deleted', 'active_project', (string)$id, [], $user);
            rvit_json_response(['ok' => true]);
        }
        $data = rvit_read_json_input();
        if (!empty($data['decline'])) {
            $pdo->prepare('UPDATE active_projects SET status = "on_hold", is_archived = 1 WHERE id = ?')->execute([$id]);
            if ($projTitle !== '') {
                rvit_release_deleted_project_from_crew_ops([$projTitle]);
            }
            rvit_log_activity('project.declined', 'active_project', (string)$id, [], $user);
            rvit_json_response(['ok' => true]);
        }

        if (!empty($data['toggleMilestoneId'])) {
            $mId = (int)$data['toggleMilestoneId'];
            $cur = $pdo->prepare('SELECT status FROM project_milestones WHERE id = ? AND active_project_id = ? LIMIT 1');
            $cur->execute([$mId, $id]);
            $st = (string)$cur->fetchColumn();
            $next = match ($st) {
                'pending' => 'in_progress',
                'in_progress' => 'completed',
                default => 'pending',
            };
            $res = rvit_repo_save_milestone($id, ['milestone_id' => $mId, 'status' => $next], $user);
            rvit_json_response(['ok' => !empty($res['ok']), 'project' => isset($res['record']) ? rvit_cc_format_active_project($res['record']) : null]);
        }
        if (!empty($data['addMilestone']) && is_array($data['addMilestone'])) {
            $ms = $data['addMilestone'];
            $res = rvit_repo_save_milestone($id, ['title' => $ms['title'] ?? '', 'due_date' => $ms['dueDate'] ?? ''], $user);
            rvit_json_response(['ok' => !empty($res['ok']), 'project' => isset($res['record']) ? rvit_cc_format_active_project($res['record']) : null]);
        }
        if (!empty($data['addUpdate']) && is_array($data['addUpdate'])) {
            $upd = $data['addUpdate'];
            $res = rvit_repo_add_project_update($id, (string)($upd['updateText'] ?? ''), (string)($upd['updateType'] ?? 'milestone'), $user, !empty($upd['isClientVisible']));
            rvit_json_response(['ok' => !empty($res['ok']), 'project' => isset($res['record']) ? rvit_cc_format_active_project($res['record']) : null]);
        }
        if (!empty($data['toggleFileConfidentialId'])) {
            $fId = (int)$data['toggleFileConfidentialId'];
            $cur = $pdo->prepare('SELECT is_confidential FROM project_attachments WHERE id = ? AND active_project_id = ? LIMIT 1');
            $cur->execute([$fId, $id]);
            $isConf = (int)$cur->fetchColumn() === 1;
            $res = rvit_repo_toggle_attachment_confidential($id, $fId, !$isConf, $user);
            rvit_json_response(['ok' => !empty($res['ok']), 'project' => isset($res['record']) ? rvit_cc_format_active_project($res['record']) : null]);
        }
        if (!empty($data['addFile']) && is_array($data['addFile'])) {
            rvit_json_response([
                'ok' => false,
                'error' => 'Synthetic attachment metadata is disabled. Upload an actual file via POST /api/rvit/cc/projects/' . $id . '/attachments.',
            ], 422);
        }

        $patch = [];
        if (isset($data['status'])) {
            $patch['status'] = match ((string)$data['status']) {
                'in_development' => 'development',
                'delayed' => 'on_hold',
                default => (string)$data['status'],
            };
        }
        if (array_key_exists('delayReason', $data)) {
            $patch['delay_reason'] = $data['delayReason'];
        }
        $res = rvit_repo_update_active_project($id, $patch, $user);
        if (empty($res['ok'])) {
            rvit_json_response($res, 422);
        }
        rvit_json_response(['ok' => true, 'project' => rvit_cc_format_active_project($res['record'])]);
    }

    // Clients
    if (preg_match('#^/api/rvit/cc/projects/(\d+)/attachments$#', $path, $m)) {
        rvit_v2_require_method($method, 'POST');
        $user = rvit_v2_require_admin('active_projects.manage');
        $projectId = (int)$m[1];
        $proj = rvit_repo_get_active_project($projectId);
        if (!$proj) {
            rvit_json_response(['ok' => false, 'error' => 'Active project not found.'], 404);
        }
        if (empty($_FILES['file']) || !is_array($_FILES['file'])) {
            rvit_json_response(['ok' => false, 'error' => 'A valid file upload is required.'], 422);
        }
        $uploadRes = rvit_handle_file_upload($_FILES['file'], [
            'imagesOnly' => false,
            'maxMb' => 15,
            'subDir' => 'active_projects',
        ]);
        if (empty($uploadRes['ok'])) {
            rvit_json_response(['ok' => false, 'error' => (string)($uploadRes['error'] ?? 'File upload failed.')], 422);
        }
        $destFile = UPLOADS_DIR . '/' . ltrim((string)$uploadRes['stored_name'], '/');
        if (!is_file($destFile)) {
            rvit_json_response(['ok' => false, 'error' => 'Uploaded file could not be verified on disk.'], 500);
        }
        $isConf = !empty($_POST['isConfidential']) && $_POST['isConfidential'] !== '0' && $_POST['isConfidential'] !== 'false';
        $pdo = rvit_db();
        $pdo->prepare(
            'INSERT INTO project_attachments (active_project_id, original_name, stored_name, mime_type, file_size, sha256_hash, uploaded_by_role, uploaded_by_name, is_confidential)
             VALUES (?, ?, ?, ?, ?, ?, "admin", ?, ?)'
        )->execute([
            $projectId,
            (string)$uploadRes['original_name'],
            (string)$uploadRes['stored_name'],
            (string)$uploadRes['mime_type'],
            (int)$uploadRes['file_size'],
            (string)$uploadRes['sha256_hash'],
            (string)$user['full_name'],
            $isConf ? 1 : 0,
        ]);
        rvit_log_activity('PROJECT_ATTACHMENT_UPLOADED', 'active_project', (string)$projectId, [
            'name' => $uploadRes['original_name'],
            'size' => (int)$uploadRes['file_size'],
        ], $user);
        rvit_json_response(['ok' => true, 'project' => rvit_cc_format_active_project(rvit_repo_get_active_project($projectId) ?? [])], 201);
    }

    if (preg_match('#^/api/rvit/cc/attachments/(\d+)/download$#', $path, $m)) {
        rvit_v2_require_method($method, 'GET');
        $user = rvit_v2_require_admin('active_projects.manage');
        $attId = (int)$m[1];
        $stmt = rvit_db()->prepare('SELECT * FROM project_attachments WHERE id = ? LIMIT 1');
        $stmt->execute([$attId]);
        $att = $stmt->fetch();
        if (!$att || empty($att['stored_name'])) {
            rvit_json_response(['ok' => false, 'error' => 'Attachment not found.'], 404);
        }
        $baseReal = realpath(UPLOADS_DIR);
        $fullPath = realpath(UPLOADS_DIR . '/' . ltrim((string)$att['stored_name'], '/'));
        if ($baseReal === false || $fullPath === false || !str_starts_with($fullPath, $baseReal . DIRECTORY_SEPARATOR) || !is_file($fullPath)) {
            rvit_json_response(['ok' => false, 'error' => 'Stored attachment file is missing on disk.'], 404);
        }
        rvit_log_activity('ATTACHMENT_DOWNLOADED', 'attachment', (string)$attId, ['name' => $att['original_name']], $user);
        header('Content-Type: ' . ((string)$att['mime_type'] ?: 'application/octet-stream'));
        header('Content-Disposition: attachment; filename="' . str_replace(['"', "\r", "\n"], '', (string)$att['original_name']) . '"');
        header('Content-Length: ' . (string)filesize($fullPath));
        readfile($fullPath);
        exit;
    }

    if ($path === '/api/rvit/cc/clients') {
        $collectClientProjectTitles = static function (array $orig): array {
            $pdo = rvit_db();
            $email = strtolower(trim((string)($orig['email'] ?? '')));
            $name = trim((string)($orig['name'] ?? ''));
            $phone = trim((string)($orig['phone'] ?? ''));
            if ($email !== '') {
                $st = $pdo->prepare('SELECT title FROM active_projects WHERE LOWER(client_email) = ?');
                $st->execute([$email]);
                return array_map('strval', $st->fetchAll(PDO::FETCH_COLUMN));
            }
            if ($name !== '') {
                $st = $pdo->prepare('SELECT title FROM active_projects WHERE client_name = ? AND client_phone = ?');
                $st->execute([$name, $phone]);
                return array_map('strval', $st->fetchAll(PDO::FETCH_COLUMN));
            }
            return [];
        };
        if ($method === 'DELETE') {
            $admin = rvit_v2_require_admin('clients.view');
            if (!rvit_user_can($admin, 'inquiries.manage') && !rvit_user_can($admin, 'active_projects.manage')) {
                rvit_json_response(['ok' => false, 'error' => 'You do not have permission to delete clients.'], 403);
            }
            rvit_v2_require_csrf();
            $data = rvit_read_json_input();
            $orig = is_array($data['original'] ?? null) ? $data['original'] : $data;
            $titlesToRelease = $collectClientProjectTitles($orig);
            $res = rvit_repo_delete_client($orig, $admin);
            if (empty($res['ok'])) {
                rvit_json_response($res, 422);
            }
            if (!empty($titlesToRelease)) {
                rvit_release_deleted_project_from_crew_ops($titlesToRelease);
            }
            $rows = rvit_repo_list_clients((string)($data['q'] ?? ''));
            $clients = array_map(static fn(array $c): array => [
                'key' => strtolower((string)($c['email'] ?: $c['name'])),
                'name' => (string)$c['name'],
                'email' => (string)$c['email'],
                'phone' => (string)$c['phone'],
                'organization' => (string)$c['organization'],
                'inquiriesCount' => (int)$c['inquiriesCount'],
                'requestsCount' => (int)$c['requestsCount'],
                'activeProjectsCount' => (int)$c['activeProjectsCount'],
                'lastActivityAt' => (string)$c['lastActivityAt'],
            ], $rows);
            rvit_json_response(['ok' => true, 'clients' => $clients]);
        }
        if ($method === 'PATCH') {
            $admin = rvit_v2_require_admin('clients.view');
            if (!rvit_user_can($admin, 'inquiries.manage') && !rvit_user_can($admin, 'active_projects.manage')) {
                rvit_json_response(['ok' => false, 'error' => 'You do not have permission to edit clients.'], 403);
            }
            rvit_v2_require_csrf();
            $data = rvit_read_json_input();
            $orig = is_array($data['original'] ?? null) ? $data['original'] : [];
            $titlesToRelease = !empty($data['declineProjects']) ? $collectClientProjectTitles($orig) : [];
            $res = !empty($data['declineProjects'])
                ? rvit_repo_decline_client_projects($orig, $admin)
                : rvit_repo_update_client($orig, is_array($data['patch'] ?? null) ? $data['patch'] : $data, $admin);
            if (empty($res['ok'])) {
                rvit_json_response($res, 422);
            }
            if (!empty($titlesToRelease)) {
                rvit_release_deleted_project_from_crew_ops($titlesToRelease);
            }
            $rows = rvit_repo_list_clients((string)($data['q'] ?? ''));
            $clients = array_map(static fn(array $c): array => [
                'key' => strtolower((string)($c['email'] ?: $c['name'])),
                'name' => (string)$c['name'],
                'email' => (string)$c['email'],
                'phone' => (string)$c['phone'],
                'organization' => (string)$c['organization'],
                'inquiriesCount' => (int)$c['inquiriesCount'],
                'requestsCount' => (int)$c['requestsCount'],
                'activeProjectsCount' => (int)$c['activeProjectsCount'],
                'lastActivityAt' => (string)$c['lastActivityAt'],
            ], $rows);
            rvit_json_response(['ok' => true, 'clients' => $clients]);
        }
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('clients.view');
        $rows = rvit_repo_list_clients((string)($_GET['q'] ?? ''));
        $clients = array_map(static fn(array $c): array => [
            'key' => strtolower((string)($c['email'] ?: $c['name'])),
            'name' => (string)$c['name'],
            'email' => (string)$c['email'],
            'phone' => (string)$c['phone'],
            'organization' => (string)$c['organization'],
            'inquiriesCount' => (int)$c['inquiriesCount'],
            'requestsCount' => (int)$c['requestsCount'],
            'activeProjectsCount' => (int)$c['activeProjectsCount'],
            'lastActivityAt' => (string)$c['lastActivityAt'],
        ], $rows);
        rvit_json_response(['ok' => true, 'clients' => $clients]);
    }

    // Careers ATS
    if ($path === '/api/rvit/cc/careers') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('careers.manage');
        $rows = rvit_repo_list_careers([
            'status' => $_GET['status'] ?? '',
            'q' => $_GET['q'] ?? '',
            'archived' => !empty($_GET['archived']),
        ]);
        rvit_json_response(['ok' => true, 'careers' => array_map('rvit_cc_format_career', $rows)]);
    }

    if (preg_match('#^/api/rvit/cc/careers/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH', 'DELETE');
        $user = rvit_v2_require_admin('careers.manage');
        $ref = urldecode($m[1]);
        $st = rvit_db()->prepare('SELECT id FROM career_applications WHERE reference_id = ? OR id = ? LIMIT 1');
        $st->execute([$ref, is_numeric($ref) ? (int)$ref : 0]);
        $id = (int)$st->fetchColumn();
        if ($id <= 0) {
            rvit_json_response(['ok' => false, 'error' => 'Application not found.'], 404);
        }
        if ($method === 'PATCH') {
            $data = rvit_read_json_input();
            $patch = [
                'status' => ($data['status'] ?? '') === 'in_review' ? 'shortlisted' : ($data['status'] ?? null),
                'interview_date' => $data['interviewDate'] ?? $data['interview_date'] ?? '',
                'skills' => $data['skills'] ?? '',
                'experience_years' => $data['experienceYears'] ?? $data['experience_years'] ?? '',
                'note' => $data['noteBody'] ?? $data['note'] ?? '',
            ];
            $res = rvit_repo_update_career($id, $patch, $user);
            if (empty($res['ok'])) {
                rvit_json_response($res, 422);
            }
            rvit_json_response(['ok' => true, 'record' => rvit_cc_format_career($res['record'])]);
        }
        $hard = !empty($_GET['hard']);
        if ($hard) {
            rvit_db()->prepare('DELETE FROM career_applications WHERE id = ?')->execute([$id]);
            rvit_log_activity('CAREER_DELETED', 'career_application', $ref, ['id' => $id], $user);
            rvit_json_response(['ok' => true]);
        }
        $res = rvit_repo_archive_career($id, true, $user);
        rvit_json_response($res, !empty($res['ok']) ? 200 : 422);
    }

    // Positions CMS
    if ($path === '/api/rvit/cc/positions') {
        rvit_v2_require_method($method, 'GET', 'POST');
        $user = rvit_v2_require_admin('positions.manage');
        if (!in_array($user['role'] ?? '', ['super_admin', 'admin'], true)) {
            rvit_json_response(['ok' => false, 'error' => 'Only Admins can manage open positions.'], 403);
        }
        if ($method === 'GET') {
            ensure_storage();
            $opsSeed = rvit_load_crew_ops();
            if (empty($opsSeed['predefinedPositionsSeeded'])) {
                rvit_repo_seed_predefined_positions($user);
                $opsSeed['predefinedPositionsSeeded'] = true;
                rvit_save_crew_ops($opsSeed);
            }
            rvit_json_response(['ok' => true, 'positions' => array_map('rvit_cc_format_position', rvit_repo_list_positions())]);
        }
        $data = rvit_read_json_input();
        if (($data['action'] ?? '') === 'seed_predefined') {
            $added = rvit_repo_seed_predefined_positions($user);
            rvit_json_response([
                'ok' => true,
                'added' => $added,
                'positions' => array_map('rvit_cc_format_position', rvit_repo_list_positions()),
            ]);
        }
        $res = rvit_repo_save_position([
            'title' => $data['title'] ?? '',
            'department' => $data['department'] ?? 'Engineering',
            'employment_type' => $data['arrangement'] ?? 'Full-Time',
            'location' => $data['location'] ?? 'Remote / Hybrid',
            'description' => $data['summary'] ?? $data['description'] ?? 'Engineering track role.',
            'requirements' => $data['skills'] ?? [],
            'responsibilities' => $data['responsibilities'] ?? [],
            'status' => $data['status'] ?? 'open',
            'max_applications' => $data['maxApplications'] ?? $data['max_applications'] ?? null,
        ], $user);
        if (empty($res['ok'])) {
            rvit_json_response($res, 422);
        }
        $items = array_map('rvit_cc_format_position', $res['items'] ?? []);
        rvit_json_response(['ok' => true, 'position' => $items[0] ?? null], 201);
    }

    if (preg_match('#^/api/rvit/cc/positions/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH', 'DELETE');
        $user = rvit_v2_require_admin('positions.manage');
        if (!in_array($user['role'] ?? '', ['super_admin', 'admin'], true)) {
            rvit_json_response(['ok' => false, 'error' => 'Only Admins can manage open positions.'], 403);
        }
        $id = (int)$m[1];
        if ($method === 'DELETE') {
            rvit_repo_delete_position($id, $user);
            rvit_json_response(['ok' => true]);
        }
        $data = rvit_read_json_input();
        if (empty($data['title']) && isset($data['maxApplications']) && is_numeric($data['maxApplications'])) {
            rvit_save_position_limit($id, (int)$data['maxApplications']);
            rvit_json_response(['ok' => true, 'positions' => array_map('rvit_cc_format_position', rvit_repo_list_positions())]);
        }
        if (empty($data['title']) && (!empty($data['lifecycleAction']) || !empty($data['status']))) {
            $action = (string)($data['lifecycleAction'] ?? '');
            if ($action === '' && !empty($data['status'])) {
                $action = match ((string)$data['status']) {
                    'open' => 'reopen',
                    'paused' => 'pause',
                    'closed' => 'close',
                    'archived' => 'archive',
                    default => '',
                };
            }
            $res = rvit_repo_update_position_lifecycle($id, $action, $user);
            if (empty($res['ok'])) {
                rvit_json_response($res, 422);
            }
            rvit_json_response(['ok' => true, 'positions' => array_map('rvit_cc_format_position', rvit_repo_list_positions())]);
        }
        $res = rvit_repo_save_position([
            'id' => $id,
            'title' => $data['title'] ?? '',
            'department' => $data['department'] ?? 'Engineering',
            'employment_type' => $data['arrangement'] ?? 'Full-Time',
            'location' => $data['location'] ?? 'Remote / Hybrid',
            'description' => $data['summary'] ?? $data['description'] ?? 'Engineering track role.',
            'requirements' => $data['skills'] ?? [],
            'responsibilities' => $data['responsibilities'] ?? [],
            'status' => $data['status'] ?? 'open',
            'max_applications' => $data['maxApplications'] ?? $data['max_applications'] ?? null,
        ], $user);
        if (empty($res['ok'])) {
            rvit_json_response($res, 422);
        }
        rvit_json_response(['ok' => true]);
    }

    // BuildX Challenges, Prizes & Winners CMS
    if ($path === '/api/rvit/cc/buildx/challenges') {
        rvit_v2_require_method($method, 'GET', 'POST');
        $user = rvit_v2_require_admin('positions.manage');
        if (!in_array($user['role'] ?? '', ['super_admin', 'admin'], true)) {
            rvit_json_response(['ok' => false, 'error' => 'Only Admins can manage BuildX challenges.'], 403);
        }
        if ($method === 'GET') {
            rvit_json_response(['ok' => true, 'challenges' => rvit_repo_list_buildx_challenges(false)]);
        }
        $res = rvit_repo_save_buildx_challenge(rvit_read_json_input(), $user);
        if (empty($res['ok'])) {
            rvit_json_response($res, 422);
        }
        rvit_json_response($res, 201);
    }

    if (preg_match('#^/api/rvit/cc/buildx/challenges/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH', 'DELETE');
        $user = rvit_v2_require_admin('positions.manage');
        if (!in_array($user['role'] ?? '', ['super_admin', 'admin'], true)) {
            rvit_json_response(['ok' => false, 'error' => 'Only Admins can manage BuildX challenges.'], 403);
        }
        $id = (int)$m[1];
        if ($method === 'DELETE') {
            rvit_json_response(rvit_repo_delete_buildx_challenge($id, $user));
        }
        $data = rvit_read_json_input();
        $data['id'] = $id;
        $res = rvit_repo_save_buildx_challenge($data, $user);
        if (empty($res['ok'])) {
            rvit_json_response($res, 422);
        }
        rvit_json_response($res);
    }

    // Portfolio CMS
    if ($path === '/api/rvit/cc/portfolio') {
        rvit_v2_require_method($method, 'GET', 'POST');
        $user = rvit_v2_require_admin('portfolio.manage');
        if ($method === 'GET') {
            $ops = rvit_load_crew_ops();
            $pTeams = is_array($ops['portfolioTeams'] ?? null) ? $ops['portfolioTeams'] : [];
            $rows = array_map(static function (array $r) use ($pTeams): array {
                $idKey = (string)($r['id'] ?? '');
                $slugKey = (string)($r['slug'] ?? '');
                if (!empty($pTeams[$idKey]) && is_array($pTeams[$idKey])) {
                    $r['team_members'] = $pTeams[$idKey];
                } elseif (!empty($pTeams[$slugKey]) && is_array($pTeams[$slugKey])) {
                    $r['team_members'] = $pTeams[$slugKey];
                }
                return rvit_cc_format_portfolio_admin($r);
            }, rvit_repo_list_portfolio(false));
            rvit_json_response(['ok' => true, 'portfolio' => $rows]);
        }
        $data = rvit_read_json_input();
        $shortDesc = trim((string)($data['summary'] ?? ''));
        if ($shortDesc === '') $shortDesc = trim((string)($data['problemContext'] ?? ''));
        if ($shortDesc === '') $shortDesc = 'Production platform delivered by RVITians.';
        $res = rvit_repo_save_portfolio([
            'slug' => $data['slug'] ?? '',
            'title' => $data['name'] ?? $data['title'] ?? '',
            'classification' => $data['classification'] ?? 'Featured Build',
            'type_label' => $data['categoryLabel'] ?? 'Real Production Project',
            'category' => $data['filterGroup'] ?? 'Web Applications',
            'short_description' => $shortDesc,
            'full_description' => $data['technicalImplementation'] ?? $data['summary'] ?? '',
            'highlights' => $data['features'] ?? [],
            'stack' => $data['stack'] ?? [],
            'live_url' => $data['liveUrl'] ?? '',
            'github_url' => $data['githubUrl'] ?? '',
            'seo_title' => $data['seoTitle'] ?? '',
            'seo_description' => $data['seoDescription'] ?? '',
            'sort_order' => $data['displayOrder'] ?? 0,
            'status' => $data['status'] ?? 'published',
        ], $user);
        if (empty($res['ok'])) {
            rvit_json_response($res, 422);
        }
        if (!empty($data['teamMembers']) && is_array($data['teamMembers'])) {
            $ops = rvit_load_crew_ops();
            if (!isset($ops['portfolioTeams']) || !is_array($ops['portfolioTeams'])) $ops['portfolioTeams'] = [];
            $membersClean = array_values(array_filter(array_map('trim', $data['teamMembers'])));
            if (!empty($membersClean)) {
                $ops['portfolioTeams'][(string)$res['id']] = $membersClean;
                if (!empty($data['slug'])) $ops['portfolioTeams'][(string)$data['slug']] = $membersClean;
                rvit_save_crew_ops($ops);
            }
        }
        rvit_json_response(['ok' => true, 'id' => $res['id']], 201);
    }

    if (preg_match('#^/api/rvit/cc/portfolio/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH', 'DELETE');
        $user = rvit_v2_require_admin('portfolio.manage');
        $rawId = urldecode($m[1]);
        $id = is_numeric($rawId) ? (int)$rawId : 0;
        if ($id <= 0 && $rawId !== '') {
            $st = rvit_db()->prepare('SELECT id FROM portfolio_projects WHERE slug = ? LIMIT 1');
            $st->execute([$rawId]);
            $id = (int)$st->fetchColumn();
        }
        if ($method === 'DELETE') {
            rvit_repo_delete_portfolio($id, $user);
            rvit_json_response(['ok' => true]);
        }
        $data = rvit_read_json_input();
        $shortDesc = trim((string)($data['summary'] ?? ''));
        if ($shortDesc === '') $shortDesc = trim((string)($data['problemContext'] ?? ''));
        if ($shortDesc === '') $shortDesc = 'Production platform delivered by RVITians.';
        $res = rvit_repo_save_portfolio([
            'id' => $id,
            'slug' => $data['slug'] ?? '',
            'title' => $data['name'] ?? $data['title'] ?? '',
            'classification' => $data['classification'] ?? 'Featured Build',
            'type_label' => $data['categoryLabel'] ?? 'Real Production Project',
            'category' => $data['filterGroup'] ?? 'Web Applications',
            'short_description' => $shortDesc,
            'full_description' => $data['technicalImplementation'] ?? $data['summary'] ?? '',
            'highlights' => $data['features'] ?? [],
            'stack' => $data['stack'] ?? [],
            'live_url' => $data['liveUrl'] ?? '',
            'github_url' => $data['githubUrl'] ?? '',
            'seo_title' => $data['seoTitle'] ?? '',
            'seo_description' => $data['seoDescription'] ?? '',
            'sort_order' => $data['displayOrder'] ?? 0,
            'status' => $data['status'] ?? 'published',
        ], $user);
        if (empty($res['ok'])) {
            rvit_json_response($res, 422);
        }
        if (isset($data['teamMembers']) && is_array($data['teamMembers'])) {
            $ops = rvit_load_crew_ops();
            if (!isset($ops['portfolioTeams']) || !is_array($ops['portfolioTeams'])) $ops['portfolioTeams'] = [];
            $membersClean = array_values(array_filter(array_map('trim', $data['teamMembers'])));
            if ($id > 0) $ops['portfolioTeams'][(string)$id] = $membersClean;
            if (!empty($data['slug'])) $ops['portfolioTeams'][(string)$data['slug']] = $membersClean;
            rvit_save_crew_ops($ops);
        }
        rvit_json_response(['ok' => true]);
    }

    // Vanguard Squad CMS
    if ($path === '/api/rvit/cc/vanguard') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('dashboard.view');
        rvit_json_response(['ok' => true, 'squad' => rvit_repo_get_vanguard_squad()]);
    }
    if ($path === '/api/rvit/cc/vanguard/config') {
        rvit_v2_require_method($method, 'PUT');
        $user = rvit_v2_require_admin('company.manage');
        rvit_json_response(['ok' => true, 'squad' => rvit_repo_update_vanguard_config(rvit_read_json_input(), $user)]);
    }
    if ($path === '/api/rvit/cc/vanguard/members') {
        rvit_v2_require_method($method, 'POST');
        $user = rvit_v2_require_admin('company.manage');
        rvit_json_response(['ok' => true, 'squad' => rvit_repo_create_vanguard_member(rvit_read_json_input(), $user)], 201);
    }
    if (preg_match('#^/api/rvit/cc/vanguard/members/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH', 'DELETE');
        $user = rvit_v2_require_admin('company.manage');
        $idOrKey = urldecode($m[1]);
        if ($method === 'PATCH') {
            $squad = rvit_repo_update_vanguard_member($idOrKey, rvit_read_json_input(), $user);
            if ($squad === null) rvit_json_response(['ok' => false, 'error' => 'Member not found.'], 404);
            rvit_json_response(['ok' => true, 'squad' => $squad]);
        }
        $deleted = rvit_repo_delete_vanguard_member($idOrKey, $user);
        if (!$deleted) rvit_json_response(['ok' => false, 'error' => 'Member not found.'], 404);
        rvit_json_response(['ok' => true, 'squad' => rvit_repo_get_vanguard_squad()]);
    }

    // Services CMS
    if ($path === '/api/rvit/cc/services') {
        rvit_v2_require_method($method, 'GET', 'POST');
        $user = rvit_v2_require_admin('services.manage');
        if ($method === 'GET') {
            rvit_json_response(['ok' => true, 'services' => array_map('rvit_cc_format_service', rvit_repo_list_services(false))]);
        }
        $data = rvit_read_json_input();
        $res = rvit_repo_save_service([
            'service_number' => $data['number'] ?? '01',
            'title' => $data['title'] ?? '',
            'summary' => $data['tagline'] ?? $data['description'] ?? 'RVITians engineering service',
            'details' => $data['description'] ?? $data['tagline'] ?? '',
            'cta_text' => $data['ctaLabel'] ?? 'Discuss Service',
            'cta_url' => $data['ctaRoute'] ?? '/chat',
            'status' => $data['status'] ?? 'published',
        ], $user);
        if (!empty($res['ok']) && !empty($res['id']) && isset($data['isFeatured'])) {
            $ops = rvit_load_crew_ops();
            if (!isset($ops['cmsExtras']['serviceFeatured']) || !is_array($ops['cmsExtras']['serviceFeatured'])) {
                $ops['cmsExtras']['serviceFeatured'] = [];
            }
            $ops['cmsExtras']['serviceFeatured'][(string)$res['id']] = (bool)$data['isFeatured'];
            rvit_save_crew_ops($ops);
        }
        rvit_json_response($res, !empty($res['ok']) ? 201 : 422);
    }
    if (preg_match('#^/api/rvit/cc/services/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH', 'DELETE');
        $user = rvit_v2_require_admin('services.manage');
        $id = (int)$m[1];
        if ($method === 'DELETE') {
            rvit_repo_delete_service($id, $user);
            $ops = rvit_load_crew_ops();
            if (isset($ops['cmsExtras']['serviceFeatured'][(string)$id])) {
                unset($ops['cmsExtras']['serviceFeatured'][(string)$id]);
                rvit_save_crew_ops($ops);
            }
            rvit_json_response(['ok' => true]);
        }
        $data = rvit_read_json_input();
        $res = rvit_repo_save_service([
            'id' => $id,
            'service_number' => $data['number'] ?? '01',
            'title' => $data['title'] ?? '',
            'summary' => $data['tagline'] ?? $data['description'] ?? 'RVITians engineering service',
            'details' => $data['description'] ?? $data['tagline'] ?? '',
            'cta_text' => $data['ctaLabel'] ?? 'Discuss Service',
            'cta_url' => $data['ctaRoute'] ?? '/chat',
            'status' => $data['status'] ?? 'published',
        ], $user);
        if (!empty($res['ok']) && isset($data['isFeatured'])) {
            $ops = rvit_load_crew_ops();
            if (!isset($ops['cmsExtras']['serviceFeatured']) || !is_array($ops['cmsExtras']['serviceFeatured'])) {
                $ops['cmsExtras']['serviceFeatured'] = [];
            }
            $ops['cmsExtras']['serviceFeatured'][(string)$id] = (bool)$data['isFeatured'];
            rvit_save_crew_ops($ops);
        }
        rvit_json_response($res, !empty($res['ok']) ? 200 : 422);
    }

    // FAQs CMS
    if ($path === '/api/rvit/cc/faqs') {
        rvit_v2_require_method($method, 'GET', 'POST');
        $user = rvit_v2_require_admin('faqs.manage');
        if ($method === 'GET') {
            rvit_json_response(['ok' => true, 'faqs' => array_map('rvit_cc_format_faq', rvit_repo_list_faqs(false))]);
        }
        $data = rvit_read_json_input();
        $payload = [
            'question' => $data['question'] ?? '',
            'answer' => $data['answer'] ?? '',
            'category' => $data['category'] ?? 'General',
            'status' => !empty($data['isPublished']) ? 'published' : 'draft',
        ];
        if (isset($data['displayOrder'])) {
            $payload['sort_order'] = (int)$data['displayOrder'];
        }
        $res = rvit_repo_save_faq($payload, $user);
        rvit_json_response($res, !empty($res['ok']) ? 201 : 422);
    }
    if (preg_match('#^/api/rvit/cc/faqs/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH', 'DELETE');
        $user = rvit_v2_require_admin('faqs.manage');
        $id = (int)$m[1];
        if ($method === 'DELETE') {
            rvit_repo_delete_faq($id, $user);
            rvit_json_response(['ok' => true]);
        }
        $data = rvit_read_json_input();
        $res = rvit_repo_save_faq([
            'id' => $id,
            'question' => $data['question'] ?? '',
            'answer' => $data['answer'] ?? '',
            'category' => $data['category'] ?? 'General',
            'status' => !empty($data['isPublished']) ? 'published' : 'draft',
            'sort_order' => $data['displayOrder'] ?? 0,
        ], $user);
        rvit_json_response($res, !empty($res['ok']) ? 200 : 422);
    }

    // Products CMS
    if ($path === '/api/rvit/cc/products') {
        rvit_v2_require_method($method, 'GET', 'POST');
        $user = rvit_v2_require_admin('services.manage');
        if ($method === 'GET') {
            rvit_json_response(['ok' => true, 'products' => rvit_repo_list_products(false)]);
        }
        rvit_json_response(['ok' => true, 'product' => rvit_repo_create_product(rvit_read_json_input(), $user)], 201);
    }
    if (preg_match('#^/api/rvit/cc/products/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH');
        $user = rvit_v2_require_admin('services.manage');
        $updated = rvit_repo_update_product((int)$m[1], rvit_read_json_input(), $user);
        if ($updated === null) rvit_json_response(['ok' => false, 'error' => 'Product not found.'], 404);
        rvit_json_response(['ok' => true, 'product' => $updated]);
    }

    // Company Information
    if ($path === '/api/rvit/cc/company') {
        rvit_v2_require_method($method, 'GET', 'PUT');
        $user = rvit_v2_require_admin('company.manage');
        if ($method === 'GET') {
            rvit_json_response(['ok' => true, 'companyInfo' => rvit_cc_format_company(rvit_repo_get_company_settings())]);
        }
        $data = rvit_read_json_input();
        $ops = rvit_load_crew_ops();
        $existingExt = is_array($ops['cmsExtras']['company'] ?? null) ? $ops['cmsExtras']['company'] : [];
        $ops['cmsExtras']['company'] = [
            'category' => trim((string)($data['category'] ?? $existingExt['category'] ?? '')),
            'businessHours' => trim((string)($data['businessHours'] ?? $existingExt['businessHours'] ?? '')),
            'heroCtaLabel' => trim((string)($data['heroCtaLabel'] ?? $existingExt['heroCtaLabel'] ?? '')),
            'primaryStatement' => trim((string)($data['primaryStatement'] ?? $existingExt['primaryStatement'] ?? '')),
        ];
        rvit_save_crew_ops($ops);
        $res = rvit_repo_save_company_settings([
            'company_name' => $data['name'] ?? 'RVITians',
            'email' => $data['email'] ?? '',
            'phone' => $data['phone'] ?? '',
            'short_office' => $data['office'] ?? '',
            'office_address' => $data['location'] ?? '',
            'footer_copyright' => $data['announcementBanner'] ?? '',
            'description' => $data['positioning'] ?? '',
            'tagline' => $data['philosophy'] ?? $data['primaryStatement'] ?? '',
            'website_url' => $data['officialUrl'] ?? '',
        ], $user);
        rvit_json_response(['ok' => true, 'companyInfo' => rvit_cc_format_company($res['settings'])]);
    }

    // Talksy AI Controls
    if ($path === '/api/rvit/cc/talksy') {
        rvit_v2_require_method($method, 'GET', 'PUT');
        $user = rvit_v2_require_admin('talksy.manage');
        if ($method === 'GET') {
            rvit_json_response(['ok' => true, 'talksyConfig' => rvit_cc_format_talksy(rvit_repo_get_talksy_config())]);
        }
        $data = rvit_read_json_input();
        $mode = (string)($data['availabilityMode'] ?? 'online');
        $dbStatus = match ($mode) {
            'online' => 'ready',
            'busy' => 'busy',
            'waitlist' => 'waitlist',
            default => 'maintenance',
        };
        if (isset($data['isEnabled']) && !$data['isEnabled']) {
            $dbStatus = 'maintenance';
        }
        $ops = rvit_load_crew_ops();
        $existingTalksy = is_array($ops['cmsExtras']['talksy'] ?? null) ? $ops['cmsExtras']['talksy'] : [];
        $quickReplies = isset($data['quickReplies']) && is_array($data['quickReplies'])
            ? array_values(array_filter(array_map('trim', $data['quickReplies']), static fn($v) => $v !== ''))
            : ($existingTalksy['quickReplies'] ?? ['Build a SaaS Platform', 'Mobile App Development', 'AI & Workflow Automation', 'Enterprise ERP']);
        $ops['cmsExtras']['talksy'] = [
            'intakeMode' => trim((string)($data['intakeMode'] ?? $existingTalksy['intakeMode'] ?? 'guided_scoping')) ?: 'guided_scoping',
            'quickReplies' => $quickReplies,
            'dailyRequestLimit' => max(1, (int)($data['dailyRequestLimit'] ?? $existingTalksy['dailyRequestLimit'] ?? 40)),
            'escalationEmail' => trim((string)($data['escalationEmail'] ?? $existingTalksy['escalationEmail'] ?? 'ravilla.vamsikrishna@gmail.com')),
        ];
        rvit_save_crew_ops($ops);
        $res = rvit_repo_save_talksy_config([
            'availability_status' => $dbStatus,
            'status_notice' => $data['statusMessage'] ?? '',
            'greeting_message' => $data['welcomePrompt'] ?? '',
            'accept_new_requests' => !empty($data['acceptNewRequests']),
            'enable_file_uploads' => true,
            'max_attachment_mb' => 10,
            'require_phone_or_email' => true,
        ], $user);
        rvit_json_response(['ok' => true, 'talksyConfig' => rvit_cc_format_talksy($res['config'])]);
    }

    // Users, Password Rotation, Audit, Settings, Backups
    if ($path === '/api/rvit/cc/users') {
        rvit_v2_require_method($method, 'GET', 'POST');
        $user = rvit_v2_require_admin('users.manage');
        if ($method === 'GET') {
            rvit_json_response(['ok' => true, 'users' => array_map('rvit_cc_format_admin_user', rvit_repo_list_admin_users())]);
        }
        $data = rvit_read_json_input();
        $role = match ((string)($data['role'] ?? 'member')) {
            'developer_lead' => 'team_lead',
            'recruiter' => 'hr_manager',
            default => (string)($data['role'] ?? 'member'),
        };
        if ($role === 'super_admin' && (string)($user['role'] ?? '') !== 'super_admin') {
            rvit_json_response(['ok' => false, 'error' => 'Only a Super Admin can add Super Admin operators.'], 403);
        }
        $tempPass = (string)($data['password'] ?? '') ?: ('Rvit!' . bin2hex(random_bytes(5)) . '9');
        $res = rvit_repo_save_admin_user([
            'full_name' => $data['fullName'] ?? $data['full_name'] ?? '',
            'email' => $data['email'] ?? '',
            'role' => $role,
            'password' => $tempPass,
            'is_active' => 1,
        ], $user);
        if (empty($res['ok'])) {
            rvit_json_response($res, 422);
        }
        $users = array_map('rvit_cc_format_admin_user', $res['users']);
        $created = null;
        foreach ($users as $u) {
            if ((int)$u['id'] === (int)$res['id']) {
                $created = $u;
                break;
            }
        }
        rvit_json_response(['ok' => true, 'user' => $created ?? $users[0]], 201);
    }

    if (preg_match('#^/api/rvit/cc/users/([^/]+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH', 'DELETE');
        $user = rvit_v2_require_admin('users.manage');
        $id = (int)$m[1];
        if ($method === 'DELETE') {
            $res = rvit_repo_delete_admin_user($id, $user);
            rvit_json_response($res, !empty($res['ok']) ? 200 : 422);
        }
        $stmt = rvit_db()->prepare('SELECT * FROM admin_users WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $existing = $stmt->fetch();
        if (!$existing) {
            rvit_json_response(['ok' => false, 'error' => 'User not found.'], 404);
        }
        $data = rvit_read_json_input();
        $role = isset($data['role']) ? match ((string)$data['role']) {
            'developer_lead' => 'team_lead',
            'recruiter' => 'hr_manager',
            default => (string)$data['role'],
        } : (string)$existing['role'];
        if ($role === 'super_admin' && (string)($user['role'] ?? '') !== 'super_admin') {
            rvit_json_response(['ok' => false, 'error' => 'Only a Super Admin can assign Super Admin role.'], 403);
        }
        $isActive = isset($data['status']) ? ($data['status'] === 'active' ? 1 : 0) : (int)$existing['is_active'];
        $res = rvit_repo_save_admin_user([
            'id' => $id,
            'full_name' => $data['fullName'] ?? $existing['full_name'],
            'email' => $data['email'] ?? $existing['email'],
            'role' => $role,
            'is_active' => $isActive,
        ], $user);
        rvit_json_response($res, !empty($res['ok']) ? 200 : 422);
    }

    if ($path === '/api/rvit/cc/password') {
        rvit_v2_require_method($method, 'POST');
        $user = rvit_v2_require_admin('profile.manage');
        $data = rvit_read_json_input();
        $currentPass = (string)($data['currentPassword'] ?? '');
        $newPass = (string)($data['newPassphrase'] ?? $data['newPassword'] ?? '');
        $confirmPass = (string)($data['confirmPassphrase'] ?? $data['confirmPassword'] ?? '');

        if ($currentPass === '') {
            rvit_json_response(['ok' => false, 'error' => 'Current password is required to change your passphrase.'], 422);
        }
        if ($confirmPass !== '' && !hash_equals($newPass, $confirmPass)) {
            rvit_json_response(['ok' => false, 'error' => 'New passphrase and confirmation do not match.'], 422);
        }
        $keepToken = isset($user['token']) ? (string)$user['token'] : (string)($_SESSION['rvit_admin_session_token'] ?? '');
        $res = rvit_auth_change_password((int)$user['id'], $currentPass, $newPass, $keepToken);
        rvit_json_response($res, !empty($res['ok']) ? 200 : 422);
    }

    if ($path === '/api/rvit/cc/audit') {
        rvit_v2_require_method($method, 'GET');
        rvit_v2_require_admin('audit.view');
        $rows = rvit_repo_list_activity_logs([
            'q' => $_GET['q'] ?? '',
            'date_from' => $_GET['dateFrom'] ?? $_GET['date_from'] ?? '',
        ]);
        $actorFilter = strtolower(trim((string)($_GET['actor'] ?? '')));
        $logs = array_map('rvit_cc_format_audit_log', $rows);
        if ($actorFilter !== '') {
            $logs = array_values(array_filter($logs, static fn($l) => str_contains(strtolower($l['actor']), $actorFilter)));
        }
        rvit_json_response(['ok' => true, 'logs' => $logs]);
    }

    if ($path === '/api/rvit/cc/settings') {
        rvit_v2_require_method($method, 'GET', 'PUT');
        $user = rvit_v2_require_admin('settings.manage');
        if ($method === 'GET') {
            rvit_json_response(['ok' => true, 'settings' => rvit_repo_get_system_settings()]);
        }
        rvit_json_response(['ok' => true, 'settings' => rvit_repo_update_system_settings(rvit_read_json_input(), $user)]);
    }

    if ($path === '/api/rvit/cc/seasonal') {
        rvit_v2_require_method($method, 'GET', 'PUT');
        $user = rvit_v2_require_admin();
        $role = (string)($user['role'] ?? '');
        if (
            !in_array($role, ['super_admin', 'admin', 'operations_manager', 'content_manager'], true) &&
            !rvit_user_can($user, 'settings.manage')
        ) {
            rvit_json_response(['ok' => false, 'error' => 'Insufficient permissions for this action.'], 403);
        }
        if ($method === 'GET') {
            $sys = rvit_repo_get_system_settings();
            rvit_json_response(['ok' => true, 'seasonalAtmosphere' => $sys['seasonalAtmosphere'] ?? 'auto']);
        }
        $data = rvit_read_json_input();
        $sys = rvit_repo_get_system_settings();
        $sys['seasonalAtmosphere'] = $data['seasonalAtmosphere'] ?? ($sys['seasonalAtmosphere'] ?? 'auto');
        $updated = rvit_repo_update_system_settings($sys, $user);
        rvit_json_response(['ok' => true, 'seasonalAtmosphere' => $updated['seasonalAtmosphere'] ?? 'auto']);
    }

    if ($path === '/api/rvit/cc/backup/manifest') {
        rvit_v2_require_method($method, 'GET');
        $user = rvit_v2_require_admin('backup.run');
        $m = rvit_repo_backup_manifest();
        $sys = rvit_repo_get_system_settings();
        rvit_log_activity('BACKUP_MANIFEST_VIEWED', 'backup', 'manifest', [], $user);
        $tables = [];
        $total = 0;
        foreach (($m['tableCounts'] ?? $m['tables'] ?? []) as $t => $cnt) {
            if (is_array($cnt)) {
                $tables[] = $cnt;
                $total += (int)($cnt['count'] ?? 0);
            } else {
                $tables[] = ['table' => (string)$t, 'count' => (int)$cnt];
                $total += (int)$cnt;
            }
        }
        rvit_json_response([
            'ok' => true,
            'lastBackupAt' => $sys['lastBackupAt'] ?? ($m['generatedAt'] ?? null),
            'totalRecords' => $total,
            'tables' => $tables,
        ]);
    }

    if ($path === '/api/rvit/cc/backup/export') {
        rvit_v2_require_method($method, 'GET');
        $user = rvit_v2_require_admin('backup.run');
        $format = strtolower((string)($_GET['format'] ?? 'json'));
        if ($format === 'sql') {
            $payload = rvit_repo_generate_backup_sql();
        } else {
            $jsonArr = rvit_repo_generate_backup_json();
            $payload = json_encode($jsonArr, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?: '{}';
        }
        rvit_db()->prepare(
            "INSERT INTO system_settings (setting_key, setting_value) VALUES ('last_backup_at', ?)
             ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)"
        )->execute([gmdate('c')]);
        rvit_log_activity('BACKUP_EXPORTED', 'backup', $format, ['bytes' => strlen($payload)], $user);
        $sha = hash('sha256', $payload);
        header('X-Backup-SHA256: ' . $sha);
        header('Content-Type: ' . ($format === 'sql' ? 'application/sql' : 'application/json') . '; charset=utf-8');
        header('Content-Disposition: attachment; filename="rvitians-backup-' . gmdate('Ymd-His') . '.' . $format . '"');
        echo $payload;
        exit;
    }

    if ($path === '/api/rvit/cc/backup/verify') {
        rvit_v2_require_method($method, 'POST');
        $user = rvit_v2_require_admin('backup.run');
        $data = rvit_read_json_input();
        $raw = (string)($data['rawJson'] ?? $data['payload'] ?? '');
        $decoded = json_decode($raw, true);
        if (!is_array($decoded)) {
            rvit_json_response(['ok' => false, 'checksumMatch' => false, 'computedSha256' => '', 'expectedSha256' => '', 'tableCounts' => [], 'error' => 'Invalid JSON backup payload.'], 422);
        }
        $verified = rvit_repo_verify_backup_json($decoded);
        rvit_log_activity('BACKUP_VERIFIED', 'backup', 'json', ['ok' => !empty($verified['ok'])], $user);
        $counts = [];
        foreach (($verified['tableCounts'] ?? $decoded['tables'] ?? []) as $t => $rows) {
            $counts[] = ['table' => (string)$t, 'count' => is_array($rows) ? count($rows) : (int)$rows];
        }
        rvit_json_response([
            'ok' => !empty($verified['ok']),
            'checksumMatch' => !empty($verified['checksumMatch'] ?? $verified['ok']),
            'computedSha256' => (string)($verified['computedSha256'] ?? $verified['sha256'] ?? ''),
            'expectedSha256' => (string)($verified['expectedSha256'] ?? ''),
            'tableCounts' => $counts,
            'error' => $verified['error'] ?? null,
        ]);
    }

    // --- RVITians Crew Workspace API (/api/rvit/crew/*) ---
    if ($path === '/api/rvit/crew/login') {
        rvit_v2_require_method($method, 'POST');
        $data = rvit_read_json_input();
        $identifier = (string)($data['rollNumber'] ?? $data['identifier'] ?? $data['email'] ?? '');
        $password = (string)($data['password'] ?? '');
        $res = rvit_crew_login($identifier, $password);
        if (empty($res['ok'])) {
            rvit_json_response(['ok' => false, 'error' => $res['error'] ?? 'Invalid crew credentials.'], 401);
        }
        rvit_json_response($res);
    }

    if ($path === '/api/rvit/crew/session') {
        rvit_v2_require_method($method, 'GET');
        $crew = rvit_crew_current_user();
        if ($crew === null) {
            rvit_json_response(['ok' => false, 'authenticated' => false, 'error' => 'Not signed in.'], 401);
        }
        rvit_json_response(['ok' => true, 'authenticated' => true, 'crew' => $crew, 'csrfToken' => csrf_token()]);
    }

    if ($path === '/api/rvit/crew/logout') {
        rvit_v2_require_method($method, 'POST');
        $crew = rvit_crew_current_user();
        if ($crew !== null) {
            rvit_v2_require_csrf();
        }
        rvit_crew_logout();
        rvit_json_response(['ok' => true]);
    }

    if ($path === '/api/rvit/crew/profile') {
        rvit_v2_require_method($method, 'GET', 'PATCH');
        $crew = rvit_crew_require_api();
        $empId = (int)$crew['employee_id'];
        $roll = strtoupper(trim((string)($crew['employee_code'] ?? '')));
        ensure_storage();
        $ops = rvit_load_crew_ops();
        if (!isset($ops['directoryProfiles']) || !is_array($ops['directoryProfiles'])) {
            $ops['directoryProfiles'] = [];
        }

        $buildCrewProfilePayload = static function () use ($empId, $roll, $crew, $ops): array {
            $member = rvit_people_get_member($empId, null, true) ?: [];
            $empProf = is_array($member['profile'] ?? null) ? $member['profile'] : [];
            $opsProf = ($roll !== '' && is_array($ops['directoryProfiles'][$roll] ?? null))
                ? $ops['directoryProfiles'][$roll]
                : [];
            $isSynced = !empty($opsProf['syncedAt']);
            $pick = static function (string $opsKey, mixed $fallback) use ($opsProf, $isSynced): string {
                if (array_key_exists($opsKey, $opsProf)) {
                    $val = (string)$opsProf[$opsKey];
                    if ($isSynced || trim($val) !== '') {
                        return $val;
                    }
                }
                return (string)($fallback ?? '');
            };
            $dbSkills = rvit_extract_skill_names($member['skills'] ?? []);
            $opsSkills = rvit_extract_skill_names($opsProf['skills'] ?? []);
            $skillsOut = ($isSynced && array_key_exists('skills', $opsProf))
                ? $opsSkills
                : (!empty($opsSkills) ? $opsSkills : $dbSkills);
            $avail = (string)($opsProf['availabilityStatus']
                ?? (isset($opsProf['status']) ? rvit_status_admin_to_crew((string)$opsProf['status']) : '')
                ?: ($member['availability_status'] ?? $crew['availability_status'] ?? 'available'));
            $rawRole = $pick('role', $member['designation_title'] ?? $crew['designation_title'] ?? $crew['role'] ?? '');
            $cleanRole = rvit_is_team_position_label($rawRole) ? '' : trim($rawRole);
            return [
                'name' => $pick('name', $member['full_name'] ?? $crew['full_name'] ?? ''),
                'rollNumber' => $roll !== '' ? $roll : (string)($member['employee_code'] ?? ''),
                'year' => $pick('year', $member['academic_year'] ?? $crew['academic_year'] ?? '3rd Year'),
                'branch' => $pick('branch', $member['branch'] ?? $crew['branch'] ?? 'CSE'),
                'role' => $cleanRole,
                'department' => $pick('department', $member['department_name'] ?? $crew['department_name'] ?? 'Engineering'),
                'email' => $pick('email', $member['official_email'] ?? $crew['email'] ?? ''),
                'phone' => $pick('phone', $member['phone'] ?? $crew['phone'] ?? ''),
                'githubUrl' => $pick('githubUrl', $empProf['github_url'] ?? $member['github_url'] ?? ''),
                'linkedinUrl' => $pick('linkedinUrl', $empProf['linkedin_url'] ?? $member['linkedin_url'] ?? ''),
                'portfolioUrl' => $pick('portfolioUrl', $empProf['portfolio_url'] ?? $member['portfolio_url'] ?? ''),
                'location' => $pick('location', $empProf['location'] ?? $member['location'] ?? ''),
                'bio' => $pick('bio', $empProf['bio'] ?? $member['bio'] ?? ''),
                'skills' => $skillsOut,
                'availabilityStatus' => rvit_status_admin_to_crew($avail),
                'currentProject' => (string)($ops['projects'][$roll] ?? $pick('currentProject', $member['assigned_team'] ?? $crew['assigned_team'] ?? 'Unassigned')),
            ];
        };

        $getProfileWorkRoles = static function () use (&$ops): array {
            $catalog = is_array($ops['workRoleCatalog'] ?? null) ? $ops['workRoleCatalog'] : [
                'FSD',
                'UI & UX Engineer',
                'SD',
                'AI Engineer',
                'Backend Engineer',
                'Cloud & DevOps',
                'QA / Testing',
            ];
            return array_values(array_unique(array_filter(
                $catalog,
                static fn($r): bool => trim((string)$r) !== '' && !rvit_is_team_position_label((string)$r)
            )));
        };

        if ($method === 'GET') {
            rvit_json_response([
                'ok' => true,
                'profile' => $buildCrewProfilePayload(),
                'workRoles' => $getProfileWorkRoles(),
            ]);
        }

        rvit_v2_require_csrf();
        $data = rvit_read_json_input();
        if (array_key_exists('role', $data)) {
            $incomingRole = trim((string)$data['role']);
            if ($incomingRole !== '' && rvit_is_team_position_label($incomingRole)) {
                rvit_json_response(['ok' => false, 'error' => 'Team Leader and Team Member are team positions, not work roles.'], 422);
            }
        }
        if ($roll !== '') {
            rvit_sync_employee_profile_db($roll, $data);
            $existingOps = is_array($ops['directoryProfiles'][$roll] ?? null) ? $ops['directoryProfiles'][$roll] : [];
            $nextProfile = array_merge($existingOps, ['rollNumber' => $roll, 'syncedAt' => gmdate('c')]);
            foreach (['name', 'year', 'branch', 'role', 'department', 'email', 'phone', 'location', 'bio', 'githubUrl', 'linkedinUrl', 'portfolioUrl'] as $strField) {
                if (array_key_exists($strField, $data)) {
                    $nextProfile[$strField] = trim((string)$data[$strField]);
                }
            }
            if (!empty($nextProfile['role']) && !rvit_is_team_position_label((string)$nextProfile['role'])) {
                $ops['workRoleCatalog'] = $getProfileWorkRoles();
                if (!in_array((string)$nextProfile['role'], $ops['workRoleCatalog'], true)) {
                    $ops['workRoleCatalog'][] = (string)$nextProfile['role'];
                }
            }
            if (array_key_exists('skills', $data)) {
                $nextProfile['skills'] = rvit_extract_skill_names($data['skills']);
            }
            if (array_key_exists('availabilityStatus', $data) || array_key_exists('availability_status', $data) || array_key_exists('status', $data)) {
                $rawAv = (string)($data['availabilityStatus'] ?? $data['availability_status'] ?? $data['status'] ?? 'available');
                $nextProfile['availabilityStatus'] = rvit_status_admin_to_crew($rawAv);
                $nextProfile['status'] = rvit_status_crew_to_admin($rawAv);
            }
            $ops['directoryProfiles'][$roll] = $nextProfile;
            rvit_save_crew_ops($ops);
        }
        rvit_json_response([
            'ok' => true,
            'message' => 'Profile updated.',
            'profile' => $buildCrewProfilePayload(),
            'workRoles' => $getProfileWorkRoles(),
        ]);
    }

    if ($path === '/api/rvit/crew/dashboard') {
        rvit_v2_require_method($method, 'GET');
        $crew = rvit_crew_require_api();
        $empId = (int)$crew['employee_id'];
        $dash = rvit_tasks_crew_dashboard($empId);
        $tasks = rvit_tasks_list(['employee_id' => $empId]);
        $projects = rvit_tasks_crew_projects($empId);
        $announcements = function_exists('rvit_comm_list_announcements_crew') ? rvit_comm_list_announcements_crew($empId) : [];
        $ops = rvit_load_crew_ops();
        $today = gmdate('Y-m-d');
        $mergedRoster = rvit_merged_team_roster($ops, $today);
        $roster = array_map(static function (array $m): array {
            return [
                'id' => $m['id'],
                'employee_code' => $m['rollNumber'],
                'full_name' => $m['name'],
                'official_email' => $m['email'] ?? '',
                'designation_title' => $m['role'] ?? 'Team Member',
                'department_name' => $m['department'] ?? 'Engineering',
                'academic_year' => $m['year'] ?? '',
                'branch' => $m['branch'] ?? '',
                'availability_status' => rvit_status_admin_to_crew((string)($m['status'] ?? 'available')),
                'location' => $m['location'] ?? '',
                'bio' => $m['bio'] ?? '',
                'skills' => rvit_extract_skill_names($m['skills'] ?? []),
                'github_url' => $m['githubUrl'] ?? '',
                'linkedin_url' => $m['linkedinUrl'] ?? '',
                'portfolio_url' => $m['portfolioUrl'] ?? '',
                'current_project' => $m['currentProject'] ?? 'Unassigned',
            ];
        }, $mergedRoster);
        $roll = strtoupper((string)($crew['employee_code'] ?? ''));
        $attMap = is_array($ops['attendance'] ?? null) ? $ops['attendance'] : [];
        $myAtt = $attMap[$today . ':' . $roll] ?? ['rollNumber' => $roll, 'date' => $today, 'status' => 'absent'];
        $rolesMap = is_array($ops['roles'] ?? null) ? $ops['roles'] : [];
        $accessRole = (string)($rolesMap[$roll] ?? ($crew['role'] ?? 'member'));
        $teams = is_array($ops['teams'] ?? null) ? $ops['teams'] : [];
        $alloc = rvit_crew_member_allocations($ops, $roll, $projects);
        $myTeams = $alloc['teams'];
        $allReports = is_array($ops['reports'] ?? null) ? $ops['reports'] : [];
        $myTeamIds = array_map(static fn($t) => (string)($t['id'] ?? ''), $myTeams);
        $myReports = array_values(array_filter($allReports, static function ($r) use ($myTeamIds, $roll) {
            return in_array((string)($r['teamId'] ?? ''), $myTeamIds, true) || strtoupper((string)($r['submittedByRoll'] ?? '')) === $roll;
        }));
        $canManageTeams = in_array($accessRole, ['super_admin', 'admin'], true);
        $canViewAdminOps = in_array($accessRole, ['super_admin', 'admin', 'team_leader'], true);
        $rawChannelMessages = is_array($ops['channelMessages'] ?? null) ? $ops['channelMessages'] : [];
        $visibleChannelMessages = array_values(array_filter(
            $rawChannelMessages,
            static fn($m): bool => rvit_can_access_channel((string)($m['channelId'] ?? ''), $accessRole, $roll, $ops)
        ));
        rvit_json_response([
            'ok' => true,
            'dashboard' => $dash,
            'tasks' => $tasks,
            'projects' => $projects,
            'announcements' => $announcements,
            'channelMessages' => $visibleChannelMessages,
            'roster' => $roster,
            'todayAttendance' => $myAtt,
            'myTeams' => $myTeams,
            'allTeams' => $teams,
            'soloProjects' => $alloc['soloProjects'],
            'dailyReports' => $myReports,
            'accessRole' => $accessRole,
            'workMode' => $alloc['workMode'],
            'canManageTeams' => $canManageTeams,
            'canViewAdminOps' => $canViewAdminOps,
        ]);
    }

    if (preg_match('#^/api/rvit/crew/tasks/(\d+)$#', $path, $m)) {
        rvit_v2_require_method($method, 'PATCH');
        $crew = rvit_crew_require_api();
        rvit_v2_require_csrf();
        $taskId = (int)$m[1];
        $data = rvit_read_json_input();
        if (!empty($data['comment'])) {
            $res = rvit_tasks_add_comment($taskId, 'employee', (int)$crew['employee_id'], (string)$data['comment']);
            rvit_json_response(['ok' => true, 'comment' => $res]);
        }
        if (!empty($data['deliverableUrl']) || !empty($data['deliverableNotes'])) {
            $res = rvit_tasks_submit_deliverable($taskId, $crew, [
                'deliverable_url' => (string)($data['deliverableUrl'] ?? ''),
                'notes' => (string)($data['deliverableNotes'] ?? ''),
            ]);
            rvit_json_response($res);
        }
        $nextStatus = (string)($data['status'] ?? '');
        $res = rvit_tasks_crew_transition($taskId, $crew, $nextStatus, (string)($data['note'] ?? ''));
        rvit_json_response($res);
    }

    if ($path === '/api/rvit/crew/password') {
        rvit_v2_require_method($method, 'POST');
        $crew = rvit_crew_require_api();
        rvit_v2_require_csrf();
        $data = rvit_read_json_input();
        $current = (string)($data['currentPassword'] ?? '');
        $next = (string)($data['newPassword'] ?? '');
        if (strlen($next) < 8) {
            rvit_json_response(['ok' => false, 'error' => 'New password must be at least 8 characters.'], 422);
        }
        $pdo = rvit_db();
        $st = $pdo->prepare('SELECT password_hash FROM employee_accounts WHERE id = ? LIMIT 1');
        $st->execute([(int)$crew['account_id']]);
        $hash = (string)$st->fetchColumn();
        if ($hash === '' || !password_verify($current, $hash)) {
            rvit_json_response(['ok' => false, 'error' => 'Current password is incorrect.'], 403);
        }
        $newHash = password_hash($next, PASSWORD_DEFAULT);
        $pdo->prepare('UPDATE employee_accounts SET password_hash = ?, must_change_password = 0 WHERE id = ?')
            ->execute([$newHash, (int)$crew['account_id']]);
        rvit_json_response(['ok' => true, 'message' => 'Password updated successfully.']);
    }

    $rvitCrewCanEnterAttendance = static function (array $crew, array $ops): bool {
        $roll = strtoupper(trim((string)($crew['employee_code'] ?? '')));
        $access = strtolower(trim((string)($ops['roles'][$roll] ?? ($crew['role'] ?? 'member'))));
        if (in_array($access, ['super_admin', 'admin', 'team_leader', 'team_lead', 'hr'], true)) {
            return true;
        }
        if ($roll !== '') {
            foreach ((array)($ops['teams'] ?? []) as $t) {
                if (strtoupper(trim((string)($t['leaderRollNumber'] ?? ''))) === $roll) {
                    return true;
                }
            }
        }
        $profRole = (string)($ops['directoryProfiles'][$roll]['role'] ?? $crew['designation_title'] ?? '');
        $profDept = (string)($ops['directoryProfiles'][$roll]['department'] ?? $crew['department_name'] ?? '');
        if (preg_match('/\bhr\b/i', $profRole) || preg_match('/\b(hr|human\s+resources)\b/i', $profDept)) {
            return true;
        }
        return false;
    };

    if ($path === '/api/rvit/crew/attendance') {
        rvit_v2_require_method($method, 'POST');
        $crew = rvit_crew_require_api();
        rvit_v2_require_csrf();
        ensure_storage();
        $ops = rvit_load_crew_ops();
        if (!$rvitCrewCanEnterAttendance($crew, $ops)) {
            rvit_json_response(['ok' => false, 'error' => 'Only HR, Admins, and Team Leaders can enter attendance.'], 403);
        }
        $data = rvit_read_json_input();
        $today = gmdate('Y-m-d');
        $actorRoll = strtoupper((string)($crew['employee_code'] ?? ''));
        $targetRoll = strtoupper(trim((string)($data['rollNumber'] ?? $actorRoll)));
        if ($targetRoll === '') {
            $targetRoll = $actorRoll;
        }
        $status = strtolower(trim((string)($data['status'] ?? 'present'))) === 'absent' ? 'absent' : 'present';
        $key = $today . ':' . $targetRoll;
        if (!isset($ops['attendance']) || !is_array($ops['attendance'])) {
            $ops['attendance'] = [];
        }
        $ops['attendance'][$key] = [
            'rollNumber' => $targetRoll,
            'date' => $today,
            'status' => $status,
            'markedAt' => $status === 'present' ? gmdate('c') : null,
            'markedBy' => $actorRoll,
        ];
        rvit_save_crew_ops($ops);
        rvit_json_response(['ok' => true, 'attendance' => $ops['attendance'][$key], 'message' => 'Marked ' . ucfirst($status) . ' for today.']);
    }

    if ($path === '/api/rvit/crew/project-report') {
        rvit_v2_require_method($method, 'POST');
        $crew = rvit_crew_require_api();
        rvit_v2_require_csrf();
        ensure_storage();
        $ops = rvit_load_crew_ops();
        $data = rvit_read_json_input();
        $today = gmdate('Y-m-d');
        $roll = strtoupper((string)($crew['employee_code'] ?? ''));
        $empId = (int)$crew['employee_id'];
        $teamId = trim((string)($data['teamId'] ?? ''));
        $summary = trim((string)($data['summary'] ?? ''));
        $blockers = trim((string)($data['blockers'] ?? ''));
        $progress = max(0, min(100, (int)($data['progressPercent'] ?? 0)));
        if ($summary === '') {
            rvit_json_response(['ok' => false, 'error' => 'Daily report summary is required.'], 422);
        }

        $teams = is_array($ops['teams'] ?? null) ? $ops['teams'] : [];
        $matchedTeam = null;
        if ($teamId !== '' && $teamId !== 'solo') {
            foreach ($teams as $t) {
                if ((string)($t['id'] ?? '') === $teamId) {
                    $matchedTeam = $t;
                    break;
                }
            }
            if ($matchedTeam === null) {
                rvit_json_response(['ok' => false, 'error' => 'Selected team was not found.'], 404);
            }
            $isTeamMember = strtoupper((string)($matchedTeam['leaderRollNumber'] ?? '')) === $roll
                || in_array($roll, array_map('strtoupper', (array)($matchedTeam['memberRollNumbers'] ?? [])), true);
            if (!$isTeamMember) {
                rvit_json_response(['ok' => false, 'error' => 'Only members of this team can report progress on its allocated project.'], 403);
            }
            $projectName = trim((string)($matchedTeam['projectName'] ?? ''));
            if (!rvit_is_real_project_name($projectName)) {
                rvit_json_response(['ok' => false, 'error' => 'No active project is allocated to this team.'], 422);
            }
            $repTeamId = (string)$matchedTeam['id'];
            $repTeamName = (string)$matchedTeam['name'];
        } else {
            $dbProjects = rvit_tasks_crew_projects($empId);
            $alloc = rvit_crew_member_allocations($ops, $roll, $dbProjects);
            $requestedProject = trim((string)($data['projectName'] ?? ''));
            $matchedSolo = '';
            foreach ($alloc['soloProjects'] as $sp) {
                if ($requestedProject === '' || strcasecmp($sp, $requestedProject) === 0) {
                    $matchedSolo = $sp;
                    break;
                }
            }
            if ($matchedSolo === '') {
                rvit_json_response(['ok' => false, 'error' => 'You can only report progress on solo or team projects allocated to you.'], 403);
            }
            $projectName = $matchedSolo;
            $repTeamId = 'solo-' . $roll . '-' . substr(md5(strtolower($projectName)), 0, 8);
            $repTeamName = (string)($crew['full_name'] ?? $roll) . ' (Solo)';
        }

        $report = [
            'id' => 'rep-' . time(),
            'date' => $today,
            'teamId' => $repTeamId,
            'teamName' => $repTeamName,
            'projectName' => $projectName,
            'submittedByRoll' => $roll,
            'submittedByName' => (string)($crew['full_name'] ?? $roll),
            'summary' => $summary,
            'blockers' => $blockers,
            'progressPercent' => $progress,
            'submittedAt' => gmdate('c'),
        ];
        if (!isset($ops['reports']) || !is_array($ops['reports'])) $ops['reports'] = [];
        $replaced = false;
        foreach ($ops['reports'] as $idx => $ex) {
            if (($ex['date'] ?? '') === $today && ($ex['teamId'] ?? '') === $repTeamId) {
                $ops['reports'][$idx] = $report;
                $replaced = true;
                break;
            }
        }
        if (!$replaced) array_unshift($ops['reports'], $report);
        rvit_save_crew_ops($ops);
        rvit_json_response(['ok' => true, 'report' => $report, 'message' => 'Daily project report submitted.']);
    }

    if ($path === '/api/rvit/crew/announcements/seen') {
        rvit_v2_require_method($method, 'POST');
        $crew = rvit_crew_require_api();
        rvit_v2_require_csrf();
        $empId = (int)$crew['employee_id'];
        if (function_exists('rvit_comm_list_announcements_crew') && function_exists('rvit_comm_acknowledge_announcement')) {
            $list = rvit_comm_list_announcements_crew($empId);
            foreach ($list as $a) {
                if (empty($a['acknowledged_at']) && !empty($a['id'])) {
                    rvit_comm_acknowledge_announcement((int)$a['id'], $empId);
                }
            }
        }
        rvit_json_response(['ok' => true]);
    }

    if ($path === '/api/rvit/crew/channels') {
        rvit_v2_require_method($method, 'GET', 'POST');
        $crew = rvit_crew_require_api();
        ensure_storage();
        $ops = rvit_load_crew_ops();
        if (!isset($ops['channelMessages']) || !is_array($ops['channelMessages'])) {
            $ops['channelMessages'] = [];
        }
        $roll = strtoupper((string)($crew['employee_code'] ?? ''));
        $accessRole = (string)($ops['roles'][$roll] ?? ($crew['role'] ?? 'member'));
        if ($method === 'GET') {
            $visible = array_values(array_filter(
                $ops['channelMessages'],
                static fn($m): bool => rvit_can_access_channel((string)($m['channelId'] ?? ''), $accessRole, $roll, $ops)
            ));
            rvit_json_response(['ok' => true, 'messages' => $visible]);
        }
        rvit_v2_require_csrf();
        $data = rvit_read_json_input();
        $channelId = trim((string)($data['channelId'] ?? ''));
        $body = trim((string)($data['body'] ?? ''));
        if ($channelId === '' || $channelId === 'announcements' || $body === '') {
            rvit_json_response(['ok' => false, 'error' => 'Valid channel and message body are required.'], 422);
        }
        if (!rvit_can_access_channel($channelId, $accessRole, $roll, $ops)) {
            rvit_json_response(['ok' => false, 'error' => 'You do not have access to this channel.'], 403);
        }
        $msg = [
            'id' => 'msg-' . time() . '-' . random_int(100, 999),
            'channelId' => $channelId,
            'author' => (string)($crew['full_name'] ?? $roll),
            'role' => rvit_role_label($accessRole),
            'body' => $body,
            'timestamp' => gmdate('c'),
        ];
        $ops['channelMessages'][] = $msg;
        rvit_save_crew_ops($ops);
        $visible = array_values(array_filter(
            $ops['channelMessages'],
            static fn($m): bool => rvit_can_access_channel((string)($m['channelId'] ?? ''), $accessRole, $roll, $ops)
        ));
        rvit_json_response(['ok' => true, 'message' => $msg, 'messages' => $visible]);
    }

    if ($path === '/api/rvit/crew/recruitment') {
        rvit_v2_require_method($method, 'GET');
        $crew = rvit_crew_require_api();
        $opsCheck = rvit_load_crew_ops();
        $crewRoll = strtoupper((string)($crew['employee_code'] ?? ''));
        $crewAccess = (string)($opsCheck['roles'][$crewRoll] ?? ($crew['role'] ?? 'member'));
        if (!in_array($crewAccess, ['super_admin', 'admin', 'team_leader'], true)) {
            rvit_json_response(['ok' => false, 'error' => 'Admin or Team Leader view access required.'], 403);
        }
        rvit_json_response([
            'ok' => true,
            'careers' => rvit_repo_list_careers([]),
            'positions' => rvit_repo_list_positions(),
        ]);
    }

    if (preg_match('#^/api/rvit/crew/careers/([^/]+)$#', $path, $cm)) {
        rvit_v2_require_method($method, 'PATCH');
        $crew = rvit_crew_require_api();
        rvit_v2_require_csrf();
        $opsCheck = rvit_load_crew_ops();
        $crewRoll = strtoupper((string)($crew['employee_code'] ?? ''));
        $crewAccess = (string)($opsCheck['roles'][$crewRoll] ?? ($crew['role'] ?? 'member'));
        if (!in_array($crewAccess, ['super_admin', 'admin'], true)) {
            rvit_json_response(['ok' => false, 'error' => 'Admin write access required (Team Leaders have view-only access).'], 403);
        }
        $ref = urldecode($cm[1]);
        $pdo = rvit_db();
        $st = $pdo->prepare('SELECT id FROM career_applications WHERE reference_id = ? OR id = ? LIMIT 1');
        $st->execute([$ref, is_numeric($ref) ? (int)$ref : 0]);
        $id = (int)$st->fetchColumn();
        if ($id <= 0) rvit_json_response(['ok' => false, 'error' => 'Application not found.'], 404);
        $res = rvit_repo_update_career($id, rvit_read_json_input(), ['id' => null, 'full_name' => (string)($crew['full_name'] ?? $crewRoll), 'role' => $crewAccess]);
        rvit_json_response(['ok' => true, 'career' => $res['record'] ?? null]);
    }

    if (preg_match('#^/api/rvit/(cc|crew)/team-ops(?:/(role|teams|allocate|attendance)(?:/([^/]+))?)?$#', $path, $tm)) {
        $scope = $tm[1];
        $sub = $tm[2] ?? '';
        $subId = isset($tm[3]) ? urldecode($tm[3]) : '';
        $actorIsSuperAdmin = false;
        $actorLabel = 'Admin';
        if ($scope === 'cc') {
            $admin = rvit_v2_require_admin('team.manage');
            $actorIsSuperAdmin = ($admin['role'] ?? '') === 'super_admin';
            $actorLabel = (string)($admin['full_name'] ?? $admin['role'] ?? 'Admin');
        } else {
            $crew = rvit_crew_require_api();
            if ($method !== 'GET') {
                rvit_v2_require_csrf();
            }
            $opsCheck = rvit_load_crew_ops();
            $crewRoll = strtoupper((string)($crew['employee_code'] ?? ''));
            $crewAccess = (string)($opsCheck['roles'][$crewRoll] ?? ($crew['role'] ?? 'member'));
            $canAttendance = $rvitCrewCanEnterAttendance($crew, $opsCheck);
            $actorLabel = $crewRoll !== '' ? $crewRoll : (string)($crew['full_name'] ?? 'Crew');
            if ($sub === 'attendance' && ($method === 'PATCH' || $method === 'POST')) {
                if (!$canAttendance) {
                    rvit_json_response(['ok' => false, 'error' => 'Only HR, Admins, and Team Leaders can enter attendance.'], 403);
                }
            } elseif ($method === 'GET') {
                if (!in_array($crewAccess, ['super_admin', 'admin', 'team_leader', 'hr'], true) && !$canAttendance) {
                    rvit_json_response(['ok' => false, 'error' => 'HR, Admin, or Team Leader access required.'], 403);
                }
            } elseif (!in_array($crewAccess, ['super_admin', 'admin'], true)) {
                rvit_json_response(['ok' => false, 'error' => 'Admin write access required (Team Leaders have view-only access).'], 403);
            }
            $actorIsSuperAdmin = $crewAccess === 'super_admin';
        }

        ensure_storage();
        $ops = rvit_load_crew_ops();
        $today = gmdate('Y-m-d');
        $ops['roles'] = is_array($ops['roles'] ?? null) ? $ops['roles'] : [];
        $ops['crmMembers'] = is_array($ops['crmMembers'] ?? null) ? $ops['crmMembers'] : [];
        $ops['workModes'] = is_array($ops['workModes'] ?? null) ? $ops['workModes'] : [];
        $ops['workRoleCatalog'] = array_values(array_filter(
            is_array($ops['workRoleCatalog'] ?? null) ? $ops['workRoleCatalog'] : [
                'FSD',
                'UI & UX Engineer',
                'SD',
                'AI Engineer',
                'Backend Engineer',
                'Cloud & DevOps',
                'QA / Testing',
            ],
            static fn($r): bool => trim((string)$r) !== '' && !rvit_is_team_position_label((string)$r)
        ));
        $ops['projects'] = is_array($ops['projects'] ?? null) ? $ops['projects'] : [];
        $ops['soloProjects'] = is_array($ops['soloProjects'] ?? null) ? $ops['soloProjects'] : [];
        $ops['teams'] = is_array($ops['teams'] ?? null) ? $ops['teams'] : [];
        $ops['attendance'] = is_array($ops['attendance'] ?? null) ? $ops['attendance'] : [];

        if ($sub === 'role' && $method === 'PATCH') {
            $data = rvit_read_json_input();
            $hasCatalogAction = !empty($data['addWorkRole']) || !empty($data['renameWorkRole']) || !empty($data['deleteWorkRole']);
            if (!empty($data['addWorkRole'])) {
                $newWr = trim((string)$data['addWorkRole']);
                if ($newWr !== '') {
                    if (rvit_is_team_position_label($newWr)) {
                        rvit_json_response(['ok' => false, 'error' => 'Team Leader and Team Member are team positions, not work roles.'], 422);
                    }
                    if (!in_array($newWr, $ops['workRoleCatalog'], true)) {
                        $ops['workRoleCatalog'][] = $newWr;
                        rvit_save_crew_ops($ops);
                    }
                }
            }
            if (!empty($data['renameWorkRole']) && is_array($data['renameWorkRole'])) {
                $oldWr = trim((string)($data['renameWorkRole']['oldWorkRole'] ?? ''));
                $newWr = trim((string)($data['renameWorkRole']['newWorkRole'] ?? ''));
                if ($oldWr === '' || $newWr === '') {
                    rvit_json_response(['ok' => false, 'error' => 'Both old and new work role names are required.'], 422);
                }
                if (rvit_is_team_position_label($newWr)) {
                    rvit_json_response(['ok' => false, 'error' => 'Team Leader and Team Member are team positions, not work roles.'], 422);
                }
                $updatedCatalog = [];
                $replaced = false;
                foreach ($ops['workRoleCatalog'] as $catRole) {
                    if (strcasecmp((string)$catRole, $oldWr) === 0) {
                        if (!in_array($newWr, $updatedCatalog, true)) {
                            $updatedCatalog[] = $newWr;
                        }
                        $replaced = true;
                    } elseif (!in_array((string)$catRole, $updatedCatalog, true)) {
                        $updatedCatalog[] = (string)$catRole;
                    }
                }
                if (!$replaced && !in_array($newWr, $updatedCatalog, true)) {
                    $updatedCatalog[] = $newWr;
                }
                $ops['workRoleCatalog'] = $updatedCatalog;
                if (!isset($ops['directoryProfiles']) || !is_array($ops['directoryProfiles'])) {
                    $ops['directoryProfiles'] = [];
                }
                foreach (rvit_merged_team_roster($ops, $today) as $memberRow) {
                    $mRoll = strtoupper(trim((string)($memberRow['rollNumber'] ?? '')));
                    $mRole = trim((string)($memberRow['role'] ?? ''));
                    if ($mRoll !== '' && strcasecmp($mRole, $oldWr) === 0) {
                        $existingProf = is_array($ops['directoryProfiles'][$mRoll] ?? null)
                            ? $ops['directoryProfiles'][$mRoll]
                            : ['rollNumber' => $mRoll];
                        $existingProf['role'] = $newWr;
                        $existingProf['syncedAt'] = gmdate('c');
                        $ops['directoryProfiles'][$mRoll] = $existingProf;
                        rvit_sync_employee_profile_db($mRoll, ['role' => $newWr]);
                    }
                }
                rvit_save_crew_ops($ops);
            }
            if (!empty($data['deleteWorkRole'])) {
                $delWr = trim((string)$data['deleteWorkRole']);
                if ($delWr !== '') {
                    $ops['workRoleCatalog'] = array_values(array_filter(
                        $ops['workRoleCatalog'],
                        static fn($r): bool => strcasecmp((string)$r, $delWr) !== 0
                    ));
                    rvit_save_crew_ops($ops);
                }
            }
            $roll = strtoupper(trim((string)($data['rollNumber'] ?? '')));
            if ($roll === '' && !$hasCatalogAction) {
                rvit_json_response(['ok' => false, 'error' => 'Roll number required.'], 422);
            }
            $mainSuperRoll = 'RVIT-STAFF-001';
            if ($roll !== '' && isset($data['accessRole'])) {
                $nextRole = (string)$data['accessRole'];
                if ($roll === $mainSuperRoll && $nextRole !== 'super_admin') {
                    rvit_json_response(['ok' => false, 'error' => 'The main Super Admin cannot be removed or demoted by anyone (including himself).'], 403);
                }
                if (in_array($nextRole, ['super_admin', 'admin'], true) && !$actorIsSuperAdmin) {
                    rvit_json_response(['ok' => false, 'error' => 'Only Super Admin can assign Super Admin or Admin access.'], 403);
                }
                if (in_array($nextRole, ['super_admin', 'admin', 'team_leader', 'crm', 'member'], true)) {
                    $ops['roles'][$roll] = $nextRole;
                }
            }
            if (array_key_exists('isCrm', $data)) {
                $crmList = array_values(array_unique(array_map(
                    static fn($r) => strtoupper(trim((string)$r)),
                    (array)($ops['crmMembers'] ?? [])
                )));
                if (!empty($data['isCrm'])) {
                    if (!in_array($roll, $crmList, true)) {
                        $crmList[] = $roll;
                    }
                } else {
                    $crmList = array_values(array_filter($crmList, static fn($r) => $r !== $roll));
                    if (($ops['roles'][$roll] ?? '') === 'crm') {
                        unset($ops['roles'][$roll]);
                    }
                }
                $ops['crmMembers'] = $crmList;
            }
            if ($roll !== '' && (isset($data['workRole']) || isset($data['role']))) {
                $wr = trim((string)($data['workRole'] ?? $data['role'] ?? ''));
                if ($wr !== '') {
                    if (rvit_is_team_position_label($wr)) {
                        rvit_json_response(['ok' => false, 'error' => 'Team Leader and Team Member are team positions, not work roles.'], 422);
                    }
                    if (!isset($ops['directoryProfiles']) || !is_array($ops['directoryProfiles'])) {
                        $ops['directoryProfiles'] = [];
                    }
                    $existingProf = is_array($ops['directoryProfiles'][$roll] ?? null) ? $ops['directoryProfiles'][$roll] : ['rollNumber' => $roll];
                    $existingProf['role'] = $wr;
                    $existingProf['syncedAt'] = gmdate('c');
                    $ops['directoryProfiles'][$roll] = $existingProf;
                    if (!in_array($wr, $ops['workRoleCatalog'], true)) {
                        $ops['workRoleCatalog'][] = $wr;
                    }
                    rvit_sync_employee_profile_db($roll, ['role' => $wr]);
                }
            }
            if ($roll !== '' && isset($data['workMode']) && in_array($data['workMode'], ['team', 'solo', 'both'], true)) {
                $ops['workModes'][$roll] = (string)$data['workMode'];
            }
            if (array_key_exists('soloProjects', $data) && is_array($data['soloProjects'])) {
                $ops['soloProjects'][$roll] = array_values(array_unique(array_filter(array_map(
                    static fn($p) => trim((string)$p),
                    $data['soloProjects']
                ), static fn($p) => rvit_is_real_project_name($p))));
            } elseif (array_key_exists('soloProject', $data)) {
                $sp = trim((string)$data['soloProject']);
                $ops['soloProjects'][$roll] = rvit_is_real_project_name($sp) ? [$sp] : [];
            }
            if (isset($data['currentProject']) && trim((string)$data['currentProject']) !== '') {
                $cp = trim((string)$data['currentProject']);
                $ops['projects'][$roll] = $cp;
                if (($ops['workModes'][$roll] ?? '') === 'solo' && rvit_is_real_project_name($cp)) {
                    $ops['soloProjects'][$roll] = [$cp];
                }
            }
            rvit_save_crew_ops($ops);
        } elseif ($sub === 'teams' && $method === 'POST') {
            $data = rvit_read_json_input();
            $name = trim((string)($data['name'] ?? ''));
            $projectName = trim((string)($data['projectName'] ?? ''));
            $leaderRoll = strtoupper(trim((string)($data['leaderRollNumber'] ?? '')));
            $memberRolls = array_values(array_unique(array_filter(array_map(
                static fn($r) => strtoupper(trim((string)$r)),
                (array)($data['memberRollNumbers'] ?? [])
            ))));
            if ($name === '' || $leaderRoll === '') {
                rvit_json_response(['ok' => false, 'error' => 'Team name and team leader are required.'], 422);
            }
            if (!in_array($leaderRoll, $memberRolls, true)) {
                array_unshift($memberRolls, $leaderRoll);
            }
            $id = !empty($data['id']) ? (string)$data['id'] : ('team-' . time());
            $teamRec = [
                'id' => $id,
                'name' => $name,
                'projectName' => $projectName,
                'status' => $projectName !== '' ? 'on_project' : 'available',
                'leaderRollNumber' => $leaderRoll,
                'memberRollNumbers' => $memberRolls,
                'createdAt' => gmdate('c'),
            ];
            $replaced = false;
            foreach ($ops['teams'] as $idx => $existingTeam) {
                if (($existingTeam['id'] ?? '') === $id) {
                    $ops['teams'][$idx] = $teamRec;
                    $replaced = true;
                    break;
                }
            }
            if (!$replaced) {
                array_unshift($ops['teams'], $teamRec);
            }
            if (($ops['roles'][$leaderRoll] ?? 'member') === 'member') {
                $ops['roles'][$leaderRoll] = 'team_leader';
            }
            foreach ($memberRolls as $mr) {
                $hasSolo = !empty($ops['soloProjects'][$mr]);
                $ops['workModes'][$mr] = $hasSolo ? 'both' : 'team';
                if ($projectName !== '') {
                    $ops['projects'][$mr] = $projectName;
                }
            }
            rvit_save_crew_ops($ops);
        } elseif ($sub === 'allocate' && $method === 'PATCH') {
            $data = rvit_read_json_input();
            $teamId = trim((string)($data['teamId'] ?? ''));
            $targetRoll = strtoupper(trim((string)($data['rollNumber'] ?? '')));
            if ($teamId === '' && $targetRoll !== '') {
                $soloName = trim((string)($data['soloProject'] ?? $data['projectName'] ?? ''));
                $currentSolo = is_array($ops['soloProjects'][$targetRoll] ?? null) ? $ops['soloProjects'][$targetRoll] : [];
                if (array_key_exists('soloProjects', $data) && is_array($data['soloProjects'])) {
                    $ops['soloProjects'][$targetRoll] = array_values(array_unique(array_filter(array_map(
                        static fn($p) => trim((string)$p),
                        $data['soloProjects']
                    ), static fn($p) => rvit_is_real_project_name($p))));
                } elseif (rvit_is_real_project_name($soloName)) {
                    if (!in_array($soloName, $currentSolo, true)) {
                        $currentSolo[] = $soloName;
                    }
                    $ops['soloProjects'][$targetRoll] = $currentSolo;
                } else {
                    $ops['soloProjects'][$targetRoll] = [];
                }
                $allocAfter = rvit_crew_member_allocations($ops, $targetRoll);
                $ops['workModes'][$targetRoll] = $allocAfter['workMode'];
                rvit_save_crew_ops($ops);
            } else {
                $projectName = trim((string)($data['projectName'] ?? ''));
                $found = false;
                foreach ($ops['teams'] as $idx => $t) {
                    if (($t['id'] ?? '') === $teamId) {
                        $ops['teams'][$idx]['projectName'] = $projectName;
                        $ops['teams'][$idx]['status'] = $projectName !== '' ? 'on_project' : 'available';
                        foreach ((array)($t['memberRollNumbers'] ?? []) as $mr) {
                            $mrUp = strtoupper((string)$mr);
                            if (empty($ops['soloProjects'][$mrUp])) {
                                $ops['projects'][$mrUp] = $projectName !== '' ? $projectName : 'Available — Bench';
                            }
                        }
                        $found = true;
                        break;
                    }
                }
                if (!$found) rvit_json_response(['ok' => false, 'error' => 'Team not found.'], 404);
                rvit_save_crew_ops($ops);
            }
        } elseif ($sub === 'teams' && $method === 'DELETE' && $subId !== '') {
            $ops['teams'] = array_values(array_filter($ops['teams'], static fn($t) => ($t['id'] ?? '') !== $subId));
            rvit_save_crew_ops($ops);
        } elseif ($sub === 'attendance' && ($method === 'PATCH' || $method === 'POST')) {
            $data = rvit_read_json_input();
            $attStatus = strtolower(trim((string)($data['status'] ?? 'present'))) === 'absent' ? 'absent' : 'present';
            $attDate = trim((string)($data['date'] ?? $today));
            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $attDate)) {
                $attDate = $today;
            }
            $targetRolls = [];
            if (!empty($data['rollNumbers']) && is_array($data['rollNumbers'])) {
                foreach ($data['rollNumbers'] as $r) {
                    $ru = strtoupper(trim((string)$r));
                    if ($ru !== '') $targetRolls[] = $ru;
                }
            } elseif (!empty($data['rollNumber'])) {
                $ru = strtoupper(trim((string)$data['rollNumber']));
                if ($ru !== '') $targetRolls[] = $ru;
            }
            if (empty($targetRolls)) {
                rvit_json_response(['ok' => false, 'error' => 'Employee roll number is required to enter attendance.'], 422);
            }
            foreach (array_values(array_unique($targetRolls)) as $tRoll) {
                $key = $attDate . ':' . $tRoll;
                $ops['attendance'][$key] = [
                    'rollNumber' => $tRoll,
                    'date' => $attDate,
                    'status' => $attStatus,
                    'markedAt' => $attStatus === 'present' ? gmdate('c') : null,
                    'markedBy' => $actorLabel,
                ];
            }
            rvit_save_crew_ops($ops);
        }

        $membersOut = rvit_merged_team_roster($ops, $today);
        $workRolesOut = array_values(array_unique(array_filter(
            array_merge(
                $ops['workRoleCatalog'],
                array_map(static fn(array $m): string => trim((string)($m['role'] ?? '')), $membersOut)
            ),
            static fn(string $r): bool => $r !== '' && !rvit_is_team_position_label($r)
        )));
        $projectsOut = array_map(static fn(array $p): array => [
            'id' => (string)$p['id'],
            'projectCode' => (string)($p['projectCode'] ?? ''),
            'title' => (string)($p['title'] ?? ''),
            'clientName' => (string)($p['clientName'] ?? ''),
            'status' => (string)($p['status'] ?? 'in_development'),
        ], rvit_repo_list_active_projects(['include_archived' => false]));

        rvit_json_response([
            'ok' => true,
            'todayDate' => $today,
            'members' => $membersOut,
            'workRoles' => $workRolesOut,
            'teams' => $ops['teams'],
            'projects' => $projectsOut,
            'dailyReports' => is_array($ops['reports'] ?? null) ? $ops['reports'] : [],
        ]);
    }

    if ($path === '/api/rvit/cc/tasks') {
        if ($method === 'GET') {
            rvit_v2_require_admin('tasks.manage');
            rvit_json_response(['ok' => true, 'tasks' => rvit_tasks_list([])]);
        }
        if ($method === 'POST') {
            $admin = rvit_v2_require_admin('tasks.manage');
            rvit_v2_require_csrf();
            $data = rvit_read_json_input();
            $res = rvit_tasks_create($data, $admin, 'admin');
            rvit_json_response($res, !empty($res['ok']) ? 200 : 422);
        }
        rvit_v2_require_method($method, 'GET');
    }

    if (preg_match('#^/api/rvit/cc/tasks/(\d+)$#', $path, $ctm)) {
        rvit_v2_require_method($method, 'PATCH');
        $admin = rvit_v2_require_admin('tasks.manage');
        rvit_v2_require_csrf();
        $taskId = (int)$ctm[1];
        $data = rvit_read_json_input();
        if (!empty($data['comment'])) {
            $cres = rvit_tasks_add_comment($taskId, 'admin', !empty($admin['id']) ? (int)$admin['id'] : null, (string)$data['comment']);
            if (empty($data['status']) && empty($data['priority']) && empty($data['title'])) {
                rvit_json_response(['ok' => true, 'comment' => $cres, 'task' => rvit_tasks_get($taskId)]);
            }
        }
        $res = rvit_tasks_update_admin($taskId, $data, $admin);
        rvit_json_response($res, !empty($res['ok']) ? 200 : 422);
    }

    if ($path === '/api/rvit/cc/channels' || preg_match('#^/api/rvit/cc/channels/([^/]+)$#', $path, $chm)) {
        ensure_storage();
        $opsFile = dirname(__DIR__) . '/storage/crew_ops.json';
        $ops = rvit_load_crew_ops();
        if (!isset($ops['channelMessages']) || !is_array($ops['channelMessages'])) {
            $ops['channelMessages'] = [];
        }
        if ($method === 'GET') {
            $admin = rvit_v2_require_admin('communication.manage');
            $adminRole = (string)($admin['role'] ?? '');
            $adminRoll = strtoupper((string)($admin['employee_code'] ?? ''));
            $visible = array_values(array_filter(
                $ops['channelMessages'],
                static fn($m): bool => rvit_can_access_channel((string)($m['channelId'] ?? ''), $adminRole, $adminRoll, $ops)
            ));
            rvit_json_response(['ok' => true, 'messages' => $visible]);
        }
        if ($method === 'POST') {
            $admin = rvit_v2_require_admin('communication.manage');
            rvit_v2_require_csrf();
            $data = rvit_read_json_input();
            $channelId = trim((string)($data['channelId'] ?? ''));
            $body = trim((string)($data['body'] ?? ''));
            if ($channelId === '' || $body === '') {
                rvit_json_response(['ok' => false, 'error' => 'Channel and message body are required.'], 422);
            }
            $adminRole = (string)($admin['role'] ?? '');
            $adminRoll = strtoupper((string)($admin['employee_code'] ?? ''));
            if (!rvit_can_access_channel($channelId, $adminRole, $adminRoll, $ops)) {
                rvit_json_response(['ok' => false, 'error' => 'You do not have access to post in this channel.'], 403);
            }
            $msg = [
                'id' => 'msg-' . time() . '-' . random_int(100, 999),
                'channelId' => $channelId,
                'author' => (string)($admin['full_name'] ?? 'Command Center Admin'),
                'role' => rvit_role_label($adminRole !== '' ? $adminRole : 'admin'),
                'body' => $body,
                'timestamp' => gmdate('c'),
            ];
            $ops['channelMessages'][] = $msg;
            rvit_save_crew_ops($ops);
            $visible = array_values(array_filter(
                $ops['channelMessages'],
                static fn($m): bool => rvit_can_access_channel((string)($m['channelId'] ?? ''), $adminRole, $adminRoll, $ops)
            ));
            rvit_json_response(['ok' => true, 'message' => $msg, 'messages' => $visible]);
        }
        if ($method === 'DELETE' && !empty($chm[1])) {
            $admin = rvit_v2_require_admin('communication.manage');
            rvit_v2_require_csrf();
            $targetId = urldecode($chm[1]);
            $adminRole = (string)($admin['role'] ?? '');
            $adminRoll = strtoupper((string)($admin['employee_code'] ?? ''));
            $foundMsg = null;
            foreach ($ops['channelMessages'] as $m) {
                if ((string)($m['id'] ?? '') === $targetId) {
                    $foundMsg = $m;
                    break;
                }
            }
            if ($foundMsg === null) {
                rvit_json_response(['ok' => false, 'error' => 'Message not found.'], 404);
            }
            if (!rvit_can_access_channel((string)($foundMsg['channelId'] ?? ''), $adminRole, $adminRoll, $ops)) {
                rvit_json_response(['ok' => false, 'error' => 'You do not have access to delete messages in this channel.'], 403);
            }
            $ops['channelMessages'] = array_values(array_filter(
                $ops['channelMessages'],
                static fn($m): bool => (string)($m['id'] ?? '') !== $targetId
            ));
            rvit_save_crew_ops($ops);
            $visible = array_values(array_filter(
                $ops['channelMessages'],
                static fn($m): bool => rvit_can_access_channel((string)($m['channelId'] ?? ''), $adminRole, $adminRoll, $ops)
            ));
            rvit_json_response(['ok' => true, 'messages' => $visible]);
        }
        rvit_v2_require_method($method, 'GET');
    }

    if ($path === '/api/rvit/cc/team-members' || preg_match('#^/api/rvit/cc/team-members/([^/]+)$#', $path, $tmm)) {
        ensure_storage();
        $ops = rvit_load_crew_ops();
        if (!isset($ops['directoryProfiles']) || !is_array($ops['directoryProfiles'])) {
            $ops['directoryProfiles'] = [];
        }
        if ($method === 'GET') {
            rvit_v2_require_admin('team.view');
            rvit_json_response([
                'ok' => true,
                'members' => rvit_merged_team_roster($ops),
                'removedRolls' => array_values((array)($ops['removedMembers'] ?? [])),
            ]);
        }
        if ($method === 'POST') {
            $admin = rvit_v2_require_admin('team.manage');
            rvit_v2_require_csrf();
            $data = rvit_read_json_input();
            $roll = strtoupper(trim((string)($data['rollNumber'] ?? ('RVIT-EXT-' . random_int(100, 999)))));
            $name = trim((string)($data['name'] ?? ''));
            if ($name === '') {
                rvit_json_response(['ok' => false, 'error' => 'Member name is required.'], 422);
            }
            $requestedAccess = (string)($data['accessRole'] ?? 'member');
            if (!in_array($requestedAccess, ['super_admin', 'admin', 'team_leader', 'crm', 'member'], true)) {
                $requestedAccess = 'member';
            }
            if (in_array($requestedAccess, ['super_admin', 'admin'], true) && (string)($admin['role'] ?? '') !== 'super_admin') {
                rvit_json_response(['ok' => false, 'error' => 'Only Super Admin can add Super Admin or Admin members.'], 403);
            }
            $rec = array_merge($data, ['rollNumber' => $roll, 'id' => $data['id'] ?? ('tm-' . $roll), 'accessRole' => $requestedAccess]);
            $ops['directoryProfiles'][$roll] = $rec;
            $ops['roles'][$roll] = $roll === 'RVIT-STAFF-001' ? 'super_admin' : $requestedAccess;
            if (!empty($ops['removedMembers']) && is_array($ops['removedMembers'])) {
                $ops['removedMembers'] = array_values(array_filter($ops['removedMembers'], static fn($r) => strtoupper((string)$r) !== $roll));
            }
            rvit_save_crew_ops($ops);
            try {
                $pdo = rvit_db();
                $chkEmp = $pdo->prepare('SELECT id FROM employees WHERE UPPER(employee_code) = ? LIMIT 1');
                $chkEmp->execute([$roll]);
                $empId = $chkEmp->fetchColumn();
                $empEmail = strtolower(trim((string)($data['email'] ?? '')));
                if ($empEmail === '' || !filter_var($empEmail, FILTER_VALIDATE_EMAIL)) {
                    $empEmail = strtolower($roll) . '@rvitians.com';
                }
                if (!$empId) {
                    $deptId = null;
                    $deptName = trim((string)($data['department'] ?? ''));
                    if ($deptName !== '') {
                        $dStmt = $pdo->prepare('SELECT id FROM departments WHERE LOWER(name) = LOWER(?) LIMIT 1');
                        $dStmt->execute([$deptName]);
                        $deptId = $dStmt->fetchColumn() ?: null;
                    }
                    $pdo->prepare(
                        'INSERT IGNORE INTO employees (employee_code, full_name, official_email, phone, department_id, availability_status, account_status, academic_year, branch)
                         VALUES (?, ?, ?, ?, ?, "available", "invited", ?, ?)'
                    )->execute([
                        $roll,
                        $name,
                        $empEmail,
                        trim((string)($data['phone'] ?? '')),
                        $deptId,
                        trim((string)($data['year'] ?? '')),
                        trim((string)($data['branch'] ?? '')),
                    ]);
                    $empId = (int)$pdo->lastInsertId();
                }
                if ($empId) {
                    $acctRole = in_array($requestedAccess, ['team_leader', 'team_lead'], true) ? 'team_lead' : 'crew_member';
                    $pdo->prepare(
                        'INSERT IGNORE INTO employee_accounts (employee_id, email, password_hash, role, is_active)
                         VALUES (?, ?, "", ?, 0)'
                    )->execute([$empId, $empEmail, $acctRole]);
                }
            } catch (Throwable) {
                // Keep JSON roster save working even if DB provisioning hits a constraint.
            }
            rvit_json_response(['ok' => true, 'member' => $rec, 'members' => rvit_merged_team_roster($ops)]);
        }
        if ($method === 'PATCH' && !empty($tmm[1])) {
            $admin = rvit_v2_require_admin('team.manage');
            rvit_v2_require_csrf();
            $roll = strtoupper(urldecode($tmm[1]));
            $data = rvit_read_json_input();
            if ($roll === 'RVIT-STAFF-001' && isset($data['accessRole']) && $data['accessRole'] !== 'super_admin') {
                rvit_json_response(['ok' => false, 'error' => 'The main Super Admin cannot be demoted or removed by anyone (including himself).'], 403);
            }
            $existing = is_array($ops['directoryProfiles'][$roll] ?? null) ? $ops['directoryProfiles'][$roll] : ['rollNumber' => $roll];
            if (isset($data['skills'])) {
                $data['skills'] = rvit_extract_skill_names($data['skills']);
            }
            if (isset($data['status'])) {
                $data['status'] = rvit_status_crew_to_admin((string)$data['status']);
                $data['availabilityStatus'] = rvit_status_admin_to_crew($data['status']);
            }
            $ops['directoryProfiles'][$roll] = array_merge($existing, $data, ['rollNumber' => $roll, 'syncedAt' => gmdate('c')]);
            rvit_sync_employee_profile_db($roll, $data);
            if (isset($data['accessRole']) && in_array($data['accessRole'], ['super_admin', 'admin', 'team_leader', 'crm', 'member'], true)) {
                if (in_array($data['accessRole'], ['super_admin', 'admin'], true) && (string)($admin['role'] ?? '') !== 'super_admin') {
                    rvit_json_response(['ok' => false, 'error' => 'Only Super Admin can assign Super Admin or Admin access.'], 403);
                }
                $ops['roles'][$roll] = $roll === 'RVIT-STAFF-001' ? 'super_admin' : (string)$data['accessRole'];
            }
            rvit_save_crew_ops($ops);
            $mergedList = rvit_merged_team_roster($ops);
            $savedMember = $ops['directoryProfiles'][$roll];
            foreach ($mergedList as $item) {
                if (strtoupper((string)($item['rollNumber'] ?? '')) === $roll) {
                    $savedMember = $item;
                    break;
                }
            }
            rvit_json_response(['ok' => true, 'member' => $savedMember, 'members' => $mergedList]);
        }
        if ($method === 'DELETE' && !empty($tmm[1])) {
            $admin = rvit_v2_require_admin('team.manage');
            rvit_v2_require_csrf();
            $roll = strtoupper(urldecode($tmm[1]));
            if ($roll === 'RVIT-STAFF-001') {
                rvit_json_response(['ok' => false, 'error' => 'The main Super Admin cannot be removed by anyone (including himself).'], 403);
            }
            $targetRole = (string)($ops['roles'][$roll] ?? 'member');
            if (in_array($targetRole, ['super_admin', 'admin'], true) && (string)($admin['role'] ?? '') !== 'super_admin') {
                rvit_json_response(['ok' => false, 'error' => 'Only Super Admin can remove Super Admin or Admin members.'], 403);
            }
            unset($ops['directoryProfiles'][$roll], $ops['roles'][$roll]);
            $removed = is_array($ops['removedMembers'] ?? null) ? $ops['removedMembers'] : [];
            $removed[] = $roll;
            $ops['removedMembers'] = array_values(array_unique(array_map('strtoupper', $removed)));
            rvit_save_crew_ops($ops);
            rvit_json_response(['ok' => true, 'members' => rvit_merged_team_roster($ops)]);
        }
        rvit_v2_require_method($method, 'GET');
    }

    if ($path === '/api/rvit/cc/announcements' || preg_match('#^/api/rvit/cc/announcements/(\d+)$#', $path, $anm)) {
        if ($method === 'GET') {
            rvit_v2_require_admin('communication.manage');
            $list = function_exists('rvit_comm_list_announcements_admin')
                ? rvit_comm_list_announcements_admin(false)
                : [];
            rvit_json_response(['ok' => true, 'announcements' => $list]);
        }
        if ($method === 'POST') {
            $admin = rvit_v2_require_admin('announcements.manage');
            if (!in_array((string)($admin['role'] ?? ''), ['super_admin', 'admin'], true)) {
                rvit_json_response(['ok' => false, 'error' => 'Only Admin and Super Admin can publish announcements.'], 403);
            }
            rvit_v2_require_csrf();
            $res = function_exists('rvit_comm_create_announcement')
                ? rvit_comm_create_announcement(rvit_read_json_input(), $admin)
                : ['ok' => false, 'error' => 'Announcements module unavailable.'];
            rvit_json_response($res, !empty($res['ok']) ? 200 : 422);
        }
        if ($method === 'DELETE' && !empty($anm[1])) {
            $admin = rvit_v2_require_admin('announcements.manage');
            if (!in_array((string)($admin['role'] ?? ''), ['super_admin', 'admin'], true)) {
                rvit_json_response(['ok' => false, 'error' => 'Only Admin and Super Admin can delete announcements.'], 403);
            }
            rvit_v2_require_csrf();
            $annId = (int)$anm[1];
            $pdo = rvit_db();
            $pdo->prepare('DELETE FROM announcement_recipients WHERE announcement_id = ?')->execute([$annId]);
            $pdo->prepare('DELETE FROM announcements WHERE id = ?')->execute([$annId]);
            rvit_json_response(['ok' => true]);
        }
        rvit_v2_require_method($method, 'GET');
    }

    rvit_json_response(['ok' => false, 'error' => 'API endpoint not found.', 'code' => 'NOT_FOUND'], 404);
} catch (InvalidArgumentException $e) {
    rvit_json_response(['ok' => false, 'error' => $e->getMessage(), 'code' => 'VALIDATION_ERROR'], 422);
} catch (Throwable $e) {
    error_log('[rvit-api] ' . get_class($e) . ': ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
    rvit_json_response(['ok' => false, 'error' => 'An unexpected server error occurred. Please try again later.', 'code' => 'INTERNAL_ERROR'], 500);
}
