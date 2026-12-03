<?php
declare(strict_types=1);

/**
 * RVITians Command Center — Vanguard Squad, Products & System Settings Repository (MySQL PDO)
 */

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/auth.php';
require_once __DIR__ . '/scoping_engine.php';

function rvit_repo_get_vanguard_squad(): array
{
    $pdo = rvit_db();
    $cfgRow = $pdo->query('SELECT * FROM vanguard_config WHERE id = 1 LIMIT 1')->fetch();
    $membersRows = $pdo->query(
        'SELECT * FROM vanguard_members ORDER BY display_order ASC, id ASC'
    )->fetchAll();

    $mentor = $cfgRow ? (json_decode((string)$cfgRow['mentor_json'], true) ?: []) : [];
    $highlights = $cfgRow ? (json_decode((string)$cfgRow['highlights_json'], true) ?: []) : [];

    $members = array_map(static function (array $r): array {
        $specs = json_decode((string)($r['specialties_json'] ?? '[]'), true);
        return [
            'id' => (string)$r['member_key'] !== '' ? (string)$r['member_key'] : (string)$r['id'],
            'dbId' => (int)$r['id'],
            'name' => (string)$r['name'],
            'role' => (string)$r['role'],
            'cohort' => (string)$r['cohort'],
            'bio' => (string)$r['bio'],
            'specialties' => is_array($specs) ? array_values($specs) : [],
            'builtTitle' => (string)$r['built_title'],
            'builtUrl' => (string)$r['built_url'],
            'githubUrl' => (string)$r['github_url'],
            'linkedinUrl' => (string)$r['linkedin_url'],
            'portfolioUrl' => (string)$r['portfolio_url'],
            'avatarUrl' => (string)$r['avatar_url'],
            'iconKey' => (string)$r['icon_key'],
            'displayOrder' => (int)$r['display_order'],
            'isFeatured' => (bool)$r['is_featured'],
            'status' => (string)$r['status'],
            'updatedAt' => (string)$r['updated_at'],
        ];
    }, $membersRows);

    return [
        'isVisible' => $cfgRow ? (bool)$cfgRow['is_visible'] : true,
        'eyebrow' => (string)($cfgRow['eyebrow'] ?? 'Vanguard Engineering Fellowship'),
        'title' => (string)($cfgRow['title'] ?? 'Vanguard RVIT Core Development Squad'),
        'subtitle' => (string)($cfgRow['subtitle'] ?? ''),
        'mentor' => $mentor,
        'highlights' => $highlights,
        'members' => $members,
        'updatedAt' => (string)($cfgRow['updated_at'] ?? gmdate('c')),
    ];
}

