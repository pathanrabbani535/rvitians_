document.addEventListener('DOMContentLoaded', () => {
  // Transparent fixed header scroll state
  const siteHeader = document.getElementById('site-header');
  if (siteHeader && siteHeader.classList.contains('site-header-transparent')) {
    const syncHeaderScroll = () => {
      siteHeader.classList.toggle('is-scrolled', window.scrollY > 36);
    };
    syncHeaderScroll();
    window.addEventListener('scroll', syncHeaderScroll, { passive: true });
  }

  // Cycling 4-headline typewriter effect on Hero
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const heroVideo = document.querySelector('.hero-video, .landing-bg-video');
  if (prefersReducedMotion && heroVideo && typeof heroVideo.pause === 'function') {
    heroVideo.pause();
  }

  document.querySelectorAll('[data-typewriter-headlines]').forEach((heading) => {
    const raw = heading.getAttribute('data-typewriter-headlines');
    const textNode = heading.querySelector('.typewriter-text');
    if (!raw || !textNode) return;

    let phrases = [];
    try {
      phrases = JSON.parse(raw);
    } catch {
      phrases = [];
    }
    if (!Array.isArray(phrases) || phrases.length === 0) return;

    if (prefersReducedMotion) {
      textNode.textContent = String(phrases[0]);
      return;
    }

    let phraseIndex = 0;
    let typedLength = String(phrases[0] || '').length;
    let phase = 'holding';
    textNode.textContent = String(phrases[0] || '');

    const step = () => {
      if (document.hidden) {
        window.setTimeout(step, 500);
        return;
      }
      const current = String(phrases[phraseIndex] || phrases[0]);
      if (phase === 'typing') {
        if (typedLength < current.length) {
          typedLength += 1;
          textNode.textContent = current.slice(0, typedLength);
          window.setTimeout(step, 60 + Math.random() * 25);
        } else {
          phase = 'holding';
          window.setTimeout(step, 3200);
        }
      } else if (phase === 'holding') {
        phase = 'erasing';
        window.setTimeout(step, 30);
      } else {
        if (typedLength > 0) {
          typedLength -= 1;
          textNode.textContent = current.slice(0, typedLength);
          window.setTimeout(step, 30);
        } else {
          phraseIndex = (phraseIndex + 1) % phrases.length;
          phase = 'typing';
          window.setTimeout(step, 420);
        }
      }
    };

    window.setTimeout(step, 3200);
  });

  // Product Suites Tab Switching
  const offeringTabs = document.querySelectorAll('[data-offering-tab]');
  const offeringPanels = document.querySelectorAll('[data-offering-panel]');

  offeringTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-offering-tab');
      offeringTabs.forEach((t) => {
        const active = t.getAttribute('data-offering-tab') === target;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      offeringPanels.forEach((panel) => {
        panel.classList.toggle('is-active', panel.getAttribute('data-offering-panel') === target);
      });
    });
  });

  // Project & Business Inquiry Form Submission
  const form = document.getElementById('rvitians-contact-form');
  const feedback = document.getElementById('form-feedback');

  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!feedback) return;

    feedback.className = 'form-feedback';
    feedback.textContent = 'Sending your inquiry...';

    const formData = new FormData(form);
    const payload = {
      csrf_token: formData.get('csrf_token'),
      fullName: formData.get('fullName'),
      email: formData.get('email'),
      phone: formData.get('phone'),
      companyName: formData.get('companyName'),
      serviceRequired: formData.get('serviceRequired'),
      budget: formData.get('budget'),
      projectDescription: formData.get('projectDescription'),
    };

    try {
      const response = await fetch('api/contact.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();

      if (!response.ok || !result.ok) {
        const msg = result.errors
          ? Object.values(result.errors).join(' ')
          : result.error || 'Please check all required fields.';
        feedback.className = 'form-feedback is-error';
        feedback.textContent = msg;
        return;
      }

      feedback.className = 'form-feedback is-success';
      feedback.textContent = `Inquiry Submitted! Reference ID: ${result.referenceId}. ${result.message}`;
      form.reset();
    } catch {
      feedback.className = 'form-feedback is-error';
      feedback.textContent = 'Network error while submitting inquiry.';
    }
  });
});
