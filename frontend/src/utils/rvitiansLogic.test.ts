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
  assert.match(vague.reply, /RVITians.*service|Who will use it|What do you want it to do/i);

  const turn1 = parseHeuristicRequirements(
    'We need an offline mobile field app for Android and iOS syncing technician checklists in 12 weeks on AWS',
    EMPTY_PROJECT_DRAFT,
  );
  assert.equal(turn1.guardrailTriggered, false);
  assert.equal(turn1.draft.recommendedService, 'Mobile Application Development');
  assert.equal(turn1.draft.recommendedPlatform, 'RVITians LaunchPad');
  assert.equal(turn1.draft.projectType, 'Mobile Application (Android & iOS)');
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

test('parseHeuristicRequirements distinguishes person names, industries, organizations, and contacts', () => {
  const industryTurn = parseHeuristicRequirements(
    "I'm in healthcare and want a patient booking portal",
    EMPTY_PROJECT_DRAFT,
  );
  assert.equal(industryTurn.draft.clientName, '');
  assert.equal(industryTurn.draft.organization, '');

  const locationTurn = parseHeuristicRequirements(
    "Hi, I'm Rahul from Mumbai looking for a mobile app",
    EMPTY_PROJECT_DRAFT,
  );
  assert.equal(locationTurn.draft.clientName, 'Rahul');
  assert.equal(locationTurn.draft.organization, '');

  const multiFieldTurn = parseHeuristicRequirements(
    'Priya Sharma, Apex Logistics, priya@apex.io, +91 98480 12345',
    EMPTY_PROJECT_DRAFT,
  );
  assert.equal(multiFieldTurn.draft.clientName, 'Priya Sharma');
  assert.equal(multiFieldTurn.draft.organization, 'Apex Logistics');
  assert.equal(multiFieldTurn.draft.email, 'priya@apex.io');
  assert.equal(multiFieldTurn.draft.phone, '+91 98480 12345');

  const yearRangeTurn = parseHeuristicRequirements(
    'We want to launch a fintech portal in 2025-2026',
    EMPTY_PROJECT_DRAFT,
  );
  assert.equal(yearRangeTurn.draft.phone, '');
  assert.equal(yearRangeTurn.draft.clientName, '');
  assert.equal(yearRangeTurn.draft.organization, '');

  const tenglishTurn = parseHeuristicRequirements(
    'Naaku oka ecommerce website kavali',
    EMPTY_PROJECT_DRAFT,
  );
  assert.equal(tenglishTurn.draft.clientName, '');
  assert.equal(tenglishTurn.draft.discoveryState?.preferredLanguage, 'te');
  assert.match(tenglishTurn.reply, /[\u0C00-\u0C7F]/);

  const hinglishTurn = parseHeuristicRequirements(
    'Mujhe ek mobile app banana hai',
    EMPTY_PROJECT_DRAFT,
  );
  assert.equal(hinglishTurn.draft.clientName, '');
  assert.match(hinglishTurn.reply, /Mobile|RVITians|app/i);

  const standaloneTurn = parseHeuristicRequirements('Sharif', {
    ...EMPTY_PROJECT_DRAFT,
    discoveryState: { askedForName: true, stage: 'LEAD_CAPTURE', leadStep: 'full_name' },
  });
  assert.equal(standaloneTurn.draft.clientName, 'Sharif');

  const hiTurn = parseHeuristicRequirements('hi', EMPTY_PROJECT_DRAFT);
  assert.equal(hiTurn.draft.clientName, '');
  assert.match(hiTurn.reply, /Talksy AI/i);

  const howAreYouTurn = parseHeuristicRequirements('how r u', hiTurn.draft);
  assert.equal(howAreYouTurn.draft.clientName, '');
  assert.match(howAreYouTurn.reply, /doing great|thank you/i);

  const elaUnnavTurn = parseHeuristicRequirements('ela unnav', EMPTY_PROJECT_DRAFT);
  assert.equal(elaUnnavTurn.draft.clientName, '');
  assert.match(elaUnnavTurn.reply, /బాగున్నాను|మీరు/);

  const correctionTurn = parseHeuristicRequirements('chesanu kaadu chestanu', EMPTY_PROJECT_DRAFT);
  assert.equal(correctionTurn.draft.clientName, '');
  assert.match(correctionTurn.reply, /చేస్తాను|ధన్యవాదాలు/);

  const contactLabelTurn = parseHeuristicRequirements('Contact: Sharif, 9876543210', EMPTY_PROJECT_DRAFT);
  assert.equal(contactLabelTurn.draft.clientName, 'Sharif');
  assert.equal(contactLabelTurn.draft.phone, '9876543210');

  const tenglishNameTurn = parseHeuristicRequirements('Na peru Karthik, naaku app kavali', EMPTY_PROJECT_DRAFT);
  assert.equal(tenglishNameTurn.draft.clientName, 'Karthik');

  const slangGreetingTurn = parseHeuristicRequirements('hi ra tammudu', EMPTY_PROJECT_DRAFT);
  assert.equal(slangGreetingTurn.draft.clientName, '');
  assert.doesNotMatch(slangGreetingTurn.reply, /\bbro\b|రా\b|నువ్వు/u);

  const infoQuestion = parseHeuristicRequirements('What is e-commerce development?', EMPTY_PROJECT_DRAFT);
  assert.match(infoQuestion.reply, /E-Commerce Development/i);
  assert.equal(infoQuestion.draft.clientName, '');
  assert.equal(infoQuestion.readyToSubmit, false);

  const servicesQuestion = parseHeuristicRequirements('What services do you offer?', EMPTY_PROJECT_DRAFT);
  assert.match(servicesQuestion.reply, /Website Development|Mobile App/i);

  const personalProj = parseHeuristicRequirements('It is a personal project, no company', EMPTY_PROJECT_DRAFT);
  assert.equal(personalProj.draft.organization, 'Personal Project');
});