function rvit_repo_update_vanguard_config(array $payload, array $actor): array
{
    $pdo = rvit_db();
    $current = rvit_repo_get_vanguard_squad();

    $isVisible = array_key_exists('isVisible', $payload) ? (int)(bool)$payload['isVisible'] : (int)$current['isVisible'];
    $eyebrow = rvit_clean_text($payload['eyebrow'] ?? $current['eyebrow'], 140);
    $title = rvit_clean_text($payload['title'] ?? $current['title'], 200);
    $subtitle = rvit_clean_text($payload['subtitle'] ?? $current['subtitle'], 2000);
    $mentor = is_array($payload['mentor'] ?? null) ? $payload['mentor'] : $current['mentor'];
    $highlights = is_array($payload['highlights'] ?? null) ? $payload['highlights'] : $current['highlights'];

    $stmt = $pdo->prepare(
        'INSERT INTO vanguard_config (id, is_visible, eyebrow, title, subtitle, mentor_json, highlights_json)
         VALUES (1, :vis, :eyebrow, :title, :subtitle, :mentor, :highlights)
         ON DUPLICATE KEY UPDATE
           is_visible = VALUES(is_visible),
           eyebrow = VALUES(eyebrow),
           title = VALUES(title),
           subtitle = VALUES(subtitle),
           mentor_json = VALUES(mentor_json),
           highlights_json = VALUES(highlights_json)'
    );
    $stmt->execute([
        ':vis' => $isVisible,
        ':eyebrow' => $eyebrow,
        ':title' => $title,
        ':subtitle' => $subtitle,
        ':mentor' => json_encode($mentor, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        ':highlights' => json_encode($highlights, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
    ]);

    rvit_log_activity('VANGUARD_CONFIG_UPDATED', 'vanguard_config', '1', ['title' => $title], $actor);
    return rvit_repo_get_vanguard_squad();
}

function rvit_repo_create_vanguard_member(array $payload, array $actor): array
{
    $pdo = rvit_db();
    $name = rvit_clean_text($payload['name'] ?? '', 120);
    if ($name === '') {
        throw new InvalidArgumentException('Member name is required.');
    }
    $slugBase = preg_replace('/[^a-z0-9]+/', '-', strtolower($name)) ?: 'member';
    $memberKey = 'vg-' . trim($slugBase, '-') . '-' . substr(bin2hex(random_bytes(3)), 0, 5);
    $specialties = is_array($payload['specialties'] ?? null) ? array_values($payload['specialties']) : [];
    $order = isset($payload['displayOrder']) ? (int)$payload['displayOrder'] : ((int)$pdo->query('SELECT COALESCE(MAX(display_order), 0) + 1 FROM vanguard_members')->fetchColumn());

    $stmt = $pdo->prepare(
        'INSERT INTO vanguard_members
         (member_key, name, role, cohort, bio, specialties_json, built_title, built_url, github_url, linkedin_url, portfolio_url, avatar_url, icon_key, display_order, is_featured, status)
         VALUES (:key, :name, :role, :cohort, :bio, :specs, :built_title, :built_url, :github, :linkedin, :portfolio, :avatar, :icon, :ord, :feat, :status)'
    );
    $stmt->execute([
        ':key' => $memberKey,
        ':name' => $name,
        ':role' => rvit_clean_text($payload['role'] ?? 'Engineer', 140),
        ':cohort' => rvit_clean_text($payload['cohort'] ?? '', 120),
        ':bio' => rvit_clean_text($payload['bio'] ?? '', 2000),
        ':specs' => json_encode($specialties, JSON_UNESCAPED_UNICODE),
        ':built_title' => rvit_clean_text($payload['builtTitle'] ?? '', 160),
        ':built_url' => rvit_clean_text($payload['builtUrl'] ?? '', 255),
        ':github' => rvit_clean_text($payload['githubUrl'] ?? '', 255),
        ':linkedin' => rvit_clean_text($payload['linkedinUrl'] ?? '', 255),
        ':portfolio' => rvit_clean_text($payload['portfolioUrl'] ?? '', 255),
        ':avatar' => rvit_clean_text($payload['avatarUrl'] ?? '', 360),
        ':icon' => rvit_clean_text($payload['iconKey'] ?? 'laptop', 40),
        ':ord' => $order,
        ':feat' => !empty($payload['isFeatured']) ? 1 : 0,
        ':status' => in_array($payload['status'] ?? 'active', ['active', 'alumni', 'hidden'], true) ? (string)($payload['status'] ?? 'active') : 'active',
    ]);

    rvit_log_activity('VANGUARD_MEMBER_CREATED', 'vanguard_members', $memberKey, ['name' => $name], $actor);
    return rvit_repo_get_vanguard_squad();
}

function rvit_repo_update_vanguard_member(string $idOrKey, array $payload, array $actor): ?array
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare('SELECT * FROM vanguard_members WHERE member_key = :k OR id = :id LIMIT 1');
    $stmt->execute([':k' => $idOrKey, ':id' => is_numeric($idOrKey) ? (int)$idOrKey : 0]);
    $row = $stmt->fetch();
    if (!$row) {
        return null;
    }

    $fields = [];
    $params = [':id' => (int)$row['id']];
    $map = [
        'name' => ['col' => 'name', 'len' => 120],
        'role' => ['col' => 'role', 'len' => 140],
        'cohort' => ['col' => 'cohort', 'len' => 120],
        'bio' => ['col' => 'bio', 'len' => 2000],
        'builtTitle' => ['col' => 'built_title', 'len' => 160],
        'builtUrl' => ['col' => 'built_url', 'len' => 255],
        'githubUrl' => ['col' => 'github_url', 'len' => 255],
        'linkedinUrl' => ['col' => 'linkedin_url', 'len' => 255],
        'portfolioUrl' => ['col' => 'portfolio_url', 'len' => 255],
        'avatarUrl' => ['col' => 'avatar_url', 'len' => 360],
        'iconKey' => ['col' => 'icon_key', 'len' => 40],
    ];
    foreach ($map as $key => $cfg) {
        if (array_key_exists($key, $payload)) {
            $fields[] = "{$cfg['col']} = :{$key}";
            $params[":{$key}"] = rvit_clean_text($payload[$key], $cfg['len']);
        }
    }
    if (array_key_exists('specialties', $payload) && is_array($payload['specialties'])) {
        $fields[] = 'specialties_json = :specs';
        $params[':specs'] = json_encode(array_values($payload['specialties']), JSON_UNESCAPED_UNICODE);
    }
    if (array_key_exists('displayOrder', $payload)) {
        $fields[] = 'display_order = :ord';
        $params[':ord'] = (int)$payload['displayOrder'];
    }
    if (array_key_exists('isFeatured', $payload)) {
        $fields[] = 'is_featured = :feat';
        $params[':feat'] = !empty($payload['isFeatured']) ? 1 : 0;
    }
    if (array_key_exists('status', $payload) && in_array($payload['status'], ['active', 'alumni', 'hidden'], true)) {
        $fields[] = 'status = :status';
        $params[':status'] = $payload['status'];
    }

    if ($fields !== []) {
        $sql = 'UPDATE vanguard_members SET ' . implode(', ', $fields) . ' WHERE id = :id';
        $pdo->prepare($sql)->execute($params);
        rvit_log_activity('VANGUARD_MEMBER_UPDATED', 'vanguard_members', (string)$row['member_key'], ['name' => $row['name']], $actor);
    }

    return rvit_repo_get_vanguard_squad();
}

function rvit_repo_delete_vanguard_member(string $idOrKey, array $actor): bool
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare('SELECT id, member_key, name FROM vanguard_members WHERE member_key = :k OR id = :id LIMIT 1');
    $stmt->execute([':k' => $idOrKey, ':id' => is_numeric($idOrKey) ? (int)$idOrKey : 0]);
    $row = $stmt->fetch();
    if (!$row) {
        return false;
    }
    $pdo->prepare('DELETE FROM vanguard_members WHERE id = :id')->execute([':id' => (int)$row['id']]);
    rvit_log_activity('VANGUARD_MEMBER_DELETED', 'vanguard_members', (string)$row['member_key'], ['name' => $row['name']], $actor);
    return true;
}

