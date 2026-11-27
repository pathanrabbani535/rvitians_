import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Download, KeyRound, Plus, RefreshCw, Save, ShieldCheck } from 'lucide-react';
import type { CcAdminUser, CcAuditLog, CcSystemSettings } from '../../server/rvitCommandCenterStore';
import {
  ccFetch,
  CcModal,
  CcStatusBadge,
  formatDateTime,
  getAuthHeaders,
  type CcSharedViewProps,
} from './ccClient';
import { withBasePath } from '../../utils/basePath';

// ============================================================================
// 1. Admin Users & RBAC Roles
// ============================================================================
export function AdminUsersView({ onNotify, onAuthLost }: CcSharedViewProps) {
  const [users, setUsers] = useState<CcAdminUser[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<CcAdminUser['role']>('operations_manager');

  const [newPassphrase, setNewPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await ccFetch<{ users: CcAdminUser[] }>('/api/rvit/cc/users');
    if (res.status === 401) {
      onAuthLost();
      return;
    }
    if (res.ok) setUsers(res.data.users || []);
  }, [onAuthLost]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleAddUser(e: FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || busy) return;
    setBusy(true);
    const res = await ccFetch<{ user: CcAdminUser }>('/api/rvit/cc/users', {
      method: 'POST',
      body: JSON.stringify({ fullName: fullName.trim(), email: email.trim(), role }),
    });
    setBusy(false);
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to add admin user.', 'error');
      return;
    }
    setCreateOpen(false);
    setFullName('');
    setEmail('');
    onNotify(`Added ${res.data.user.fullName}.`, 'success');
    await load();
  }

  async function handleToggleUser(u: CcAdminUser) {
    const nextStatus = u.status === 'active' ? 'suspended' : 'active';
    const res = await ccFetch(`/api/rvit/cc/users/${encodeURIComponent(u.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      onNotify(`${u.fullName} is now ${nextStatus}.`, 'success');
      await load();
    }
  }

  async function handleRoleChange(u: CcAdminUser, nextRole: CcAdminUser['role']) {
    const res = await ccFetch(`/api/rvit/cc/users/${encodeURIComponent(u.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ role: nextRole }),
    });
    if (res.ok) {
      onNotify(`Updated role for ${u.fullName}.`, 'success');
      await load();
    }
  }

  async function handleRotatePassphrase(e: FormEvent) {
    e.preventDefault();
    if (newPassphrase !== confirmPassphrase) {
      onNotify('Passphrases do not match.', 'error');
      return;
    }
    setBusy(true);
    const res = await ccFetch('/api/rvit/cc/password', {
      method: 'POST',
      body: JSON.stringify({ newPassphrase }),
    });
    setBusy(false);
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to rotate passphrase.', 'error');
      return;
    }
    setNewPassphrase('');
    setConfirmPassphrase('');
    onNotify('Administrator passphrase rotated securely.', 'success');
  }

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Admin Users &amp; RBAC Roles</h1>
          <p className="cc-view-sub">Manage Command Center operators, role permissions, account status, and passphrase rotation.</p>
        </div>
        <button type="button" className="cc-btn cc-btn-primary" onClick={() => setCreateOpen(true)}>
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add Admin User</span>
        </button>
      </div>

      <div className="cc-panel" style={{ marginBottom: 18 }}>
        <div className="cc-table-wrap">
          <table className="cc-table">
            <thead>
              <tr>
                <th>Operator</th>
                <th>RBAC Role</th>
                <th>Status</th>
                <th className="num">Last Login</th>
                <th className="num">Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <strong>{u.fullName}</strong>
                    <div className="cc-meta-line">{u.email}</div>
                  </td>
                  <td>
                    <select
                      aria-label={`Role for ${u.fullName}`}
                      className="cc-select"
                      style={{ width: 'auto', minWidth: 165 }}
                      value={u.role}
                      onChange={(e) => void handleRoleChange(u, e.target.value as CcAdminUser['role'])}
                    >
                      <option value="super_admin">Super Admin</option>
                      <option value="operations_manager">Operations Manager</option>
                      <option value="developer_lead">Developer Lead</option>
                      <option value="recruiter">Recruiter</option>
                    </select>
                  </td>
                  <td>
                    <CcStatusBadge status={u.status === 'active' ? 'active' : 'closed'} label={u.status === 'active' ? 'Active' : 'Suspended'} />
                  </td>
                  <td className="num">{formatDateTime(u.lastLoginAt)}</td>
                  <td className="num">
                    <button
                      type="button"
                      className={`cc-btn cc-btn-sm ${u.status === 'active' ? 'cc-btn-danger' : 'cc-btn-success'}`}
                      onClick={() => void handleToggleUser(u)}
                    >
                      {u.status === 'active' ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <form className="cc-panel" onSubmit={(e) => void handleRotatePassphrase(e)}>
        <div className="cc-panel-head">
          <h2 className="cc-panel-title">Rotate Console Passphrase</h2>
          <KeyRound className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="cc-panel-body">
          <div className="cc-form-grid">
            <div className="cc-field">
              <label htmlFor="rot-pass-1">New Passphrase (min 10 chars)</label>
              <input
                id="rot-pass-1"
                type="password"
                minLength={10}
                required
                className="cc-input"
                value={newPassphrase}
                onChange={(e) => setNewPassphrase(e.target.value)}
              />
            </div>
            <div className="cc-field">
              <label htmlFor="rot-pass-2">Confirm Passphrase</label>
              <input
                id="rot-pass-2"
                type="password"
                minLength={10}
                required
                className="cc-input"
                value={confirmPassphrase}
                onChange={(e) => setConfirmPassphrase(e.target.value)}
              />
            </div>
          </div>
          <button type="submit" className="cc-btn cc-btn-primary" disabled={busy}>
            Update Passphrase
          </button>
        </div>
      </form>

      <CcModal
        open={createOpen}
        title="Provision Admin Operator"
        onClose={() => setCreateOpen(false)}
        footer={
          <>
            <button type="button" className="cc-btn" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="add-adm-form" className="cc-btn cc-btn-primary" disabled={busy}>
              Create Operator
            </button>
          </>
        }
      >
        <form id="add-adm-form" onSubmit={(e) => void handleAddUser(e)}>
          <div className="cc-field">
            <label htmlFor="adm-name">Full Name</label>
            <input id="adm-name" required className="cc-input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div className="cc-field">
            <label htmlFor="adm-email">Work Email</label>
            <input id="adm-email" type="email" required className="cc-input" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="cc-field">
            <label htmlFor="adm-role">Assigned Role</label>
            <select id="adm-role" className="cc-select" value={role} onChange={(e) => setRole(e.target.value as CcAdminUser['role'])}>
              <option value="super_admin">Super Admin</option>
              <option value="operations_manager">Operations Manager</option>
              <option value="developer_lead">Developer Lead</option>
              <option value="recruiter">Recruiter</option>
            </select>
          </div>
        </form>
      </CcModal>
    </div>
  );
}

