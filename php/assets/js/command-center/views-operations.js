/* RVITians Command Center — Operations Views (Dashboard, Inquiries CRM, Project Requests, Active Projects, Clients, Careers ATS) */
(function (CC) {
  const { esc, apiGet, apiPost, uploadFile, toast, formatDate, formatBytes, stateTag, openDrawer, closeDrawer, openModal, closeModal, exportUrl, downloadAttachmentUrl, can } = CC;

  function setView(html) {
    document.getElementById('cc-viewport').innerHTML = html;
  }

  // =========================================================================
  // 1. OVERVIEW DASHBOARD
  // =========================================================================
  CC.views.dashboard = async function renderDashboard() {
    const range = CC.state.overviewRange || 'all';
    const res = await apiGet('overview', { range });
    const ov = res.overview;
    CC.state.overview = ov;
    if (typeof CC.refreshBadges === 'function') CC.refreshBadges(ov);

    const k = ov.kpis || {};
    const talksy = ov.talksy || {};
    const trends = ov.inquiryTrends || [];
    const maxTrend = Math.max(1, ...trends.map((t) => Number(t.cnt || 0)));
    const reqBreakdown = ov.requestBreakdown || [];
    const recOverview = ov.recruitmentOverview || [];
    const unreadNotifs = (ov.notifications || []).filter((n) => !Number(n.is_read)).slice(0, 5);

    setView(`
      <div class="cc-view-head">
        <div>
          <h1 class="cc-view-title">Operations Overview</h1>
          <p class="cc-view-sub">Live status across client inquiries, Talksy AI requests, active engineering projects, recruitment, and CMS.</p>
        </div>
        <div class="cc-actions-row">
          <select id="dash-range" class="cc-select" style="width:auto; height:32px;">
            <option value="all" ${range === 'all' ? 'selected' : ''}>All Time</option>
            <option value="7d" ${range === '7d' ? 'selected' : ''}>Last 7 Days</option>
            <option value="30d" ${range === '30d' ? 'selected' : ''}>Last 30 Days</option>
            <option value="90d" ${range === '90d' ? 'selected' : ''}>Last 90 Days</option>
          </select>
          ${can('active_projects.manage') ? '<button type="button" class="cc-btn cc-btn-primary" id="dash-new-project">+ New Active Project</button>' : ''}
          <button type="button" class="cc-btn" id="dash-refresh">Refresh</button>
        </div>
      </div>

      <div class="cc-kpi-grid">
        <button type="button" class="cc-kpi-card" data-jump="inquiries" data-jump-filter='{"status":"all","archived":false}'>
          <span class="cc-kpi-label">Total Inquiries</span>
          <span class="cc-kpi-val">${esc(k.totalInquiries)}</span>
          <span class="cc-kpi-meta">Inbound website leads</span>
        </button>
        <button type="button" class="cc-kpi-card" data-jump="inquiries" data-jump-filter='{"status":"new","archived":false}'>
          <span class="cc-kpi-label">New Inquiries</span>
          <span class="cc-kpi-val" style="color:${Number(k.newInquiries) > 0 ? 'var(--cc-amber)' : 'var(--cc-text)'};">${esc(k.newInquiries)}</span>
          <span class="cc-kpi-meta">Awaiting initial reply</span>
        </button>
        <button type="button" class="cc-kpi-card" data-jump="requests" data-jump-filter='{"status":"pending_review","archived":false}'>
          <span class="cc-kpi-label">Pending Requests</span>
          <span class="cc-kpi-val" style="color:${Number(k.pendingRequests) > 0 ? 'var(--cc-amber)' : 'var(--cc-text)'};">${esc(k.pendingRequests)}</span>
          <span class="cc-kpi-meta">${esc(k.totalRequests)} total Talksy briefs</span>
        </button>
        <button type="button" class="cc-kpi-card" data-jump="requests" data-jump-filter='{"status":"accepted","archived":false}'>
          <span class="cc-kpi-label">Accepted Requests</span>
          <span class="cc-kpi-val" style="color:var(--cc-green);">${esc(k.acceptedRequests)}</span>
          <span class="cc-kpi-meta">Approved &amp; delivery-ready</span>
        </button>
        <button type="button" class="cc-kpi-card" data-jump="active_projects" data-jump-filter='{"status":"all","archived":false}'>
          <span class="cc-kpi-label">Active Projects</span>
          <span class="cc-kpi-val">${esc(k.activeProjects)}</span>
          <span class="cc-kpi-meta">${esc(k.completedProjects)} completed</span>
        </button>
        <button type="button" class="cc-kpi-card" data-jump="careers" data-jump-filter='{"status":"new","archived":false}'>
          <span class="cc-kpi-label">Pending Applications</span>
          <span class="cc-kpi-val">${esc(k.pendingCareers ?? k.newCareers)}</span>
          <span class="cc-kpi-meta">${esc(k.totalCareers)} total &middot; ${esc(k.openPositions)} open roles</span>
        </button>
        <button type="button" class="cc-kpi-card" data-jump="portfolio">
          <span class="cc-kpi-label">Published Portfolio</span>
          <span class="cc-kpi-val">${esc(k.publishedPortfolio)}</span>
          <span class="cc-kpi-meta">Live case studies</span>
        </button>
        <button type="button" class="cc-kpi-card" data-jump="services">
          <span class="cc-kpi-label">Active Services</span>
          <span class="cc-kpi-val">${esc(k.publishedServices)}</span>
          <span class="cc-kpi-meta">Published website offerings</span>
        </button>
        <button type="button" class="cc-kpi-card" data-jump="talksy">
          <span class="cc-kpi-label">Talksy AI &amp; Socials</span>
          <span class="cc-kpi-val" style="font-size:16px; padding-top:4px;">${stateTag(talksy.availability_status || 'ready')}</span>
          <span class="cc-kpi-meta">${esc(k.activeSocials)} active social channels</span>
        </button>
      </div>

      <div class="cc-grid-2">
        <section class="cc-panel">
          <div class="cc-panel-head">
            <h2 class="cc-panel-title">Pending Action Queue (${esc(k.pendingActions || 0)})</h2>
            <button type="button" class="cc-btn cc-btn-sm" data-jump="socials">Manage Socials</button>
          </div>
          <div class="cc-panel-body">
            ${unreadNotifs.length === 0
              ? '<div class="cc-empty" style="padding:18px;"><strong>Queue clear</strong>All unread items have been triaged.</div>'
              : unreadNotifs.map((n) => `
                <div class="cc-breakdown-row">
                  <div style="min-width:0; flex:1;">
                    <strong>${esc(n.title)}</strong>
                    <div class="cc-meta-line">${esc(n.subtitle)} &middot; ${esc(formatDate(n.created_at))}</div>
                  </div>
                  <button type="button" class="cc-btn cc-btn-sm" data-queue-type="${esc(n.entity_type || n.category)}" data-queue-id="${Number(n.entity_id || 0)}">Inspect</button>
                </div>
              `).join('')}
          </div>
        </section>

        <section class="cc-panel">
          <div class="cc-panel-head">
            <h2 class="cc-panel-title">Inquiry Trends (Last 14 Days)</h2>
            <span class="cc-meta-line">${esc(talksy.status_headline || 'Talksy Desk Online')}</span>
          </div>
          <div class="cc-panel-body">
            ${trends.length === 0
              ? '<div class="cc-empty" style="padding:18px;"><strong>No recent inquiry activity</strong>Daily bars render as inquiries arrive.</div>'
              : `<div class="cc-trend-bars">
                  ${trends.map((t) => {
                    const h = Math.max(8, Math.round((Number(t.cnt || 0) / maxTrend) * 72));
                    const lbl = String(t.day || '').slice(5);
                    return `
                      <div class="cc-trend-col" title="${esc(t.day)}: ${esc(t.cnt)} inquiry(s)">
                        <span class="cc-trend-lbl">${esc(t.cnt)}</span>
                        <div class="cc-trend-bar" style="height:${h}px;"></div>
                        <span class="cc-trend-lbl">${esc(lbl)}</span>
                      </div>
                    `;
                  }).join('')}
                </div>`}
          </div>
        </section>
      </div>

      <div class="cc-grid-2">
        <section class="cc-panel">
          <div class="cc-panel-head">
            <h2 class="cc-panel-title">Project Request Breakdown</h2>
            <button type="button" class="cc-btn cc-btn-sm" data-jump="requests">Open Pipeline</button>
          </div>
          <div class="cc-panel-body">
            ${reqBreakdown.length === 0
              ? '<p class="cc-meta-line">No project requests in selected window.</p>'
              : reqBreakdown.map((b) => `
                <div class="cc-breakdown-row">
                  <span>${stateTag(b.status)}</span>
                  <strong class="tabular">${esc(b.cnt)}</strong>
                </div>
              `).join('')}
          </div>
        </section>

        <section class="cc-panel">
          <div class="cc-panel-head">
            <h2 class="cc-panel-title">Recruitment Overview</h2>
            <button type="button" class="cc-btn cc-btn-sm" data-jump="careers">Open ATS</button>
          </div>
          <div class="cc-panel-body">
            ${recOverview.length === 0
              ? '<p class="cc-meta-line">No applications in selected window.</p>'
              : recOverview.map((b) => `
                <div class="cc-breakdown-row">
                  <span>${stateTag(b.status)}</span>
                  <strong class="tabular">${esc(b.cnt)}</strong>
                </div>
              `).join('')}
          </div>
        </section>
      </div>

      <div class="cc-grid-2">
        <section class="cc-panel">
          <div class="cc-panel-head">
            <h2 class="cc-panel-title">Recent Project Requests</h2>
            <button type="button" class="cc-btn cc-btn-sm" data-jump="requests">View All</button>
          </div>
          <div class="cc-table-wrap">
            ${(ov.recentRequests || []).length === 0
              ? '<div class="cc-empty"><strong>No project requests yet</strong>Talksy AI submissions appear here automatically.</div>'
              : `<table class="cc-table">
                  <thead><tr><th>Ref</th><th>Client</th><th>Type</th><th>Status</th></tr></thead>
                  <tbody>
                    ${ov.recentRequests.map((r) => `
                      <tr data-open-request="${r.id}">
                        <td class="tabular">${esc(r.reference_id)}</td>
                        <td><strong>${esc(r.client_name)}</strong><div class="cc-meta-line">${esc(r.organization || 'Individual')}</div></td>
                        <td>${esc(r.project_type || 'Custom Software')}</td>
                        <td>${stateTag(r.status)}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>`}
          </div>
        </section>

        <section class="cc-panel">
          <div class="cc-panel-head">
            <h2 class="cc-panel-title">Recent Contact Inquiries</h2>
            <button type="button" class="cc-btn cc-btn-sm" data-jump="inquiries">View All</button>
          </div>
          <div class="cc-table-wrap">
            ${(ov.recentInquiries || []).length === 0
              ? '<div class="cc-empty"><strong>No contact inquiries yet</strong>Website contact submissions appear here.</div>'
              : `<table class="cc-table">
                  <thead><tr><th>Ref</th><th>Contact</th><th>Service</th><th>Status</th></tr></thead>
                  <tbody>
                    ${ov.recentInquiries.map((r) => `
                      <tr data-open-inquiry="${r.id}">
                        <td class="tabular">${esc(r.reference_id)}</td>
                        <td><strong>${esc(r.full_name)}</strong><div class="cc-meta-line">${esc(r.company_name || 'Individual')}</div></td>
                        <td>${esc(r.service_required)}</td>
                        <td>${stateTag(r.status)}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>`}
          </div>
        </section>
      </div>

      <div class="cc-grid-2">
        <section class="cc-panel">
          <div class="cc-panel-head">
            <h2 class="cc-panel-title">Recent Career Applications</h2>
            <button type="button" class="cc-btn cc-btn-sm" data-jump="careers">View All</button>
          </div>
          <div class="cc-table-wrap">
            ${(ov.recentCareers || []).length === 0
              ? '<div class="cc-empty"><strong>No applications yet</strong>Career page submissions appear here.</div>'
              : `<table class="cc-table">
                  <thead><tr><th>Ref</th><th>Candidate</th><th>Track</th><th>Stage</th></tr></thead>
                  <tbody>
                    ${ov.recentCareers.map((c) => `
                      <tr data-open-career="${c.id}">
                        <td class="tabular">${esc(c.reference_id)}</td>
                        <td><strong>${esc(c.full_name)}</strong></td>
                        <td>${esc(c.track)}</td>
                        <td>${stateTag(c.status)}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>`}
          </div>
        </section>

        <section class="cc-panel">
          <div class="cc-panel-head">
            <h2 class="cc-panel-title">Recent Admin Activity</h2>
            ${can('system.manage') ? '<button type="button" class="cc-btn cc-btn-sm" data-jump="activity_logs">Full Audit Log</button>' : ''}
          </div>
          <div class="cc-table-wrap">
            ${(ov.recentActivity || []).length === 0
              ? '<div class="cc-empty"><strong>No audit events yet</strong>All mutations and sign-ins are logged automatically.</div>'
              : `<table class="cc-table">
                  <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Target</th></tr></thead>
                  <tbody>
                    ${ov.recentActivity.map((a) => `
                      <tr style="cursor:default;">
                        <td class="tabular cc-meta-line">${esc(formatDate(a.created_at))}</td>
                        <td><strong>${esc(a.actor_name)}</strong></td>
                        <td class="mono" style="font-size:12px;">${esc(a.action)}</td>
                        <td class="cc-meta-line">${esc(a.entity_type)} ${a.entity_ref ? '&middot; ' + esc(a.entity_ref) : ''}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>`}
          </div>
        </section>
      </div>
    `);

    document.getElementById('dash-range')?.addEventListener('change', (e) => {
      CC.state.overviewRange = e.target.value;
      CC.views.dashboard();
    });
    document.querySelectorAll('[data-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rawFilter = btn.getAttribute('data-jump-filter');
        let patch = null;
        if (rawFilter) {
          try { patch = JSON.parse(rawFilter); } catch { patch = null; }
        }
        CC.navigate(btn.getAttribute('data-jump'), patch);
      });
    });
    document.querySelectorAll('[data-queue-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const type = btn.getAttribute('data-queue-type');
        const id = Number(btn.getAttribute('data-queue-id'));
        if (type === 'inquiry' && id > 0) openInquiryDrawer(id);
        else if (type === 'project_request' && id > 0) openRequestDrawer(id);
        else if (type === 'career_application' && id > 0) openCareerDrawer(id);
        else if (type === 'active_project' && id > 0) openActiveProjectDrawer(id);
        else if (type === 'security') CC.navigate('activity_logs');
      });
    });
    document.getElementById('dash-refresh')?.addEventListener('click', () => CC.views.dashboard());
    document.getElementById('dash-new-project')?.addEventListener('click', () => openNewActiveProjectModal());
    document.querySelectorAll('[data-open-request]').forEach((tr) => {
      tr.addEventListener('click', () => openRequestDrawer(Number(tr.getAttribute('data-open-request'))));
    });
    document.querySelectorAll('[data-open-inquiry]').forEach((tr) => {
      tr.addEventListener('click', () => openInquiryDrawer(Number(tr.getAttribute('data-open-inquiry'))));
    });
    document.querySelectorAll('[data-open-career]').forEach((tr) => {
      tr.addEventListener('click', () => openCareerDrawer(Number(tr.getAttribute('data-open-career'))));
    });
  };

  // =========================================================================
  // 2. CONTACT INQUIRIES CRM
  // =========================================================================
  CC.views.inquiries = async function renderInquiries() {
    const f = CC.state.filters.inquiries;
    const res = await apiGet('inquiries', f);
    const items = res.items || [];
    const services = res.services || [];
    const total = Number(res.total || items.length);
    const page = Number(res.page || 1);
    const totalPages = Number(res.total_pages || 1);
    const sortArrow = (col) => (f.sort_by === col ? (f.sort_dir === 'ASC' ? '&uarr;' : '&darr;') : '');

    setView(`
      <div class="cc-view-head">
        <div>
          <h1 class="cc-view-title">Contact Inquiries CRM</h1>
          <p class="cc-view-sub">Triage inbound leads, track budget ranges, log internal notes, and convert qualified inquiries into Project Requests.</p>
        </div>
        <div class="cc-actions-row">
          ${can('exports.run') ? `<a class="cc-btn" href="${exportUrl('inquiries')}">Export CSV</a>` : ''}
        </div>
      </div>

      <div class="cc-toolbar">
        <div class="cc-toolbar-left">
          <input id="inq-q" type="search" class="cc-input" placeholder="Search name, email, company, ref..." value="${esc(f.q)}">
          <select id="inq-status" class="cc-select">
            <option value="all" ${f.status === 'all' ? 'selected' : ''}>All Statuses</option>
            <option value="new" ${f.status === 'new' ? 'selected' : ''}>New</option>
            <option value="contacted" ${f.status === 'contacted' ? 'selected' : ''}>Contacted</option>
            <option value="in_proposal" ${f.status === 'in_proposal' ? 'selected' : ''}>In Proposal</option>
            <option value="closed" ${f.status === 'closed' ? 'selected' : ''}>Closed</option>
          </select>
          <select id="inq-priority" class="cc-select">
            <option value="all" ${f.priority === 'all' ? 'selected' : ''}>All Priorities</option>
            <option value="low" ${f.priority === 'low' ? 'selected' : ''}>Low</option>
            <option value="normal" ${f.priority === 'normal' ? 'selected' : ''}>Normal</option>
            <option value="high" ${f.priority === 'high' ? 'selected' : ''}>High</option>
            <option value="urgent" ${f.priority === 'urgent' ? 'selected' : ''}>Urgent</option>
          </select>
          <select id="inq-service" class="cc-select">
            <option value="all" ${f.service === 'all' ? 'selected' : ''}>All Services</option>
            ${services.map((svc) => `<option value="${esc(svc)}" ${f.service === svc ? 'selected' : ''}>${esc(svc)}</option>`).join('')}
          </select>
          <input id="inq-from" type="date" class="cc-input" value="${esc(f.date_from)}" title="From Date">
          <input id="inq-to" type="date" class="cc-input" value="${esc(f.date_to)}" title="To Date">
          <label class="cc-check-row"><input id="inq-archived" type="checkbox" ${f.archived ? 'checked' : ''}> Archived</label>
          <button type="button" id="inq-reset" class="cc-btn cc-btn-sm">Reset</button>
        </div>
        <span class="cc-meta-line tabular">${total} record(s)</span>
      </div>

      <div class="cc-panel">
        <div class="cc-table-wrap">
          ${items.length === 0
            ? '<div class="cc-empty"><strong>No inquiries match these filters</strong>Adjust your filters or wait for website inquiries.</div>'
            : `<table class="cc-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th><button type="button" class="cc-th-sort" data-inq-sort="full_name">Lead ${sortArrow('full_name')}</button></th>
                    <th>Service &amp; Budget</th>
                    <th><button type="button" class="cc-th-sort" data-inq-sort="status">Status ${sortArrow('status')}</button></th>
                    <th><button type="button" class="cc-th-sort" data-inq-sort="priority">Priority ${sortArrow('priority')}</button></th>
                    <th><button type="button" class="cc-th-sort" data-inq-sort="created_at">Submitted ${sortArrow('created_at')}</button></th>
                  </tr>
                </thead>
                <tbody>
                  ${items.map((r) => `
                    <tr data-inq-id="${r.id}">
                      <td class="tabular">${esc(r.reference_id)}</td>
                      <td>
                        <strong>${esc(r.full_name)}</strong>
                        <div class="cc-meta-line">${esc(r.company_name || 'Individual')} &middot; ${esc(r.email)}</div>
                      </td>
                      <td>
                        ${esc(r.service_required)}
                        ${r.budget ? `<div class="cc-meta-line">${esc(r.budget)}</div>` : ''}
                      </td>
                      <td>${stateTag(r.status)}</td>
                      <td>${stateTag(r.priority)}</td>
                      <td class="tabular cc-meta-line">${esc(formatDate(r.created_at))}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>`}
        </div>
        <div class="cc-pagination">
          <span class="cc-meta-line tabular">Page ${page} of ${totalPages} (${total} total)</span>
          <div class="cc-actions-row">
            <button type="button" class="cc-btn cc-btn-sm" id="inq-prev" ${page <= 1 ? 'disabled' : ''}>&larr; Prev</button>
            <button type="button" class="cc-btn cc-btn-sm" id="inq-next" ${page >= totalPages ? 'disabled' : ''}>Next &rarr;</button>
          </div>
        </div>
      </div>
    `);

    const apply = (resetPage = true) => {
      f.q = document.getElementById('inq-q').value.trim();
      f.status = document.getElementById('inq-status').value;
      f.priority = document.getElementById('inq-priority').value;
      f.service = document.getElementById('inq-service').value;
      f.date_from = document.getElementById('inq-from').value;
      f.date_to = document.getElementById('inq-to').value;
      f.archived = document.getElementById('inq-archived').checked;
      if (resetPage) f.page = 1;
      CC.views.inquiries();
    };
    ['inq-q', 'inq-status', 'inq-priority', 'inq-service', 'inq-from', 'inq-to', 'inq-archived'].forEach((id) => {
      document.getElementById(id).addEventListener('change', () => apply(true));
    });
    document.getElementById('inq-reset').addEventListener('click', () => {
      Object.assign(f, { q: '', status: 'all', priority: 'all', service: 'all', date_from: '', date_to: '', sort_by: 'created_at', sort_dir: 'DESC', page: 1, archived: false });
      CC.views.inquiries();
    });
    document.querySelectorAll('[data-inq-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const col = btn.getAttribute('data-inq-sort');
        if (f.sort_by === col) f.sort_dir = f.sort_dir === 'ASC' ? 'DESC' : 'ASC';
        else { f.sort_by = col; f.sort_dir = 'ASC'; }
        f.page = 1;
        CC.views.inquiries();
      });
    });
    document.getElementById('inq-prev').addEventListener('click', () => { if (page > 1) { f.page = page - 1; CC.views.inquiries(); } });
    document.getElementById('inq-next').addEventListener('click', () => { if (page < totalPages) { f.page = page + 1; CC.views.inquiries(); } });
    document.querySelectorAll('[data-inq-id]').forEach((tr) => {
      tr.addEventListener('click', () => openInquiryDrawer(Number(tr.getAttribute('data-inq-id'))));
    });
  };

  async function openInquiryDrawer(id) {
    const res = await apiGet('inquiries', { id });
    const r = res.record;
    openDrawer(
      `${r.full_name} (${r.reference_id})`,
      `${r.company_name || 'Individual'} · Submitted ${formatDate(r.created_at)}`,
      `
        <div class="cc-drawer-section">
          <h3>Lead Contact</h3>
          <div class="cc-kv-grid">
            <div class="cc-kv"><span>Email</span><strong><a href="mailto:${esc(r.email)}">${esc(r.email)}</a></strong></div>
            <div class="cc-kv"><span>Phone</span><strong><a href="tel:${esc(r.phone)}">${esc(r.phone || '—')}</a></strong></div>
            <div class="cc-kv"><span>Company</span><strong>${esc(r.company_name || 'Individual')}</strong></div>
            <div class="cc-kv"><span>Service Required</span><strong>${esc(r.service_required)}</strong></div>
            <div class="cc-kv"><span>Estimated Budget</span><strong>${esc(r.budget || 'Not specified')}</strong></div>
            <div class="cc-kv"><span>Source</span><strong>${esc(r.source || 'website_contact')}</strong></div>
          </div>
          <div style="margin-top:12px;">
            <span class="cc-meta-line" style="display:block; margin-bottom:4px;">Project Description</span>
            <div style="padding:10px 12px; border-radius:6px; background:var(--cc-surface-subtle); white-space:pre-wrap;">${esc(r.project_description)}</div>
          </div>
        </div>

        <div class="cc-drawer-section">
          <h3>CRM Pipeline Controls</h3>
          <div class="cc-form-grid">
            <div class="cc-field">
              <label for="dr-inq-status">Status</label>
              <select id="dr-inq-status" class="cc-select">
                <option value="new" ${r.status === 'new' ? 'selected' : ''}>New</option>
                <option value="contacted" ${r.status === 'contacted' ? 'selected' : ''}>Contacted</option>
                <option value="in_proposal" ${r.status === 'in_proposal' ? 'selected' : ''}>In Proposal</option>
                <option value="closed" ${r.status === 'closed' ? 'selected' : ''}>Closed</option>
              </select>
            </div>
            <div class="cc-field">
              <label for="dr-inq-priority">Priority</label>
              <select id="dr-inq-priority" class="cc-select">
                <option value="low" ${r.priority === 'low' ? 'selected' : ''}>Low</option>
                <option value="normal" ${r.priority === 'normal' ? 'selected' : ''}>Normal</option>
                <option value="high" ${r.priority === 'high' ? 'selected' : ''}>High</option>
                <option value="urgent" ${r.priority === 'urgent' ? 'selected' : ''}>Urgent</option>
              </select>
            </div>
          </div>
          <div class="cc-field">
            <label for="dr-inq-budget">Budget Estimate</label>
            <input id="dr-inq-budget" class="cc-input" value="${esc(r.budget || '')}" placeholder="e.g. $10,000 - $20,000">
          </div>
          <div class="cc-actions-row">
            <button type="button" class="cc-btn cc-btn-primary" id="dr-inq-save">Save Status</button>
            ${r.converted_request_ref
              ? `<button type="button" class="cc-btn" id="dr-inq-open-req">Open Linked Request (${esc(r.converted_request_ref)})</button>`
              : '<button type="button" class="cc-btn cc-btn-success" id="dr-inq-convert">Convert to Project Request</button>'}
            <button type="button" class="cc-btn" id="dr-inq-archive">${r.is_archived ? 'Restore' : 'Archive'}</button>
            ${r.is_archived ? '<button type="button" class="cc-btn cc-btn-danger" id="dr-inq-delete">Delete Permanently</button>' : ''}
          </div>
        </div>

        <div class="cc-drawer-section">
          <h3>Internal Notes (${(r.notes || []).length})</h3>
          <form id="dr-inq-note-form" style="display:flex; gap:8px; margin-bottom:12px;">
            <input id="dr-inq-note-input" type="text" class="cc-input" placeholder="Log call outcome, proposal link, or next step..." required>
            <button type="submit" class="cc-btn cc-btn-primary">Add Note</button>
          </form>
          ${(r.notes || []).length === 0
            ? '<p class="cc-meta-line">No internal notes recorded yet.</p>'
            : r.notes.map((n) => `
              <div class="cc-thread-item">
                <div class="cc-thread-item-head"><strong>${esc(n.author_name)}</strong><span class="tabular">${esc(formatDate(n.created_at))}</span></div>
                <div>${esc(n.note_body)}</div>
              </div>
            `).join('')}
        </div>
      `
    );

    document.getElementById('dr-inq-save').addEventListener('click', async () => {
      await apiPost('inquiries', {
        action: 'update',
        id: r.id,
        status: document.getElementById('dr-inq-status').value,
        priority: document.getElementById('dr-inq-priority').value,
        budget: document.getElementById('dr-inq-budget').value.trim(),
      });
      toast('Inquiry updated.');
      await openInquiryDrawer(r.id);
      if (CC.state.currentView === 'inquiries') CC.views.inquiries();
    });

    document.getElementById('dr-inq-convert')?.addEventListener('click', async () => {
      const conv = await apiPost('inquiries', { action: 'convert_to_request', id: r.id });
      toast(`Converted to Project Request ${conv.request.referenceId}.`);
      if (CC.state.currentView === 'inquiries') CC.views.inquiries();
      await openRequestDrawer(Number(conv.request.id));
    });

    document.getElementById('dr-inq-open-req')?.addEventListener('click', () => {
      openRequestDrawer(Number(r.converted_request_id));
    });

    document.getElementById('dr-inq-archive').addEventListener('click', async () => {
      await apiPost('inquiries', { action: r.is_archived ? 'restore' : 'archive', id: r.id });
      toast(r.is_archived ? 'Inquiry restored.' : 'Inquiry archived.');
      closeDrawer();
      if (CC.state.currentView === 'inquiries') CC.views.inquiries();
    });

    document.getElementById('dr-inq-delete')?.addEventListener('click', async () => {
      if (!window.confirm('Permanently delete this archived inquiry? This cannot be undone.')) return;
      await apiPost('inquiries', { action: 'delete', id: r.id });
      toast('Inquiry permanently deleted.');
      closeDrawer();
      if (CC.state.currentView === 'inquiries') CC.views.inquiries();
    });

    document.getElementById('dr-inq-note-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = document.getElementById('dr-inq-note-input').value.trim();
      if (!val) return;
      await apiPost('inquiries', { action: 'add_note', id: r.id, note: val });
      toast('Note added.');
      await openInquiryDrawer(r.id);
    });
  }
  CC.openInquiryDrawer = openInquiryDrawer;

  // =========================================================================
  // 3. PROJECT REQUESTS PIPELINE (Talksy AI & Engineering Brief Inspector)
  // =========================================================================
  CC.views.requests = async function renderRequests() {
    const f = CC.state.filters.requests;
    const res = await apiGet('requests', f);
    const items = res.items || [];

    setView(`
      <div class="cc-view-head">
        <div>
          <h1 class="cc-view-title">Project Requests</h1>
          <p class="cc-view-sub">Inspect Talksy AI scoping briefs, attachments, delivery phases, client threads, and promote accepted briefs into Active Projects.</p>
        </div>
        <div class="cc-actions-row">
          ${can('exports.run') ? `<a class="cc-btn" href="${exportUrl('requests')}">Export CSV</a>` : ''}
        </div>
      </div>

      <div class="cc-toolbar">
        <div class="cc-toolbar-left">
          <input id="req-q" type="search" class="cc-input" placeholder="Search ref, client, org, title..." value="${esc(f.q)}">
          <select id="req-status" class="cc-select">
            <option value="all" ${f.status === 'all' ? 'selected' : ''}>All Statuses</option>
            <option value="pending_review" ${f.status === 'pending_review' ? 'selected' : ''}>Pending Review</option>
            <option value="in_review" ${f.status === 'in_review' ? 'selected' : ''}>In Review</option>
            <option value="questions_sent" ${f.status === 'questions_sent' ? 'selected' : ''}>Questions Sent</option>
            <option value="proposal_sent" ${f.status === 'proposal_sent' ? 'selected' : ''}>Proposal Sent</option>
            <option value="accepted" ${f.status === 'accepted' ? 'selected' : ''}>Accepted</option>
            <option value="in_development" ${f.status === 'in_development' ? 'selected' : ''}>In Development</option>
            <option value="completed" ${f.status === 'completed' ? 'selected' : ''}>Completed</option>
            <option value="declined" ${f.status === 'declined' ? 'selected' : ''}>Declined</option>
          </select>
          <label class="cc-check-row"><input id="req-archived" type="checkbox" ${f.archived ? 'checked' : ''}> Show Archived</label>
        </div>
        <span class="cc-meta-line tabular">${items.length} request(s)</span>
      </div>

      <div class="cc-panel">
        <div class="cc-table-wrap">
          ${items.length === 0
            ? '<div class="cc-empty"><strong>No project requests found</strong>New briefs scoped via Talksy AI or converted inquiries appear here.</div>'
            : `<table class="cc-table">
                <thead><tr><th>Reference</th><th>Client / Org</th><th>Project</th><th>Status</th><th>Timeline &amp; Budget</th><th>Files</th><th>Submitted</th></tr></thead>
                <tbody>
                  ${items.map((r) => `
                    <tr data-req-id="${r.id}">
                      <td class="tabular">${esc(r.referenceId)}</td>
                      <td><strong>${esc(r.clientName)}</strong><div class="cc-meta-line">${esc(r.organization || 'Individual')}</div></td>
                      <td><strong>${esc(r.projectTitle || r.projectType)}</strong><div class="cc-meta-line">${esc(r.recommendedService)}</div></td>
                      <td>${stateTag(r.status)}</td>
                      <td class="cc-meta-line">${esc(r.timeline || 'Flexible')} &middot; ${esc(r.budgetRange || 'TBD')}</td>
                      <td class="num">${esc(r.attachmentsCount)}</td>
                      <td class="tabular cc-meta-line">${esc(formatDate(r.submittedAt))}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>`}
        </div>
      </div>
    `);

    const apply = () => {
      f.q = document.getElementById('req-q').value.trim();
      f.status = document.getElementById('req-status').value;
      f.archived = document.getElementById('req-archived').checked;
      CC.views.requests();
    };
    document.getElementById('req-q').addEventListener('change', apply);
    document.getElementById('req-status').addEventListener('change', apply);
    document.getElementById('req-archived').addEventListener('change', apply);
    document.querySelectorAll('[data-req-id]').forEach((tr) => {
      tr.addEventListener('click', () => openRequestDrawer(Number(tr.getAttribute('data-req-id'))));
    });
  };

  async function openRequestDrawer(id) {
    const res = await apiGet('requests', { id });
    const r = res.record;
    const brief = r.conceptualBrief || {};

    openDrawer(
      `${r.referenceId} — ${r.projectTitle || r.projectType}`,
      `${r.clientName} (${r.organization || 'Individual'}) · ${formatDate(r.submittedAt)}`,
      `
        <div class="cc-drawer-section">
          <h3>Client &amp; Scope Specification</h3>
          <div class="cc-kv-grid">
            <div class="cc-kv"><span>Client</span><strong>${esc(r.clientName)}</strong></div>
            <div class="cc-kv"><span>Organization</span><strong>${esc(r.organization || 'Individual')}</strong></div>
            <div class="cc-kv"><span>Email</span><strong>${r.email ? `<a href="mailto:${esc(r.email)}">${esc(r.email)}</a>` : '—'}</strong></div>
            <div class="cc-kv"><span>Phone</span><strong>${r.phone ? `<a href="tel:${esc(r.phone)}">${esc(r.phone)}</a>` : '—'}</strong></div>
            <div class="cc-kv"><span>Service &amp; Platform</span><strong>${esc(r.recommendedService)} &middot; ${esc(r.recommendedPlatform)}</strong></div>
            <div class="cc-kv"><span>Deployment</span><strong>${esc(r.deploymentPreference)}</strong></div>
          </div>
          <div style="margin-top:12px;">
            <span class="cc-meta-line" style="display:block; margin-bottom:4px;">Project Goal</span>
            <div style="padding:10px 12px; border-radius:6px; background:var(--cc-surface-subtle); white-space:pre-wrap;">${esc(r.projectGoal)}</div>
          </div>
          ${(r.features || []).length > 0 ? `<div style="margin-top:10px;"><span class="cc-meta-line">Key Features:</span> <strong>${esc(r.features.join(' · '))}</strong></div>` : ''}
          ${brief.headline ? `<div style="margin-top:10px; padding:10px 12px; border:1px solid var(--cc-border); border-radius:6px;">
            <div class="cc-meta-line" style="margin-bottom:4px;">Conceptual Engineering Brief</div>
            <strong>${esc(brief.headline)}</strong>
            <div class="cc-meta-line" style="margin-top:4px;">Architecture: ${esc(brief.architectureTrack || r.deploymentPreference)} &middot; Horizon: ${esc(brief.timelineHorizon || r.timeline || 'TBD')}</div>
          </div>` : ''}
        </div>

        <div class="cc-drawer-section">
          <h3>Triage, Budget, Tech Stack &amp; Delivery Phases</h3>
          <div class="cc-form-grid">
            <div class="cc-field">
              <label for="dr-req-status">Pipeline Status</label>
              <select id="dr-req-status" class="cc-select">
                ${['pending_review', 'in_review', 'questions_sent', 'proposal_sent', 'accepted', 'in_development', 'completed', 'declined'].map((st) => `
                  <option value="${st}" ${r.status === st ? 'selected' : ''}>${st.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}</option>
                `).join('')}
              </select>
            </div>
            <div class="cc-field">
              <label for="dr-req-priority">Priority</label>
              <select id="dr-req-priority" class="cc-select">
                ${['low', 'normal', 'high', 'urgent'].map((p) => `<option value="${p}" ${r.priority === p ? 'selected' : ''}>${p.toUpperCase()}</option>`).join('')}
              </select>
            </div>
            <div class="cc-field">
              <label for="dr-req-budget">Estimated Budget</label>
              <input id="dr-req-budget" class="cc-input" value="${esc(r.budgetRange || '')}" placeholder="e.g. $18,000 - $25,000">
            </div>
            <div class="cc-field">
              <label for="dr-req-timeline">Target Timeline</label>
              <input id="dr-req-timeline" class="cc-input" value="${esc(r.timeline || '')}" placeholder="e.g. 10 weeks">
            </div>
          </div>
          <div class="cc-field">
            <label for="dr-req-stack">Recommended Tech Stack (comma-separated)</label>
            <input id="dr-req-stack" class="cc-input" value="${esc((r.techStack || []).join(', '))}">
          </div>
          <div class="cc-actions-row" style="margin-bottom:12px;">
            <button type="button" class="cc-btn cc-btn-primary" id="dr-req-save">Save Details</button>
            ${r.activeProject
              ? `<button type="button" class="cc-btn cc-btn-success" id="dr-req-open-ap">Open Active Project (${esc(r.activeProject.project_code)})</button>`
              : (can('active_projects.manage') ? '<button type="button" class="cc-btn cc-btn-success" id="dr-req-promote">Accept &amp; Promote to Active Project</button>' : '')}
            <button type="button" class="cc-btn" id="dr-req-archive">${r.isArchived ? 'Restore' : 'Archive'}</button>
            ${(r.isArchived || r.status === 'declined') ? '<button type="button" class="cc-btn cc-btn-danger" id="dr-req-delete">Delete Permanently</button>' : ''}
          </div>
          <div style="display:grid; gap:6px;">
            ${(r.deliveryPhases || []).map((ph) => `
              <div style="padding:8px 10px; border:1px solid var(--cc-border); border-radius:6px; font-size:12.5px;">
                <strong>${esc(ph.phase || '')}</strong> <span class="cc-meta-line">&middot; ${esc(ph.duration || '')}</span>
                <div class="cc-meta-line">${esc(ph.deliverables || '')}</div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="cc-drawer-section">
          <h3>Attachments (${(r.attachments || []).length})</h3>
          ${(r.attachments || []).length === 0
            ? '<p class="cc-meta-line">No files attached to this project request.</p>'
            : r.attachments.map((att) => `
              <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 10px; border:1px solid var(--cc-border); border-radius:6px; margin-bottom:6px;">
                <div>
                  <strong>${esc(att.name)}</strong>
                  <div class="cc-meta-line tabular">${esc(formatBytes(att.size))} &middot; ${esc(att.type)}</div>
                </div>
                ${att.stored_name ? `<a class="cc-btn cc-btn-sm" href="${downloadAttachmentUrl(att.id)}">Download</a>` : '<span class="cc-meta-line">Metadata only</span>'}
              </div>
            `).join('')}
        </div>

        <div class="cc-drawer-section">
          <h3>Client &amp; Developer Communication Thread (${(r.messages || []).length})</h3>
          <form id="dr-req-msg-form" style="display:flex; gap:8px; margin-bottom:12px;">
            <input id="dr-req-msg-input" type="text" class="cc-input" placeholder="Send response visible on client tracking link..." required>
            <button type="submit" class="cc-btn cc-btn-primary">Reply</button>
          </form>
          ${(r.messages || []).map((m) => `
            <div class="cc-thread-item">
              <div class="cc-thread-item-head">
                <strong>${esc(m.authorName)} (${esc(m.senderRole)})</strong>
                <span class="tabular">${esc(formatDate(m.timestamp))}</span>
              </div>
              <div>${esc(m.content)}</div>
            </div>
          `).join('')}
        </div>

        <div class="cc-drawer-section">
          <h3>Internal Engineering Notes (${(r.notes || []).length})</h3>
          <form id="dr-req-note-form" style="display:flex; gap:8px; margin-bottom:10px;">
            <input id="dr-req-note-input" type="text" class="cc-input" placeholder="Internal-only estimation or architecture note..." required>
            <button type="submit" class="cc-btn">Add Note</button>
          </form>
          ${(r.notes || []).map((n) => `
            <div class="cc-thread-item">
              <div class="cc-thread-item-head"><strong>${esc(n.author_name)}</strong><span class="tabular">${esc(formatDate(n.created_at))}</span></div>
              <div>${esc(n.note_body)}</div>
            </div>
          `).join('')}
        </div>
      `
    );

    document.getElementById('dr-req-save').addEventListener('click', async () => {
      const stack = document.getElementById('dr-req-stack').value.split(',').map((s) => s.trim()).filter(Boolean);
      await apiPost('requests', {
        action: 'update',
        id: r.id,
        status: document.getElementById('dr-req-status').value,
        priority: document.getElementById('dr-req-priority').value,
        budgetRange: document.getElementById('dr-req-budget').value.trim(),
        timeline: document.getElementById('dr-req-timeline').value.trim(),
        techStack: stack,
      });
      toast('Project request updated.');
      await openRequestDrawer(r.id);
      if (CC.state.currentView === 'requests') CC.views.requests();
    });

    document.getElementById('dr-req-promote')?.addEventListener('click', async () => {
      const resProm = await apiPost('requests', { action: 'promote_active_project', id: r.id });
      toast(`Promoted to Active Project ${resProm.record.project_code}.`);
      await openActiveProjectDrawer(resProm.record.id);
    });

    document.getElementById('dr-req-open-ap')?.addEventListener('click', () => {
      openActiveProjectDrawer(Number(r.activeProject.id));
    });

    document.getElementById('dr-req-archive').addEventListener('click', async () => {
      await apiPost('requests', { action: r.isArchived ? 'restore' : 'archive', id: r.id });
      toast(r.is_archived || r.isArchived ? 'Request restored.' : 'Request archived.');
      closeDrawer();
      if (CC.state.currentView === 'requests') CC.views.requests();
    });

    document.getElementById('dr-req-delete')?.addEventListener('click', async () => {
      if (!window.confirm('Permanently delete this project request and its thread? This cannot be undone.')) return;
      await apiPost('requests', { action: 'delete', id: r.id });
      toast('Project request deleted permanently.');
      closeDrawer();
      if (CC.state.currentView === 'requests') CC.views.requests();
    });

    document.getElementById('dr-req-msg-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const content = document.getElementById('dr-req-msg-input').value.trim();
      if (!content) return;
      await apiPost('requests', { action: 'message', referenceId: r.referenceId, content });
      toast('Reply posted to client thread.');
      await openRequestDrawer(r.id);
    });

    document.getElementById('dr-req-note-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const note = document.getElementById('dr-req-note-input').value.trim();
      if (!note) return;
      await apiPost('requests', { action: 'add_note', id: r.id, note });
      toast('Internal note logged.');
      await openRequestDrawer(r.id);
    });
  }
  CC.openRequestDrawer = openRequestDrawer;

  // =========================================================================
  // 4. ACTIVE PROJECTS & MILESTONE TRACKING (Phase 3)
  // =========================================================================
  CC.views.active_projects = async function renderActiveProjects() {
    const f = CC.state.filters.active_projects;
    const res = await apiGet('active_projects', f);
    const items = res.items || [];

    setView(`
      <div class="cc-view-head">
        <div>
          <h1 class="cc-view-title">Active Projects &amp; Delivery</h1>
          <p class="cc-view-sub">Track engineering milestones, team allocation, budgets, target dates, files, and internal updates.</p>
        </div>
        <div class="cc-actions-row">
          ${can('exports.run') ? `<a class="cc-btn" href="${exportUrl('active_projects')}">Export CSV</a>` : ''}
          <button type="button" class="cc-btn cc-btn-primary" id="btn-new-active-project">+ New Project</button>
        </div>
      </div>

      <div class="cc-toolbar">
        <div class="cc-toolbar-left">
          <input id="ap-q" type="search" class="cc-input" placeholder="Search code, title, client, team..." value="${esc(f.q)}">
          <select id="ap-status" class="cc-select">
            <option value="all" ${f.status === 'all' ? 'selected' : ''}>All Stages</option>
            <option value="planning" ${f.status === 'planning' ? 'selected' : ''}>Planning</option>
            <option value="design" ${f.status === 'design' ? 'selected' : ''}>Design</option>
            <option value="development" ${f.status === 'development' ? 'selected' : ''}>Development</option>
            <option value="testing" ${f.status === 'testing' ? 'selected' : ''}>Testing / QA</option>
            <option value="deployment" ${f.status === 'deployment' ? 'selected' : ''}>Deployment</option>
            <option value="on_hold" ${f.status === 'on_hold' ? 'selected' : ''}>On Hold</option>
            <option value="completed" ${f.status === 'completed' ? 'selected' : ''}>Completed</option>
          </select>
          <label class="cc-check-row"><input id="ap-archived" type="checkbox" ${f.archived ? 'checked' : ''}> Show Archived</label>
        </div>
        <span class="cc-meta-line tabular">${items.length} project(s)</span>
      </div>

      <div class="cc-panel">
        <div class="cc-table-wrap">
          ${items.length === 0
            ? '<div class="cc-empty"><strong>No active delivery projects yet</strong>Promote an accepted Project Request or click "+ New Project".</div>'
            : `<table class="cc-table">
                <thead><tr><th>Code</th><th>Project / Client</th><th>Team</th><th>Status</th><th style="min-width:150px;">Progress</th><th>Target Date</th></tr></thead>
                <tbody>
                  ${items.map((p) => `
                    <tr data-ap-id="${p.id}">
                      <td class="tabular">${esc(p.project_code)}</td>
                      <td><strong>${esc(p.title)}</strong><div class="cc-meta-line">${esc(p.client_name)} &middot; ${esc(p.organization || 'Client')}</div></td>
                      <td>${esc(p.assigned_team || 'Unassigned')}<div class="cc-meta-line">Lead: ${esc(p.lead_developer || '—')}</div></td>
                      <td>${stateTag(p.status)}</td>
                      <td>
                        <div style="display:flex; align-items:center; gap:8px;">
                          <div class="cc-progress"><div class="cc-progress-bar" style="width:${Number(p.progress_percent || 0)}%;"></div></div>
                          <span class="tabular" style="font-size:12px;">${Number(p.progress_percent || 0)}%</span>
                        </div>
                        <div class="cc-meta-line tabular">${esc(p.milestones_done)}/${esc(p.milestones_total)} milestones</div>
                      </td>
                      <td class="tabular cc-meta-line">${esc(p.target_date || '—')}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>`}
        </div>
      </div>
    `);

    const apply = () => {
      f.q = document.getElementById('ap-q').value.trim();
      f.status = document.getElementById('ap-status').value;
      f.archived = document.getElementById('ap-archived').checked;
      CC.views.active_projects();
    };
    document.getElementById('ap-q').addEventListener('change', apply);
    document.getElementById('ap-status').addEventListener('change', apply);
    document.getElementById('ap-archived').addEventListener('change', apply);
    document.getElementById('btn-new-active-project').addEventListener('click', openNewActiveProjectModal);
    document.querySelectorAll('[data-ap-id]').forEach((tr) => {
      tr.addEventListener('click', () => openActiveProjectDrawer(Number(tr.getAttribute('data-ap-id'))));
    });
  };

  function openNewActiveProjectModal() {
    openModal('Create Active Delivery Project', `
      <form id="form-new-ap">
        <div class="cc-form-grid">
          <div class="cc-field"><label>Project Title *</label><input name="title" class="cc-input" required></div>
          <div class="cc-field"><label>Client Name *</label><input name="client_name" class="cc-input" required></div>
          <div class="cc-field"><label>Organization</label><input name="organization" class="cc-input"></div>
          <div class="cc-field"><label>Client Email</label><input name="client_email" type="email" class="cc-input"></div>
          <div class="cc-field"><label>Assigned Team / Pod</label><input name="assigned_team" class="cc-input" value="Core Engineering Pod"></div>
          <div class="cc-field"><label>Lead Developer</label><input name="lead_developer" class="cc-input" value="${esc(CC.currentUser.full_name || '')}"></div>
          <div class="cc-field"><label>Budget</label><input name="budget" class="cc-input" placeholder="e.g. $25,000"></div>
          <div class="cc-field"><label>Target Delivery Date</label><input name="target_date" type="date" class="cc-input"></div>
        </div>
        <div class="cc-field"><label>Scope Summary</label><textarea name="summary" rows="3" class="cc-textarea"></textarea></div>
        <div class="cc-modal-foot" style="padding:12px 0 0;">
          <button type="button" class="cc-btn" id="cancel-new-ap">Cancel</button>
          <button type="submit" class="cc-btn cc-btn-primary">Create Project</button>
        </div>
      </form>
    `);
    document.getElementById('cancel-new-ap').addEventListener('click', closeModal);
    document.getElementById('form-new-ap').addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(e.target).entries());
      payload.action = 'create';
      const created = await apiPost('active_projects', payload);
      closeModal();
      toast(`Project ${created.record.project_code} created.`);
      CC.navigate('active_projects');
    });
  }

  async function openActiveProjectDrawer(id) {
    const res = await apiGet('active_projects', { id });
    const p = res.record;

    openDrawer(
      `${p.project_code} — ${p.title}`,
      `${p.client_name} (${p.organization || 'Client'}) · Progress ${p.progress_percent}%`,
      `
        <div class="cc-drawer-section">
          <h3>Delivery Overview</h3>
          <div class="cc-form-grid">
            <div class="cc-field">
              <label>Lifecycle Stage</label>
              <select id="dr-ap-status" class="cc-select">
                ${['planning', 'design', 'development', 'testing', 'deployment', 'on_hold', 'completed', 'kickoff', 'in_progress', 'qa_review', 'deployed'].map((st) => `
                  <option value="${st}" ${p.status === st ? 'selected' : ''}>${st.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}</option>
                `).join('')}
              </select>
            </div>
            <div class="cc-field"><label>Progress % (auto-updated by milestones)</label><input id="dr-ap-progress" type="number" min="0" max="100" class="cc-input" value="${Number(p.progress_percent || 0)}"></div>
            <div class="cc-field"><label>Assigned Team</label><input id="dr-ap-team" class="cc-input" value="${esc(p.assigned_team || '')}"></div>
            <div class="cc-field"><label>Lead Developer</label><input id="dr-ap-lead" class="cc-input" value="${esc(p.lead_developer || '')}"></div>
            <div class="cc-field"><label>Budget</label><input id="dr-ap-budget" class="cc-input" value="${esc(p.budget || '')}"></div>
            <div class="cc-field"><label>Target Date</label><input id="dr-ap-target" type="date" class="cc-input" value="${esc(p.target_date || '')}"></div>
            <div class="cc-field"><label>Repository URL</label><input id="dr-ap-repo" class="cc-input" value="${esc(p.repository_url || '')}" placeholder="https://github.com/..."></div>
            <div class="cc-field"><label>Staging URL</label><input id="dr-ap-staging" class="cc-input" value="${esc(p.staging_url || '')}" placeholder="https://staging..."></div>
          </div>
          <div class="cc-field">
            <label for="dr-ap-delay">Delay / Hold Reason (optional)</label>
            <input id="dr-ap-delay" class="cc-input" value="${esc(p.delay_reason || '')}" placeholder="Document blocker or dependency delay if on hold...">
          </div>
          <div class="cc-actions-row">
            <button type="button" class="cc-btn cc-btn-primary" id="dr-ap-save">Save Project</button>
            <button type="button" class="cc-btn" id="dr-ap-archive">${p.is_archived ? 'Restore' : 'Archive'}</button>
          </div>
        </div>

        <div class="cc-drawer-section">
          <h3>Milestones (${(p.milestones || []).length})</h3>
          <form id="dr-ms-add" style="display:flex; gap:8px; margin-bottom:10px;">
            <input id="dr-ms-title" class="cc-input" placeholder="Add milestone (e.g. UAT sign-off)" required>
            <input id="dr-ms-due" type="date" class="cc-input" style="max-width:140px;">
            <button type="submit" class="cc-btn cc-btn-primary">Add</button>
          </form>
          ${(p.milestones || []).map((m) => `
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px; border:1px solid var(--cc-border); border-radius:6px; margin-bottom:6px;">
              <div style="min-width:0; flex:1;">
                <strong style="${m.status === 'completed' ? 'text-decoration:line-through; color:var(--cc-text-muted);' : ''}">${esc(m.title)}</strong>
                <div class="cc-meta-line">${esc(m.phase_name)} ${m.due_date ? '&middot; Due ' + esc(m.due_date) : ''}</div>
              </div>
              <select class="cc-select" style="width:128px; height:28px; padding:0 6px; font-size:12px;" data-ms-status="${m.id}">
                ${['pending', 'in_progress', 'completed', 'blocked'].map((st) => `<option value="${st}" ${m.status === st ? 'selected' : ''}>${st.replace('_', ' ')}</option>`).join('')}
              </select>
              <button type="button" class="cc-btn cc-btn-sm cc-btn-danger" data-ms-del="${m.id}">&times;</button>
            </div>
          `).join('')}
        </div>

        <div class="cc-drawer-section">
          <h3>Project Files (${(p.attachments || []).length})</h3>
          <div class="cc-actions-row" style="margin-bottom:10px;">
            <label class="cc-btn cc-btn-sm">
              + Upload Deliverable / Spec
              <input id="dr-ap-file-upload" type="file" style="display:none;">
            </label>
            <label class="cc-check-row"><input id="dr-ap-file-conf" type="checkbox" checked> Mark upload internal / confidential</label>
          </div>
          ${(p.attachments || []).map((a) => `
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:7px 10px; border:1px solid var(--cc-border); border-radius:6px; margin-bottom:6px;">
              <div>
                <strong>${esc(a.original_name)}</strong>
                <div class="cc-meta-line tabular">${esc(formatBytes(a.file_size))} &middot; ${esc(a.uploaded_by_name)} &middot; ${Number(a.is_confidential) ? 'Confidential' : 'Client-Visible'}</div>
              </div>
              <div class="cc-actions-row">
                <button type="button" class="cc-btn cc-btn-sm" data-att-toggle="${a.id}" data-att-conf="${Number(a.is_confidential) ? '0' : '1'}">${Number(a.is_confidential) ? 'Share' : 'Make Private'}</button>
                <a class="cc-btn cc-btn-sm" href="${downloadAttachmentUrl(a.id)}">Download</a>
              </div>
            </div>
          `).join('')}
        </div>

        <div class="cc-drawer-section">
          <h3>Delivery Updates &amp; Client Sync</h3>
          <form id="dr-ap-upd-form" style="display:grid; gap:8px; margin-bottom:12px;">
            <div style="display:flex; gap:8px;">
              <input id="dr-ap-upd-input" class="cc-input" placeholder="Log sprint update, release note, or client sync..." required>
              <button type="submit" class="cc-btn cc-btn-primary">Post</button>
            </div>
            <label class="cc-check-row"><input id="dr-ap-upd-visible" type="checkbox"> Visible on Client Request Tracker</label>
          </form>
          ${(p.updates || []).map((u) => `
            <div class="cc-thread-item">
              <div class="cc-thread-item-head">
                <strong>${esc(u.author_name)} ${Number(u.is_client_visible) ? '&middot; <span style="color:var(--cc-green);">Client-Visible</span>' : '&middot; Internal'}</strong>
                <span class="tabular">${esc(formatDate(u.created_at))}</span>
              </div>
              <div>${esc(u.content)}</div>
            </div>
          `).join('')}
        </div>
      `
    );

    document.getElementById('dr-ap-save').addEventListener('click', async () => {
      await apiPost('active_projects', {
        action: 'update',
        id: p.id,
        status: document.getElementById('dr-ap-status').value,
        progress_percent: Number(document.getElementById('dr-ap-progress').value),
        assigned_team: document.getElementById('dr-ap-team').value.trim(),
        lead_developer: document.getElementById('dr-ap-lead').value.trim(),
        budget: document.getElementById('dr-ap-budget').value.trim(),
        target_date: document.getElementById('dr-ap-target').value,
        repository_url: document.getElementById('dr-ap-repo').value.trim(),
        staging_url: document.getElementById('dr-ap-staging').value.trim(),
        delay_reason: document.getElementById('dr-ap-delay').value.trim(),
      });
      toast('Active project saved.');
      await openActiveProjectDrawer(p.id);
      if (CC.state.currentView === 'active_projects') CC.views.active_projects();
    });

    document.getElementById('dr-ap-archive').addEventListener('click', async () => {
      await apiPost('active_projects', { action: p.is_archived ? 'restore' : 'archive', id: p.id });
      toast(p.is_archived ? 'Project restored.' : 'Project archived.');
      closeDrawer();
      if (CC.state.currentView === 'active_projects') CC.views.active_projects();
    });

    document.getElementById('dr-ms-add').addEventListener('submit', async (e) => {
      e.preventDefault();
      await apiPost('active_projects', {
        action: 'save_milestone',
        id: p.id,
        title: document.getElementById('dr-ms-title').value.trim(),
        due_date: document.getElementById('dr-ms-due').value,
      });
      toast('Milestone added.');
      await openActiveProjectDrawer(p.id);
      if (CC.state.currentView === 'active_projects') CC.views.active_projects();
    });

    document.querySelectorAll('[data-ms-status]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        await apiPost('active_projects', {
          action: 'save_milestone',
          id: p.id,
          milestone_id: Number(sel.getAttribute('data-ms-status')),
          status: sel.value,
        });
        toast('Milestone updated & progress recalculated.');
        await openActiveProjectDrawer(p.id);
        if (CC.state.currentView === 'active_projects') CC.views.active_projects();
      });
    });

    document.querySelectorAll('[data-ms-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await apiPost('active_projects', {
          action: 'delete_milestone',
          id: p.id,
          milestone_id: Number(btn.getAttribute('data-ms-del')),
        });
        toast('Milestone removed.');
        await openActiveProjectDrawer(p.id);
      });
    });

    document.getElementById('dr-ap-file-upload').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const isConf = document.getElementById('dr-ap-file-conf').checked ? '1' : '0';
        await uploadFile(file, 'active_project', { active_project_id: p.id, is_confidential: isConf });
        toast('File uploaded to project.');
        await openActiveProjectDrawer(p.id);
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    document.querySelectorAll('[data-att-toggle]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await apiPost('active_projects', {
          action: 'toggle_attachment_confidential',
          id: p.id,
          attachment_id: Number(btn.getAttribute('data-att-toggle')),
          is_confidential: btn.getAttribute('data-att-conf') === '1',
        });
        toast('Attachment visibility updated.');
        await openActiveProjectDrawer(p.id);
      });
    });

    document.getElementById('dr-ap-upd-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const content = document.getElementById('dr-ap-upd-input').value.trim();
      if (!content) return;
      const clientVisible = document.getElementById('dr-ap-upd-visible').checked;
      await apiPost('active_projects', {
        action: 'add_update',
        id: p.id,
        content,
        update_type: clientVisible ? 'client_sync' : 'note',
        is_client_visible: clientVisible,
      });
      toast('Update posted.');
      await openActiveProjectDrawer(p.id);
    });
  }
  CC.openActiveProjectDrawer = openActiveProjectDrawer;

  // =========================================================================
  // 5. CLIENTS & LEADS DIRECTORY
  // =========================================================================
  CC.views.clients = async function renderClients() {
    const f = CC.state.filters.clients;
    const res = await apiGet('clients', f);
    const items = res.items || [];

    setView(`
      <div class="cc-view-head">
        <div>
          <h1 class="cc-view-title">Clients &amp; Leads Directory</h1>
          <p class="cc-view-sub">Unified directory aggregated across Contact Inquiries, Talksy Project Requests, and Active Delivery Projects.</p>
        </div>
      </div>

      <div class="cc-toolbar">
        <div class="cc-toolbar-left">
          <input id="cl-q" type="search" class="cc-input" placeholder="Search client, organization, email..." value="${esc(f.q)}">
        </div>
        <span class="cc-meta-line tabular">${items.length} unique contact(s)</span>
      </div>

      <div class="cc-panel">
        <div class="cc-table-wrap">
          ${items.length === 0
            ? '<div class="cc-empty"><strong>No clients or leads recorded yet</strong>Contacts populate automatically from inquiries and project requests.</div>'
            : `<table class="cc-table">
                <thead><tr><th>Client</th><th>Contact</th><th class="num">Inquiries</th><th class="num">Requests</th><th class="num">Active Projects</th><th>Last Activity</th></tr></thead>
                <tbody>
                  ${items.map((c) => `
                    <tr style="cursor:default;">
                      <td><strong>${esc(c.name)}</strong><div class="cc-meta-line">${esc(c.organization || 'Individual')}</div></td>
                      <td>
                        ${c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : '—'}
                        <div class="cc-meta-line">${c.phone ? `<a href="tel:${esc(c.phone)}">${esc(c.phone)}</a>` : ''}</div>
                      </td>
                      <td class="num">${esc(c.inquiriesCount)}</td>
                      <td class="num">${esc(c.requestsCount)}</td>
                      <td class="num">${esc(c.activeProjectsCount)}</td>
                      <td class="tabular cc-meta-line">${esc(formatDate(c.lastActivityAt))}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>`}
        </div>
      </div>
    `);

    document.getElementById('cl-q').addEventListener('change', (e) => {
      f.q = e.target.value.trim();
      CC.views.clients();
    });
  };

  // =========================================================================
  // 6. CAREER APPLICATIONS ATS
  // =========================================================================
  CC.views.careers = async function renderCareers() {
    const f = CC.state.filters.careers;
    const res = await apiGet('careers', f);
    const items = res.items || [];
    const positions = res.positions || [];

    setView(`
      <div class="cc-view-head">
        <div>
          <h1 class="cc-view-title">Career Applications ATS</h1>
          <p class="cc-view-sub">Review engineering candidates, skills, experience, GitHub/LinkedIn/resumes, schedule interviews, and track hiring stages.</p>
        </div>
        <div class="cc-actions-row">
          ${can('exports.run') ? `<a class="cc-btn" href="${exportUrl('careers')}">Export CSV</a>` : ''}
        </div>
      </div>

      <div class="cc-toolbar">
        <div class="cc-toolbar-left">
          <input id="car-q" type="search" class="cc-input" placeholder="Search candidate, email, role, skills..." value="${esc(f.q)}">
          <select id="car-position" class="cc-select">
            <option value="all" ${f.position === 'all' ? 'selected' : ''}>All Positions</option>
            ${positions.map((pos) => `<option value="${esc(pos)}" ${f.position === pos ? 'selected' : ''}>${esc(pos)}</option>`).join('')}
          </select>
          <select id="car-status" class="cc-select">
            <option value="all" ${f.status === 'all' ? 'selected' : ''}>All ATS Stages</option>
            <option value="new" ${f.status === 'new' ? 'selected' : ''}>New</option>
            <option value="shortlisted" ${f.status === 'shortlisted' ? 'selected' : ''}>Shortlisted</option>
            <option value="interview_scheduled" ${f.status === 'interview_scheduled' ? 'selected' : ''}>Interview Scheduled</option>
            <option value="interview_completed" ${f.status === 'interview_completed' ? 'selected' : ''}>Interview Completed</option>
            <option value="selected" ${f.status === 'selected' ? 'selected' : ''}>Selected</option>
            <option value="hired" ${f.status === 'hired' ? 'selected' : ''}>Hired</option>
            <option value="rejected" ${f.status === 'rejected' ? 'selected' : ''}>Rejected</option>
          </select>
          <label class="cc-check-row"><input id="car-archived" type="checkbox" ${f.archived ? 'checked' : ''}> Show Archived</label>
        </div>
        <span class="cc-meta-line tabular">${items.length} applicant(s)</span>
      </div>

      <div class="cc-panel">
        <div class="cc-table-wrap">
          ${items.length === 0
            ? '<div class="cc-empty"><strong>No career applications found</strong>Submissions from the Careers page appear here automatically.</div>'
            : `<table class="cc-table">
                <thead><tr><th>Reference</th><th>Candidate</th><th>Role &amp; Experience</th><th>ATS Stage</th><th>Resume</th><th>Submitted</th></tr></thead>
                <tbody>
                  ${items.map((c) => `
                    <tr data-car-id="${c.id}">
                      <td class="tabular">${esc(c.reference_id)}</td>
                      <td><strong>${esc(c.full_name)}</strong><div class="cc-meta-line">${esc(c.email)} &middot; ${esc(c.phone)}</div></td>
                      <td>${esc(c.track)}${c.experience_years ? `<div class="cc-meta-line">${esc(c.experience_years)}</div>` : ''}</td>
                      <td>${stateTag(c.status)}</td>
                      <td class="cc-meta-line">${Number(c.resume_count) > 0 ? 'Attached' : 'Summary only'}</td>
                      <td class="tabular cc-meta-line">${esc(formatDate(c.created_at))}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>`}
        </div>
      </div>
    `);

    const apply = () => {
      f.q = document.getElementById('car-q').value.trim();
      f.position = document.getElementById('car-position').value;
      f.status = document.getElementById('car-status').value;
      f.archived = document.getElementById('car-archived').checked;
      CC.views.careers();
    };
    document.getElementById('car-q').addEventListener('change', apply);
    document.getElementById('car-position').addEventListener('change', apply);
    document.getElementById('car-status').addEventListener('change', apply);
    document.getElementById('car-archived').addEventListener('change', apply);
    document.querySelectorAll('[data-car-id]').forEach((tr) => {
      tr.addEventListener('click', () => openCareerDrawer(Number(tr.getAttribute('data-car-id'))));
    });
  };

  async function openCareerDrawer(id) {
    const res = await apiGet('careers', { id });
    const c = res.record;
    const interviewVal = c.interview_date ? String(c.interview_date).replace(' ', 'T').slice(0, 16) : '';

    openDrawer(
      `${c.full_name} (${c.reference_id})`,
      `${c.track} · Applied ${formatDate(c.created_at)}`,
      `
        <div class="cc-drawer-section">
          <h3>Candidate Profile &amp; Links</h3>
          <div class="cc-kv-grid">
            <div class="cc-kv"><span>Email</span><strong><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></strong></div>
            <div class="cc-kv"><span>Phone</span><strong><a href="tel:${esc(c.phone)}">${esc(c.phone || '—')}</a></strong></div>
            <div class="cc-kv"><span>GitHub</span><strong>${c.github_url ? `<a href="${esc(c.github_url)}" target="_blank" rel="noopener">${esc(c.github_url)}</a>` : '—'}</strong></div>
            <div class="cc-kv"><span>LinkedIn</span><strong>${c.linkedin_url ? `<a href="${esc(c.linkedin_url)}" target="_blank" rel="noopener">${esc(c.linkedin_url)}</a>` : '—'}</strong></div>
            <div class="cc-kv"><span>Portfolio</span><strong>${c.portfolio_url ? `<a href="${esc(c.portfolio_url)}" target="_blank" rel="noopener">${esc(c.portfolio_url)}</a>` : '—'}</strong></div>
            <div class="cc-kv"><span>Experience</span><strong>${esc(c.experience_years || 'Not specified')}</strong></div>
          </div>
          ${c.skills ? `<div style="margin-top:10px;"><span class="cc-meta-line">Skills:</span> <strong>${esc(c.skills)}</strong></div>` : ''}
          <div style="margin-top:12px;">
            <span class="cc-meta-line" style="display:block; margin-bottom:4px;">Background Summary</span>
            <div style="padding:10px 12px; border-radius:6px; background:var(--cc-surface-subtle); white-space:pre-wrap;">${esc(c.resume_summary)}</div>
          </div>
          ${(c.attachments || []).length > 0 ? `<div style="margin-top:10px;">
            ${c.attachments.map((a) => `<a class="cc-btn cc-btn-sm" href="${downloadAttachmentUrl(a.id)}">Download Resume: ${esc(a.original_name)} (${esc(formatBytes(a.file_size))})</a>`).join(' ')}
          </div>` : ''}
        </div>

        <div class="cc-drawer-section">
          <h3>Recruitment Pipeline</h3>
          <div class="cc-form-grid">
            <div class="cc-field">
              <label for="dr-car-status">ATS Stage</label>
              <select id="dr-car-status" class="cc-select">
                ${['new', 'shortlisted', 'interview_scheduled', 'interview_completed', 'selected', 'hired', 'rejected'].map((st) => `
                  <option value="${st}" ${c.status === st ? 'selected' : ''}>${st.replace(/_/g, ' ').replace(/\b\w/g, (x) => x.toUpperCase())}</option>
                `).join('')}
              </select>
            </div>
            <div class="cc-field">
              <label for="dr-car-int">Interview Date &amp; Time</label>
              <input id="dr-car-int" type="datetime-local" class="cc-input" value="${esc(interviewVal)}">
            </div>
            <div class="cc-field">
              <label for="dr-car-exp">Years of Experience</label>
              <input id="dr-car-exp" class="cc-input" value="${esc(c.experience_years || '')}" placeholder="e.g. 4 Years">
            </div>
            <div class="cc-field">
              <label for="dr-car-skills">Key Skills</label>
              <input id="dr-car-skills" class="cc-input" value="${esc(c.skills || '')}" placeholder="PHP, MySQL, React, AWS">
            </div>
          </div>
          <div class="cc-actions-row">
            <button type="button" class="cc-btn cc-btn-primary" id="dr-car-save">Update Candidate</button>
            <button type="button" class="cc-btn" id="dr-car-archive">${c.is_archived ? 'Restore' : 'Archive'}</button>
          </div>
        </div>

        <div class="cc-drawer-section">
          <h3>Evaluation Notes (${(c.notes || []).length})</h3>
          <form id="dr-car-note-form" style="display:flex; gap:8px; margin-bottom:10px;">
            <input id="dr-car-note-input" class="cc-input" placeholder="Add technical screening or interview feedback..." required>
            <button type="submit" class="cc-btn cc-btn-primary">Add Note</button>
          </form>
          ${(c.notes || []).map((n) => `
            <div class="cc-thread-item">
              <div class="cc-thread-item-head"><strong>${esc(n.author_name)}</strong><span class="tabular">${esc(formatDate(n.created_at))}</span></div>
              <div>${esc(n.note_body)}</div>
            </div>
          `).join('')}
        </div>
      `
    );

    document.getElementById('dr-car-save').addEventListener('click', async () => {
      await apiPost('careers', {
        action: 'update',
        id: c.id,
        status: document.getElementById('dr-car-status').value,
        interview_date: document.getElementById('dr-car-int').value,
        experience_years: document.getElementById('dr-car-exp').value.trim(),
        skills: document.getElementById('dr-car-skills').value.trim(),
      });
      toast('Candidate updated.');
      await openCareerDrawer(c.id);
      if (CC.state.currentView === 'careers') CC.views.careers();
    });

    document.getElementById('dr-car-archive').addEventListener('click', async () => {
      await apiPost('careers', { action: c.is_archived ? 'restore' : 'archive', id: c.id });
      toast(c.is_archived ? 'Application restored.' : 'Application archived.');
      closeDrawer();
      if (CC.state.currentView === 'careers') CC.views.careers();
    });

    document.getElementById('dr-car-note-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const note = document.getElementById('dr-car-note-input').value.trim();
      if (!note) return;
      await apiPost('careers', { action: 'add_note', id: c.id, note });
      toast('Evaluation note saved.');
      await openCareerDrawer(c.id);
    });
  }
  CC.openCareerDrawer = openCareerDrawer;
})(window.RVIT_CC);