function rvit_repo_map_product_row(array $r): array
{
    $caps = json_decode((string)($r['capabilities_json'] ?? '[]'), true);
    $capsList = is_array($caps) ? array_values($caps) : [];
    $dbStatus = (string)($r['status'] ?? 'published');
    $ccStatus = match ($dbStatus) {
        'draft' => 'beta',
        'archived' => 'roadmap',
        default => 'active',
    };
    return [
        'id' => (string)$r['id'],
        'slug' => (string)$r['slug'],
        'name' => (string)$r['name'],
        'category' => (string)$r['category'],
        'tagline' => (string)$r['tagline'],
        'availabilityNote' => (string)($r['description'] ?: 'Production-ready deployment via RVITians'),
        'deploymentApproach' => $capsList !== [] ? implode(' · ', $capsList) : (string)$r['description'],
        'capabilities' => $capsList,
        'status' => $ccStatus,
        'updatedAt' => (string)$r['updated_at'],
    ];
}

function rvit_repo_list_products(bool $publishedOnly = false): array
{
    $pdo = rvit_db();
    $sql = $publishedOnly
        ? "SELECT * FROM products WHERE status = 'published' ORDER BY sort_order ASC, id ASC"
        : 'SELECT * FROM products ORDER BY sort_order ASC, id ASC';
    $rows = $pdo->query($sql)->fetchAll() ?: [];
    return array_map('rvit_repo_map_product_row', $rows);
}

