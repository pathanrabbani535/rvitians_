<?php
declare(strict_types=1);

/**
 * RVITians — Unified PHP 8.2+ Entry Point (XAMPP / Apache / Built-in Server)
 * Serves dynamic per-route SEO metadata, API routing, robots.txt, sitemap.xml,
 * and the compiled browser-side React + Three.js + Tailwind CSS v4 frontend.
 */

$scriptDir = str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/index.php'));
$scriptDir = preg_replace('#/backend$#', '', rtrim($scriptDir, '/')) ?: '';
$basePath = ($scriptDir === '/' || $scriptDir === '.' || $scriptDir === '') ? '' : rtrim($scriptDir, '/');
if (!defined('APP_BASE_PATH')) {
    define('APP_BASE_PATH', $basePath);
}

$requestUri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$relPath = $requestUri;
if ($basePath !== '' && ($relPath === $basePath || str_starts_with($relPath, $basePath . '/'))) {
    $relPath = substr($relPath, strlen($basePath)) ?: '/';
}
$cleanPath = '/' . trim($relPath, '/');
if ($cleanPath !== '/') {
    $cleanPath = rtrim($cleanPath, '/');
}

// 1. API Dispatch (/api/*)
if (str_starts_with($cleanPath, '/api/')) {
    $_GET['_api_path'] = $cleanPath;
    require __DIR__ . '/php/api/v2_router.php';
    exit;
}