// ============================================================================
// 2. Security & Activity Logs
// ============================================================================
export function AuditLogsView({ onAuthLost }: CcSharedViewProps) {
  const [logs, setLogs] = useState<CcAuditLog[]>([]);
  const [q, setQ] = useState('');
  const [actor, setActor] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ q, actor, dateFrom });
    const res = await ccFetch<{ logs: CcAuditLog[] }>(`/api/rvit/cc/audit?${params.toString()}`);
    setLoading(false);
    if (res.status === 401) {
      onAuthLost();
      return;
    }
    if (res.ok) setLogs(res.data.logs || []);
  }, [q, actor, dateFrom, onAuthLost]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Security &amp; Activity Audit Logs</h1>
          <p className="cc-view-sub">Immutable operational trail capturing logins, triage updates, CMS publishes, social channel edits, and backups.</p>
        </div>
        <button type="button" className="cc-btn" onClick={() => void load()}>
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      <div className="cc-toolbar">
        <div className="cc-toolbar-left">
          <input
            aria-label="Search audit logs"
            type="search"
            className="cc-input"
            placeholder="Search action, reference, summary..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <input
            aria-label="Filter by actor"
            className="cc-input"
            placeholder="Actor (e.g. Admin)"
            value={actor}
            onChange={(e) => setActor(e.target.value)}
          />
          <input
            aria-label="Filter audit logs from date"
            type="date"
            className="cc-input"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
        </div>
        <span className="cc-meta-line cc-tabular">{logs.length} events</span>
      </div>

      <div className="cc-panel">
        <div className="cc-table-wrap">
          <table className="cc-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Summary</th>
                <th className="num">IP</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="cc-empty">
                    Loading audit stream...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="cc-empty">
                    No matching security events.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td className="cc-tabular">{formatDateTime(log.createdAt)}</td>
                    <td>
                      <strong>{log.actor}</strong>
                      <div className="cc-meta-line">{log.role}</div>
                    </td>
                    <td>
                      <CcStatusBadge status={log.action.includes('FAIL') || log.action.includes('DELETE') ? 'red' : 'blue'} label={log.action} />
                    </td>
                    <td className="cc-tabular">{log.entityRef}</td>
                    <td>{log.summary}</td>
                    <td className="num">{log.ipAddress}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. Settings & Database Backups (with SHA-256 Verifier)
