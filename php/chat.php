<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/data/site_data.php';
require_once __DIR__ . '/includes/repository.php';

$bundle = rvit_public_site_bundle();
$talksy = $bundle['talksy'] ?? [];
$availability = (string)($talksy['availability_status'] ?? 'ready');
$statusHeadline = (string)($talksy['status_headline'] ?? 'Talksy AI Scoping Desk is Online');
$statusNotice = (string)($talksy['status_notice'] ?? 'Share your name, what you want to build, and your contact details. Talksy AI updates your structured Project Request on the left automatically.');
$acceptNew = !isset($talksy['accept_new_requests']) || !empty($talksy['accept_new_requests']);
$allowUploads = !isset($talksy['enable_file_uploads']) || !empty($talksy['enable_file_uploads']);

$csrf = csrf_token();
$pageTitle = 'Talksy AI Project Scoping Desk | RVITians';
$pageDescription = 'Scope your software project with Talksy AI, review your live Project Request card, attach briefs, print an official receipt, and track delivery status.';

require __DIR__ . '/includes/header.php';
?>

<main id="main-content" class="chatboard-shell">
  <div class="container">
    <div class="chatboard-topbar">
      <div>
        <p class="section-kicker" style="margin-bottom: 4px;">Interactive Client Scoping &middot; <?= e(strtoupper($availability)) ?></p>
        <h1 class="section-title" style="margin: 0;">Talksy AI Project Scoping Desk</h1>
      </div>

      <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
        <div class="chatboard-tabs" role="tablist" aria-label="Chatboard Mode">
          <button type="button" role="tab" class="chatboard-tab is-active" data-mode-tab="scope" aria-selected="true">
            Scope Project
          </button>
          <button type="button" role="tab" class="chatboard-tab" data-mode-tab="track" aria-selected="false">
            Track Active Request
          </button>
        </div>
        <button type="button" id="btn-new-consultation" class="btn btn-outline">New Consultation</button>
      </div>
    </div>

    <?php if ($availability !== 'ready' || !$acceptNew): ?>
      <div class="card-surface" style="margin-bottom: 18px; padding: 14px 18px; border-color: <?= $availability === 'maintenance' ? '#dc2626' : '#d97706' ?>;">
        <strong style="display:block; margin-bottom:4px;"><?= e($statusHeadline) ?> (<?= e(ucfirst($availability)) ?>)</strong>
        <p class="body-prose" style="margin:0; font-size:0.9rem;"><?= e($statusNotice) ?></p>
      </div>
    <?php endif; ?>

    <!-- Scope View -->
    <section id="view-scope" class="chatboard-grid">
      <!-- Left Pane: PROJECT REQUEST -->
      <aside class="request-card" aria-label="Structured Project Request">
        <div class="request-card-header">
          <div>
            <span class="req-kv-label">Live Specification</span>
            <strong style="font-family: var(--font-display); font-size: 1.05rem;">PROJECT REQUEST</strong>
          </div>
          <span id="req-status-badge" class="status-badge status-draft">Draft</span>
        </div>

        <div class="request-card-body">
          <div id="review-notice-box" class="review-notice">
            <strong>Quality Review Notice</strong>
            <ul id="review-notice-list">
              <li>Client Name is missing</li>
              <li>Contact email or phone number is required</li>
              <li>Project Goal needs a brief description</li>
            </ul>
          </div>

          <div class="req-kv-grid">
            <div class="req-kv">
              <span class="req-kv-label">Client Name</span>
              <span class="req-kv-value" id="kv-client-name">&mdash;</span>
            </div>
            <div class="req-kv">
              <span class="req-kv-label">Organization</span>
              <span class="req-kv-value" id="kv-organization">&mdash;</span>
            </div>
            <div class="req-kv">
              <span class="req-kv-label">Email</span>
              <span class="req-kv-value" id="kv-email">&mdash;</span>
            </div>
            <div class="req-kv">
              <span class="req-kv-label">Phone</span>
              <span class="req-kv-value" id="kv-phone">&mdash;</span>
            </div>
            <div class="req-kv">
              <span class="req-kv-label">Project Title</span>
              <span class="req-kv-value" id="kv-project-title">Untitled Request</span>
            </div>
            <div class="req-kv">
              <span class="req-kv-label">Project Type</span>
              <span class="req-kv-value" id="kv-project-type">Pending scoping</span>
            </div>
          </div>

          <div class="req-kv">
            <span class="req-kv-label">Project Goal</span>
            <span class="req-kv-value" id="kv-project-goal" style="font-weight: 400;">Describe your project in chat to populate your goal automatically.</span>
          </div>

          <div>
            <span class="req-kv-label" style="margin-bottom: 6px;">Requirements &amp; Features</span>
            <div id="feature-chip-list" class="feature-chip-row" style="margin-bottom: 8px;"></div>
            <div class="inline-add-row">
              <input id="inline-feature-input" type="text" placeholder="Add requirement (e.g. Stripe checkout)">
              <button type="button" id="btn-inline-add-feature" class="btn btn-outline">Add</button>
            </div>
          </div>

          <div class="req-kv-grid">
            <div class="req-kv">
              <span class="req-kv-label">Timeline</span>
              <span class="req-kv-value" id="kv-timeline">Flexible</span>
            </div>
            <div class="req-kv">
              <span class="req-kv-label">Budget Range</span>
              <span class="req-kv-value" id="kv-budget">To be discussed</span>
            </div>
          </div>

          <div id="attachments-row" style="display: none;">
            <span class="req-kv-label" style="margin-bottom: 4px;">Attachments</span>
            <div id="attachment-chip-list" class="feature-chip-row"></div>
          </div>

          <div id="submit-error-box" class="form-feedback is-error" style="display: none; margin: 0;"></div>

          <div class="request-actions">
            <button type="button" id="btn-open-edit" class="btn btn-outline btn-full">EDIT REQUEST</button>
            <button type="button" id="btn-confirm-send" class="btn btn-primary btn-full" <?= (!$acceptNew || $availability === 'maintenance') ? 'disabled' : '' ?>>
              <?= (!$acceptNew || $availability === 'maintenance') ? 'INTAKE TEMPORARILY PAUSED' : 'CONFIRM & SEND TO RVITIANS' ?>
            </button>
            <button type="button" id="btn-view-last-receipt" class="btn btn-outline btn-full" style="display: none;">View Official Receipt</button>
          </div>
        </div>
      </aside>

      <!-- Right Pane: Talksy AI Conversation -->
      <section class="chat-panel" aria-label="Talksy AI Assistant">
        <div class="chat-panel-header">
          <div>
            <span class="req-kv-label">Direct Scoping Channel</span>
            <strong style="font-family: var(--font-display); font-size: 1.05rem;">Talksy AI &mdash; Project Communication Assistant</strong>
          </div>
          <?php if ($allowUploads): ?>
            <label for="chat-file-input" class="btn btn-outline" style="margin: 0; font-size: 0.8rem;">
              Attach Brief
              <input id="chat-file-input" type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md,.doc,.docx" style="display: none;">
            </label>
          <?php endif; ?>
        </div>

        <div id="chat-stream" class="chat-stream">
          <div class="welcome-card" id="welcome-card">
            <p class="section-kicker" style="margin-bottom: 4px;">4-Stage Natural Scoping</p>
            <h2 style="font-family: var(--font-display); font-size: 1.2rem; margin: 0 0 8px;">Turn Your Idea Into an Actionable Engineering Request</h2>
            <p class="body-prose" style="margin-bottom: 10px; font-size: 0.9rem;">
              <?= e($talksy['greeting_message'] ?: $statusNotice) ?>
            </p>
            <div class="capability-grid">
              <button type="button" class="capability-btn" data-starter="My name is Rahul Kumar from Bella Italia Bistro">
                Start with Name &amp; Company
              </button>
              <button type="button" class="capability-btn" data-starter="Create a restaurant website with online ordering and table reservations">
                Restaurant / Hospitality Site
              </button>
              <button type="button" class="capability-btn" data-starter="Build an online store with checkout and inventory dashboard">
                E-Commerce &amp; Inventory
              </button>
              <button type="button" class="capability-btn" data-starter="Who are RVITians?">
                Who Are RVITians?
              </button>
            </div>
          </div>
        </div>

        <div id="suggested-replies" class="suggested-row"></div>

        <form id="chat-composer-form" class="chat-composer">
          <input id="chat-message-input" type="text" placeholder="Type your name, project idea, or contact details..." autocomplete="off" <?= $availability === 'maintenance' ? 'disabled' : '' ?>>
          <button type="button" id="btn-voice-input" class="btn btn-outline" title="Voice input" <?= $availability === 'maintenance' ? 'disabled' : '' ?>>Voice</button>
          <button type="submit" id="btn-send-message" class="btn btn-primary" <?= $availability === 'maintenance' ? 'disabled' : '' ?>>Send</button>
        </form>
      </section>
    </section>

    <!-- Track Request View -->
    <section id="view-track" style="display: none;">
      <div class="card-surface" style="max-width: 720px; margin: 0 auto;">
        <p class="section-kicker">Live Submission Lookup</p>
        <h2 class="section-title">Track Active Project Request</h2>
        <p class="body-prose">Enter your official Reference ID (e.g., <code>RVIT-2026-00001</code>) to check review status and saved details.</p>

        <form id="track-form" style="display: flex; gap: 12px; margin-bottom: 20px;">
          <input id="track-ref-input" type="text" placeholder="RVIT-2026-00001" required style="flex: 1; padding: 10px 14px; border-radius: 8px; border: 1px solid #cbd5e1; font-family: var(--font-mono);">
          <button type="submit" class="btn btn-primary">Check Status</button>
        </form>

        <div id="track-result"></div>
      </div>
    </section>
  </div>
