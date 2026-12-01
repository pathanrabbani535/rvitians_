import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = fs.existsSync(path.join(process.cwd(), 'backend'))
  ? process.cwd()
  : path.resolve(process.cwd(), '..');

function findPhpBinary(): string | null {
  const candidates = process.platform === 'win32'
    ? ['D:\\xampp\\php\\php.exe', 'php']
    : ['php'];
  for (const bin of candidates) {
    try {
      execFileSync(bin, ['-v'], { stdio: 'ignore' });
      return bin;
    } catch {
      // Try next candidate
    }
  }
  return null;
}

test('P0-A/B/C/E/Upload: v2_router.php enforces password, CSRF, ID/email login, safe errors, and real uploads', () => {
  const router = fs.readFileSync(path.join(ROOT, 'backend', 'php', 'api', 'v2_router.php'), 'utf8');

  // Password change must require currentPassword and never bypass verification
  assert.match(router, /if \(\$currentPass === ''\)/);
  assert.match(router, /rvit_auth_change_password\(/);

  // CSRF protection must be enforced on cookie-authenticated state-changing requests
  assert.match(router, /function rvit_v2_require_csrf\(/);
  assert.match(router, /if \(\$viaCookie && in_array\(\$method, \['POST', 'PUT', 'PATCH', 'DELETE'\], true\)\)/);
  assert.match(router, /if \(\$path === '\/api\/rvit\/csrf'\)/);

  // Admin login accepts an explicit ID or email and never auto-selects first super_admin
  assert.doesNotMatch(router, /SELECT email FROM admin_users WHERE role = 'super_admin'/);
  assert.match(router, /\$data\['identifier'\] \?\? \$data\['email'\]/);
  assert.match(router, /rvit_auth_login\(\$identifier, \$password\)/);

  // Synthetic addFile stub must be disabled; real multipart upload + download routes must exist
  assert.match(router, /Synthetic attachment metadata is disabled/);
  assert.match(router, /\/api\/rvit\/cc\/projects\/\(\\d\+\)\/attachments/);
  assert.match(router, /\/api\/rvit\/cc\/attachments\/\(\\d\+\)\/download/);

  // Global Throwable handler must not expose raw exception messages to clients
  assert.doesNotMatch(router, /'Server error: ' \. \$e->getMessage\(\)/);
  assert.match(router, /error_log\('\[rvit-api\] '/);
});

test('P0-D: Logical SQL backup excludes authentication and token tables', () => {
  const repoSystem = fs.readFileSync(path.join(ROOT, 'backend', 'php', 'includes', 'repo_system.php'), 'utf8');
  assert.doesNotMatch(repoSystem, /rvit_repo_backup_table_list\(true\)/);
  assert.match(repoSystem, /rvit_repo_backup_table_list\(false\)/);
});

test('P0-G: crew_auth.php passes PDO and IP to login throttling helpers', () => {
  const crewAuth = fs.readFileSync(path.join(ROOT, 'backend', 'php', 'includes', 'crew_auth.php'), 'utf8');
  assert.match(crewAuth, /rvit_record_login_attempt\(rvit_db\(\),\s*rvit_crew_login_throttle_key\(\$email\),\s*rvit_client_ip\(\),\s*\$success\)/);
  assert.match(crewAuth, /rvit_is_login_throttled\(rvit_db\(\),\s*rvit_crew_login_throttle_key\(\$email\),\s*rvit_client_ip\(\)\)/);
  assert.match(crewAuth, /!empty\(\$verdict\['throttled'\]\)/);
});

test('P0-H: Secondary Node server.ts has no hardcoded passphrase fallback and gates preview auth', () => {
  const serverTs = fs.readFileSync(path.join(ROOT, 'backend', 'server.ts'), 'utf8');
  assert.doesNotMatch(serverTs, /DEFAULT_ADMIN_PASSPHRASE/);
  assert.doesNotMatch(serverTs, /RVITians@Admin2026/);
  assert.match(serverTs, /RVIT_ALLOW_PREVIEW_AUTH === 'true'/);
  assert.match(serverTs, /if \(!matchesCurrent\)/);
  assert.match(serverTs, /const identifier = String\(body\.identifier \?\? body\.email \?\? ''\)/);
  assert.match(serverTs, /user\.status === 'active'/);
  assert.match(serverTs, /user\.id\.toLowerCase\(\) === identifier \|\| user\.email\.toLowerCase\(\) === identifier/);
  assert.match(serverTs, /if \(adminAccount && \(matchesCustom \|\| matchesEnv\)\)/);
  assert.match(serverTs, /crewProfiles\.get\(crewRollNumber\)/);
  assert.match(serverTs, /crewAccessRole === 'admin' \|\| crewAccessRole === 'super_admin'/);
  assert.match(serverTs, /getCrewAccessRole = \(rollNumber\) => crewProfiles\.get\(rollNumber\.toUpperCase\(\)\)\?\.accessRole/);
  assert.match(serverTs, /if \(role !== 'admin' && role !== 'super_admin'\)/);
});

test('Admin login supports active crew IDs only while their dynamic role grants admin access', () => {
  const router = fs.readFileSync(path.join(ROOT, 'backend', 'php', 'api', 'v2_router.php'), 'utf8');
  const auth = fs.readFileSync(path.join(ROOT, 'backend', 'php', 'includes', 'auth.php'), 'utf8');

  assert.match(router, /rvit_crew_login\(\$identifier, \$password\)/);
  assert.match(router, /rvit_v2_crew_admin_user\(\$token !== '' \? \$token : null, \$crewViaCookie\)/);
  assert.match(router, /\$ops\['roles'\]\[\$rollNumber\]/);
  assert.match(router, /rvit_crew_logout\(\);\s*rvit_json_response\(\['ok' => false, 'error' => 'This account does not currently have Admin access\./);
  assert.match(auth, /function rvit_admin_role_for_crew_access\(string \$accessRole\): \?string/);
  assert.match(auth, /'team_leader', 'team_lead' => 'team_lead'/);
  assert.match(auth, /'member', 'crew_member' => 'member'/);
});

test('Crew bootstrap credentials activate invited accounts and require a password update notice', () => {
  const crewAuth = fs.readFileSync(path.join(ROOT, 'backend', 'php', 'includes', 'crew_auth.php'), 'utf8');
  const crewPage = fs.readFileSync(path.join(ROOT, 'frontend', 'src', 'pages', 'CrewConsolePage.tsx'), 'utf8');
  const envExample = fs.readFileSync(path.join(ROOT, 'backend', '.env.example'), 'utf8');

  assert.match(crewAuth, /RVIT_CREW_INITIAL_PASSWORD/);
  assert.match(crewAuth, /SET password_hash = \?, is_active = 1, must_change_password = 1/);
  assert.match(crewAuth, /account_status = "active" WHERE id = \? AND account_status = "invited"/);
  assert.match(crewPage, /setNeedsPasswordChange\(mustChangePassword\)/);
  assert.match(crewPage, /temporary crew password/);
  assert.match(envExample, /RVIT_CREW_INITIAL_PASSWORD=""/);
});

test('P0-B/F/G (PHP Runtime): CSRF verification, production env guard, and crew_auth signatures execute cleanly', (t) => {
  const phpBin = findPhpBinary();
  if (!phpBin) {
    t.skip('PHP CLI binary not installed in this environment');
    return;
  }

  const script = `
    require '${path.join(ROOT, 'backend', 'php', 'config.php').replace(/\\/g, '/')}';
    require '${path.join(ROOT, 'backend', 'php', 'includes', 'crew_auth.php').replace(/\\/g, '/')}';

    // 1. CSRF verification: valid, missing, invalid
    $_SESSION = [];
    $tok = csrf_token();
    if (!verify_csrf($tok)) { fwrite(STDERR, "valid csrf failed\\n"); exit(1); }
    if (verify_csrf('')) { fwrite(STDERR, "empty csrf accepted\\n"); exit(1); }
    if (verify_csrf('invalid_token_value')) { fwrite(STDERR, "invalid csrf accepted\\n"); exit(1); }

    // 2. Production env validation fails closed on placeholder DB_PASS
    putenv('APP_ENV=production');
    putenv('DB_PASS=change_this_strong_database_password');
    $check = rvit_validate_production_env();
    if (!empty($check['ok'])) { fwrite(STDERR, "placeholder DB_PASS allowed in prod\\n"); exit(1); }

    // 3. Crew auth function signatures accept expected types (reflection check, no live DB required)
    $rfRecord = new ReflectionFunction('rvit_crew_record_attempt');
    $rfThrottled = new ReflectionFunction('rvit_crew_is_throttled');
    if ($rfRecord->getNumberOfParameters() !== 2 || $rfThrottled->getNumberOfParameters() !== 1) {
      fwrite(STDERR, "crew_auth signature mismatch\\n");
      exit(1);
    }

    if (rvit_admin_role_for_crew_access('admin') !== 'admin'
      || rvit_admin_role_for_crew_access('super_admin') !== 'super_admin'
      || rvit_admin_role_for_crew_access('team_leader') !== 'team_lead'
      || rvit_admin_role_for_crew_access('member') !== 'member') {
      fwrite(STDERR, "dynamic admin role mapping mismatch\\n");
      exit(1);
    }
    echo "PHP_SECURITY_CHECKS_OK";
  `;

  const out = execFileSync(phpBin, ['-r', script], { cwd: ROOT, encoding: 'utf8' });
  assert.match(out, /PHP_SECURITY_CHECKS_OK/);
});

