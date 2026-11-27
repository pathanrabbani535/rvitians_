<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/includes/repository.php';

$basePath = $basePath ?? '';
$publicBundle = rvit_public_site_bundle();
$companyInfo = $publicBundle['company'] ?? [];
$activeSocials = $publicBundle['socials'] ?? [];

$companyName = $companyInfo['company_name'] ?? 'RVITians Technologies';
$companyTagline = $companyInfo['tagline'] ?? 'Real Value, Innovation, Technology, Infrastructure, Applications, Networking & Services.';
$companyDesc = $companyInfo['description'] ?? 'RVITians is an independent software engineering and technology solutions company building custom software products, cloud architectures and modern digital platforms.';
$companyEmail = $companyInfo['email'] ?? ($CONTACT_INFO['email'] ?? 'ravilla.vamsikrishna@gmail.com');
$companyPhone = $companyInfo['phone'] ?? ($CONTACT_INFO['phone'] ?? '+91 99512 22238');
$footerCopy = $companyInfo['footer_copyright'] ?? 'RVITians Technologies. All rights reserved. Independent Software & Technology Company.';

if (empty($activeSocials) && empty($publicBundle['dbReady'])) {
    $activeSocials = [
        ['platform_key' => 'linkedin', 'label' => 'LinkedIn', 'url' => 'https://www.linkedin.com/company/rvitians', 'show_in_floating' => true, 'show_in_footer' => true],
        ['platform_key' => 'github', 'label' => 'GitHub', 'url' => 'https://github.com/rvitians', 'show_in_floating' => true, 'show_in_footer' => true],
        ['platform_key' => 'instagram', 'label' => 'Instagram', 'url' => 'https://www.instagram.com/rvitians', 'show_in_floating' => true, 'show_in_footer' => true],
        ['platform_key' => 'x', 'label' => 'X (Twitter)', 'url' => 'https://x.com/rvitians', 'show_in_floating' => true, 'show_in_footer' => true],
    ];
}

$footerSocials = array_values(array_filter($activeSocials, static fn(array $s): bool => !empty($s['show_in_footer']) && trim((string)($s['url'] ?? '')) !== ''));
$floatingSocials = array_values(array_filter($activeSocials, static fn(array $s): bool => !empty($s['show_in_floating']) && trim((string)($s['url'] ?? '')) !== ''));

