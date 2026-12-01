<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/data/site_data.php';

$pageTitle = 'RVITians Newsroom & Engineering Releases | RVITians';
$pageDescription = 'Platform announcements, RVIT AI Chatboard releases, enterprise cloud modernization briefings, and Knowledge Institute updates.';

$bulletins = [
    [
        'tag' => 'Platform Release',
        'date' => '2026 Release',
        'title' => 'RVIT AI 4-Stage Project Scoping Chatboard & Official Printable Receipt System',
        'summary' => 'Launched conversational intake classifying 6+ SaaS domains, live editable Project Request briefs, RVIT-YYYY-XXXXX token-verified tracking, and multi-copy printable receipts.',
        'href' => 'chat.php',
        'cta' => 'Launch RVIT AI Chatboard',
    ],
    [
        'tag' => 'Architecture',
        'date' => '2026 Briefing',
        'title' => 'Pure-PHP 8.1+ Enterprise Portal & Developer Triage API Stack',
        'summary' => 'Delivered zero-dependency PHP runtime parity featuring sliding-window rate limiting, formula-safe CSV exports, X-RVIT-Dev-Key triage endpoints, and Executive Operations Console.',
        'href' => 'pages/page.php?slug=cloud-modernization',
        'cta' => 'Read Architecture Brief',
    ],
    [
        'tag' => 'Foundation',
        'date' => 'Ongoing Initiative',
        'title' => 'RVITians Knowledge Institute Expands Hybrid Engineering Cohorts in HITEC City',
        'summary' => 'New full-stack, mobile, UI/UX, and cloud/AI tracks mentor final-year engineers on production enterprise software deployments.',
        'href' => 'careers.php',
        'cta' => 'View Engineering Tracks',
    ],
];

require __DIR__ . '/includes/header.php';
?>

<main class="section section-white">
  <div class="container">
    <p class="section-kicker">RVITians Newsroom &amp; IKI</p>
    <h1 class="detail-hero-title">Releases, Briefings &amp; Announcements</h1>
    <p class="section-lead" style="margin-bottom: 36px;">
      Engineering milestones, enterprise software launches, and research publications from the RVITians Knowledge Institute.
    </p>

    <div style="display: flex; flex-direction: column; gap: 20px;">
      <?php foreach ($bulletins as $b): ?>
        <article class="card-surface">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 8px;">
            <span class="badge-pill"><?= e($b['tag']) ?></span>
            <span class="meta-line" style="margin: 0;"><?= e($b['date']) ?></span>
          </div>
          <h2 class="card-title"><?= e($b['title']) ?></h2>
          <p class="body-prose"><?= e($b['summary']) ?></p>
          <a href="<?= e($b['href']) ?>" class="text-link"><?= e($b['cta']) ?> &rarr;</a>
        </article>
      <?php endforeach; ?>
    </div>
  </div>
</main>

<?php require __DIR__ . '/includes/footer.php'; ?>
