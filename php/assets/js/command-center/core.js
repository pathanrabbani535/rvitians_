/* RVITians Command Center — Core Utilities, API Client, Drawer/Modal & RBAC Helpers */
window.RVIT_CC = (function () {
  const boot = window.RVIT_CC_BOOT || {};
  let csrfToken = boot.csrfToken || '';
  const apiBase = boot.apiBase || '../api/command_center.php';
  const uploadUrl = boot.uploadUrl || '../api/upload.php';
  const currentUser = boot.user || { permissions: [] };

  const state = {
    currentView: 'dashboard',
    overview: null,
    overviewRange: 'all',
    filters: {
      inquiries: { q: '', status: 'all', priority: 'all', service: 'all', date_from: '', date_to: '', sort_by: 'created_at', sort_dir: 'DESC', page: 1, per_page: 25, archived: false },
      requests: { q: '', status: 'all', priority: 'all', archived: false },
      active_projects: { q: '', status: 'all', archived: false },
      careers: { q: '', status: 'all', position: 'all', archived: false },
      clients: { q: '' },
      activity_logs: { q: '', action_filter: 'all', admin_user_id: '', date_from: '', date_to: '' },
    },
  };

  function esc(val) {
    const div = document.createElement('div');
    div.textContent = String(val ?? '');
    return div.innerHTML;
  }

  function can(permList) {
    const perms = currentUser.permissions || [];
    if (perms.includes('*')) return true;
    const needed = String(permList || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (needed.length === 0) return true;
    return needed.some((p) => perms.includes(p));
  }

  function toast(message, type = 'success') {
    const stack = document.getElementById('cc-toast-stack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = 'cc-toast ' + (type === 'error' ? 'is-error' : 'is-success');
    el.textContent = String(message || '');
    stack.appendChild(el);
    window.setTimeout(() => {
      el.remove();
    }, 3600);
  }

  async function apiGet(resource, params = {}) {
    const qs = new URLSearchParams({ resource });
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== false) {
        qs.set(k, v === true ? '1' : String(v));
      }
    });
    const res = await fetch(`${apiBase}?${qs.toString()}`, {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    });
    if (res.status === 401) {
      window.location.href = 'login.php';
      throw new Error('Session expired');
    }
    const json = await res.json();
    if (json && json.csrf_token) csrfToken = json.csrf_token;
    if (!res.ok || !json.ok) {
      throw new Error(json.error || 'Request failed');
    }
    return json;
  }

  async function apiPost(resource, payload = {}) {
    const body = Object.assign({}, payload, { csrf_token: csrfToken });
    const res = await fetch(`${apiBase}?resource=${encodeURIComponent(resource)}`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    });
    if (res.status === 401) {
      window.location.href = 'login.php';
      throw new Error('Session expired');
    }
    const json = await res.json();
    if (json && json.csrf_token) csrfToken = json.csrf_token;
    if (!res.ok || !json.ok) {
      throw new Error(json.error || 'Operation failed');
    }
    return json;
  }

  async function uploadFile(file, scope, extra = {}) {
    const fd = new FormData();
    fd.append('csrf_token', csrfToken);
    fd.append('scope', scope);
    fd.append('file', file);
    Object.entries(extra).forEach(([k, v]) => fd.append(k, String(v)));
    const res = await fetch(uploadUrl, { method: 'POST', credentials: 'same-origin', body: fd });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      throw new Error(json.error || 'File upload failed');
    }
    return json;
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(String(iso).replace(' ', 'T') + (String(iso).includes('T') ? '' : 'Z'));
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString(undefined, { month: 'short', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function formatBytes(bytes) {
    const n = Number(bytes || 0);
    if (!n) return '0 B';
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  }

  function stateTag(status) {
    const s = String(status || '').toLowerCase();
    const label = s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || 'Unknown';
    let cls = 'cc-state-neutral';
    if (['accepted', 'completed', 'deployed', 'deployment', 'hired', 'selected', 'published', 'open', 'ready', 'active'].includes(s)) {
      cls = 'cc-state-green';
    } else if (['new', 'pending_review', 'in_review', 'kickoff', 'in_progress', 'planning', 'design', 'development', 'in_development', 'shortlisted', 'interview_scheduled'].includes(s)) {
      cls = 'cc-state-blue';
    } else if (['questions_sent', 'in_proposal', 'proposal_sent', 'qa_review', 'testing', 'busy', 'waitlist', 'paused', 'high', 'on_hold', 'interview_completed', 'draft'].includes(s)) {
      cls = 'cc-state-amber';
    } else if (['declined', 'rejected', 'maintenance', 'urgent', 'blocked', 'closed', 'unpublished'].includes(s)) {
      cls = 'cc-state-red';
    } else if (['contacted', 'archived'].includes(s)) {
      cls = 'cc-state-indigo';
    }
    return `<span class="cc-state ${cls}">${esc(label)}</span>`;
  }

  function openDrawer(title, subtitle, html) {
    document.getElementById('cc-drawer-title').textContent = title;
    document.getElementById('cc-drawer-sub').textContent = subtitle || '';
    document.getElementById('cc-drawer-body').innerHTML = html;
    document.getElementById('cc-drawer-backdrop').classList.add('is-open');
  }

  function closeDrawer() {
    document.getElementById('cc-drawer-backdrop').classList.remove('is-open');
  }

  function openModal(title, html) {
    document.getElementById('cc-modal-title').textContent = title;
    document.getElementById('cc-modal-body').innerHTML = html;
    document.getElementById('cc-modal-backdrop').classList.add('is-open');
  }

  function closeModal() {
    document.getElementById('cc-modal-backdrop').classList.remove('is-open');
  }

  function skeletonHtml(rows = 5) {
    return Array.from({ length: rows }).map(() => '<div class="cc-skeleton-row"></div>').join('');
  }

  function exportUrl(dataset) {
    return `${apiBase}?resource=export&dataset=${encodeURIComponent(dataset)}`;
  }

  function backupUrl(format) {
    return `${apiBase}?resource=backup&format=${encodeURIComponent(format)}`;
  }

  function downloadAttachmentUrl(id) {
    return `${uploadUrl}?download=${encodeURIComponent(id)}`;
  }

  return {
    state,
    currentUser,
    apiBase,
    esc,
    can,
    toast,
    apiGet,
    apiPost,
    uploadFile,
    formatDate,
    formatBytes,
    stateTag,
    openDrawer,
    closeDrawer,
    openModal,
    closeModal,
    skeletonHtml,
    exportUrl,
    backupUrl,
    downloadAttachmentUrl,
    views: {},
    navigate: null,
    refreshBadges: null,
  };
})();
