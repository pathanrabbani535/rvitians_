import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CloudRain,
  Download,
  Flower2,
  KeyRound,
  Leaf,
  Plus,
  Power,
  RefreshCw,
  Save,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { CcAdminUser, CcAuditLog, CcSystemSettings } from '../../server/rvitCommandCenterStore';
import type { CrewAccessRole } from '../../utils/teamRoster';
import { resolveActiveSeason } from '../SeasonalSnowfall';
import {
  ccFetch,
  CcModal,
  CcStatusBadge,
  formatDateTime,
  getAuthHeaders,
  type CcSharedViewProps,
} from './ccClient';
import { withBasePath } from '../../utils/basePath';

interface AdminRosterPerson {
  id: string;
  name: string;
  rollNumber: string;
  role: string;
  department: string;
  email: string;
  accessRole: CrewAccessRole;
  isMainSuperAdmin?: boolean;
}

// ============================================================================
// 1. Admin Users & RBAC Roles
// ============================================================================
export function AdminUsersView({ onNotify, onAuthLost }: CcSharedViewProps) {
  const [users, setUsers] = useState<CcAdminUser[]>([]);
  const [rosterPeople, setRosterPeople] = useState<AdminRosterPerson[]>([]);
  const [peopleSearch, setPeopleSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | CrewAccessRole>('all');

  const [createOpen, setCreateOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<CcAdminUser['role']>('member');

  const [addPersonOpen, setAddPersonOpen] = useState(false);
  const [personName, setPersonName] = useState('');
  const [personRoll, setPersonRoll] = useState('');
  const [personEmail, setPersonEmail] = useState('');
  const [personTitle, setPersonTitle] = useState('');
  const [personDept, setPersonDept] = useState('Engineering');
  const [personAccessRole, setPersonAccessRole] = useState<CrewAccessRole>('member');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassphrase, setNewPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [usersRes, opsRes] = await Promise.all([
      ccFetch<{ users: CcAdminUser[] }>('/api/rvit/cc/users'),
      ccFetch<{ members?: AdminRosterPerson[] }>('/api/rvit/cc/team-ops'),
    ]);
    if (usersRes.status === 401 || opsRes.status === 401) {
      onAuthLost();
      return;
    }
    if (usersRes.ok) {
      setUsers(usersRes.data.users || []);
    } else {
      onNotify(usersRes.data.error || 'Failed to load console operators.', 'error');
    }
    if (opsRes.ok && Array.isArray(opsRes.data.members)) {
      setRosterPeople(opsRes.data.members);
    } else if (!opsRes.ok) {
      onNotify(opsRes.data.error || 'Failed to load team people & roles.', 'error');
    }
  }, [onAuthLost, onNotify]);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredPeople = useMemo(() => {
    const q = peopleSearch.trim().toLowerCase();
    return rosterPeople.filter((p) => {
      if (roleFilter !== 'all' && p.accessRole !== roleFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.rollNumber.toLowerCase().includes(q) ||
        (p.email || '').toLowerCase().includes(q) ||
        (p.role || '').toLowerCase().includes(q)
      );
    });
  }, [rosterPeople, peopleSearch, roleFilter]);

  async function handleAddPerson(e: FormEvent) {
    e.preventDefault();
    if (!personName.trim() || !personRoll.trim() || busy) return;
    setBusy(true);
    const res = await ccFetch<{ members?: AdminRosterPerson[] }>('/api/rvit/cc/team-members', {
      method: 'POST',
      body: JSON.stringify({
        name: personName.trim(),
        rollNumber: personRoll.trim().toUpperCase(),
        email: personEmail.trim(),
        role: personTitle.trim() || 'Team Member',
        department: personDept,
        accessRole: personAccessRole,
        status: 'available',
      }),
    });
    setBusy(false);
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to add person.', 'error');
      return;
    }
    setAddPersonOpen(false);
    setPersonName('');
    setPersonRoll('');
    setPersonEmail('');
    setPersonTitle('');
    setPersonAccessRole('member');
    onNotify(`Added ${personName.trim()} (${personAccessRole.replace('_', ' ')}).`, 'success');
    await load();
  }

  async function handleRosterRoleChange(p: AdminRosterPerson, nextRole: CrewAccessRole) {
    if (p.isMainSuperAdmin || p.rollNumber.toUpperCase() === 'RVIT-STAFF-001') {
      onNotify('The main Super Admin cannot be demoted or removed.', 'error');
      return;
    }
    const res = await ccFetch<{ members?: AdminRosterPerson[] }>('/api/rvit/cc/team-ops/role', {
      method: 'PATCH',
      body: JSON.stringify({ rollNumber: p.rollNumber, accessRole: nextRole }),
    });
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to update access role.', 'error');
      return;
    }
    if (Array.isArray(res.data.members)) {
      setRosterPeople(res.data.members);
    } else {
      await load();
    }
    onNotify(`Updated ${p.name} to ${nextRole.replace('_', ' ')}.`, 'success');
  }

  async function handleRemovePerson(p: AdminRosterPerson) {
    if (p.isMainSuperAdmin || p.rollNumber.toUpperCase() === 'RVIT-STAFF-001') {
      onNotify('The main Super Admin cannot be removed.', 'error');
      return;
    }
    const res = await ccFetch<{ members?: AdminRosterPerson[] }>(
      `/api/rvit/cc/team-members/${encodeURIComponent(p.rollNumber)}`,
      { method: 'DELETE' },
    );
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to remove person.', 'error');
      return;
    }
    if (Array.isArray(res.data.members)) {
      setRosterPeople(res.data.members);
    } else {
      await load();
    }
    onNotify(`Removed ${p.name}.`, 'info');
  }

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
    } else {
      onNotify(res.data.error || 'Failed to update admin user status.', 'error');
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
    } else {
      onNotify(res.data.error || 'Failed to update admin role.', 'error');
    }
  }

  async function handleRemoveUser(u: CcAdminUser) {
    if (u.isMainSuperAdmin || u.id === '1') {
      onNotify('Main Super Admin cannot be removed.', 'error');
      return;
    }
    const res = await ccFetch(`/api/rvit/cc/users/${encodeURIComponent(u.id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      onNotify(`Removed ${u.fullName}.`, 'info');
      await load();
    } else {
      onNotify(res.data.error || 'Failed to remove operator.', 'error');
    }
  }

  async function handleRotatePassphrase(e: FormEvent) {
    e.preventDefault();
    if (!currentPassword) {
      onNotify('Current passphrase is required.', 'error');
      return;
    }
    if (newPassphrase !== confirmPassphrase) {
      onNotify('Passphrases do not match.', 'error');
      return;
    }
    setBusy(true);
    const res = await ccFetch('/api/rvit/cc/password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassphrase, confirmPassphrase }),
    });
    setBusy(false);
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to rotate passphrase.', 'error');
      return;
    }
    setCurrentPassword('');
    setNewPassphrase('');
    setConfirmPassphrase('');
    onNotify('Administrator passphrase rotated securely.', 'success');
  }

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Admin Users &amp; RBAC Roles</h1>
          <p className="cc-view-sub">Manage all RVITians people, promote Members to Admins or Super Admins, demote Admins to Members, and protect the Main Super Admin.</p>
        </div>
        <div className="cc-actions-row">
          <button type="button" className="cc-btn cc-btn-primary" onClick={() => setAddPersonOpen(true)}>
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Person / Role</span>
          </button>
          <button type="button" className="cc-btn" onClick={() => setCreateOpen(true)}>
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Console Operator</span>
          </button>
        </div>
      </div>

      <div className="cc-panel" style={{ marginBottom: 18 }}>
        <div className="cc-panel-head" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 className="cc-panel-title">People &amp; Access Roles ({filteredPeople.length})</h2>
          </div>
          <div className="cc-actions-row">
            <input
              type="search"
              className="cc-input"
              style={{ width: 210, height: 32 }}
              placeholder="Search name, roll ID, email..."
              value={peopleSearch}
              onChange={(e) => setPeopleSearch(e.target.value)}
            />
            <select
              aria-label="Filter people by role"
              className="cc-select"
              style={{ width: 150, height: 32 }}
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | CrewAccessRole)}
            >
              <option value="all">All Roles</option>
              <option value="super_admin">Super Admin</option>
              <option value="admin">Admin</option>
              <option value="team_leader">Team Leader</option>
              <option value="member">Member</option>
            </select>
          </div>
        </div>
        <div className="cc-table-wrap">
          <table className="cc-table">
            <thead>
              <tr>
                <th>Person</th>
                <th>Roll / ID</th>
                <th>Department / Title</th>
                <th>Access Role</th>
                <th className="num">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredPeople.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 20, color: 'var(--cc-muted)' }}>
                    No people matched your filter.
                  </td>
                </tr>
              ) : (
                filteredPeople.map((p) => {
                  const isMain = Boolean(p.isMainSuperAdmin) || p.rollNumber.toUpperCase() === 'RVIT-STAFF-001';
                  return (
                    <tr key={p.rollNumber}>
                      <td>
                        <strong>{p.name}</strong>
                        <div className="cc-meta-line">{p.email || 'Crew portal member'}</div>
                      </td>
                      <td className="cc-tabular">{p.rollNumber}</td>
                      <td>
                        <span>{p.department}</span>
                        <div className="cc-meta-line">{p.role}</div>
                      </td>
                      <td>
                        {isMain ? (
                          <span className="cc-state cc-state-blue">Main Super Admin · Protected</span>
                        ) : (
                          <select
                            aria-label={`Access role for ${p.name}`}
                            className="cc-select"
                            style={{ width: 'auto', minWidth: 145 }}
                            value={p.accessRole}
                            onChange={(e) => void handleRosterRoleChange(p, e.target.value as CrewAccessRole)}
                          >
                            <option value="super_admin">Super Admin</option>
                            <option value="admin">Admin</option>
                            <option value="team_leader">Team Leader</option>
                            <option value="member">Member</option>
                          </select>
                        )}
                      </td>
                      <td className="num">
                        {isMain ? (
                          <span className="cc-meta-line">Protected</span>
                        ) : (
                          <button
                            type="button"
                            className="cc-btn cc-btn-sm cc-btn-danger"
                            onClick={() => void handleRemovePerson(p)}
                          >
                            Remove
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="cc-panel" style={{ marginBottom: 18 }}>
        <div className="cc-panel-head">
          <h2 className="cc-panel-title">Console Login Operators ({users.length})</h2>
        </div>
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
              {users.map((u) => {
                const isMainSuper = Boolean(u.isMainSuperAdmin) || u.id === '1';
                return (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.fullName}</strong>
                      <div className="cc-meta-line">{u.email}</div>
                    </td>
                    <td>
                      {isMainSuper ? (
                        <span className="cc-state cc-state-blue">Main Super Admin · Protected</span>
                      ) : (
                        <select
                          aria-label={`Role for ${u.fullName}`}
                          className="cc-select"
                          style={{ width: 'auto', minWidth: 165 }}
                          value={u.role}
                          onChange={(e) => void handleRoleChange(u, e.target.value as CcAdminUser['role'])}
                        >
                          <option value="super_admin">Super Admin</option>
                          <option value="admin">Admin</option>
                          <option value="member">Member</option>
                          <option value="operations_manager">Operations Manager</option>
                          <option value="developer_lead">Developer Lead</option>
                          <option value="recruiter">Recruiter</option>
                        </select>
                      )}
                    </td>
                    <td>
                      <CcStatusBadge status={u.status === 'active' ? 'active' : 'closed'} label={u.status === 'active' ? 'Active' : 'Suspended'} />
                    </td>
                    <td className="num">{formatDateTime(u.lastLoginAt)}</td>
                    <td className="num">
                      {isMainSuper ? (
                        <span className="cc-meta-line">Protected</span>
                      ) : (
                        <div className="cc-actions-row" style={{ justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className={`cc-btn cc-btn-sm ${u.status === 'active' ? 'cc-btn-danger' : 'cc-btn-success'}`}
                            onClick={() => void handleToggleUser(u)}
                          >
                            {u.status === 'active' ? 'Suspend' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            className="cc-btn cc-btn-sm cc-btn-danger"
                            onClick={() => void handleRemoveUser(u)}
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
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
              <label htmlFor="rot-pass-current">Current Passphrase</label>
              <input
                id="rot-pass-current"
                type="password"
                autoComplete="current-password"
                required
                className="cc-input"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div className="cc-field">
              <label htmlFor="rot-pass-1">New Passphrase (min 10 chars)</label>
              <input
                id="rot-pass-1"
                type="password"
                autoComplete="new-password"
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
                autoComplete="new-password"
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
        open={addPersonOpen}
        title="Add Person & Assign Role"
        onClose={() => setAddPersonOpen(false)}
        footer={
          <>
            <button type="button" className="cc-btn" onClick={() => setAddPersonOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="add-person-role-form" className="cc-btn cc-btn-primary" disabled={busy}>
              Add Person
            </button>
          </>
        }
      >
        <form id="add-person-role-form" onSubmit={(e) => void handleAddPerson(e)}>
          <div className="cc-form-grid">
            <div className="cc-field">
              <label htmlFor="pr-name">Full Name</label>
              <input id="pr-name" required className="cc-input" value={personName} onChange={(e) => setPersonName(e.target.value)} placeholder="e.g. Kiran Kumar" />
            </div>
            <div className="cc-field">
              <label htmlFor="pr-roll">Roll Number / Staff ID</label>
              <input id="pr-roll" required className="cc-input" value={personRoll} onChange={(e) => setPersonRoll(e.target.value)} placeholder="e.g. 24HU1A05E1" />
            </div>
            <div className="cc-field">
              <label htmlFor="pr-email">Email (optional)</label>
              <input id="pr-email" type="email" className="cc-input" value={personEmail} onChange={(e) => setPersonEmail(e.target.value)} placeholder="name@rvitians.com" />
            </div>
            <div className="cc-field">
              <label htmlFor="pr-title">Designation / Title</label>
              <input id="pr-title" className="cc-input" value={personTitle} onChange={(e) => setPersonTitle(e.target.value)} placeholder="e.g. Software Engineer" />
            </div>
            <div className="cc-field">
              <label htmlFor="pr-dept">Department</label>
              <select id="pr-dept" className="cc-select" value={personDept} onChange={(e) => setPersonDept(e.target.value)}>
                <option value="Engineering">Engineering</option>
                <option value="Cloud & DevOps">Cloud &amp; DevOps</option>
                <option value="AI & Data">AI &amp; Data</option>
                <option value="Design & Product">Design &amp; Product</option>
                <option value="Operations">Operations</option>
              </select>
            </div>
            <div className="cc-field">
              <label htmlFor="pr-role">Access Role</label>
              <select id="pr-role" className="cc-select" value={personAccessRole} onChange={(e) => setPersonAccessRole(e.target.value as CrewAccessRole)}>
                <option value="member">Member</option>
                <option value="team_leader">Team Leader</option>
                <option value="admin">Admin</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>
          </div>
        </form>
      </CcModal>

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
              <option value="member">Member</option>
              <option value="admin">Admin</option>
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
    } else {
      onNotify(res.data.error || 'Failed to save system settings.', 'error');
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
    if (!dumpRes.ok) {
      setBusy(false);
      onNotify('Failed to fetch JSON backup snapshot for verification.', 'error');
      return;
    }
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

// ============================================================================
// 4. Website Seasonal Atmosphere
// ============================================================================
type SeasonModeOption = NonNullable<CcSystemSettings['seasonalAtmosphere']>;

const SEASON_CARDS: Array<{
  id: SeasonModeOption;
  title: string;
  subtitle: string;
  detail: string;
  accent: string;
}> = [
  {
    id: 'auto',
    title: 'Auto (Calendar)',
    subtitle: 'Matches current month automatically',
    detail: 'Dec–Feb Winter · Mar–Apr Spring · May–Jun Summer · Jul–Sep Monsoon · Oct–Nov Autumn',
    accent: '#6366f1',
  },
  {
    id: 'winter',
    title: 'Winter',
    subtitle: 'Snow Crystals & Layered Frost',
    detail: 'Detailed 6-pointed rotating snow crystals with slow 3-layer snow buildup on Talksy & Follow Us.',
    accent: '#38bdf8',
  },
  {
    id: 'spring',
    title: 'Spring',
    subtitle: 'Blossom Petals',
    detail: 'Soft cherry-blossom petals drifting in the breeze with resting petals on floating controls.',
    accent: '#f472b6',
  },
  {
    id: 'summer',
    title: 'Summer',
    subtitle: 'Golden Sun Motes',
    detail: 'Warm rising golden light particles and a subtle sunlit rim highlight on floating buttons.',
    accent: '#f59e0b',
  },
  {
    id: 'monsoon',
    title: 'Monsoon',
    subtitle: 'Rain & Water Droplets',
    detail: 'Angled monsoon rain streaks with clear water droplets resting on Talksy AI & Follow Us.',
    accent: '#60a5fa',
  },
  {
    id: 'autumn',
    title: 'Autumn',
    subtitle: 'Falling Leaves',
    detail: 'Tumbling amber, crimson, and ochre leaves with resting autumn leaves on floating buttons.',
    accent: '#ea580c',
  },
  {
    id: 'off',
    title: 'Off (Stopped)',
    subtitle: 'Disable all seasonal effects',
    detail: 'Immediately stops canvas particles, button overlays, and hides the visitor season toggle.',
    accent: '#ef4444',
  },
];

function renderSeasonCardIcon(id: SeasonModeOption) {
  switch (id) {
    case 'winter':
      return <Snowflake className="w-5 h-5" aria-hidden="true" />;
    case 'spring':
      return <Flower2 className="w-5 h-5" aria-hidden="true" />;
    case 'summer':
      return <Sun className="w-5 h-5" aria-hidden="true" />;
    case 'monsoon':
      return <CloudRain className="w-5 h-5" aria-hidden="true" />;
    case 'autumn':
      return <Leaf className="w-5 h-5" aria-hidden="true" />;
    case 'off':
      return <Power className="w-5 h-5" aria-hidden="true" />;
    default:
      return <Sparkles className="w-5 h-5" aria-hidden="true" />;
  }
}

export function SeasonalAtmosphereView({ onNotify, onAuthLost }: CcSharedViewProps) {
  const [currentMode, setCurrentMode] = useState<SeasonModeOption | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    const res = await ccFetch<{ seasonalAtmosphere?: SeasonModeOption }>('/api/rvit/cc/seasonal');
    if (res.status === 401) {
      onAuthLost();
      return;
    }
    if (res.ok) {
      setCurrentMode(res.data.seasonalAtmosphere || 'auto');
    } else {
      setLoadError(res.data.error || `Failed to load seasonal atmosphere (HTTP ${res.status}).`);
    }
  }, [onAuthLost]);

  useEffect(() => {
    void load();
  }, [load]);

  async function applyMode(mode: SeasonModeOption) {
    if (busy) return;
    setBusy(true);
    const res = await ccFetch<{ seasonalAtmosphere?: SeasonModeOption }>('/api/rvit/cc/seasonal', {
      method: 'PUT',
      body: JSON.stringify({ seasonalAtmosphere: mode }),
    });
    setBusy(false);
    if (res.status === 401) {
      onAuthLost();
      return;
    }
    if (res.ok) {
      setCurrentMode(res.data.seasonalAtmosphere || mode);
      onNotify(
        mode === 'off'
          ? 'Seasonal atmosphere stopped across the public website.'
          : `Website seasonal atmosphere set to "${mode}".`,
        'success',
      );
    } else {
      onNotify(res.data.error || 'Failed to update seasonal atmosphere.', 'error');
    }
  }

  const resolvedSeason = currentMode ? resolveActiveSeason(currentMode) : null;

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Seasonal Atmosphere</h1>
          <p className="cc-view-sub">
            Play, switch, or stop live seasonal weather effects and Talksy AI / Follow Us button overlays across the public website.
          </p>
        </div>
        {currentMode && (
          <div className="cc-view-actions">
            {currentMode !== 'off' && (
              <button
                type="button"
                className="cc-btn cc-btn-danger"
                disabled={busy}
                onClick={() => void applyMode('off')}
              >
                <Power className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Stop Playing</span>
              </button>
            )}
          </div>
        )}
      </div>

      {loadError ? (
        <div className="cc-alert cc-alert-error" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <span>{loadError}</span>
          <button type="button" className="cc-btn cc-btn-secondary" onClick={() => void load()}>
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      ) : currentMode ? (
        <>
          <div className="cc-alert cc-alert-info" style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div>
                <strong>
                  Status:{' '}
                  {currentMode === 'off'
                    ? 'Stopped (Off)'
                    : currentMode === 'auto'
                      ? `Playing Auto (${(resolvedSeason || 'winter').toUpperCase()})`
                      : `Playing ${currentMode.toUpperCase()}`}
                </strong>
                <div style={{ fontSize: 12.5, opacity: 0.85, marginTop: 2 }}>
                  {currentMode === 'off'
                    ? 'All seasonal animations and visitor season toggles are currently hidden on the public website.'
                    : 'Visitors see this seasonal effect immediately on page load and can also toggle it locally unless stopped here.'}
                </div>
              </div>
              <CcStatusBadge
                status={currentMode === 'off' ? 'closed' : 'active'}
                label={currentMode === 'off' ? 'Stopped' : 'Active'}
              />
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
              gap: 14,
            }}
          >
            {SEASON_CARDS.map((card) => {
              const isSelected = currentMode === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  disabled={busy}
                  onClick={() => void applyMode(card.id)}
                  className="cc-panel"
                  style={{
                    textAlign: 'left',
                    padding: 16,
                    cursor: busy ? 'wait' : 'pointer',
                    borderColor: isSelected ? card.accent : undefined,
                    boxShadow: isSelected ? `0 0 0 1px ${card.accent}` : undefined,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    transition: 'transform 150ms ease, border-color 150ms ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <div
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 10,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: `${card.accent}22`,
                        color: card.accent,
                      }}
                    >
                      {renderSeasonCardIcon(card.id)}
                    </div>
                    {isSelected && (
                      <CcStatusBadge
                        status={card.id === 'off' ? 'closed' : 'active'}
                        label={card.id === 'off' ? 'Stopped' : 'Selected'}
                      />
                    )}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{card.title}</div>
                    <div style={{ fontSize: 12.5, opacity: 0.78, marginTop: 2 }}>{card.subtitle}</div>
                  </div>
                  <p style={{ fontSize: 12, opacity: 0.68, margin: 0, lineHeight: 1.45 }}>{card.detail}</p>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <div className="cc-empty">Loading seasonal atmosphere configuration…</div>
      )}
    </div>
  );
}
