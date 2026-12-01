/* RVITians Command Center — Website CMS, Social Media & Talksy AI Control Center */
(function (CC) {
  const { esc, apiGet, apiPost, uploadFile, toast, formatDate, stateTag, openModal, closeModal } = CC;

  function setView(html) {
    document.getElementById('cc-viewport').innerHTML = html;
  }

  function statusOptionsHtml(current, allowOpenOnly = false) {
    if (allowOpenOnly) {
      return `
        <option value="open" ${(current || 'open') === 'open' ? 'selected' : ''}>Open (Live)</option>
        <option value="paused" ${current === 'paused' ? 'selected' : ''}>Paused</option>
        <option value="closed" ${current === 'closed' ? 'selected' : ''}>Closed</option>
      `;
    }
    const val = current || 'published';
    return `
      <option value="published" ${val === 'published' ? 'selected' : ''}>Published (Live)</option>
      <option value="draft" ${val === 'draft' ? 'selected' : ''}>Draft</option>
      <option value="unpublished" ${val === 'unpublished' ? 'selected' : ''}>Unpublished</option>
      <option value="archived" ${val === 'archived' ? 'selected' : ''}>Archived</option>
    `;
  }

  function attributionHtml(item) {
    const who = item.updated_by_name ? esc(item.updated_by_name) : 'System';
    const when = item.updated_at ? esc(formatDate(item.updated_at)) : '—';
    return `<div class="cc-meta-line">${who}</div><div class="cc-meta-line tabular">${when}</div>`;
  }

  // =========================================================================
  // 1. OPEN CAREER POSITIONS CMS
  // =========================================================================
  CC.views.positions = async function renderPositions() {
    const res = await apiGet('positions');
    const items = res.items || [];

    setView(`
      <div class="cc-view-head">
        <div>
          <h1 class="cc-view-title">Open Career Positions</h1>
          <p class="cc-view-sub">Publish, pause, or close engineering roles shown live on the RVITians Careers page.</p>
        </div>
        <button type="button" class="cc-btn cc-btn-primary" id="btn-add-pos">+ New Position</button>
      </div>
      <div class="cc-panel">
        <div class="cc-table-wrap">
          ${items.length === 0
            ? '<div class="cc-empty"><strong>No open positions</strong>Click "+ New Position" to publish your first role.</div>'
            : `<table class="cc-table">
                <thead><tr><th>Role Title</th><th>Department</th><th>Type &amp; Model</th><th class="num">Applicants</th><th>Last Updated</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  ${items.map((p) => `
                    <tr style="cursor:default;">
                      <td><strong>${esc(p.title)}</strong><div class="cc-meta-line">${esc(p.experience_level)}</div></td>
                      <td>${esc(p.department)}</td>
                      <td class="cc-meta-line">${esc(p.employment_type || 'Full-Time')} &middot; ${esc(p.work_model)}<br>${esc(p.location)}</td>
                      <td class="num">${esc(p.applicants_count || 0)}</td>
                      <td>${attributionHtml(p)}</td>
                      <td>${stateTag(p.status)}</td>
                      <td>
                        <div class="cc-actions-row">
                          <button type="button" class="cc-btn cc-btn-sm" data-edit-pos="${p.id}">Edit</button>
                          <button type="button" class="cc-btn cc-btn-sm cc-btn-danger" data-del-pos="${p.id}">Delete</button>
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>`}
        </div>
      </div>
    `);

    const openPosModal = (pos = null) => {
      openModal(pos ? `Edit Position: ${pos.title}` : 'Add Career Position', `
        <form id="form-pos">
          <input type="hidden" name="id" value="${pos ? pos.id : 0}">
          <div class="cc-form-grid">
            <div class="cc-field"><label>Role Title *</label><input name="title" class="cc-input" value="${esc(pos?.title || '')}" required></div>
            <div class="cc-field"><label>Department</label><input name="department" class="cc-input" value="${esc(pos?.department || 'Engineering')}"></div>
            <div class="cc-field">
              <label>Employment Type</label>
              <input name="employment_type" list="cc-emp-types" class="cc-input" value="${esc(pos?.employment_type || 'Full-Time')}">
              <datalist id="cc-emp-types">
                <option value="Full-Time"></option>
                <option value="Part-Time"></option>
                <option value="Contract"></option>
                <option value="Internship"></option>
              </datalist>
            </div>
            <div class="cc-field"><label>Work Model</label><input name="work_model" class="cc-input" value="${esc(pos?.work_model || 'Hybrid & Remote')}"></div>
            <div class="cc-field"><label>Location</label><input name="location" class="cc-input" value="${esc(pos?.location || 'Hyderabad / Remote')}"></div>
            <div class="cc-field"><label>Experience Level</label><input name="experience_level" class="cc-input" value="${esc(pos?.experience_level || '1-4 Years')}"></div>
            <div class="cc-field">
              <label>Status</label>
              <select name="status" class="cc-select">${statusOptionsHtml(pos?.status, true)}</select>
            </div>
            <div class="cc-field"><label>Sort Order</label><input name="sort_order" type="number" class="cc-input" value="${esc(pos?.sort_order ?? items.length + 1)}"></div>
          </div>
          <div class="cc-field"><label>Role Description *</label><textarea name="description" rows="3" class="cc-textarea" required>${esc(pos?.description || '')}</textarea></div>
          <div class="cc-field"><label>Requirements (one per line)</label><textarea name="requirements_text" rows="3" class="cc-textarea">${esc((pos?.requirements || []).join('\n'))}</textarea></div>
          <div class="cc-modal-foot" style="padding:12px 0 0;">
            <button type="button" class="cc-btn" id="pos-cancel">Cancel</button>
            <button type="submit" class="cc-btn cc-btn-primary">Save Position</button>
          </div>
        </form>
      `);
      document.getElementById('pos-cancel').addEventListener('click', closeModal);
      document.getElementById('form-pos').addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = Object.fromEntries(new FormData(e.target).entries());
        if (payload.status === 'open' && (!pos || pos.status !== 'open')) {
          if (!window.confirm('Publish this career position live on the RVITians Careers page?')) return;
        }
        payload.action = 'save';
        await apiPost('positions', payload);
        closeModal();
        toast('Career position saved.');
        CC.views.positions();
      });
    };

    document.getElementById('btn-add-pos').addEventListener('click', () => openPosModal(null));
    document.querySelectorAll('[data-edit-pos]').forEach((b) => {
      b.addEventListener('click', () => openPosModal(items.find((x) => Number(x.id) === Number(b.getAttribute('data-edit-pos')))));
    });
    document.querySelectorAll('[data-del-pos]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!window.confirm('Delete this career position?')) return;
        await apiPost('positions', { action: 'delete', id: Number(b.getAttribute('data-del-pos')) });
        toast('Position deleted.');
        CC.views.positions();
      });
    });
  };

  // =========================================================================
  // 2. PORTFOLIO PROJECTS CMS
  // =========================================================================
  CC.views.portfolio = async function renderPortfolio() {
    const res = await apiGet('portfolio');
    const items = res.items || [];

    setView(`
      <div class="cc-view-head">
        <div>
          <h1 class="cc-view-title">Portfolio Projects CMS</h1>
          <p class="cc-view-sub">Manage live delivered projects, SEO metadata, GitHub/live URLs, and publishing workflow.</p>
        </div>
        <button type="button" class="cc-btn cc-btn-primary" id="btn-add-port">+ Add Portfolio Project</button>
      </div>
      <div class="cc-panel">
        <div class="cc-table-wrap">
          ${items.length === 0
            ? '<div class="cc-empty"><strong>No portfolio items yet</strong>Add a project to showcase on the homepage.</div>'
            : `<table class="cc-table">
                <thead><tr><th>Order</th><th>Project</th><th>Category</th><th>Stack</th><th>Last Updated</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  ${items.map((p) => `
                    <tr style="cursor:default;">
                      <td class="tabular">${esc(p.sort_order)}</td>
                      <td>
                        <strong>${esc(p.title)}</strong>
                        <div class="cc-meta-line">${esc(p.classification)} &middot; /project.php?slug=${esc(p.slug)}</div>
                      </td>
                      <td>${esc(p.category)}</td>
                      <td class="cc-meta-line">${esc((p.stack || []).join(', '))}</td>
                      <td>${attributionHtml(p)}</td>
                      <td>${stateTag(p.status)}</td>
                      <td>
                        <div class="cc-actions-row">
                          <a href="../project.php?slug=${encodeURIComponent(p.slug || '')}" target="_blank" rel="noopener" class="cc-btn cc-btn-sm">View</a>
                          <button type="button" class="cc-btn cc-btn-sm" data-edit-port="${p.id}">Edit</button>
                          <button type="button" class="cc-btn cc-btn-sm cc-btn-danger" data-del-port="${p.id}">Delete</button>
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>`}
        </div>
      </div>
    `);

    const openPortModal = (p = null) => {
      openModal(p ? `Edit Portfolio: ${p.title}` : 'Add Portfolio Project', `
        <form id="form-port">
          <input type="hidden" name="id" value="${p ? p.id : 0}">
          <div class="cc-form-grid">
            <div class="cc-field"><label>Project Title *</label><input name="title" class="cc-input" value="${esc(p?.title || '')}" required></div>
            <div class="cc-field"><label>URL Slug</label><input name="slug" class="cc-input" value="${esc(p?.slug || '')}" placeholder="auto-generated-from-title"></div>
            <div class="cc-field"><label>Classification</label><input name="classification" class="cc-input" value="${esc(p?.classification || 'Delivered Real Project')}"></div>
            <div class="cc-field"><label>Category</label><input name="category" class="cc-input" value="${esc(p?.category || 'Web Applications')}"></div>
            <div class="cc-field"><label>Endpoint / System Tag</label><input name="endpoint" class="cc-input" value="${esc(p?.endpoint || '')}"></div>
            <div class="cc-field"><label>Sort Order</label><input name="sort_order" type="number" class="cc-input" value="${esc(p?.sort_order ?? items.length + 1)}"></div>
            <div class="cc-field">
              <label>Publishing Workflow State</label>
              <select name="status" class="cc-select">${statusOptionsHtml(p?.status || 'draft')}</select>
            </div>
            <div class="cc-field"><label>Live URL (optional)</label><input name="live_url" class="cc-input" value="${esc(p?.live_url || '')}" placeholder="https://..."></div>
            <div class="cc-field"><label>GitHub Repository URL (optional)</label><input name="github_url" class="cc-input" value="${esc(p?.github_url || '')}" placeholder="https://github.com/..."></div>
            <div class="cc-field">
              <label>Visibility Option</label>
              <label class="cc-check-row" style="padding-top:7px;"><input type="checkbox" name="is_featured" ${(!p || p.is_featured) ? 'checked' : ''}> Feature on Home Showcase</label>
            </div>
          </div>

          <div class="cc-field">
            <label>Thumbnail Image Path or Upload</label>
            <div style="display:flex; gap:8px;">
              <input id="port-img-url" name="image_url" class="cc-input" value="${esc(p?.image_url || 'assets/images/hero_saas_enterprise.jpg')}">
              <label class="cc-btn">Upload Image<input id="port-img-file" type="file" accept="image/*" style="display:none;"></label>
            </div>
          </div>
          <div class="cc-field"><label>Short Description *</label><textarea name="short_description" rows="2" class="cc-textarea" required>${esc(p?.short_description || '')}</textarea></div>
          <div class="cc-field"><label>Full Case Study Overview</label><textarea name="full_description" rows="3" class="cc-textarea">${esc(p?.full_description || '')}</textarea></div>
          <div class="cc-field"><label>Highlights (one per line)</label><textarea name="highlights_text" rows="3" class="cc-textarea">${esc((p?.highlights || []).join('\n'))}</textarea></div>
          <div class="cc-field"><label>Tech Stack (comma-separated)</label><input name="stack_text" class="cc-input" value="${esc((p?.stack || []).join(', '))}"></div>

          <div class="cc-form-grid">
            <div class="cc-field"><label>SEO Meta Title (optional)</label><input name="seo_title" class="cc-input" value="${esc(p?.seo_title || '')}" placeholder="Defaults to Project Title | RVITians Portfolio"></div>
            <div class="cc-field"><label>SEO Meta Description (optional)</label><input name="seo_description" class="cc-input" value="${esc(p?.seo_description || '')}" placeholder="Defaults to Short Description"></div>
          </div>

          <div id="port-preview-box" style="display:none; border:1px solid var(--cc-border); border-radius:var(--cc-radius); padding:14px; background:var(--cc-bg-subtle); margin-bottom:12px;"></div>

          <div class="cc-modal-foot" style="padding:12px 0 0; justify-content:space-between;">
            <button type="button" class="cc-btn" id="port-preview-btn">Toggle Live Preview</button>
            <div style="display:flex; gap:8px;">
              <button type="button" class="cc-btn" id="port-cancel">Cancel</button>
              <button type="submit" class="cc-btn cc-btn-primary">Save Project</button>
            </div>
          </div>
        </form>
      `);
      document.getElementById('port-cancel').addEventListener('click', closeModal);
      document.getElementById('port-preview-btn').addEventListener('click', () => {
        const box = document.getElementById('port-preview-box');
        if (box.style.display === 'block') {
          box.style.display = 'none';
          return;
        }
        const fd = Object.fromEntries(new FormData(document.getElementById('form-port')).entries());
        const stackTags = String(fd.stack_text || '').split(',').map((s) => s.trim()).filter(Boolean);
        box.innerHTML = `
          <div class="cc-meta-line" style="margin-bottom:6px;">LIVE PREVIEW &middot; ${stateTag(fd.status)}</div>
          <strong style="font-size:15px;">${esc(fd.title || 'Untitled Project')}</strong>
          <div class="cc-meta-line">${esc(fd.classification || '')} &middot; ${esc(fd.category || '')}</div>
          <p style="margin:8px 0; font-size:13px;">${esc(fd.short_description || '')}</p>
          <div style="font-size:11.5px; color:var(--cc-text-secondary);">SEO: <strong>${esc(fd.seo_title || (fd.title + ' | RVITians Portfolio'))}</strong> &mdash; ${esc(fd.seo_description || fd.short_description || '')}</div>
          ${stackTags.length ? `<div style="margin-top:6px; font-size:11.5px;">Stack: ${stackTags.map((t) => `<span class="cc-state cc-state-neutral">${esc(t)}</span>`).join(' ')}</div>` : ''}
        `;
        box.style.display = 'block';
      });
      document.getElementById('port-img-file').addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          const up = await uploadFile(file, 'portfolio');
          document.getElementById('port-img-url').value = up.imageUrl;
          toast('Portfolio image uploaded.');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
      document.getElementById('form-port').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formEl = e.target;
        const payload = Object.fromEntries(new FormData(formEl).entries());
        payload.is_featured = formEl.querySelector('[name="is_featured"]').checked ? 1 : 0;
        if (payload.status === 'published' && (!p || p.status !== 'published')) {
          if (!window.confirm('Publish this portfolio case study live on RVITians?')) return;
        }
        payload.action = 'save';
        await apiPost('portfolio', payload);
        closeModal();
        toast('Portfolio project saved.');
        CC.views.portfolio();
      });
    };

    document.getElementById('btn-add-port').addEventListener('click', () => openPortModal(null));
    document.querySelectorAll('[data-edit-port]').forEach((b) => {
      b.addEventListener('click', () => openPortModal(items.find((x) => Number(x.id) === Number(b.getAttribute('data-edit-port')))));
    });
    document.querySelectorAll('[data-del-port]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!window.confirm('Delete this portfolio item?')) return;
        await apiPost('portfolio', { action: 'delete', id: Number(b.getAttribute('data-del-port')) });
        toast('Portfolio item deleted.');
        CC.views.portfolio();
      });
    });
  };

  // =========================================================================
  // 3. SERVICES CMS
  // =========================================================================
  CC.views.services = async function renderServices() {
    const res = await apiGet('services');
    const items = res.items || [];

    setView(`
      <div class="cc-view-head">
        <div>
          <h1 class="cc-view-title">Services CMS</h1>
          <p class="cc-view-sub">Add, reorder, customize CTAs, edit, or unpublish engineering services displayed live across the website.</p>
        </div>
        <button type="button" class="cc-btn cc-btn-primary" id="btn-add-svc">+ Add Service</button>
      </div>
      <div class="cc-panel">
        <div class="cc-table-wrap">
          <table class="cc-table">
            <thead><tr><th>No.</th><th>Service Title</th><th>Summary &amp; CTA</th><th>Last Updated</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${items.map((s) => `
                <tr style="cursor:default;">
                  <td class="tabular">${esc(s.service_number)}</td>
                  <td><strong>${esc(s.title)}</strong></td>
                  <td class="cc-meta-line">${esc(s.summary)}<div style="margin-top:3px;">CTA: <strong>${esc(s.cta_text || 'Discuss Service')}</strong> &rarr; ${esc(s.cta_url || 'chat.php')}</div></td>
                  <td>${attributionHtml(s)}</td>
                  <td>${stateTag(s.status)}</td>
                  <td>
                    <div class="cc-actions-row">
                      <button type="button" class="cc-btn cc-btn-sm" data-edit-svc="${s.id}">Edit</button>
                      <button type="button" class="cc-btn cc-btn-sm cc-btn-danger" data-del-svc="${s.id}">Delete</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `);

    const openSvcModal = (s = null) => {
      openModal(s ? `Edit Service: ${s.title}` : 'Add Service', `
        <form id="form-svc">
          <input type="hidden" name="id" value="${s ? s.id : 0}">
          <div class="cc-form-grid">
            <div class="cc-field"><label>Number (e.g. 01)</label><input name="service_number" class="cc-input" value="${esc(s?.service_number || String(items.length + 1).padStart(2, '0'))}"></div>
            <div class="cc-field"><label>Sort Order</label><input name="sort_order" type="number" class="cc-input" value="${esc(s?.sort_order ?? items.length + 1)}"></div>
            <div class="cc-field"><label>Title *</label><input name="title" class="cc-input" value="${esc(s?.title || '')}" required></div>
            <div class="cc-field">
              <label>Publishing State</label>
              <select name="status" class="cc-select">${statusOptionsHtml(s?.status || 'draft')}</select>
            </div>
            <div class="cc-field"><label>CTA Label</label><input name="cta_text" class="cc-input" value="${esc(s?.cta_text || 'Scope With Talksy AI')}" placeholder="Scope With Talksy AI"></div>
            <div class="cc-field"><label>CTA Destination URL</label><input name="cta_url" class="cc-input" value="${esc(s?.cta_url || 'chat.php')}" placeholder="chat.php"></div>
          </div>
          <div class="cc-field"><label>Summary *</label><textarea name="summary" rows="3" class="cc-textarea" required>${esc(s?.summary || '')}</textarea></div>
          <div class="cc-field"><label>Detailed Description</label><textarea name="details" rows="3" class="cc-textarea">${esc(s?.details || '')}</textarea></div>
          <div id="svc-preview-box" style="display:none; border:1px solid var(--cc-border); border-radius:var(--cc-radius); padding:14px; background:var(--cc-bg-subtle); margin-bottom:12px;"></div>
          <div class="cc-modal-foot" style="padding:12px 0 0; justify-content:space-between;">
            <button type="button" class="cc-btn" id="svc-preview-btn">Toggle Live Preview</button>
            <div style="display:flex; gap:8px;">
              <button type="button" class="cc-btn" id="svc-cancel">Cancel</button>
              <button type="submit" class="cc-btn cc-btn-primary">Save Service</button>
            </div>
          </div>
        </form>
      `);
      document.getElementById('svc-cancel').addEventListener('click', closeModal);
      document.getElementById('svc-preview-btn').addEventListener('click', () => {
        const box = document.getElementById('svc-preview-box');
        if (box.style.display === 'block') {
          box.style.display = 'none';
          return;
        }
        const fd = Object.fromEntries(new FormData(document.getElementById('form-svc')).entries());
        box.innerHTML = `
          <div class="cc-meta-line">${esc(fd.service_number || '01')} &middot; ${stateTag(fd.status)}</div>
          <strong style="font-size:15px;">${esc(fd.title || 'Service Title')}</strong>
          <p style="margin:6px 0 10px; font-size:13px;">${esc(fd.summary || '')}</p>
          <span style="color:var(--cc-accent); font-weight:600; font-size:13px;">${esc(fd.cta_text || 'Scope With Talksy AI')} &rarr; (${esc(fd.cta_url || 'chat.php')})</span>
        `;
        box.style.display = 'block';
      });
      document.getElementById('form-svc').addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = Object.fromEntries(new FormData(e.target).entries());
        if (payload.status === 'published' && (!s || s.status !== 'published')) {
          if (!window.confirm('Publish this service live on the RVITians homepage?')) return;
        }
        payload.action = 'save';
        await apiPost('services', payload);
        closeModal();
        toast('Service saved.');
        CC.views.services();
      });
    };

    document.getElementById('btn-add-svc').addEventListener('click', () => openSvcModal(null));
    document.querySelectorAll('[data-edit-svc]').forEach((b) => {
      b.addEventListener('click', () => openSvcModal(items.find((x) => Number(x.id) === Number(b.getAttribute('data-edit-svc')))));
    });
    document.querySelectorAll('[data-del-svc]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!window.confirm('Delete this service?')) return;
        await apiPost('services', { action: 'delete', id: Number(b.getAttribute('data-del-svc')) });
        toast('Service deleted.');
        CC.views.services();
      });
    });
  };

  // =========================================================================
  // 4. FAQs CMS
  // =========================================================================
  CC.views.faqs = async function renderFaqs() {
    const res = await apiGet('faqs');
    const items = res.items || [];

    setView(`
      <div class="cc-view-head">
        <div>
          <h1 class="cc-view-title">Frequently Asked Questions</h1>
          <p class="cc-view-sub">Publish and organize FAQs rendered live on the RVITians homepage.</p>
        </div>
        <button type="button" class="cc-btn cc-btn-primary" id="btn-add-faq">+ Add FAQ</button>
      </div>
      <div class="cc-panel">
        <div class="cc-table-wrap">
          <table class="cc-table">
            <thead><tr><th>Order</th><th>Question</th><th>Category</th><th>Last Updated</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${items.map((f) => `
                <tr style="cursor:default;">
                  <td class="tabular">${esc(f.sort_order)}</td>
                  <td><strong>${esc(f.question)}</strong><div class="cc-meta-line">${esc(String(f.answer || '').slice(0, 110))}...</div></td>
                  <td>${esc(f.category)}</td>
                  <td>${attributionHtml(f)}</td>
                  <td>${stateTag(f.status)}</td>
                  <td>
                    <div class="cc-actions-row">
                      <button type="button" class="cc-btn cc-btn-sm" data-edit-faq="${f.id}">Edit</button>
                      <button type="button" class="cc-btn cc-btn-sm cc-btn-danger" data-del-faq="${f.id}">Delete</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `);

    const openFaqModal = (f = null) => {
      openModal(f ? 'Edit FAQ' : 'Add FAQ', `
        <form id="form-faq">
          <input type="hidden" name="id" value="${f ? f.id : 0}">
          <div class="cc-field"><label>Question *</label><input name="question" class="cc-input" value="${esc(f?.question || '')}" required></div>
          <div class="cc-form-grid">
            <div class="cc-field"><label>Category</label><input name="category" class="cc-input" value="${esc(f?.category || 'General')}"></div>
            <div class="cc-field"><label>Sort Order</label><input name="sort_order" type="number" class="cc-input" value="${esc(f?.sort_order ?? items.length + 1)}"></div>
          </div>
          <div class="cc-field">
            <label>Publishing State</label>
            <select name="status" class="cc-select">${statusOptionsHtml(f?.status || 'draft')}</select>
          </div>
          <div class="cc-field"><label>Answer *</label><textarea name="answer" rows="4" class="cc-textarea" required>${esc(f?.answer || '')}</textarea></div>
          <div id="faq-preview-box" style="display:none; border:1px solid var(--cc-border); border-radius:var(--cc-radius); padding:14px; background:var(--cc-bg-subtle); margin-bottom:12px;"></div>
          <div class="cc-modal-foot" style="padding:12px 0 0; justify-content:space-between;">
            <button type="button" class="cc-btn" id="faq-preview-btn">Toggle Preview</button>
            <div style="display:flex; gap:8px;">
              <button type="button" class="cc-btn" id="faq-cancel">Cancel</button>
              <button type="submit" class="cc-btn cc-btn-primary">Save FAQ</button>
            </div>
          </div>
        </form>
      `);
      document.getElementById('faq-cancel').addEventListener('click', closeModal);
      document.getElementById('faq-preview-btn').addEventListener('click', () => {
        const box = document.getElementById('faq-preview-box');
        if (box.style.display === 'block') {
          box.style.display = 'none';
          return;
        }
        const fd = Object.fromEntries(new FormData(document.getElementById('form-faq')).entries());
        box.innerHTML = `
          <div class="cc-meta-line" style="margin-bottom:6px;">${esc(fd.category || 'General')} &middot; ${stateTag(fd.status)}</div>
          <details open>
            <summary style="font-weight:600; cursor:pointer;">${esc(fd.question || 'FAQ Question')}</summary>
            <p style="margin:8px 0 0; font-size:13px;">${esc(fd.answer || '')}</p>
          </details>
        `;
        box.style.display = 'block';
      });
      document.getElementById('form-faq').addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = Object.fromEntries(new FormData(e.target).entries());
        if (payload.status === 'published' && (!f || f.status !== 'published')) {
          if (!window.confirm('Publish this FAQ live on the RVITians homepage?')) return;
        }
        payload.action = 'save';
        await apiPost('faqs', payload);
        closeModal();
        toast('FAQ saved.');
        CC.views.faqs();
      });
    };

    document.getElementById('btn-add-faq').addEventListener('click', () => openFaqModal(null));
    document.querySelectorAll('[data-edit-faq]').forEach((b) => {
      b.addEventListener('click', () => openFaqModal(items.find((x) => Number(x.id) === Number(b.getAttribute('data-edit-faq')))));
    });
    document.querySelectorAll('[data-del-faq]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!window.confirm('Delete this FAQ?')) return;
        await apiPost('faqs', { action: 'delete', id: Number(b.getAttribute('data-del-faq')) });
        toast('FAQ deleted.');
        CC.views.faqs();
      });
    });
  };

  // =========================================================================
  // 5. COMPANY INFORMATION & BRAND ASSETS
  // =========================================================================
  CC.views.company = async function renderCompany() {
    const res = await apiGet('company');
    const s = res.settings || {};

    setView(`
      <div class="cc-view-head">
        <div>
          <h1 class="cc-view-title">Company Information &amp; Brand Identity</h1>
          <p class="cc-view-sub">Controls brand logo, favicon, contact details, office address, and footer copyright across the live PHP website.</p>
        </div>
      </div>
      <div class="cc-panel">
        <form id="form-company" class="cc-panel-body">
          <div class="cc-form-grid">
            <div class="cc-field"><label>Company Name</label><input name="company_name" class="cc-input" value="${esc(s.company_name || '')}"></div>
            <div class="cc-field"><label>Primary Website URL</label><input name="website_url" class="cc-input" value="${esc(s.website_url || '')}"></div>
            <div class="cc-field"><label>Business Email</label><input name="email" type="email" class="cc-input" value="${esc(s.email || '')}"></div>
            <div class="cc-field"><label>Phone Number</label><input name="phone" class="cc-input" value="${esc(s.phone || '')}"></div>
            <div class="cc-field"><label>WhatsApp Number</label><input name="whatsapp" class="cc-input" value="${esc(s.whatsapp || '')}"></div>
            <div class="cc-field"><label>Short Location</label><input name="short_office" class="cc-input" value="${esc(s.short_office || '')}"></div>
          </div>

          <div class="cc-form-grid">
            <div class="cc-field">
              <label>Brand Logo URL or Upload</label>
              <div style="display:flex; gap:8px; align-items:center;">
                <input id="cmp-logo-url" name="logo_url" class="cc-input" value="${esc(s.logo_url || '')}" placeholder="Leave blank for RVITians wordmark">
                <label class="cc-btn">Upload<input id="cmp-logo-file" type="file" accept="image/*" style="display:none;"></label>
              </div>
              <div id="cmp-logo-prev" style="margin-top:6px;">
                ${s.logo_url ? `<img src="../${esc(s.logo_url)}" alt="Logo preview" style="max-height:36px; border:1px solid var(--cc-border); border-radius:4px; padding:2px;" onerror="this.style.display='none'">` : ''}
              </div>
            </div>
            <div class="cc-field">
              <label>Favicon URL or Upload</label>
              <div style="display:flex; gap:8px; align-items:center;">
                <input id="cmp-fav-url" name="favicon_url" class="cc-input" value="${esc(s.favicon_url || '')}" placeholder="e.g. api/upload.php?brand_image=...">
                <label class="cc-btn">Upload<input id="cmp-fav-file" type="file" accept="image/*" style="display:none;"></label>
              </div>
              <div id="cmp-fav-prev" style="margin-top:6px;">
                ${s.favicon_url ? `<img src="../${esc(s.favicon_url)}" alt="Favicon preview" style="height:28px; width:28px; object-fit:contain; border:1px solid var(--cc-border); border-radius:4px; padding:2px;" onerror="this.style.display='none'">` : ''}
              </div>
            </div>
          </div>

          <div class="cc-field"><label>Tagline / Acronym Expansion</label><input name="tagline" class="cc-input" value="${esc(s.tagline || '')}"></div>
          <div class="cc-field"><label>Company Description</label><textarea name="description" rows="3" class="cc-textarea">${esc(s.description || '')}</textarea></div>
          <div class="cc-field"><label>Full Office Address</label><input name="office_address" class="cc-input" value="${esc(s.office_address || '')}"></div>
          <div class="cc-field"><label>Footer Copyright Notice</label><input name="footer_copyright" class="cc-input" value="${esc(s.footer_copyright || '')}"></div>
          <button type="submit" class="cc-btn cc-btn-primary">Save Company Information</button>
        </form>
      </div>
    `);

    const bindBrandUpload = (fileId, urlId, prevId) => {
      document.getElementById(fileId).addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          const up = await uploadFile(file, 'brand');
          document.getElementById(urlId).value = up.imageUrl;
          document.getElementById(prevId).innerHTML = `<img src="../${esc(up.imageUrl)}" alt="Uploaded brand preview" style="max-height:36px; border:1px solid var(--cc-border); border-radius:4px; padding:2px;">`;
          toast('Brand asset uploaded. Click Save Company Information to publish.');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    };
    bindBrandUpload('cmp-logo-file', 'cmp-logo-url', 'cmp-logo-prev');
    bindBrandUpload('cmp-fav-file', 'cmp-fav-url', 'cmp-fav-prev');

    document.getElementById('form-company').addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(e.target).entries());
      await apiPost('company', payload);
      toast('Company information saved and published.');
    });
  };

  // =========================================================================
  // 6. FOLLOW US & FOOTER SOCIAL MEDIA
  // =========================================================================
  CC.views.socials = async function renderSocials() {
    const res = await apiGet('socials');
    const items = res.items || [];

    setView(`
      <div class="cc-view-head">
        <div>
          <h1 class="cc-view-title">Follow Us &amp; Footer Socials</h1>
          <p class="cc-view-sub">Customize social channel URLs and pause or resume visibility in the floating Follow Us drawer and website footer.</p>
        </div>
        <button type="button" class="cc-btn cc-btn-primary" id="btn-save-socials">Save Social Channels</button>
      </div>

      <div class="cc-panel">
        <div class="cc-table-wrap">
          <table class="cc-table">
            <thead><tr><th>Platform</th><th>Destination URL</th><th>Status</th><th>Follow Us Drawer</th><th>Footer Icons</th></tr></thead>
            <tbody>
              ${items.map((soc) => `
                <tr style="cursor:default;" data-soc-row="${soc.id}">
                  <td>
                    <input type="text" class="cc-input" data-soc-label value="${esc(soc.label)}" style="max-width:150px;">
                    <div class="cc-meta-line mono">${esc(soc.platform_key)}</div>
                  </td>
                  <td style="min-width:260px;">
                    <input type="url" class="cc-input" data-soc-url value="${esc(soc.url)}" placeholder="https://...">
                  </td>
                  <td>
                    <label class="cc-check-row">
                      <input type="checkbox" data-soc-active ${soc.is_active ? 'checked' : ''}>
                      <span>${soc.is_active ? stateTag('active') : stateTag('paused')}</span>
                    </label>
                  </td>
                  <td>
                    <label class="cc-check-row"><input type="checkbox" data-soc-floating ${soc.show_in_floating ? 'checked' : ''}> Show</label>
                  </td>
                  <td>
                    <label class="cc-check-row"><input type="checkbox" data-soc-footer ${soc.show_in_footer ? 'checked' : ''}> Show</label>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `);

    document.getElementById('btn-save-socials').addEventListener('click', async () => {
      const links = Array.from(document.querySelectorAll('[data-soc-row]')).map((row, idx) => ({
        id: Number(row.getAttribute('data-soc-row')),
        label: row.querySelector('[data-soc-label]').value.trim(),
        url: row.querySelector('[data-soc-url]').value.trim(),
        is_active: row.querySelector('[data-soc-active]').checked,
        show_in_floating: row.querySelector('[data-soc-floating]').checked,
        show_in_footer: row.querySelector('[data-soc-footer]').checked,
        sort_order: idx + 1,
      }));
      await apiPost('socials', { links });
      toast('Social links updated on live site.');
      CC.views.socials();
    });
  };

  // =========================================================================
  // 7. TALKSY AI CONTROL CENTER
  // =========================================================================
  CC.views.talksy = async function renderTalksy() {
    const res = await apiGet('talksy');
    const cfg = res.config || {};
    const stats = cfg.stats || {};
    const canEdit = !!res.canEdit;

    setView(`
      <div class="cc-view-head">
        <div>
          <h1 class="cc-view-title">Talksy AI Control Center</h1>
          <p class="cc-view-sub">Manage Talksy AI availability state, public notice banner, file upload policy, and default delivery phases.</p>
        </div>
        <a href="../chat.php" target="_blank" rel="noopener" class="cc-btn">Open Live Talksy Desk &nearr;</a>
      </div>

      <div class="cc-kpi-grid">
        <div class="cc-kpi-card" style="cursor:default;"><span class="cc-kpi-label">Availability State</span><span class="cc-kpi-val" style="font-size:18px; padding-top:4px;">${stateTag(cfg.availability_status)}</span></div>
        <div class="cc-kpi-card" style="cursor:default;"><span class="cc-kpi-label">Total Scoped Briefs</span><span class="cc-kpi-val">${esc(stats.totalRequests || 0)}</span></div>
        <div class="cc-kpi-card" style="cursor:default;"><span class="cc-kpi-label">Pending Review</span><span class="cc-kpi-val">${esc(stats.pendingReview || 0)}</span></div>
        <div class="cc-kpi-card" style="cursor:default;"><span class="cc-kpi-label">LLM Provider Mode</span><span class="cc-kpi-val" style="font-size:15px; padding-top:6px;">${stats.openrouterConfigured ? 'OpenRouter' : (stats.geminiConfigured ? 'Gemini API' : 'Built-In Engine')}</span></div>
      </div>

      <div class="cc-panel">
        <form id="form-talksy" class="cc-panel-body">
          <div class="cc-form-grid">
            <div class="cc-field">
              <label>Availability Mode</label>
              <select name="availability_status" class="cc-select" ${canEdit ? '' : 'disabled'}>
                <option value="ready" ${cfg.availability_status === 'ready' ? 'selected' : ''}>Ready — Accepting Briefs</option>
                <option value="busy" ${cfg.availability_status === 'busy' ? 'selected' : ''}>Busy — High Queue Notice</option>
                <option value="waitlist" ${cfg.availability_status === 'waitlist' ? 'selected' : ''}>Waitlist — Next Sprint Intake</option>
                <option value="maintenance" ${cfg.availability_status === 'maintenance' ? 'selected' : ''}>Maintenance — Intake Paused</option>
              </select>
            </div>
            <div class="cc-field">
              <label>Max Attachment Size (MB)</label>
              <input name="max_attachment_mb" type="number" min="1" max="25" class="cc-input" value="${esc(cfg.max_attachment_mb || 10)}" ${canEdit ? '' : 'disabled'}>
            </div>
          </div>

          <div class="cc-field"><label>Status Headline</label><input name="status_headline" class="cc-input" value="${esc(cfg.status_headline || '')}" ${canEdit ? '' : 'disabled'}></div>
          <div class="cc-field"><label>Public Status Notice</label><textarea name="status_notice" rows="2" class="cc-textarea" ${canEdit ? '' : 'disabled'}>${esc(cfg.status_notice || '')}</textarea></div>
          <div class="cc-field"><label>Initial Greeting Message</label><textarea name="greeting_message" rows="2" class="cc-textarea" ${canEdit ? '' : 'disabled'}>${esc(cfg.greeting_message || '')}</textarea></div>

          <div class="cc-actions-row" style="margin-bottom:16px;">
            <label class="cc-check-row"><input type="checkbox" name="accept_new_requests" ${cfg.accept_new_requests ? 'checked' : ''} ${canEdit ? '' : 'disabled'}> Accept New Project Requests</label>
            <label class="cc-check-row"><input type="checkbox" name="enable_file_uploads" ${cfg.enable_file_uploads ? 'checked' : ''} ${canEdit ? '' : 'disabled'}> Allow Brief File Uploads</label>
            <label class="cc-check-row"><input type="checkbox" name="require_phone_or_email" ${cfg.require_phone_or_email ? 'checked' : ''} ${canEdit ? '' : 'disabled'}> Require Email or Phone</label>
          </div>

          ${canEdit ? '<button type="submit" class="cc-btn cc-btn-primary">Save Talksy AI Configuration</button>' : '<p class="cc-meta-line">Read-only view for your role.</p>'}
        </form>
      </div>
    `);

    if (canEdit) {
      document.getElementById('form-talksy').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        await apiPost('talksy', {
          availability_status: fd.get('availability_status'),
          max_attachment_mb: Number(fd.get('max_attachment_mb') || 10),
          status_headline: fd.get('status_headline'),
          status_notice: fd.get('status_notice'),
          greeting_message: fd.get('greeting_message'),
          accept_new_requests: fd.get('accept_new_requests') === 'on',
          enable_file_uploads: fd.get('enable_file_uploads') === 'on',
          require_phone_or_email: fd.get('require_phone_or_email') === 'on',
          default_delivery_phases: cfg.default_delivery_phases || [],
        });
        toast('Talksy AI settings published.');
        CC.views.talksy();
      });
    }
  };
})(window.RVIT_CC);
