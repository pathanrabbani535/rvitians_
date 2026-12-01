<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/config.php';
require_once dirname(__DIR__) . '/data/site_data.php';

$basePath = '../';

$topics = [
    'cloud-modernization' => [
        'kicker' => 'Cloud Cobalt & Infrastructure',
        'title' => 'Cloud Modernization & Containerized Architectures',
        'summary' => 'Re-architect monolithic workloads into resilient, cloud-native PHP, Node.js, Java, and PostgreSQL services across AWS, Azure, and private VPS deployments.',
        'deliverables' => ['Zero-downtime blue/green container pipelines', 'Multi-tenant PostgreSQL & MySQL row isolation', 'Automated SSL, secrets management & observability', 'Cost-tuned autoscaling & backup disaster recovery'],
    ],
    'ai-engineering' => [
        'kicker' => 'Applied AI & Machine Learning',
        'title' => 'AI Copilots, Document OCR & Intelligent Workflows',
        'summary' => 'Production LLM integration via OpenRouter and Gemini APIs paired with strict deterministic guardrails, schema extraction, and human-in-the-loop approval flows.',
        'deliverables' => ['Conversational scoping & intake assistants', 'OCR + structured JSON document extraction pipelines', 'Confidence thresholds & deterministic fallbacks', 'Audit-logged AI actions & prompt sanitization'],
    ],
    'industries' => [
        'kicker' => 'Sector Expertise',
        'title' => 'Industries We Modernize Across Global Markets',
        'summary' => 'Domain-calibrated software systems engineered for healthcare, hospitality, wholesale B2B retail, EdTech campuses, AgriTech field ops, and financial services.',
        'deliverables' => ['Healthcare clinics & tele-consultation portals', 'Restaurant & hospitality ordering + table suites', 'Multi-branch ERP & B2B distributor commerce', 'Academic placement & campus management platforms'],
    ],
    'microservices' => [
        'kicker' => 'API & Systems Interoperability',
        'title' => 'Versioned APIs, Webhooks & Microservice Mesh',
        'summary' => 'Connect payment gateways, CRMs, ERPs, mobile clients, and partner webhooks over clean REST contracts backed by idempotency and rate limiting.',
        'deliverables' => ['Signed webhook dispatch & retry queues', 'Sliding-window rate limiting & token authentication', 'ERP / GST invoicing & inventory sync bridges', 'Strict JSON Schema validation & contract docs'],
    ],
    'devops-security' => [
        'kicker' => 'Security Posture & Quality',
        'title' => 'Hardened DevSecOps, CSRF Protection & RBAC Governance',
        'summary' => 'Security baked into every commit—from HttpOnly session hardening and constant-time token verification to CSV formula-injection neutralization.',
        'deliverables' => ['OWASP-aligned input validation & XSS escaping', 'Hashed client tracking tokens & role separation', 'Automated end-to-end verification test suites', 'Strict no-secrets-in-client enforcement'],
    ],
    'enterprise-erp' => [
        'kicker' => 'Operations & Automation',
        'title' => 'Custom ERP, CRM & Internal Operations Suites',
        'summary' => 'Replace fragile spreadsheets with unified approvals, procurement ledgers, role-based dashboards, and official printable PDF/HTML receipts.',
        'deliverables' => ['Multi-tier procurement & budget approvals', 'Live SLA & project milestone trackers', 'Formula-safe CSV & multi-copy print exports', 'Real-time admin & client messaging threads'],
    ],
];

$slug = strtolower(trim((string)($_GET['slug'] ?? 'cloud-modernization')));
if (!isset($topics[$slug])) {
    $slug = 'cloud-modernization';
}
$topic = $topics[$slug];

$pageTitle = $topic['title'] . ' | RVITians Catalog';
$pageDescription = $topic['summary'];

require dirname(__DIR__) . '/includes/header.php';
?>

<main class="section section-white">
  <div class="container">
    <p class="section-kicker"><?= e($topic['kicker']) ?></p>
    <h1 class="detail-hero-title"><?= e($topic['title']) ?></h1>
    <p class="section-lead" style="margin-bottom: 28px;"><?= e($topic['summary']) ?></p>

    <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 28px;">
      <?php foreach ($topics as $key => $item): ?>
        <a href="page.php?slug=<?= e($key) ?>" class="btn <?= $key === $slug ? 'btn-primary' : 'btn-outline' ?>">
          <?= e(ucwords(str_replace('-', ' ', $key))) ?>
        </a>
      <?php endforeach; ?>
    </div>

    <div class="card-surface" style="margin-bottom: 28px;">
      <h2 class="panel-title">Key Engineering Deliverables</h2>
      <ul class="detail-list">
        <?php foreach ($topic['deliverables'] as $d): ?>
          <li><?= e($d) ?></li>
        <?php endforeach; ?>
      </ul>
      <div style="margin-top: 22px; display: flex; gap: 12px; flex-wrap: wrap;">
        <a href="../chat.php" class="btn btn-primary">Scope This Architecture with RVIT AI &rarr;</a>
        <a href="../site.php#services" class="btn btn-outline">View All 12 Services</a>
      </div>
    </div>
  </div>
</main>

<?php require dirname(__DIR__) . '/includes/footer.php'; ?>