</main>

<!-- Edit Request Modal -->
<div id="edit-modal" class="rvit-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="edit-modal-title">
  <div class="rvit-modal">
    <div class="rvit-modal-header">
      <h2 id="edit-modal-title" style="font-family: var(--font-display); font-size: 1.2rem; margin: 0;">Edit &amp; Review Project Request</h2>
      <button type="button" id="btn-close-edit" class="btn btn-outline">Close</button>
    </div>
    <form id="edit-request-form" class="rvit-modal-body">
      <div class="form-row-2">
        <div class="field">
          <label for="edit-client-name">Client Name *</label>
          <input id="edit-client-name" type="text" required>
        </div>
        <div class="field">
          <label for="edit-organization">Organization / Company</label>
          <input id="edit-organization" type="text">
        </div>
      </div>
      <div class="form-row-2">
        <div class="field">
          <label for="edit-email">Email Address</label>
          <input id="edit-email" type="email">
        </div>
        <div class="field">
          <label for="edit-phone">Phone Number</label>
          <input id="edit-phone" type="tel">
        </div>
      </div>
      <div class="form-row-2">
        <div class="field">
          <label for="edit-project-title">Project Name</label>
          <input id="edit-project-title" type="text">
        </div>
        <div class="field">
          <label for="edit-project-type">Project Type</label>
          <select id="edit-project-type">
            <option value="">Select category...</option>
            <option value="Custom Web Application">Custom Web Application</option>
            <option value="E-Commerce & Digital Storefront">E-Commerce &amp; Digital Storefront</option>
            <option value="Restaurant & Hospitality Web Portal">Restaurant &amp; Hospitality Web Portal</option>
            <option value="Mobile Application (iOS / Android)">Mobile Application (iOS / Android)</option>
            <option value="Enterprise SaaS Architecture">Enterprise SaaS Architecture</option>
            <option value="AI & Intelligent Automation Solution">AI &amp; Intelligent Automation Solution</option>
            <option value="Cloud Modernization & Infrastructure">Cloud Modernization &amp; Infrastructure</option>
          </select>
        </div>
      </div>
      <div class="field">
        <label for="edit-project-goal">Project Goal *</label>
        <textarea id="edit-project-goal" rows="3" required></textarea>
      </div>
      <div class="form-row-2">
        <div class="field">
          <label for="edit-timeline">Target Timeline</label>
          <input id="edit-timeline" type="text" placeholder="e.g., 8-12 weeks">
        </div>
        <div class="field">
          <label for="edit-budget">Estimated Budget Range</label>
          <input id="edit-budget" type="text" placeholder="e.g., $15k - $30k">
        </div>
      </div>
      <div class="field">
        <label for="edit-additional">Additional Requirements</label>
        <textarea id="edit-additional" rows="2"></textarea>
      </div>
      <div class="rvit-modal-footer" style="padding: 14px 0 0; margin-top: 8px;">
        <button type="button" id="btn-cancel-edit" class="btn btn-outline">Return to Conversation</button>
        <button type="submit" class="btn btn-primary">Save Changes</button>
      </div>
    </form>
  </div>
