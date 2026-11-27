<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/data/site_data.php';

$pageTitle = 'About RVITians — Technology That Creates Real Value | RVITians';
$pageDescription = 'Learn about RVITians — an independent software engineering, product platforms, and technology consulting company building reliable digital systems.';

require __DIR__ . '/includes/header.php';
?>

<main class="section section-white">
  <div class="container">
    <p class="section-kicker">About RVITians</p>
    <h1 class="detail-hero-title">Technology That Creates Real Value.</h1>
    <p class="hero-subtitle-dark">
      RVITians is a multi-disciplinary software engineering, technology solutions and digital products company dedicated to designing, building and scaling dependable digital systems for modern organizations.
    </p>

    <div class="overview-grid" style="margin-bottom: 48px;">
      <div class="card-surface">
        <h2 class="panel-title">Who We Are &amp; How We Create Value</h2>
        <p class="body-prose">
          Our work spans three interconnected business dimensions: Service-Based Engineering (custom software, web, mobile, enterprise applications, applied AI, cloud and IT consulting), Customizable Product Platforms (OpsSuite, CloudPulse, Nexus Core, FlowEngine and LaunchPad) and Strategic Technology Consulting.
        </p>
        <p class="body-prose">
          Every engagement focuses on measurable operational outcomes, clean modular architecture, security by design and intuitive user experiences built to endure.
        </p>
        <a href="chat.php" class="btn btn-primary">Start a Project With RVIT AI &rarr;</a>
      </div>

      <div class="metrics-stack">
        <?php foreach ($ABOUT_PILLARS as $pillar): ?>
          <div class="pillar-row">
            <strong><?= e($pillar['title']) ?></strong>
            <p><?= e($pillar['description']) ?></p>
          </div>
        <?php endforeach; ?>
      </div>
    </div>

    <div class="section-header">
      <p class="section-kicker">The Acronym</p>
      <h2 class="section-title">What RVITians Stands For</h2>
    </div>

    <div class="acronym-grid" style="margin-top: 0; margin-bottom: 48px;">
      <?php foreach ($RVITIANS_ACRONYM as $item): ?>
        <div class="acronym-item">
          <span class="mono-num"><?= e($item['letter']) ?></span>
          <strong><?= e($item['word']) ?></strong>
          <p><?= e($item['description']) ?></p>
        </div>
      <?php endforeach; ?>
    </div>

    <div class="section-header">
      <p class="section-kicker">Execution Standard</p>
      <h2 class="section-title">7-Stage Delivery Lifecycle</h2>
    </div>

    <div class="three-col-grid">
      <?php foreach ($PROCESS_STAGES as $stage): ?>
        <article class="card-surface">
          <p class="meta-line tabular-nums">Stage <?= e($stage['step']) ?></p>
          <h3 class="card-title"><?= e($stage['title']) ?></h3>
          <p class="card-copy"><?= e($stage['description']) ?></p>
        </article>
      <?php endforeach; ?>
    </div>
  </div>
</main>

<?php require __DIR__ . '/includes/footer.php'; ?>
