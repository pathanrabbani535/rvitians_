import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Download, Plus, RefreshCw, Send } from 'lucide-react';
import type { ConceptualBrief, ProjectRequestRecord, TriageAction } from '../../types/rvitians';
import type {
  CcActiveProject,
  CcInquiryRecord,
  ClientDirectoryRow,
} from '../../utils/commandCenterLogic';
import {
  CcDrawer,
  ccFetch,
  CcModal,
  CcStatusBadge,
  formatDateTime,
  formatShortDate,
  getAuthHeaders,
  type CcSharedViewProps,
} from './ccClient';
import { withBasePath } from '../../utils/basePath';

type RequestWithMeta = ProjectRequestRecord & {
  meta: {
    assignedTo: string;
    priority: 'low' | 'normal' | 'high' | 'urgent';
    isArchived: boolean;
    notes: Array<{ id: string; authorName: string; body: string; createdAt: string }>;
    updatedAt: string;
  };
};

// ============================================================================
// 1. Contact Inquiries CRM
// ============================================================================
export function InquiriesView({
  onNotify,
  onRefreshBootstrap,
  onAuthLost,
  onNavigateView,
  focusRef,
  onClearFocus,
}: CcSharedViewProps) {
  const [items, setItems] = useState<CcInquiryRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const [archived, setArchived] = useState(false);
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState<CcInquiryRecord | null>(null);
  const [editStatus, setEditStatus] = useState<CcInquiryRecord['status']>('new');
  const [editPriority, setEditPriority] = useState<CcInquiryRecord['priority']>('normal');
  const [editBudget, setEditBudget] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      q,
      status,
      priority,
      page: String(page),
      perPage: '25',
      archived: archived ? '1' : '0',
    });
    const res = await ccFetch<{ items: CcInquiryRecord[]; total: number; totalPages: number }>(
      `/api/rvit/cc/inquiries?${params.toString()}`,
    );
    setLoading(false);
    if (res.status === 401) {
      onAuthLost();
      return;
    }
    if (res.ok) {
      const list = res.data.items || [];
      setItems(list);
      setTotal(res.data.total || 0);
      setTotalPages(res.data.totalPages || 1);
      if (focusRef) {
        const hit = list.find((i) => i.referenceId === focusRef);
        if (hit) {
          openDrawer(hit);
          onClearFocus?.();
        }
      }
    }
  }, [q, status, priority, page, archived, focusRef, onAuthLost, onClearFocus]);

  useEffect(() => {
    void load();
  }, [load]);

  function openDrawer(item: CcInquiryRecord) {
    setSelected(item);
    setEditStatus(item.status);
    setEditPriority(item.priority);
    setEditBudget(item.budget || '');
    setNoteBody('');
  }

  async function handleSaveInquiry(e: FormEvent) {
    e.preventDefault();
    if (!selected || busy) return;
    setBusy(true);
    const res = await ccFetch<{ record: CcInquiryRecord }>(
      `/api/rvit/cc/inquiries/${encodeURIComponent(selected.referenceId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          status: editStatus,
          priority: editPriority,
          budget: editBudget,
          noteBody: noteBody.trim() || undefined,
        }),
      },
    );
    setBusy(false);
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to update inquiry.', 'error');
      return;
    }
    setSelected(res.data.record);
    setNoteBody('');
    onNotify(`Saved ${selected.referenceId}.`, 'success');
    await Promise.all([load(), onRefreshBootstrap()]);
  }

  async function handleConvert() {
    if (!selected || busy) return;
    setBusy(true);
    const res = await ccFetch<{ convertedRequest: ProjectRequestRecord }>(
      `/api/rvit/cc/inquiries/${encodeURIComponent(selected.referenceId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ convertToRequest: true }),
      },
    );
    setBusy(false);
    if (!res.ok) {
      onNotify(res.data.error || 'Could not convert inquiry.', 'error');
      return;
    }
    onNotify(`Converted to Project Request ${res.data.convertedRequest.referenceId}.`, 'success');
    setSelected(null);
    await Promise.all([load(), onRefreshBootstrap()]);
    onNavigateView('requests', res.data.convertedRequest.referenceId);
  }

  async function handleArchiveOrDelete(hard: boolean) {
    if (!selected || busy) return;
    setBusy(true);
    const res = await ccFetch(
      `/api/rvit/cc/inquiries/${encodeURIComponent(selected.referenceId)}?hard=${hard ? '1' : '0'}`,
      { method: 'DELETE' },
    );
    setBusy(false);
    if (!res.ok) {
      onNotify(res.data.error || 'Action failed.', 'error');
      return;
    }
    onNotify(hard ? `Deleted ${selected.referenceId}.` : `Archived ${selected.referenceId}.`, 'success');
    setSelected(null);
    await Promise.all([load(), onRefreshBootstrap()]);
  }

  async function handleCsvExport() {
    const res = await fetch(
      withBasePath(`/api/rvit/cc/inquiries/export?status=${status}&archived=${archived ? '1' : '0'}`),
      {
        headers: getAuthHeaders(),
      },
    );
    if (!res.ok) {
      onNotify('CSV export failed.', 'error');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rvitians-inquiries.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onNotify('Exported inquiries CSV.', 'success');
  }

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Contact Inquiries CRM</h1>
          <p className="cc-view-sub">Track inbound leads from /contact, assign priority, log notes, and convert qualified briefs into Project Requests.</p>
        </div>
        <div className="cc-actions-row">
          <button type="button" className="cc-btn" onClick={() => setArchived((v) => !v)}>
            {archived ? 'Show Active' : 'Show Archived'}
          </button>
          <button type="button" className="cc-btn" onClick={() => void handleCsvExport()}>
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button type="button" className="cc-btn" onClick={() => void load()}>
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sync</span>
          </button>
        </div>
      </div>

      <div className="cc-toolbar">
        <div className="cc-toolbar-left">
          <label htmlFor="inq-search" className="sr-only">
            Search inquiries
          </label>
          <input
            id="inq-search"
            type="search"
            className="cc-input"
            placeholder="Search reference, client, email..."
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
          />
          <select
            aria-label="Filter inquiries by status"
            className="cc-select"
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
          >
            <option value="all">All Statuses</option>
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
            <option value="in_proposal">In Proposal</option>
            <option value="accepted">Accepted</option>
          </select>
          <select
            aria-label="Filter inquiries by priority"
            className="cc-select"
            value={priority}
            onChange={(e) => {
              setPage(1);
              setPriority(e.target.value);
            }}
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="normal">Normal</option>
            <option value="low">Low</option>
          </select>
        </div>
        <span className="cc-meta-line cc-tabular">{total} matching records</span>
      </div>

      <div className="cc-panel">
        <div className="cc-table-wrap">
          <table className="cc-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Client &amp; Organization</th>
                <th>Service</th>
                <th>Budget</th>
                <th>Priority</th>
                <th>Status</th>
                <th className="num">Submitted</th>
                <th className="num">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="cc-empty">
                    Loading inquiries...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <div className="cc-empty">
                      <strong>No matching contact inquiries</strong>
                      New leads submitted on the Contact page will appear here.
                    </div>
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.referenceId} onClick={() => openDrawer(item)}>
                    <td className="cc-tabular">{item.referenceId}</td>
                    <td>
                      <strong>{item.fullName}</strong>
                      <div className="cc-meta-line">
                        {item.email}
                        {item.companyName ? ` · ${item.companyName}` : ''}
                      </div>
                    </td>
                    <td>{item.serviceRequired}</td>
                    <td>{item.budget || '—'}</td>
                    <td>
                      <CcStatusBadge status={item.priority} />
                    </td>
                    <td>
                      <CcStatusBadge status={item.status} />
                    </td>
                    <td className="num">{formatShortDate(item.submittedAt)}</td>
                    <td className="num">
                      <button
                        type="button"
                        className="cc-btn cc-btn-sm"
                        aria-label={`Inspect inquiry ${item.referenceId}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          openDrawer(item);
                        }}
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="cc-pagination">
          <span className="cc-meta-line">
            Page {page} of {totalPages}
          </span>
          <div className="cc-actions-row">
            <button type="button" className="cc-btn cc-btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </button>
            <button
              type="button"
              className="cc-btn cc-btn-sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <CcDrawer
        open={Boolean(selected)}
        title={selected ? `${selected.referenceId} · ${selected.fullName}` : ''}
        subtitle={selected ? `${selected.email} ${selected.phone ? `· ${selected.phone}` : ''}` : ''}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div>
            <div className="cc-drawer-section">
              <h3>Inquiry Details</h3>
              <div className="cc-kv-grid">
                <div className="cc-kv">
                  <span>Organization</span>
                  <strong>{selected.companyName || 'Individual'}</strong>
                </div>
                <div className="cc-kv">
                  <span>Service Requested</span>
                  <strong>{selected.serviceRequired}</strong>
                </div>
                <div className="cc-kv">
                  <span>Submitted</span>
                  <strong>{formatDateTime(selected.submittedAt)}</strong>
                </div>
                <div className="cc-kv">
                  <span>Estimated Budget</span>
                  <strong>{selected.budget || 'Not specified'}</strong>
                </div>
              </div>
              <p style={{ marginTop: 12, whiteSpace: 'pre-wrap' }}>{selected.projectDescription}</p>
            </div>

            <form className="cc-drawer-section" onSubmit={(e) => void handleSaveInquiry(e)}>
              <h3>CRM Workflow &amp; Internal Note</h3>
              <div className="cc-form-grid">
                <div className="cc-field">
                  <label htmlFor="inq-edit-status">Pipeline Status</label>
                  <select
                    id="inq-edit-status"
                    className="cc-select"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as CcInquiryRecord['status'])}
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="in_proposal">In Proposal</option>
                    <option value="accepted">Accepted</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <div className="cc-field">
                  <label htmlFor="inq-edit-priority">Priority</label>
                  <select
                    id="inq-edit-priority"
                    className="cc-select"
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value as CcInquiryRecord['priority'])}
                  >
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>
              <div className="cc-field">
                <label htmlFor="inq-edit-budget">Scoped Budget</label>
                <input
                  id="inq-edit-budget"
                  className="cc-input"
                  value={editBudget}
                  onChange={(e) => setEditBudget(e.target.value)}
                  placeholder="e.g. $10,000 – $15,000"
                />
              </div>
              <div className="cc-field">
                <label htmlFor="inq-note">Add Internal Note</label>
                <textarea
                  id="inq-note"
                  rows={2}
                  className="cc-textarea"
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder="Call summary, follow-up date, or scoping note..."
                />
              </div>
              <div className="cc-actions-row">
                <button type="submit" className="cc-btn cc-btn-primary" disabled={busy}>
                  Save Changes
                </button>
                <button type="button" className="cc-btn cc-btn-success" disabled={busy} onClick={() => void handleConvert()}>
                  Convert to Project Request
                </button>
                <button type="button" className="cc-btn" disabled={busy} onClick={() => void handleArchiveOrDelete(false)}>
                  Archive
                </button>
                <button
                  type="button"
                  className="cc-btn cc-btn-danger"
                  disabled={busy}
                  onClick={() => void handleArchiveOrDelete(true)}
                >
                  Delete
                </button>
              </div>
            </form>

            <div className="cc-drawer-section">
              <h3>Internal Notes ({selected.notes.length})</h3>
              {selected.notes.length === 0 ? (
                <div className="cc-meta-line">No internal notes recorded yet.</div>
              ) : (
                selected.notes.map((n) => (
                  <div key={n.id} className="cc-thread-item">
                    <div className="cc-thread-item-head">
                      <strong>{n.authorName}</strong>
                      <span className="cc-tabular">{formatDateTime(n.createdAt)}</span>
                    </div>
                    <div>{n.body}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </CcDrawer>
    </div>
  );
}

// ============================================================================
// 2. Talksy AI Project Requests & Triage
// ============================================================================
export function RequestsView({
  onNotify,
  onRefreshBootstrap,
  onAuthLost,
  onNavigateView,
  focusRef,
  onClearFocus,
}: CcSharedViewProps) {
  const [requests, setRequests] = useState<RequestWithMeta[]>([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState<RequestWithMeta | null>(null);
  const [brief, setBrief] = useState<ConceptualBrief | null>(null);
  const [triageNote, setTriageNote] = useState('');
  const [replyText, setReplyText] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ q, status });
    const res = await ccFetch<{ requests: RequestWithMeta[] }>(`/api/rvit/cc/requests?${params.toString()}`);
    setLoading(false);
    if (res.status === 401) {
      onAuthLost();
      return;
    }
    if (res.ok) {
      const list = res.data.requests || [];
      setRequests(list);
      if (focusRef) {
        const hit = list.find((r) => r.referenceId === focusRef);
        if (hit) {
          void openRequest(hit);
          onClearFocus?.();
        }
      }
    }
  }, [q, status, focusRef, onAuthLost, onClearFocus]);

  useEffect(() => {
    void load();
  }, [load]);

  async function openRequest(rec: RequestWithMeta) {
    setSelected(rec);
    setBrief(null);
    setTriageNote('');
    setReplyText('');
    const res = await ccFetch<{ record: RequestWithMeta; brief: ConceptualBrief | null }>(
      `/api/rvit/cc/requests/${encodeURIComponent(rec.referenceId)}`,
    );
    if (res.ok) {
      setSelected(res.data.record);
      setBrief(res.data.brief);
    }
  }

  async function runTriage(action: TriageAction) {
    if (!selected || busy) return;
    setBusy(true);
    const res = await ccFetch<{ record: ProjectRequestRecord }>(
      `/api/rvit/developer/requests/${encodeURIComponent(selected.referenceId)}/action`,
      {
        method: 'POST',
        body: JSON.stringify({
          action,
          note: triageNote.trim(),
          developerName: 'RVITians Lead Architect',
        }),
      },
    );
    setBusy(false);
    if (!res.ok) {
      onNotify(res.data.error || 'Triage action failed.', 'error');
      return;
    }
    setTriageNote('');
    onNotify(`Updated ${selected.referenceId} via ${action}.`, 'success');
    await Promise.all([load(), onRefreshBootstrap()]);
    await openRequest({ ...selected, ...res.data.record });
  }

  async function handleReply(e: FormEvent) {
    e.preventDefault();
    if (!selected || !replyText.trim() || busy) return;
    setBusy(true);
    const res = await ccFetch<{ record: ProjectRequestRecord }>(
      `/api/rvit/developer/requests/${encodeURIComponent(selected.referenceId)}/message`,
      {
        method: 'POST',
        body: JSON.stringify({
          content: replyText.trim(),
          authorName: 'RVITians Engineering Pod',
        }),
      },
    );
    setBusy(false);
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to send reply.', 'error');
      return;
    }
    setReplyText('');
    onNotify(`Reply posted to ${selected.referenceId}.`, 'success');
    await openRequest({ ...selected, ...res.data.record });
  }

  async function handlePromote() {
    if (!selected || busy) return;
    setBusy(true);
    const res = await ccFetch<{ project: CcActiveProject }>(
      `/api/rvit/cc/requests/${encodeURIComponent(selected.referenceId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ promoteToActive: true }),
      },
    );
    setBusy(false);
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to promote request.', 'error');
      return;
    }
    onNotify(`Promoted to Active Project ${res.data.project.projectCode}.`, 'success');
    setSelected(null);
    await Promise.all([load(), onRefreshBootstrap()]);
    onNavigateView('active_projects', res.data.project.id);
  }

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Project Requests (Talksy AI Triage)</h1>
          <p className="cc-view-sub">Inspect AI-scoped engineering briefs, communicate directly with client trackers, and promote accepted briefs to Active Projects.</p>
        </div>
        <button type="button" className="cc-btn" onClick={() => void load()}>
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sync Queue</span>
        </button>
      </div>

      <div className="cc-toolbar">
        <div className="cc-toolbar-left">
          <input
            aria-label="Search project requests"
            type="search"
            className="cc-input"
            placeholder="Search RVIT ID, client, service..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <select
            aria-label="Filter requests by status"
            className="cc-select"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="submitted">Submitted</option>
            <option value="reviewing">Reviewing</option>
            <option value="questions_sent">Questions Sent</option>
            <option value="accepted">Accepted</option>
            <option value="declined">Declined</option>
          </select>
        </div>
        <span className="cc-meta-line cc-tabular">{requests.length} requests</span>
      </div>

      <div className="cc-panel">
        <div className="cc-table-wrap">
          <table className="cc-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Client &amp; Organization</th>
                <th>Service / Platform</th>
                <th>Budget / Timeline</th>
                <th>Status</th>
                <th className="num">Updated</th>
                <th className="num">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="cc-empty">
                    Loading Talksy AI queue...
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="cc-empty">
                      <strong>No scoped project requests yet</strong>
                      Submissions logged through Talksy AI (/chat) or converted from Inquiries appear here.
                    </div>
                  </td>
                </tr>
              ) : (
                requests.map((req) => (
                  <tr key={req.referenceId} onClick={() => void openRequest(req)}>
                    <td className="cc-tabular">{req.referenceId}</td>
                    <td>
                      <strong>{req.draft.clientName}</strong>
                      <div className="cc-meta-line">
                        {req.draft.organization || req.draft.email}
                      </div>
                    </td>
                    <td>
                      <strong>{req.draft.recommendedService}</strong>
                      <div className="cc-meta-line">{req.draft.recommendedPlatform}</div>
                    </td>
                    <td>
                      <div>{req.draft.budgetRange || 'Milestone Scoped'}</div>
                      <div className="cc-meta-line">{req.draft.timeline || 'Flexible'}</div>
                    </td>
                    <td>
                      <CcStatusBadge status={req.status} />
                    </td>
                    <td className="num">{formatShortDate(req.updatedAt)}</td>
                    <td className="num">
                      <button
                        type="button"
                        className="cc-btn cc-btn-sm"
                        aria-label={`Triage request ${req.referenceId}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          void openRequest(req);
                        }}
                      >
                        Triage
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
        title={selected ? `${selected.referenceId} · ${selected.draft.clientName}` : ''}
        subtitle={selected ? `${selected.draft.email} · ${selected.draft.recommendedPlatform}` : ''}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div>
            <div className="cc-drawer-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <h3 style={{ margin: 0 }}>Conceptual Engineering Brief</h3>
                <CcStatusBadge status={selected.status} />
              </div>
              {brief ? (
                <div>
                  <div
                    style={{ fontSize: 13, lineHeight: 1.55 }}
                    dangerouslySetInnerHTML={{ __html: brief.executiveSummaryHtml }}
                  />
                  <div className="cc-kv" style={{ marginTop: 10 }}>
                    <span>Recommended Stack</span>
                    <strong className="cc-tabular">{brief.recommendedStack.join(' · ')}</strong>
                  </div>
                </div>
              ) : (
                <p>{selected.draft.projectGoal}</p>
              )}
            </div>

            <div className="cc-drawer-section">
              <h3>Triage Decision</h3>
              <div className="cc-field">
                <label htmlFor="req-triage-note">Decision Note (shared with client tracker)</label>
                <textarea
                  id="req-triage-note"
                  rows={2}
                  className="cc-textarea"
                  value={triageNote}
                  onChange={(e) => setTriageNote(e.target.value)}
                  placeholder="Optional scope note or discovery questions..."
                />
              </div>
              <div className="cc-actions-row">
                <button type="button" className="cc-btn cc-btn-success" disabled={busy} onClick={() => void runTriage('ACCEPT')}>
                  Accept Brief
                </button>
                <button
                  type="button"
                  className="cc-btn cc-btn-primary"
                  disabled={busy}
                  onClick={() => void runTriage('ASK_QUESTIONS')}
                >
                  Ask Questions
                </button>
                <button type="button" className="cc-btn cc-btn-danger" disabled={busy} onClick={() => void runTriage('DECLINE')}>
                  Decline
                </button>
                <button type="button" className="cc-btn" disabled={busy} onClick={() => void handlePromote()}>
                  Promote to Active Project
                </button>
              </div>
            </div>

            <div className="cc-drawer-section">
              <h3>Client Thread ({selected.messages.length})</h3>
              {selected.messages.map((m) => (
                <div key={m.id} className="cc-thread-item">
                  <div className="cc-thread-item-head">
                    <strong>
                      {m.authorName} ({m.sender})
                    </strong>
                    <span className="cc-tabular">{formatDateTime(m.createdAt)}</span>
                  </div>
                  <div>{m.content}</div>
                </div>
              ))}
              <form onSubmit={(e) => void handleReply(e)} style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <label htmlFor="req-reply-input" className="sr-only">
                  Reply to client
                </label>
                <input
                  id="req-reply-input"
                  className="cc-input"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Reply directly to client tracker..."
                />
                <button type="submit" className="cc-btn cc-btn-primary" disabled={busy || !replyText.trim()}>
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          </div>
        )}
      </CcDrawer>
    </div>
  );
}

// ============================================================================
// 3. Active Projects & Milestone Delivery Tracker
// ============================================================================
export function ActiveProjectsView({
  onNotify,
  onRefreshBootstrap,
  onAuthLost,
  focusRef,
  onClearFocus,
}: CcSharedViewProps) {
  const [projects, setProjects] = useState<CcActiveProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<CcActiveProject | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // Create form
  const [newTitle, setNewTitle] = useState('');
  const [newClient, setNewClient] = useState('');
  const [newOrg, setNewOrg] = useState('');
  const [newLead, setNewLead] = useState('Vamsi Krishna');
  const [newBudget, setNewBudget] = useState('');
  const [newTarget, setNewTarget] = useState('');

  // Drawer subforms
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [milestoneDue, setMilestoneDue] = useState('');
  const [updateText, setUpdateText] = useState('');
  const [updateClientVisible, setUpdateClientVisible] = useState(true);
  const [fileName, setFileName] = useState('');
  const [fileConfidential, setFileConfidential] = useState(false);
  const [delayReasonInput, setDelayReasonInput] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await ccFetch<{ projects: CcActiveProject[] }>('/api/rvit/cc/projects');
    setLoading(false);
    if (res.status === 401) {
      onAuthLost();
      return;
    }
    if (res.ok) {
      const list = res.data.projects || [];
      setProjects(list);
      if (focusRef) {
        const hit = list.find((p) => p.id === focusRef || p.projectCode === focusRef);
        if (hit) {
          setSelected(hit);
          setDelayReasonInput(hit.delayReason || '');
          onClearFocus?.();
        }
      }
    }
  }, [focusRef, onAuthLost, onClearFocus]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !newClient.trim() || busy) return;
    setBusy(true);
    const res = await ccFetch<{ project: CcActiveProject }>('/api/rvit/cc/projects', {
      method: 'POST',
      body: JSON.stringify({
        title: newTitle.trim(),
        clientName: newClient.trim(),
        organization: newOrg.trim(),
        leadDeveloper: newLead.trim(),
        budget: newBudget.trim(),
        targetDate: newTarget,
      }),
    });
    setBusy(false);
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to create active project.', 'error');
      return;
    }
    setCreateOpen(false);
    setNewTitle('');
    setNewClient('');
    setNewOrg('');
    setNewBudget('');
    setNewTarget('');
    onNotify(`Created ${res.data.project.projectCode}.`, 'success');
    await Promise.all([load(), onRefreshBootstrap()]);
  }

  async function patchProject(payload: Record<string, unknown>, toastMsg: string) {
    if (!selected || busy) return;
    setBusy(true);
    const res = await ccFetch<{ project: CcActiveProject }>(`/api/rvit/cc/projects/${encodeURIComponent(selected.id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    setBusy(false);
    if (!res.ok) {
      onNotify(res.data.error || 'Update failed.', 'error');
      return;
    }
    setSelected(res.data.project);
    setProjects((prev) => prev.map((p) => (p.id === res.data.project.id ? res.data.project : p)));
    onNotify(toastMsg, 'success');
    await onRefreshBootstrap();
  }

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Active Projects &amp; Milestones</h1>
          <p className="cc-view-sub">Manage engineering sprints, automatic milestone progress, client-visible updates, and deliverable access controls.</p>
        </div>
        <div className="cc-actions-row">
          <button type="button" className="cc-btn cc-btn-primary" onClick={() => setCreateOpen(true)}>
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Active Project</span>
          </button>
        </div>
      </div>

      <div className="cc-panel">
        <div className="cc-table-wrap">
          <table className="cc-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Project &amp; Client</th>
                <th>Lead Developer</th>
                <th>Status</th>
                <th>Progress</th>
                <th className="num">Target Date</th>
                <th className="num">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="cc-empty">
                    Loading active projects...
                  </td>
                </tr>
              ) : projects.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="cc-empty">
                      <strong>No active projects yet</strong>
                      Create one directly or promote an accepted Project Request.
                    </div>
                  </td>
                </tr>
              ) : (
                projects.map((proj) => (
                  <tr
                    key={proj.id}
                    onClick={() => {
                      setSelected(proj);
                      setDelayReasonInput(proj.delayReason || '');
                    }}
                  >
                    <td className="cc-tabular">{proj.projectCode}</td>
                    <td>
                      <strong>{proj.title}</strong>
                      <div className="cc-meta-line">
                        {proj.clientName}
                        {proj.organization ? ` · ${proj.organization}` : ''}
                      </div>
                    </td>
                    <td>{proj.leadDeveloper}</td>
                    <td>
                      <CcStatusBadge status={proj.status} />
                    </td>
                    <td style={{ minWidth: 140 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="cc-progress">
                          <div className="cc-progress-bar" style={{ width: `${proj.progressPercent}%` }} />
                        </div>
                        <span className="cc-tabular" style={{ fontSize: 12 }}>
                          {proj.progressPercent}%
                        </span>
                      </div>
                    </td>
                    <td className="num">{proj.targetDate || '—'}</td>
                    <td className="num">
                      <button
                        type="button"
                        className="cc-btn cc-btn-sm"
                        aria-label={`Manage project ${proj.projectCode}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelected(proj);
                          setDelayReasonInput(proj.delayReason || '');
                        }}
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Project Modal */}
      <CcModal
        open={createOpen}
        title="Launch Active Project"
        onClose={() => setCreateOpen(false)}
        footer={
          <>
            <button type="button" className="cc-btn" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="cc-new-project-form" className="cc-btn cc-btn-primary" disabled={busy}>
              Create Project
            </button>
          </>
        }
      >
        <form id="cc-new-project-form" onSubmit={(e) => void handleCreate(e)}>
          <div className="cc-field">
            <label htmlFor="np-title">Project Title</label>
            <input id="np-title" className="cc-input" required value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
          </div>
          <div className="cc-form-grid">
            <div className="cc-field">
              <label htmlFor="np-client">Client Name</label>
              <input id="np-client" className="cc-input" required value={newClient} onChange={(e) => setNewClient(e.target.value)} />
            </div>
            <div className="cc-field">
              <label htmlFor="np-org">Organization</label>
              <input id="np-org" className="cc-input" value={newOrg} onChange={(e) => setNewOrg(e.target.value)} />
            </div>
            <div className="cc-field">
              <label htmlFor="np-lead">Lead Developer</label>
              <input id="np-lead" className="cc-input" value={newLead} onChange={(e) => setNewLead(e.target.value)} />
            </div>
            <div className="cc-field">
              <label htmlFor="np-budget">Budget</label>
              <input id="np-budget" className="cc-input" value={newBudget} onChange={(e) => setNewBudget(e.target.value)} />
            </div>
          </div>
          <div className="cc-field">
            <label htmlFor="np-target">Target Launch Date</label>
            <input id="np-target" type="date" className="cc-input" value={newTarget} onChange={(e) => setNewTarget(e.target.value)} />
          </div>
        </form>
      </CcModal>

      {/* Project Detail Drawer */}
      <CcDrawer
        open={Boolean(selected)}
        title={selected ? `${selected.projectCode} · ${selected.title}` : ''}
        subtitle={selected ? `${selected.clientName} · ${selected.progressPercent}% Complete` : ''}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div>
            <div className="cc-drawer-section">
              <h3>Lifecycle Stage &amp; Health</h3>
              <div className="cc-form-grid">
                <div className="cc-field">
                  <label htmlFor="proj-status">Delivery Stage</label>
                  <select
                    id="proj-status"
                    className="cc-select"
                    value={selected.status}
                    onChange={(e) =>
                      void patchProject(
                        { status: e.target.value, delayReason: delayReasonInput },
                        `Stage set to ${e.target.value}.`,
                      )
                    }
                  >
                    <option value="planning">Planning</option>
                    <option value="design">Design</option>
                    <option value="in_development">In Development</option>
                    <option value="testing">Testing</option>
                    <option value="completed">Completed</option>
                    <option value="on_hold">On Hold</option>
                    <option value="delayed">Delayed</option>
                  </select>
                </div>
                <div className="cc-field">
                  <label htmlFor="proj-delay">Delay / Blocker Note</label>
                  <input
                    id="proj-delay"
                    className="cc-input"
                    value={delayReasonInput}
                    onChange={(e) => setDelayReasonInput(e.target.value)}
                    onBlur={() => {
                      if (delayReasonInput !== selected.delayReason) {
                        void patchProject({ delayReason: delayReasonInput }, 'Delay reason updated.');
                      }
                    }}
                    placeholder="Reason if delayed or blocked"
                  />
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className="cc-progress">
                  <div className="cc-progress-bar" style={{ width: `${selected.progressPercent}%` }} />
                </div>
                <strong className="cc-tabular">{selected.progressPercent}%</strong>
              </div>
            </div>

            <div className="cc-drawer-section">
              <h3>Milestones ({selected.milestones.length})</h3>
              {selected.milestones.map((m) => (
                <div
                  key={m.id}
                  className="cc-thread-item"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
                >
                  <div>
                    <strong>{m.title}</strong>
                    <div className="cc-meta-line">{m.dueDate ? `Due ${m.dueDate}` : 'No due date'}</div>
                  </div>
                  <button
                    type="button"
                    className="cc-btn cc-btn-sm"
                    aria-label={`Cycle status for milestone ${m.title}`}
                    disabled={busy}
                    onClick={() =>
                      void patchProject({ toggleMilestoneId: m.id }, `Updated milestone "${m.title}".`)
                    }
                  >
                    <CcStatusBadge status={m.status} />
                  </button>
                </div>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!milestoneTitle.trim()) return;
                  void patchProject(
                    { addMilestone: { title: milestoneTitle.trim(), dueDate: milestoneDue } },
                    'Added milestone.',
                  ).then(() => {
                    setMilestoneTitle('');
                    setMilestoneDue('');
                  });
                }}
                style={{ display: 'flex', gap: 8, marginTop: 10 }}
              >
                <input
                  aria-label="New milestone title"
                  className="cc-input"
                  value={milestoneTitle}
                  onChange={(e) => setMilestoneTitle(e.target.value)}
                  placeholder="Add milestone..."
                />
                <input
                  aria-label="New milestone due date"
                  type="date"
                  className="cc-input"
                  style={{ width: 150 }}
                  value={milestoneDue}
                  onChange={(e) => setMilestoneDue(e.target.value)}
                />
                <button type="submit" className="cc-btn cc-btn-primary" disabled={busy || !milestoneTitle.trim()}>
                  Add
                </button>
              </form>
            </div>

            <div className="cc-drawer-section">
              <h3>Delivery Updates ({selected.updates.length})</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!updateText.trim()) return;
                  void patchProject(
                    {
                      addUpdate: {
                        updateText: updateText.trim(),
                        updateType: 'milestone',
                        isClientVisible: updateClientVisible,
                      },
                    },
                    'Logged project update.',
                  ).then(() => setUpdateText(''));
                }}
                style={{ marginBottom: 12 }}
              >
                <textarea
                  aria-label="Project progress update"
                  rows={2}
                  className="cc-textarea"
                  value={updateText}
                  onChange={(e) => setUpdateText(e.target.value)}
                  placeholder="Post sprint update or deployment note..."
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                  <label className="cc-check-row">
                    <input
                      type="checkbox"
                      checked={updateClientVisible}
                      onChange={(e) => setUpdateClientVisible(e.target.checked)}
                    />
                    <span>Client-visible update</span>
                  </label>
                  <button type="submit" className="cc-btn cc-btn-primary cc-btn-sm" disabled={busy || !updateText.trim()}>
                    Post Update
                  </button>
                </div>
              </form>
              {selected.updates.map((u) => (
                <div key={u.id} className="cc-thread-item">
                  <div className="cc-thread-item-head">
                    <strong>
                      {u.authorName} · {u.isClientVisible ? 'Client Visible' : 'Internal Only'}
                    </strong>
                    <span className="cc-tabular">{formatDateTime(u.createdAt)}</span>
                  </div>
                  <div>{u.updateText}</div>
                </div>
              ))}
            </div>

            <div className="cc-drawer-section">
              <h3>Deliverables &amp; Confidentiality ({selected.files.length})</h3>
              {selected.files.map((f) => (
                <div
                  key={f.id}
                  className="cc-thread-item"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
                >
                  <div>
                    <strong>{f.name}</strong>
                    <div className="cc-meta-line">
                      {f.sizeLabel} · Uploaded by {f.uploadedBy}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="cc-btn cc-btn-sm"
                    onClick={() =>
                      void patchProject(
                        { toggleFileConfidentialId: f.id },
                        `Toggled confidentiality on ${f.name}.`,
                      )
                    }
                  >
                    {f.isConfidential ? 'Confidential' : 'Client Shared'}
                  </button>
                </div>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!fileName.trim()) return;
                  void patchProject(
                    { addFile: { name: fileName.trim(), sizeLabel: 'Spec', isConfidential: fileConfidential } },
                    `Attached ${fileName.trim()}.`,
                  ).then(() => setFileName(''));
                }}
                style={{ display: 'flex', gap: 8, marginTop: 10, alignItems: 'center' }}
              >
                <input
                  aria-label="Deliverable file name"
                  className="cc-input"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  placeholder="e.g. Sprint-3-Release-Notes.pdf"
                />
                <label className="cc-check-row" style={{ whiteSpace: 'nowrap' }}>
                  <input
                    type="checkbox"
                    checked={fileConfidential}
                    onChange={(e) => setFileConfidential(e.target.checked)}
                  />
                  <span>Confidential</span>
                </label>
                <button type="submit" className="cc-btn cc-btn-sm" disabled={busy || !fileName.trim()}>
                  Attach
                </button>
              </form>
            </div>
          </div>
        )}
      </CcDrawer>
    </div>
  );
}

// ============================================================================
// 4. Unified Clients & Leads Directory
// ============================================================================
export function ClientsView({ onAuthLost }: CcSharedViewProps) {
  const [rows, setRows] = useState<ClientDirectoryRow[]>([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    ccFetch<{ clients: ClientDirectoryRow[] }>(`/api/rvit/cc/clients?q=${encodeURIComponent(q)}`).then((res) => {
      if (!active) return;
      setLoading(false);
      if (res.status === 401) {
        onAuthLost();
        return;
      }
      if (res.ok) setRows(res.data.clients || []);
    });
    return () => {
      active = false;
    };
  }, [q, onAuthLost]);

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Clients &amp; Leads Directory</h1>
          <p className="cc-view-sub">Deduplicated directory aggregating every organization across inquiries, Talksy AI requests, and active engagements.</p>
        </div>
      </div>

      <div className="cc-toolbar">
        <input
          aria-label="Search clients directory"
          type="search"
          className="cc-input"
          placeholder="Filter by client, email, or organization..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <span className="cc-meta-line cc-tabular">{rows.length} accounts</span>
      </div>

      <div className="cc-panel">
        <div className="cc-table-wrap">
          <table className="cc-table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Organization</th>
                <th className="num">Inquiries</th>
                <th className="num">Requests</th>
                <th className="num">Active Projects</th>
                <th className="num">Last Activity</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="cc-empty">
                    Loading directory...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="cc-empty">
                    <strong>No matching accounts</strong>
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.key}>
                    <td>
                      <strong>{r.name}</strong>
                      <div className="cc-meta-line">
                        {r.email || '—'}
                        {r.phone ? ` · ${r.phone}` : ''}
                      </div>
                    </td>
                    <td>{r.organization || 'Independent'}</td>
                    <td className="num">{r.inquiriesCount}</td>
                    <td className="num">{r.requestsCount}</td>
                    <td className="num">{r.activeProjectsCount}</td>
                    <td className="num">{formatShortDate(r.lastActivityAt)}</td>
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
