import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Briefcase,
  CheckCircle2,
  FolderKanban,
  Hash,
  Layers,
  Mail,
  MessageSquare,
  Pin,
  Plus,
  Send,
  Users,
} from 'lucide-react';
import type { CcPortfolioItem } from '../../server/rvitCommandCenterStore';
import {
  RVIT_TEAM_ROSTER,
  type TeamMemberRecord,
} from '../../utils/teamRoster';
import {
  CcDrawer,
  ccFetch,
  CcModal,
  CcStatusBadge,
  type CcSharedViewProps,
} from './ccClient';

// ============================================================================
// Shared Types & Initial Workspace State (Client-side Command Center State)
// ============================================================================

type TeamMember = TeamMemberRecord;

interface WorkspaceTask {
  id: string;
  title: string;
  track: 'Engineering' | 'Cloud' | 'AI / Talksy' | 'Design';
  assignee: string;
  priority: 'high' | 'medium' | 'low';
  dueDate: string;
  status: 'todo' | 'in_progress' | 'in_review' | 'done';
}

interface CommMessage {
  id: string;
  channelId: string;
  author: string;
  role: string;
  body: string;
  timestamp: string;
  pinned?: boolean;
}

interface CommChannel {
  id: string;
  name: string;
  topic: string;
  unread: number;
}

const INITIAL_TEAM_MEMBERS: TeamMember[] = RVIT_TEAM_ROSTER;

const INITIAL_WORKSPACE_TASKS: WorkspaceTask[] = [
  {
    id: 'TSK-104',
    title: 'Finalize RBAC permission matrix for NexusOps Enterprise Portal',
    track: 'Engineering',
    assignee: 'Ananya Reddy',
    priority: 'high',
    dueDate: 'Nov 24',
    status: 'in_progress',
  },
  {
    id: 'TSK-105',
    title: 'Calibrate Talksy AI requirement extraction prompts for ERP briefs',
    track: 'AI / Talksy',
    assignee: 'Meghana Rao',
    priority: 'high',
    dueDate: 'Nov 25',
    status: 'in_review',
  },
  {
    id: 'TSK-106',
    title: 'Configure automated blue-green Cloud Run rollout workflow',
    track: 'Cloud',
    assignee: 'Karthikeya Sharma',
    priority: 'medium',
    dueDate: 'Nov 27',
    status: 'todo',
  },
  {
    id: 'TSK-107',
    title: 'Audit light & dark mode contrast tokens across admin tables',
    track: 'Design',
    assignee: 'Pranav Kulkarni',
    priority: 'medium',
    dueDate: 'Nov 22',
    status: 'done',
  },
  {
    id: 'TSK-108',
    title: 'Prepare technical interview rubric for Senior Backend candidates',
    track: 'Engineering',
    assignee: 'Vamsi Krishna Ravilla',
    priority: 'low',
    dueDate: 'Nov 28',
    status: 'todo',
  },
];

const INITIAL_CHANNELS: CommChannel[] = [
  { id: 'announcements', name: 'announcements', topic: 'Company-wide updates and sprint milestones', unread: 1 },
  { id: 'engineering-general', name: 'engineering-general', topic: 'Architecture reviews, PRs, and delivery coordination', unread: 2 },
  { id: 'sprint-delivery', name: 'sprint-delivery', topic: 'Active client milestones and release readiness', unread: 0 },
  { id: 'talksy-ai', name: 'talksy-ai', topic: 'Talksy AI intake quality and scoping triage', unread: 1 },
  { id: 'recruitment-hiring', name: 'recruitment-hiring', topic: 'Candidate feedback and interview scheduling', unread: 0 },
];