function rvit_repo_create_product(array $payload, array $actor): array
{
    $pdo = rvit_db();
    $name = rvit_clean_text($payload['name'] ?? '', 160);
    if ($name === '') {
        throw new InvalidArgumentException('Product name is required.');
    }
    $slug = rvit_clean_text($payload['slug'] ?? '', 140);
    if ($slug === '') {
        $slug = trim(preg_replace('/[^a-z0-9]+/', '-', strtolower($name)) ?: 'product', '-') . '-' . substr(bin2hex(random_bytes(2)), 0, 4);
    }
    $caps = is_array($payload['capabilities'] ?? null)
        ? array_values($payload['capabilities'])
        : (!empty($payload['deploymentApproach']) ? array_values(array_filter(array_map('trim', explode('·', (string)$payload['deploymentApproach'])))) : []);

    $ccStatus = (string)($payload['status'] ?? 'active');
    $dbStatus = match ($ccStatus) {
        'beta', 'draft' => 'draft',
        'roadmap', 'archived' => 'archived',
        default => 'published',
    };
    $desc = rvit_clean_text($payload['availabilityNote'] ?? $payload['description'] ?? $payload['deploymentApproach'] ?? '', 4000);

    $stmt = $pdo->prepare(
        'INSERT INTO products (slug, name, tagline, description, capabilities_json, category, status, sort_order, updated_by_name)
         VALUES (:slug, :name, :tagline, :desc, :caps, :cat, :status, :ord, :actor)'
    );
    $stmt->execute([
        ':slug' => $slug,
        ':name' => $name,
        ':tagline' => rvit_clean_text($payload['tagline'] ?? '', 255),
        ':desc' => $desc,
        ':caps' => json_encode($caps, JSON_UNESCAPED_UNICODE),
        ':cat' => rvit_clean_text($payload['category'] ?? 'Platform', 80),
        ':status' => $dbStatus,
        ':ord' => (int)($payload['sortOrder'] ?? 0),
        ':actor' => rvit_clean_text((string)($actor['full_name'] ?? 'Admin'), 120),
    ]);
    $id = (int)$pdo->lastInsertId();
    rvit_log_activity('PRODUCT_CREATED', 'products', $slug, ['id' => $id, 'name' => $name], $actor);
    $row = $pdo->prepare('SELECT * FROM products WHERE id = ? LIMIT 1');
    $row->execute([$id]);
    $r = $row->fetch();
    return $r ? rvit_repo_map_product_row($r) : [];
}

function rvit_repo_update_product(int $id, array $payload, array $actor): ?array
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare('SELECT * FROM products WHERE id = :id LIMIT 1');
    $stmt->execute([':id' => $id]);
    $row = $stmt->fetch();
    if (!$row) {
        return null;
    }

    $fields = ['updated_by_name = :actor'];
    $params = [':id' => $id, ':actor' => rvit_clean_text((string)($actor['full_name'] ?? 'Admin'), 120)];
    foreach (['name' => 160, 'tagline' => 255, 'category' => 80] as $col => $len) {
        if (array_key_exists($col, $payload)) {
            $fields[] = "{$col} = :{$col}";
            $params[":{$col}"] = rvit_clean_text($payload[$col], $len);
        }
    }
    if (array_key_exists('availabilityNote', $payload) || array_key_exists('description', $payload)) {
        $fields[] = 'description = :desc';
        $params[':desc'] = rvit_clean_text($payload['availabilityNote'] ?? $payload['description'], 4000);
    }
    if (array_key_exists('capabilities', $payload) && is_array($payload['capabilities'])) {
        $fields[] = 'capabilities_json = :caps';
        $params[':caps'] = json_encode(array_values($payload['capabilities']), JSON_UNESCAPED_UNICODE);
    } elseif (array_key_exists('deploymentApproach', $payload)) {
        $caps = array_values(array_filter(array_map('trim', explode('·', (string)$payload['deploymentApproach']))));
        $fields[] = 'capabilities_json = :caps';
        $params[':caps'] = json_encode($caps, JSON_UNESCAPED_UNICODE);
    }
    if (array_key_exists('status', $payload)) {
        $fields[] = 'status = :status';
        $params[':status'] = match ((string)$payload['status']) {
            'beta', 'draft' => 'draft',
            'roadmap', 'archived' => 'archived',
            default => 'published',
        };
    }
    if (array_key_exists('sortOrder', $payload)) {
        $fields[] = 'sort_order = :ord';
        $params[':ord'] = (int)$payload['sortOrder'];
    }

    $pdo->prepare('UPDATE products SET ' . implode(', ', $fields) . ' WHERE id = :id')->execute($params);
    rvit_log_activity('PRODUCT_UPDATED', 'products', (string)$row['slug'], ['id' => $id], $actor);

    $stmt->execute([':id' => $id]);
    $updated = $stmt->fetch();
    return $updated ? rvit_repo_map_product_row($updated) : null;
}

