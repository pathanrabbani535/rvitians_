<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/config.php';
require_once dirname(__DIR__) . '/includes/repository.php';

send_security_headers();

if (($_GET['logout'] ?? '') === '1') {
    rvit_auth_logout();
    header('Location: login.php');
    exit;
}

if (rvit_auth_current_user() !== null) {
    header('Location: index.php');
    exit;
}

$error = '';
$identifierValue = '';
$dbReady = rvit_db_try() !== null;
$csrf = csrf_token();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $token = (string)($_POST['csrf_token'] ?? '');
    $identifierValue = trim((string)($_POST['identifier'] ?? $_POST['email'] ?? ''));
    $password = (string)($_POST['password'] ?? '');

    if (!verify_csrf($token)) {
        $error = 'Invalid security token. Please refresh the page and try again.';
    } elseif (!$dbReady) {
        $error = 'Database is not initialized yet. Configure MySQL credentials in .env and run php php/database/migrate.php.';
    } else {
        $res = rvit_auth_login($identifierValue, $password);
        if (!empty($res['ok'])) {
            header('Location: index.php');
            exit;
        }
        $error = (string)($res['error'] ?? 'Invalid credentials.');
    }
}
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Sign In | RVITians Command Center</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../assets/css/command-center.css">
  <script>
    (function(){
      var t = localStorage.getItem('rvit_cc_theme');
      if (t === 'dark' || (!t && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.documentElement.setAttribute('data-theme', 'dark');
      }
    })();
  </script>
</head>
<body>
  <main class="cc-auth-page">
    <div class="cc-auth-card">
      <div class="cc-auth-brand">
        <div class="cc-brand-mark">
          <span class="cc-brand-badge">RV</span>
          <div class="cc-brand-text">
            <strong>RVITians</strong>
            <span>Command Center</span>
          </div>
        </div>
        <button type="button" id="login-theme-toggle" class="cc-btn cc-btn-sm">Theme</button>
      </div>

      <h1 class="cc-view-title" style="margin-bottom:4px;">Sign in to Command Center</h1>
      <p class="cc-view-sub" style="margin-bottom:18px;">
        Manage operations, recruitment, website CMS, Talksy AI, and security.
      </p>

      <?php if (!$dbReady): ?>
        <div class="cc-alert cc-alert-info" role="status">
          <strong>Database Setup Required:</strong> Configure MySQL credentials in <code>.env</code> and execute <code>php php/database/migrate.php</code> to create tables and bootstrap the initial Super Admin account.
        </div>
      <?php endif; ?>

      <?php if ($error !== ''): ?>
        <div class="cc-alert cc-alert-error" role="alert"><?= e($error) ?></div>
      <?php endif; ?>

      <form method="POST" action="login.php" novalidate>
        <input type="hidden" name="csrf_token" value="<?= e($csrf) ?>">

        <div class="cc-field">
          <label for="identifier">Administrator ID or Work Email</label>
          <input id="identifier" name="identifier" type="text" class="cc-input" value="<?= e($identifierValue) ?>" placeholder="Admin ID or admin@rvitians.com" required autocomplete="username">
        </div>

        <div class="cc-field" style="margin-bottom:18px;">
          <label for="password">Password</label>
          <input id="password" name="password" type="password" class="cc-input" placeholder="Enter your password" required autocomplete="current-password">
        </div>

        <button type="submit" class="cc-btn cc-btn-primary" style="width:100%; height:38px;">
          Sign In
        </button>
      </form>

      <div style="margin-top:18px; padding-top:14px; border-top:1px solid var(--cc-border); display:flex; justify-content:space-between; align-items:center; font-size:12px; color:var(--cc-text-muted);">
        <a href="../site.php">&larr; Return to RVITians.com</a>
        <span class="mono">PHP <?= e(PHP_VERSION) ?></span>
      </div>
    </div>
  </main>
  <script>
    document.getElementById('login-theme-toggle')?.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', cur);
      localStorage.setItem('rvit_cc_theme', cur);
    });
  </script>
</body>
</html>
