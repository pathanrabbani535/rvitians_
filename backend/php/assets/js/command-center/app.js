/* RVITians Command Center — Application Bootstrap, Navigation, Global Search & Notifications */
(function (CC) {
  const { esc, can, apiGet, apiPost, toast, skeletonHtml, closeDrawer, closeModal, formatDate } = CC;

  const VIEW_META = {
    dashboard: ['Overview', 'Dashboard'],
    inquiries: ['Business Operations', 'Contact Inquiries'],
    requests: ['Business Operations', 'Project Requests'],
    active_projects: ['Business Operations', 'Active Projects'],
    clients: ['Business Operations', 'Clients & Leads'],
    careers: ['People & Recruitment', 'Career Applications'],
    positions: ['People & Recruitment', 'Open Positions'],
    portfolio: ['Website Management', 'Portfolio Projects'],
    services: ['Website Management', 'Services'],
    faqs: ['Website Management', 'FAQs'],
    company: ['Website Management', 'Company Info'],
    socials: ['Website Management', 'Social Media'],
    talksy: ['Products', 'Talksy AI'],
    admin_users: ['System', 'Admin Users & Roles'],
    activity_logs: ['System', 'Security & Logs'],
    settings: ['System', 'Settings & Backups'],
  };

  function renderNotificationsPopover(items, unreadCount) {
    const notifCount = document.getElementById('cc-notif-count');
    const unread = Number(unreadCount || 0);
    if (notifCount) notifCount.textContent = unread > 0 ? String(unread) : '';

    const notifPop = document.getElementById('cc-notif-popover');
    if (!notifPop) return;

    const list = Array.isArray(items) ? items : [];
    notifPop.innerHTML = `
      <div class="cc-popover-head">
        <span>Notifications (${unread} unread)</span>
        ${unread > 0 ? '<button type="button" id="cc-notif-mark-all" class="cc-btn cc-btn-sm">Mark all read</button>' : '<span class="cc-meta-line">All caught up</span>'}
      </div>
      ${list.length === 0
        ? '<div class="cc-empty" style="padding:20px;">No notifications recorded yet.</div>'
        : list.map((n) => {
          const isUnread = !Number(n.is_read);
          return `
            <div class="cc-notif-item ${isUnread ? 'is-unread' : ''}">
              ${isUnread ? '<span class="cc-notif-dot" aria-hidden="true"></span>' : ''}
              <button type="button" class="cc-notif-main" data-notif-id="${n.id}" data-notif-type="${esc(n.entity_type || n.category)}" data-notif-entity-id="${Number(n.entity_id || 0)}">
                <strong>${esc(n.title)}</strong>
                <span>${esc(n.subtitle)} &middot; ${esc(formatDate(n.created_at))}</span>
              </button>
              ${isUnread ? `<button type="button" class="cc-btn cc-btn-sm" data-notif-read="${n.id}" title="Mark as read">&check;</button>` : ''}
            </div>
          `;
        }).join('')}
    `;

    document.getElementById('cc-notif-mark-all')?.addEventListener('click', async (e) => {
      e.stopPropagation();
      try {
        const res = await apiPost('notifications', { action: 'mark_all_read' });
        renderNotificationsPopover(res.items, res.unreadCount);
      } catch (err) {
        toast(err.message || 'Unable to mark notifications read.', 'error');
      }
    });

    notifPop.querySelectorAll('[data-notif-read]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = Number(btn.getAttribute('data-notif-read'));
        try {
          const res = await apiPost('notifications', { action: 'mark_read', id });
          renderNotificationsPopover(res.items, res.unreadCount);
        } catch (err) {
          toast(err.message || 'Unable to update notification.', 'error');
        }
      });
    });

    notifPop.querySelectorAll('[data-notif-type]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        notifPop.classList.remove('is-open');
        const notifId = Number(btn.getAttribute('data-notif-id'));
        const type = btn.getAttribute('data-notif-type');
        const entityId = Number(btn.getAttribute('data-notif-entity-id'));
        if (notifId > 0) {
          apiPost('notifications', { action: 'mark_read', id: notifId })
            .then((res) => renderNotificationsPopover(res.items, res.unreadCount))
            .catch(() => {});
        }
        if (type === 'inquiry' && entityId > 0) CC.openInquiryDrawer(entityId);
        else if (type === 'project_request' && entityId > 0) CC.openRequestDrawer(entityId);
        else if (type === 'career_application' && entityId > 0) CC.openCareerDrawer(entityId);
        else if (type === 'active_project' && entityId > 0) CC.openActiveProjectDrawer(entityId);
        else if (type === 'security') navigate('activity_logs');
      });
    });
  }

  function refreshBadges(overview) {
    if (!overview || !overview.badges) return;
    const b = overview.badges;
    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = Number(val) > 0 ? String(val) : '';
    };
    set('badge-inquiries', b.inquiries);
    set('badge-requests', b.requests);
    set('badge-careers', b.careers);
    set('badge-active-projects', b.activeProjects);

    renderNotificationsPopover(overview.notifications || [], overview.unreadNotificationsCount || 0);
  }
  CC.refreshBadges = refreshBadges;

  async function navigate(viewName, filterPatch = null) {
    if (!CC.views[viewName]) viewName = 'dashboard';
    CC.state.currentView = viewName;

    if (filterPatch && CC.state.filters[viewName]) {
      Object.assign(CC.state.filters[viewName], filterPatch);
      if ('page' in CC.state.filters[viewName] && !('page' in filterPatch)) {
        CC.state.filters[viewName].page = 1;
      }
    }

    const layout = document.getElementById('cc-layout');
    layout.classList.remove('is-mobile-open');

    document.querySelectorAll('.cc-nav-item[data-nav]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-nav') === viewName);
    });

    const [sec, page] = VIEW_META[viewName] || ['Command Center', viewName];
    document.getElementById('cc-crumb-section').textContent = sec;
    document.getElementById('cc-crumb-page').textContent = page;

    const vp = document.getElementById('cc-viewport');
    vp.innerHTML = skeletonHtml(6);

    try {
      await CC.views[viewName]();
    } catch (err) {
      vp.innerHTML = `<div class="cc-alert cc-alert-error">${esc(err.message || 'Unable to load this module.')}</div>`;
      toast(err.message || 'Failed to load view.', 'error');
    }
  }
  CC.navigate = navigate;

  document.addEventListener('DOMContentLoaded', () => {
    const layout = document.getElementById('cc-layout');

    // Enforce RBAC visibility on sidebar items
    document.querySelectorAll('.cc-nav-item[data-perm]').forEach((btn) => {
      if (!can(btn.getAttribute('data-perm'))) {
        btn.classList.add('is-hidden');
      }
    });

    // Restore sidebar collapsed preference
    if (localStorage.getItem('rvit_cc_sidebar') === 'collapsed') {
      layout.classList.add('is-collapsed');
    }

    document.getElementById('btn-sidebar-collapse')?.addEventListener('click', () => {
      layout.classList.toggle('is-collapsed');
      localStorage.setItem('rvit_cc_sidebar', layout.classList.contains('is-collapsed') ? 'collapsed' : 'expanded');
    });

    document.getElementById('btn-mobile-menu')?.addEventListener('click', () => {
      layout.classList.toggle('is-mobile-open');
    });

    document.getElementById('cc-mobile-backdrop')?.addEventListener('click', () => {
      layout.classList.remove('is-mobile-open');
    });

    // Navigation clicks
    document.querySelectorAll('.cc-nav-item[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.getAttribute('data-nav')));
    });

    // Theme toggle
    document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('rvit_cc_theme', next);
    });

    // Sign out
    document.getElementById('btn-sign-out')?.addEventListener('click', async () => {
      try {
        await apiPost('auth', { action: 'logout' });
      } catch {
        // Always redirect to login
      }
      window.location.href = 'login.php';
    });

    // Drawer & modal closing
    document.getElementById('cc-drawer-close')?.addEventListener('click', closeDrawer);
    document.getElementById('cc-drawer-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'cc-drawer-backdrop') closeDrawer();
    });
    document.getElementById('cc-modal-close')?.addEventListener('click', closeModal);
    document.getElementById('cc-modal-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'cc-modal-backdrop') closeModal();
    });

    // Notifications popover
    const notifBtn = document.getElementById('btn-notifications');
    const notifPop = document.getElementById('cc-notif-popover');
    notifBtn?.addEventListener('click', async (e) => {
      e.stopPropagation();
      const willOpen = !notifPop.classList.contains('is-open');
      notifPop.classList.toggle('is-open');
      if (willOpen) {
        try {
          const res = await apiGet('notifications');
          renderNotificationsPopover(res.items, res.unreadCount);
        } catch {
          // Keep cached list if offline
        }
      }
    });

    // Global Search with debounce and '/' keyboard shortcut
    const searchInput = document.getElementById('cc-global-search');
    const searchPop = document.getElementById('cc-search-popover');
    let searchTimer = null;

    searchInput?.addEventListener('input', () => {
      window.clearTimeout(searchTimer);
      const q = searchInput.value.trim();
      if (q.length < 2) {
        searchPop.classList.remove('is-open');
        return;
      }
      searchTimer = window.setTimeout(async () => {
        try {
          const res = await apiGet('search', { q });
          const r = res.results || {};
          const rows = [];
          (r.inquiries || []).forEach((x) => rows.push({ kind: 'inquiry', id: x.id, title: `${x.reference_id} · ${x.full_name}`, sub: `Inquiry · ${x.email}` }));
          (r.requests || []).forEach((x) => rows.push({ kind: 'request', id: x.id, title: `${x.reference_id} · ${x.client_name}`, sub: `Project Request · ${x.project_title || x.project_type}` }));
          (r.activeProjects || []).forEach((x) => rows.push({ kind: 'active_project', id: x.id, title: `${x.project_code} · ${x.title}`, sub: `Active Project · ${x.progress_percent}%` }));
          (r.careers || []).forEach((x) => rows.push({ kind: 'career', id: x.id, title: `${x.reference_id} · ${x.full_name}`, sub: `Candidate · ${x.track}` }));
          (r.portfolio || []).forEach((x) => rows.push({ kind: 'portfolio', id: x.id, title: x.title, sub: `Portfolio · ${x.category}` }));

          searchPop.innerHTML = rows.length === 0
            ? '<div class="cc-empty" style="padding:18px;">No matching records found.</div>'
            : rows.map((row) => `
              <button type="button" class="cc-popover-item" data-sr-kind="${row.kind}" data-sr-id="${row.id}">
                <strong>${esc(row.title)}</strong>
                <span>${esc(row.sub)}</span>
              </button>
            `).join('');
          searchPop.classList.add('is-open');

          searchPop.querySelectorAll('[data-sr-kind]').forEach((btn) => {
            btn.addEventListener('click', () => {
              searchPop.classList.remove('is-open');
              const kind = btn.getAttribute('data-sr-kind');
              const id = Number(btn.getAttribute('data-sr-id'));
              if (kind === 'inquiry') CC.openInquiryDrawer(id);
              else if (kind === 'request') CC.openRequestDrawer(id);
              else if (kind === 'active_project') CC.openActiveProjectDrawer(id);
              else if (kind === 'career') CC.openCareerDrawer(id);
              else if (kind === 'portfolio') navigate('portfolio');
            });
          });
        } catch {
          searchPop.classList.remove('is-open');
        }
      }, 220);
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('#cc-notif-popover') && !e.target.closest('#btn-notifications')) {
        notifPop?.classList.remove('is-open');
      }
      if (!e.target.closest('.cc-search-wrap')) {
        searchPop?.classList.remove('is-open');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeDrawer();
        closeModal();
        notifPop?.classList.remove('is-open');
        searchPop?.classList.remove('is-open');
      }
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName || '')) {
        e.preventDefault();
        searchInput?.focus();
      }
    });

    // Boot initial view
    navigate('dashboard');
  });
})(window.RVIT_CC);