</div>

<!-- Official Printable Receipt Modal -->
<div id="receipt-modal" class="rvit-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="receipt-modal-title">
  <div class="rvit-modal" style="max-width: 840px;">
    <div class="rvit-modal-header no-print">
      <h2 id="receipt-modal-title" style="font-family: var(--font-display); font-size: 1.15rem; margin: 0;">Official RVITians Project Receipt</h2>
      <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
        <label style="font-size: 0.85rem; font-weight: 600;">
          Copies:
          <button type="button" id="btn-copies-dec" class="btn btn-outline" style="padding: 4px 10px;">-</button>
          <span id="receipt-copies-val" class="tabular-nums" style="padding: 0 6px;">1</span>
          <button type="button" id="btn-copies-inc" class="btn btn-outline" style="padding: 4px 10px;">+</button>
        </label>
        <button type="button" id="btn-copy-ref" class="btn btn-outline">Copy ID</button>
        <button type="button" id="btn-download-receipt" class="btn btn-outline">Download (.HTML)</button>
        <button type="button" id="btn-print-receipt" class="btn btn-primary">Print Receipt</button>
        <button type="button" id="btn-close-receipt" class="btn btn-outline">Close</button>
      </div>
    </div>
    <div id="receipt-sheets-container" class="rvit-modal-body"></div>
    <div class="rvit-modal-footer no-print">
      <button type="button" id="btn-track-from-receipt" class="btn btn-outline">Track Live Status</button>
      <button type="button" id="btn-done-receipt" class="btn btn-primary">Done</button>
    </div>
  </div>
