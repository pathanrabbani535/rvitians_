<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/data/site_data.php';
require_once __DIR__ . '/includes/repository.php';

$bundle = rvit_public_site_bundle();

// Hydrate public sections dynamically from MySQL CMS with safe fallback to site_data.php
$servicesList = !empty($bundle['services'])
    ? array_map(static fn(array $s): array => [
        'number' => (string)$s['service_number'],
        'title' => (string)$s['title'],
        'summary' => (string)$s['summary'],
        'ctaText' => trim((string)($s['cta_text'] ?? '')) ?: 'Scope With Talksy AI',
        'ctaUrl' => trim((string)($s['cta_url'] ?? '')) ?: 'chat.php',
    ], $bundle['services'])
    : $SERVICES_12;

$portfolioList = !empty($bundle['portfolio'])
    ? array_map(static fn(array $p): array => [
        'slug' => (string)$p['slug'],
        'classification' => (string)$p['classification'],
        'typeLabel' => (string)$p['type_label'],
        'category' => (string)$p['category'],
        'endpoint' => (string)$p['endpoint'],
        'title' => (string)$p['title'],
        'short' => (string)$p['short_description'],
        'image' => (string)$p['image_url'],
    ], $bundle['portfolio'])
    : $PROJECTS;

$careerTracksList = !empty($bundle['positions'])
    ? array_map(static fn(array $pos): array => [
        'title' => (string)$pos['title'],
        'model' => (string)$pos['work_model'],
    ], $bundle['positions'])
    : $CAREER_TRACKS;

$faqsList = $bundle['faqs'] ?? [];
$company = $bundle['company'] ?? [];
$contactEmail = $company['email'] ?? $CONTACT_INFO['email'];
$contactPhone = $company['phone'] ?? $CONTACT_INFO['phone'];
$contactOffice = $company['office_address'] ?? $CONTACT_INFO['office'];

$serviceOptions = !empty($servicesList)
    ? array_merge(array_column($servicesList, 'title'), ['Products & SaaS Solutions', 'Careers & Talent Inquiry', 'General Technology Inquiry'])
    : $SERVICE_OPTIONS;

$csrf = csrf_token();
$productKeys = array_keys($PRODUCT_SUITES);
$initialProductKey = $productKeys[0];
$isHeroTransparentHeader = true;

$heroHeadlines = [
    'RVITIANS INNOVATIVE SERVICE SOLUTIONS',
    'NEXT-GEN ENTERPRISE SAAS ACCELERATION',
    'PRODUCTION-GRADE WEB CLIENT PLATFORMS',
    'AUTONOMOUS CLOUD & AI ECOSYSTEMS',
];

require __DIR__ . '/includes/header.php';
?>

