<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/data/site_data.php';

$pageTitle = 'Investor Relations & Corporate Governance | RVITians';
$pageDescription = 'Corporate governance, revenue sustainability model, SaaS product intellectual property, and ESG disclosures for RVITians Technologies.';

$disclosures = [
    ['title' => 'Independent Product & Services Model', 'detail' => 'Balanced recurring SaaS licensing (OpsSuite, CloudPulse, Nexus Core) paired with high-velocity custom enterprise engineering contracts.'],
    ['title' => 'Lean Capital Efficiency', 'detail' => 'Modular microservices and standardized CI/CD blueprints cut client time-to-production while maintaining healthy operating margins.'],
    ['title' => 'Responsible Engineering & Governance', 'detail' => 'Transparent project scoping, maintainable documented architectures, and privacy-first data engineering built for long-term organizational value.'],
    ['title' => 'Security, Compliance & Auditability', 'detail' => 'Tokenized request tracking, RBAC separation of duties, encrypted transport, and full audit timelines across every production system.'],
];

require __DIR__ . '/includes/header.php';
?>

<main class="section section-white">
  <div class="container">
    <p class="section-kicker">Corporate Governance &amp; Disclosures</p>
    <h1 class="detail-hero-title">Investor &amp; Partner Overview</h1>
    <p class="section-lead" style="margin-bottom: 36px;">
      RVITians Technologies operates as an independent software engineering and enterprise cloud platform company focused on durable IP, client retention, and measurable business outcomes.
    </p>

    <div class="two-col-grid" style="margin-bottom: 36px;">
      <?php foreach ($disclosures as $d): ?>
        <article class="card-surface">
          <h2 class="card-title"><?= e($d['title']) ?></h2>
          <p class="body-prose" style="margin: 0;"><?= e($d['detail']) ?></p>
        </article>
      <?php endforeach; ?>
    </div>

    <div class="card-surface">
      <h2 class="panel-title">Executive &amp; Stakeholder Contact</h2>
      <p class="body-prose">
        For institutional partnerships, strategic alliances, or governance documentation requests, contact our corporate desk at <strong><?= e($CONTACT_INFO['email']) ?></strong> or visit <?= e($CONTACT_INFO['office']) ?>.
      </p>
      <a href="legal.php?page=esg" class="text-link">Read ESG &amp; Foundation Report &rarr;</a>
    </div>
  </div>
</main>

<?php require __DIR__ . '/includes/footer.php'; ?>