const INITIAL_MESSAGES: CommMessage[] = [
  {
    id: 'msg-1',
    channelId: 'announcements',
    author: 'Vamsi Krishna Ravilla',
    role: 'Founder & Lead Architect',
    body: 'Q4 enterprise intake is open. Please ensure all Talksy AI project briefs are triaged within 24 hours and linked to a lead owner.',
    timestamp: 'Today · 09:15 AM',
    pinned: true,
  },
  {
    id: 'msg-2',
    channelId: 'announcements',
    author: 'Divya Sri',
    role: 'Talent & Operations',
    body: '4 open engineering tracks are now live on /careers. Share interview availability slots for next week before Friday.',
    timestamp: 'Today · 10:05 AM',
  },
  {
    id: 'msg-3',
    channelId: 'engineering-general',
    author: 'Ananya Reddy',
    role: 'Senior Full-Stack Engineer',
    body: 'Pushed the milestone progress calculation updates for NexusOps. Ready for architecture sign-off.',
    timestamp: 'Today · 09:42 AM',
  },
  {
    id: 'msg-4',
    channelId: 'engineering-general',
    author: 'Karthikeya Sharma',
    role: 'Cloud & DevOps Lead',
    body: 'Staging health checks are green across all endpoints. Zero cold-start errors on the latest build.',
    timestamp: 'Today · 10:18 AM',
  },
  {
    id: 'msg-5',
    channelId: 'sprint-delivery',
    author: 'Pranav Kulkarni',
    role: 'Product Designer',
    body: 'Uploaded updated dark/light sidebar tokens for the Command Center. Hover states match the main site header.',
    timestamp: 'Yesterday · 05:30 PM',
  },
  {
    id: 'msg-6',
    channelId: 'talksy-ai',
    author: 'Meghana Rao',
    role: 'AI Systems Engineer',
    body: '2 new Talksy AI project briefs came in this morning with complete architecture stack recommendations.',
    timestamp: 'Today · 08:50 AM',
  },
  {
    id: 'msg-7',
    channelId: 'recruitment-hiring',
    author: 'Divya Sri',
    role: 'Talent & Operations',
    body: 'Shortlist review sync is set for Thursday 4:00 PM IST. Please drop scorecard notes in Career Applications.',
    timestamp: 'Yesterday · 04:15 PM',
  },
];

const SHARED_DOCS = [
  { id: 'doc-1', title: 'RVITians Engineering Delivery Runbook', category: 'Architecture', updated: 'Updated 2d ago' },
  { id: 'doc-2', title: 'Sprint 14 Client Milestone Tracker', category: 'Delivery', updated: 'Updated today' },
  { id: 'doc-3', title: 'Technical Hiring & Interview Rubric', category: 'Recruitment', updated: 'Updated 4d ago' },
  { id: 'doc-4', title: 'Cloud Production Release Checklist', category: 'DevOps', updated: 'Updated 1w ago' },
];

function initialsOf(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'RV'
  );
}

function memberStatusLabel(status: TeamMember['status']): { label: string; tone: 'green' | 'blue' | 'indigo' | 'amber' } {
  switch (status) {
    case 'available':
      return { label: 'Available', tone: 'green' };
    case 'in_sprint':
      return { label: 'In Sprint', tone: 'blue' };
    case 'focus_mode':
      return { label: 'Focus Mode', tone: 'indigo' };
    case 'on_leave':
      return { label: 'On Leave', tone: 'amber' };
  }
}

function taskStatusMeta(status: WorkspaceTask['status']): { label: string; tone: 'muted' | 'blue' | 'indigo' | 'green' } {
  switch (status) {
    case 'todo':
      return { label: 'To Do', tone: 'muted' };
    case 'in_progress':
      return { label: 'In Progress', tone: 'blue' };
    case 'in_review':
      return { label: 'In Review', tone: 'indigo' };
    case 'done':
      return { label: 'Done', tone: 'green' };
  }
}

function nextTaskStatus(status: WorkspaceTask['status']): WorkspaceTask['status'] {
  const order: WorkspaceTask['status'][] = ['todo', 'in_progress', 'in_review', 'done'];
  const idx = order.indexOf(status);
  return order[(idx + 1) % order.length];
}

