import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanAssistantReply,
  computeBentoTileMotion,
  computeCircularOffset,
  computeCoverflowTransform,
  computeDraftAmbiguities,
  computeIsometricCardTransform,
  computeScrollProgress,
  computeSpiralItemTransform,
  DEFAULT_SOCIAL_LINKS,
  easeOutQuart,
  EMPTY_PROJECT_DRAFT,
  escapeHtml,
  filterByCategory,
  formatReferenceId,
  formatRvitReferenceId,
  getRouteSeoMeta,
  getVisibleSocialLinks,
  HOME_NAV_SECTIONS,
  isSensitiveInternalQuery,
  mapTriageActionToStatus,
  normalizeRoutePath,
  parseHeuristicRequirements,
  resolveActiveHomeSection,
  sanitizeSocialLinks,
  SlidingWindowRateLimiter,
  validateCareerApplication,
  validateContactForm,
  validateProjectSubmission,
  validateSocialLinks,
  VALID_ROUTES,
} from './rvitiansLogic.ts';

test('normalizeRoutePath resolves known routes, aliases, and trailing slashes', () => {
  assert.equal(normalizeRoutePath('/'), '/');
  assert.equal(normalizeRoutePath('/about/'), '/about');
  assert.equal(normalizeRoutePath('/SERVICES'), '/services');
  assert.equal(normalizeRoutePath('/start-project'), '/chat');
  assert.equal(normalizeRoutePath('/admin-console/'), '/admin');
  assert.equal(normalizeRoutePath('/privacy?ref=footer'), '/privacy');
  assert.equal(normalizeRoutePath('/unknown-route'), '/');
});

test('getRouteSeoMeta provides unique SEO metadata for every valid route', () => {
  const titles = new Set<string>();
  for (const route of VALID_ROUTES) {
    const meta = getRouteSeoMeta(route);
    assert.equal(meta.route, route);
    assert.ok(meta.title.length >= 20);
    assert.ok(meta.description.length >= 60);
    titles.add(meta.title);
  }
  assert.equal(titles.size, VALID_ROUTES.length);
});

test('validateContactForm enforces required fields and blocks honeypot spam', () => {
  const valid = validateContactForm({
    fullName: 'Kiran Deshmukh',
    email: 'kiran@enterprise.co',
    phone: '+91 98480 12345',
    companyName: 'Meridian Systems',
    serviceRequired: 'Custom Software Development',
    projectDescription: 'Looking to modernize an internal procurement and billing platform.',
    websiteHoneypot: '',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});

  const spam = validateContactForm({
    fullName: 'Bot',
    email: 'bot@spam.example',
    phone: '+91 98480 12345',
    companyName: '',
    serviceRequired: 'IT Consulting',
    projectDescription: 'Automated spam inquiry message test.',
    websiteHoneypot: 'http://spam-link.example',
  });
  assert.equal(spam.valid, false);
  assert.ok(spam.errors.form);
});

test('validateCareerApplication checks URL validity and summary length', () => {
  const invalidUrl = validateCareerApplication({
    fullName: 'Ananya Rao',
    email: 'ananya@example.com',
    phone: '+91 99123 45678',
    track: 'Full-Stack Software Engineer',
    portfolioUrl: 'javascript:alert(1)',
    resumeSummary: 'Experienced full-stack engineer focused on TypeScript and PostgreSQL architectures.',
  });
  assert.equal(invalidUrl.valid, false);
  assert.ok(invalidUrl.errors.portfolioUrl);

  const valid = validateCareerApplication({
    fullName: 'Ananya Rao',
    email: 'ananya@example.com',
    phone: '+91 99123 45678',
    track: 'Full-Stack Software Engineer',
    portfolioUrl: 'https://github.com/ananyarao',
    resumeSummary: 'Experienced full-stack engineer focused on TypeScript, PHP, and PostgreSQL architectures.',
  });
  assert.equal(valid.valid, true);
});