$socialSvg = static function (string $key): string {
    return match (strtolower($key)) {
        'linkedin' => '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M8.34 17.34V10.17H5.96V17.34H8.34M7.15 9.19C7.98 9.19 8.5 8.64 8.5 7.95C8.48 7.25 7.98 6.71 7.17 6.71C6.36 6.71 5.83 7.25 5.83 7.95C5.83 8.64 6.34 9.19 7.13 9.19H7.15M18.04 17.34V13.23C18.04 11.03 16.86 10 15.3 10C14.04 10 13.47 10.69 13.15 11.18V10.17H10.77C10.8 10.84 10.77 17.34 10.77 17.34H13.15V13.34C13.15 13.13 13.17 12.91 13.23 12.76C13.4 12.33 13.79 11.89 14.44 11.89C15.29 11.89 15.63 12.54 15.63 13.49V17.34H18.04Z"/></svg>',
        'github' => '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2A10 10 0 0 0 2 12C2 16.42 4.87 20.17 8.84 21.5C9.34 21.58 9.5 21.27 9.5 21V19.31C6.73 19.91 6.14 17.97 6.14 17.97C5.68 16.81 5.03 16.5 5.03 16.5C4.12 15.88 5.1 15.9 5.1 15.9C6.1 15.97 6.63 16.93 6.63 16.93C7.5 18.45 8.97 18 9.54 17.76C9.63 17.11 9.89 16.67 10.17 16.42C7.95 16.17 5.62 15.31 5.62 11.5C5.62 10.39 6 9.5 6.65 8.79C6.55 8.54 6.2 7.5 6.75 6.15C6.75 6.15 7.59 5.88 9.5 7.17C10.29 6.95 11.15 6.84 12 6.84C12.85 6.84 13.71 6.95 14.5 7.17C16.41 5.88 17.25 6.15 17.25 6.15C17.8 7.5 17.45 8.54 17.35 8.79C18 9.5 18.38 10.39 18.38 11.5C18.38 15.32 16.04 16.16 13.81 16.41C14.17 16.72 14.5 17.33 14.5 18.26V21C14.5 21.27 14.66 21.59 15.17 21.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2Z"/></svg>',
        'instagram' => '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>',
        'x' => '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
        'youtube' => '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.2 3.6-6.2 3.6z"/></svg>',
        default => '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>',
    };
};
?>
  <footer class="site-footer no-print">
    <div class="container footer-grid">
      <div class="footer-brand-col">
        <div class="brand-wordmark footer-logo"><?= e($companyName) ?></div>
        <p class="footer-copy"><?= e($companyTagline) ?></p>
        <p class="footer-copy" style="margin-top: 10px;"><?= e($companyDesc) ?></p>
        <?php if (!empty($footerSocials)): ?>
          <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:16px;" aria-label="Footer Social Channels">
            <?php foreach ($footerSocials as $soc): ?>
              <a
                href="<?= e((string)$soc['url']) ?>"
                target="_blank"
                rel="noopener noreferrer"
                title="<?= e((string)$soc['label']) ?>"
                aria-label="<?= e((string)$soc['label']) ?>"
                style="display:inline-flex; align-items:center; justify-content:center; width:36px; height:36px; border-radius:8px; border:1px solid rgba(148,163,184,0.28); color:#e2e8f0; background:rgba(15,23,42,0.5); text-decoration:none;"
              >
                <?= $socialSvg((string)$soc['platform_key']) ?>
              </a>
            <?php endforeach; ?>
          </div>
        <?php endif; ?>
      </div>

      <div>
        <h3 class="footer-heading">Services</h3>
        <ul class="footer-list">
          <li>Custom Software</li>
          <li>Website Development</li>
          <li>Mobile Applications</li>
          <li>Enterprise Applications</li>
          <li>AI &amp; Machine Learning</li>
          <li>Cloud Solutions</li>
          <li><a href="<?= e($basePath) ?>site.php#services">Explore All Services &rarr;</a></li>
        </ul>
      </div>

      <div>
        <h3 class="footer-heading">Platform &amp; Consoles</h3>
        <ul class="footer-list">
          <li><a href="<?= e($basePath) ?>offering.php?suite=opssuite">OpsSuite Apps</a></li>
          <li><a href="<?= e($basePath) ?>offering.php?suite=cloudpulse">CloudPulse SaaS</a></li>
          <li><a href="<?= e($basePath) ?>offering.php?suite=nexus-core">Nexus Enterprise</a></li>
          <li><a href="<?= e($basePath) ?>pages/page.php?slug=cloud-modernization">Topic Catalog &rarr;</a></li>
          <li><a href="<?= e($basePath) ?>chat.php">Talksy AI Scoping Desk &rarr;</a></li>
          <li><a href="<?= e($basePath) ?>admin/index.php">RVITians Command Center &rarr;</a></li>
        </ul>
      </div>

      <div>
        <h3 class="footer-heading">Company &amp; Contact</h3>
        <ul class="footer-list">
          <li><a href="<?= e($basePath) ?>about.php">About RVITians</a></li>
          <li><a href="<?= e($basePath) ?>careers.php">Careers &amp; Open Roles</a></li>
          <li><a href="<?= e($basePath) ?>alumni.php">Alumni Network</a></li>
          <li><a href="<?= e($basePath) ?>newsroom.php">Newsroom &amp; Releases</a></li>
          <li><a href="<?= e($basePath) ?>investors.php">Investor Relations</a></li>
          <li><a href="<?= e($basePath) ?>country.php">Regional Desks</a></li>
          <li><a href="mailto:<?= e($companyEmail) ?>"><?= e($companyEmail) ?></a></li>
          <li><a href="tel:<?= e(preg_replace('/[^+\d]/', '', $companyPhone) ?: $companyPhone) ?>"><?= e($companyPhone) ?></a></li>
        </ul>
      </div>
    </div>

    <div class="container footer-bottom">
      <p>&copy; <?= date('Y') ?> <?= e($footerCopy) ?></p>
      <p class="footer-legal">
        <a href="<?= e($basePath) ?>legal.php?page=privacy">Privacy Policy</a> &middot;
        <a href="<?= e($basePath) ?>legal.php?page=terms">Terms &amp; Conditions</a> &middot;
        <a href="<?= e($basePath) ?>legal.php?page=cookies">Cookie Policy</a> &middot;
        <a href="<?= e($basePath) ?>legal.php?page=esg">ESG &amp; Foundation</a> &middot;
        <a href="<?= e($basePath) ?>legal.php?page=sitemap">Sitemap</a>
      </p>
    </div>
  </footer>

  <?php if (!empty($floatingSocials)): ?>
    <div id="rvit-follow-us-widget" class="no-print" style="position:fixed; right:20px; bottom:20px; z-index:45; display:flex; flex-direction:column; align-items:flex-end; gap:8px;">
      <div id="rvit-follow-menu" style="display:none; flex-direction:column; gap:6px; background:#0f172a; border:1px solid rgba(148,163,184,0.28); border-radius:12px; padding:8px; min-width:170px; box-shadow:0 12px 30px rgba(2,6,23,0.35);">
        <?php foreach ($floatingSocials as $soc): ?>
          <a
            href="<?= e((string)$soc['url']) ?>"
            target="_blank"
            rel="noopener noreferrer"
            style="display:flex; align-items:center; gap:10px; padding:8px 10px; border-radius:8px; color:#f8fafc; text-decoration:none; font-size:0.84rem; font-weight:500;"
          >
            <?= $socialSvg((string)$soc['platform_key']) ?>
            <span><?= e((string)$soc['label']) ?></span>
          </a>
        <?php endforeach; ?>
      </div>
      <button
        type="button"
        id="rvit-follow-toggle"
        aria-expanded="false"
        style="display:inline-flex; align-items:center; gap:8px; padding:10px 16px; border-radius:999px; border:1px solid rgba(148,163,184,0.3); background:#0f172a; color:#ffffff; font-weight:600; font-size:0.84rem; cursor:pointer; box-shadow:0 10px 24px rgba(15,23,42,0.28);"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
        <span>Follow Us</span>
      </button>
    </div>
    <script>
      (function () {
        var btn = document.getElementById('rvit-follow-toggle');
        var menu = document.getElementById('rvit-follow-menu');
        if (!btn || !menu) return;
        btn.addEventListener('click', function () {
          var open = menu.style.display === 'flex';
          menu.style.display = open ? 'none' : 'flex';
          btn.setAttribute('aria-expanded', open ? 'false' : 'true');
        });
      })();
    </script>
  <?php endif; ?>

  <script src="<?= e($basePath) ?>assets/js/main.js"></script>
</body>
</html>