</div>

<script>
document.addEventListener('DOMContentLoaded', () => {
  const csrfToken = <?= json_encode($csrf, JSON_UNESCAPED_SLASHES) ?>;

  const emptyDraft = () => ({
    clientName: '',
    organization: '',
    email: '',
    phone: '',
    projectTitle: '',
    projectType: '',
    projectGoal: '',
    recommendedService: 'Custom Software Development',
    recommendedPlatform: 'RVITians OpsSuite',
    features: [],
    additionalRequirements: '',
    attachments: [],
    budgetRange: '',
    timeline: '',
    deploymentPreference: 'Cloud (AWS / Azure)',
  });

  let draft = emptyDraft();
  let lastReceiptRecord = null;
  let receiptCopies = 1;

  const els = {
    statusBadge: document.getElementById('req-status-badge'),
    noticeBox: document.getElementById('review-notice-box'),
    noticeList: document.getElementById('review-notice-list'),
    kvClient: document.getElementById('kv-client-name'),
    kvOrg: document.getElementById('kv-organization'),
    kvEmail: document.getElementById('kv-email'),
    kvPhone: document.getElementById('kv-phone'),
    kvTitle: document.getElementById('kv-project-title'),
    kvType: document.getElementById('kv-project-type'),
    kvGoal: document.getElementById('kv-project-goal'),
    kvTimeline: document.getElementById('kv-timeline'),
    kvBudget: document.getElementById('kv-budget'),
    featureList: document.getElementById('feature-chip-list'),
    featureInput: document.getElementById('inline-feature-input'),
    btnAddFeature: document.getElementById('btn-inline-add-feature'),
    attachmentsRow: document.getElementById('attachments-row'),
    attachmentList: document.getElementById('attachment-chip-list'),
    fileInput: document.getElementById('chat-file-input'),
    submitError: document.getElementById('submit-error-box'),
    btnEdit: document.getElementById('btn-open-edit'),
    btnSubmit: document.getElementById('btn-confirm-send'),
    btnLastReceipt: document.getElementById('btn-view-last-receipt'),
    stream: document.getElementById('chat-stream'),
    suggested: document.getElementById('suggested-replies'),
    composer: document.getElementById('chat-composer-form'),
    msgInput: document.getElementById('chat-message-input'),
    btnVoice: document.getElementById('btn-voice-input'),
    btnNew: document.getElementById('btn-new-consultation'),
    editModal: document.getElementById('edit-modal'),
    editForm: document.getElementById('edit-request-form'),
    receiptModal: document.getElementById('receipt-modal'),
    receiptContainer: document.getElementById('receipt-sheets-container'),
    copiesVal: document.getElementById('receipt-copies-val'),
  };

  function escapeText(str) {
    const div = document.createElement('div');
    div.textContent = String(str ?? '');
    return div.innerHTML;
  }

  function renderDraft() {
    els.kvClient.textContent = draft.clientName || '—';
    els.kvOrg.textContent = draft.organization || '—';
    els.kvEmail.textContent = draft.email || '—';
    els.kvPhone.textContent = draft.phone || '—';
    els.kvTitle.textContent = draft.projectTitle || 'Untitled Request';
    els.kvType.textContent = draft.projectType || 'Pending scoping';
    els.kvGoal.textContent = draft.projectGoal || 'Describe your project in chat to populate your goal automatically.';
    els.kvTimeline.textContent = draft.timeline || 'Flexible';
    els.kvBudget.textContent = draft.budgetRange || 'To be discussed';

    const notices = [];
    if (!draft.clientName.trim()) notices.push('Client Name is missing');
    if (!draft.email.trim() && !draft.phone.trim()) notices.push('Contact email or phone number is required');
    if (!draft.projectGoal.trim() || draft.projectGoal.trim().length < 10) notices.push('Project Goal needs a brief description');
    if (!draft.projectType.trim()) notices.push('Project Type category has not been confirmed yet');

    if (lastReceiptRecord) {
      els.statusBadge.textContent = 'Confirmed';
      els.statusBadge.className = 'status-badge status-confirmed';
      els.noticeBox.style.display = 'none';
      els.btnLastReceipt.style.display = 'inline-flex';
    } else if (notices.length === 0) {
      els.statusBadge.textContent = 'Ready';
      els.statusBadge.className = 'status-badge status-ready';
      els.noticeBox.style.display = 'none';
    } else if (draft.clientName || draft.projectGoal || draft.email || draft.phone || draft.features.length > 0) {
      els.statusBadge.textContent = 'In Progress';
      els.statusBadge.className = 'status-badge status-progress';
      els.noticeBox.style.display = 'block';
    } else {
      els.statusBadge.textContent = 'Draft';
      els.statusBadge.className = 'status-badge status-draft';
      els.noticeBox.style.display = 'block';
    }

    els.noticeList.innerHTML = notices.map((n) => `<li>${escapeText(n)}</li>`).join('');

    els.featureList.innerHTML = '';
    draft.features.forEach((feat, idx) => {
      const chip = document.createElement('span');
      chip.className = 'feature-chip';
      const label = document.createElement('span');
      label.textContent = feat;
      const rm = document.createElement('button');
      rm.type = 'button';
      rm.textContent = '×';
      rm.setAttribute('aria-label', `Remove ${feat}`);
      rm.addEventListener('click', () => {
        draft.features.splice(idx, 1);
        renderDraft();
      });
      chip.append(label, rm);
      els.featureList.appendChild(chip);
    });

    if (draft.attachments.length > 0) {
      els.attachmentsRow.style.display = 'block';
      els.attachmentList.innerHTML = '';
      draft.attachments.forEach((att, idx) => {
        const chip = document.createElement('span');
        chip.className = 'feature-chip';
        chip.textContent = att.name;
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.textContent = '×';
        rm.addEventListener('click', () => {
          draft.attachments.splice(idx, 1);
          renderDraft();
        });
        chip.appendChild(rm);
        els.attachmentList.appendChild(chip);
      });
    } else {
      els.attachmentsRow.style.display = 'none';
    }
  }

  function appendMessage(role, text) {
    const bubble = document.createElement('div');
    bubble.className = role === 'user' ? 'chat-msg chat-msg-user' : 'chat-msg chat-msg-assistant';
    bubble.textContent = text;
    els.stream.appendChild(bubble);
    els.stream.scrollTop = els.stream.scrollHeight;
  }

  function renderSuggestions(list) {
    els.suggested.innerHTML = '';
    (list || []).forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'suggested-btn';
      btn.textContent = item;
      btn.addEventListener('click', () => sendMessage(item));
      els.suggested.appendChild(btn);
    });
  }

  async function sendMessage(text) {
    const clean = String(text || '').trim();
    if (!clean) return;
    els.submitError.style.display = 'none';
    appendMessage('user', clean);
    els.msgInput.value = '';
    renderSuggestions([]);

    try {
      const res = await fetch('api/chat.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csrf_token: csrfToken, message: clean, draft }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        appendMessage('assistant', json.error || 'Unable to process your message.');
        return;
      }
      if (json.draft) {
        const existingAtts = draft.attachments;
        draft = json.draft;
        draft.attachments = existingAtts;
      }
      renderDraft();
      appendMessage('assistant', json.reply);
      renderSuggestions(json.suggestedReplies || []);
    } catch {
      appendMessage('assistant', 'Network error contacting Talksy AI.');
    }
  }

  document.querySelectorAll('[data-starter]').forEach((btn) => {
    btn.addEventListener('click', () => sendMessage(btn.getAttribute('data-starter') || ''));
  });

  els.composer.addEventListener('submit', (e) => {
    e.preventDefault();
    sendMessage(els.msgInput.value);
  });

  els.btnAddFeature.addEventListener('click', () => {
    const val = els.featureInput.value.trim();
    if (!val) return;
    if (!draft.features.includes(val)) {
      draft.features.push(val);
    }
    els.featureInput.value = '';
    renderDraft();
  });

  // Real PHP server-side upload for Talksy brief attachments
  els.fileInput?.addEventListener('change', async () => {
    const files = Array.from(els.fileInput.files || []);
    els.submitError.style.display = 'none';
    for (const f of files) {
      const fd = new FormData();
      fd.append('csrf_token', csrfToken);
      fd.append('scope', 'talksy');
      fd.append('uploaderName', draft.clientName || 'Client');
      fd.append('file', f);
      try {
        const upRes = await fetch('api/upload.php', { method: 'POST', body: fd });
        const upJson = await upRes.json();
        if (upRes.ok && upJson.ok) {
          draft.attachments.push({
            attachmentId: upJson.attachmentId,
            name: upJson.name || f.name,
            size: upJson.size || f.size,
            type: upJson.type || f.type || 'application/octet-stream',
          });
        } else {
          els.submitError.textContent = upJson.error || `Failed to upload ${f.name}`;
          els.submitError.style.display = 'block';
        }
      } catch {
        els.submitError.textContent = `Network error uploading ${f.name}`;
        els.submitError.style.display = 'block';
      }
    }
    els.fileInput.value = '';
    renderDraft();
  });

  // Voice Input via Web Speech API
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    els.btnVoice.addEventListener('click', () => {
      appendMessage('assistant', 'Voice dictation is not supported in this browser. Please type your requirements below.');
    });
  } else {
    els.btnVoice.addEventListener('click', () => {
      const rec = new SpeechRec();
      rec.lang = 'en-US';
      els.btnVoice.textContent = 'Listening...';
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) els.msgInput.value = transcript;
      };
      rec.onend = () => { els.btnVoice.textContent = 'Voice'; };
      rec.onerror = () => { els.btnVoice.textContent = 'Voice'; };
      rec.start();
    });
  }

  function openEditModal() {
    document.getElementById('edit-client-name').value = draft.clientName;
    document.getElementById('edit-organization').value = draft.organization;
    document.getElementById('edit-email').value = draft.email;
    document.getElementById('edit-phone').value = draft.phone;
    document.getElementById('edit-project-title').value = draft.projectTitle;
    document.getElementById('edit-project-type').value = draft.projectType;
    document.getElementById('edit-project-goal').value = draft.projectGoal;
    document.getElementById('edit-timeline').value = draft.timeline;
    document.getElementById('edit-budget').value = draft.budgetRange;
    document.getElementById('edit-additional').value = draft.additionalRequirements;
    els.editModal.classList.add('is-open');
  }
  const closeEditModal = () => els.editModal.classList.remove('is-open');
  els.btnEdit.addEventListener('click', openEditModal);
  document.getElementById('btn-close-edit').addEventListener('click', closeEditModal);
  document.getElementById('btn-cancel-edit').addEventListener('click', closeEditModal);

  els.editForm.addEventListener('submit', (e) => {
    e.preventDefault();
    draft.clientName = document.getElementById('edit-client-name').value.trim();
    draft.organization = document.getElementById('edit-organization').value.trim();
    draft.email = document.getElementById('edit-email').value.trim();
    draft.phone = document.getElementById('edit-phone').value.trim();
    draft.projectTitle = document.getElementById('edit-project-title').value.trim();
    draft.projectType = document.getElementById('edit-project-type').value;
    draft.projectGoal = document.getElementById('edit-project-goal').value.trim();
    draft.timeline = document.getElementById('edit-timeline').value.trim();
    draft.budgetRange = document.getElementById('edit-budget').value.trim();
    draft.additionalRequirements = document.getElementById('edit-additional').value.trim();
    renderDraft();
    closeEditModal();
  });

  function renderReceiptSheets() {
    if (!lastReceiptRecord) return;
    els.copiesVal.textContent = String(receiptCopies);
    els.receiptContainer.innerHTML = '';
    for (let i = 1; i <= receiptCopies; i += 1) {
      const sheet = document.createElement('div');
      sheet.className = 'rvit-receipt-sheet';
      sheet.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1px solid #e2e8f0;padding-bottom:12px;margin-bottom:14px;">
          <div>
            <strong style="font-size:1.1rem;font-family:var(--font-display);">RVITians Technologies &mdash; Official Intake Receipt</strong>
            <div style="font-size:0.82rem;color:#475569;">Copy ${i} of ${receiptCopies} &middot; Submitted ${escapeText(lastReceiptRecord.submittedAt)}</div>
          </div>
          <div style="font-family:var(--font-mono);font-weight:700;color:#1d4ed8;">${escapeText(lastReceiptRecord.referenceId)}</div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:0.88rem;margin-bottom:12px;">
          <div><strong>Client:</strong> ${escapeText(lastReceiptRecord.clientName)}</div>
          <div><strong>Organization:</strong> ${escapeText(lastReceiptRecord.organization || '—')}</div>
          <div><strong>Email:</strong> ${escapeText(lastReceiptRecord.email || '—')}</div>
          <div><strong>Phone:</strong> ${escapeText(lastReceiptRecord.phone || '—')}</div>
          <div><strong>Project Type:</strong> ${escapeText(lastReceiptRecord.projectType || 'Custom Software')}</div>
          <div><strong>Timeline:</strong> ${escapeText(lastReceiptRecord.timeline || 'Flexible')}</div>
        </div>
        <div style="font-size:0.88rem;margin-bottom:8px;"><strong>Project Goal:</strong> ${escapeText(lastReceiptRecord.projectGoal)}</div>
        <div style="font-size:0.88rem;"><strong>Features:</strong> ${escapeText((lastReceiptRecord.features || []).join(', ') || 'None specified')}</div>
      `;
      els.receiptContainer.appendChild(sheet);
    }
  }

  function openReceiptModal() {
    renderReceiptSheets();
    els.receiptModal.classList.add('is-open');
  }
  const closeReceiptModal = () => els.receiptModal.classList.remove('is-open');

  els.btnSubmit.addEventListener('click', async () => {
    els.submitError.style.display = 'none';
    els.btnSubmit.disabled = true;
    try {
      const attachmentIds = draft.attachments.map((a) => a.attachmentId).filter(Boolean);
      const res = await fetch('api/submit.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csrf_token: csrfToken, draft, attachmentIds }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        const errText = json.errors ? Object.values(json.errors).join(' ') : (json.error || 'Submission failed.');
        els.submitError.textContent = errText;
        els.submitError.style.display = 'block';
        return;
      }
      lastReceiptRecord = json.record;
      window.__rvitTrackToken = json.trackingToken || window.__rvitTrackToken || '';
      renderDraft();
      openReceiptModal();
    } catch {
      els.submitError.textContent = 'Network error while submitting project request.';
      els.submitError.style.display = 'block';
    } finally {
      els.btnSubmit.disabled = false;
    }
  });

  els.btnLastReceipt.addEventListener('click', openReceiptModal);
  document.getElementById('btn-close-receipt').addEventListener('click', closeReceiptModal);
  document.getElementById('btn-done-receipt').addEventListener('click', closeReceiptModal);
  document.getElementById('btn-copies-dec').addEventListener('click', () => { receiptCopies = Math.max(1, receiptCopies - 1); renderReceiptSheets(); });
  document.getElementById('btn-copies-inc').addEventListener('click', () => { receiptCopies = Math.min(10, receiptCopies + 1); renderReceiptSheets(); });
  document.getElementById('btn-copy-ref').addEventListener('click', () => {
    if (lastReceiptRecord?.referenceId && navigator.clipboard) navigator.clipboard.writeText(lastReceiptRecord.referenceId);
  });
  document.getElementById('btn-download-receipt').addEventListener('click', () => {
    if (!lastReceiptRecord) return;
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeText(lastReceiptRecord.referenceId)}</title></head><body style="font-family:sans-serif;padding:32px;">${els.receiptContainer.innerHTML}</body></html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${lastReceiptRecord.referenceId}-receipt.html`;
    a.click();
    URL.revokeObjectURL(url);
  });
  document.getElementById('btn-print-receipt').addEventListener('click', () => {
    document.body.classList.add('printing-receipt');
    window.print();
    window.setTimeout(() => document.body.classList.remove('printing-receipt'), 500);
  });

  const modeTabs = document.querySelectorAll('[data-mode-tab]');
  const viewScope = document.getElementById('view-scope');
  const viewTrack = document.getElementById('view-track');
  function switchMode(target) {
    modeTabs.forEach((t) => {
      const active = t.getAttribute('data-mode-tab') === target;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    viewScope.style.display = target === 'scope' ? 'grid' : 'none';
    viewTrack.style.display = target === 'track' ? 'block' : 'none';
  }
  modeTabs.forEach((t) => t.addEventListener('click', () => switchMode(t.getAttribute('data-mode-tab'))));

  document.getElementById('btn-track-from-receipt').addEventListener('click', () => {
    closeReceiptModal();
    switchMode('track');
    if (lastReceiptRecord?.referenceId) {
      document.getElementById('track-ref-input').value = lastReceiptRecord.referenceId;
      document.getElementById('track-form').dispatchEvent(new Event('submit'));
    }
  });

  document.getElementById('track-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const refId = document.getElementById('track-ref-input').value.trim().toUpperCase();
    const out = document.getElementById('track-result');
    out.textContent = 'Checking live request status...';
    try {
      const tokenParam = window.__rvitTrackToken ? `&token=${encodeURIComponent(window.__rvitTrackToken)}` : '';
      const res = await fetch(`api/submit.php?referenceId=${encodeURIComponent(refId)}${tokenParam}`);
      const json = await res.json();
      if (!res.ok || !json.ok) {
        out.innerHTML = `<div class="form-feedback is-error">${escapeText(json.error || 'Not found.')}</div>`;
        return;
      }
      const ap = json.activeProject || null;
      const apHtml = ap
        ? `<div style="margin-top:14px;border-top:1px solid #e2e8f0;padding-top:12px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;flex-wrap:wrap;">
              <strong style="font-size:0.88rem;">Active Delivery Workspace &middot; ${escapeText(ap.project_code)}</strong>
              <span class="status-badge status-ready">${escapeText(ap.progress_percent || 0)}% Complete (${escapeText(String(ap.status || '').replace(/_/g, ' '))})</span>
            </div>
            <div style="height:8px;background:#e2e8f0;border-radius:999px;overflow:hidden;margin-bottom:10px;">
              <div style="height:100%;width:${Math.max(0, Math.min(100, Number(ap.progress_percent || 0)))}%;background:#2563eb;"></div>
            </div>
            ${Array.isArray(ap.milestones) && ap.milestones.length > 0 ? `
              <strong style="font-size:0.8rem;display:block;margin-bottom:6px;color:#475569;">Delivery Milestones</strong>
              ${ap.milestones.map((ms) => `
                <div style="display:flex;justify-content:space-between;gap:8px;padding:6px 8px;border-radius:6px;background:#f8fafc;margin-bottom:4px;font-size:0.83rem;">
                  <span>${ms.status === 'completed' ? '&#10003;' : '&bull;'} <strong>${escapeText(ms.title)}</strong></span>
                  <span style="color:#475569;">${escapeText(String(ms.status || '').replace(/_/g, ' '))}${ms.due_date ? ' &middot; ' + escapeText(ms.due_date) : ''}</span>
                </div>
              `).join('')}
            ` : ''}
            ${Array.isArray(ap.clientUpdates) && ap.clientUpdates.length > 0 ? `
              <strong style="font-size:0.8rem;display:block;margin:10px 0 6px;color:#475569;">Delivery Updates</strong>
              ${ap.clientUpdates.map((u) => `
                <div style="padding:7px 9px;border-radius:6px;background:#eff6ff;margin-bottom:5px;font-size:0.83rem;">
                  <div>${escapeText(u.update_text)}</div>
                  <div style="font-size:0.75rem;color:#64748b;margin-top:2px;">${escapeText(u.author_name || 'RVITians Team')} &middot; ${escapeText(u.created_at || '')}</div>
                </div>
              `).join('')}
            ` : ''}
            ${Array.isArray(ap.clientFiles) && ap.clientFiles.length > 0 ? `
              <strong style="font-size:0.8rem;display:block;margin:10px 0 6px;color:#475569;">Shared Deliverables</strong>
              ${ap.clientFiles.map((f) => `
                <div style="padding:6px 8px;border-radius:6px;background:#f8fafc;margin-bottom:4px;font-size:0.82rem;display:flex;justify-content:space-between;">
                  <span>${escapeText(f.original_name)}</span>
                  <span style="color:#64748b;">${escapeText(f.created_at || '')}</span>
                </div>
              `).join('')}
            ` : ''}
          </div>`
        : '';

      const msgsHtml = Array.isArray(json.messages) && json.messages.length > 0
        ? `<div style="margin-top:14px;border-top:1px solid #e2e8f0;padding-top:12px;">
            <strong style="font-size:0.85rem;display:block;margin-bottom:8px;">Communication Thread</strong>
            ${json.messages.map((m) => `<div style="padding:8px 10px;border-radius:8px;background:#f8fafc;margin-bottom:6px;font-size:0.85rem;"><strong>${escapeText(m.authorName)}:</strong> ${escapeText(m.content)}</div>`).join('')}
            ${window.__rvitTrackToken ? `<form id="client-followup-form" style="display:flex;gap:8px;margin-top:10px;">
              <input id="client-followup-input" type="text" placeholder="Reply to RVITians developer pod..." required style="flex:1;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;">
              <button type="submit" class="btn btn-primary">Send Reply</button>
            </form>` : ''}
           </div>`
        : '';

      out.innerHTML = `
        <div class="rvit-receipt-sheet">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <strong style="font-family:var(--font-mono);font-size:1.05rem;">${escapeText(json.referenceId)}</strong>
            <span class="status-badge status-confirmed">${escapeText(json.status)}</span>
          </div>
          <p class="body-prose" style="margin-bottom:6px;"><strong>Client:</strong> ${escapeText(json.clientName)} (${escapeText(json.organization || 'Individual')})</p>
          <p class="body-prose" style="margin-bottom:6px;"><strong>Type:</strong> ${escapeText(json.projectType || 'Custom Software')}</p>
          <p class="body-prose" style="margin:0;"><strong>Goal:</strong> ${escapeText(json.projectGoal)}</p>
          ${apHtml}
          ${msgsHtml}
        </div>
      `;

      const followForm = document.getElementById('client-followup-form');
      followForm?.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const content = document.getElementById('client-followup-input').value.trim();
        if (!content) return;
        const postRes = await fetch('api/request.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-rvit-token': window.__rvitTrackToken },
          body: JSON.stringify({ referenceId: json.referenceId, content, authorName: json.clientName }),
        });
        if (postRes.ok) {
          document.getElementById('track-form').dispatchEvent(new Event('submit'));
        }
      });
    } catch {
      out.innerHTML = `<div class="form-feedback is-error">Unable to look up request status.</div>`;
    }
  });

  els.btnNew.addEventListener('click', () => {
    draft = emptyDraft();
    lastReceiptRecord = null;
    els.btnLastReceipt.style.display = 'none';
    Array.from(els.stream.querySelectorAll('.chat-msg')).forEach((n) => n.remove());
    renderSuggestions([]);
    renderDraft();
  });

  renderDraft();
});
</script>

<?php require __DIR__ . '/includes/footer.php'; ?>
