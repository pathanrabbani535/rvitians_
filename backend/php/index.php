<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/data/site_data.php';

if (($_GET['autostart'] ?? '') === '1') {
    header('Location: site.php');
    exit;
}

$pageTitle = APP_TITLE;
$pageDescription = APP_DESCRIPTION;
$heroHeadlines = [
    'RVITIANS INNOVATIVE SERVICE SOLUTIONS',
    'NEXT-GEN ENTERPRISE SAAS ACCELERATION',
    'PRODUCTION-GRADE WEB CLIENT PLATFORMS',
    'AUTONOMOUS CLOUD & AI ECOSYSTEMS',
];
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><?= e($pageTitle) ?></title>
  <meta name="description" content="<?= e($pageDescription) ?>">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Geist:wght@200;300;400;500;600;700&family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/style.css">
</head>
<body class="landing-body">
  <div class="landing-shell">
    <video
      class="landing-bg-video"
      autoplay
      loop
      muted
      playsinline
      poster="assets/images/hero_saas_enterprise.jpg"
      aria-hidden="true"
    >
      <source src="assets/video/hero-bg.mp4" type="video/mp4">
    </video>
    <div class="landing-scrim"></div>

    <header class="landing-header site-header-transparent">
      <div class="container header-inner">
        <a href="index.php" class="brand-wordmark brand-light">RVITians</a>
        <nav class="main-nav main-nav-light" aria-label="Landing Navigation">
          <a href="site.php" class="nav-link">Home</a>
          <a href="site.php#services" class="nav-link">Services</a>
          <a href="site.php#solutions" class="nav-link">Solutions</a>
          <a href="chat.php" class="nav-link">AI Scoping</a>
        </nav>
        <div class="header-action">
          <a href="chat.php" class="btn btn-primary">Start a Project</a>
        </div>
      </div>
    </header>

    <main class="landing-main">
      <div class="container">
        <div class="landing-copy landing-copy-centered">
          <h1
            class="landing-title hero-typewriter-heading"
            data-typewriter-headlines="<?= e(json_encode($heroHeadlines, JSON_UNESCAPED_SLASHES) ?: '[]') ?>"
            aria-live="polite"
          >
            <span class="typewriter-text"><?= e($heroHeadlines[0]) ?></span><span class="typewriter-cursor" aria-hidden="true">|</span>
          </h1>
          <p class="hero-saas-subtitle">Software-as-a-Service</p>
          <p class="hero-subtitle hero-subtitle-centered">
            We engineer intelligent digital solutions, powerful software products and innovative cloud experiences that help modern enterprises move forward.
          </p>
          <div class="hero-actions hero-actions-centered">
            <a href="chat.php" class="btn btn-primary btn-lg">Start a Project &rarr;</a>
            <a href="site.php" class="btn btn-secondary btn-lg">Explore Platform</a>
          </div>
        </div>
      </div>
    </main>

    <footer class="landing-footer">
      <div class="container landing-strip">
        <div><span class="mono-num">01.</span> 12 Software &amp; Cloud Services</div>
        <div><span class="mono-num">02.</span> 5 Flagship Product Suites</div>
        <div><span class="mono-num">03.</span> 7-Stage Engineering Delivery</div>
      </div>
    </footer>
  </div>
  <script src="assets/js/main.js" defer></script>
</body>
</html>