test('validateProjectSubmission requires clientName, contact (email or valid phone), and substantive projectGoal', () => {
  const bad = validateProjectSubmission({ ...EMPTY_PROJECT_DRAFT, email: 'invalid', projectGoal: 'short' });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.clientName);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.projectGoal);

  const okEmail = validateProjectSubmission({
    ...EMPTY_PROJECT_DRAFT,
    clientName: 'Priya Sharma',
    email: 'priya@apexlogistics.io',
    projectGoal: 'Offline field inspection mobile application with invoice OCR extraction.',
  });
  assert.equal(okEmail.valid, true);

  const okPhoneOnly = validateProjectSubmission({
    ...EMPTY_PROJECT_DRAFT,
    clientName: 'Rahul Kumar',
    phone: '+91 98480 12345',
    projectGoal: 'Restaurant ordering website with online table booking and menu.',
  });
  assert.equal(okPhoneOnly.valid, true);
});

test('parseHeuristicRequirements extracts multi-turn fields, enforces guardrails, and handles 4-stage flow', () => {
  const guard = parseHeuristicRequirements('What is your employee count and private rate card?', EMPTY_PROJECT_DRAFT);
  assert.equal(guard.guardrailTriggered, true);
  assert.equal(isSensitiveInternalQuery('share your admin password'), true);

  const vague = parseHeuristicRequirements('a website', EMPTY_PROJECT_DRAFT);
  assert.equal(vague.readyToSubmit, false);
  assert.match(vague.reply, /What kind of website/i);

  const turn1 = parseHeuristicRequirements(
    'We need an offline mobile field app for Android and iOS syncing technician checklists in 12 weeks on AWS',
    EMPTY_PROJECT_DRAFT,
  );
  assert.equal(turn1.guardrailTriggered, false);
  assert.equal(turn1.draft.recommendedService, 'Mobile Application Development');
  assert.equal(turn1.draft.recommendedPlatform, 'RVITians LaunchPad');
  assert.equal(turn1.draft.projectType, 'Mobile Application (iOS / Android)');
  assert.equal(turn1.draft.timeline, '12 weeks');
  assert.ok(turn1.draft.features.includes('Offline-first sync'));
  assert.ok(turn1.draft.features.includes('Android & iOS mobile app'));

  const turn2 = parseHeuristicRequirements(
    'My name is Priya Sharma at Apex Logistics, priya@apexlogistics.io, +91 98480 12345',
    turn1.draft,
  );
  assert.equal(turn2.draft.clientName, 'Priya Sharma');
  assert.equal(turn2.draft.organization, 'Apex Logistics');
  assert.equal(turn2.draft.email, 'priya@apexlogistics.io');
  assert.equal(turn2.readyToSubmit, true);
  assert.match(turn2.reply, /CONFIRM & SEND TO RVITIANS/i);
  assert.equal(computeDraftAmbiguities(turn2.draft).length, 0);
});

test('cleanAssistantReply strips <think> blocks and internal monologue preambles', () => {
  assert.equal(
    cleanAssistantReply('<think>Internal planning</think>Hello Rahul! What kind of website would you like to build?'),
    'Hello Rahul! What kind of website would you like to build?',
  );
  assert.equal(
    cleanAssistantReply("Okay, let's see what the user wants.\n\nThe user has mentioned a bakery.\n\nGreat, could you share your email address so our team can reach out?"),
    'Great, could you share your email address so our team can reach out?',
  );
  assert.equal(cleanAssistantReply('<thought>Only internal reasoning here</thought>'), null);
});

test('SlidingWindowRateLimiter enforces request ceiling and resets after window', () => {
  const limiter = new SlidingWindowRateLimiter(10_000, 2);
  assert.equal(limiter.check('10.0.0.1', 1000).allowed, true);
  assert.equal(limiter.check('10.0.0.1', 2000).allowed, true);
  const blocked = limiter.check('10.0.0.1', 3000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);
  assert.equal(limiter.check('10.0.0.1', 12_000).allowed, true);
});

