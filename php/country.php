<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/data/site_data.php';

$regions = [
    'in' => [
        'name' => 'India (Global Engineering HQ)',
        'city' => 'HITEC City, Hyderabad',
        'timezone' => 'IST (UTC+05:30)',
        'address' => $CONTACT_INFO['office'],
        'focus' => 'Primary software engineering pods, RVITians Knowledge Institute, and cloud DevOps command desk.',
    ],
    'us' => [
        'name' => 'North America Client Desk',
        'city' => 'Austin & Remote US Overlap',
        'timezone' => 'CST / EST Overlap',
        'address' => 'Dedicated US overlap engineering squads synchronized with EST/PST business hours.',
        'focus' => 'Enterprise SaaS modernization, HIPAA/SOC-aligned API engineering, and multi-tenant B2B platforms.',
    ],
    'uk' => [
        'name' => 'United Kingdom & Europe Desk',
        'city' => 'London GMT Window',
        'timezone' => 'GMT / CET Overlap',
        'address' => 'UK & EU GDPR-aware cloud architectures hosted in Frankfurt/London cloud regions.',
        'focus' => 'FinTech workflows, ERP modernization, and regulated enterprise client portals.',
    ],
    'sg' => [
        'name' => 'Singapore & APAC Hub',
        'city' => 'Singapore SGT Window',
        'timezone' => 'SGT (UTC+08:00)',
        'address' => 'APAC regional delivery supporting retail, logistics, and hospitality SaaS platforms.',
        'focus' => 'High-speed B2B ordering engines, mobile dispatch apps, and AI document automation.',
    ],
    'ae' => [
        'name' => 'Middle East & UAE Desk',
        'city' => 'Dubai GST Window',
        'timezone' => 'GST (UTC+04:00)',
        'address' => 'Bilingual Arabic/English RTL-ready enterprise web portals and real estate/ERP systems.',
        'focus' => 'Digital transformation, custom CRM ecosystems, and executive analytics dashboards.',
    ],
];

$activeCode = strtolower(trim((string)($_GET['region'] ?? 'in')));
if (!isset($regions[$activeCode])) {
    $activeCode = 'in';
}
$active = $regions[$activeCode];

$pageTitle = 'Global Delivery & Regional Desks (' . $active['name'] . ') | RVITians';
$pageDescription = 'Select your RVITians regional engineering desk for localized time-zone coverage, cloud region compliance, and project intake.';

require __DIR__ . '/includes/header.php';
?>

<main class="section section-white">
  <div class="container">
    <p class="section-kicker">Global Presence &amp; Country Selector</p>
    <h1 class="detail-hero-title">Regional Engineering &amp; Delivery Desks</h1>
    <p class="section-lead" style="margin-bottom: 28px;">
      Choose a delivery region to inspect time-zone coverage, cloud data residency options, and direct engineering contact routing.
    </p>

    <div style="display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 28px;">
      <?php foreach ($regions as $code => $reg): ?>
        <a href="country.php?region=<?= e($code) ?>" class="btn <?= $code === $activeCode ? 'btn-primary' : 'btn-outline' ?>">
          <?= e(strtoupper($code)) ?> &middot; <?= e($reg['city']) ?>
        </a>
      <?php endforeach; ?>
    </div>

    <div class="card-surface" style="margin-bottom: 32px;">
      <span class="badge-pill"><?= e($active['timezone']) ?></span>
      <h2 class="card-title" style="margin-top: 12px;"><?= e($active['name']) ?></h2>
      <p class="body-prose"><?= e($active['focus']) ?></p>
      <div class="req-kv-grid">
        <div class="req-kv">
          <span class="req-kv-label">Delivery Coverage</span>
          <span class="req-kv-value"><?= e($active['address']) ?></span>
        </div>
        <div class="req-kv">
          <span class="req-kv-label">Direct Desk Contact</span>
          <span class="req-kv-value"><?= e($CONTACT_INFO['email']) ?> &middot; <?= e($CONTACT_INFO['phone']) ?></span>
        </div>
      </div>
      <div style="margin-top: 20px;">
        <a href="chat.php" class="btn btn-primary">Scope a Project for <?= e(strtoupper($activeCode)) ?> &rarr;</a>
      </div>
    </div>
  </div>
</main>

<?php require __DIR__ . '/includes/footer.php'; ?>