<main id="main-content">
  <!-- Hero Section -->
  <section id="hero" class="hero-section hero-section-video">
    <div class="hero-media">
      <video
        id="hero-bg-video"
        class="hero-video"
        autoplay
        loop
        muted
        playsinline
        poster="assets/images/hero_saas_enterprise.jpg"
        aria-hidden="true"
      >
        <source src="assets/video/hero-bg.mp4" type="video/mp4">
      </video>
      <div class="hero-scrim hero-scrim-clear"></div>
    </div>

    <div class="container hero-content hero-content-centered">
      <h1
        class="hero-title hero-typewriter-heading"
        data-typewriter-headlines="<?= e(json_encode($heroHeadlines, JSON_UNESCAPED_SLASHES) ?: '[]') ?>"
        aria-live="polite"
      >
        <span class="typewriter-text"><?= e($heroHeadlines[0]) ?></span><span class="typewriter-cursor" aria-hidden="true">|</span>
      </h1>
      <p class="hero-saas-subtitle">Software-as-a-Service</p>
      <p class="hero-subtitle hero-subtitle-centered">
        <?= e($company['description'] ?? 'We engineer intelligent digital solutions, powerful software products and innovative cloud technology experiences that help businesses move forward.') ?>
      </p>
      <p class="hero-acronym">
        <strong><?= e($company['company_name'] ?? 'RVITians') ?></strong> &mdash; <?= e($company['tagline'] ?? 'Real Value, Innovation, Technology, Infrastructure, Applications, Networking & Services.') ?>
      </p>
      <div class="hero-actions hero-actions-centered">
        <a href="chat.php" class="btn btn-primary btn-lg">Start a Project &rarr;</a>
        <a href="#services" class="btn btn-secondary btn-lg">Explore Our Services</a>
      </div>
    </div>
  </section>

  <!-- About RVITians -->
  <section id="about" class="section section-white">
    <div class="container">
      <div class="overview-grid">
        <div>
          <p class="section-kicker">Company Overview</p>
          <h2 class="section-title">Engineering Ideas Into Impact.</h2>
          <p class="body-prose">
            <?= e($company['description'] ?? 'RVITians is a multi-disciplinary software engineering, technology solutions and digital products company driven by a clear mission: building software that simplifies workflows, elevates experiences and solves tangible business challenges.') ?>
          </p>
          <div style="display: grid; gap: 12px; margin: 20px 0 24px;">
            <?php foreach ($BUSINESS_DIMENSIONS as $dim): ?>
              <div class="card-surface" style="padding: 14px 18px;">
                <p class="meta-line" style="margin: 0 0 4px;"><?= e($dim['number']) ?> &middot; <?= e($dim['title']) ?></p>
                <p class="card-copy" style="margin: 0;"><?= e($dim['description']) ?></p>
              </div>
            <?php endforeach; ?>
          </div>
          <a href="#process" class="text-link">Discover Our Approach &rarr;</a>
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

      <div class="acronym-grid">
        <?php foreach ($RVITIANS_ACRONYM as $item): ?>
          <div class="acronym-item">
            <span class="mono-num"><?= e($item['letter']) ?></span>
            <strong><?= e($item['word']) ?></strong>
            <p><?= e($item['description']) ?></p>
          </div>
        <?php endforeach; ?>
      </div>
    </div>
  </section>

  <!-- Software & Technology Services (CMS Driven) -->
  <section id="services" class="section section-muted">
    <div class="container">
      <div class="section-header">
        <p class="section-kicker">Our Capabilities</p>
        <h2 class="section-title">Software &amp; Technology Services</h2>
        <p class="body-prose">Specialized engineering disciplines delivered under one cohesive standard of architectural quality, security and design clarity.</p>
      </div>

      <div class="three-col-grid">
        <?php foreach ($servicesList as $svc): ?>
          <article class="card-surface">
            <p class="meta-line tabular-nums"><?= e($svc['number']) ?></p>
            <h3 class="card-title"><?= e($svc['title']) ?></h3>
            <p class="card-copy"><?= e($svc['summary']) ?></p>
            <a href="<?= e($svc['ctaUrl'] ?? 'chat.php') ?>" class="text-link"><?= e($svc['ctaText'] ?? 'Scope With Talksy AI') ?> &rarr;</a>
          </article>
        <?php endforeach; ?>
      </div>
    </div>
  </section>

  <!-- Modular Platforms & Enterprise Product Suites -->
  <section id="solutions" class="section section-white">
    <div class="container">
      <div class="section-header">
        <p class="section-kicker">Products &amp; Solutions</p>
        <h2 class="section-title">Modular Platforms &amp; Enterprise Product Suites</h2>
      </div>

      <div class="offerings-layout">
        <div class="offerings-tabs" role="tablist" aria-label="Product Suites">
          <?php foreach ($PRODUCT_SUITES as $key => $suite): ?>
            <button
              type="button"
              role="tab"
              class="offering-tab <?= $key === $initialProductKey ? 'is-active' : '' ?>"
              data-offering-tab="<?= e($key) ?>"
              aria-selected="<?= $key === $initialProductKey ? 'true' : 'false' ?>"
            >
              <span><?= e($suite['category']) ?></span>
              <span class="tab-sub"><?= e($suite['badge']) ?></span>
            </button>
          <?php endforeach; ?>
        </div>

        <div class="offerings-panel">
          <?php foreach ($PRODUCT_SUITES as $key => $suite): ?>
            <div
              class="offering-detail <?= $key === $initialProductKey ? 'is-active' : '' ?>"
              data-offering-panel="<?= e($key) ?>"
              role="tabpanel"
            >
              <div class="offering-body" style="grid-column: 1 / -1;">
                <p class="meta-line"><?= e($suite['badge']) ?> &middot; <?= e($suite['category']) ?></p>
                <h3 class="panel-title"><?= e($suite['title']) ?></h3>
                <p class="body-prose"><?= e($suite['description']) ?></p>
                <ul class="detail-list">
                  <?php foreach ($suite['features'] as $feat): ?>
                    <li><?= e($feat) ?></li>
                  <?php endforeach; ?>
                </ul>
                <div class="panel-actions">
                  <a href="offering.php?suite=<?= e($suite['id']) ?>" class="btn btn-primary">Explore <?= e($suite['category']) ?></a>
                  <a href="chat.php" class="btn btn-outline">Start Scoping</a>
                </div>
              </div>
            </div>
          <?php endforeach; ?>
        </div>
      </div>
    </div>
  </section>

  <!-- Technology Ecosystem -->
  <section id="technology" class="section section-muted">
    <div class="container">
      <div class="section-header">
        <p class="section-kicker">Technology Ecosystem</p>
        <h2 class="section-title">Engineered With Proven, Modern Technologies</h2>
      </div>

      <div class="tech-grid">
        <?php foreach ($TECH_STACK as $tech): ?>
          <div class="card-surface" style="padding: 18px;">
            <strong style="display: block; font-size: 0.95rem;"><?= e($tech['name']) ?></strong>
            <span style="font-size: 0.8rem; color: var(--text-secondary);"><?= e($tech['category']) ?></span>
          </div>
        <?php endforeach; ?>
      </div>
    </div>
  </section>

  <!-- 7-Stage Process -->
  <section id="process" class="section section-white">
    <div class="container">
      <div class="section-header">
        <p class="section-kicker">How We Work</p>
        <h2 class="section-title">Our 7-Stage Software Engineering Process</h2>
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
  </section>

  <!-- Portfolio & Engineered Solutions (CMS Driven) -->
  <section id="portfolio" class="section section-muted">
    <div class="container">
      <div class="section-header">
        <p class="section-kicker">Featured Work &amp; Platforms</p>
        <h2 class="section-title">Portfolio &amp; Engineered Solutions</h2>
        <p class="body-prose">Delivered production client platforms and architectural blueprints engineered by RVITians.</p>
      </div>

      <div class="three-col-grid">
        <?php foreach ($portfolioList as $proj): ?>
          <article class="card-surface" style="display: flex; flex-direction: column; justify-content: space-between;">
            <div>
              <p class="meta-line">
                <strong style="color: var(--accent);"><?= e($proj['classification']) ?></strong> &middot; <?= e($proj['category']) ?>
              </p>
              <h3 class="card-title"><?= e($proj['title']) ?></h3>
              <?php if (!empty($proj['endpoint'])): ?>
                <p class="card-copy" style="font-family: var(--font-mono); font-size: 0.78rem; color: var(--accent);"><?= e($proj['endpoint']) ?></p>
              <?php endif; ?>
              <p class="card-copy"><?= e($proj['short']) ?></p>
            </div>
            <div style="padding-top: 12px; border-top: 1px solid var(--border-hairline);">
              <a href="project.php?slug=<?= e($proj['slug']) ?>" class="text-link">View Project Brief &rarr;</a>
            </div>
          </article>
        <?php endforeach; ?>
      </div>
    </div>
  </section>

  <!-- Why Choose RVITians & Careers -->
  <section id="advantage" class="section section-white">
    <div class="container">
      <div class="section-header">
        <p class="section-kicker">Why Choose Us</p>
        <h2 class="section-title">Why Choose RVITians?</h2>
      </div>

      <div class="three-col-grid" style="margin-bottom: 64px;">
        <?php foreach ($ADVANTAGES as $adv): ?>
          <article class="card-surface">
            <h3 class="card-title"><?= e($adv['title']) ?></h3>
            <p class="card-copy"><?= e($adv['description']) ?></p>
          </article>
        <?php endforeach; ?>
      </div>

      <div id="careers" class="overview-grid">
        <div>
          <p class="section-kicker">Careers at RVITians</p>
          <h2 class="section-title">Build Meaningful Software With Curious Minds</h2>
          <p class="body-prose">
            We welcome passionate developers, UI/UX designers, cloud architects and technology enthusiasts who care about clean code, thoughtful design and solving real-world engineering challenges.
          </p>
          <a href="careers.php" class="btn btn-primary">Explore Open Positions</a>
        </div>
        <div class="metrics-stack">
          <?php foreach ($careerTracksList as $track): ?>
            <div class="metric-row">
              <span style="font-weight: 600;"><?= e($track['title']) ?></span>
              <span class="metric-label"><?= e($track['model']) ?></span>
            </div>
          <?php endforeach; ?>
        </div>
      </div>
    </div>
  </section>

  <?php if (!empty($faqsList)): ?>
  <!-- Frequently Asked Questions (CMS Driven) -->
  <section id="faqs" class="section section-muted">
    <div class="container">
      <div class="section-header">
        <p class="section-kicker">Common Questions</p>
        <h2 class="section-title">Frequently Asked Questions</h2>
      </div>
      <div style="display:grid; gap:12px; max-width:860px;">
        <?php foreach ($faqsList as $faq): ?>
          <details class="card-surface" style="padding:18px 20px;">
            <summary style="cursor:pointer; font-weight:600; font-size:1rem; list-style:none; display:flex; justify-content:space-between; gap:12px;">
              <span><?= e((string)$faq['question']) ?></span>
              <span style="color:var(--text-secondary); font-size:0.8rem;"><?= e((string)$faq['category']) ?></span>
            </summary>
            <p class="body-prose" style="margin:12px 0 0; font-size:0.94rem;"><?= e((string)$faq['answer']) ?></p>
          </details>
        <?php endforeach; ?>
      </div>
    </div>
  </section>
  <?php endif; ?>

  <!-- Contact Form -->
  <section id="contact" class="section section-dark">
    <div class="container contact-grid">
      <div>
        <p class="section-kicker kicker-light">Start a Conversation</p>
        <h2 class="section-title title-light">Let&rsquo;s Engineer Your Next Digital Product</h2>
        <p class="body-prose prose-light">
          Share your software requirements, modernization goals or technical questions. Our team reviews every inquiry carefully and responds promptly with practical next steps, or jump straight into our <a href="chat.php" style="color: #93c5fd; text-decoration: underline;">Talksy AI Scoping Desk</a>.
        </p>
        <div class="contact-meta">
          <p><strong>Business Email:</strong> <?= e($contactEmail) ?></p>
          <p><strong>Phone &amp; WhatsApp:</strong> <?= e($contactPhone) ?></p>
          <p><strong>Corporate Office:</strong> <?= e($contactOffice) ?></p>
        </div>
      </div>

      <div class="form-card">
        <form id="rvitians-contact-form" action="api/contact.php" method="POST" novalidate>
          <input type="hidden" name="csrf_token" value="<?= e($csrf) ?>">

          <div class="form-row-2">
            <div class="field">
              <label for="fullName">Full Name *</label>
              <input id="fullName" name="fullName" type="text" required>
            </div>
            <div class="field">
              <label for="email">Email Address *</label>
              <input id="email" name="email" type="email" required>
            </div>
          </div>

          <div class="form-row-2">
            <div class="field">
              <label for="phone">Phone Number *</label>
              <input id="phone" name="phone" type="tel" required>
            </div>
            <div class="field">
              <label for="companyName">Company Name</label>
              <input id="companyName" name="companyName" type="text">
            </div>
          </div>

          <div class="form-row-2">
            <div class="field">
              <label for="serviceRequired">Service Required *</label>
              <select id="serviceRequired" name="serviceRequired" required>
                <option value="">Select a service or inquiry area...</option>
                <?php foreach ($serviceOptions as $option): ?>
                  <option value="<?= e($option) ?>"><?= e($option) ?></option>
                <?php endforeach; ?>
              </select>
            </div>
            <div class="field">
              <label for="budget">Estimated Budget (optional)</label>
              <select id="budget" name="budget">
                <option value="">To be discussed</option>
                <option value="Under $5,000">Under $5,000</option>
                <option value="$5,000 - $15,000">$5,000 - $15,000</option>
                <option value="$15,000 - $50,000">$15,000 - $50,000</option>
                <option value="$50,000+">$50,000+</option>
              </select>
            </div>
          </div>

          <div class="field">
            <label for="projectDescription">Project Description *</label>
            <textarea id="projectDescription" name="projectDescription" rows="4" required></textarea>
          </div>

          <div id="form-feedback" class="form-feedback" aria-live="polite"></div>

          <button type="submit" class="btn btn-primary btn-full">Send Project Inquiry</button>
        </form>
      </div>
    </div>
  </section>
</main>

<?php require __DIR__ . '/includes/footer.php'; ?>
