<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/config.php';
require_once dirname(__DIR__) . '/includes/repository.php';

send_security_headers();

$user = rvit_auth_current_user();
if ($user === null) {
    header('Location: login.php');
    exit;
}

$csrf = csrf_token();
$initials = '';
foreach (preg_split('/\s+/', trim((string)$user['full_name'])) ?: [] as $part) {
    if ($part !== '') {
        $initials .= strtoupper(mb_substr($part, 0, 1));
    }
    if (mb_strlen($initials) >= 2) {
        break;
    }
}
$initials = $initials ?: 'RV';
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>RVITians Command Center</title>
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
  <div id="cc-layout" class="cc-layout">
    <div id="cc-mobile-backdrop" class="cc-mobile-backdrop"></div>

    <!-- Collapsible Command Center Sidebar -->
    <aside class="cc-sidebar" aria-label="Command Center Navigation">
      <div class="cc-sidebar-header">
        <div class="cc-brand-mark">
          <span class="cc-brand-badge">RV</span>
          <div class="cc-brand-text">
            <strong>RVITians</strong>
            <span>Command Center</span>
          </div>
        </div>
        <button type="button" id="btn-sidebar-collapse" class="cc-btn cc-btn-icon" title="Collapse sidebar" aria-label="Toggle sidebar">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>
        </button>
      </div>

      <nav class="cc-sidebar-nav">
        <div class="cc-nav-group">
          <div class="cc-nav-group-label">Overview</div>
          <button type="button" class="cc-nav-item is-active" data-nav="dashboard" data-perm="dashboard.view">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
            <span class="cc-nav-label">Dashboard</span>
          </button>
        </div>

        <div class="cc-nav-group">
          <div class="cc-nav-group-label">Business Operations</div>
          <button type="button" class="cc-nav-item" data-nav="inquiries" data-perm="inquiries.manage">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
            <span class="cc-nav-label">Contact Inquiries</span>
            <span class="cc-nav-badge" id="badge-inquiries"></span>
          </button>
          <button type="button" class="cc-nav-item" data-nav="requests" data-perm="requests.manage">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
            <span class="cc-nav-label">Project Requests</span>
            <span class="cc-nav-badge" id="badge-requests"></span>
          </button>
          <button type="button" class="cc-nav-item" data-nav="active_projects" data-perm="active_projects.manage">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
            <span class="cc-nav-label">Active Projects</span>
            <span class="cc-nav-badge" id="badge-active-projects"></span>
          </button>
          <button type="button" class="cc-nav-item" data-nav="clients" data-perm="clients.view">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            <span class="cc-nav-label">Clients &amp; Leads</span>
          </button>
        </div>

        <div class="cc-nav-group">
          <div class="cc-nav-group-label">People &amp; Recruitment</div>
          <button type="button" class="cc-nav-item" data-nav="careers" data-perm="careers.manage">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><polyline points="17 11 19 13 23 9"/></svg>
            <span class="cc-nav-label">Career Applications</span>
            <span class="cc-nav-badge" id="badge-careers"></span>
          </button>
          <button type="button" class="cc-nav-item" data-nav="positions" data-perm="positions.manage">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
            <span class="cc-nav-label">Open Positions</span>
          </button>
        </div>

        <div class="cc-nav-group">
          <div class="cc-nav-group-label">Website Management</div>
          <button type="button" class="cc-nav-item" data-nav="portfolio" data-perm="portfolio.manage">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            <span class="cc-nav-label">Portfolio Projects</span>
          </button>
          <button type="button" class="cc-nav-item" data-nav="services" data-perm="services.manage">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
            <span class="cc-nav-label">Services</span>
          </button>
          <button type="button" class="cc-nav-item" data-nav="faqs" data-perm="faqs.manage">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            <span class="cc-nav-label">FAQs</span>
          </button>
          <button type="button" class="cc-nav-item" data-nav="company" data-perm="company.manage">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
            <span class="cc-nav-label">Company Info</span>
          </button>
          <button type="button" class="cc-nav-item" data-nav="socials" data-perm="social.manage">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
            <span class="cc-nav-label">Social Media</span>
          </button>
        </div>

        <div class="cc-nav-group">
          <div class="cc-nav-group-label">Products</div>
          <button type="button" class="cc-nav-item" data-nav="talksy" data-perm="talksy.view,talksy.manage">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            <span class="cc-nav-label">Talksy AI</span>
          </button>
        </div>

        <div class="cc-nav-group">
          <div class="cc-nav-group-label">System</div>
          <button type="button" class="cc-nav-item" data-nav="admin_users" data-perm="system.manage">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            <span class="cc-nav-label">Admin Users &amp; Roles</span>
          </button>
          <button type="button" class="cc-nav-item" data-nav="activity_logs" data-perm="system.manage">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
            <span class="cc-nav-label">Security &amp; Logs</span>
          </button>
          <button type="button" class="cc-nav-item" data-nav="settings" data-perm="profile.manage">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            <span class="cc-nav-label">Settings &amp; Backups</span>
          </button>
        </div>
      </nav>

      <div class="cc-sidebar-footer">
        <div class="cc-sidebar-user">
          <span class="cc-avatar"><?= e($initials) ?></span>
          <div class="cc-sidebar-user-meta">
            <strong><?= e((string)$user['full_name']) ?></strong>
            <span><?= e((string)$user['role_label']) ?></span>
          </div>
        </div>
        <button type="button" id="btn-sign-out" class="cc-nav-item" style="color:var(--cc-red);">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          <span class="cc-nav-label">Sign Out</span>
        </button>
      </div>
    </aside>

    <!-- Main Content Viewport -->
    <div class="cc-main">
      <header class="cc-topbar">
        <div class="cc-topbar-left">
          <button type="button" id="btn-mobile-menu" class="cc-btn cc-btn-icon" aria-label="Open navigation">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          </button>
          <div class="cc-breadcrumb">
            <span>RVITians</span>
            <span>/</span>
            <span id="cc-crumb-section">Overview</span>
            <span>/</span>
            <strong id="cc-crumb-page">Dashboard</strong>
          </div>
        </div>

        <div class="cc-topbar-right">
          <div class="cc-search-wrap">
            <svg class="cc-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input id="cc-global-search" type="search" class="cc-search-input" placeholder="Search records..." autocomplete="off">
            <span class="cc-search-kbd">/</span>
            <div id="cc-search-popover" class="cc-popover" aria-label="Search Results"></div>
          </div>

          <div style="position:relative;">
            <button type="button" id="btn-notifications" class="cc-btn cc-btn-icon" title="Pending actions" aria-label="Notifications">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
              <span id="cc-notif-count" class="cc-notif-count"></span>
            </button>
            <div id="cc-notif-popover" class="cc-popover" aria-label="Pending Action Queue"></div>
          </div>

          <button type="button" id="btn-theme-toggle" class="cc-btn cc-btn-icon" title="Switch light / dark theme" aria-label="Toggle theme">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
          </button>

          <a href="../site.php" target="_blank" rel="noopener" class="cc-btn">Live Site &nearr;</a>
        </div>
      </header>

      <main id="cc-viewport" class="cc-content" aria-live="polite">
        <div class="cc-skeleton-row"></div>
        <div class="cc-skeleton-row"></div>
        <div class="cc-skeleton-row"></div>
      </main>
    </div>
  </div>

  <!-- Slide-Over Detail Drawer -->
  <div id="cc-drawer-backdrop" class="cc-drawer-backdrop" role="dialog" aria-modal="true">
    <div class="cc-drawer">
      <div class="cc-drawer-head">
        <div>
          <h2 id="cc-drawer-title">Record Detail</h2>
          <div id="cc-drawer-sub" class="cc-meta-line"></div>
        </div>
        <button type="button" id="cc-drawer-close" class="cc-btn cc-btn-sm">Close</button>
      </div>
      <div id="cc-drawer-body" class="cc-drawer-body"></div>
    </div>
  </div>

  <!-- Modal Dialog -->
  <div id="cc-modal-backdrop" class="cc-modal-backdrop" role="dialog" aria-modal="true">
    <div class="cc-modal">
      <div class="cc-modal-head">
        <h2 id="cc-modal-title">Edit Record</h2>
        <button type="button" id="cc-modal-close" class="cc-btn cc-btn-sm">Close</button>
      </div>
      <div id="cc-modal-body" class="cc-modal-body"></div>
    </div>
  </div>

  <!-- Toast Stack -->
  <div id="cc-toast-stack" class="cc-toast-stack" aria-live="polite"></div>

  <script>
    window.RVIT_CC_BOOT = <?= json_encode([
        'csrfToken' => $csrf,
        'apiBase' => '../api/command_center.php',
        'uploadUrl' => '../api/upload.php',
        'user' => $user,
    ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?>;
  </script>
  <script src="../assets/js/command-center/core.js"></script>
  <script src="../assets/js/command-center/views-operations.js"></script>
  <script src="../assets/js/command-center/views-cms.js"></script>
  <script src="../assets/js/command-center/views-system.js"></script>
  <script src="../assets/js/command-center/app.js"></script>
</body>
</html>
