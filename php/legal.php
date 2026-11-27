<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/data/site_data.php';

$pageKey = strtolower(trim((string)($_GET['page'] ?? 'privacy')));
$pages = [
    'privacy' => [
        'title' => 'Privacy Statement',
        'kicker' => 'Data Protection & Governance',
        'sections' => [
            ['heading' => 'Information We Collect', 'body' => 'When you interact with RVIT AI, submit a contact inquiry, or apply for engineering tracks, we collect only the name, contact details, organization, and project requirements you voluntarily provide.'],
            ['heading' => 'Purpose & Storage', 'body' => 'Submitted scoping briefs and tracking tokens are stored securely on our server (and optional Supabase deployment when configured) strictly for engineering evaluation, pod assignment, and direct client communication.'],
            ['heading' => 'Your Rights', 'body' => 'You may request access, correction, or deletion of your project request records at any time by contacting ' . $CONTACT_INFO['email'] . '.'],
        ],
    ],
    'terms' => [
        'title' => 'Terms of Use',
        'kicker' => 'Platform & Engagement Terms',
        'sections' => [
            ['heading' => 'Scoping Estimates & Proposals', 'body' => 'Conversations with RVIT AI help organize functional requirements into a preliminary Project Request. Final commercial timelines, milestones, and Master Services Agreements (MSA) are issued directly by RVITians leads after technical review.'],
            ['heading' => 'Intellectual Property', 'body' => 'All custom deliverables built under commercial Statement of Work (SOW) contracts transfer clean IP ownership per the executed agreement.'],
            ['heading' => 'Governing Law', 'body' => 'These terms are governed by applicable Indian commercial and IT statutes, with jurisdiction in Hyderabad, Telangana.'],
        ],
    ],
    'cookies' => [
        'title' => 'Cookie Policy',
        'kicker' => 'Session & Security Tokens',
        'sections' => [
            ['heading' => 'Essential Cookies Only', 'body' => 'This PHP platform uses strictly necessary HttpOnly PHP session cookies (`PHPSESSID`) for CSRF form protection and authenticated admin triage sessions.'],
            ['heading' => 'No Third-Party Ad Trackers', 'body' => 'We do not embed advertising trackers or sell browsing profiles to third-party brokers.'],
        ],
    ],
    'esg' => [
        'title' => 'ESG, Governance & Responsible Engineering',
        'kicker' => 'Responsible Engineering',
        'sections' => [
            ['heading' => 'Ethical & Transparent Craftsmanship', 'body' => 'RVITians is committed to honest scoping, transparent engineering documentation, data privacy by design, and building software that creates lasting practical value without artificial complexity.'],
            ['heading' => 'Sustainable Cloud Architectures', 'body' => 'Our cloud engineering practices prioritize lean containerization, resource efficiency, and accessible web interfaces built to WCAG standards.'],
        ],
    ],
    'sitemap' => [
        'title' => 'Platform Sitemap',
        'kicker' => 'Complete PHP Route Directory',
        'sections' => [],
    ],
];

$doc = $pages[$pageKey] ?? $pages['privacy'];
$pageTitle = $doc['title'] . ' | RVITians Technologies';
$pageDescription = $doc['title'] . ' for the RVITians Enterprise SaaS Platform.';

require __DIR__ . '/includes/header.php';
?>

<main class="section section-white">
  <div class="container" style="max-width: 900px;">
    <p class="section-kicker"><?= e($doc['kicker']) ?></p>
    <h1 class="detail-hero-title"><?= e($doc['title']) ?></h1>

    <?php if ($pageKey === 'sitemap'): ?>
      <div class="three-col-grid">
        <div class="card-surface">
          <h2 class="card-title">Public Platform &amp; Corporate</h2>
          <ul class="detail-list">
            <li><a href="index.php" class="text-link">Landing Hero (index.php)</a></li>
            <li><a href="site.php" class="text-link">Enterprise Showcase (site.php)</a></li>
            <li><a href="about.php" class="text-link">About RVITians (about.php)</a></li>
            <li><a href="careers.php" class="text-link">Careers &amp; Tracks (careers.php)</a></li>
            <li><a href="alumni.php" class="text-link">Alumni Network (alumni.php)</a></li>
            <li><a href="newsroom.php" class="text-link">Newsroom &amp; IKI (newsroom.php)</a></li>
            <li><a href="investors.php" class="text-link">Investor Relations (investors.php)</a></li>
            <li><a href="country.php" class="text-link">Regional Desks (country.php)</a></li>
          </ul>
        </div>
        <div class="card-surface">
          <h2 class="card-title">RVIT AI, Catalog &amp; Consoles</h2>
          <ul class="detail-list">
            <li><a href="chat.php" class="text-link">RVIT AI Chatboard (chat.php)</a></li>
            <li><a href="start-project.php" class="text-link">Start Project Redirect</a></li>
            <li><a href="offering.php?suite=opssuite" class="text-link">Product Suites (offering.php)</a></li>
            <li><a href="pages/page.php?slug=cloud-modernization" class="text-link">Dynamic Topic Catalog (pages/page.php)</a></li>
            <li><a href="admin/index.php" class="text-link">Admin &amp; Triage Console</a></li>
            <li><a href="admin-console.php" class="text-link">Executive Server Console</a></li>
            <li><a href="admin/login.php" class="text-link">Admin / Developer Sign-In</a></li>
          </ul>
        </div>
        <div class="card-surface">
          <h2 class="card-title">Governance &amp; Legal</h2>
          <ul class="detail-list">
            <li><a href="legal.php?page=privacy" class="text-link">Privacy Statement</a></li>
            <li><a href="legal.php?page=terms" class="text-link">Terms of Use</a></li>
            <li><a href="legal.php?page=cookies" class="text-link">Cookie Policy</a></li>
            <li><a href="legal.php?page=esg" class="text-link">ESG &amp; Foundation</a></li>
          </ul>
        </div>
      </div>
    <?php else: ?>
      <div class="card-surface" style="display: flex; flex-direction: column; gap: 20px;">
        <?php foreach ($doc['sections'] as $sec): ?>
          <div>
            <h2 class="panel-title" style="font-size: 1.2rem;"><?= e($sec['heading']) ?></h2>
            <p class="body-prose" style="margin: 0;"><?= e($sec['body']) ?></p>
          </div>
        <?php endforeach; ?>
      </div>
    <?php endif; ?>
  </div>
</main>

<?php require __DIR__ . '/includes/footer.php'; ?>