// ============================================================================
export function SettingsBackupsView({ onNotify, onAuthLost }: CcSharedViewProps) {
  const [settings, setSettings] = useState<CcSystemSettings | null>(null);
  const [manifest, setManifest] = useState<{
    lastBackupAt: string | null;
    totalRecords: number;
    tables: Array<{ table: string; count: number }>;
  } | null>(null);
  const [verifyResult, setVerifyResult] = useState<{
    ok: boolean;
    checksumMatch: boolean;
    computedSha256: string;
    expectedSha256: string;
    tableCounts: Array<{ table: string; count: number }>;
    error?: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [setRes, manRes] = await Promise.all([
      ccFetch<{ settings: CcSystemSettings }>('/api/rvit/cc/settings'),
      ccFetch<{ lastBackupAt: string | null; totalRecords: number; tables: Array<{ table: string; count: number }> }>(
        '/api/rvit/cc/backup/manifest',
      ),
    ]);
    if (setRes.status === 401 || manRes.status === 401) {
      onAuthLost();
      return;
    }
    if (setRes.ok) setSettings(setRes.data.settings);
    if (manRes.ok) {
      setManifest({
        lastBackupAt: manRes.data.lastBackupAt,
        totalRecords: manRes.data.totalRecords,
        tables: manRes.data.tables || [],
      });
    }
  }, [onAuthLost]);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveSettings(e: FormEvent) {
    e.preventDefault();
    if (!settings || busy) return;
    setBusy(true);
    const res = await ccFetch<{ settings: CcSystemSettings }>('/api/rvit/cc/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
    setBusy(false);
    if (res.ok) {
      setSettings(res.data.settings);
      onNotify('System settings saved.', 'success');
    }
  }

  async function downloadBackup(format: 'json' | 'sql') {
    setBusy(true);
    const res = await fetch(withBasePath(`/api/rvit/cc/backup/export?format=${format}`), {
      headers: getAuthHeaders(),
    });
    setBusy(false);
    if (!res.ok) {
      onNotify('Backup export failed.', 'error');
      return;
    }
    const text = await res.text();
    const blob = new Blob([text], { type: format === 'sql' ? 'application/sql' : 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rvitians-command-center-backup.${format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onNotify(`Downloaded .${format.toUpperCase()} backup archive.`, 'success');
    await load();
  }

  async function runSelfVerify() {
    setBusy(true);
    const dumpRes = await fetch(withBasePath('/api/rvit/cc/backup/export?format=json'), { headers: getAuthHeaders() });
    const rawJson = await dumpRes.text();
    const verifyRes = await ccFetch<{
      ok: boolean;
      checksumMatch: boolean;
      computedSha256: string;
      expectedSha256: string;
      tableCounts: Array<{ table: string; count: number }>;
      error?: string;
    }>('/api/rvit/cc/backup/verify', {
      method: 'POST',
      body: JSON.stringify({ rawJson }),
    });
    setBusy(false);
    setVerifyResult(verifyRes.data);
    onNotify(
      verifyRes.data.checksumMatch ? 'SHA-256 backup integrity verified!' : 'Checksum mismatch detected.',
      verifyRes.data.checksumMatch ? 'success' : 'error',
    );
    await load();
  }

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">System Settings &amp; Database Backups</h1>
          <p className="cc-view-sub">
            Configure global platform toggles, export MySQL-compatible <code className="cc-tabular">.sql</code> or SHA-256 verified <code className="cc-tabular">.json</code> archives.
          </p>
        </div>
      </div>

      <div className="cc-grid-2">
        <form className="cc-panel" onSubmit={(e) => void saveSettings(e)}>
          <div className="cc-panel-head">
            <h2 className="cc-panel-title">Global Platform Configuration</h2>
          </div>
          <div className="cc-panel-body">
            {settings ? (
              <>
                <div className="cc-field">
                  <label htmlFor="sys-title">Site Meta Title</label>
                  <input
                    id="sys-title"
                    className="cc-input"
                    value={settings.siteTitle}
                    onChange={(e) => setSettings({ ...settings, siteTitle: e.target.value })}
                  />
                </div>
                <div className="cc-form-grid">
                  <div className="cc-field">
                    <label htmlFor="sys-page">Default Table Rows</label>
                    <input
                      id="sys-page"
                      type="number"
                      min={5}
                      max={100}
                      className="cc-input"
                      value={settings.defaultPageSize}
                      onChange={(e) => setSettings({ ...settings, defaultPageSize: Number(e.target.value || 25) })}
                    />
                  </div>
                  <div className="cc-field">
                    <label htmlFor="sys-ret">Backup Retention (Days)</label>
                    <input
                      id="sys-ret"
                      type="number"
                      min={7}
                      max={365}
                      className="cc-input"
                      value={settings.backupRetentionDays}
                      onChange={(e) => setSettings({ ...settings, backupRetentionDays: Number(e.target.value || 30) })}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
                  <label className="cc-check-row">
                    <input
                      type="checkbox"
                      checked={settings.acceptNewRequests}
                      onChange={(e) => setSettings({ ...settings, acceptNewRequests: e.target.checked })}
                    />
                    <span>Accept New Client Project Requests</span>
                  </label>
                  <label className="cc-check-row">
                    <input
                      type="checkbox"
                      checked={settings.enableClientPortal}
                      onChange={(e) => setSettings({ ...settings, enableClientPortal: e.target.checked })}
                    />
                    <span>Enable Public Client Status Tracker</span>
                  </label>
                  <label className="cc-check-row">
                    <input
                      type="checkbox"
                      checked={settings.emailNotifications}
                      onChange={(e) => setSettings({ ...settings, emailNotifications: e.target.checked })}
                    />
                    <span>Email Alerts on New Inquiries &amp; Briefs</span>
                  </label>
                  <label className="cc-check-row">
                    <input
                      type="checkbox"
                      checked={settings.maintenanceMode}
                      onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
                    />
                    <span>Maintenance Mode Banner</span>
                  </label>
                </div>
                <button type="submit" className="cc-btn cc-btn-primary" disabled={busy}>
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Save Settings</span>
                </button>
              </>
            ) : (
              <div className="cc-empty">Loading settings...</div>
            )}
          </div>
        </form>

        <section className="cc-panel">
          <div className="cc-panel-head">
            <h2 className="cc-panel-title">Logical Backups &amp; SHA-256 Verification</h2>
            <span className="cc-meta-line cc-tabular">{manifest?.totalRecords ?? 0} total records</span>
          </div>
          <div className="cc-panel-body">
            <div className="cc-meta-line" style={{ marginBottom: 12 }}>
              Last Backup: <strong className="cc-tabular">{manifest?.lastBackupAt ? formatDateTime(manifest.lastBackupAt) : 'Not exported yet'}</strong>
            </div>

            <div className="cc-actions-row" style={{ marginBottom: 16 }}>
              <button type="button" className="cc-btn cc-btn-primary" disabled={busy} onClick={() => void downloadBackup('sql')}>
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export .SQL (MySQL)</span>
              </button>
              <button type="button" className="cc-btn" disabled={busy} onClick={() => void downloadBackup('json')}>
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export .JSON</span>
              </button>
              <button type="button" className="cc-btn cc-btn-success" disabled={busy} onClick={() => void runSelfVerify()}>
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Verify SHA-256 Integrity</span>
              </button>
            </div>

            {verifyResult && (
              <div className={`cc-alert ${verifyResult.checksumMatch ? 'cc-alert-info' : 'cc-alert-error'}`}>
                <strong>{verifyResult.checksumMatch ? 'SHA-256 Checksum Match Confirmed' : 'Verification Failed'}</strong>
                <div className="cc-tabular" style={{ fontSize: 11, marginTop: 4, wordBreak: 'break-all' }}>
                  SHA-256: {verifyResult.computedSha256 || verifyResult.error}
                </div>
              </div>
            )}

            <div>
              {(manifest?.tables || []).map((t) => (
                <div key={t.table} className="cc-breakdown-row">
                  <span className="cc-tabular" style={{ fontSize: 12.5 }}>
                    {t.table}
                  </span>
                  <strong className="cc-tabular">{t.count}</strong>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