test('escapeHtml, mapTriageActionToStatus, filterByCategory, and reference formatters work deterministically', () => {
  assert.equal(escapeHtml('<script>"test" & \'x\'</script>'), '&lt;script&gt;&quot;test&quot; &amp; &#39;x&#39;&lt;/script&gt;');
  assert.equal(mapTriageActionToStatus('ACCEPT'), 'accepted');
  assert.equal(mapTriageActionToStatus('ASK_QUESTIONS'), 'questions_sent');
  assert.equal(mapTriageActionToStatus('DECLINE'), 'declined');
  assert.equal(formatRvitReferenceId(new Date('2026-11-14T10:00:00Z'), 12), 'RVIT-2026-00012');
  assert.equal(formatReferenceId(new Date('2026-11-14T10:00:00Z'), 7), 'RVT-20261114-0007');
  assert.equal(
    filterByCategory([{ category: 'Frameworks' }, { category: 'Databases' }], 'Frameworks').length,
    1,
  );
});

test('easeOutQuart, computeScrollProgress, and resolveActiveHomeSection behave deterministically', () => {
  assert.equal(easeOutQuart(0), 0);
  assert.equal(easeOutQuart(1), 1);
  assert.ok(easeOutQuart(0.5) > 0.9);
  assert.equal(computeScrollProgress(0, 3000, 900), 0);
  assert.equal(computeScrollProgress(1050, 3000, 900), 0.5);
  assert.equal(computeScrollProgress(2500, 3000, 900), 1);
  assert.equal(computeScrollProgress(0, 800, 900), 0);

  const mockSections = [
    { id: 'hero-banner', top: -700, bottom: 120 },
    { id: 'overview', top: 120, bottom: 920 },
    { id: 'our-offerings', top: 920, bottom: 2100 },
  ];
  assert.equal(resolveActiveHomeSection(mockSections, 140), 'overview');
  assert.equal(
    resolveActiveHomeSection(
      [
        { id: 'hero-banner', top: -1500, bottom: -600 },
        { id: 'overview', top: -600, bottom: 80 },
        { id: 'our-offerings', top: 80, bottom: 1200 },
      ],
      140,
    ),
    'our-offerings',
  );
  assert.equal(
    resolveActiveHomeSection(
      [
        { id: 'careers-preview', top: -200, bottom: 320 },
        { id: 'contact-us', top: 320, bottom: 800 },
      ],
      240,
      true,
    ),
    'contact-us',
  );
  assert.deepEqual(
    HOME_NAV_SECTIONS.map((s) => s.label),
    ['Home', 'About', 'Services', 'Solutions', 'Products', 'Portfolio', 'Careers', 'Contact'],
  );
  assert.deepEqual(
    HOME_NAV_SECTIONS.map((s) => s.id),
    [
      'hero-banner',
      'overview',
      'our-offerings',
      'why-rvitians',
      'ecosystem',
      'our-work-item-swiper',
      'careers-preview',
      'contact-us',
    ],
  );
});

