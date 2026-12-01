<?php
declare(strict_types=1);
$pageTitle = $pageTitle ?? APP_TITLE;
$pageDescription = $pageDescription ?? APP_DESCRIPTION;
$basePath = $basePath ?? '';
$headerClass = !empty($isHeroTransparentHeader) ? 'site-header site-header-transparent' : 'site-header';
$headerCompany = $company ?? (function_exists('rvit_public_site_bundle') ? (rvit_public_site_bundle()['company'] ?? []) : []);
$brandName = trim((string)($headerCompany['company_name'] ?? '')) ?: 'RVITians';
$logoUrl = trim((string)($headerCompany['logo_url'] ?? ''));
$faviconUrl = trim((string)($headerCompany['favicon_url'] ?? ''));
$resolveBrandSrc = static function (string $u) use ($basePath): string {
    if ($u === '') return '';
    if (preg_match('#^https?://#i', $u)) return $u;
    return $basePath . ltrim($u, '/');
};
send_security_headers();
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><?= e($pageTitle) ?></title>
  <meta name="description" content="<?= e($pageDescription) ?>">
  <?php if ($faviconUrl !== ''): ?>
  <link rel="icon" href="<?= e($resolveBrandSrc($faviconUrl)) ?>">
  <?php endif; ?>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Geist:wght@200;300;400;500;600;700&family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="<?= e($basePath) ?>assets/css/style.css">
</head>
<body>
  <header class="<?= e($headerClass) ?>" id="site-header">
    <div class="container header-inner">
      <a href="<?= e($basePath) ?>site.php" class="brand-wordmark" style="display:inline-flex;align-items:center;gap:8px;">
        <?php if ($logoUrl !== ''): ?>
          <img src="<?= e($resolveBrandSrc($logoUrl)) ?>" alt="<?= e($brandName) ?>" style="height:28px;width:auto;object-fit:contain;" onerror="this.style.display='none'">
        <?php endif; ?>
        <span><?= e($brandName) ?></span>
      </a>

      <nav class="main-nav" aria-label="Primary Navigation">
        <a href="<?= e($basePath) ?>chat.php" class="nav-link">Start a Project</a>
        <a href="<?= e($basePath) ?>about.php" class="nav-link">About</a>
        <a href="<?= e($basePath) ?>site.php#services" class="nav-link">Services</a>
        <a href="<?= e($basePath) ?>site.php#solutions" class="nav-link">Solutions</a>
        <a href="<?= e($basePath) ?>site.php#portfolio" class="nav-link">Portfolio</a>
        <a href="<?= e($basePath) ?>careers.php" class="nav-link">Careers</a>
        <a href="<?= e($basePath) ?>admin/index.php" class="nav-link">Admin</a>
      </nav>

      <div class="header-action">
        <a href="<?= e($basePath) ?>chat.php" class="btn btn-primary">Start a Project</a>
      </div>
    </div>
  </header>
