import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, RefreshCw, Save } from 'lucide-react';
import { SocialBrandIcon } from '../FloatingShareMenu';
import type { SocialLinkItem, SocialPlatformId } from '../../types/rvitians';
import { getVisibleSocialLinks, validateSocialLinks } from '../../utils/rvitiansLogic';
import type { CcCareerRecord } from '../../utils/commandCenterLogic';
import type {
  CcCompanyInfo,
  CcFaqItem,
  CcPortfolioItem,
  CcPosition,
  CcProductItem,
  CcServiceItem,
  CcTalksyConfig,
} from '../../server/rvitCommandCenterStore';
import { RVIT_TEAM_ROSTER } from '../../utils/teamRoster';
import {
  CcDrawer,
  ccFetch,
  CcModal,
  CcStatusBadge,
  formatDateTime,
  formatShortDate,
  type CcSharedViewProps,
} from './ccClient';

// ============================================================================
// 1. Career Applications ATS
// ============================================================================
export function CareersView({ onNotify, onRefreshBootstrap, onAuthLost, focusRef, onClearFocus }: CcSharedViewProps) {
  const [items, setItems] = useState<CcCareerRecord[]>([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<CcCareerRecord | null>(null);
  const [editStatus, setEditStatus] = useState<CcCareerRecord['status']>('new');
  const [interviewDate, setInterviewDate] = useState('');
  const [skills, setSkills] = useState('');
  const [expYears, setExpYears] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ q, status });
    const res = await ccFetch<{ careers: CcCareerRecord[] }>(`/api/rvit/cc/careers?${params.toString()}`);
    setLoading(false);
    if (res.status === 401) {
      onAuthLost();
      return;
    }
    if (res.ok) {
      const list = res.data.careers || [];
      setItems(list);
      if (focusRef) {
        const hit = list.find((c) => c.referenceId === focusRef);
        if (hit) {
          openCandidate(hit);
          onClearFocus?.();
        }
      }
    }
  }, [q, status, focusRef, onAuthLost, onClearFocus]);

  useEffect(() => {
    void load();
  }, [load]);

  function openCandidate(c: CcCareerRecord) {
    setSelected(c);
    setEditStatus(c.status);
    setInterviewDate(c.interviewDate || '');
    setSkills(c.skills || '');
    setExpYears(c.experienceYears || '');
    setNoteBody('');
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!selected || busy) return;
    setBusy(true);
    const res = await ccFetch<{ record: CcCareerRecord }>(
      `/api/rvit/cc/careers/${encodeURIComponent(selected.referenceId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          status: editStatus,
          interviewDate,
          skills,
          experienceYears: expYears,
          noteBody: noteBody.trim() || undefined,
        }),
      },
    );
    setBusy(false);
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to save candidate.', 'error');
      return;
    }
    setSelected(res.data.record);
    setNoteBody('');
    onNotify(`Updated ${selected.fullName}.`, 'success');
    await Promise.all([load(), onRefreshBootstrap()]);
  }

  async function handleDelete(hard: boolean) {
    if (!selected || busy) return;
    setBusy(true);
    const res = await ccFetch(
      `/api/rvit/cc/careers/${encodeURIComponent(selected.referenceId)}?hard=${hard ? '1' : '0'}`,
      { method: 'DELETE' },
    );
    setBusy(false);
    if (res.ok) {
      onNotify(hard ? 'Candidate deleted.' : 'Candidate archived.', 'success');
      setSelected(null);
      await Promise.all([load(), onRefreshBootstrap()]);
    }
  }

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Career Applications (ATS)</h1>
          <p className="cc-view-sub">Screen applicants, schedule interviews, track technical skills, and move candidates across hiring stages.</p>
        </div>
        <button type="button" className="cc-btn" onClick={() => void load()}>
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sync</span>
        </button>
      </div>

      <div className="cc-toolbar">
        <div className="cc-toolbar-left">
          <input
            aria-label="Search candidates"
            type="search"
            className="cc-input"
            placeholder="Search candidate, skill, track..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <select aria-label="Filter candidates by stage" className="cc-select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All Stages</option>
            <option value="new">New</option>
            <option value="in_review">In Review</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="interview_scheduled">Interview Scheduled</option>
            <option value="interview_completed">Interview Completed</option>
            <option value="hired">Hired</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
        <span className="cc-meta-line cc-tabular">{items.length} candidates</span>
      </div>

      <div className="cc-panel">
        <div className="cc-table-wrap">
          <table className="cc-table">
            <thead>
              <tr>
                <th>Ref</th>
                <th>Candidate</th>
                <th>Position Track</th>
                <th>Stage</th>
                <th>Interview</th>
                <th className="num">Applied</th>
                <th className="num">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="cc-empty">
                    Loading candidates...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="cc-empty">
                      <strong>No career applications yet</strong>
                      Submissions from /careers populate this ATS pipeline automatically.
                    </div>
                  </td>
                </tr>
              ) : (
                items.map((c) => (
                  <tr key={c.referenceId} onClick={() => openCandidate(c)}>
                    <td className="cc-tabular">{c.referenceId}</td>
                    <td>
                      <strong>{c.fullName}</strong>
                      <div className="cc-meta-line">{c.email}</div>
                    </td>
                    <td>{c.track}</td>
                    <td>
                      <CcStatusBadge status={c.status} />
                    </td>
                    <td>{c.interviewDate || '—'}</td>
                    <td className="num">{formatShortDate(c.submittedAt)}</td>
                    <td className="num">
                      <button
                        type="button"
                        className="cc-btn cc-btn-sm"
                        aria-label={`Review candidate ${c.referenceId}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          openCandidate(c);
                        }}
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CcDrawer
        open={Boolean(selected)}
        title={selected ? `${selected.referenceId} · ${selected.fullName}` : ''}
        subtitle={selected ? `${selected.track} · ${selected.email}` : ''}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div>
            <div className="cc-drawer-section">
              <h3>Candidate Summary</h3>
              <p style={{ whiteSpace: 'pre-wrap' }}>{selected.resumeSummary}</p>
              {selected.portfolioUrl && (
                <div className="cc-meta-line" style={{ marginTop: 8 }}>
                  Portfolio: <a href={selected.portfolioUrl} target="_blank" rel="noreferrer">{selected.portfolioUrl}</a>
                </div>
              )}
            </div>
            <form className="cc-drawer-section" onSubmit={(e) => void handleSave(e)}>
              <h3>ATS Stage &amp; Evaluation</h3>
              <div className="cc-form-grid">
                <div className="cc-field">
                  <label htmlFor="ats-stage">Hiring Stage</label>
                  <select
                    id="ats-stage"
                    className="cc-select"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as CcCareerRecord['status'])}
                  >
                    <option value="new">New</option>
                    <option value="in_review">In Review</option>
                    <option value="shortlisted">Shortlisted</option>
                    <option value="interview_scheduled">Interview Scheduled</option>
                    <option value="interview_completed">Interview Completed</option>
                    <option value="hired">Hired</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                <div className="cc-field">
                  <label htmlFor="ats-interview">Interview Date</label>
                  <input
                    id="ats-interview"
                    type="date"
                    className="cc-input"
                    value={interviewDate}
                    onChange={(e) => setInterviewDate(e.target.value)}
                  />
                </div>
                <div className="cc-field">
                  <label htmlFor="ats-skills">Key Skills</label>
                  <input id="ats-skills" className="cc-input" value={skills} onChange={(e) => setSkills(e.target.value)} />
                </div>
                <div className="cc-field">
                  <label htmlFor="ats-exp">Experience (Years)</label>
                  <input id="ats-exp" className="cc-input" value={expYears} onChange={(e) => setExpYears(e.target.value)} />
                </div>
              </div>
              <div className="cc-field">
                <label htmlFor="ats-note">Recruiter Note</label>
                <textarea
                  id="ats-note"
                  rows={2}
                  className="cc-textarea"
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder="Technical assessment or interview feedback..."
                />
              </div>
              <div className="cc-actions-row">
                <button type="submit" className="cc-btn cc-btn-primary" disabled={busy}>
                  Save Candidate
                </button>
                <button type="button" className="cc-btn" disabled={busy} onClick={() => void handleDelete(false)}>
                  Archive
                </button>
                <button type="button" className="cc-btn cc-btn-danger" disabled={busy} onClick={() => void handleDelete(true)}>
                  Delete
                </button>
              </div>
            </form>
            <div className="cc-drawer-section">
              <h3>Review Notes ({selected.notes.length})</h3>
              {selected.notes.map((n) => (
                <div key={n.id} className="cc-thread-item">
                  <div className="cc-thread-item-head">
                    <strong>{n.authorName}</strong>
                    <span className="cc-tabular">{formatDateTime(n.createdAt)}</span>
                  </div>
                  <div>{n.body}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CcDrawer>
    </div>
  );
}

// ============================================================================
// 2. Open Positions CMS
// ============================================================================
export function PositionsView({ onNotify, onRefreshBootstrap, onAuthLost }: CcSharedViewProps) {
  const [items, setItems] = useState<CcPosition[]>([]);
  const [editing, setEditing] = useState<Partial<CcPosition> | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await ccFetch<{ positions: CcPosition[] }>('/api/rvit/cc/positions');
    if (res.status === 401) {
      onAuthLost();
      return;
    }
    if (res.ok) setItems(res.data.positions || []);
  }, [onAuthLost]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!editing?.title?.trim() || busy) return;
    setBusy(true);
    const url = editing.id ? `/api/rvit/cc/positions/${encodeURIComponent(editing.id)}` : '/api/rvit/cc/positions';
    const res = await ccFetch(url, {
      method: editing.id ? 'PATCH' : 'POST',
      body: JSON.stringify(editing),
    });
    setBusy(false);
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to save position.', 'error');
      return;
    }
    setEditing(null);
    onNotify('Open position saved.', 'success');
    await Promise.all([load(), onRefreshBootstrap()]);
  }

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Open Positions</h1>
          <p className="cc-view-sub">Publish, pause, or close hiring tracks featured on the RVITians Careers page.</p>
        </div>
        <button
          type="button"
          className="cc-btn cc-btn-primary"
          onClick={() =>
            setEditing({ title: '', department: 'Engineering', arrangement: 'Full-time · Hybrid / Remote', status: 'open', summary: '', skills: [] })
          }
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>New Position</span>
        </button>
      </div>

      <div className="cc-panel">
        <div className="cc-table-wrap">
          <table className="cc-table">
            <thead>
              <tr>
                <th>Role Title</th>
                <th>Department</th>
                <th>Arrangement</th>
                <th>Status</th>
                <th className="num">Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.title}</strong>
                    <div className="cc-meta-line">{p.skills.slice(0, 4).join(' · ')}</div>
                  </td>
                  <td>{p.department}</td>
                  <td>{p.arrangement}</td>
                  <td>
                    <CcStatusBadge status={p.status} />
                  </td>
                  <td className="num">
                    <button type="button" className="cc-btn cc-btn-sm" onClick={() => setEditing(p)}>
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <CcModal
        open={Boolean(editing)}
        title={editing?.id ? 'Edit Position' : 'Create Open Position'}
        onClose={() => setEditing(null)}
        footer={
          <>
            <button type="button" className="cc-btn" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button type="submit" form="pos-form" className="cc-btn cc-btn-primary" disabled={busy}>
              Save Position
            </button>
          </>
        }
      >
        {editing && (
          <form id="pos-form" onSubmit={(e) => void save(e)}>
            <div className="cc-field">
              <label htmlFor="pos-title">Title</label>
              <input
                id="pos-title"
                required
                className="cc-input"
                value={editing.title || ''}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              />
            </div>
            <div className="cc-form-grid">
              <div className="cc-field">
                <label htmlFor="pos-dept">Department</label>
                <input
                  id="pos-dept"
                  className="cc-input"
                  value={editing.department || ''}
                  onChange={(e) => setEditing({ ...editing, department: e.target.value })}
                />
              </div>
              <div className="cc-field">
                <label htmlFor="pos-status">Status</label>
                <select
                  id="pos-status"
                  className="cc-select"
                  value={editing.status || 'open'}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as CcPosition['status'] })}
                >
                  <option value="open">Open</option>
                  <option value="paused">Paused</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            </div>
            <div className="cc-field">
              <label htmlFor="pos-summary">Summary</label>
              <textarea
                id="pos-summary"
                rows={3}
                className="cc-textarea"
                value={editing.summary || ''}
                onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
              />
            </div>
          </form>
        )}
      </CcModal>
    </div>
  );
}