test('Talksy acceptance flow covers service inquiry, Telugu switch, correction, discovery, and context retention', () => {
  // Test A: Service inquiry in Tenglish responds in respectful Telugu script
  const testA = parseHeuristicRequirements('Em em services unnay?', EMPTY_PROJECT_DRAFT);
  assert.match(testA.reply, /Website|Mobile|ERP|AI/i);
  assert.match(testA.reply, /[\u0C00-\u0C7F]/);
  assert.equal(testA.draft.clientName, '');
  assert.equal(testA.readyToSubmit, false);

  // Test B: Language switch to Telugu persisted in Telugu script
  const testB = parseHeuristicRequirements('Telugu lo cheppu.', testA.draft);
  assert.equal(testB.draft.discoveryState?.preferredLanguage, 'te');
  assert.equal(testB.draft.discoveryState?.teluguStyle, 'script');
  assert.match(testB.reply, /తెలుగు|మీకు|మీరు/);

  // Test C: User correction acknowledged respectfully without reset
  const testC = parseHeuristicRequirements('Chesanu kaadu, chestanu anali.', testB.draft);
  assert.equal(testC.draft.clientName, '');
  assert.match(testC.reply, /చేస్తాను|ధన్యవాదాలు/);

  // Test D: Project discovery (e-commerce intent in Tenglish) keeps Website Development
  const testD = parseHeuristicRequirements('Naaku online store kavali.', testC.draft);
  assert.equal(testD.draft.recommendedService, 'Website Development');
  assert.match(testD.draft.projectType, /E-Commerce/i);
  assert.equal(testD.draft.discoveryState?.stage, 'BUSINESS_PURPOSE');

  // Test E: Context retention & explicit transliteration opt-in
  const testE = parseHeuristicRequirements('Clothing vyaparam kosam.', testD.draft);
  assert.equal(testE.draft.clientName, '');
  assert.equal(testE.draft.discoveryState?.preferredLanguage, 'te');
  assert.equal(testE.draft.discoveryState?.stage, 'REQUIREMENTS_DISCOVERY');

  const optInTranslit = parseHeuristicRequirements('Tenglish lo cheppandi', testE.draft);
  assert.equal(optInTranslit.draft.discoveryState?.teluguStyle, 'transliteration');
  assert.match(optInTranslit.reply, /Tenglish|andi|Meeku/i);
});