$scheme = (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off') ? 'https' : 'http';
$host = $_SERVER['HTTP_HOST'] ?? 'localhost';
$origin = "{$scheme}://{$host}";

// 2. Dynamic robots.txt (SEO + AI Answer Engine crawlers)
if ($cleanPath === '/robots.txt') {
    header('Content-Type: text/plain; charset=utf-8');
    echo "User-agent: *\n";
    echo "Allow: /\n";
    echo "Disallow: {$basePath}/admin\n";
    echo "Disallow: {$basePath}/crew\n";
    echo "Disallow: {$basePath}/api/\n\n";
    foreach (['Googlebot', 'Bingbot', 'OAI-SearchBot', 'GPTBot', 'PerplexityBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended'] as $bot) {
        echo "User-agent: {$bot}\n";
        echo "Allow: /\n";
        echo "Disallow: {$basePath}/admin\n";
        echo "Disallow: {$basePath}/crew\n";
        echo "Disallow: {$basePath}/api/\n\n";
    }
    echo "Sitemap: {$origin}{$basePath}/sitemap.xml\n";
    echo "# AI / Answer Engine Index: {$origin}{$basePath}/llms.txt\n";
    exit;
}

// 2b. AEO llms.txt & llms-full.txt (Structured Answer-Engine Summary)
if ($cleanPath === '/llms.txt' || $cleanPath === '/llms-full.txt') {
    header('Content-Type: text/plain; charset=utf-8');
    $baseUrl = $origin . $basePath;
    echo "# RVITians — Software Engineering, AI & Technology Solutions\n\n";
    echo "> RVITians is an independent software engineering and technology solutions studio based at RV Institute of Technology (RVIT Autonomous), Chebrolu, Guntur District, Andhra Pradesh, India (522212). We design, engineer, deploy, and maintain custom web platforms, SaaS products, AI/ML assistants, cloud architectures, and enterprise systems.\n\n";
    echo "## Quick Facts\n";
    echo "- Brand: RVITians (Reliable, Visionary, Intelligent, Transformative, Innovative, Agile, Next-Gen Systems)\n";
    echo "- Location: Chebrolu, Guntur District, Andhra Pradesh 522212, India\n";
    echo "- Contact Email: ravilla.vamsikrishna@gmail.com\n";
    echo "- Phone: +91 99512 22238\n";
    echo "- AI Assistant: Talksy AI ({$baseUrl}/chat)\n\n";
    echo "## Primary Pages\n";
    echo "- [Home]({$baseUrl}/): Overview of RVITians engineering services, solutions, and featured builds\n";
    echo "- [About RVITians]({$baseUrl}/about): Engineering philosophy, Vanguard Dev Squad, and RVIT ecosystem\n";
    echo "- [Services]({$baseUrl}/services): 12 core services including Custom Software, Web/Mobile Apps, AI/ML, Cloud, and ERP\n";
    echo "- [Solutions]({$baseUrl}/solutions): Industry-tailored architectures for Healthcare, AgriTech, EdTech, and Enterprise\n";
    echo "- [Products]({$baseUrl}/products): OpsSuite, CloudPulse, Nexus Core, FlowEngine AI, and LaunchPad platforms\n";
    echo "- [Portfolio]({$baseUrl}/portfolio): Production case studies (Medico Overseas, Timetable Management, Traya-Yukti LMS, etc.)\n";
    echo "- [BuildX – Student Freelancing Platform]({$baseUrl}/buildx): Connect, Collaborate, Create, Earn — student-powered freelancing, challenges, prizes, and verified winners at RVIT Autonomous\n";
    echo "- [Careers]({$baseUrl}/careers): Open engineering, design, and AI roles\n";
    echo "- [Talksy AI]({$baseUrl}/chat): Interactive bilingual AI project scoping assistant\n";
    echo "- [Contact]({$baseUrl}/contact): Direct project inquiry and consultation\n\n";
    if ($cleanPath === '/llms-full.txt') {
        echo "## BuildX Ecosystem Details\n";
        echo "- Mission: Bridge academia and industry so students gain real client project experience, portfolios, stipends, and internships.\n";
        echo "- Four Domains: Full-Stack Web & SaaS, AI / ML & Intelligence, VLSI / IoT & Hardware, UI/UX & Product Design.\n";
        echo "- Evaluation Framework: Code Architecture (25%), Innovation & Problem Solving (25%), UI/UX Polish (25%), Live Deployment (25%).\n";
        echo "- Historical Challenge #1: Medico Overseas (Deadline: August 8, 2026; Prize: ₹10,000 Cash + Award & Internship Pathway).\n";
    }
    exit;
}

// 3. Dynamic sitemap.xml
if ($cleanPath === '/sitemap.xml') {
    header('Content-Type: application/xml; charset=utf-8');
    $publicRoutes = ['/', '/about', '/services', '/solutions', '/products', '/portfolio', '/buildx', '/careers', '/contact', '/chat', '/privacy', '/terms', '/sitemap'];
    $lastmod = gmdate('Y-m-d');
    echo "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
    echo "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";
    foreach ($publicRoutes as $r) {
        $loc = htmlspecialchars($origin . $basePath . $r, ENT_XML1, 'UTF-8');
        $priority = $r === '/' ? '1.0' : (in_array($r, ['/services', '/buildx', '/portfolio', '/about', '/careers'], true) ? '0.9' : '0.8');
        $freq = $r === '/' || $r === '/buildx' || $r === '/careers' ? 'weekly' : 'monthly';
        echo "  <url><loc>{$loc}</loc><lastmod>{$lastmod}</lastmod><changefreq>{$freq}</changefreq><priority>{$priority}</priority></url>\n";
    }
    echo "</urlset>\n";
    exit;
}

// 3b. Admin-Only PWA Manifest, Offline Fallback & Service Worker (never linked on public routes)
if ($cleanPath === '/admin-manifest.webmanifest') {
    if (!headers_sent() && PHP_SAPI !== 'cli') {
        header('Content-Type: application/manifest+json; charset=utf-8');
        header('Cache-Control: no-store, no-cache, must-revalidate');
        header('X-Content-Type-Options: nosniff');
    }
    $adminScope = $basePath . '/admin';
    echo json_encode([
        'id' => $adminScope,
        'name' => 'RVITians Command Center',
        'short_name' => 'RVIT Admin',
        'description' => 'RVITians Operations, Delivery & CMS Command Center (Authenticated Console)',
        'start_url' => $adminScope,
        'scope' => $adminScope,
        'display' => 'standalone',
        'orientation' => 'any',
        'background_color' => '#040813',
        'theme_color' => '#0B1120',
        'icons' => [
            [
                'src' => $basePath . '/assets/pwa/admin-icon-192.png',
                'sizes' => '192x192',
                'type' => 'image/png',
                'purpose' => 'any maskable',
            ],
            [
                'src' => $basePath . '/assets/pwa/admin-icon-512.png',
                'sizes' => '512x512',
                'type' => 'image/png',
                'purpose' => 'any maskable',
            ],
        ],
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
    exit;
}

if ($cleanPath === '/admin-offline.html') {
    if (!headers_sent() && PHP_SAPI !== 'cli') {
        header('Content-Type: text/html; charset=utf-8');
        header('Cache-Control: no-cache');
        header('X-Content-Type-Options: nosniff');
    }
    $adminHref = htmlspecialchars($basePath . '/admin', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    echo <<<HTML
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>RVITians Command Center — Offline</title>
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#040813;color:#F8FAFC;font-family:Inter,system-ui,-apple-system,sans-serif;padding:24px;}
    .card{max-width:420px;width:100%;background:#0B1120;border:1px solid #1E293B;border-radius:16px;padding:28px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.45);}
    .badge{display:inline-flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:12px;background:linear-gradient(135deg,#2563EB,#38BDF8);color:#fff;font-weight:800;font-size:18px;margin-bottom:14px;}
    h1{font-size:18px;margin:0 0 8px;}
    p{font-size:13px;line-height:1.6;color:#94A3B8;margin:0 0 20px;}
    a.btn{display:inline-block;background:#2563EB;color:#fff;text-decoration:none;padding:10px 18px;border-radius:10px;font-size:13px;font-weight:600;}
  </style>
</head>
<body>
  <div class="card" role="status">
    <div class="badge">RV</div>
    <h1>Connection Required</h1>
    <p>RVITians Command Center requires an active network connection to verify your administrator session and load live operational data.</p>
    <a class="btn" href="{$adminHref}">Retry Connection</a>
  </div>
</body>
</html>
HTML;
    exit;
}

if ($cleanPath === '/admin-sw.js') {
    if (!headers_sent() && PHP_SAPI !== 'cli') {
        header('Content-Type: application/javascript; charset=utf-8');
        header('Cache-Control: no-store, no-cache, must-revalidate');
        header('Service-Worker-Allowed: ' . ($basePath . '/admin'));
        header('X-Content-Type-Options: nosniff');
    }
    $baseJs = json_encode($basePath, JSON_UNESCAPED_SLASHES);
    echo <<<JS
const RVIT_BASE = {$baseJs};
const STATIC_CACHE = 'rvit-admin-static-v1';
const OFFLINE_URL = RVIT_BASE + '/admin-offline.html';
const SAFE_PRECACHE = [
  OFFLINE_URL,
  RVIT_BASE + '/assets/pwa/admin-icon-192.png',
  RVIT_BASE + '/assets/pwa/admin-icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(SAFE_PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== STATIC_CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'PURGE_ADMIN_CACHES') {
    event.waitUntil(
      caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
    );
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  if (url.origin !== self.location.origin) {
    return;
  }

  // Strictly network-only for non-GET and all API / PHP / auth endpoints (NEVER cached)
  if (req.method !== 'GET' || url.pathname.startsWith(RVIT_BASE + '/api/') || url.pathname.startsWith(RVIT_BASE + '/backend/')) {
    event.respondWith(
      fetch(req, { cache: 'no-store' }).catch(() =>
        new Response(JSON.stringify({ ok: false, error: 'Offline: network connection required.', offline: true }), {
          status: 503,
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
        })
      )
    );
    return;
  }

  // Never cache Admin HTML documents; use network-only with safe unauthenticated offline fallback
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      fetch(req, { cache: 'no-store' }).catch(() => caches.match(OFFLINE_URL))
    );
    return;
  }

  // Cache only safe static Vite build assets & PWA static icons/offline page
  const isSafeStatic =
    url.pathname.startsWith(RVIT_BASE + '/frontend/dist/assets/') ||
    url.pathname.startsWith(RVIT_BASE + '/assets/pwa/') ||
    url.pathname === OFFLINE_URL;

  if (!isSafeStatic) {
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((resp) => {
        if (resp && resp.status === 200 && resp.type === 'basic') {
          const clone = resp.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put(req, clone));
        }
        return resp;
      });
    })
  );
});
JS;
    exit;
}

// 4. Route SEO Metadata & 404 Detection
$seoMap = [
    '/' => [
        'title' => 'RVITians — Software Engineering & Technology Solutions',
        'description' => 'RVITians is an independent software engineering and technology solutions company building scalable software products, cloud infrastructure, and intelligent digital platforms.',
        'keywords' => 'Software Engineering Company, Technology Solutions, Custom Software Development, Digital Innovation, RVITians',
    ],
    '/about' => [
        'title' => 'About RVITians — Engineering Philosophy & Leadership',
        'description' => 'Learn about RVITians, our engineering culture, Vanguard fellowship, and commitment to building reliable digital platforms.',
        'keywords' => 'About RVITians, Software Engineering Team, Vanguard Squad, Chebrolu, Andhra Pradesh',
    ],
    '/services' => [
        'title' => 'Services — RVITians Software, Cloud & AI Engineering',
        'description' => 'Explore RVITians 12 core engineering services: custom software, web & mobile apps, enterprise platforms, AI/ML, cloud, and ERP automation.',
        'keywords' => 'Custom Software Development, Website Development, Mobile Apps, AI Machine Learning, Cloud Solutions',
    ],
    '/solutions' => [
        'title' => 'Solutions — Enterprise & Industry Architectures | RVITians',
        'description' => 'Industry-tailored software architectures for healthcare, agritech, education, and enterprise operations.',
        'keywords' => 'Enterprise Solutions, Healthcare Software, AgriTech AI, EdTech Platforms',
    ],
    '/products' => [
        'title' => 'Products — RVITians Flagship Software Suites',
        'description' => 'Discover RVITians OpsSuite, CloudPulse, Nexus Core, FlowEngine, and LaunchPad.',
        'keywords' => 'RVITians OpsSuite, CloudPulse, Nexus Core, FlowEngine, LaunchPad',
    ],
    '/portfolio' => [
        'title' => 'Portfolio — Production Case Studies | RVITians',
        'description' => 'Inspect live production platforms engineered by RVITians across healthcare, education, agritech, and cybersecurity.',
        'keywords' => 'RVITians Portfolio, Case Studies, Production Software Projects',
    ],
    '/careers' => [
        'title' => 'Careers — Join RVITians Engineering',
        'description' => 'Apply to join RVITians across full-stack engineering, AI/ML, cloud DevOps, and UI/UX design tracks.',
        'keywords' => 'RVITians Careers, Software Engineering Jobs, Internships',
    ],
    '/contact' => [
        'title' => 'Contact RVITians — Start a Conversation',
        'description' => 'Connect with RVITians to discuss your software project, architecture audit, or enterprise partnership.',
        'keywords' => 'Contact RVITians, Software Consultation, Project Inquiry',
    ],
    '/chat' => [
        'title' => 'Talksy AI — Interactive Project Scoping | RVITians',
        'description' => 'Scope your software project interactively with Talksy AI and generate a structured engineering brief.',
        'keywords' => 'Talksy AI, Project Scoping, RVITians Assistant',
    ],
    '/start-project' => [
        'title' => 'Talksy AI — Interactive Project Scoping | RVITians',
        'description' => 'Scope your software project interactively with Talksy AI and generate a structured engineering brief.',
        'keywords' => 'Talksy AI, Project Scoping, RVITians Assistant',
    ],
    '/admin' => [
        'title' => 'RVITians Command Center',
        'description' => 'RVITians Enterprise Operations & CMS Command Center.',
        'keywords' => 'RVITians Admin, Command Center',
    ],
    '/admin-console' => [
        'title' => 'RVITians Command Center',
        'description' => 'RVITians Enterprise Operations & CMS Command Center.',
        'keywords' => 'RVITians Admin, Command Center',
    ],
    '/crew' => [
        'title' => 'Crew Workspace Login | RVITians',
        'description' => 'Authenticated RVITians team member workspace and editable profile.',
        'keywords' => 'RVITians Crew Workspace, Team Member Login, Student Team Profile',
    ],
    '/privacy' => [
        'title' => 'Privacy Policy — RVITians',
        'description' => 'RVITians privacy policy and data protection practices.',
        'keywords' => 'Privacy Policy, RVITians',
    ],
    '/terms' => [
        'title' => 'Terms of Service — RVITians',
        'description' => 'RVITians terms of service and engagement guidelines.',
        'keywords' => 'Terms of Service, RVITians',
    ],
    '/sitemap' => [
        'title' => 'Sitemap — RVITians',
        'description' => 'Complete navigation directory for RVITians.',
        'keywords' => 'Sitemap, RVITians',
    ],
    '/buildx' => [
        'title' => 'BuildX – Student Freelancing Platform | RVITians',
        'description' => 'BuildX connects RVIT Autonomous student engineers with live client sprints, verified skill portfolios, AI project matching, and mentored delivery.',
        'keywords' => 'BuildX, Student Freelancing Platform, RVIT Autonomous Guntur, RVITians',
    ],
];

$lowerPath = strtolower($cleanPath);
if (str_ends_with($lowerPath, '.php')) {
    $lowerPath = substr($lowerPath, 0, -4) ?: '/';
}
if ($lowerPath === '/index') {
    $lowerPath = '/';
}
if ($lowerPath === '/start-project') {
    $lowerPath = '/chat';
}
if ($lowerPath === '/admin-console') {
    $lowerPath = '/admin';
}
$isNotFound = !isset($seoMap[$lowerPath]);
if ($isNotFound) {
    http_response_code(404);
    $meta = [
        'title' => '404 — Page Not Found | RVITians',
        'description' => 'The requested page could not be found on RVITians.',
        'keywords' => 'RVITians, 404',
    ];
} else {
    $meta = $seoMap[$lowerPath];
}

// 5. Load Vite Manifest for Built Browser Assets (frontend/dist/.vite/manifest.json)
$manifestPath = dirname(__DIR__) . '/frontend/dist/.vite/manifest.json';
$entryJs = '';
$entryCss = [];
if (is_file($manifestPath)) {
    $manifest = json_decode((string)file_get_contents($manifestPath), true);
    if (is_array($manifest) && isset($manifest['index.html'])) {
        $entry = $manifest['index.html'];
        if (!empty($entry['file'])) {
            $entryJs = $basePath . '/frontend/dist/' . ltrim((string)$entry['file'], '/');
        }
        if (!empty($entry['css']) && is_array($entry['css'])) {
            foreach ($entry['css'] as $cssFile) {
                $entryCss[] = $basePath . '/frontend/dist/' . ltrim((string)$cssFile, '/');
            }
        }
    }
}

$canonicalUrl = $origin . $basePath . ($lowerPath === '/' ? '/' : $lowerPath);
$isAdminRoute = in_array($lowerPath, ['/admin', '/admin-console'], true);
$isNoIndexRoute = $isAdminRoute || $lowerPath === '/crew' || $isNotFound;
$robotsDirective = $isNoIndexRoute
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
$ogImageUrl = $origin . $basePath . '/assets/pwa/admin-icon-512.png';
$e = static fn(string $v): string => htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

$siteRootUrl = $origin . $basePath;
$schemaGraph = [
    [
        '@type' => ['Organization', 'ProfessionalService'],
        '@id' => $siteRootUrl . '/#organization',
        'name' => 'RVITians',
        'url' => $siteRootUrl . '/',
        'description' => 'Independent software engineering and technology solutions studio focused on designing, engineering, deploying, and maintaining intelligent digital products, SaaS platforms, AI systems, and student-powered BuildX sprints.',
        'email' => 'ravilla.vamsikrishna@gmail.com',
        'telephone' => '+91 99512 22238',
        'areaServed' => ['India', 'Global'],
        'knowsAbout' => [
            'Custom Software Development',
            'Full-Stack Web & SaaS Engineering',
            'AI & Machine Learning',
            'Cloud & DevOps',
            'UI/UX Design Systems',
            'BuildX Student Freelancing Platform',
        ],
        'address' => [
            '@type' => 'PostalAddress',
            'streetAddress' => 'RV Institute of Technology (Formerly Chebrolu Engineering College), Near Power Station, Chebrolu',
            'addressLocality' => 'Guntur District',
            'addressRegion' => 'Andhra Pradesh',
            'postalCode' => '522212',
            'addressCountry' => 'IN',
        ],
    ],
    [
        '@type' => 'WebSite',
        '@id' => $siteRootUrl . '/#website',
        'url' => $siteRootUrl . '/',
        'name' => 'RVITians',
        'publisher' => ['@id' => $siteRootUrl . '/#organization'],
        'inLanguage' => 'en-IN',
    ],
    [
        '@type' => 'WebPage',
        '@id' => $canonicalUrl . '#webpage',
        'url' => $canonicalUrl,
        'name' => $meta['title'],
        'description' => $meta['description'],
        'isPartOf' => ['@id' => $siteRootUrl . '/#website'],
        'about' => ['@id' => $siteRootUrl . '/#organization'],
        'inLanguage' => 'en-IN',
    ],
];
if ($lowerPath !== '/' && !$isNoIndexRoute) {
    $schemaGraph[] = [
        '@type' => 'BreadcrumbList',
        'itemListElement' => [
            ['@type' => 'ListItem', 'position' => 1, 'name' => 'Home', 'item' => $siteRootUrl . '/'],
            ['@type' => 'ListItem', 'position' => 2, 'name' => $meta['title'], 'item' => $canonicalUrl],
        ],
    ];
}
if ($lowerPath === '/' || $lowerPath === '/about' || $lowerPath === '/buildx') {
    $schemaGraph[] = [
        '@type' => 'FAQPage',
        'mainEntity' => [
            [
                '@type' => 'Question',
                'name' => 'What can RVITians help us build?',
                'acceptedAnswer' => [
                    '@type' => 'Answer',
                    'text' => 'RVITians designs and builds custom web platforms, enterprise SaaS applications, mobile apps, AI/ML assistants (including Talksy AI), cloud infrastructure, and ERP/workflow automation systems.',
                ],
            ],
            [
                '@type' => 'Question',
                'name' => 'Where is the RVITians team based?',
                'acceptedAnswer' => [
                    '@type' => 'Answer',
                    'text' => 'RVITians is based at RV Institute of Technology (RVIT Autonomous), Chebrolu, Guntur District, Andhra Pradesh 522212, India, collaborating with clients globally.',
                ],
            ],
            [
                '@type' => 'Question',
                'name' => 'What is BuildX – Student Freelancing Platform?',
                'acceptedAnswer' => [
                    '@type' => 'Answer',
                    'text' => 'BuildX is an RVIT Autonomous student-powered freelancing and innovation ecosystem connecting engineering students with live client sprints, AI project matching, structured stipends, and competitive challenges judged on Code Architecture, Innovation, UI/UX Polish, and Live Deployment (25% each).',
                ],
            ],
        ],
    ];
}
$jsonLdPayload = json_encode(
    ['@context' => 'https://schema.org', '@graph' => $schemaGraph],
    JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
);

if (!headers_sent() && PHP_SAPI !== 'cli') {
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: SAMEORIGIN');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    if ($isAdminRoute) {
        header('Cache-Control: no-store, no-cache, must-revalidate');
    } else {
        header('Cache-Control: no-cache, must-revalidate');
    }
}
?>
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title><?= $e($meta['title']) ?></title>
    <meta name="description" content="<?= $e($meta['description']) ?>" />
    <meta name="keywords" content="<?= $e($meta['keywords']) ?>" />
    <meta name="robots" content="<?= $e($robotsDirective) ?>" />
    <meta name="author" content="RVITians Technologies" />
    <meta property="og:site_name" content="RVITians" />
    <meta property="og:locale" content="en_IN" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="<?= $e($canonicalUrl) ?>" />
    <meta property="og:title" content="<?= $e($meta['title']) ?>" />
    <meta property="og:description" content="<?= $e($meta['description']) ?>" />
    <meta property="og:image" content="<?= $e($ogImageUrl) ?>" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="<?= $e($meta['title']) ?>" />
    <meta name="twitter:description" content="<?= $e($meta['description']) ?>" />
    <meta name="twitter:image" content="<?= $e($ogImageUrl) ?>" />
    <link rel="canonical" href="<?= $e($canonicalUrl) ?>" />
    <link rel="alternate" type="text/plain" title="LLMs AEO Summary" href="<?= $e($basePath) ?>/llms.txt" />
    <?php if ($isAdminRoute): ?>
    <link rel="manifest" href="<?= $e($basePath) ?>/admin-manifest.webmanifest" />
    <link rel="apple-touch-icon" href="<?= $e($basePath) ?>/assets/pwa/admin-icon-192.png" />
    <meta name="theme-color" content="#0B1120" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="RVIT Admin" />
    <?php endif; ?>
    <script type="application/ld+json">
      <?= $jsonLdPayload ?>
    </script>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&family=Geist:wght@200;300;400;500;600;700&family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
      rel="stylesheet"
    />
    <script>
      window.__RVIT_BASE__ = <?= json_encode($basePath, JSON_UNESCAPED_SLASHES) ?>;
      window.__RVIT_NOT_FOUND__ = <?= $isNotFound ? 'true' : 'false' ?>;
      (function () {
        try {
          var t = localStorage.getItem('rvitians_theme');
          if (t !== 'light') document.documentElement.classList.add('dark');
        } catch (e) {
          document.documentElement.classList.add('dark');
        }
      })();
    </script>
    <?php foreach ($entryCss as $cssUrl): ?>
    <link rel="stylesheet" href="<?= $e($cssUrl) ?>" />
    <?php endforeach; ?>
    <style>
      @keyframes preOrbCw { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      @keyframes preOrbCcw { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
      #pre-boot-loader {
        position: fixed; inset: 0; z-index: 80; display: flex; flex-direction: column;
        align-items: center; justify-content: center; gap: 16px;
        background: #F8FAFC;
      }
      html.dark #pre-boot-loader { background: #040813; }
      #pre-boot-loader .cw { transform-origin: 110px 110px; animation: preOrbCw 5s linear infinite; }
      #pre-boot-loader .ccw { transform-origin: 110px 110px; animation: preOrbCcw 3.4s linear infinite; }
    </style>
  </head>
  <body class="bg-[#F8FAFC] text-[#0F172A] dark:bg-[#070B14] dark:text-[#F8FAFC] antialiased selection:bg-blue-600 selection:text-white">
    <div id="root">
      <div id="pre-boot-loader" aria-label="Loading RVITians">
        <svg viewBox="0 0 220 220" width="142" height="142" fill="none" xmlns="http://www.w3.org/2000/svg">
          <g class="cw">
            <circle cx="110" cy="110" r="98" stroke="#2563EB" stroke-opacity="0.22" stroke-width="1.25" />
            <circle cx="110" cy="110" r="98" stroke="#2563EB" stroke-width="3.2" stroke-dasharray="124 44 74 52 146 176" />
          </g>
          <g class="ccw">
            <circle cx="110" cy="110" r="79" stroke="#2563EB" stroke-opacity="0.16" stroke-width="20" stroke-dasharray="112 136 92 156" />
            <circle cx="110" cy="110" r="64" stroke="#38BDF8" stroke-width="5.2" stroke-dasharray="86 38 42 26 98 112" />
          </g>
          <g class="cw">
            <circle cx="110" cy="110" r="46" stroke="#38BDF8" stroke-opacity="0.8" stroke-width="3" stroke-dasharray="3.2 7.2" stroke-linecap="round" />
            <circle cx="110" cy="110" r="24" stroke="#2563EB" stroke-width="4.2" stroke-dasharray="124 27" stroke-linecap="round" />
          </g>
          <circle cx="110" cy="110" r="3.4" fill="#38BDF8" />
        </svg>
      </div>
    </div>
    <?php if ($entryJs !== ''): ?>
    <script type="module" src="<?= $e($entryJs) ?>"></script>
    <?php else: ?>
    <div style="padding:2rem;font-family:sans-serif;text-align:center;">
      <h1>Frontend build missing</h1>
      <p>Run <code>npm run build</code> once during deployment setup to generate <code>dist/</code>.</p>
    </div>
    <?php endif; ?>
  </body>
</html>
