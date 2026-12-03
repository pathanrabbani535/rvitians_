<?php
declare(strict_types=1);

/**
 * RVITians Command Center — Website CMS, Social Media & Talksy AI PDO Repository (Phase 2)
 */

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/auth.php';
require_once __DIR__ . '/scoping_engine.php';

// ---------------------------------------------------------------------------
// Portfolio Projects CMS
// ---------------------------------------------------------------------------

function rvit_repo_list_portfolio(bool $publishedOnly = false): array
{
    $pdo = rvit_db();
    $sql = $publishedOnly
        ? 'SELECT * FROM portfolio_projects WHERE status = "published" ORDER BY sort_order ASC, id ASC'
        : 'SELECT * FROM portfolio_projects ORDER BY sort_order ASC, id ASC';
    $rows = $pdo->query($sql)->fetchAll() ?: [];
    return array_map(static function (array $r): array {
        $r['highlights'] = json_decode((string)($r['highlights_json'] ?? '[]'), true) ?: [];
        $r['stack'] = json_decode((string)($r['stack_json'] ?? '[]'), true) ?: [];
        $r['is_featured'] = (bool)$r['is_featured'];
        return $r;
    }, $rows);
}

function rvit_repo_save_portfolio(array $input, array $actor): array
{
    $title = rvit_clean_text($input['title'] ?? '', 200);
    $short = rvit_clean_text($input['short_description'] ?? '', 2000);
    if ($title === '' || $short === '') {
        return ['ok' => false, 'error' => 'Title and short description are required.'];
    }

    $id = (int)($input['id'] ?? 0);
    $slug = rvit_slugify((string)($input['slug'] ?? '') ?: $title, 'project');
    $allowedStates = ['published', 'draft', 'unpublished', 'archived'];
    $status = in_array($input['status'] ?? '', $allowedStates, true) ? (string)$input['status'] : 'published';
    $highlights = is_array($input['highlights'] ?? null)
        ? array_values(array_filter(array_map(static fn($x) => rvit_clean_text($x, 140), $input['highlights'])))
        : array_values(array_filter(array_map('trim', explode("\n", (string)($input['highlights_text'] ?? '')))));
    $stack = is_array($input['stack'] ?? null)
        ? array_values(array_filter(array_map(static fn($x) => rvit_clean_text($x, 60), $input['stack'])))
        : array_values(array_filter(array_map('trim', explode(',', (string)($input['stack_text'] ?? '')))));
    $actorName = rvit_clean_text((string)($actor['full_name'] ?? 'Admin'), 120);

    $pdo = rvit_db();
    if ($id > 0) {
        $stmt = $pdo->prepare(
            'UPDATE portfolio_projects
             SET slug = ?, classification = ?, type_label = ?, category = ?, endpoint = ?, title = ?,
                 short_description = ?, full_description = ?, highlights_json = ?, stack_json = ?,
                 image_url = ?, live_url = ?, github_url = ?, is_featured = ?, status = ?,
                 seo_title = ?, seo_description = ?, sort_order = ?, updated_by_name = ?
             WHERE id = ?'
        );
        $stmt->execute([
            $slug,
            rvit_clean_text($input['classification'] ?? 'Delivered Real Project', 100),
            rvit_clean_text($input['type_label'] ?? 'Real Production Project', 100),
            rvit_clean_text($input['category'] ?? 'Web Applications', 100),
            rvit_clean_text($input['endpoint'] ?? '', 180),
            $title,
            $short,
            rvit_clean_text($input['full_description'] ?? '', 5000),
            json_encode($highlights, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            json_encode($stack, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            rvit_clean_text($input['image_url'] ?? 'assets/images/hero_saas_enterprise.jpg', 255),
            rvit_clean_text($input['live_url'] ?? '', 255),
            rvit_clean_text($input['github_url'] ?? '', 255),
            !empty($input['is_featured']) ? 1 : 0,
            $status,
            rvit_clean_text($input['seo_title'] ?? '', 180),
            rvit_clean_text($input['seo_description'] ?? '', 320),
            (int)($input['sort_order'] ?? 0),
            $actorName,
            $id,
        ]);
        rvit_log_activity('PORTFOLIO_UPDATED', 'portfolio_project', $slug, ['id' => $id, 'status' => $status], $actor);
    } else {
        $maxOrder = (int)$pdo->query('SELECT COALESCE(MAX(sort_order), 0) FROM portfolio_projects')->fetchColumn();
        $stmt = $pdo->prepare(
            'INSERT INTO portfolio_projects
            (slug, classification, type_label, category, endpoint, title, short_description, full_description,
             highlights_json, stack_json, image_url, live_url, github_url, is_featured, status, seo_title, seo_description, sort_order, updated_by_name)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $slug,
            rvit_clean_text($input['classification'] ?? 'Delivered Real Project', 100),
            rvit_clean_text($input['type_label'] ?? 'Real Production Project', 100),
            rvit_clean_text($input['category'] ?? 'Web Applications', 100),
            rvit_clean_text($input['endpoint'] ?? '', 180),
            $title,
            $short,
            rvit_clean_text($input['full_description'] ?? '', 5000),
            json_encode($highlights, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            json_encode($stack, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            rvit_clean_text($input['image_url'] ?? 'assets/images/hero_saas_enterprise.jpg', 255),
            rvit_clean_text($input['live_url'] ?? '', 255),
            rvit_clean_text($input['github_url'] ?? '', 255),
            !empty($input['is_featured']) ? 1 : 0,
            $status,
            rvit_clean_text($input['seo_title'] ?? '', 180),
            rvit_clean_text($input['seo_description'] ?? '', 320),
            isset($input['sort_order']) ? (int)$input['sort_order'] : ($maxOrder + 1),
            $actorName,
        ]);
        $id = (int)$pdo->lastInsertId();
        rvit_log_activity('PORTFOLIO_CREATED', 'portfolio_project', $slug, ['id' => $id], $actor);
    }

    return ['ok' => true, 'id' => $id, 'items' => rvit_repo_list_portfolio(false)];
}

function rvit_repo_delete_portfolio(int $id, array $actor): array
{
    $pdo = rvit_db();
    $pdo->prepare('DELETE FROM portfolio_projects WHERE id = ?')->execute([$id]);
    rvit_log_activity('PORTFOLIO_DELETED', 'portfolio_project', (string)$id, [], $actor);
    return ['ok' => true, 'items' => rvit_repo_list_portfolio(false)];
}

// ---------------------------------------------------------------------------
// Services CMS
// ---------------------------------------------------------------------------

function rvit_repo_list_services(bool $publishedOnly = false): array
{
    $pdo = rvit_db();
    $sql = $publishedOnly
        ? 'SELECT * FROM services WHERE status = "published" ORDER BY sort_order ASC, id ASC'
        : 'SELECT * FROM services ORDER BY sort_order ASC, id ASC';
    return $pdo->query($sql)->fetchAll() ?: [];
}

function rvit_repo_save_service(array $input, array $actor): array
{
    $title = rvit_clean_text($input['title'] ?? '', 160);
    $summary = rvit_clean_text($input['summary'] ?? '', 1500);
    if ($title === '' || $summary === '') {
        return ['ok' => false, 'error' => 'Service title and summary are required.'];
    }

    $id = (int)($input['id'] ?? 0);
    $slug = rvit_slugify((string)($input['slug'] ?? '') ?: $title, 'service');
    $allowedStates = ['published', 'draft', 'unpublished', 'archived'];
    $status = in_array($input['status'] ?? '', $allowedStates, true) ? (string)$input['status'] : 'published';
    $actorName = rvit_clean_text((string)($actor['full_name'] ?? 'Admin'), 120);
    $pdo = rvit_db();

    if ($id > 0) {
        $pdo->prepare(
            'UPDATE services SET service_number = ?, slug = ?, title = ?, summary = ?, details = ?, icon_key = ?, cta_text = ?, cta_url = ?, status = ?, sort_order = ?, updated_by_name = ? WHERE id = ?'
        )->execute([
            rvit_clean_text($input['service_number'] ?? '01', 10),
            $slug,
            $title,
            $summary,
            rvit_clean_text($input['details'] ?? '', 4000),
            rvit_clean_text($input['icon_key'] ?? 'code', 60),
            rvit_clean_text($input['cta_text'] ?? 'Discuss Service', 80),
            rvit_clean_text($input['cta_url'] ?? 'chat.php', 255),
            $status,
            (int)($input['sort_order'] ?? 0),
            $actorName,
            $id,
        ]);
        rvit_log_activity('SERVICE_UPDATED', 'service', $slug, ['status' => $status], $actor);
    } else {
        $maxOrder = (int)$pdo->query('SELECT COALESCE(MAX(sort_order), 0) FROM services')->fetchColumn();
        $num = rvit_clean_text($input['service_number'] ?? sprintf('%02d', $maxOrder + 1), 10);
        $pdo->prepare(
            'INSERT INTO services (service_number, slug, title, summary, details, icon_key, cta_text, cta_url, status, sort_order, updated_by_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            $num,
            $slug,
            $title,
            $summary,
            rvit_clean_text($input['details'] ?? '', 4000),
            rvit_clean_text($input['icon_key'] ?? 'code', 60),
            rvit_clean_text($input['cta_text'] ?? 'Discuss Service', 80),
            rvit_clean_text($input['cta_url'] ?? 'chat.php', 255),
            $status,
            isset($input['sort_order']) ? (int)$input['sort_order'] : ($maxOrder + 1),
            $actorName,
        ]);
        $id = (int)$pdo->lastInsertId();
        rvit_log_activity('SERVICE_CREATED', 'service', $slug, ['id' => $id], $actor);
    }

    return ['ok' => true, 'id' => $id, 'items' => rvit_repo_list_services(false)];
}

function rvit_repo_delete_service(int $id, array $actor): array
{
    $pdo = rvit_db();
    $pdo->prepare('DELETE FROM services WHERE id = ?')->execute([$id]);
    rvit_log_activity('SERVICE_DELETED', 'service', (string)$id, [], $actor);
    return ['ok' => true, 'items' => rvit_repo_list_services(false)];
}

// ---------------------------------------------------------------------------
// Open Career Positions CMS
// ---------------------------------------------------------------------------

function rvit_position_limits_map(): array
{
    $path = dirname(__DIR__) . '/storage/crew_ops.json';
    if (!is_file($path)) return [];
    $raw = @file_get_contents($path);
    $data = is_string($raw) ? json_decode($raw, true) : null;
    return is_array($data['positionLimits'] ?? null) ? $data['positionLimits'] : [];
}

function rvit_save_position_limit(int $positionId, int $limit): void
{
    if ($positionId <= 0) return;
    $path = dirname(__DIR__) . '/storage/crew_ops.json';
    $dir = dirname($path);
    if (!is_dir($dir)) {
        @mkdir($dir, 0775, true);
    }
    $data = [];
    if (is_file($path)) {
        $raw = @file_get_contents($path);
        $decoded = is_string($raw) ? json_decode($raw, true) : null;
        if (is_array($decoded)) $data = $decoded;
    }
    if (!isset($data['positionLimits']) || !is_array($data['positionLimits'])) {
        $data['positionLimits'] = [];
    }
    $data['positionLimits'][(string)$positionId] = max(1, min(1000, $limit));
    @file_put_contents($path, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
}

function rvit_get_position_max_applications(?int $positionId): int
{
    if (!$positionId || $positionId <= 0) return 20;
    $limits = rvit_position_limits_map();
    $val = (int)($limits[(string)$positionId] ?? 20);
    return max(1, min(1000, $val));
}

function rvit_predefined_positions_catalog(): array
{
    return [
        [
            'slug' => 'fsd-full-stack-developer',
            'title' => 'FSD (Full Stack Developer)',
            'department' => 'Engineering',
            'employment_type' => 'Full-time · Hybrid / Remote',
            'description' => 'Design and build end-to-end web platforms, resilient APIs, and normalized relational databases powering custom software and enterprise systems.',
            'requirements' => ['React', 'TypeScript', 'Node.js', 'PHP', 'MySQL / PostgreSQL', 'REST APIs'],
            'responsibilities' => ['Architect modular backend services and clean database schemas', 'Build accessible, high-contrast frontend workflows'],
            'status' => 'open',
        ],
        [
            'slug' => 'ui-ux-engineer',
            'title' => 'UI & UX Engineer',
            'department' => 'Design & Product',
            'employment_type' => 'Full-time · Hybrid / Remote',
            'description' => 'Turn complex domain requirements into intuitive user journeys, wireframes, interactive prototypes, and cohesive light/dark design systems.',
            'requirements' => ['Figma', 'Design Systems', 'React / CSS', 'Prototyping', 'Accessibility'],
            'responsibilities' => ['Map user flows and information architecture', 'Partner closely with engineers to preserve visual precision'],
            'status' => 'open',
        ],
        [
            'slug' => 'sd-software-developer',
            'title' => 'SD (Software Developer)',
            'department' => 'Engineering',
            'employment_type' => 'Full-time · Hybrid / Remote',
            'description' => 'Develop, test, and maintain reliable software modules, integrations, and internal tooling across RVITians client deliveries.',
            'requirements' => ['Java / Python / TypeScript', 'Data Structures', 'Git', 'Testing', 'Problem Solving'],
            'responsibilities' => ['Implement clean, maintainable application features', 'Write unit checks and participate in peer code reviews'],
            'status' => 'open',
        ],
        [
            'slug' => 'ai-engineer',
            'title' => 'AI Engineer',
            'department' => 'AI & Data',
            'employment_type' => 'Full-time · Hybrid / Remote',
            'description' => 'Build LLM workflows, RAG pipelines, predictive ML models, and intelligent assistants such as Talksy AI.',
            'requirements' => ['Python', 'LLMs / RAG', 'PyTorch / Scikit-learn', 'Prompt Engineering', 'APIs'],
            'responsibilities' => ['Design and evaluate AI workflows and safety guardrails', 'Integrate intelligent automation into production apps'],
            'status' => 'open',
        ],
        [
            'slug' => 'backend-engineer',
            'title' => 'Backend Engineer',
            'department' => 'Engineering',
            'employment_type' => 'Full-time · Hybrid / Remote',
            'description' => 'Build high-throughput APIs, authentication systems, background workers, and secure relational data layers.',
            'requirements' => ['PHP / Node.js / Python', 'MySQL / PostgreSQL', 'Security', 'API Design'],
            'responsibilities' => ['Design resilient service endpoints and query optimizations', 'Enforce authentication, RBAC, and audit logging'],
            'status' => 'closed',
        ],
        [
            'slug' => 'cloud-devops-engineer',
            'title' => 'Cloud & DevOps',
            'department' => 'Cloud & Infrastructure',
            'employment_type' => 'Full-time · Hybrid / Remote',
            'description' => 'Manage CI/CD pipelines, containerized deployments, observability, and cloud infrastructure reliability.',
            'requirements' => ['Docker', 'Linux', 'CI/CD', 'AWS / GCP', 'Monitoring'],
            'responsibilities' => ['Automate builds, deployments, and health checks', 'Maintain uptime, backups, and security hardening'],
            'status' => 'closed',
        ],
        [
            'slug' => 'qa-testing-engineer',
            'title' => 'QA / Testing',
            'department' => 'Quality Engineering',
            'employment_type' => 'Full-time · Hybrid / Remote',
            'description' => 'Drive end-to-end test planning, automated regression suites, and release verification across web and mobile builds.',
            'requirements' => ['Test Automation', 'Playwright / Cypress', 'API Testing', 'Bug Triage'],
            'responsibilities' => ['Author automated end-to-end and API verification suites', 'Validate release readiness before production rollout'],
            'status' => 'closed',
        ],
    ];
}

function rvit_repo_seed_predefined_positions(?array $actor = null): int
{
    $pdo = rvit_db();
    $actorName = rvit_clean_text((string)($actor['full_name'] ?? 'System'), 120);
    $inserted = 0;
    $existingStmt = $pdo->query('SELECT LOWER(TRIM(title)) AS t, LOWER(TRIM(slug)) AS s FROM career_positions');
    $existingTitles = [];
    $existingSlugs = [];
    foreach ($existingStmt->fetchAll() ?: [] as $row) {
        if (!empty($row['t'])) $existingTitles[$row['t']] = true;
        if (!empty($row['s'])) $existingSlugs[$row['s']] = true;
    }
    $maxOrder = (int)$pdo->query('SELECT COALESCE(MAX(sort_order), 0) FROM career_positions')->fetchColumn();
    $ins = $pdo->prepare(
        'INSERT INTO career_positions
         (slug, title, department, employment_type, work_model, location, experience_level,
          description, requirements_json, responsibilities_json, required_skills, openings_count,
          application_deadline, status, is_published, is_archived, sort_order, updated_by_name)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, 0, ?, ?)'
    );
    foreach (rvit_predefined_positions_catalog() as $item) {
        $tKey = strtolower(trim($item['title']));
        $sKey = strtolower(trim($item['slug']));
        if (isset($existingTitles[$tKey]) || isset($existingSlugs[$sKey])) {
            continue;
        }
        $maxOrder += 10;
        $st = $item['status'] === 'open' ? 'open' : 'closed';
        $ins->execute([
            $item['slug'],
            $item['title'],
            $item['department'],
            $item['employment_type'],
            'Hybrid & Remote',
            'Remote / Hybrid',
            '1-4 Years',
            $item['description'],
            json_encode($item['requirements'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            json_encode($item['responsibilities'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            implode(', ', $item['requirements']),
            1,
            $st,
            $st === 'open' ? 1 : 0,
            $maxOrder,
            $actorName,
        ]);
        $inserted++;
    }
    return $inserted;
}

function rvit_repo_list_positions(bool $openOnly = false, bool $includeArchived = false): array
{
    $pdo = rvit_db();
    if ($openOnly) {
        $sql = 'SELECT cp.*,
                       (SELECT COUNT(*) FROM career_applications ca
                        WHERE ca.is_archived = 0
                          AND (ca.position_id = cp.id OR LOWER(TRIM(ca.track)) = LOWER(TRIM(cp.title)))) AS applicants_count
                FROM career_positions cp
                WHERE cp.status = "open" AND cp.is_published = 1 AND cp.is_archived = 0
                  AND (cp.application_deadline IS NULL OR cp.application_deadline >= CURDATE())
                ORDER BY cp.sort_order ASC, cp.id ASC';
    } else {
        $where = $includeArchived ? '1=1' : 'cp.is_archived = 0';
        $sql = "SELECT cp.*,
                       (SELECT COUNT(*) FROM career_applications ca
                        WHERE ca.is_archived = 0
                          AND (ca.position_id = cp.id OR LOWER(TRIM(ca.track)) = LOWER(TRIM(cp.title)))) AS applicants_count
                FROM career_positions cp
                WHERE {$where}
                ORDER BY cp.is_archived ASC, cp.sort_order ASC, cp.id ASC";
    }
    $rows = $pdo->query($sql)->fetchAll() ?: [];
    $limits = rvit_position_limits_map();
    return array_map(static function (array $r) use ($limits): array {
        $r['requirements'] = json_decode((string)($r['requirements_json'] ?? '[]'), true) ?: [];
        $r['responsibilities'] = json_decode((string)($r['responsibilities_json'] ?? '[]'), true) ?: [];
        $r['openings_count'] = (int)($r['openings_count'] ?? 1);
        $r['applicants_count'] = (int)($r['applicants_count'] ?? 0);
        $maxApps = max(1, min(1000, (int)($limits[(string)$r['id']] ?? 20)));
        $r['max_applications'] = $maxApps;
        $r['is_full'] = $r['applicants_count'] >= $maxApps;
        $r['is_published'] = (int)($r['is_published'] ?? 1);
        $r['is_archived'] = (int)($r['is_archived'] ?? 0);
        return $r;
    }, $rows);
}

function rvit_repo_save_position(array $input, array $actor): array
{
    $title = rvit_clean_text($input['title'] ?? '', 160);
    $desc = rvit_clean_text($input['description'] ?? '', 3000);
    if ($title === '' || $desc === '') {
        return ['ok' => false, 'error' => 'Role title and description are required.'];
    }
    $id = (int)($input['id'] ?? 0);
    $slug = rvit_slugify((string)($input['slug'] ?? '') ?: $title, 'role');
    $status = in_array($input['status'] ?? '', ['draft', 'open', 'paused', 'closed', 'archived'], true) ? (string)$input['status'] : 'open';
    $reqs = is_array($input['requirements'] ?? null)
        ? array_values(array_filter(array_map(static fn($x) => rvit_clean_text($x, 200), $input['requirements'])))
        : array_values(array_filter(array_map('trim', explode("\n", (string)($input['requirements_text'] ?? '')))));
    $resps = is_array($input['responsibilities'] ?? null)
        ? array_values(array_filter(array_map(static fn($x) => rvit_clean_text($x, 200), $input['responsibilities'])))
        : array_values(array_filter(array_map('trim', explode("\n", (string)($input['responsibilities_text'] ?? '')))));
    $reqSkills = rvit_clean_text($input['required_skills'] ?? '', 500);
    $openings = max(1, min(999, (int)($input['openings_count'] ?? 1)));
    $deadlineRaw = trim((string)($input['application_deadline'] ?? ''));
    $deadline = ($deadlineRaw !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $deadlineRaw)) ? $deadlineRaw : null;
    $isPublished = array_key_exists('is_published', $input)
        ? ((int)((bool)$input['is_published']))
        : ($status === 'open' ? 1 : 0);
    $isArchived = $status === 'archived' ? 1 : 0;
    $actorName = rvit_clean_text((string)($actor['full_name'] ?? 'Admin'), 120);

    $pdo = rvit_db();
    if ($id > 0) {
        $pdo->prepare(
            'UPDATE career_positions
             SET slug = ?, title = ?, department = ?, employment_type = ?, work_model = ?, location = ?, experience_level = ?,
                 description = ?, requirements_json = ?, responsibilities_json = ?, required_skills = ?, openings_count = ?,
                 application_deadline = ?, status = ?, is_published = ?, is_archived = ?, archived_at = ?, sort_order = ?, updated_by_name = ?
             WHERE id = ?'
        )->execute([
            $slug,
            $title,
            rvit_clean_text($input['department'] ?? 'Engineering', 100),
            rvit_clean_text($input['employment_type'] ?? 'Full-Time', 80),
            rvit_clean_text($input['work_model'] ?? 'Hybrid & Remote', 80),
            rvit_clean_text($input['location'] ?? 'Hyderabad / Remote', 120),
            rvit_clean_text($input['experience_level'] ?? '1-4 Years', 80),
            $desc,
            json_encode($reqs, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            json_encode($resps, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            $reqSkills,
            $openings,
            $deadline,
            $status,
            $isPublished,
            $isArchived,
            $isArchived ? gmdate('Y-m-d H:i:s') : null,
            (int)($input['sort_order'] ?? 0),
            $actorName,
            $id,
        ]);
        rvit_log_activity('POSITION_UPDATED', 'career_position', $slug, ['status' => $status, 'is_published' => $isPublished], $actor);
    } else {
        $maxOrder = (int)$pdo->query('SELECT COALESCE(MAX(sort_order), 0) FROM career_positions')->fetchColumn();
        $pdo->prepare(
            'INSERT INTO career_positions
            (slug, title, department, employment_type, work_model, location, experience_level, description, requirements_json,
             responsibilities_json, required_skills, openings_count, application_deadline, status, is_published, is_archived, sort_order, updated_by_name)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            $slug,
            $title,
            rvit_clean_text($input['department'] ?? 'Engineering', 100),
            rvit_clean_text($input['employment_type'] ?? 'Full-Time', 80),
            rvit_clean_text($input['work_model'] ?? 'Hybrid & Remote', 80),
            rvit_clean_text($input['location'] ?? 'Hyderabad / Remote', 120),
            rvit_clean_text($input['experience_level'] ?? '1-4 Years', 80),
            $desc,
            json_encode($reqs, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            json_encode($resps, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            $reqSkills,
            $openings,
            $deadline,
            $status,
            $isPublished,
            $isArchived,
            isset($input['sort_order']) ? (int)$input['sort_order'] : ($maxOrder + 1),
            $actorName,
        ]);
        $id = (int)$pdo->lastInsertId();
        rvit_log_activity('POSITION_CREATED', 'career_position', $slug, ['id' => $id, 'status' => $status], $actor);
    }

    if (isset($input['max_applications']) && is_numeric($input['max_applications'])) {
        rvit_save_position_limit($id, (int)$input['max_applications']);
    }
    return ['ok' => true, 'id' => $id, 'items' => rvit_repo_list_positions(false, true)];
}

function rvit_repo_update_position_lifecycle(int $id, string $lifecycleAction, array $actor): array
{
    $pdo = rvit_db();
    $chk = $pdo->prepare('SELECT id, slug FROM career_positions WHERE id = ? LIMIT 1');
    $chk->execute([$id]);
    $row = $chk->fetch();
    if (!$row) {
        return ['ok' => false, 'error' => 'Position not found.'];
    }
    $actorName = rvit_clean_text((string)($actor['full_name'] ?? 'Admin'), 120);

    switch ($lifecycleAction) {
        case 'publish':
            $pdo->prepare('UPDATE career_positions SET status = "open", is_published = 1, is_archived = 0, archived_at = NULL, updated_by_name = ? WHERE id = ?')->execute([$actorName, $id]);
            break;
        case 'unpublish':
            $pdo->prepare('UPDATE career_positions SET is_published = 0, updated_by_name = ? WHERE id = ?')->execute([$actorName, $id]);
            break;
        case 'pause':
            $pdo->prepare('UPDATE career_positions SET status = "paused", updated_by_name = ? WHERE id = ?')->execute([$actorName, $id]);
            break;
        case 'reopen':
            $pdo->prepare('UPDATE career_positions SET status = "open", is_published = 1, is_archived = 0, archived_at = NULL, updated_by_name = ? WHERE id = ?')->execute([$actorName, $id]);
            break;
        case 'close':
            $pdo->prepare('UPDATE career_positions SET status = "closed", is_published = 0, updated_by_name = ? WHERE id = ?')->execute([$actorName, $id]);
            break;
        case 'archive':
            $pdo->prepare('UPDATE career_positions SET status = "archived", is_published = 0, is_archived = 1, archived_at = UTC_TIMESTAMP(), updated_by_name = ? WHERE id = ?')->execute([$actorName, $id]);
            break;
        case 'restore':
            $pdo->prepare('UPDATE career_positions SET status = "draft", is_published = 0, is_archived = 0, archived_at = NULL, updated_by_name = ? WHERE id = ?')->execute([$actorName, $id]);
            break;
        default:
            return ['ok' => false, 'error' => 'Unsupported position lifecycle action.'];
    }

    rvit_log_activity('POSITION_' . strtoupper($lifecycleAction), 'career_position', (string)$row['slug'], ['id' => $id], $actor);
    return ['ok' => true, 'items' => rvit_repo_list_positions(false, true)];
}

function rvit_repo_delete_position(int $id, array $actor): array
{
    $pdo = rvit_db();
    $pdo->prepare('DELETE FROM career_positions WHERE id = ?')->execute([$id]);
    rvit_log_activity('POSITION_DELETED', 'career_position', (string)$id, [], $actor);
    return ['ok' => true, 'items' => rvit_repo_list_positions(false, true)];
}

// ---------------------------------------------------------------------------
// FAQs CMS
// ---------------------------------------------------------------------------

function rvit_repo_list_faqs(bool $publishedOnly = false): array
{
    $pdo = rvit_db();
    $sql = $publishedOnly
        ? 'SELECT * FROM faqs WHERE status = "published" ORDER BY sort_order ASC, id ASC'
        : 'SELECT * FROM faqs ORDER BY sort_order ASC, id ASC';
    return $pdo->query($sql)->fetchAll() ?: [];
}

function rvit_repo_save_faq(array $input, array $actor): array
{
    $question = rvit_clean_text($input['question'] ?? '', 255);
    $answer = rvit_clean_text($input['answer'] ?? '', 3000);
    if ($question === '' || $answer === '') {
        return ['ok' => false, 'error' => 'Question and answer are required.'];
    }
    $id = (int)($input['id'] ?? 0);
    $category = rvit_clean_text($input['category'] ?? 'General', 80) ?: 'General';
    $allowedStates = ['published', 'draft', 'unpublished', 'archived'];
    $status = in_array($input['status'] ?? '', $allowedStates, true) ? (string)$input['status'] : 'published';
    $actorName = rvit_clean_text((string)($actor['full_name'] ?? 'Admin'), 120);
    $pdo = rvit_db();

    if ($id > 0) {
        $pdo->prepare('UPDATE faqs SET question = ?, answer = ?, category = ?, status = ?, sort_order = ?, updated_by_name = ? WHERE id = ?')
            ->execute([$question, $answer, $category, $status, (int)($input['sort_order'] ?? 0), $actorName, $id]);
        rvit_log_activity('FAQ_UPDATED', 'faq', (string)$id, ['status' => $status], $actor);
    } else {
        $maxOrder = (int)$pdo->query('SELECT COALESCE(MAX(sort_order), 0) FROM faqs')->fetchColumn();
        $pdo->prepare('INSERT INTO faqs (question, answer, category, status, sort_order, updated_by_name) VALUES (?, ?, ?, ?, ?, ?)')
            ->execute([$question, $answer, $category, $status, isset($input['sort_order']) ? (int)$input['sort_order'] : ($maxOrder + 1), $actorName]);
        $id = (int)$pdo->lastInsertId();
        rvit_log_activity('FAQ_CREATED', 'faq', (string)$id, [], $actor);
    }

    return ['ok' => true, 'id' => $id, 'items' => rvit_repo_list_faqs(false)];
}

function rvit_repo_delete_faq(int $id, array $actor): array
{
    $pdo = rvit_db();
    $pdo->prepare('DELETE FROM faqs WHERE id = ?')->execute([$id]);
    rvit_log_activity('FAQ_DELETED', 'faq', (string)$id, [], $actor);
    return ['ok' => true, 'items' => rvit_repo_list_faqs(false)];
}

// ---------------------------------------------------------------------------
// Company Information Settings
// ---------------------------------------------------------------------------

function rvit_repo_get_company_settings(): array
{
    $pdo = rvit_db();
    $rows = $pdo->query('SELECT setting_key, setting_value FROM company_settings')->fetchAll() ?: [];
    $map = [];
    foreach ($rows as $r) {
        $map[(string)$r['setting_key']] = (string)$r['setting_value'];
    }
    return $map;
}

function rvit_repo_save_company_settings(array $input, array $actor): array
{
    $allowedKeys = [
        'company_name', 'tagline', 'description', 'email', 'phone', 'whatsapp',
        'office_address', 'short_office', 'footer_copyright', 'website_url',
        'logo_url', 'favicon_url',
    ];
    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'INSERT INTO company_settings (setting_key, setting_value, updated_by)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)'
    );
    foreach ($allowedKeys as $key) {
        if (array_key_exists($key, $input)) {
            $stmt->execute([$key, rvit_clean_text($input[$key], 2000), (int)$actor['id']]);
        }
    }
    rvit_log_activity('COMPANY_SETTINGS_UPDATED', 'company_settings', 'global', [], $actor);
    return ['ok' => true, 'settings' => rvit_repo_get_company_settings()];
}

// ---------------------------------------------------------------------------
// Follow Us & Footer Social Links
// ---------------------------------------------------------------------------

function rvit_repo_list_social_links(bool $activeOnly = false): array
{
    $pdo = rvit_db();
    $sql = $activeOnly
        ? 'SELECT * FROM social_links WHERE is_active = 1 AND url <> "" ORDER BY sort_order ASC, id ASC'
        : 'SELECT * FROM social_links ORDER BY sort_order ASC, id ASC';
    $rows = $pdo->query($sql)->fetchAll() ?: [];
    return array_map(static function (array $r): array {
        $r['id'] = (int)$r['id'];
        $r['is_active'] = (bool)$r['is_active'];
        $r['show_in_floating'] = (bool)$r['show_in_floating'];
        $r['show_in_footer'] = (bool)$r['show_in_footer'];
        $r['sort_order'] = (int)$r['sort_order'];
        return $r;
    }, $rows);
}

function rvit_repo_save_social_links(array $links, array $actor): array
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'UPDATE social_links
         SET label = ?, url = ?, is_active = ?, show_in_floating = ?, show_in_footer = ?, sort_order = ?
         WHERE id = ?'
    );
    foreach ($links as $idx => $link) {
        $id = (int)($link['id'] ?? 0);
        if ($id <= 0) {
            continue;
        }
        $url = rvit_clean_text($link['url'] ?? '', 255);
        if ($url !== '' && !preg_match('#^https?://#i', $url)) {
            return ['ok' => false, 'error' => 'Social URL for ' . ($link['label'] ?? 'channel') . ' must start with https:// or http://.'];
        }
        $stmt->execute([
            rvit_clean_text($link['label'] ?? '', 80),
            $url,
            !empty($link['is_active']) ? 1 : 0,
            array_key_exists('show_in_floating', $link) ? (!empty($link['show_in_floating']) ? 1 : 0) : 1,
            array_key_exists('show_in_footer', $link) ? (!empty($link['show_in_footer']) ? 1 : 0) : 1,
            isset($link['sort_order']) ? (int)$link['sort_order'] : ($idx + 1),
            $id,
        ]);
    }
    rvit_log_activity('SOCIAL_LINKS_UPDATED', 'social_links', 'global', ['count' => count($links)], $actor);
    return ['ok' => true, 'items' => rvit_repo_list_social_links(false)];
}

// ---------------------------------------------------------------------------
// Talksy AI Control Center
// ---------------------------------------------------------------------------

function rvit_repo_get_talksy_config(): array
{
    $pdo = rvit_db();
    $row = $pdo->query('SELECT * FROM talksy_config WHERE id = 1 LIMIT 1')->fetch();
    if (!$row) {
        return [
            'availability_status' => 'ready',
            'status_headline' => 'Talksy AI Scoping Desk is Online',
            'status_notice' => 'Our engineering pods are currently accepting new software scoping briefs.',
            'greeting_message' => 'Hello! Welcome to Talksy AI by RVITians. Tell me what you want to build.',
            'accept_new_requests' => true,
            'enable_file_uploads' => true,
            'max_attachment_mb' => 10,
            'require_phone_or_email' => true,
            'default_delivery_phases' => rvit_default_delivery_phases(),
        ];
    }

    $stats = [
        'totalRequests' => (int)$pdo->query('SELECT COUNT(*) FROM project_requests WHERE is_archived = 0')->fetchColumn(),
        'pendingReview' => (int)$pdo->query("SELECT COUNT(*) FROM project_requests WHERE is_archived = 0 AND status = 'pending_review'")->fetchColumn(),
        'accepted' => (int)$pdo->query("SELECT COUNT(*) FROM project_requests WHERE is_archived = 0 AND status = 'accepted'")->fetchColumn(),
        'withAttachments' => (int)$pdo->query('SELECT COUNT(DISTINCT project_request_id) FROM project_attachments WHERE project_request_id IS NOT NULL')->fetchColumn(),
        'openrouterConfigured' => env_val('OPENROUTER_API_KEY') !== '',
        'geminiConfigured' => env_val('GEMINI_API_KEY') !== '',
    ];

    return [
        'availability_status' => (string)$row['availability_status'],
        'status_headline' => (string)$row['status_headline'],
        'status_notice' => (string)$row['status_notice'],
        'greeting_message' => (string)$row['greeting_message'],
        'accept_new_requests' => (bool)$row['accept_new_requests'],
        'enable_file_uploads' => (bool)$row['enable_file_uploads'],
        'max_attachment_mb' => (int)$row['max_attachment_mb'],
        'require_phone_or_email' => (bool)$row['require_phone_or_email'],
        'default_delivery_phases' => json_decode((string)($row['default_delivery_phases_json'] ?? '[]'), true) ?: rvit_default_delivery_phases(),
        'updated_at' => $row['updated_at'],
        'stats' => $stats,
    ];
}

function rvit_repo_save_talksy_config(array $input, array $actor): array
{
    $allowedStatus = ['ready', 'busy', 'waitlist', 'maintenance'];
    $status = in_array($input['availability_status'] ?? '', $allowedStatus, true) ? (string)$input['availability_status'] : 'ready';
    $acceptNew = $status === 'maintenance' ? 0 : (!empty($input['accept_new_requests']) ? 1 : 0);
    $maxMb = max(1, min(25, (int)($input['max_attachment_mb'] ?? 10)));
    $phases = is_array($input['default_delivery_phases'] ?? null) && !empty($input['default_delivery_phases'])
        ? $input['default_delivery_phases']
        : rvit_default_delivery_phases();

    $pdo = rvit_db();
    $pdo->prepare(
        'UPDATE talksy_config
         SET availability_status = ?, status_headline = ?, status_notice = ?, greeting_message = ?,
             accept_new_requests = ?, enable_file_uploads = ?, max_attachment_mb = ?,
             require_phone_or_email = ?, default_delivery_phases_json = ?, updated_by = ?
         WHERE id = 1'
    )->execute([
        $status,
        rvit_clean_text($input['status_headline'] ?? 'Talksy AI Scoping Desk is Online', 160),
        rvit_clean_text($input['status_notice'] ?? '', 1000),
        rvit_clean_text($input['greeting_message'] ?? '', 1500),
        $acceptNew,
        !empty($input['enable_file_uploads']) ? 1 : 0,
        $maxMb,
        !empty($input['require_phone_or_email']) ? 1 : 0,
        json_encode($phases, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
        (int)$actor['id'],
    ]);

    rvit_log_activity('TALKSY_CONFIG_UPDATED', 'talksy_config', 'global', ['availability_status' => $status], $actor);
    return ['ok' => true, 'config' => rvit_repo_get_talksy_config()];
}

// ---------------------------------------------------------------------------
// Public Website Dynamic CMS Bundle (with safe static fallback)
// ---------------------------------------------------------------------------

function rvit_public_site_bundle(): array
{
    static $bundle = null;
    if ($bundle !== null) {
        return $bundle;
    }

    $pdo = rvit_db_try();
    if ($pdo === null) {
        $bundle = [
            'dbReady' => false,
            'company' => [],
            'services' => [],
            'portfolio' => [],
            'positions' => [],
            'faqs' => [],
            'socials' => [],
            'talksy' => [
                'availability_status' => 'ready',
                'status_headline' => 'Talksy AI Scoping Desk is Online',
                'status_notice' => '',
                'greeting_message' => '',
                'accept_new_requests' => true,
                'enable_file_uploads' => true,
                'max_attachment_mb' => 10,
            ],
        ];
        return $bundle;
    }

    $bundle = [
        'dbReady' => true,
        'company' => rvit_repo_get_company_settings(),
        'services' => rvit_repo_list_services(true),
        'portfolio' => rvit_repo_list_portfolio(true),
        'positions' => rvit_repo_list_positions(true),
        'faqs' => rvit_repo_list_faqs(true),
        'socials' => rvit_repo_list_social_links(true),
        'talksy' => rvit_repo_get_talksy_config(),
    ];
    return $bundle;
}

// ---------------------------------------------------------------------------
// BuildX Challenges, Prizes & Winners CMS
// ---------------------------------------------------------------------------

function rvit_ensure_buildx_challenges_table(): void
{
    $pdo = rvit_db();
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS buildx_challenges (
            id INT AUTO_INCREMENT PRIMARY KEY,
            slug VARCHAR(160) NOT NULL UNIQUE,
            title VARCHAR(200) NOT NULL,
            domain_category VARCHAR(120) NOT NULL DEFAULT "Full-Stack Web & SaaS",
            department VARCHAR(120) NOT NULL DEFAULT "RVIT Autonomous, Guntur",
            status ENUM("upcoming", "open", "completed", "archived") NOT NULL DEFAULT "completed",
            submission_deadline VARCHAR(80) NOT NULL DEFAULT "",
            team_size VARCHAR(80) NOT NULL DEFAULT "1-4 Members",
            prize_pool VARCHAR(220) NOT NULL DEFAULT "",
            opportunity_note VARCHAR(300) NOT NULL DEFAULT "",
            description TEXT NOT NULL,
            requirements_json LONGTEXT NOT NULL,
            criteria_json LONGTEXT NOT NULL,
            winners_json LONGTEXT NOT NULL,
            is_published TINYINT(1) NOT NULL DEFAULT 1,
            sort_order INT NOT NULL DEFAULT 10,
            updated_by_name VARCHAR(120) NOT NULL DEFAULT "Admin",
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );

    $count = (int)$pdo->query('SELECT COUNT(*) FROM buildx_challenges')->fetchColumn();
    if ($count === 0) {
        $reqs = [
            'Home & About pages for educational consultancy',
            'MBBS destination guides (Russia, Georgia, Kyrgyzstan, Uzbekistan, Armenia & Vietnam)',
            'FMGE & NMAT examination information',
            'Contact & lead capture forms',
            'Educational blogs & articles',
            'Mobile responsiveness, SEO & structured data, clean code & production deployment',
        ];
        $criteria = [
            ['name' => 'Code Architecture', 'weight' => 25],
            ['name' => 'Innovation & Problem Solving', 'weight' => 25],
            ['name' => 'UI/UX Polish', 'weight' => 25],
            ['name' => 'Live Deployment', 'weight' => 25],
        ];
        $ins = $pdo->prepare(
            'INSERT INTO buildx_challenges
             (slug, title, domain_category, department, status, submission_deadline, team_size,
              prize_pool, opportunity_note, description, requirements_json, criteria_json, winners_json,
              is_published, sort_order, updated_by_name)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 10, ?)'
        );
        $ins->execute([
            'buildx-challenge-1-medico-overseas',
            'BuildX Challenge #1 — Medico Overseas',
            'Full-Stack Web & SaaS',
            'RVIT Autonomous, Guntur',
            'completed',
            'August 8, 2026',
            'Individual or Team (1–4)',
            '₹10,000 Cash + Award',
            'Potential direct paid internship opportunities & RVITians team callbacks',
            'Create a production-ready educational consultancy web platform for Medico Overseas with country-based university guides, lead capture, SEO, and live deployment.',
            json_encode($reqs, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            json_encode($criteria, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            json_encode([], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            'System',
        ]);
    }
}

function rvit_format_buildx_challenge(array $r): array
{
    return [
        'id' => (string)$r['id'],
        'slug' => (string)$r['slug'],
        'title' => (string)$r['title'],
        'domainCategory' => (string)($r['domain_category'] ?? 'Full-Stack Web & SaaS'),
        'department' => (string)($r['department'] ?? 'RVIT Autonomous, Guntur'),
        'status' => in_array($r['status'] ?? '', ['upcoming', 'open', 'completed', 'archived'], true) ? (string)$r['status'] : 'completed',
        'submissionDeadline' => (string)($r['submission_deadline'] ?? ''),
        'teamSize' => (string)($r['team_size'] ?? '1-4 Members'),
        'prizePool' => (string)($r['prize_pool'] ?? ''),
        'opportunityNote' => (string)($r['opportunity_note'] ?? ''),
        'description' => (string)($r['description'] ?? ''),
        'requirements' => json_decode((string)($r['requirements_json'] ?? '[]'), true) ?: [],
        'criteria' => json_decode((string)($r['criteria_json'] ?? '[]'), true) ?: [],
        'winners' => json_decode((string)($r['winners_json'] ?? '[]'), true) ?: [],
        'isPublished' => (int)($r['is_published'] ?? 1) === 1,
        'updatedAt' => (string)($r['updated_at'] ?? ''),
    ];
}

function rvit_repo_list_buildx_challenges(bool $publishedOnly = false): array
{
    rvit_ensure_buildx_challenges_table();
    $pdo = rvit_db();
    $where = $publishedOnly ? 'WHERE is_published = 1 AND status != "archived"' : '';
    $rows = $pdo->query("SELECT * FROM buildx_challenges {$where} ORDER BY sort_order ASC, id DESC")->fetchAll() ?: [];
    return array_map('rvit_format_buildx_challenge', $rows);
}

function rvit_repo_save_buildx_challenge(array $input, array $actor): array
{
    rvit_ensure_buildx_challenges_table();
    $title = rvit_clean_text($input['title'] ?? '', 200);
    $desc = rvit_clean_text($input['description'] ?? '', 4000);
    if ($title === '' || $desc === '') {
        return ['ok' => false, 'error' => 'Challenge title and description are required.'];
    }
    $id = (int)($input['id'] ?? 0);
    $slug = rvit_slugify((string)($input['slug'] ?? '') ?: $title, 'challenge');
    $status = in_array($input['status'] ?? '', ['upcoming', 'open', 'completed', 'archived'], true)
        ? (string)$input['status']
        : 'open';
    $reqs = is_array($input['requirements'] ?? null)
        ? array_values(array_filter(array_map(static fn($x) => rvit_clean_text($x, 300), $input['requirements'])))
        : [];
    $criteria = is_array($input['criteria'] ?? null) && !empty($input['criteria'])
        ? array_values(array_map(static fn($c): array => [
            'name' => rvit_clean_text($c['name'] ?? '', 120),
            'weight' => max(0, min(100, (int)($c['weight'] ?? 25))),
        ], $input['criteria']))
        : [
            ['name' => 'Code Architecture', 'weight' => 25],
            ['name' => 'Innovation & Problem Solving', 'weight' => 25],
            ['name' => 'UI/UX Polish', 'weight' => 25],
            ['name' => 'Live Deployment', 'weight' => 25],
        ];
    $winnersRaw = is_array($input['winners'] ?? null) ? $input['winners'] : [];
    $winners = [];
    foreach ($winnersRaw as $w) {
        if (!is_array($w)) continue;
        $wName = rvit_clean_text($w['winnerName'] ?? $w['teamOrName'] ?? '', 160);
        if ($wName === '') continue;
        $winners[] = [
            'rank' => rvit_clean_text($w['rank'] ?? '1st Place', 60),
            'winnerName' => $wName,
            'members' => rvit_clean_text($w['members'] ?? '', 400),
            'rollNumbers' => rvit_clean_text($w['rollNumbers'] ?? '', 200),
            'projectSummary' => rvit_clean_text($w['projectSummary'] ?? '', 1000),
            'prizeWon' => rvit_clean_text($w['prizeWon'] ?? '', 160),
            'liveUrl' => rvit_clean_text($w['liveUrl'] ?? '', 300),
            'repoUrl' => rvit_clean_text($w['repoUrl'] ?? '', 300),
        ];
    }
    $isPublished = array_key_exists('isPublished', $input) ? ((int)((bool)$input['isPublished'])) : 1;
    $actorName = rvit_clean_text((string)($actor['full_name'] ?? 'Admin'), 120);

    $pdo = rvit_db();
    if ($id > 0) {
        $pdo->prepare(
            'UPDATE buildx_challenges
             SET slug = ?, title = ?, domain_category = ?, department = ?, status = ?, submission_deadline = ?,
                 team_size = ?, prize_pool = ?, opportunity_note = ?, description = ?, requirements_json = ?,
                 criteria_json = ?, winners_json = ?, is_published = ?, updated_by_name = ?
             WHERE id = ?'
        )->execute([
            $slug,
            $title,
            rvit_clean_text($input['domainCategory'] ?? 'Full-Stack Web & SaaS', 120),
            rvit_clean_text($input['department'] ?? 'RVIT Autonomous, Guntur', 120),
            $status,
            rvit_clean_text($input['submissionDeadline'] ?? '', 80),
            rvit_clean_text($input['teamSize'] ?? '1-4 Members', 80),
            rvit_clean_text($input['prizePool'] ?? '', 220),
            rvit_clean_text($input['opportunityNote'] ?? '', 300),
            $desc,
            json_encode($reqs, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            json_encode($criteria, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            json_encode($winners, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            $isPublished,
            $actorName,
            $id,
        ]);
    } else {
        $maxOrder = (int)$pdo->query('SELECT COALESCE(MAX(sort_order), 0) FROM buildx_challenges')->fetchColumn();
        $pdo->prepare(
            'INSERT INTO buildx_challenges
             (slug, title, domain_category, department, status, submission_deadline, team_size,
              prize_pool, opportunity_note, description, requirements_json, criteria_json, winners_json,
              is_published, sort_order, updated_by_name)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            $slug,
            $title,
            rvit_clean_text($input['domainCategory'] ?? 'Full-Stack Web & SaaS', 120),
            rvit_clean_text($input['department'] ?? 'RVIT Autonomous, Guntur', 120),
            $status,
            rvit_clean_text($input['submissionDeadline'] ?? '', 80),
            rvit_clean_text($input['teamSize'] ?? '1-4 Members', 80),
            rvit_clean_text($input['prizePool'] ?? '', 220),
            rvit_clean_text($input['opportunityNote'] ?? '', 300),
            $desc,
            json_encode($reqs, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            json_encode($criteria, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            json_encode($winners, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            $isPublished,
            $maxOrder + 10,
            $actorName,
        ]);
        $id = (int)$pdo->lastInsertId();
    }

    rvit_log_activity('BUILDX_CHALLENGE_SAVED', 'buildx_challenge', $slug, ['id' => $id, 'status' => $status], $actor);
    return ['ok' => true, 'id' => $id, 'challenges' => rvit_repo_list_buildx_challenges(false)];
}

function rvit_repo_delete_buildx_challenge(int $id, array $actor): array
{
    rvit_ensure_buildx_challenges_table();
    $pdo = rvit_db();
    $pdo->prepare('DELETE FROM buildx_challenges WHERE id = ?')->execute([$id]);
    rvit_log_activity('BUILDX_CHALLENGE_DELETED', 'buildx_challenge', (string)$id, ['id' => $id], $actor);
    return ['ok' => true, 'challenges' => rvit_repo_list_buildx_challenges(false)];
}