// ============================================================================
// 3. Portfolio Projects CMS
// ============================================================================
export function PortfolioView({ onNotify, onRefreshBootstrap, onAuthLost, onNavigateView, focusRef, onClearFocus }: CcSharedViewProps) {
  const [items, setItems] = useState<CcPortfolioItem[]>([]);
  const [editing, setEditing] = useState<Partial<CcPortfolioItem> | null>(null);
  const [stackCsv, setStackCsv] = useState('');
  const [featuresLines, setFeaturesLines] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await ccFetch<{ portfolio: CcPortfolioItem[] }>('/api/rvit/cc/portfolio');
    if (res.status === 401) {
      onAuthLost();
      return;
    }
    if (res.ok) {
      const list = res.data.portfolio || [];
      setItems(list);
      if (focusRef) {
        const hit = list.find((p) => p.id === focusRef || p.slug === focusRef);
        if (hit) {
          openEditor(hit);
          onClearFocus?.();
        }
      }
    }
  }, [focusRef, onAuthLost, onClearFocus]);

  useEffect(() => {
    void load();
  }, [load]);

  function openEditor(p: Partial<CcPortfolioItem>) {
    setConfirmDeleteId(null);
    setEditing({
      ...p,
      teamMembers: p.teamMembers && p.teamMembers.length > 0 ? p.teamMembers : ['Vamsi Krishna Ravilla'],
    });
    setStackCsv((p.stack || []).join(', '));
    setFeaturesLines((p.features || []).join('\n'));
  }

  function toggleTeamMember(memberName: string) {
    if (!editing) return;
    const current = editing.teamMembers || [];
    const next = current.includes(memberName)
      ? current.filter((name) => name !== memberName)
      : [...current, memberName];
    setEditing({ ...editing, teamMembers: next });
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!editing?.name?.trim() || busy) return;
    setBusy(true);
    const payload = {
      ...editing,
      stack: stackCsv
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      features: featuresLines
        .split('\n')
        .map((f) => f.trim())
        .filter(Boolean),
      teamMembers:
        editing.teamMembers && editing.teamMembers.length > 0
          ? editing.teamMembers
          : ['Vamsi Krishna Ravilla'],
    };
    const url = editing.id ? `/api/rvit/cc/portfolio/${encodeURIComponent(editing.id)}` : '/api/rvit/cc/portfolio';
    const res = await ccFetch(url, {
      method: editing.id ? 'PATCH' : 'POST',
      body: JSON.stringify(payload),
    });
    setBusy(false);
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to save portfolio project.', 'error');
      return;
    }
    setEditing(null);
    onNotify('Portfolio project updated — live site synced.', 'success');
    await Promise.all([load(), onRefreshBootstrap()]);
  }

  async function removeProject(id: string) {
    if (busy) return;
    setBusy(true);
    const res = await ccFetch(`/api/rvit/cc/portfolio/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    setBusy(false);
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to delete project.', 'error');
      return;
    }
    setConfirmDeleteId(null);
    setEditing(null);
    onNotify('Portfolio project removed.', 'success');
    await Promise.all([load(), onRefreshBootstrap()]);
  }

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Portfolio Projects CMS</h1>
          <p className="cc-view-sub">Edit, add, or swap projects shown on the public Portfolio page. Optional live or repo links appear only when provided.</p>
        </div>
        <div className="cc-actions-row">
          <button type="button" className="cc-btn" onClick={() => onNavigateView('team_directory')}>
            <span>Team Directory</span>
          </button>
          <button
            type="button"
            className="cc-btn cc-btn-primary"
            onClick={() =>
              openEditor({
                name: '',
                categoryLabel: '',
                classification: 'Featured Build',
                filterGroup: 'EdTech Platforms',
                status: 'published',
                stack: ['React', 'TypeScript'],
                features: [],
                liveUrl: '',
                githubUrl: '',
                teamMembers: ['Vamsi Krishna Ravilla'],
              })
            }
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Project</span>
          </button>
        </div>
      </div>

      <div className="cc-panel">
        <div className="cc-table-wrap">
          <table className="cc-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Category</th>
                <th>Built By (Team)</th>
                <th>Link</th>
                <th>Status</th>
                <th className="num">Order</th>
                <th className="num">Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.name}</strong>
                    <div className="cc-meta-line">{p.categoryLabel}</div>
                  </td>
                  <td>{p.filterGroup}</td>
                  <td>
                    <span style={{ fontSize: 12.5, color: 'var(--cc-text-secondary)' }}>
                      {(p.teamMembers && p.teamMembers.length > 0 ? p.teamMembers : ['Vamsi Krishna Ravilla']).join(', ')}
                    </span>
                  </td>
                  <td className="cc-meta-line">
                    {p.liveUrl ? (
                      <a href={p.liveUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#60a5fa', textDecoration: 'underline' }}>
                        Live Link
                      </a>
                    ) : p.githubUrl ? (
                      <a href={p.githubUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#60a5fa', textDecoration: 'underline' }}>
                        Repo Link
                      </a>
                    ) : (
                      <span>Not set</span>
                    )}
                  </td>
                  <td>
                    <CcStatusBadge status={p.status} />
                  </td>
                  <td className="num">{p.displayOrder}</td>
                  <td className="num">
                    <button
                      type="button"
                      className="cc-btn cc-btn-sm"
                      aria-label={`Edit portfolio ${p.name}`}
                      onClick={() => openEditor(p)}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <CcModal
        open={Boolean(editing)}
        title={editing?.id ? `Edit Project · ${editing.name}` : 'Add Portfolio Project'}
        onClose={() => {
          setConfirmDeleteId(null);
          setEditing(null);
        }}
        footer={
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 8 }}>
            <div>
              {editing?.id && (
                confirmDeleteId === editing.id ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      className="cc-btn cc-btn-danger cc-btn-sm"
                      disabled={busy}
                      onClick={() => void removeProject(editing.id!)}
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      className="cc-btn cc-btn-sm"
                      onClick={() => setConfirmDeleteId(null)}
                    >
                      Keep
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="cc-btn cc-btn-danger cc-btn-sm"
                    onClick={() => setConfirmDeleteId(editing.id!)}
                  >
                    Delete Project
                  </button>
                )
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className="cc-btn"
                onClick={() => {
                  setConfirmDeleteId(null);
                  setEditing(null);
                }}
              >
                Cancel
              </button>
              <button type="submit" form="pf-form" className="cc-btn cc-btn-primary" disabled={busy}>
                Save Project
              </button>
            </div>
          </div>
        }
      >
        {editing && (
          <form id="pf-form" onSubmit={(e) => void save(e)}>
            <div className="cc-form-grid">
              <div className="cc-field">
                <label htmlFor="pf-name">Project Name</label>
                <input
                  id="pf-name"
                  required
                  className="cc-input"
                  placeholder="e.g. Medico Overseas"
                  value={editing.name || ''}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                />
              </div>
              <div className="cc-field">
                <label htmlFor="pf-cat-label">Subtitle / Short Role</label>
                <input
                  id="pf-cat-label"
                  className="cc-input"
                  placeholder="e.g. Global Medical Assistance & Consultancy Platform"
                  value={editing.categoryLabel || ''}
                  onChange={(e) => setEditing({ ...editing, categoryLabel: e.target.value })}
                />
              </div>
              <div className="cc-field">
                <label htmlFor="pf-group">Category</label>
                <select
                  id="pf-group"
                  className="cc-select"
                  value={editing.filterGroup || 'EdTech Platforms'}
                  onChange={(e) => setEditing({ ...editing, filterGroup: e.target.value })}
                >
                  <option value="Global Healthcare">Global Healthcare</option>
                  <option value="EdTech Platforms">EdTech Platforms</option>
                  <option value="AgriTech & AI">AgriTech &amp; AI</option>
                  <option value="Cybersecurity & Forensics">Cybersecurity &amp; Forensics</option>
                </select>
              </div>
              <div className="cc-field">
                <label htmlFor="pf-status">Publish Status</label>
                <select
                  id="pf-status"
                  className="cc-select"
                  value={editing.status || 'published'}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as CcPortfolioItem['status'] })}
                >
                  <option value="published">Published (Live on Website)</option>
                  <option value="draft">Draft (Hidden)</option>
                  <option value="unpublished">Unpublished</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div className="cc-field">
                <label htmlFor="pf-live">Live Project Link (optional)</label>
                <input
                  id="pf-live"
                  type="url"
                  className="cc-input"
                  placeholder="https://... (leave empty to hide link)"
                  value={editing.liveUrl || ''}
                  onChange={(e) => setEditing({ ...editing, liveUrl: e.target.value })}
                />
              </div>
              <div className="cc-field">
                <label htmlFor="pf-gh">GitHub / Repository Link (optional)</label>
                <input
                  id="pf-gh"
                  type="url"
                  className="cc-input"
                  placeholder="https://github.com/... (leave empty to hide)"
                  value={editing.githubUrl || ''}
                  onChange={(e) => setEditing({ ...editing, githubUrl: e.target.value })}
                />
              </div>
              <div className="cc-field">
                <label htmlFor="pf-stack">High-Level Tech Stack (comma separated)</label>
                <input
                  id="pf-stack"
                  className="cc-input"
                  placeholder="React, TypeScript, PostgreSQL"
                  value={stackCsv}
                  onChange={(e) => setStackCsv(e.target.value)}
                />
              </div>
              <div className="cc-field">
                <label htmlFor="pf-order">Display Order</label>
                <input
                  id="pf-order"
                  type="number"
                  min={1}
                  className="cc-input"
                  value={editing.displayOrder ?? 1}
                  onChange={(e) => setEditing({ ...editing, displayOrder: Number(e.target.value) || 1 })}
                />
              </div>
            </div>

            <div className="cc-field">
              <label>Built By (RVITians Team Directory)</label>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                  gap: 8,
                  padding: 10,
                  borderRadius: 8,
                  border: '1px solid var(--cc-border)',
                  background: 'var(--cc-surface-subtle)',
                }}
              >
                {RVIT_TEAM_ROSTER.map((member) => {
                  const checked = (editing.teamMembers || []).includes(member.name);
                  return (
                    <label
                      key={member.id}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10,
                        margin: 0,
                        padding: '6px 8px',
                        borderRadius: 7,
                        fontWeight: 500,
                        cursor: 'pointer',
                        background: checked ? 'rgba(37, 99, 235, 0.12)' : 'transparent',
                        border: checked ? '1px solid rgba(59, 130, 246, 0.35)' : '1px solid transparent',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleTeamMember(member.name)}
                        style={{ marginTop: 3, width: 14, height: 14, accentColor: '#2563eb', flexShrink: 0 }}
                      />
                      <span style={{ lineHeight: 1.35, minWidth: 0 }}>
                        <span style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--cc-text)' }}>
                          {member.name}
                        </span>
                        <span className="cc-meta-line" style={{ display: 'block', fontSize: 11, marginTop: 1 }}>
                          {member.role}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="cc-field">
              <label htmlFor="pf-summary">Project Summary</label>
              <textarea
                id="pf-summary"
                rows={2}
                className="cc-textarea"
                placeholder="A warm, clear description of what this project does and who it helps..."
                value={editing.summary || ''}
                onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
              />
            </div>

            <div className="cc-form-grid">
              <div className="cc-field">
                <label htmlFor="pf-problem">The Challenge (optional)</label>
                <textarea
                  id="pf-problem"
                  rows={2}
                  className="cc-textarea"
                  placeholder="What problem were we solving?"
                  value={editing.problemContext || ''}
                  onChange={(e) => setEditing({ ...editing, problemContext: e.target.value })}
                />
              </div>
              <div className="cc-field">
                <label htmlFor="pf-impl">How We Built It (optional)</label>
                <textarea
                  id="pf-impl"
                  rows={2}
                  className="cc-textarea"
                  placeholder="High-level approach without exposing sensitive internals..."
                  value={editing.technicalImplementation || ''}
                  onChange={(e) => setEditing({ ...editing, technicalImplementation: e.target.value })}
                />
              </div>
            </div>

            <div className="cc-field">
              <label htmlFor="pf-features">Key Highlights (one per line)</label>
              <textarea
                id="pf-features"
                rows={3}
                className="cc-textarea"
                placeholder={'Live Progress Tracking\nRole-Based Access\nOffline Support'}
                value={featuresLines}
                onChange={(e) => setFeaturesLines(e.target.value)}
              />
            </div>
          </form>
        )}
      </CcModal>
    </div>
  );
}

// ============================================================================
// 4. Services CMS
// ============================================================================
export function ServicesView({ onNotify, onAuthLost }: CcSharedViewProps) {
  const [items, setItems] = useState<CcServiceItem[]>([]);
  const [editing, setEditing] = useState<Partial<CcServiceItem> | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await ccFetch<{ services: CcServiceItem[] }>('/api/rvit/cc/services');
    if (res.status === 401) {
      onAuthLost();
      return;
    }
    if (res.ok) setItems(res.data.services || []);
  }, [onAuthLost]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!editing?.title?.trim() || busy) return;
    setBusy(true);
    const url = editing.id ? `/api/rvit/cc/services/${encodeURIComponent(editing.id)}` : '/api/rvit/cc/services';
    const res = await ccFetch(url, {
      method: editing.id ? 'PATCH' : 'POST',
      body: JSON.stringify(editing),
    });
    setBusy(false);
    if (res.ok) {
      setEditing(null);
      onNotify('Service updated.', 'success');
      await load();
    }
  }

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Services CMS</h1>
          <p className="cc-view-sub">Manage all 12 RVITians service offerings, featured status, and call-to-action labels.</p>
        </div>
        <button
          type="button"
          className="cc-btn cc-btn-primary"
          onClick={() => setEditing({ title: '', tagline: '', ctaLabel: 'Discuss Architecture', status: 'published', isFeatured: false })}
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add Service</span>
        </button>
      </div>

      <div className="cc-panel">
        <div className="cc-table-wrap">
          <table className="cc-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Service</th>
                <th>CTA Label</th>
                <th>Featured</th>
                <th>Status</th>
                <th className="num">Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((s) => (
                <tr key={s.id}>
                  <td className="cc-tabular">{s.number}</td>
                  <td>
                    <strong>{s.title}</strong>
                    <div className="cc-meta-line">{s.tagline.slice(0, 72)}</div>
                  </td>
                  <td>{s.ctaLabel}</td>
                  <td>{s.isFeatured ? 'Featured' : 'Standard'}</td>
                  <td>
                    <CcStatusBadge status={s.status} />
                  </td>
                  <td className="num">
                    <button type="button" className="cc-btn cc-btn-sm" onClick={() => setEditing(s)}>
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <CcModal
        open={Boolean(editing)}
        title={editing?.id ? `Edit Service · ${editing.title}` : 'New Service Offering'}
        onClose={() => setEditing(null)}
        footer={
          <>
            <button type="button" className="cc-btn" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button type="submit" form="svc-form" className="cc-btn cc-btn-primary" disabled={busy}>
              Save Service
            </button>
          </>
        }
      >
        {editing && (
          <form id="svc-form" onSubmit={(e) => void save(e)}>
            <div className="cc-field">
              <label htmlFor="svc-title">Service Title</label>
              <input
                id="svc-title"
                required
                className="cc-input"
                value={editing.title || ''}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              />
            </div>
            <div className="cc-field">
              <label htmlFor="svc-tag">Tagline</label>
              <input
                id="svc-tag"
                className="cc-input"
                value={editing.tagline || ''}
                onChange={(e) => setEditing({ ...editing, tagline: e.target.value })}
              />
            </div>
            <div className="cc-form-grid">
              <div className="cc-field">
                <label htmlFor="svc-cta">CTA Label</label>
                <input
                  id="svc-cta"
                  className="cc-input"
                  value={editing.ctaLabel || ''}
                  onChange={(e) => setEditing({ ...editing, ctaLabel: e.target.value })}
                />
              </div>
              <div className="cc-field">
                <label htmlFor="svc-status">Status</label>
                <select
                  id="svc-status"
                  className="cc-select"
                  value={editing.status || 'published'}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as CcServiceItem['status'] })}
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>
            <label className="cc-check-row">
              <input
                type="checkbox"
                checked={Boolean(editing.isFeatured)}
                onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })}
              />
              <span>Feature on Homepage Services Grid</span>
            </label>
          </form>
        )}
      </CcModal>
    </div>
  );
}

// ============================================================================
// 5. FAQs CMS
// ============================================================================
export function FaqsView({ onNotify, onAuthLost }: CcSharedViewProps) {
  const [items, setItems] = useState<CcFaqItem[]>([]);
  const [editing, setEditing] = useState<Partial<CcFaqItem> | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await ccFetch<{ faqs: CcFaqItem[] }>('/api/rvit/cc/faqs');
    if (res.status === 401) {
      onAuthLost();
      return;
    }
    if (res.ok) setItems(res.data.faqs || []);
  }, [onAuthLost]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!editing?.question?.trim() || busy) return;
    setBusy(true);
    const url = editing.id ? `/api/rvit/cc/faqs/${encodeURIComponent(editing.id)}` : '/api/rvit/cc/faqs';
    const res = await ccFetch(url, {
      method: editing.id ? 'PATCH' : 'POST',
      body: JSON.stringify(editing),
    });
    setBusy(false);
    if (res.ok) {
      setEditing(null);
      onNotify('FAQ saved.', 'success');
      await load();
    }
  }

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">FAQs Management</h1>
          <p className="cc-view-sub">Publish and organize frequently asked questions displayed on the RVITians site.</p>
        </div>
        <button
          type="button"
          className="cc-btn cc-btn-primary"
          onClick={() => setEditing({ question: '', answer: '', category: 'Engagement', isPublished: true })}
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add FAQ</span>
        </button>
      </div>

      <div className="cc-panel">
        <div className="cc-table-wrap">
          <table className="cc-table">
            <thead>
              <tr>
                <th>Question</th>
                <th>Category</th>
                <th>Status</th>
                <th className="num">Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((f) => (
                <tr key={f.id}>
                  <td>
                    <strong>{f.question}</strong>
                    <div className="cc-meta-line">{f.answer.slice(0, 88)}...</div>
                  </td>
                  <td>{f.category}</td>
                  <td>
                    <CcStatusBadge status={f.isPublished ? 'published' : 'draft'} />
                  </td>
                  <td className="num">
                    <button type="button" className="cc-btn cc-btn-sm" onClick={() => setEditing(f)}>
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <CcModal
        open={Boolean(editing)}
        title={editing?.id ? 'Edit FAQ' : 'Add FAQ'}
        onClose={() => setEditing(null)}
        footer={
          <>
            <button type="button" className="cc-btn" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button type="submit" form="faq-form" className="cc-btn cc-btn-primary" disabled={busy}>
              Save FAQ
            </button>
          </>
        }
      >
        {editing && (
          <form id="faq-form" onSubmit={(e) => void save(e)}>
            <div className="cc-field">
              <label htmlFor="faq-q">Question</label>
              <input
                id="faq-q"
                required
                className="cc-input"
                value={editing.question || ''}
                onChange={(e) => setEditing({ ...editing, question: e.target.value })}
              />
            </div>
            <div className="cc-field">
              <label htmlFor="faq-a">Answer</label>
              <textarea
                id="faq-a"
                rows={4}
                required
                className="cc-textarea"
                value={editing.answer || ''}
                onChange={(e) => setEditing({ ...editing, answer: e.target.value })}
              />
            </div>
            <label className="cc-check-row">
              <input
                type="checkbox"
                checked={Boolean(editing.isPublished)}
                onChange={(e) => setEditing({ ...editing, isPublished: e.target.checked })}
              />
              <span>Published on public FAQ section</span>
            </label>
          </form>
        )}
      </CcModal>
    </div>
  );
}

// ============================================================================
// 6. Company Information
// ============================================================================
export function CompanyInfoView({ onNotify, onAuthLost }: CcSharedViewProps) {
  const [info, setInfo] = useState<CcCompanyInfo | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    ccFetch<{ companyInfo: CcCompanyInfo }>('/api/rvit/cc/company').then((res) => {
      if (res.status === 401) {
        onAuthLost();
        return;
      }
      if (res.ok) setInfo(res.data.companyInfo);
    });
  }, [onAuthLost]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!info || busy) return;
    setBusy(true);
    const res = await ccFetch<{ companyInfo: CcCompanyInfo }>('/api/rvit/cc/company', {
      method: 'PUT',
      body: JSON.stringify(info),
    });
    setBusy(false);
    if (res.ok) {
      setInfo(res.data.companyInfo);
      onNotify('Company information saved.', 'success');
    } else {
      onNotify(res.data.error || 'Failed to save.', 'error');
    }
  }

  if (!info) return <div className="cc-empty">Loading company profile...</div>;

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Company Information &amp; Brand Identity</h1>
          <p className="cc-view-sub">Central source of truth for RVITians contact details, headquarters address, business hours, and positioning copy.</p>
        </div>
      </div>

      <form className="cc-panel" onSubmit={(e) => void save(e)}>
        <div className="cc-panel-body">
          <div className="cc-form-grid">
            <div className="cc-field">
              <label htmlFor="co-name">Brand Name</label>
              <input id="co-name" className="cc-input" value={info.name} onChange={(e) => setInfo({ ...info, name: e.target.value })} />
            </div>
            <div className="cc-field">
              <label htmlFor="co-email">Primary Contact Email</label>
              <input id="co-email" className="cc-input" value={info.email} onChange={(e) => setInfo({ ...info, email: e.target.value })} />
            </div>
            <div className="cc-field">
              <label htmlFor="co-phone">Phone / WhatsApp</label>
              <input id="co-phone" className="cc-input" value={info.phone} onChange={(e) => setInfo({ ...info, phone: e.target.value })} />
            </div>
            <div className="cc-field">
              <label htmlFor="co-hours">Business Hours</label>
              <input id="co-hours" className="cc-input" value={info.businessHours} onChange={(e) => setInfo({ ...info, businessHours: e.target.value })} />
            </div>
          </div>
          <div className="cc-field">
            <label htmlFor="co-office">Office Name</label>
            <input id="co-office" className="cc-input" value={info.office} onChange={(e) => setInfo({ ...info, office: e.target.value })} />
          </div>
          <div className="cc-field">
            <label htmlFor="co-loc">Full Headquarters Address</label>
            <input id="co-loc" className="cc-input" value={info.location} onChange={(e) => setInfo({ ...info, location: e.target.value })} />
          </div>
          <div className="cc-field">
            <label htmlFor="co-banner">Announcement Banner</label>
            <input id="co-banner" className="cc-input" value={info.announcementBanner} onChange={(e) => setInfo({ ...info, announcementBanner: e.target.value })} />
          </div>
          <div className="cc-field">
            <label htmlFor="co-pos">Brand Positioning Statement</label>
            <textarea id="co-pos" rows={3} className="cc-textarea" value={info.positioning} onChange={(e) => setInfo({ ...info, positioning: e.target.value })} />
          </div>
          <button type="submit" className="cc-btn cc-btn-primary" disabled={busy}>
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{busy ? 'Saving...' : 'Save Company Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

// ============================================================================
// 7. Social Media & Floating Follow Us Manager
// ============================================================================
export function SocialMediaView({ onNotify, onRefreshBootstrap, onAuthLost }: CcSharedViewProps) {
  const [links, setLinks] = useState<SocialLinkItem[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    ccFetch<{ links: SocialLinkItem[] }>('/api/rvit/developer/social-links').then((res) => {
      if (res.status === 401) {
        onAuthLost();
        return;
      }
      if (res.ok && Array.isArray(res.data.links)) setLinks(res.data.links);
    });
  }, [onAuthLost]);

  function updateLink(id: SocialPlatformId, patch: Partial<SocialLinkItem>) {
    setErrors((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setLinks((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    const verdict = validateSocialLinks(links);
    if (!verdict.valid) {
      setErrors(verdict.errors);
      onNotify('Fix highlighted social channel URLs first.', 'error');
      return;
    }
    setBusy(true);
    const res = await ccFetch<{ links: SocialLinkItem[] }>('/api/rvit/developer/social-links', {
      method: 'PUT',
      body: JSON.stringify({ links }),
    });
    setBusy(false);
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to save social links.', 'error');
      return;
    }
    const saved = res.data.links || links;
    setLinks(saved);
    window.dispatchEvent(new CustomEvent('rvit:social-links-updated', { detail: saved }));
    onNotify(`Saved (${getVisibleSocialLinks(saved).length}/${saved.length} channels active).`, 'success');
    await onRefreshBootstrap();
  }

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Social Media &amp; Follow Us Menu</h1>
          <p className="cc-view-sub">Control destination URLs and active/paused status synced directly to the floating Share menu and site footer.</p>
        </div>
      </div>

      <form onSubmit={(e) => void save(e)} className="cc-panel">
        <div className="cc-panel-body">
          <div className="cc-grid-2" style={{ marginBottom: 14 }}>
            {links.map((item) => (
              <div key={item.id} className="cc-thread-item" style={{ marginBottom: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <SocialBrandIcon id={item.id} className="w-4 h-4" />
                    <strong>{item.label}</strong>
                  </div>
                  <button
                    type="button"
                    className={`cc-btn cc-btn-sm ${item.enabled ? 'cc-btn-success' : ''}`}
                    onClick={() => updateLink(item.id, { enabled: !item.enabled })}
                  >
                    {item.enabled ? 'Active' : 'Paused'}
                  </button>
                </div>
                <label htmlFor={`soc-${item.id}`} className="sr-only">
                  {item.label} destination URL
                </label>
                <input
                  id={`soc-${item.id}`}
                  className="cc-input"
                  value={item.url}
                  onChange={(e) => updateLink(item.id, { url: e.target.value })}
                  placeholder={`https://${item.id}.com/rvitians`}
                />
                {errors[item.id] && (
                  <div style={{ color: 'var(--cc-red)', fontSize: 12, marginTop: 4 }}>{errors[item.id]}</div>
                )}
              </div>
            ))}
          </div>
          <button type="submit" className="cc-btn cc-btn-primary" disabled={busy}>
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{busy ? 'Saving Channels...' : 'Save Social Channels'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

// ============================================================================
// 8. Talksy AI Control Center
// ============================================================================
export function TalksyAiView({ onNotify, onAuthLost }: CcSharedViewProps) {
  const [cfg, setCfg] = useState<CcTalksyConfig | null>(null);
  const [quickCsv, setQuickCsv] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    ccFetch<{ talksyConfig: CcTalksyConfig }>('/api/rvit/cc/talksy').then((res) => {
      if (res.status === 401) {
        onAuthLost();
        return;
      }
      if (res.ok && res.data.talksyConfig) {
        setCfg(res.data.talksyConfig);
        setQuickCsv(res.data.talksyConfig.quickReplies.join(', '));
      }
    });
  }, [onAuthLost]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!cfg || busy) return;
    setBusy(true);
    const res = await ccFetch<{ talksyConfig: CcTalksyConfig }>('/api/rvit/cc/talksy', {
      method: 'PUT',
      body: JSON.stringify({
        ...cfg,
        quickReplies: quickCsv
          .split(',')
          .map((q) => q.trim())
          .filter(Boolean),
      }),
    });
    setBusy(false);
    if (res.ok) {
      setCfg(res.data.talksyConfig);
      onNotify('Talksy AI configuration updated.', 'success');
    } else {
      onNotify(res.data.error || 'Failed to save Talksy configuration.', 'error');
    }
  }

  if (!cfg) return <div className="cc-empty">Loading Talksy AI control state...</div>;

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Talksy AI Control Center</h1>
          <p className="cc-view-sub">Manage availability state, intake mode, daily scoping limits, and guided quick-reply prompts.</p>
        </div>
        <CcStatusBadge status={cfg.isEnabled ? cfg.availabilityMode : 'maintenance'} />
      </div>

      <form className="cc-panel" onSubmit={(e) => void save(e)}>
        <div className="cc-panel-body">
          <div className="cc-form-grid">
            <div className="cc-field">
              <label htmlFor="tk-mode">Availability Mode</label>
              <select
                id="tk-mode"
                className="cc-select"
                value={cfg.availabilityMode}
                onChange={(e) => setCfg({ ...cfg, availabilityMode: e.target.value as CcTalksyConfig['availabilityMode'] })}
              >
                <option value="online">Online (Accepting Scopes)</option>
                <option value="busy">Busy (Extended SLA)</option>
                <option value="waitlist">Waitlist Only</option>
                <option value="maintenance">Maintenance Mode</option>
              </select>
            </div>
            <div className="cc-field">
              <label htmlFor="tk-intake">Intake Workflow</label>
              <select
                id="tk-intake"
                className="cc-select"
                value={cfg.intakeMode}
                onChange={(e) => setCfg({ ...cfg, intakeMode: e.target.value as CcTalksyConfig['intakeMode'] })}
              >
                <option value="guided_scoping">Guided AI Scoping</option>
                <option value="quick_brief">Quick Technical Brief</option>
                <option value="enterprise_rfp">Enterprise RFP Intake</option>
              </select>
            </div>
            <div className="cc-field">
              <label htmlFor="tk-limit">Daily Request Cap</label>
              <input
                id="tk-limit"
                type="number"
                min={1}
                max={500}
                className="cc-input"
                value={cfg.dailyRequestLimit}
                onChange={(e) => setCfg({ ...cfg, dailyRequestLimit: Number(e.target.value || 40) })}
              />
            </div>
            <div className="cc-field">
              <label htmlFor="tk-email">Escalation Email</label>
              <input
                id="tk-email"
                className="cc-input"
                value={cfg.escalationEmail}
                onChange={(e) => setCfg({ ...cfg, escalationEmail: e.target.value })}
              />
            </div>
          </div>
          <div className="cc-field">
            <label htmlFor="tk-status">Public Status Notice</label>
            <input
              id="tk-status"
              className="cc-input"
              value={cfg.statusMessage}
              onChange={(e) => setCfg({ ...cfg, statusMessage: e.target.value })}
            />
          </div>
          <div className="cc-field">
            <label htmlFor="tk-welcome">Welcome Prompt</label>
            <textarea
              id="tk-welcome"
              rows={2}
              className="cc-textarea"
              value={cfg.welcomePrompt}
              onChange={(e) => setCfg({ ...cfg, welcomePrompt: e.target.value })}
            />
          </div>
          <div className="cc-field">
            <label htmlFor="tk-quick">Quick Replies (comma separated)</label>
            <input id="tk-quick" className="cc-input" value={quickCsv} onChange={(e) => setQuickCsv(e.target.value)} />
          </div>
          <div className="cc-actions-row" style={{ marginBottom: 14 }}>
            <label className="cc-check-row">
              <input
                type="checkbox"
                checked={cfg.isEnabled}
                onChange={(e) => setCfg({ ...cfg, isEnabled: e.target.checked })}
              />
              <span>Talksy AI Widget Enabled</span>
            </label>
            <label className="cc-check-row">
              <input
                type="checkbox"
                checked={cfg.acceptNewRequests}
                onChange={(e) => setCfg({ ...cfg, acceptNewRequests: e.target.checked })}
              />
              <span>Accept New Project Brief Submissions</span>
            </label>
          </div>
          <button type="submit" className="cc-btn cc-btn-primary" disabled={busy}>
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{busy ? 'Applying...' : 'Save Talksy AI Controls'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

// ============================================================================
// 9. Other Products (Platform Domains)
// ============================================================================
export function ProductsView({ onNotify, onAuthLost }: CcSharedViewProps) {
  const [items, setItems] = useState<CcProductItem[]>([]);
  const [editing, setEditing] = useState<Partial<CcProductItem> | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await ccFetch<{ products: CcProductItem[] }>('/api/rvit/cc/products');
    if (res.status === 401) {
      onAuthLost();
      return;
    }
    if (res.ok) setItems(res.data.products || []);
  }, [onAuthLost]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!editing?.name?.trim() || busy) return;
    setBusy(true);
    const url = editing.id ? `/api/rvit/cc/products/${encodeURIComponent(editing.id)}` : '/api/rvit/cc/products';
    const res = await ccFetch(url, {
      method: editing.id ? 'PATCH' : 'POST',
      body: JSON.stringify(editing),
    });
    setBusy(false);
    if (res.ok) {
      setEditing(null);
      onNotify('Product domain saved.', 'success');
      await load();
    }
  }

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Other Products &amp; Platform Domains</h1>
          <p className="cc-view-sub">Manage OpsSuite, CloudPulse, Nexus Core, FlowEngine, and LaunchPad architectural domains.</p>
        </div>
        <button
          type="button"
          className="cc-btn cc-btn-primary"
          onClick={() => setEditing({ name: '', category: 'SaaS Products', tagline: '', status: 'active' })}
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add Product Domain</span>
        </button>
      </div>

      <div className="cc-panel">
        <div className="cc-table-wrap">
          <table className="cc-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Deployment Model</th>
                <th>Status</th>
                <th className="num">Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.name}</strong>
                    <div className="cc-meta-line">{p.tagline}</div>
                  </td>
                  <td>{p.category}</td>
                  <td>{p.deploymentApproach}</td>
                  <td>
                    <CcStatusBadge status={p.status} />
                  </td>
                  <td className="num">
                    <button type="button" className="cc-btn cc-btn-sm" onClick={() => setEditing(p)}>
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <CcModal
        open={Boolean(editing)}
        title={editing?.id ? `Edit ${editing.name}` : 'Add Platform Product'}
        onClose={() => setEditing(null)}
        footer={
          <>
            <button type="button" className="cc-btn" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button type="submit" form="prod-form" className="cc-btn cc-btn-primary" disabled={busy}>
              Save Product
            </button>
          </>
        }
      >
        {editing && (
          <form id="prod-form" onSubmit={(e) => void save(e)}>
            <div className="cc-form-grid">
              <div className="cc-field">
                <label htmlFor="prd-name">Product Name</label>
                <input
                  id="prd-name"
                  required
                  className="cc-input"
                  value={editing.name || ''}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                />
              </div>
              <div className="cc-field">
                <label htmlFor="prd-status">Lifecycle Status</label>
                <select
                  id="prd-status"
                  className="cc-select"
                  value={editing.status || 'active'}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as CcProductItem['status'] })}
                >
                  <option value="active">Active</option>
                  <option value="beta">Beta</option>
                  <option value="roadmap">Roadmap</option>
                </select>
              </div>
            </div>
            <div className="cc-field">
              <label htmlFor="prd-tag">Tagline</label>
              <input
                id="prd-tag"
                className="cc-input"
                value={editing.tagline || ''}
                onChange={(e) => setEditing({ ...editing, tagline: e.target.value })}
              />
            </div>
            <div className="cc-field">
              <label htmlFor="prd-dep">Deployment Approach</label>
              <input
                id="prd-dep"
                className="cc-input"
                value={editing.deploymentApproach || ''}
                onChange={(e) => setEditing({ ...editing, deploymentApproach: e.target.value })}
              />
            </div>
          </form>
        )}
      </CcModal>
    </div>
  );
}
