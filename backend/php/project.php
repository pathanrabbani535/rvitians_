<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/data/site_data.php';
require_once __DIR__ . '/includes/repository.php';

$bundle = rvit_public_site_bundle();
$allProjects = !empty($bundle['portfolio'])
    ? array_map(static fn(array $p): array => [
        'slug' => (string)$p['slug'],
        'typeLabel' => (string)$p['type_label'],
        'category' => (string)$p['category'],
        'endpoint' => (string)$p['endpoint'],
        'title' => (string)$p['title'],
        'short' => (string)$p['short_description'],
        'full' => (string)($p['full_description'] ?? ''),
        'highlights' => is_array($p['highlights'] ?? null) ? $p['highlights'] : [],
        'stack' => is_array($p['stack'] ?? null) ? $p['stack'] : [],
        'image' => (string)$p['image_url'],
        'liveUrl' => (string)($p['live_url'] ?? ''),
        'githubUrl' => (string)($p['github_url'] ?? ''),
        'seoTitle' => (string)($p['seo_title'] ?? ''),
        'seoDescription' => (string)($p['seo_description'] ?? ''),
    ], $bundle['portfolio'])
    : $PROJECTS;

$slug = trim((string)($_GET['slug'] ?? ''));
$selectedProject = $allProjects[0];
foreach ($allProjects as $proj) {
    if ($proj['slug'] === $slug) {
        $selectedProject = $proj;
        break;
    }
}

$pageTitle = !empty($selectedProject['seoTitle']) ? $selectedProject['seoTitle'] : ($selectedProject['title'] . ' | RVITians Portfolio');
$pageDescription = !empty($selectedProject['seoDescription']) ? $selectedProject['seoDescription'] : $selectedProject['short'];

require __DIR__ . '/includes/header.php';
?>

<main class="section section-white">
  <div class="container">
    <p class="meta-line">
      <a href="site.php#portfolio" class="text-link">&larr; All Portfolio Platforms</a>
      &middot;
      <span><?= e($selectedProject['typeLabel']) ?></span>
      &middot;
      <span><?= e($selectedProject['category']) ?></span>
    </p>

    <h1 class="detail-hero-title"><?= e($selectedProject['title']) ?></h1>

    <div class="detail-grid">
      <div>
        <div class="detail-banner">
          <img src="<?= e($selectedProject['image']) ?>" alt="<?= e($selectedProject['title']) ?>">
        </div>
        <?php if (!empty($selectedProject['endpoint'])): ?>
          <p class="pipeline-strip"><?= e($selectedProject['endpoint']) ?></p>
        <?php endif; ?>
        <p class="body-prose"><?= e($selectedProject['short']) ?></p>
        <?php if (!empty($selectedProject['full'])): ?>
          <p class="body-prose"><?= e($selectedProject['full']) ?></p>
        <?php endif; ?>
      </div>

      <aside class="card-surface">
        <h2 class="panel-title">Highlights &amp; Stack</h2>
        <ul class="detail-list">
          <?php foreach ($selectedProject['highlights'] as $hl): ?>
            <li><?= e((string)$hl) ?></li>
          <?php endforeach; ?>
        </ul>
        <?php if (!empty($selectedProject['stack'])): ?>
          <p class="pipeline-strip"><?= e(implode(' · ', $selectedProject['stack'])) ?></p>
        <?php endif; ?>
        <div class="stack-links">
          <?php if (!empty($selectedProject['liveUrl'])): ?>
            <a href="<?= e($selectedProject['liveUrl']) ?>" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-full">Visit Live Platform</a>
          <?php endif; ?>
          <?php if (!empty($selectedProject['githubUrl'])): ?>
            <a href="<?= e($selectedProject['githubUrl']) ?>" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-full">View Source Repository</a>
          <?php endif; ?>
          <a href="chat.php" class="btn btn-primary btn-full">Start a Similar Project</a>
        </div>
      </aside>
    </div>
  </div>
</main>

<?php require __DIR__ . '/includes/footer.php'; ?>
