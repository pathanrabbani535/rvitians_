import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Crown,
  ExternalLink,
  Eye,
  EyeOff,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import type {
  VanguardHighlightItem,
  VanguardIconKey,
  VanguardMemberRecord,
  VanguardSquadData,
} from '../../types/rvitians';
import { VANGUARD_HIGHLIGHT_ICONS, VANGUARD_ICON_KEYS } from '../../utils/vanguardDefaults';
import { ccFetch, CcModal, CcStatusBadge, type CcSharedViewProps } from './ccClient';

const ICON_LABELS: Record<VanguardIconKey, string> = {
  laptop: 'Laptop (Full-Stack)',
  server: 'Server (Systems)',
  palette: 'Palette (UI/UX)',
  cogs: 'Gears (DevOps)',
  code: 'Code (Engineering)',
  cpu: 'CPU (AI & ML)',
  sparkles: 'Sparkles (Innovation)',
  shield: 'Shield (Security)',
};

const HIGHLIGHT_ICON_LABELS: Record<VanguardHighlightItem['iconKey'], string> = {
  server: 'Server / Infrastructure',
  award: 'Award / Stipend',
  shield: 'Shield / Reliability',
  sparkles: 'Sparkles / Craft',
};

interface VanguardSquadViewProps extends CcSharedViewProps {
  onPreviewLive?: () => void;
}

