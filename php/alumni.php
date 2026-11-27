<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/data/site_data.php';

$pageTitle = 'RVITians Engineering Community & Collaborators | RVITians';
$pageDescription = 'Connect with the RVITians Engineering Network—developers, architects, and collaborators who have contributed to digital platforms and enterprise systems.';

$alumniCohorts = [
    [
        'cohort' => 'Enterprise Cloud & SaaS Builders',
        'focus' => 'Cloud Modernization & Multi-Tenant Architecture',
        'highlights' => 'Contributors who helped architect operational web portals, event-driven Node and PHP microservices, and PostgreSQL multi-branch systems.',
    ],
    [
        'cohort' => 'Mobile, IoT & Applied AI Contributors',
        'focus' => 'Applied LLMs, Sensor Telemetry & Offline-First Apps',
        'highlights' => 'Engineers who shipped cross-platform field apps, constraint-based academic schedulers, and smart document automation pipelines.',
    ],
    [
        'cohort' => 'Peer Architecture & Code Stewardship',
        'focus' => 'Clean Code, Security & Open Collaboration',
        'highlights' => 'Experienced engineers collaborating on architecture reviews, performance tuning, and long-term maintainability across software engagements.',
    ],
];

require __DIR__ . '/includes/header.php';
?>

<main class="section section-white">
  <div class="container">
    <p class="section-kicker">RVITians Global Community</p>
    <h1 class="detail-hero-title">RVITians Engineering Network</h1>
    <p class="section-lead" style="margin-bottom: 36px;">
      The RVITians Engineering Network connects software architects, full-stack developers, UI/UX specialists, and technical collaborators committed to clean software craftsmanship and real-world business value.
    </p>

    <div class="three-col-grid" style="margin-bottom: 40px;">
      <?php foreach ($alumniCohorts as $item): ?>
        <article class="card-surface">
          <span class="badge-pill"><?= e($item['focus']) ?></span>
          <h2 class="card-title" style="margin-top: 12px;"><?= e($item['cohort']) ?></h2>
          <p class="body-prose" style="margin: 0;"><?= e($item['highlights']) ?></p>
        </article>
      <?php endforeach; ?>
    </div>

    <div class="card-surface" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px;">
      <div>
        <h2 class="panel-title" style="margin-bottom: 6px;">Collaborate With RVITians</h2>
        <p class="body-prose" style="margin: 0;">Explore active engineering opportunities or start a new technology engagement with our team.</p>
      </div>
      <div style="display: flex; gap: 10px; flex-wrap: wrap;">
        <a href="careers.php" class="btn btn-primary">Explore Engineering Tracks</a>
        <a href="chat.php" class="btn btn-outline">Start a Project</a>
      </div>
    </div>
  </div>
</main>

<?php require __DIR__ . '/includes/footer.php'; ?>
