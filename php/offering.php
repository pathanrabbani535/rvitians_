<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/data/site_data.php';

$suiteKey = strtolower(trim((string)($_GET['suite'] ?? 'opssuite')));
$suite = $PRODUCT_SUITES[$suiteKey] ?? $PRODUCT_SUITES['opssuite'];

$pageTitle = $suite['category'] . ' | RVITians Technologies';
$pageDescription = $suite['description'];

require __DIR__ . '/includes/header.php';
?>

<main class="section section-white">
  <div class="container">
    <p class="meta-line">
      <a href="site.php#solutions" class="text-link">&larr; All Products &amp; Solutions</a>
      &middot;
      <span><?= e($suite['badge']) ?></span>
    </p>

    <h1 class="detail-hero-title"><?= e($suite['title']) ?></h1>
    <p class="hero-subtitle-dark"><?= e($suite['description']) ?></p>

    <div class="card-surface">
      <h2 class="panel-title">Key Capabilities</h2>
      <ul class="detail-list">
        <?php foreach ($suite['features'] as $feat): ?>
          <li><?= e($feat) ?></li>
        <?php endforeach; ?>
      </ul>
      <p class="pipeline-strip"><?= e($suite['brand']) ?></p>
      <a href="site.php#contact" class="btn btn-primary">Request <?= e($suite['category']) ?> Demo</a>
    </div>
  </div>
</main>

<?php require __DIR__ . '/includes/footer.php'; ?>