export function VanguardSquadView({
  onNotify,
  onRefreshBootstrap,
  onAuthLost,
  onPreviewLive,
}: VanguardSquadViewProps) {
  const [squad, setSquad] = useState<VanguardSquadData | null>(null);
  const [tab, setTab] = useState<'roster' | 'settings'>('roster');
  const [editing, setEditing] = useState<Partial<VanguardMemberRecord> | null>(null);
  const [specialtiesCsv, setSpecialtiesCsv] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Config draft state
  const [configDraft, setConfigDraft] = useState<Omit<VanguardSquadData, 'members'> | null>(null);

  const syncLiveEvent = useCallback((nextSquad: VanguardSquadData) => {
    window.dispatchEvent(new CustomEvent('rvit:vanguard-updated', { detail: nextSquad }));
  }, []);

  const load = useCallback(async () => {
    const res = await ccFetch<{ squad: VanguardSquadData }>('/api/rvit/cc/vanguard');
    if (res.status === 401) {
      onAuthLost();
      return;
    }
    if (res.ok && res.data.squad) {
      setSquad(res.data.squad);
      const { members: _ignore, ...cfg } = res.data.squad;
      setConfigDraft(cfg);
      syncLiveEvent(res.data.squad);
    }
  }, [onAuthLost, syncLiveEvent]);

  useEffect(() => {
    void load();
  }, [load]);

  function openMemberEditor(member?: VanguardMemberRecord) {
    setConfirmDeleteId(null);
    if (member) {
      setEditing({ ...member });
      setSpecialtiesCsv(member.specialties.join(', '));
    } else {
      const nextOrder = (squad?.members.reduce((m, x) => Math.max(m, x.displayOrder), 0) || 0) + 1;
      setEditing({
        name: '',
        role: '',
        cohort: 'B.Tech CSE · 3rd Year',
        bio: '',
        builtTitle: '',
        builtUrl: '/portfolio',
        githubUrl: '',
        linkedinUrl: '',
        portfolioUrl: '',
        avatarUrl: '',
        iconKey: 'laptop',
        displayOrder: nextOrder,
        isFeatured: true,
        status: 'active',
      });
      setSpecialtiesCsv('TypeScript, React, Cloud Architecture');
    }
  }

  async function saveMember(e: FormEvent) {
    e.preventDefault();
    if (!editing || !editing.name?.trim()) return;
    setBusy(true);
    const specialties = specialtiesCsv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const payload = {
      ...editing,
      specialties,
    };
    const isUpdate = Boolean(editing.id);
    const url = isUpdate
      ? `/api/rvit/cc/vanguard/members/${editing.id}`
      : '/api/rvit/cc/vanguard/members';
    const res = await ccFetch<{ squad: VanguardSquadData }>(url, {
      method: isUpdate ? 'PATCH' : 'POST',
      body: JSON.stringify(payload),
    });
    setBusy(false);
    if (res.status === 401) {
      onAuthLost();
      return;
    }
    if (res.ok && res.data.squad) {
      setSquad(res.data.squad);
      syncLiveEvent(res.data.squad);
      setEditing(null);
      onNotify(
        isUpdate ? `Updated ${editing.name} in Vanguard Squad.` : `Added ${editing.name} to Vanguard Squad.`,
        'success',
      );
      await onRefreshBootstrap();
    } else {
      onNotify(res.data.error || 'Could not save Vanguard builder.', 'error');
    }
  }

  async function toggleMemberStatus(member: VanguardMemberRecord) {
    setBusy(true);
    const nextStatus = member.status === 'active' ? 'hidden' : 'active';
    const res = await ccFetch<{ squad: VanguardSquadData }>(
      `/api/rvit/cc/vanguard/members/${member.id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ name: member.name, status: nextStatus }),
      },
    );
    setBusy(false);
    if (res.status === 401) {
      onAuthLost();
      return;
    }
    if (res.ok && res.data.squad) {
      setSquad(res.data.squad);
      syncLiveEvent(res.data.squad);
      onNotify(
        `${member.name} is now ${nextStatus === 'active' ? 'visible on the live site' : 'hidden from the public page'}.`,
        'info',
      );
    } else {
      onNotify(res.data.error || 'Could not update member visibility.', 'error');
    }
  }

  async function moveMember(member: VanguardMemberRecord, direction: -1 | 1) {
    if (!squad) return;
    const sorted = [...squad.members].sort((a, b) => a.displayOrder - b.displayOrder);
    const idx = sorted.findIndex((m) => m.id === member.id);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= sorted.length) return;

    const neighbor = sorted[swapIdx];
    setBusy(true);
    const firstRes = await ccFetch(`/api/rvit/cc/vanguard/members/${member.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ name: member.name, displayOrder: neighbor.displayOrder }),
    });
    if (!firstRes.ok) {
      setBusy(false);
      onNotify(firstRes.data.error || 'Failed to reorder Vanguard member.', 'error');
      return;
    }
    const res = await ccFetch<{ squad: VanguardSquadData }>(
      `/api/rvit/cc/vanguard/members/${neighbor.id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ name: neighbor.name, displayOrder: member.displayOrder }),
      },
    );
    setBusy(false);
    if (res.ok && res.data.squad) {
      setSquad(res.data.squad);
      syncLiveEvent(res.data.squad);
      onNotify(`Reordered ${member.name}.`, 'info');
    } else {
      onNotify(res.data.error || 'Failed to complete Vanguard member reorder.', 'error');
    }
  }

  async function deleteMember(id: string) {
    setBusy(true);
    const res = await ccFetch<{ squad: VanguardSquadData }>(`/api/rvit/cc/vanguard/members/${id}`, {
      method: 'DELETE',
    });
    setBusy(false);
    if (res.status === 401) {
      onAuthLost();
      return;
    }
    if (res.ok && res.data.squad) {
      setSquad(res.data.squad);
      syncLiveEvent(res.data.squad);
      setConfirmDeleteId(null);
      onNotify('Removed developer from Vanguard Squad.', 'info');
      await onRefreshBootstrap();
    } else {
      onNotify(res.data.error || 'Could not remove developer.', 'error');
    }
  }

  async function saveConfig(e: FormEvent) {
    e.preventDefault();
    if (!configDraft) return;
    setBusy(true);
    const res = await ccFetch<{ squad: VanguardSquadData }>('/api/rvit/cc/vanguard/config', {
      method: 'PUT',
      body: JSON.stringify(configDraft),
    });
    setBusy(false);
    if (res.status === 401) {
      onAuthLost();
      return;
    }
    if (res.ok && res.data.squad) {
      setSquad(res.data.squad);
      const { members: _ignore, ...cfg } = res.data.squad;
      setConfigDraft(cfg);
      syncLiveEvent(res.data.squad);
      onNotify('Vanguard Squad header, Executive Mentor & highlights saved.', 'success');
      await onRefreshBootstrap();
    } else {
      onNotify(res.data.error || 'Failed to update Vanguard Squad settings.', 'error');
    }
  }

  async function quickToggleSectionVisible() {
    if (!configDraft) return;
    const nextVisible = !configDraft.isVisible;
    setBusy(true);
    const res = await ccFetch<{ squad: VanguardSquadData }>('/api/rvit/cc/vanguard/config', {
      method: 'PUT',
      body: JSON.stringify({ isVisible: nextVisible }),
    });
    setBusy(false);
    if (res.ok && res.data.squad) {
      setSquad(res.data.squad);
      const { members: _ignore, ...cfg } = res.data.squad;
      setConfigDraft(cfg);
      syncLiveEvent(res.data.squad);
      onNotify(
        nextVisible
          ? 'Vanguard Squad section is now live at /about#vanguard-dev.'
          : 'Vanguard Squad section is temporarily hidden from public visitors.',
        'info',
      );
    } else {
      onNotify(res.data.error || 'Failed to update Vanguard section visibility.', 'error');
    }
  }

  const members = squad ? [...squad.members].sort((a, b) => a.displayOrder - b.displayOrder) : [];
  const activeCount = members.filter((m) => m.status === 'active').length;

  return (
    <div className="cc-stack">
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Crown className="w-5 h-5 text-amber-500" aria-hidden="true" />
            <span>Vanguard Core Development Squad</span>
          </h1>
          <p className="cc-view-sub">
            Manage the Executive Mentor spotlight, Vanguard developers roster, active links, and
            fellowship highlights shown at <code>/about#vanguard-dev</code>.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {configDraft && (
            <button
              type="button"
              className="cc-btn"
              disabled={busy}
              onClick={() => void quickToggleSectionVisible()}
            >
              {configDraft.isVisible ? (
                <>
                  <Eye className="w-4 h-4" aria-hidden="true" /> Section Live
                </>
              ) : (
                <>
                  <EyeOff className="w-4 h-4" aria-hidden="true" /> Section Hidden
                </>
              )}
            </button>
          )}
          {onPreviewLive && (
            <button type="button" className="cc-btn" onClick={onPreviewLive}>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
              View Live (#vanguard-dev)
            </button>
          )}
          <button
            type="button"
            className="cc-btn cc-btn-primary"
            onClick={() => openMemberEditor()}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Vanguard Builder
          </button>
        </div>
      </div>

      {/* Sub-view Switcher */}
      <div className="cc-panel" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className={`cc-btn cc-btn-sm ${tab === 'roster' ? 'cc-btn-primary' : ''}`}
            onClick={() => setTab('roster')}
          >
            Core Builders Roster ({activeCount}/{members.length} Active)
          </button>
          <button
            type="button"
            className={`cc-btn cc-btn-sm ${tab === 'settings' ? 'cc-btn-primary' : ''}`}
            onClick={() => setTab('settings')}
          >
            Executive Mentor &amp; Section Copy
          </button>
        </div>
        <span className="cc-meta-line">
          Active route anchor: <strong>/about#vanguard-dev</strong>
        </span>
      </div>

      {tab === 'roster' && (
        <div className="cc-panel">
          <div className="cc-table-wrap">
            <table className="cc-table">
              <thead>
                <tr>
                  <th style={{ width: 64 }}>Order</th>
                  <th>Builder &amp; Role</th>
                  <th>Flagship Build &amp; Active Links</th>
                  <th>Status</th>
                  <th className="num">Actions</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m, idx) => {
                  const linkCount = [m.builtUrl, m.githubUrl, m.linkedinUrl, m.portfolioUrl].filter(Boolean).length;
                  return (
                    <tr key={m.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <span className="font-mono text-xs">{String(idx + 1).padStart(2, '0')}</span>
                          <button
                            type="button"
                            className="cc-btn cc-btn-sm"
                            style={{ padding: '2px 5px' }}
                            disabled={busy || idx === 0}
                            aria-label={`Move ${m.name} up`}
                            onClick={() => void moveMember(m, -1)}
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            className="cc-btn cc-btn-sm"
                            style={{ padding: '2px 5px' }}
                            disabled={busy || idx === members.length - 1}
                            aria-label={`Move ${m.name} down`}
                            onClick={() => void moveMember(m, 1)}
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                      <td>
                        <strong>{m.name}</strong>
                        <div className="cc-meta-line">
                          {m.role} {m.cohort ? `· ${m.cohort}` : ''}
                        </div>
                        {m.specialties.length > 0 && (
                          <div className="cc-meta-line">{m.specialties.join(' · ')}</div>
                        )}
                      </td>
                      <td>
                        <strong>{m.builtTitle || '—'}</strong>
                        <div className="cc-meta-line">
                          {linkCount} active {linkCount === 1 ? 'link' : 'links'} configured
                        </div>
                      </td>
                      <td>
                        <CcStatusBadge status={m.status === 'active' ? 'published' : 'draft'} />
                      </td>
                      <td className="num">
                        <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="cc-btn cc-btn-sm"
                            disabled={busy}
                            onClick={() => void toggleMemberStatus(m)}
                          >
                            {m.status === 'active' ? 'Hide' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            className="cc-btn cc-btn-sm"
                            onClick={() => openMemberEditor(m)}
                          >
                            Edit
                          </button>
                          {confirmDeleteId === m.id ? (
                            <button
                              type="button"
                              className="cc-btn cc-btn-sm cc-btn-danger"
                              disabled={busy}
                              onClick={() => void deleteMember(m.id)}
                            >
                              Confirm Delete
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="cc-btn cc-btn-sm"
                              aria-label={`Delete ${m.name}`}
                              onClick={() => setConfirmDeleteId(m.id)}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {members.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 28 }}>
                      No Vanguard builders yet. Click &ldquo;Add Vanguard Builder&rdquo; to publish your first squad member.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'settings' && configDraft && (
        <form className="cc-stack" onSubmit={(e) => void saveConfig(e)}>
          {/* Section Heading & Visibility */}
          <div className="cc-panel" style={{ padding: 20 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>
              Section Heading &amp; Visibility
            </h2>
            <div className="cc-form-grid">
              <div className="cc-field">
                <label htmlFor="vg-eyebrow">Eyebrow Kicker</label>
                <input
                  id="vg-eyebrow"
                  className="cc-input"
                  value={configDraft.eyebrow}
                  onChange={(e) => setConfigDraft({ ...configDraft, eyebrow: e.target.value })}
                />
              </div>
              <div className="cc-field">
                <label htmlFor="vg-title">Section Title</label>
                <input
                  id="vg-title"
                  className="cc-input"
                  value={configDraft.title}
                  onChange={(e) => setConfigDraft({ ...configDraft, title: e.target.value })}
                />
              </div>
            </div>
            <div className="cc-field">
              <label htmlFor="vg-subtitle">Visionary Intro Copy</label>
              <textarea
                id="vg-subtitle"
                rows={2}
                className="cc-textarea"
                value={configDraft.subtitle}
                onChange={(e) => setConfigDraft({ ...configDraft, subtitle: e.target.value })}
              />
            </div>
          </div>

          {/* Executive Mentor Spotlight */}
          <div className="cc-panel" style={{ padding: 20 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>
              Executive Mentor Spotlight
            </h2>
            <div className="cc-form-grid">
              <div className="cc-field">
                <label htmlFor="vg-m-name">Mentor Name</label>
                <input
                  id="vg-m-name"
                  className="cc-input"
                  value={configDraft.mentor.name}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      mentor: { ...configDraft.mentor, name: e.target.value },
                    })
                  }
                />
              </div>
              <div className="cc-field">
                <label htmlFor="vg-m-badge">Top Kicker</label>
                <input
                  id="vg-m-badge"
                  className="cc-input"
                  value={configDraft.mentor.badge}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      mentor: { ...configDraft.mentor, badge: e.target.value },
                    })
                  }
                />
              </div>
              <div className="cc-field">
                <label htmlFor="vg-m-role">Title &amp; Institution</label>
                <input
                  id="vg-m-role"
                  className="cc-input"
                  value={configDraft.mentor.role}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      mentor: { ...configDraft.mentor, role: e.target.value },
                    })
                  }
                />
              </div>
              <div className="cc-field">
                <label htmlFor="vg-m-pledge">Mentorship Pledge</label>
                <input
                  id="vg-m-pledge"
                  className="cc-input"
                  value={configDraft.mentor.pledge}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      mentor: { ...configDraft.mentor, pledge: e.target.value },
                    })
                  }
                />
              </div>
              <div className="cc-field">
                <label htmlFor="vg-m-cta-label">Active CTA Button Label</label>
                <input
                  id="vg-m-cta-label"
                  className="cc-input"
                  value={configDraft.mentor.ctaLabel}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      mentor: { ...configDraft.mentor, ctaLabel: e.target.value },
                    })
                  }
                />
              </div>
              <div className="cc-field">
                <label htmlFor="vg-m-cta-url">Active CTA Link (/chat or https://...)</label>
                <input
                  id="vg-m-cta-url"
                  className="cc-input"
                  value={configDraft.mentor.ctaUrl}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      mentor: { ...configDraft.mentor, ctaUrl: e.target.value },
                    })
                  }
                />
              </div>
            </div>
            <div className="cc-field">
              <label htmlFor="vg-m-avatar">Portrait Photo URL (optional — leave blank for royal monogram)</label>
              <input
                id="vg-m-avatar"
                className="cc-input"
                placeholder="https://... or /assets/..."
                value={configDraft.mentor.avatarUrl}
                onChange={(e) =>
                  setConfigDraft({
                    ...configDraft,
                    mentor: { ...configDraft.mentor, avatarUrl: e.target.value },
                  })
                }
              />
            </div>
            <div className="cc-field">
              <label htmlFor="vg-m-statement">Mentorship Vision Statement</label>
              <textarea
                id="vg-m-statement"
                rows={3}
                className="cc-textarea"
                value={configDraft.mentor.statement}
                onChange={(e) =>
                  setConfigDraft({
                    ...configDraft,
                    mentor: { ...configDraft.mentor, statement: e.target.value },
                  })
                }
              />
            </div>
          </div>

          {/* Infrastructure & Stipend Highlights */}
          <div className="cc-panel" style={{ padding: 20 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>
              Fellowship Infrastructure &amp; Stipend Highlights
            </h2>
            <div className="cc-stack">
              {configDraft.highlights.map((hl, idx) => (
                <div
                  key={hl.id}
                  style={{
                    paddingBottom: 14,
                    borderBottom: idx < configDraft.highlights.length - 1 ? '1px solid var(--cc-border)' : 'none',
                  }}
                >
                  <div className="cc-form-grid">
                    <div className="cc-field">
                      <label htmlFor={`vg-hl-title-${idx}`}>Highlight {idx + 1} Title</label>
                      <input
                        id={`vg-hl-title-${idx}`}
                        className="cc-input"
                        value={hl.title}
                        onChange={(e) => {
                          const next = [...configDraft.highlights];
                          next[idx] = { ...hl, title: e.target.value };
                          setConfigDraft({ ...configDraft, highlights: next });
                        }}
                      />
                    </div>
                    <div className="cc-field">
                      <label htmlFor={`vg-hl-icon-${idx}`}>Icon Style</label>
                      <select
                        id={`vg-hl-icon-${idx}`}
                        className="cc-select"
                        value={hl.iconKey}
                        onChange={(e) => {
                          const next = [...configDraft.highlights];
                          next[idx] = {
                            ...hl,
                            iconKey: e.target.value as VanguardHighlightItem['iconKey'],
                          };
                          setConfigDraft({ ...configDraft, highlights: next });
                        }}
                      >
                        {VANGUARD_HIGHLIGHT_ICONS.map((k) => (
                          <option key={k} value={k}>
                            {HIGHLIGHT_ICON_LABELS[k]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="cc-field" style={{ marginBottom: 0 }}>
                    <label htmlFor={`vg-hl-desc-${idx}`}>Description</label>
                    <textarea
                      id={`vg-hl-desc-${idx}`}
                      rows={2}
                      className="cc-textarea"
                      value={hl.description}
                      onChange={(e) => {
                        const next = [...configDraft.highlights];
                        next[idx] = { ...hl, description: e.target.value };
                        setConfigDraft({ ...configDraft, highlights: next });
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="cc-btn cc-btn-primary" disabled={busy}>
              <Save className="w-4 h-4" aria-hidden="true" />
              {busy ? 'Saving...' : 'Save Vanguard Showcase Settings'}
            </button>
          </div>
        </form>
      )}

      {/* Create / Edit Vanguard Member Modal */}
      <CcModal
        open={Boolean(editing)}
        title={editing?.id ? `Edit Builder — ${editing.name}` : 'Add Vanguard Core Builder'}
        onClose={() => setEditing(null)}
        footer={
          <>
            <button type="button" className="cc-btn" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button
              type="submit"
              form="vanguard-member-form"
              className="cc-btn cc-btn-primary"
              disabled={busy}
            >
              {busy ? 'Saving...' : 'Save Builder'}
            </button>
          </>
        }
      >
        {editing && (
          <form id="vanguard-member-form" onSubmit={(e) => void saveMember(e)}>
            <div className="cc-form-grid">
              <div className="cc-field">
                <label htmlFor="vgm-name">Full Name *</label>
                <input
                  id="vgm-name"
                  required
                  className="cc-input"
                  value={editing.name || ''}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                />
              </div>
              <div className="cc-field">
                <label htmlFor="vgm-role">Role Title *</label>
                <input
                  id="vgm-role"
                  required
                  className="cc-input"
                  placeholder="Lead Full-Stack Architect"
                  value={editing.role || ''}
                  onChange={(e) => setEditing({ ...editing, role: e.target.value })}
                />
              </div>
              <div className="cc-field">
                <label htmlFor="vgm-cohort">Cohort / Track</label>
                <input
                  id="vgm-cohort"
                  className="cc-input"
                  placeholder="B.Tech CSE · 3rd Year"
                  value={editing.cohort || ''}
                  onChange={(e) => setEditing({ ...editing, cohort: e.target.value })}
                />
              </div>
              <div className="cc-field">
                <label htmlFor="vgm-icon">Crest Icon</label>
                <select
                  id="vgm-icon"
                  className="cc-select"
                  value={editing.iconKey || 'laptop'}
                  onChange={(e) =>
                    setEditing({ ...editing, iconKey: e.target.value as VanguardIconKey })
                  }
                >
                  {VANGUARD_ICON_KEYS.map((k) => (
                    <option key={k} value={k}>
                      {ICON_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="cc-field">
              <label htmlFor="vgm-bio">Warm Bio &amp; Craft Focus</label>
              <textarea
                id="vgm-bio"
                rows={3}
                className="cc-textarea"
                value={editing.bio || ''}
                onChange={(e) => setEditing({ ...editing, bio: e.target.value })}
              />
            </div>

            <div className="cc-field">
              <label htmlFor="vgm-skills">Core Specialties (comma-separated)</label>
              <input
                id="vgm-skills"
                className="cc-input"
                placeholder="PHP 8.2, MySQL Architecture, Modular APIs"
                value={specialtiesCsv}
                onChange={(e) => setSpecialtiesCsv(e.target.value)}
              />
            </div>

            <div className="cc-form-grid">
              <div className="cc-field">
                <label htmlFor="vgm-built">Flagship Build Name</label>
                <input
                  id="vgm-built"
                  className="cc-input"
                  placeholder="RVIT CMS & LMS"
                  value={editing.builtTitle || ''}
                  onChange={(e) => setEditing({ ...editing, builtTitle: e.target.value })}
                />
              </div>
              <div className="cc-field">
                <label htmlFor="vgm-built-url">Flagship Build Active Link</label>
                <input
                  id="vgm-built-url"
                  className="cc-input"
                  placeholder="/portfolio or https://..."
                  value={editing.builtUrl || ''}
                  onChange={(e) => setEditing({ ...editing, builtUrl: e.target.value })}
                />
              </div>
              <div className="cc-field">
                <label htmlFor="vgm-github">GitHub Active Link</label>
                <input
                  id="vgm-github"
                  className="cc-input"
                  placeholder="https://github.com/..."
                  value={editing.githubUrl || ''}
                  onChange={(e) => setEditing({ ...editing, githubUrl: e.target.value })}
                />
              </div>
              <div className="cc-field">
                <label htmlFor="vgm-linkedin">LinkedIn Active Link</label>
                <input
                  id="vgm-linkedin"
                  className="cc-input"
                  placeholder="https://linkedin.com/in/..."
                  value={editing.linkedinUrl || ''}
                  onChange={(e) => setEditing({ ...editing, linkedinUrl: e.target.value })}
                />
              </div>
              <div className="cc-field">
                <label htmlFor="vgm-portfolio">Portfolio / Live Work Link</label>
                <input
                  id="vgm-portfolio"
                  className="cc-input"
                  placeholder="/portfolio or https://..."
                  value={editing.portfolioUrl || ''}
                  onChange={(e) => setEditing({ ...editing, portfolioUrl: e.target.value })}
                />
              </div>
              <div className="cc-field">
                <label htmlFor="vgm-avatar">Portrait Image URL (optional)</label>
                <input
                  id="vgm-avatar"
                  className="cc-input"
                  placeholder="https://... (blank uses monogram)"
                  value={editing.avatarUrl || ''}
                  onChange={(e) => setEditing({ ...editing, avatarUrl: e.target.value })}
                />
              </div>
              <div className="cc-field">
                <label htmlFor="vgm-order">Display Order</label>
                <input
                  id="vgm-order"
                  type="number"
                  min={1}
                  max={999}
                  className="cc-input"
                  value={editing.displayOrder ?? 1}
                  onChange={(e) => setEditing({ ...editing, displayOrder: Number(e.target.value) })}
                />
              </div>
              <div className="cc-field">
                <label htmlFor="vgm-status">Visibility Status</label>
                <select
                  id="vgm-status"
                  className="cc-select"
                  value={editing.status || 'active'}
                  onChange={(e) =>
                    setEditing({ ...editing, status: e.target.value as 'active' | 'hidden' })
                  }
                >
                  <option value="active">Active (Visible on /about#vanguard-dev)</option>
                  <option value="hidden">Hidden (Draft)</option>
                </select>
              </div>
            </div>
          </form>
        )}
      </CcModal>
    </div>
  );
}
