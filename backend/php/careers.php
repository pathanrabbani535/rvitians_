<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/data/site_data.php';
require_once __DIR__ . '/includes/repository.php';

$bundle = rvit_public_site_bundle();
$positions = !empty($bundle['positions'])
    ? $bundle['positions']
    : array_map(static fn(array $t): array => [
        'id' => null,
        'title' => $t['title'],
        'department' => 'Engineering',
        'work_model' => $t['model'],
        'location' => 'Hyderabad / Remote',
        'experience_level' => '1-4 Years',
        'description' => 'Collaborate across focused agile product teams shipping commercial SaaS, cloud APIs and responsive client platforms.',
        'requirements' => [],
    ], $CAREER_TRACKS);

$csrf = csrf_token();
$pageTitle = 'Careers & Engineering Opportunities | RVITians';
$pageDescription = 'Join RVITians engineering teams: Full-Stack Software, Frontend & Mobile, Product UI/UX Design, and Cloud Data & AI.';

require __DIR__ . '/includes/header.php';
?>

<main class="section section-white">
  <div class="container">
    <p class="section-kicker">Careers at RVITians</p>
    <h1 class="detail-hero-title">Build Meaningful Software With Curious Minds.</h1>
    <p class="hero-subtitle-dark">
      We welcome passionate developers, designers, engineers, cloud architects and technology enthusiasts who care about clean code, thoughtful design and solving real-world engineering challenges.
    </p>

    <div class="three-col-grid" style="margin-bottom: 56px;">
      <?php foreach ($positions as $pos): ?>
        <article class="card-surface">
          <p class="meta-line"><?= e((string)($pos['employment_type'] ?? 'Full-Time')) ?> &middot; <?= e((string)$pos['department']) ?> &middot; <?= e((string)$pos['work_model']) ?> &middot; <?= e((string)$pos['location']) ?></p>
          <h2 class="card-title"><?= e((string)$pos['title']) ?></h2>
          <p class="card-copy"><?= e((string)$pos['description']) ?></p>
          <a href="#career-apply" class="text-link" data-select-role="<?= e((string)$pos['title']) ?>">Apply for This Role &rarr;</a>
        </article>
      <?php endforeach; ?>
    </div>

    <section id="career-apply" class="card-surface" style="max-width: 780px; margin: 0 auto;">
      <p class="section-kicker">Talent Intake</p>
      <h2 class="section-title">Submit Your Engineering Application</h2>
      <p class="body-prose">Share your profile links and optional resume (PDF/DOCX, up to 8 MB). Applications flow directly into the RVITians Command Center ATS.</p>

      <form id="rvitians-career-form" novalidate>
        <input type="hidden" name="csrf_token" value="<?= e($csrf) ?>">

        <div class="form-row-2">
          <div class="field">
            <label for="c-fullName">Full Name *</label>
            <input id="c-fullName" name="fullName" type="text" required>
          </div>
          <div class="field">
            <label for="c-email">Email Address *</label>
            <input id="c-email" name="email" type="email" required>
          </div>
        </div>

        <div class="form-row-2">
          <div class="field">
            <label for="c-phone">Phone Number *</label>
            <input id="c-phone" name="phone" type="tel" required>
          </div>
          <div class="field">
            <label for="c-track">Role / Engineering Track *</label>
            <select id="c-track" name="track" required>
              <option value="">Select position...</option>
              <?php foreach ($positions as $pos): ?>
                <option value="<?= e((string)$pos['title']) ?>"><?= e((string)$pos['title']) ?></option>
              <?php endforeach; ?>
            </select>
          </div>
        </div>

        <div class="form-row-2">
          <div class="field">
            <label for="c-github">GitHub Profile URL (optional)</label>
            <input id="c-github" name="githubUrl" type="url" placeholder="https://github.com/username">
          </div>
          <div class="field">
            <label for="c-linkedin">LinkedIn Profile URL (optional)</label>
            <input id="c-linkedin" name="linkedinUrl" type="url" placeholder="https://linkedin.com/in/username">
          </div>
        </div>

        <div class="form-row-2">
          <div class="field">
            <label for="c-portfolio">Portfolio Website URL (optional)</label>
            <input id="c-portfolio" name="portfolioUrl" type="url" placeholder="https://yourportfolio.dev">
          </div>
          <div class="field">
            <label for="c-resume">Resume / CV (PDF, DOC, DOCX &middot; optional)</label>
            <input id="c-resume" type="file" accept=".pdf,.doc,.docx">
          </div>
        </div>

        <div class="form-row-2">
          <div class="field">
            <label for="c-skills">Core Skills (optional)</label>
            <input id="c-skills" name="skills" type="text" placeholder="e.g., PHP 8, MySQL, TypeScript, Cloud">
          </div>
          <div class="field">
            <label for="c-exp">Years of Experience (optional)</label>
            <input id="c-exp" name="experienceYears" type="text" placeholder="e.g., 3+ Years">
          </div>
        </div>

        <div class="field">
          <label for="c-summary">Engineering Background &amp; Projects Summary *</label>
          <textarea id="c-summary" name="resumeSummary" rows="4" required placeholder="Share your languages, frameworks, and shipped projects (at least 20 characters)..."></textarea>
        </div>

        <div id="career-feedback" class="form-feedback" aria-live="polite"></div>

        <button type="submit" class="btn btn-primary btn-full">Submit Career Application</button>
      </form>
    </section>
  </div>
</main>

<script>
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('rvitians-career-form');
  const feedback = document.getElementById('career-feedback');
  const trackSelect = document.getElementById('c-track');
  const resumeInput = document.getElementById('c-resume');

  document.querySelectorAll('[data-select-role]').forEach((a) => {
    a.addEventListener('click', () => {
      const role = a.getAttribute('data-select-role');
      if (role && trackSelect) trackSelect.value = role;
    });
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    feedback.className = 'form-feedback';
    feedback.textContent = 'Submitting application...';

    const fd = new FormData(form);
    const payload = Object.fromEntries(fd.entries());

    try {
      if (resumeInput && resumeInput.files && resumeInput.files[0]) {
        const upFd = new FormData();
        upFd.append('csrf_token', String(payload.csrf_token || ''));
        upFd.append('scope', 'career');
        upFd.append('uploaderName', String(payload.fullName || 'Candidate'));
        upFd.append('file', resumeInput.files[0]);
        const upRes = await fetch('api/upload.php', { method: 'POST', body: upFd });
        const upJson = await upRes.json();
        if (!upRes.ok || !upJson.ok) {
          feedback.className = 'form-feedback is-error';
          feedback.textContent = upJson.error || 'Resume upload failed.';
          return;
        }
        payload.resumeAttachmentId = upJson.attachmentId;
      }

      const res = await fetch('api/careers.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        feedback.className = 'form-feedback is-error';
        feedback.textContent = data.errors ? Object.values(data.errors).join(' ') : (data.error || 'Please check all fields.');
        return;
      }
      feedback.className = 'form-feedback is-success';
      feedback.textContent = `Application Recorded! Reference ID: ${data.referenceId}.`;
      form.reset();
    } catch {
      feedback.className = 'form-feedback is-error';
      feedback.textContent = 'Network error submitting career application.';
    }
  });
});
</script>

<?php require __DIR__ . '/includes/footer.php'; ?>