// ============================================================================
// 1. Team Directory
// ============================================================================
export function TeamDirectoryView({ onNotify, onNavigateView }: CcSharedViewProps) {
  const [members, setMembers] = useState<TeamMember[]>(INITIAL_TEAM_MEMBERS);
  const [portfolioItems, setPortfolioItems] = useState<CcPortfolioItem[]>([]);
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState<TeamMember | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newDept, setNewDept] = useState<TeamMember['department']>('Engineering');
  const [newEmail, setNewEmail] = useState('');
  const [newLocation, setNewLocation] = useState('Guntur, AP');
  const [newSkills, setNewSkills] = useState('');

  useEffect(() => {
    let active = true;
    void ccFetch<{ portfolio: CcPortfolioItem[] }>('/api/rvit/cc/portfolio').then((res) => {
      if (active && res.ok && Array.isArray(res.data.portfolio)) {
        setPortfolioItems(res.data.portfolio);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  function getMemberPortfolioProjects(memberName: string): CcPortfolioItem[] {
    const key = memberName.trim().toLowerCase();
    return portfolioItems.filter((p) =>
      (p.teamMembers || []).some((n) => n.trim().toLowerCase() === key),
    );
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((m) => {
      if (department !== 'all' && m.department !== department) return false;
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [members, query, department, statusFilter]);

  const counts = useMemo(
    () => ({
      total: members.length,
      inSprint: members.filter((m) => m.status === 'in_sprint').length,
      available: members.filter((m) => m.status === 'available').length,
    }),
    [members],
  );

  function handleAddMember(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newRole.trim() || !newEmail.trim()) {
      onNotify('Name, role, and email are required.', 'error');
      return;
    }
    const created: TeamMember = {
      id: `tm-${Date.now()}`,
      name: newName.trim(),
      role: newRole.trim(),
      department: newDept,
      email: newEmail.trim(),
      location: newLocation.trim() || 'Remote · India',
      skills: newSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      currentProject: 'Unassigned — Bench Ready',
      status: 'available',
    };
    setMembers((prev) => [created, ...prev]);
    setAddOpen(false);
    setNewName('');
    setNewRole('');
    setNewEmail('');
    setNewSkills('');
    onNotify(`Added ${created.name} to Team Directory.`, 'success');
  }

  function handleUpdateStatus(id: string, nextStatus: TeamMember['status']) {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, status: nextStatus } : m)));
    setSelected((prev) => (prev && prev.id === id ? { ...prev, status: nextStatus } : prev));
    onNotify('Updated member availability status.', 'success');
  }

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Team Directory</h1>
          <p className="cc-view-sub">
            Central roster of RVITians engineers, designers, cloud architects, and operations leads.
          </p>
        </div>
        <div className="cc-actions-row">
          <button type="button" className="cc-btn cc-btn-primary" onClick={() => setAddOpen(true)}>
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Member</span>
          </button>
        </div>
      </div>

      <div className="cc-kpi-grid">
        <div className="cc-kpi-card" style={{ cursor: 'default' }}>
          <span className="cc-kpi-label">Total Team Members</span>
          <span className="cc-kpi-val">{counts.total}</span>
          <span className="cc-kpi-meta">Across 5 core practices</span>
        </div>
        <div className="cc-kpi-card" style={{ cursor: 'default' }}>
          <span className="cc-kpi-label">Active in Sprint</span>
          <span className="cc-kpi-val">{counts.inSprint}</span>
          <span className="cc-kpi-meta">Assigned to live client delivery</span>
        </div>
        <div className="cc-kpi-card" style={{ cursor: 'default' }}>
          <span className="cc-kpi-label">Available Capacity</span>
          <span className="cc-kpi-val">{counts.available}</span>
          <span className="cc-kpi-meta">Ready for new scoped projects</span>
        </div>
      </div>

      <div className="cc-toolbar">
        <div className="cc-toolbar-left">
          <input
            type="search"
            className="cc-input"
            style={{ width: 240 }}
            placeholder="Search name, role, skill..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Filter team members"
          />
          <select
            className="cc-select"
            style={{ width: 175 }}
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            aria-label="Filter by department"
          >
            <option value="all">All Departments</option>
            <option value="Engineering">Engineering</option>
            <option value="Cloud & DevOps">Cloud &amp; DevOps</option>
            <option value="AI & Data">AI &amp; Data</option>
            <option value="Design & Product">Design &amp; Product</option>
            <option value="Operations">Operations</option>
          </select>
          <select
            className="cc-select"
            style={{ width: 150 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by availability"
          >
            <option value="all">All Statuses</option>
            <option value="available">Available</option>
            <option value="in_sprint">In Sprint</option>
            <option value="focus_mode">Focus Mode</option>
            <option value="on_leave">On Leave</option>
          </select>
        </div>
        <span className="cc-meta-line cc-tabular">
          {filtered.length} of {members.length} members
        </span>
      </div>

      <div className="cc-table-wrap">
        <table className="cc-table">
          <thead>
            <tr>
              <th>Member</th>
              <th>Department &amp; Role</th>
              <th>Core Skills</th>
              <th>Portfolio Projects Built</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  <div className="cc-empty">
                    <strong>No team members match your filters.</strong>
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((m) => {
                const st = memberStatusLabel(m.status);
                const memberProjects = getMemberPortfolioProjects(m.name);
                return (
                  <tr key={m.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className="cc-avatar" aria-hidden="true">
                          {initialsOf(m.name)}
                        </span>
                        <div>
                          <strong style={{ display: 'block', fontSize: 13.5 }}>{m.name}</strong>
                          <span className="cc-meta-line">{m.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong style={{ display: 'block', fontSize: 13 }}>{m.role}</strong>
                      <span className="cc-meta-line">
                        {m.department} · {m.location}
                      </span>
                    </td>
                    <td>
                      <span className="cc-meta-line" style={{ color: 'var(--cc-text-secondary)' }}>
                        {m.skills.join(' · ')}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontSize: 13, color: 'var(--cc-text)' }}>
                        {memberProjects.length > 0
                          ? memberProjects.map((p) => p.name).join(', ')
                          : m.currentProject}
                      </span>
                    </td>
                    <td>
                      <CcStatusBadge status={m.status} label={st.label} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="cc-btn cc-btn-sm"
                        onClick={() => setSelected(m)}
                      >
                        Profile
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <CcDrawer
          open={true}
          title={selected.name}
          subtitle={`${selected.role} · ${selected.department}`}
          onClose={() => setSelected(null)}
        >
          <div className="cc-drawer-section">
            <h3>Member Details</h3>
            <div className="cc-kv-grid">
              <div className="cc-kv">
                <span>Email</span>
                <strong>{selected.email}</strong>
              </div>
              <div className="cc-kv">
                <span>Location</span>
                <strong>{selected.location}</strong>
              </div>
              <div className="cc-kv">
                <span>Department</span>
                <strong>{selected.department}</strong>
              </div>
              <div className="cc-kv">
                <span>Primary Focus</span>
                <strong>{selected.currentProject}</strong>
              </div>
            </div>
          </div>

          <div className="cc-drawer-section">
            <h3>Portfolio Projects Built</h3>
            {getMemberPortfolioProjects(selected.name).length === 0 ? (
              <p className="cc-meta-line">No portfolio case studies linked yet.</p>
            ) : (
              <div className="cc-actions-row">
                {getMemberPortfolioProjects(selected.name).map((proj) => (
                  <button
                    key={proj.id}
                    type="button"
                    className="cc-btn cc-btn-sm"
                    onClick={() => {
                      setSelected(null);
                      onNavigateView('portfolio', proj.id);
                    }}
                  >
                    <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{proj.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="cc-drawer-section">
            <h3>Availability Status</h3>
            <div className="cc-actions-row">
              {(['available', 'in_sprint', 'focus_mode', 'on_leave'] as TeamMember['status'][]).map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`cc-btn cc-btn-sm ${selected.status === st ? 'cc-btn-primary' : ''}`}
                  onClick={() => handleUpdateStatus(selected.id, st)}
                >
                  {memberStatusLabel(st).label}
                </button>
              ))}
            </div>
          </div>

          <div className="cc-drawer-section">
            <h3>Quick Navigation</h3>
            <div className="cc-actions-row">
              <button
                type="button"
                className="cc-btn cc-btn-sm"
                onClick={() => {
                  setSelected(null);
                  onNavigateView('team_workspace');
                }}
              >
                <FolderKanban className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Open Team Workspace</span>
              </button>
              <button
                type="button"
                className="cc-btn cc-btn-sm"
                onClick={() => {
                  setSelected(null);
                  onNavigateView('team_communication');
                }}
              >
                <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Message Team</span>
              </button>
            </div>
          </div>
        </CcDrawer>
      )}

      {addOpen && (
        <CcModal open={true} title="Add Team Member" onClose={() => setAddOpen(false)}>
          <form onSubmit={handleAddMember}>
            <div className="cc-form-grid">
              <div className="cc-field">
                <label htmlFor="tm-name">Full Name</label>
                <input
                  id="tm-name"
                  className="cc-input"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Rohan Varma"
                  required
                />
              </div>
              <div className="cc-field">
                <label htmlFor="tm-role">Role Title</label>
                <input
                  id="tm-role"
                  className="cc-input"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  placeholder="e.g. Backend Engineer"
                  required
                />
              </div>
              <div className="cc-field">
                <label htmlFor="tm-dept">Department</label>
                <select
                  id="tm-dept"
                  className="cc-select"
                  value={newDept}
                  onChange={(e) => setNewDept(e.target.value as TeamMember['department'])}
                >
                  <option value="Engineering">Engineering</option>
                  <option value="Cloud & DevOps">Cloud &amp; DevOps</option>
                  <option value="AI & Data">AI &amp; Data</option>
                  <option value="Design & Product">Design &amp; Product</option>
                  <option value="Operations">Operations</option>
                </select>
              </div>
              <div className="cc-field">
                <label htmlFor="tm-email">Work Email</label>
                <input
                  id="tm-email"
                  type="email"
                  className="cc-input"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="name@rvitians.com"
                  required
                />
              </div>
              <div className="cc-field">
                <label htmlFor="tm-location">Location</label>
                <input
                  id="tm-location"
                  className="cc-input"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  placeholder="Guntur, AP"
                />
              </div>
              <div className="cc-field">
                <label htmlFor="tm-skills">Skills (comma separated)</label>
                <input
                  id="tm-skills"
                  className="cc-input"
                  value={newSkills}
                  onChange={(e) => setNewSkills(e.target.value)}
                  placeholder="React, TypeScript, Docker"
                />
              </div>
            </div>
            <div className="cc-modal-foot" style={{ padding: '12px 0 0', marginTop: 8 }}>
              <button type="button" className="cc-btn" onClick={() => setAddOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="cc-btn cc-btn-primary">
                Add to Directory
              </button>
            </div>
          </form>
        </CcModal>
      )}
    </div>
  );
}

// ============================================================================
// 2. Team Workspace
// ============================================================================
export function TeamWorkspaceView({ onNotify, onNavigateView }: CcSharedViewProps) {
  const [tasks, setTasks] = useState<WorkspaceTask[]>(INITIAL_WORKSPACE_TASKS);
  const [trackFilter, setTrackFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newTrack, setNewTrack] = useState<WorkspaceTask['track']>('Engineering');
  const [newAssignee, setNewAssignee] = useState('Vamsi Krishna Ravilla');
  const [newPriority, setNewPriority] = useState<WorkspaceTask['priority']>('medium');
  const [newDue, setNewDue] = useState('Nov 30');

  const filteredTasks = useMemo(
    () =>
      tasks.filter((t) => {
        if (trackFilter !== 'all' && t.track !== trackFilter) return false;
        if (statusFilter !== 'all' && t.status !== statusFilter) return false;
        return true;
      }),
    [tasks, trackFilter, statusFilter],
  );

  const stats = useMemo(
    () => ({
      open: tasks.filter((t) => t.status !== 'done').length,
      inProgress: tasks.filter((t) => t.status === 'in_progress' || t.status === 'in_review').length,
      completed: tasks.filter((t) => t.status === 'done').length,
    }),
    [tasks],
  );

  function cycleStatus(id: string) {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: nextTaskStatus(t.status) } : t)),
    );
    onNotify(`Updated status for ${id}.`, 'info');
  }

  function handleCreateTask(e: FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) {
      onNotify('Enter a task title.', 'error');
      return;
    }
    const task: WorkspaceTask = {
      id: `TSK-${109 + tasks.length}`,
      title: newTitle.trim(),
      track: newTrack,
      assignee: newAssignee,
      priority: newPriority,
      dueDate: newDue.trim() || 'Dec 02',
      status: 'todo',
    };
    setTasks((prev) => [task, ...prev]);
    setNewTitle('');
    setModalOpen(false);
    onNotify(`Created workspace task ${task.id}.`, 'success');
  }

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Team Workspace</h1>
          <p className="cc-view-sub">
            Shared sprint tasks, engineering deliverables, and operational runbooks for Sprint 14.
          </p>
        </div>
        <div className="cc-actions-row">
          <button type="button" className="cc-btn" onClick={() => onNavigateView('team_directory')}>
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Directory</span>
          </button>
          <button type="button" className="cc-btn cc-btn-primary" onClick={() => setModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Task</span>
          </button>
        </div>
      </div>

      <div className="cc-kpi-grid">
        <div className="cc-kpi-card" style={{ cursor: 'default' }}>
          <span className="cc-kpi-label">Open Sprint Tasks</span>
          <span className="cc-kpi-val">{stats.open}</span>
          <span className="cc-kpi-meta">Sprint 14 · Q4 Delivery</span>
        </div>
        <div className="cc-kpi-card" style={{ cursor: 'default' }}>
          <span className="cc-kpi-label">Active / In Review</span>
          <span className="cc-kpi-val">{stats.inProgress}</span>
          <span className="cc-kpi-meta">In development or peer review</span>
        </div>
        <div className="cc-kpi-card" style={{ cursor: 'default' }}>
          <span className="cc-kpi-label">Completed</span>
          <span className="cc-kpi-val">{stats.completed}</span>
          <span className="cc-kpi-meta">Signed off this cycle</span>
        </div>
      </div>

      <div className="cc-toolbar">
        <div className="cc-toolbar-left">
          <select
            className="cc-select"
            style={{ width: 165 }}
            value={trackFilter}
            onChange={(e) => setTrackFilter(e.target.value)}
            aria-label="Filter by work track"
          >
            <option value="all">All Tracks</option>
            <option value="Engineering">Engineering</option>
            <option value="Cloud">Cloud</option>
            <option value="AI / Talksy">AI / Talksy</option>
            <option value="Design">Design</option>
          </select>
          <select
            className="cc-select"
            style={{ width: 155 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by task status"
          >
            <option value="all">All Statuses</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="in_review">In Review</option>
            <option value="done">Done</option>
          </select>
        </div>
        <span className="cc-meta-line cc-tabular">{filteredTasks.length} tasks shown</span>
      </div>

      <div className="cc-table-wrap" style={{ marginBottom: 18 }}>
        <table className="cc-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Deliverable</th>
              <th>Track</th>
              <th>Owner</th>
              <th>Due</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Advance</th>
            </tr>
          </thead>
          <tbody>
            {filteredTasks.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <div className="cc-empty">
                    <strong>No tasks match the current filter.</strong>
                  </div>
                </td>
              </tr>
            ) : (
              filteredTasks.map((t) => {
                const st = taskStatusMeta(t.status);
                return (
                  <tr key={t.id}>
                    <td className="cc-tabular">{t.id}</td>
                    <td>
                      <strong style={{ display: 'block', fontSize: 13.5 }}>{t.title}</strong>
                      <span className="cc-meta-line">Priority: {t.priority}</span>
                    </td>
                    <td>{t.track}</td>
                    <td>{t.assignee}</td>
                    <td className="cc-tabular">{t.dueDate}</td>
                    <td>
                      <CcStatusBadge status={t.status} label={st.label} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="cc-btn cc-btn-sm"
                        onClick={() => cycleStatus(t.id)}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Next Stage</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="cc-panel">
        <div className="cc-panel-head">
          <h2 className="cc-panel-title">Shared Workspace Runbooks</h2>
          <span className="cc-meta-line">Internal documentation</span>
        </div>
        <div className="cc-panel-body">
          {SHARED_DOCS.map((doc) => (
            <div key={doc.id} className="cc-breakdown-row">
              <div>
                <strong style={{ display: 'block', fontSize: 13.5 }}>{doc.title}</strong>
                <span className="cc-meta-line">
                  {doc.category} · {doc.updated}
                </span>
              </div>
              <button
                type="button"
                className="cc-btn cc-btn-sm"
                onClick={() => onNotify(`Opened "${doc.title}" in workspace.`, 'info')}
              >
                Open Doc
              </button>
            </div>
          ))}
        </div>
      </div>

      {modalOpen && (
        <CcModal open={true} title="Create Workspace Task" onClose={() => setModalOpen(false)}>
          <form onSubmit={handleCreateTask}>
            <div className="cc-field">
              <label htmlFor="ws-title">Task Title</label>
              <input
                id="ws-title"
                className="cc-input"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Review API rate limits for client portal"
                required
              />
            </div>
            <div className="cc-form-grid">
              <div className="cc-field">
                <label htmlFor="ws-track">Track</label>
                <select
                  id="ws-track"
                  className="cc-select"
                  value={newTrack}
                  onChange={(e) => setNewTrack(e.target.value as WorkspaceTask['track'])}
                >
                  <option value="Engineering">Engineering</option>
                  <option value="Cloud">Cloud</option>
                  <option value="AI / Talksy">AI / Talksy</option>
                  <option value="Design">Design</option>
                </select>
              </div>
              <div className="cc-field">
                <label htmlFor="ws-owner">Assignee</label>
                <select
                  id="ws-owner"
                  className="cc-select"
                  value={newAssignee}
                  onChange={(e) => setNewAssignee(e.target.value)}
                >
                  {INITIAL_TEAM_MEMBERS.map((m) => (
                    <option key={m.id} value={m.name}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="cc-field">
                <label htmlFor="ws-priority">Priority</label>
                <select
                  id="ws-priority"
                  className="cc-select"
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as WorkspaceTask['priority'])}
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <div className="cc-field">
                <label htmlFor="ws-due">Due Date</label>
                <input
                  id="ws-due"
                  className="cc-input"
                  value={newDue}
                  onChange={(e) => setNewDue(e.target.value)}
                  placeholder="Nov 30"
                />
              </div>
            </div>
            <div className="cc-modal-foot" style={{ padding: '12px 0 0', marginTop: 8 }}>
              <button type="button" className="cc-btn" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="cc-btn cc-btn-primary">
                Create Task
              </button>
            </div>
          </form>
        </CcModal>
      )}
    </div>
  );
}

// ============================================================================
// 3. Team Communication
// ============================================================================
export function TeamCommunicationView({ onNotify, onNavigateView }: CcSharedViewProps) {
  const [channels, setChannels] = useState<CommChannel[]>(INITIAL_CHANNELS);
  const [activeChannelId, setActiveChannelId] = useState<string>('announcements');
  const [messages, setMessages] = useState<CommMessage[]>(INITIAL_MESSAGES);
  const [draft, setDraft] = useState('');

  const activeChannel =
    channels.find((c) => c.id === activeChannelId) || channels[0];
  const channelMessages = useMemo(
    () => messages.filter((m) => m.channelId === activeChannel.id),
    [messages, activeChannel.id],
  );

  function selectChannel(id: string) {
    setActiveChannelId(id);
    setChannels((prev) => prev.map((c) => (c.id === id ? { ...c, unread: 0 } : c)));
  }

  function handleSend(e: FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const msg: CommMessage = {
      id: `msg-${Date.now()}`,
      channelId: activeChannel.id,
      author: 'Vamsi Krishna Ravilla',
      role: 'Founder & Lead Architect',
      body: text,
      timestamp: 'Just now',
    };
    setMessages((prev) => [...prev, msg]);
    setDraft('');
    onNotify(`Posted to #${activeChannel.name}.`, 'success');
  }

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Team Communication</h1>
          <p className="cc-view-sub">
            Internal team channels, delivery announcements, and recruitment coordination threads.
          </p>
        </div>
        <div className="cc-actions-row">
          <button type="button" className="cc-btn" onClick={() => onNavigateView('careers')}>
            <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Career Applications</span>
          </button>
          <button type="button" className="cc-btn" onClick={() => onNavigateView('team_directory')}>
            <Mail className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Directory</span>
          </button>
        </div>
      </div>

      <div className="cc-comm-grid">
        {/* Channels Panel */}
        <div className="cc-panel">
          <div className="cc-panel-head">
            <h2 className="cc-panel-title">Channels</h2>
            <span className="cc-meta-line cc-tabular">{channels.length}</span>
          </div>
          <div className="cc-panel-body" style={{ padding: 10 }}>
            {channels.map((ch) => {
              const isSelected = ch.id === activeChannel.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  className={`cc-nav-item ${isSelected ? 'is-active' : ''}`}
                  onClick={() => selectChannel(ch.id)}
                >
                  <Hash className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="cc-nav-label">{ch.name}</span>
                  {ch.unread > 0 && <span className="cc-nav-badge">{ch.unread}</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Message Feed + Composer */}
        <div className="cc-panel" style={{ display: 'flex', flexDirection: 'column', minHeight: 440 }}>
          <div className="cc-panel-head">
            <div>
              <h2 className="cc-panel-title">#{activeChannel.name}</h2>
              <span className="cc-meta-line">{activeChannel.topic}</span>
            </div>
            <span className="cc-meta-line cc-tabular">{channelMessages.length} updates</span>
          </div>

          <div className="cc-panel-body" style={{ flex: 1 }}>
            {channelMessages.length === 0 ? (
              <div className="cc-empty">
                <strong>No messages in #{activeChannel.name} yet.</strong>
                Start the thread below.
              </div>
            ) : (
              channelMessages.map((msg) => (
                <div key={msg.id} className="cc-thread-item">
                  <div className="cc-thread-item-head">
                    <span>
                      <strong style={{ color: 'var(--cc-text)', marginRight: 6 }}>{msg.author}</strong>
                      {msg.role}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      {msg.pinned && <Pin className="w-3 h-3" aria-hidden="true" />}
                      {msg.timestamp}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5 }}>{msg.body}</p>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleSend}
            style={{
              display: 'flex',
              gap: 8,
              padding: '12px 16px',
              borderTop: '1px solid var(--cc-border)',
            }}
          >
            <input
              type="text"
              className="cc-input"
              style={{ flex: 1 }}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Message #${activeChannel.name}...`}
              aria-label={`Message #${activeChannel.name}`}
            />
            <button type="submit" className="cc-btn cc-btn-primary">
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