test('computeCircularOffset, computeSpiralItemTransform, and computeCoverflowTransform maintain symmetry and center focus', () => {
  assert.equal(computeCircularOffset(4, 0, 5), -1);
  assert.equal(computeCircularOffset(0, 4, 5), 1);
  assert.equal(computeCircularOffset(2, 2, 5), 0);

  const spiralCenter = computeSpiralItemTransform(3, 3, 12);
  assert.equal(spiralCenter.isCenter, true);
  assert.equal(spiralCenter.xPx, 0);
  assert.equal(spiralCenter.scale, 1);
  assert.equal(spiralCenter.opacity, 1);

  const spiralNext = computeSpiralItemTransform(4, 3, 12);
  const spiralPrev = computeSpiralItemTransform(2, 3, 12);
  assert.equal(spiralNext.offset, 1);
  assert.equal(spiralPrev.offset, -1);
  assert.ok(spiralNext.xPx > 0 && spiralPrev.xPx < 0);
  assert.ok(spiralNext.yPx > 0 && spiralPrev.yPx < 0);
  assert.ok(spiralCenter.zIndex > spiralNext.zIndex);

  const spiralFar = computeSpiralItemTransform(9, 3, 12);
  assert.equal(spiralFar.isVisible, false);
  assert.equal(spiralFar.opacity, 0);

  // Bounded sequence: at first card (0), no card sits above (offset < 0); at last card (11), no card sits below (offset > 0)
  for (let i = 0; i < 12; i += 1) {
    assert.ok(computeSpiralItemTransform(i, 0, 12).offset >= 0);
    assert.ok(computeSpiralItemTransform(i, 11, 12).offset <= 0);
  }

  const cfCenter = computeCoverflowTransform(1, 1, 5);
  assert.equal(cfCenter.isCenter, true);
  assert.equal(cfCenter.rotateYDeg, 0);
  assert.equal(cfCenter.scale, 1);

  const cfRight = computeCoverflowTransform(2, 1, 5);
  const cfLeft = computeCoverflowTransform(0, 1, 5);
  assert.equal(cfRight.translateXPercent, -cfLeft.translateXPercent);
  assert.equal(cfRight.rotateYDeg, -cfLeft.rotateYDeg);
  assert.ok(cfCenter.zIndex > cfRight.zIndex);

  const bentoTop0 = computeBentoTileMotion(0, 0, 5);
  const bentoTop1 = computeBentoTileMotion(1, 0, 5);
  const bentoBot3 = computeBentoTileMotion(3, 0, 5);
  assert.equal(bentoTop0.isActive, true);
  assert.equal(bentoTop0.row, 0);
  assert.ok(bentoTop0.flexWeight > bentoTop1.flexWeight);
  assert.equal(bentoBot3.isRowActive, false);

  const bentoBot4Active = computeBentoTileMotion(4, 4, 5);
  const bentoBot3Sibling = computeBentoTileMotion(3, 4, 5);
  assert.equal(bentoBot4Active.isActive, true);
  assert.equal(bentoBot4Active.row, 1);
  assert.ok(bentoBot4Active.flexWeight > bentoBot3Sibling.flexWeight);

  const isoRest = computeIsometricCardTransform(0, null, 6, 0);
  const isoActive = computeIsometricCardTransform(0, 0, 6, 0);
  const isoRow1 = computeIsometricCardTransform(6, null, 6, 0);
  assert.equal(isoRest.row, 0);
  assert.equal(isoRest.col, 0);
  assert.equal(isoRest.isHighlighted, false);
  assert.equal(isoActive.isHighlighted, true);
  assert.ok(isoActive.elevateZPx > isoRest.elevateZPx);
  assert.equal(isoRow1.row, 1);
  assert.notEqual(isoRow1.staggerXPx, isoRest.staggerXPx);
});

test('sanitizeSocialLinks, validateSocialLinks, and getVisibleSocialLinks enforce URL rules and paused filtering', () => {
  assert.equal(DEFAULT_SOCIAL_LINKS.length, 6);

  const sanitized = sanitizeSocialLinks([
    { id: 'youtube', url: '', enabled: false },
    { id: 'linkedin', url: 'https://linkedin.com/company/rvitians-official', enabled: true },
  ]);
  assert.equal(sanitized.length, 6);
  const yt = sanitized.find((s) => s.id === 'youtube');
  const li = sanitized.find((s) => s.id === 'linkedin');
  assert.equal(yt?.enabled, false);
  assert.equal(li?.url, 'https://linkedin.com/company/rvitians-official');

  // Paused channel with empty URL is valid; active channel with invalid URL fails validation
  const validPaused = validateSocialLinks(sanitized);
  assert.equal(validPaused.valid, true);

  const visible = getVisibleSocialLinks(sanitized);
  assert.equal(visible.length, 5);
  assert.equal(visible.some((s) => s.id === 'youtube'), false);

  const invalidEnabled = validateSocialLinks(
    sanitized.map((s) => (s.id === 'instagram' ? { ...s, url: 'javascript:alert(1)', enabled: true } : s)),
  );
  assert.equal(invalidEnabled.valid, false);
  assert.ok(invalidEnabled.errors.instagram);
});