test('Talksy Section 13 10-turn Telugu fruit business flow enforces 8-stage state, respect, category lock, and strict lead order', () => {
  const disallowedTone = /(\bbro\b|\bdude\b|\bనువ్వు\b|\bనీకు\b|\bచెప్పు\b|\bబే\b|ఏం చేస్తున్నాం మనం|మా మజా)/iu;
  const disallowedStandaloneRa = /(?:^|\s)రా(?:[\s,!.?]|$)/u;

  const t1 = parseHeuristicRequirements('Hi', EMPTY_PROJECT_DRAFT);
  assert.equal(t1.draft.discoveryState?.stage, 'GREETING');
  assert.equal(t1.draft.clientName, '');
  assert.doesNotMatch(t1.reply, disallowedTone);

  const t2 = parseHeuristicRequirements('Cooking?', t1.draft);
  assert.equal(t2.draft.discoveryState?.stage, 'GREETING');
  assert.equal(t2.draft.clientName, '');
  assert.doesNotMatch(t2.reply, disallowedTone);

  const t3 = parseHeuristicRequirements("That's good.", t2.draft);
  assert.equal(t3.draft.discoveryState?.stage, 'GREETING');
  assert.equal(t3.draft.clientName, '');

  const t4 = parseHeuristicRequirements('Telugu.', t3.draft);
  assert.equal(t4.draft.discoveryState?.preferredLanguage, 'te');
  assert.equal(t4.draft.discoveryState?.teluguStyle, 'script');
  assert.match(t4.reply, /[\u0C00-\u0C7F]/);
  assert.match(t4.reply, /మీకు|మీరు|అండి/);
  assert.doesNotMatch(t4.reply, disallowedTone);
  assert.doesNotMatch(t4.reply, disallowedStandaloneRa);

  const t5 = parseHeuristicRequirements('Maryada.', t4.draft);
  assert.equal(t5.draft.discoveryState?.preferredTone, 'respectful');
  assert.equal(t5.draft.clientName, '');
  assert.equal(t5.draft.organization, '');
  assert.match(t5.reply, /మర్యాద|గౌరవ/);
  assert.doesNotMatch(t5.reply, disallowedTone);

  const t6 = parseHeuristicRequirements('Respectfully matladu.', t5.draft);
  assert.equal(t6.draft.clientName, '');
  assert.equal(t6.draft.organization, '');
  assert.match(t6.reply, /[\u0C00-\u0C7F]/);
  assert.doesNotMatch(t6.reply, disallowedTone);

  const t7 = parseHeuristicRequirements('Naaku oka website kavali.', t6.draft);
  assert.equal(t7.draft.recommendedService, 'Website Development');
  assert.equal(t7.draft.discoveryState?.categoryLocked, true);
  assert.equal(t7.draft.discoveryState?.stage, 'BUSINESS_PURPOSE');
  assert.equal(t7.draft.discoveryState?.preferredLanguage, 'te');
  assert.match(t7.reply, /వెబ్‌సైట్|వ్యాపారం|అవసరం/);

  const t8 = parseHeuristicRequirements('Pandla vyaparam kosam.', t7.draft);
  assert.equal(t8.draft.recommendedService, 'Website Development');
  assert.notEqual(t8.draft.recommendedService, 'AI & Machine Learning');
  assert.equal(t8.draft.discoveryState?.stage, 'REQUIREMENTS_DISCOVERY');
  assert.match(t8.draft.discoveryState?.projectPurpose || '', /Fruit|పండ్ల/i);
  assert.match(t8.reply, /పండ్ల|కేటలాగ్|ఆర్డర్|డెలివరీ/);

  const t9 = parseHeuristicRequirements('Next?', t8.draft);
  assert.equal(t9.draft.discoveryState?.preferredLanguage, 'te');
  assert.equal(t9.draft.recommendedService, 'Website Development');
  assert.notEqual(t9.draft.discoveryState?.stage, 'GREETING');
  assert.match(t9.reply, /[\u0C00-\u0C7F]/);
  assert.doesNotMatch(t9.reply, disallowedTone);

  const t10 = parseHeuristicRequirements('Requirements confirmed.', t9.draft);
  assert.equal(t10.draft.recommendedService, 'Website Development');
  assert.equal(t10.draft.discoveryState?.stage, 'LEAD_CAPTURE');
  assert.equal(t10.draft.discoveryState?.leadStep, 'full_name');
  assert.equal(t10.draft.discoveryState?.summaryConfirmed, true);
  assert.match(t10.reply, /పూర్తి పేరు|Full Name/);
  assert.doesNotMatch(t10.reply, /ఇమెయిల్|ఫోన్/);

  // Strict 1-by-1 lead capture order: Full name -> Business name -> Phone -> Email
  const l1 = parseHeuristicRequirements('Ramesh Kumar', t10.draft);
  assert.equal(l1.draft.clientName, 'Ramesh Kumar');
  assert.equal(l1.draft.discoveryState?.leadStep, 'business_name');
  assert.match(l1.reply, /వ్యాపారం|కంపెనీ పేరు/);
  assert.doesNotMatch(l1.reply, /ఫోన్|ఇమెయిల్/);

  const l2 = parseHeuristicRequirements('Fresh Harvest Fruits', l1.draft);
  assert.equal(l2.draft.organization, 'Fresh Harvest Fruits');
  assert.equal(l2.draft.discoveryState?.leadStep, 'phone');
  assert.match(l2.reply, /ఫోన్ నంబర్/);
  assert.doesNotMatch(l2.reply, /ఇమెయిల్/);

  const l3 = parseHeuristicRequirements('9848012345', l2.draft);
  assert.equal(l3.draft.phone, '9848012345');
  assert.equal(l3.draft.discoveryState?.leadStep, 'email');
  assert.match(l3.reply, /ఇమెయిల్/);

  const l4 = parseHeuristicRequirements('ramesh@freshharvest.in', l3.draft);
  assert.equal(l4.draft.email, 'ramesh@freshharvest.in');
  assert.equal(l4.draft.discoveryState?.stage, 'ENQUIRY_SUBMISSION');
  assert.equal(l4.draft.recommendedService, 'Website Development');
  assert.equal(l4.readyToSubmit, true);
  assert.match(l4.reply, /Confirm & Send to RVITians/);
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

test('Talksy AI validates inputs, double-checks email typos, and rectifies incorrect fields', () => {
  // 1. Setup scoped project up to LEAD_CAPTURE
  let turn = parseHeuristicRequirements('I need an e-commerce website for my organic grocery store', EMPTY_PROJECT_DRAFT);
  turn = parseHeuristicRequirements('Requirements confirmed', turn.draft);
  assert.equal(turn.draft.discoveryState?.stage, 'LEAD_CAPTURE');
  assert.equal(turn.draft.discoveryState?.leadStep, 'full_name');

  // 2. Invalid full name should explain what's wrong instead of silently ignoring
  const badName = parseHeuristicRequirements('12345', turn.draft);
  assert.equal(badName.draft.clientName, '');
  assert.equal(badName.draft.discoveryState?.intent, 'invalid_name');
  assert.match(badName.reply, /12345/);

  // 3. Valid full name & business name
  turn = parseHeuristicRequirements('Ravi Kumar', badName.draft);
  assert.equal(turn.draft.clientName, 'Ravi Kumar');
  assert.equal(turn.draft.discoveryState?.leadStep, 'business_name');

  turn = parseHeuristicRequirements('GreenBasket Organics', turn.draft);
  assert.equal(turn.draft.organization, 'GreenBasket Organics');
  assert.equal(turn.draft.discoveryState?.leadStep, 'phone');

  // 4. Repeated dummy phone digits should be rejected
  const dummyPhone = parseHeuristicRequirements('0000000000', turn.draft);
  assert.equal(dummyPhone.draft.phone, '');
  assert.equal(dummyPhone.draft.discoveryState?.intent, 'invalid_phone');

  // 5. Valid phone moves to email
  turn = parseHeuristicRequirements('+91 98765 43210', dummyPhone.draft);
  assert.equal(turn.draft.phone, '+91 98765 43210');
  assert.equal(turn.draft.discoveryState?.leadStep, 'email');

  // 6. Missing '@' on email step should give clear feedback
  const badEmail = parseHeuristicRequirements('ravi.gmail.com', turn.draft);
  assert.equal(badEmail.draft.email, '');
  assert.equal(badEmail.draft.discoveryState?.intent, 'invalid_email');

  // 7. Common email domain typo triggers double-check & rectification on "yes"
  const typoEmail = parseHeuristicRequirements('ravi@gmial.com', badEmail.draft);
  assert.equal(typoEmail.draft.discoveryState?.intent, 'confirm_email_typo');
  assert.equal(typoEmail.draft.discoveryState?.pendingEmailFix, 'ravi@gmail.com');
  assert.match(typoEmail.reply, /ravi@gmail\.com/);

  const fixedEmail = parseHeuristicRequirements('yes', typoEmail.draft);
  assert.equal(fixedEmail.draft.email, 'ravi@gmail.com');
  assert.equal(fixedEmail.draft.discoveryState?.stage, 'ENQUIRY_SUBMISSION');
  assert.match(fixedEmail.reply, /rectified|Updated/i);
  assert.match(fixedEmail.reply, /double-check/i);

  // 8. User says "my phone is wrong" without value -> clears phone & re-prompts
  const askFixPhone = parseHeuristicRequirements('wait my phone is wrong', fixedEmail.draft);
  assert.equal(askFixPhone.draft.phone, '');
  assert.equal(askFixPhone.draft.discoveryState?.stage, 'LEAD_CAPTURE');
  assert.equal(askFixPhone.draft.discoveryState?.leadStep, 'phone');
  assert.match(askFixPhone.reply, /corrected \*\*phone number\*\*/i);

  // 9. User provides corrected phone -> returns to ENQUIRY_SUBMISSION with updated phone
  const rectifiedPhone = parseHeuristicRequirements('9951222238', askFixPhone.draft);
  assert.equal(rectifiedPhone.draft.phone, '9951222238');
  assert.equal(rectifiedPhone.draft.discoveryState?.stage, 'ENQUIRY_SUBMISSION');
  assert.match(rectifiedPhone.reply, /9951222238/);

  // 10. Small talk abbreviations like "hi" -> "hru" must never be captured as clientName
  const greetTurn = parseHeuristicRequirements('hi', EMPTY_PROJECT_DRAFT);
  const hruTurn = parseHeuristicRequirements('hru', greetTurn.draft);
  assert.equal(hruTurn.draft.clientName, '');
  assert.equal(hruTurn.draft.projectType, '');
  assert.equal(hruTurn.draft.discoveryState?.intent, 'small_talk');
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


