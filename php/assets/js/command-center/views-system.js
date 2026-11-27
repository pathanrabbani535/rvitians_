/* RVITians Command Center — System Administration (Admin Users & RBAC, Audit Logs, Password, Backup Manifest & Verifier) */
(function (CC) {
  const { esc, apiGet, apiPost, toast, formatDate, stateTag, openModal, closeModal, exportUrl, backupUrl } = CC;

  function setView(html) {
    document.getElementById('cc-viewport').innerHTML = html;
  }

  // =========================================================================
  // 1. ADMIN USERS & ROLES (RBAC)
  // =========================================================================
  CC.views.admin_users = async function renderAdminUsers() {
    const res = await apiGet('admin_users');
    const users = res.users || [];
    const roles = res.roles || {};

    setView(`
      <div class="cc-view-head">
        <div>
          <h1 class="cc-view-title">Admin Users &amp; Role-Based Access</h1>
          <p class="cc-view-sub">Manage team accounts across Super Admin, Operations Manager, HR Manager, Content Manager, and Developer roles.</p>
        </div>
        <button type="button" class="cc-btn cc-btn-primary" id="btn-add-admin">+ Add Admin Account</button>
      </div>

      <div class="cc-panel">
        <div class="cc-table-wrap">
          <table class="cc-table">
            <thead><tr><th>User</th><th>Role</th><th>Status</th><th class="num">Active Sessions</th><th>Last Sign-In</th><th>Actions</th></tr></thead>
            <tbody>
              ${users.map((u) => `
                <tr style="cursor:default;">
                  <td><strong>${esc(u.full_name)}</strong><div class="cc-meta-line">${esc(u.email)}</div></td>
                  <td>${esc(u.role_label)}</td>
                  <td>${u.is_active ? stateTag('active') : stateTag('closed')}</td>
                  <td class="num">${esc(u.active_sessions)}</td>
                  <td class="tabular cc-meta-line">${esc(formatDate(u.last_login_at))}</td>
                  <td>
                    <div class="cc-actions-row">
                      <button type="button" class="cc-btn cc-btn-sm" data-edit-user="${u.id}">Edit</button>
                      <button type="button" class="cc-btn cc-btn-sm cc-btn-danger" data-revoke-user="${u.id}">Revoke Sessions</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `);

    const openUserModal = (u = null) => {
      openModal(u ? `Edit Admin: ${u.full_name}` : 'Create Admin Account', `
        <form id="form-admin-user">
          <input type="hidden" name="id" value="${u ? u.id : 0}">
          <div class="cc-field"><label>Full Name *</label><input name="full_name" class="cc-input" value="${esc(u?.full_name || '')}" required></div>
          <div class="cc-field"><label>Work Email *</label><input name="email" type="email" class="cc-input" value="${esc(u?.email || '')}" required></div>
          <div class="cc-form-grid">
            <div class="cc-field">
              <label>Role</label>
              <select name="role" class="cc-select">
                ${Object.entries(roles).map(([k, label]) => `<option value="${esc(k)}" ${(u?.role || 'developer') === k ? 'selected' : ''}>${esc(label)}</option>`).join('')}
              </select>
            </div>
            <div class="cc-field">
              <label>Account Status</label>
              <select name="is_active" class="cc-select">
                <option value="1" ${(!u || u.is_active) ? 'selected' : ''}>Active</option>
                <option value="0" ${(u && !u.is_active) ? 'selected' : ''}>Disabled</option>
              </select>
            </div>
          </div>
          <div class="cc-field">
            <label>${u ? 'Reset Password (leave blank to keep current)' : 'Initial Password (min 10 characters) *'}</label>
            <input name="password" type="password" class="cc-input" ${u ? '' : 'required'} minlength="10" autocomplete="new-password">
          </div>
          <div class="cc-modal-foot" style="padding:12px 0 0;">
            <button type="button" class="cc-btn" id="usr-cancel">Cancel</button>
            <button type="submit" class="cc-btn cc-btn-primary">Save Account</button>
          </div>
        </form>
      `);
      document.getElementById('usr-cancel').addEventListener('click', closeModal);
      document.getElementById('form-admin-user').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        await apiPost('admin_users', {
          action: 'save',
          id: Number(fd.get('id') || 0),
          full_name: fd.get('full_name'),
          email: fd.get('email'),
          role: fd.get('role'),
          is_active: fd.get('is_active') === '1',
          password: fd.get('password'),
        });
        closeModal();
        toast('Admin account saved.');
        CC.views.admin_users();
      });
    };

    document.getElementById('btn-add-admin').addEventListener('click', () => openUserModal(null));
    document.querySelectorAll('[data-edit-user]').forEach((b) => {
      b.addEventListener('click', () => openUserModal(users.find((x) => Number(x.id) === Number(b.getAttribute('data-edit-user')))));
    });
    document.querySelectorAll('[data-revoke-user]').forEach((b) => {
      b.addEventListener('click', async () => {
        await apiPost('admin_users', { action: 'revoke_sessions', id: Number(b.getAttribute('data-revoke-user')) });
        toast('All active sessions revoked for user.');
        CC.views.admin_users();
      });
    });
  };

  // =========================================================================
  // 2. SECURITY & ACTIVITY AUDIT LOGS
  // =========================================================================
  CC.views.activity_logs = async function renderActivityLogs() {
    const f = CC.state.filters.activity_logs;
    const res = await apiGet('activity_logs', f);
    const items = res.items || [];
    const adminUsers = res.adminUsers || [];
    const posture = res.posture || {};

    setView(`
      <div class="cc-view-head">
        <div>
          <h1 class="cc-view-title">Security &amp; Activity Logs</h1>
          <p class="cc-view-sub">Immutable MySQL audit trail recording sign-ins, triage updates, CMS changes, and backup exports.</p>
        </div>
        <a class="cc-btn" href="${exportUrl('activity_logs')}">Export Logs CSV</a>
      </div>

      <div class="cc-kpi-grid">
        <div class="cc-kpi-card" style="cursor:default;"><span class="cc-kpi-label">Active Admin Sessions</span><span class="cc-kpi-val">${esc(posture.activeSessions || 0)}</span></div>
        <div class="cc-kpi-card" style="cursor:default;"><span class="cc-kpi-label">Failed Sign-Ins (24h)</span><span class="cc-kpi-val" style="color:${(posture.failedLogins24h || 0) > 5 ? 'var(--cc-red)' : 'var(--cc-text)'};">${esc(posture.failedLogins24h || 0)}</span></div>
        <div class="cc-kpi-card" style="cursor:default;"><span class="cc-kpi-label">PHP / MySQL</span><span class="cc-kpi-val" style="font-size:15px; padding-top:6px;">PHP ${esc(posture.phpVersion || '')}</span><span class="cc-kpi-meta">${esc(posture.mysqlVersion || '')}</span></div>
        <div class="cc-kpi-card" style="cursor:default;"><span class="cc-kpi-label">Uploads Directory</span><span class="cc-kpi-val" style="font-size:16px; padding-top:5px;">${posture.uploadsWritable ? stateTag('ready') : stateTag('blocked')}</span></div>
      </div>

      <div class="cc-toolbar" style="flex-wrap:wrap; gap:10px;">
        <div class="cc-toolbar-left" style="flex-wrap:wrap;">
          <input id="log-q" type="search" class="cc-input" placeholder="Search actor, action, IP, entity..." value="${esc(f.q)}">
          <select id="log-action" class="cc-select">
            <option value="all" ${f.action_filter === 'all' ? 'selected' : ''}>All Actions</option>
            <option value="AUTH" ${f.action_filter === 'AUTH' ? 'selected' : ''}>Authentication</option>
            <option value="REQUEST" ${f.action_filter === 'REQUEST' ? 'selected' : ''}>Project Requests</option>
            <option value="ACTIVE_PROJECT" ${f.action_filter === 'ACTIVE_PROJECT' ? 'selected' : ''}>Active Projects</option>
            <option value="INQUIRY" ${f.action_filter === 'INQUIRY' ? 'selected' : ''}>Inquiries</option>
            <option value="CAREER" ${f.action_filter === 'CAREER' ? 'selected' : ''}>Careers</option>
            <option value="PORTFOLIO" ${f.action_filter === 'PORTFOLIO' ? 'selected' : ''}>Portfolio CMS</option>
            <option value="BACKUP" ${f.action_filter === 'BACKUP' ? 'selected' : ''}>Backups</option>
          </select>
          <select id="log-admin" class="cc-select">
            <option value="">All Administrators</option>
            ${adminUsers.map((u) => `<option value="${u.id}" ${String(f.admin_user_id) === String(u.id) ? 'selected' : ''}>${esc(u.full_name)} (${esc(u.role)})</option>`).join('')}
          </select>
          <input id="log-from" type="date" class="cc-input" style="max-width:145px;" value="${esc(f.date_from)}" title="From Date">
          <input id="log-to" type="date" class="cc-input" style="max-width:145px;" value="${esc(f.date_to)}" title="To Date">
          <button type="button" id="log-reset" class="cc-btn cc-btn-sm">Reset</button>
        </div>
        <span class="cc-meta-line tabular">${items.length} event(s)</span>
      </div>

      <div class="cc-panel">
        <div class="cc-table-wrap">
          <table class="cc-table">
            <thead><tr><th>Timestamp</th><th>Actor</th><th>Action</th><th>Target</th><th>IP Address</th></tr></thead>
            <tbody>
              ${items.length === 0
                ? '<tr><td colspan="5" class="cc-meta-line" style="padding:20px; text-align:center;">No audit log events match current filters.</td></tr>'
                : items.map((l) => `
                  <tr style="cursor:default;">
                    <td class="tabular cc-meta-line">${esc(formatDate(l.created_at))}</td>
                    <td><strong>${esc(l.actor_name)}</strong><div class="cc-meta-line">${esc(l.actor_role)}</div></td>
                    <td class="mono" style="font-size:12px;">${esc(l.action)}</td>
                    <td class="cc-meta-line">${esc(l.entity_type)} ${l.entity_ref ? '&middot; ' + esc(l.entity_ref) : ''}</td>
                    <td class="mono cc-meta-line">${esc(l.ip_address)}</td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `);

    const apply = () => {
      f.q = document.getElementById('log-q').value.trim();
      f.action_filter = document.getElementById('log-action').value;
      f.admin_user_id = document.getElementById('log-admin').value;
      f.date_from = document.getElementById('log-from').value;
      f.date_to = document.getElementById('log-to').value;
      CC.views.activity_logs();
    };
    document.getElementById('log-q').addEventListener('change', apply);
    document.getElementById('log-action').addEventListener('change', apply);
    document.getElementById('log-admin').addEventListener('change', apply);
    document.getElementById('log-from').addEventListener('change', apply);
    document.getElementById('log-to').addEventListener('change', apply);
    document.getElementById('log-reset').addEventListener('click', () => {
      f.q = '';
      f.action_filter = 'all';
      f.admin_user_id = '';
      f.date_from = '';
      f.date_to = '';
      CC.views.activity_logs();
    });
  };

  // =========================================================================
  // 3. SETTINGS, PASSWORD MANAGEMENT, BACKUP MANIFEST & INTEGRITY VERIFIER
  // =========================================================================
  CC.views.settings = async function renderSettings() {
    const res = await apiGet('settings');
    const posture = res.posture || {};
    const manifest = res.backupManifest || null;
    const canManageSystem = !!res.canManageSystem;

    setView(`
      <div class="cc-view-head">
        <div>
          <h1 class="cc-view-title">Settings, Security &amp; Backups</h1>
          <p class="cc-view-sub">Rotate your administrator password, inspect applied SQL migrations, verify backup integrity, and download database snapshots.</p>
        </div>
      </div>

      <div class="cc-grid-2">
        <section class="cc-panel">
          <div class="cc-panel-head"><h2 class="cc-panel-title">Change My Password</h2></div>
          <form id="form-change-pass" class="cc-panel-body">
            <div class="cc-field"><label>Current Password</label><input name="current_password" type="password" class="cc-input" required autocomplete="current-password"></div>
            <div class="cc-field"><label>New Password (minimum 10 characters)</label><input name="new_password" type="password" class="cc-input" required minlength="10" autocomplete="new-password"></div>
            <div class="cc-field"><label>Confirm New Password</label><input name="confirm_password" type="password" class="cc-input" required minlength="10" autocomplete="new-password"></div>
            <button type="submit" class="cc-btn cc-btn-primary">Update Password</button>
          </form>
        </section>

        <section class="cc-panel">
          <div class="cc-panel-head"><h2 class="cc-panel-title">Database Backups &amp; Verification</h2></div>
          <div class="cc-panel-body">
            ${canManageSystem ? `
              <p class="cc-view-sub" style="margin-bottom:14px;">
                Generate pure-PHP logical snapshots directly from MySQL via PDO (works on shared cPanel hosting without shell <code>mysqldump</code> access).
              </p>
              <div class="cc-actions-row" style="margin-bottom:16px;">
                <a class="cc-btn cc-btn-primary" href="${backupUrl('sql')}">Download Full SQL Backup (.sql)</a>
                <a class="cc-btn" href="${backupUrl('json')}">Download JSON Snapshot (.json)</a>
              </div>

              ${manifest ? `
                <div style="border-top:1px solid var(--cc-border); padding-top:12px; margin-bottom:14px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <span class="cc-meta-line"><strong>Live Database Manifest</strong> (${esc(manifest.tableCount)} tables &middot; ${esc(manifest.totalRows)} total rows)</span>
                  </div>
                  <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(175px, 1fr)); gap:6px; font-size:11.5px;">
                    ${Object.entries(manifest.tables || {}).map(([tbl, cnt]) => `
                      <div style="display:flex; justify-content:space-between; background:var(--cc-bg-subtle); border:1px solid var(--cc-border); border-radius:4px; padding:4px 8px;">
                        <span class="mono">${esc(tbl)}</span>
                        <strong class="tabular">${esc(cnt)}</strong>
                      </div>
                    `).join('')}
                  </div>
                </div>
              ` : ''}

              <div style="border-top:1px solid var(--cc-border); padding-top:12px; margin-bottom:14px;">
                <label class="cc-meta-line" style="display:block; margin-bottom:6px;"><strong>Verify JSON Backup Integrity (SHA-256 Checksum)</strong></label>
                <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                  <input id="backup-verify-file" type="file" accept=".json" class="cc-input" style="max-width:260px;">
                  <button type="button" id="btn-verify-backup" class="cc-btn">Verify Snapshot</button>
                </div>
                <div id="backup-verify-result" style="margin-top:8px; font-size:12.5px;"></div>
              </div>
            ` : '<p class="cc-meta-line">Database backup downloads are restricted to Super Admin accounts.</p>'}

            <div style="border-top:1px solid var(--cc-border); padding-top:12px;">
              <div class="cc-meta-line" style="margin-bottom:6px;">Applied SQL Migrations</div>
              ${(posture.migrations || []).map((m) => `
                <div style="display:flex; justify-content:space-between; font-size:12.5px; padding:4px 0;">
                  <span class="mono">${esc(m.version)}</span>
                  <span class="tabular cc-meta-line">${esc(formatDate(m.applied_at))}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </section>
      </div>
    `);

    if (canManageSystem) {
      const verifyBtn = document.getElementById('btn-verify-backup');
      const verifyFile = document.getElementById('backup-verify-file');
      const verifyOut = document.getElementById('backup-verify-result');
      verifyBtn?.addEventListener('click', () => {
        const f = verifyFile?.files?.[0];
        if (!f) {
          toast('Select a downloaded .json snapshot file first.', 'error');
          return;
        }
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const parsed = JSON.parse(String(reader.result || '{}'));
            const vr = await apiPost('settings', { action: 'verify_backup', backup: parsed });
            verifyOut.innerHTML = `
              <div style="padding:10px; border-radius:6px; border:1px solid var(--cc-border); background:var(--cc-bg-subtle);">
                <div>${stateTag('ready')} <strong>Integrity Verified</strong> &middot; ${esc(vr.totalRecords)} records</div>
                <div class="cc-meta-line mono" style="margin-top:4px;">SHA-256: ${esc(vr.checksumSha256)}</div>
                <div class="cc-meta-line">Snapshot timestamp: ${esc(formatDate(vr.generatedAt))}</div>
              </div>
            `;
            toast('Backup integrity check passed.');
          } catch (err) {
            verifyOut.innerHTML = `<div style="color:var(--cc-red);">${esc(err.message || 'Invalid JSON backup snapshot.')}</div>`;
            toast(err.message || 'Verification failed.', 'error');
          }
        };
        reader.readAsText(f);
      });
    }

    document.getElementById('form-change-pass').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const np = String(fd.get('new_password') || '');
      const cp = String(fd.get('confirm_password') || '');
      if (np !== cp) {
        toast('New password and confirmation do not match.', 'error');
        return;
      }
      await apiPost('settings', {
        action: 'change_password',
        current_password: fd.get('current_password'),
        new_password: np,
      });
      e.target.reset();
      toast('Password updated successfully.');
    });
  };
})(window.RVIT_CC);