function rvit_repo_get_system_settings(): array
{
    $pdo = rvit_db();
    $rows = $pdo->query('SELECT setting_key, setting_value, updated_at FROM system_settings')->fetchAll() ?: [];
    $map = [];
    $latest = gmdate('c');
    foreach ($rows as $r) {
        $map[(string)$r['setting_key']] = (string)$r['setting_value'];
        if (!empty($r['updated_at'])) {
            $latest = (string)$r['updated_at'];
        }
    }
    $validSeasons = ['auto', 'winter', 'spring', 'summer', 'monsoon', 'autumn', 'off'];
    $rawSeason = (string)($map['seasonal_atmosphere'] ?? 'auto');
    $season = in_array($rawSeason, $validSeasons, true) ? $rawSeason : 'auto';

    return [
        'siteTitle' => $map['site_title'] ?? 'RVITians — Software Engineering & Technology Solutions',
        'maintenanceMode' => ($map['maintenance_mode'] ?? '0') === '1',
        'emailNotifications' => ($map['email_notifications'] ?? '1') === '1',
        'enableClientPortal' => ($map['enable_client_portal'] ?? '1') === '1',
        'acceptNewRequests' => ($map['accept_new_requests'] ?? $map['allow_public_chat'] ?? '1') === '1',
        'defaultPageSize' => max(5, min(100, (int)($map['default_page_size'] ?? 25))),
        'backupRetentionDays' => max(7, min(365, (int)($map['backup_retention_days'] ?? 30))),
        'seasonalAtmosphere' => $season,
        'lastBackupAt' => ($map['last_backup_at'] ?? '') !== '' ? $map['last_backup_at'] : null,
        'updatedAt' => $latest,
    ];
}

function rvit_repo_update_system_settings(array $payload, array $actor): array
{
    $pdo = rvit_db();
    $validSeasons = ['auto', 'winter', 'spring', 'summer', 'monsoon', 'autumn', 'off'];
    if (array_key_exists('seasonalAtmosphere', $payload)) {
        $candSeason = strtolower(trim((string)$payload['seasonalAtmosphere']));
        $payload['seasonalAtmosphere'] = in_array($candSeason, $validSeasons, true) ? $candSeason : 'auto';
    }
    $map = [
        'siteTitle' => ['key' => 'site_title', 'len' => 200],
        'maintenanceMode' => ['key' => 'maintenance_mode', 'bool' => true],
        'emailNotifications' => ['key' => 'email_notifications', 'bool' => true],
        'enableClientPortal' => ['key' => 'enable_client_portal', 'bool' => true],
        'acceptNewRequests' => ['key' => 'accept_new_requests', 'bool' => true],
        'defaultPageSize' => ['key' => 'default_page_size', 'int' => true],
        'backupRetentionDays' => ['key' => 'backup_retention_days', 'int' => true],
        'seasonalAtmosphere' => ['key' => 'seasonal_atmosphere', 'len' => 24],
    ];
    $stmt = $pdo->prepare(
        'INSERT INTO system_settings (setting_key, setting_value) VALUES (:k, :v)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)'
    );
    foreach ($map as $prop => $cfg) {
        if (!array_key_exists($prop, $payload)) {
            continue;
        }
        $val = !empty($cfg['bool'])
            ? (!empty($payload[$prop]) ? '1' : '0')
            : (!empty($cfg['int']) ? (string)(int)$payload[$prop] : rvit_clean_text($payload[$prop], $cfg['len'] ?? 255));
        $stmt->execute([':k' => $cfg['key'], ':v' => $val]);
    }
    rvit_log_activity('SYSTEM_SETTINGS_UPDATED', 'system_settings', 'global', [], $actor);
    return rvit_repo_get_system_settings();
}

function rvit_repo_normalize_filter_group(string $slug, string $category): string
{
    $trimmed = trim($category);
    $legacyMap = [
        'healthcare saas' => 'Global Healthcare',
        'academic constraint engine' => 'EdTech Platforms',
        'edtech & skill telemetry' => 'EdTech Platforms',
        'iot & agritech advisory' => 'AgriTech & AI',
        'security & anomaly suite' => 'Cybersecurity & Forensics',
    ];
    if ($trimmed !== '') {
        $lower = strtolower($trimmed);
        return $legacyMap[$lower] ?? $trimmed;
    }

    $key = strtolower($slug);
    if (str_contains($key, 'medico') || str_contains($key, 'health')) {
        return 'Global Healthcare';
    }
    if (str_contains($key, 'timetable') || str_contains($key, 'lms') || str_contains($key, 'edtech') || str_contains($key, 'academic')) {
        return 'EdTech Platforms';
    }
    if (str_contains($key, 'agri') || str_contains($key, 'annadhatta') || str_contains($key, 'farm')) {
        return 'AgriTech & AI';
    }
    if (str_contains($key, 'cyber') || str_contains($key, 'security') || str_contains($key, 'meta') || str_contains($key, 'forensic')) {
        return 'Cybersecurity & Forensics';
    }
    return 'Web Applications';
}

function rvit_portfolio_default_team(string $slug, string $id = ''): array
{
    $map = [
        'medico-overseas' => ['Pathan Rabbani'],
        '1' => ['Pathan Rabbani'],
        'automated-educational-timetable-platform' => ['K. Manoj', 'Maha Lakshmi K.', 'M. Venkat Sai'],
        'timetable-management' => ['K. Manoj', 'Maha Lakshmi K.', 'M. Venkat Sai'],
        '2' => ['K. Manoj', 'Maha Lakshmi K.', 'M. Venkat Sai'],
        'enterprise-learning-management-system' => ['Vanguard Core Squad'],
        'traya-yukti-lms' => ['Vanguard Core Squad'],
        '3' => ['Vanguard Core Squad'],
        'smart-agriculture-farm-intelligence' => ['R-Nova'],
        'annadhatta-sarathi' => ['R-Nova'],
        '4' => ['R-Nova'],
        'cyber-threat-detection-security-suite' => ['K. Hari Chandra Sekhar', 'M. Sai Vardhan', 'K. Manoj', 'Sai Kumar M.'],
        'meta-extractor' => ['K. Hari Chandra Sekhar', 'M. Sai Vardhan', 'K. Manoj', 'Sai Kumar M.'],
        '5' => ['K. Hari Chandra Sekhar', 'M. Sai Vardhan', 'K. Manoj', 'Sai Kumar M.'],
        'nexusops-client-operations-portal' => ['Fantastic Four'],
        '6' => ['Fantastic Four'],
        'tradevelocity-b2b-ordering' => ['Muhammad Ayyoob Sheik', 'Raviteja Javvadi', 'Pendyala Sanjay'],
        '7' => ['Muhammad Ayyoob Sheik', 'Raviteja Javvadi', 'Pendyala Sanjay'],
    ];
    $s = strtolower(trim($slug));
    if ($s !== '' && isset($map[$s])) {
        return $map[$s];
    }
    $i = trim($id);
    if ($i !== '' && isset($map[$i])) {
        return $map[$i];
    }
    return ['RVITians Engineering Pod'];
}

function rvit_repo_get_portfolio_public(): array
{
    $pdo = rvit_db();
    $rows = $pdo->query(
        "SELECT * FROM portfolio_projects WHERE status = 'published' ORDER BY sort_order ASC, id ASC"
    )->fetchAll() ?: [];

    $opsFile = dirname(__DIR__) . '/storage/crew_ops.json';
    $portfolioTeams = [];
    if (is_file($opsFile)) {
        $opsRaw = json_decode((string)@file_get_contents($opsFile), true);
        if (is_array($opsRaw['portfolioTeams'] ?? null)) {
            $portfolioTeams = $opsRaw['portfolioTeams'];
        }
    }

    return array_map(static function (array $r) use ($portfolioTeams): array {
        $highlights = json_decode((string)($r['highlights_json'] ?? '[]'), true);
        $stack = json_decode((string)($r['stack_json'] ?? '[]'), true);
        $slug = (string)$r['slug'];
        $idKey = (string)$r['id'];
        $defaultTeam = rvit_portfolio_default_team($slug, $idKey);
        $teamMembers = $portfolioTeams[$idKey] ?? ($portfolioTeams[$slug] ?? $defaultTeam);
        if (!is_array($teamMembers) || empty($teamMembers)) {
            $teamMembers = $defaultTeam;
        }
        $filterGroup = rvit_repo_normalize_filter_group($slug, (string)$r['category']);
        $short = (string)$r['short_description'];
        $full = (string)($r['full_description'] ?: $short);
        return [
            'id' => $idKey,
            'slug' => $slug,
            'name' => (string)$r['title'],
            'classification' => (string)($r['classification'] ?: 'Delivered Real Project'),
            'categoryLabel' => (string)$r['type_label'],
            'filterGroup' => $filterGroup,
            'summary' => $short,
            'problemContext' => $short,
            'technicalImplementation' => $full,
            'features' => is_array($highlights) ? array_values($highlights) : [],
            'stack' => is_array($stack) ? array_values($stack) : [],
            'teamMembers' => array_values($teamMembers),
            'liveUrl' => (string)$r['live_url'],
            'githubUrl' => (string)($r['github_url'] ?? ''),
            'featured' => (bool)$r['is_featured'],
        ];
    }, $rows);
}
