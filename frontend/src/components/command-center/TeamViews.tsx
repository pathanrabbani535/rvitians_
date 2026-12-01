import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Briefcase,
  CheckCircle2,
  FolderKanban,
  Github,
  Globe,
  Hash,
  Layers,
  Linkedin,
  Mail,
  MessageSquare,
  Pencil,
  Phone,
  Pin,
  Plus,
  Search,
  Send,
  Trash2,
  UserRound,
  Users,
} from 'lucide-react';
import type { CcPortfolioItem } from '../../server/rvitCommandCenterStore';
import {
  classifyPortfolioBuilders,
  INITIAL_TEAM_GROUPS,
  RVIT_TEAM_ROSTER,
  type TeamGroupRecord,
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
  description?: string;
  deliverableUrl?: string;
  deliverableNotes?: string;
  comments?: Array<{ id?: string | number; author?: string; body: string; created_at?: string }>;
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

const INITIAL_WORKSPACE_TASKS: WorkspaceTask[] = [];

const INITIAL_CHANNELS: CommChannel[] = [
  { id: 'announcements', name: 'announcements', topic: 'Company-wide announcements from Admins to Crew', unread: 0 },
];

const INITIAL_MESSAGES: CommMessage[] = [];

function MemberQuickContactIcons({ phone, name }: { phone?: string; name?: string }) {
  const cleanPhone = String(phone || '').trim();
  const digits = cleanPhone.replace(/\D/g, '');
  const waDigits = digits.length === 10 ? `91${digits}` : digits;
  if (!cleanPhone || !waDigits) return null;
  const telHref = `tel:${cleanPhone.replace(/[^\d+]/g, '')}`;
  const waHref = `https://wa.me/${waDigits}`;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <a
        href={telHref}
        className="cc-btn cc-btn-sm cc-btn-icon"
        title={`Call ${name || cleanPhone}`}
        aria-label={`Call ${name || cleanPhone}`}
        onClick={(e) => e.stopPropagation()}
        style={{ width: 28, height: 28, padding: 0 }}
      >
        <Phone className="w-3.5 h-3.5" aria-hidden="true" />
      </a>
      <a
        href={waHref}
        target="_blank"
        rel="noreferrer"
        className="cc-btn cc-btn-sm cc-btn-icon"
        title={`WhatsApp ${name || cleanPhone}`}
        aria-label={`WhatsApp ${name || cleanPhone}`}
        onClick={(e) => e.stopPropagation()}
        style={{ width: 28, height: 28, padding: 0, color: '#25D366' }}
      >
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
          <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.6 5.95L0 24l6.33-1.66a11.85 11.85 0 0 0 5.73 1.46h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.45-8.42ZM12.06 21.79h-.01a9.86 9.86 0 0 1-5.03-1.38l-.36-.21-3.76.99 1-3.66-.24-.38a9.85 9.85 0 0 1-1.51-5.25c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.9 7c0 5.45-4.44 9.88-9.88 9.88Zm5.42-7.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.06 2.88 1.21 3.08.15.2 2.09 3.19 5.06 4.47.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z" />
        </svg>
      </a>
    </span>
  );
}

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

async function saveTeamMemberPatch(original: TeamMember, updated: TeamMember) {
  const payload: Record<string, unknown> = {
    name: updated.name.trim(),
    rollNumber: original.rollNumber.trim().toUpperCase(),
    year: updated.year ?? '',
    branch: updated.branch ?? '',
    role: updated.role.trim() || 'Team Member',
    department: updated.department,
    email: updated.email.trim(),
    phone: updated.phone.trim(),
    githubUrl: updated.githubUrl.trim(),
    linkedinUrl: updated.linkedinUrl.trim(),
    portfolioUrl: (updated.portfolioUrl || '').trim(),
    location: updated.location.trim(),
    bio: (updated.bio || '').trim(),
    skills: updated.skills,
    status: updated.status,
    workMode: updated.workMode || 'team',
  };
  if (updated.accessRole && updated.accessRole !== original.accessRole) {
    payload.accessRole = updated.accessRole;
  }
  return ccFetch<{ member?: TeamMember }>(
    `/api/rvit/cc/team-members/${encodeURIComponent(original.rollNumber.trim().toUpperCase())}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

function EditTeamMemberModal({
  member,
  busy = false,
  onClose,
  onSave,
}: {
  member: TeamMember | null;
  busy?: boolean;
  onClose: () => void;
  onSave: (updated: TeamMember) => Promise<void> | void;
}) {
  const [draft, setDraft] = useState<TeamMember | null>(member);
  const [skillsText, setSkillsText] = useState(() => (member?.skills || []).join(', '));

  useEffect(() => {
    setDraft(member ? { ...member, skills: [...(member.skills || [])] } : null);
    setSkillsText((member?.skills || []).join(', '));
  }, [member]);

  if (!member || !draft) return null;

  const isMainSuper = draft.rollNumber.toUpperCase() === 'RVIT-STAFF-001';
  const yearOptions = ['', '1st Year', '2nd Year', '3rd Year', '4th Year'];
  const branchOptions = ['', 'CSE', 'CSE - AIML', 'CSE - DS'];
  const deptOptions = ['Engineering', 'Cloud & DevOps', 'AI & Data', 'Design & Product', 'Operations'];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const parsedSkills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    await onSave({
      ...draft,
      name: draft.name.trim(),
      role: draft.role.trim() || 'Team Member',
      email: draft.email.trim(),
      phone: draft.phone.trim(),
      githubUrl: draft.githubUrl.trim(),
      linkedinUrl: draft.linkedinUrl.trim(),
      portfolioUrl: (draft.portfolioUrl || '').trim(),
      location: draft.location.trim(),
      bio: (draft.bio || '').trim(),
      skills: parsedSkills,
    });
  }

  return (
    <CcModal open={true} title="Edit Team Member" subtitle={`${draft.name} · ${draft.rollNumber}`} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="cc-form-grid">
          <div className="cc-field">
            <label htmlFor="edit-tm-name">Full Name</label>
            <input
              id="edit-tm-name"
              className="cc-input"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              required
            />
          </div>
          <div className="cc-field">
            <label htmlFor="edit-tm-roll">Roll Number / Login ID</label>
            <input
              id="edit-tm-roll"
              className="cc-input"
              value={draft.rollNumber}
              readOnly
              disabled
              title="Roll Number / Login ID is fixed as the member's unique identifier"
            />
          </div>
          <div className="cc-field">
            <label htmlFor="edit-tm-year">Year</label>
            <select
              id="edit-tm-year"
              className="cc-select"
              value={draft.year || ''}
              onChange={(e) => setDraft({ ...draft, year: e.target.value as TeamMember['year'] })}
            >
              <option value="">Not specified</option>
              <option value="1st Year">1st Year</option>
              <option value="2nd Year">2nd Year</option>
              <option value="3rd Year">3rd Year</option>
              <option value="4th Year">4th Year</option>
              {draft.year && !yearOptions.includes(draft.year) && (
                <option value={draft.year}>{draft.year}</option>
              )}
            </select>
          </div>
          <div className="cc-field">
            <label htmlFor="edit-tm-branch">Branch</label>
            <select
              id="edit-tm-branch"
              className="cc-select"
              value={draft.branch || ''}
              onChange={(e) => setDraft({ ...draft, branch: e.target.value as TeamMember['branch'] })}
            >
              <option value="">Not specified</option>
              <option value="CSE">CSE</option>
              <option value="CSE - AIML">CSE - AIML</option>
              <option value="CSE - DS">CSE - DS</option>
              {draft.branch && !branchOptions.includes(draft.branch) && (
                <option value={draft.branch}>{draft.branch}</option>
              )}
            </select>
          </div>
          <div className="cc-field">
            <label htmlFor="edit-tm-role">Role / Designation</label>
            <input
              id="edit-tm-role"
              className="cc-input"
              value={draft.role}
              onChange={(e) => setDraft({ ...draft, role: e.target.value })}
            />
          </div>
          <div className="cc-field">
            <label htmlFor="edit-tm-dept">Department</label>
            <select
              id="edit-tm-dept"
              className="cc-select"
              value={draft.department}
              onChange={(e) => setDraft({ ...draft, department: e.target.value as TeamMember['department'] })}
            >
              <option value="Engineering">Engineering</option>
              <option value="Cloud & DevOps">Cloud &amp; DevOps</option>
              <option value="AI & Data">AI &amp; Data</option>
              <option value="Design & Product">Design &amp; Product</option>
              <option value="Operations">Operations</option>
              {draft.department && !deptOptions.includes(draft.department) && (
                <option value={draft.department}>{draft.department}</option>
              )}
            </select>
          </div>
          <div className="cc-field">
            <label htmlFor="edit-tm-status">Availability Status</label>
            <select
              id="edit-tm-status"
              className="cc-select"
              value={draft.status}
              onChange={(e) => setDraft({ ...draft, status: e.target.value as TeamMember['status'] })}
            >
              <option value="available">Available</option>
              <option value="in_sprint">In Sprint</option>
              <option value="focus_mode">Focus Mode</option>
              <option value="on_leave">On Leave</option>
            </select>
          </div>
          <div className="cc-field">
            <label htmlFor="edit-tm-access">Portal Access Role</label>
            {isMainSuper ? (
              <input id="edit-tm-access" className="cc-input" value="Main Super Admin (Protected)" disabled readOnly />
            ) : (
              <select
                id="edit-tm-access"
                className="cc-select"
                value={draft.accessRole || 'member'}
                onChange={(e) => setDraft({ ...draft, accessRole: e.target.value as TeamMember['accessRole'] })}
              >
                <option value="member">Member</option>
                <option value="crm">CRM Team</option>
                <option value="team_leader">Team Leader</option>
                <option value="admin">Admin</option>
                <option value="super_admin">Super Admin</option>
              </select>
            )}
          </div>
          <div className="cc-field">
            <label htmlFor="edit-tm-workmode">Work Mode</label>
            <select
              id="edit-tm-workmode"
              className="cc-select"
              value={draft.workMode || 'team'}
              onChange={(e) => setDraft({ ...draft, workMode: e.target.value as 'team' | 'solo' | 'both' })}
            >
              <option value="team">Team</option>
              <option value="solo">Solo</option>
              <option value="both">Team &amp; Solo</option>
            </select>
          </div>
          <div className="cc-field">
            <label htmlFor="edit-tm-email">Email</label>
            <input
              id="edit-tm-email"
              type="email"
              className="cc-input"
              value={draft.email}
              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
            />
          </div>
          <div className="cc-field">
            <label htmlFor="edit-tm-phone">Phone</label>
            <input
              id="edit-tm-phone"
              className="cc-input"
              value={draft.phone}
              onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
            />
          </div>
          <div className="cc-field">
            <label htmlFor="edit-tm-location">Location</label>
            <input
              id="edit-tm-location"
              className="cc-input"
              value={draft.location}
              onChange={(e) => setDraft({ ...draft, location: e.target.value })}
            />
          </div>
          <div className="cc-field">
            <label htmlFor="edit-tm-github">GitHub</label>
            <input
              id="edit-tm-github"
              type="url"
              className="cc-input"
              value={draft.githubUrl}
              onChange={(e) => setDraft({ ...draft, githubUrl: e.target.value })}
            />
          </div>
          <div className="cc-field">
            <label htmlFor="edit-tm-linkedin">LinkedIn</label>
            <input
              id="edit-tm-linkedin"
              type="url"
              className="cc-input"
              value={draft.linkedinUrl}
              onChange={(e) => setDraft({ ...draft, linkedinUrl: e.target.value })}
            />
          </div>
          <div className="cc-field">
            <label htmlFor="edit-tm-portfolio">Portfolio URL</label>
            <input
              id="edit-tm-portfolio"
              type="url"
              className="cc-input"
              value={draft.portfolioUrl || ''}
              onChange={(e) => setDraft({ ...draft, portfolioUrl: e.target.value })}
            />
          </div>
        </div>
        <div className="cc-field">
          <label htmlFor="edit-tm-skills">Skills (comma separated)</label>
          <input
            id="edit-tm-skills"
            className="cc-input"
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            placeholder="React, TypeScript, Docker"
          />
        </div>
        <div className="cc-field">
          <label htmlFor="edit-tm-bio">Bio</label>
          <textarea
            id="edit-tm-bio"
            rows={3}
            className="cc-textarea"
            value={draft.bio || ''}
            onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
          />
        </div>
        <div className="cc-modal-foot" style={{ padding: '12px 0 0', marginTop: 8 }}>
          <button type="button" className="cc-btn" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="cc-btn cc-btn-primary" disabled={busy}>
            {busy ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </CcModal>
  );
}

// ============================================================================
// 1. Team Directory
// ============================================================================
export function TeamDirectoryView({ onNotify, onNavigateView, focusRef, onClearFocus }: CcSharedViewProps) {
  const [members, setMembers] = useState<TeamMember[]>(INITIAL_TEAM_MEMBERS);
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState<TeamMember | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editMember, setEditMember] = useState<TeamMember | null>(null);
  const [editBusy, setEditBusy] = useState(false);
  const [crmSelectMode, setCrmSelectMode] = useState(false);
  const [crmSelectedRolls, setCrmSelectedRolls] = useState<string[]>([]);
  const [crmAssignBusy, setCrmAssignBusy] = useState(false);

  useEffect(() => {
    if (focusRef === 'crm-select') {
      setCrmSelectMode(true);
      setCrmSelectedRolls([]);
      onClearFocus?.();
    }
  }, [focusRef, onClearFocus]);

  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newAccessRole, setNewAccessRole] = useState<'super_admin' | 'admin' | 'team_leader' | 'member'>('member');
  const [newDept, setNewDept] = useState<TeamMember['department']>('Engineering');
  const [newEmail, setNewEmail] = useState('');
  const [newRollNumber, setNewRollNumber] = useState('');
  const [newYear, setNewYear] = useState<TeamMember['year']>('3rd Year');
  const [newBranch, setNewBranch] = useState<TeamMember['branch']>('CSE');
  const [newPhone, setNewPhone] = useState('');
  const [newGithubUrl, setNewGithubUrl] = useState('');
  const [newLinkedinUrl, setNewLinkedinUrl] = useState('');
  const [newLocation, setNewLocation] = useState('Guntur, AP');
  const [newSkills, setNewSkills] = useState('');

  useEffect(() => {
    let active = true;
    void ccFetch<{ members?: TeamMember[]; removedRolls?: string[] }>('/api/rvit/cc/team-members').then((res) => {
      if (!active || !res.ok || !Array.isArray(res.data.members) || res.data.members.length === 0) return;
      const removed = new Set((res.data.removedRolls || []).map((r) => String(r).toUpperCase()));
      setMembers((prev) => {
        const byRoll = new Map<string, TeamMember>();
        prev.forEach((m) => {
          const r = m.rollNumber.toUpperCase();
          if (!removed.has(r)) byRoll.set(r, m);
        });
        res.data.members!.forEach((m) => {
          const roll = String(m.rollNumber || '').toUpperCase();
          if (!roll || removed.has(roll)) return;
          const existing = byRoll.get(roll);
          byRoll.set(roll, existing ? { ...existing, ...m } : m);
        });
        return Array.from(byRoll.values());
      });
    });
    return () => {
      active = false;
    };
  }, []);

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

  async function handleAddMember(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newRollNumber.trim() || !newRole.trim()) {
      onNotify('Name, roll number, and role are required.', 'error');
      return;
    }
    const created: TeamMember = {
      id: `tm-${Date.now()}`,
      name: newName.trim(),
      rollNumber: newRollNumber.trim().toUpperCase(),
      year: newYear,
      branch: newBranch,
      role: newRole.trim(),
      department: newDept,
      email: newEmail.trim(),
      phone: newPhone.trim(),
      githubUrl: newGithubUrl.trim(),
      linkedinUrl: newLinkedinUrl.trim(),
      location: newLocation.trim() || 'Remote · India',
      skills: newSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      currentProject: 'Unassigned — Bench Ready',
      status: 'available',
    };
    const res = await ccFetch<{ member?: TeamMember }>('/api/rvit/cc/team-members', {
      method: 'POST',
      body: JSON.stringify({ ...created, accessRole: newAccessRole }),
    });
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to add member to Team Directory.', 'error');
      return;
    }
    const saved = res.data.member ? { ...created, ...res.data.member } : created;
    setMembers((prev) => [saved, ...prev.filter((m) => m.rollNumber !== saved.rollNumber)]);
    setAddOpen(false);
    setNewName('');
    setNewRole('');
    setNewEmail('');
    setNewRollNumber('');
    setNewPhone('');
    setNewGithubUrl('');
    setNewLinkedinUrl('');
    setNewSkills('');
    onNotify(`Added ${saved.name} to Team Directory.`, 'success');
  }

  async function handleUpdateStatus(id: string, nextStatus: TeamMember['status']) {
    const target = members.find((m) => m.id === id);
    if (target) {
      const res = await ccFetch<{ member?: TeamMember }>(
        `/api/rvit/cc/team-members/${encodeURIComponent(target.rollNumber)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ ...target, status: nextStatus }),
        },
      );
      if (!res.ok) {
        onNotify(res.data.error || 'Failed to update member availability status.', 'error');
        return;
      }
    }
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, status: nextStatus } : m)));
    setSelected((prev) => (prev && prev.id === id ? { ...prev, status: nextStatus } : prev));
    onNotify('Updated member availability status.', 'success');
  }

  async function handleSaveProfile(updated: TeamMember) {
    if (!editMember) return;
    if (!updated.name.trim() || !editMember.rollNumber.trim()) {
      onNotify('Name and roll number are required.', 'error');
      return;
    }
    setEditBusy(true);
    const res = await saveTeamMemberPatch(editMember, updated);
    setEditBusy(false);
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to save team member profile.', 'error');
      return;
    }
    const saved = res.data.member ? { ...updated, ...res.data.member } : updated;
    setMembers((prev) => prev.map((m) => (m.id === saved.id || m.rollNumber === saved.rollNumber ? saved : m)));
    setSelected((prev) => (prev && (prev.id === saved.id || prev.rollNumber === saved.rollNumber) ? saved : prev));
    setEditMember(null);
    onNotify(`Updated profile for ${saved.name}.`, 'success');
  }

  function toggleCrmSelect(rollNumber: string) {
    setCrmSelectedRolls((prev) =>
      prev.includes(rollNumber) ? prev.filter((r) => r !== rollNumber) : [...prev, rollNumber],
    );
  }

  async function handleConfirmAddToCrm() {
    if (crmSelectedRolls.length === 0 || crmAssignBusy) return;
    setCrmAssignBusy(true);
    let addedCount = 0;
    for (const roll of crmSelectedRolls) {
      const res = await ccFetch('/api/rvit/cc/team-ops/role', {
        method: 'PATCH',
        body: JSON.stringify({ rollNumber: roll, isCrm: true }),
      });
      if (res.ok) addedCount++;
    }
    setCrmAssignBusy(false);
    if (addedCount === 0) {
      onNotify('Failed to add selected members to CRM Team.', 'error');
      return;
    }
    setMembers((prev) =>
      prev.map((m) => (crmSelectedRolls.includes(m.rollNumber) ? { ...m, isCrm: true } : m)),
    );
    setCrmSelectMode(false);
    setCrmSelectedRolls([]);
    onNotify(`Added ${addedCount} member${addedCount === 1 ? '' : 's'} to CRM Team.`, 'success');
    onNavigateView('crm_team');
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

      {crmSelectMode && (
        <div
          className="cc-panel"
          style={{
            marginBottom: 14,
            borderColor: 'var(--cc-gold-border)',
            background: 'var(--cc-gold-soft)',
          }}
        >
          <div className="cc-panel-body" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <strong style={{ display: 'block', fontSize: 13.5 }}>Select Members to Add to CRM Team</strong>
              <span className="cc-meta-line">
                Check the people below whom you want to assign to the CRM role, then click Add Selected to CRM.
              </span>
            </div>
            <div className="cc-actions-row">
              <button
                type="button"
                className="cc-btn cc-btn-sm"
                onClick={() => {
                  setCrmSelectMode(false);
                  setCrmSelectedRolls([]);
                  onNavigateView('crm_team');
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="cc-btn cc-btn-sm cc-btn-primary"
                disabled={crmSelectedRolls.length === 0 || crmAssignBusy}
                onClick={() => void handleConfirmAddToCrm()}
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {crmAssignBusy
                    ? 'Adding...'
                    : `Add Selected to CRM (${crmSelectedRolls.length})`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="cc-table-wrap">
        <table className="cc-table">
          <thead>
            <tr>
              {crmSelectMode && <th style={{ width: 42 }}>Select</th>}
              <th>Member</th>
              <th>Roll No / Year / Branch</th>
              <th>Department &amp; Role</th>
              <th>Core Skills</th>
              <th>Active Project</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={crmSelectMode ? 8 : 7}>
                  <div className="cc-empty">
                    <strong>No team members match your filters.</strong>
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((m) => {
                const st = memberStatusLabel(m.status);
                const isAlreadyCrm = Boolean(m.isCrm);
                const isProtectedSuper = m.rollNumber.toUpperCase() === 'RVIT-STAFF-001';
                const isChecked = crmSelectedRolls.includes(m.rollNumber);
                return (
                  <tr
                    key={m.id}
                    onClick={
                      crmSelectMode && !isAlreadyCrm && !isProtectedSuper
                        ? () => toggleCrmSelect(m.rollNumber)
                        : undefined
                    }
                    style={crmSelectMode && !isAlreadyCrm && !isProtectedSuper ? { cursor: 'pointer' } : undefined}
                  >
                    {crmSelectMode && (
                      <td onClick={(e) => e.stopPropagation()}>
                        {isAlreadyCrm ? (
                          <span className="cc-state cc-state-gold">In CRM</span>
                        ) : isProtectedSuper ? (
                          <span className="cc-meta-line">—</span>
                        ) : (
                          <input
                            type="checkbox"
                            aria-label={`Select ${m.name} for CRM`}
                            checked={isChecked}
                            onChange={() => toggleCrmSelect(m.rollNumber)}
                            style={{ width: 15, height: 15, accentColor: 'var(--cc-gold)' }}
                          />
                        )}
                      </td>
                    )}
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
                      <strong style={{ display: 'block', fontSize: 13 }}>{m.rollNumber}</strong>
                      <span className="cc-meta-line">
                        {m.year ? `${m.year}${m.branch ? ` · ${m.branch}` : ''}` : 'Executive Leadership'}
                      </span>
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
                      <span style={{ fontSize: 13, color: 'var(--cc-text-secondary)' }}>
                        {m.currentProject || 'Unassigned'}
                      </span>
                    </td>
                    <td>
                      <CcStatusBadge status={m.status} label={st.label} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <MemberQuickContactIcons phone={m.phone} name={m.name} />
                        <button
                          type="button"
                          className="cc-btn cc-btn-sm"
                          onClick={() => setSelected(m)}
                        >
                          Profile
                        </button>
                        <button
                          type="button"
                          className="cc-btn cc-btn-sm cc-btn-primary"
                          onClick={() => setEditMember({ ...m })}
                        >
                          <Pencil className="w-3 h-3" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                      </div>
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
                <span>Roll Number / Login ID</span>
                <strong>{selected.rollNumber}</strong>
              </div>
              <div className="cc-kv">
                <span>Year</span>
                <strong>{selected.year}</strong>
              </div>
              <div className="cc-kv">
                <span>Branch</span>
                <strong>{selected.branch}</strong>
              </div>
              <div className="cc-kv">
                <span>Role</span>
                <strong>{selected.role}</strong>
              </div>
              <div className="cc-kv">
                <span>Email</span>
                <strong>{selected.email}</strong>
              </div>
              <div className="cc-kv">
                <span>Phone</span>
                <strong>{selected.phone || 'Not provided'}</strong>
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
                <span>Active Project</span>
                <strong>{selected.currentProject || 'Unassigned'}</strong>
              </div>
              <div className="cc-kv">
                <span>Onboarding</span>
                <strong>Invitation-based (set via activation link)</strong>
              </div>
            </div>
            {selected.bio && (
              <div style={{ marginTop: 12 }}>
                <span className="cc-meta-line" style={{ display: 'block', marginBottom: 4 }}>Bio</span>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--cc-text-secondary)', lineHeight: 1.5 }}>{selected.bio}</p>
              </div>
            )}
            {selected.skills && selected.skills.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                {selected.skills.map((sk) => (
                  <span key={sk} className="cc-state cc-state-neutral">{sk}</span>
                ))}
              </div>
            )}
            <div className="cc-actions-row" style={{ marginTop: 12 }}>
              {selected.portfolioUrl && (
                <a className="cc-btn cc-btn-sm" href={selected.portfolioUrl} target="_blank" rel="noreferrer">
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Portfolio</span>
                </a>
              )}
              {selected.githubUrl && (
                <a className="cc-btn cc-btn-sm" href={selected.githubUrl} target="_blank" rel="noreferrer">
                  <Github className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>GitHub</span>
                </a>
              )}
              {selected.linkedinUrl && (
                <a className="cc-btn cc-btn-sm" href={selected.linkedinUrl} target="_blank" rel="noreferrer">
                  <Linkedin className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>LinkedIn</span>
                </a>
              )}
              <button
                type="button"
                className="cc-btn cc-btn-sm cc-btn-primary"
                onClick={() => setEditMember({ ...selected })}
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Edit Profile</span>
              </button>
            </div>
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
                  onNavigateView('projects_built');
                }}
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Projects Built by Team</span>
              </button>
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
                <label htmlFor="tm-roll">Roll Number / Login ID</label>
                <input
                  id="tm-roll"
                  className="cc-input"
                  value={newRollNumber}
                  onChange={(e) => setNewRollNumber(e.target.value)}
                  placeholder="24HU1A4220"
                  required
                />
              </div>
              <div className="cc-field">
                <label htmlFor="tm-year">Year</label>
                <select
                  id="tm-year"
                  className="cc-select"
                  value={newYear}
                  onChange={(e) => setNewYear(e.target.value as TeamMember['year'])}
                >
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                </select>
              </div>
              <div className="cc-field">
                <label htmlFor="tm-branch">Branch</label>
                <select
                  id="tm-branch"
                  className="cc-select"
                  value={newBranch}
                  onChange={(e) => setNewBranch(e.target.value as TeamMember['branch'])}
                >
                  <option value="CSE">CSE</option>
                  <option value="CSE - AIML">CSE - AIML</option>
                  <option value="CSE - DS">CSE - DS</option>
                </select>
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
                <label htmlFor="tm-access-role">Portal Access Role</label>
                <select
                  id="tm-access-role"
                  className="cc-select"
                  value={newAccessRole}
                  onChange={(e) => setNewAccessRole(e.target.value as 'super_admin' | 'admin' | 'team_leader' | 'member')}
                >
                  <option value="member">Member</option>
                  <option value="team_leader">Team Leader</option>
                  <option value="admin">Admin</option>
                  <option value="super_admin">Super Admin</option>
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
                <label htmlFor="tm-phone">Phone</label>
                <input
                  id="tm-phone"
                  className="cc-input"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="+91..."
                />
              </div>
              <div className="cc-field">
                <label htmlFor="tm-github">GitHub Profile</label>
                <input
                  id="tm-github"
                  type="url"
                  className="cc-input"
                  value={newGithubUrl}
                  onChange={(e) => setNewGithubUrl(e.target.value)}
                  placeholder="https://github.com/username"
                />
              </div>
              <div className="cc-field">
                <label htmlFor="tm-linkedin">LinkedIn Profile</label>
                <input
                  id="tm-linkedin"
                  type="url"
                  className="cc-input"
                  value={newLinkedinUrl}
                  onChange={(e) => setNewLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/username"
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

      <EditTeamMemberModal
        member={editMember}
        busy={editBusy}
        onClose={() => setEditMember(null)}
        onSave={handleSaveProfile}
      />
    </div>
  );
}

// ============================================================================
// 2. Team Workspace
// ============================================================================
export function TeamWorkspaceView({ onNotify, onNavigateView }: CcSharedViewProps) {
  const [workspaceTab, setWorkspaceTab] = useState<'progress' | 'teams' | 'attendance' | 'roles' | 'tasks'>('progress');
  const [attendanceView, setAttendanceView] = useState<'all' | 'by_team'>('all');
  const [tasks, setTasks] = useState<WorkspaceTask[]>(INITIAL_WORKSPACE_TASKS);
  const [trackFilter, setTrackFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<WorkspaceTask | null>(null);
  const [taskFeedback, setTaskFeedback] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [quickAllocOpen, setQuickAllocOpen] = useState(false);
  const [quickAllocBusy, setQuickAllocBusy] = useState(false);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [selectedOpsRoll, setSelectedOpsRoll] = useState<string | null>(null);
  const [editingOpsMember, setEditingOpsMember] = useState<TeamMember | null>(null);
  const [editOpsBusy, setEditOpsBusy] = useState(false);

  useEffect(() => {
    setQuickAllocOpen(false);
  }, [selectedTeamId]);

  const [newTitle, setNewTitle] = useState('');
  const [newTrack, setNewTrack] = useState<WorkspaceTask['track']>('Engineering');
  const [newAssignee, setNewAssignee] = useState('Pathan Rabbani');
  const [newPriority, setNewPriority] = useState<WorkspaceTask['priority']>('medium');
  const [newDue, setNewDue] = useState('Nov 30');

  // Teams, Roles & Daily Attendance state
  const [opsDate, setOpsDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [opsMembers, setOpsMembers] = useState<Array<{
    id: string;
    name: string;
    rollNumber: string;
    role?: string;
    department: string;
    accessRole: 'super_admin' | 'admin' | 'team_leader' | 'crm' | 'member';
    workMode: 'team' | 'solo' | 'both';
    soloProjects?: string[];
    currentProject: string;
    attendance: { status: 'present' | 'absent'; markedAt?: string };
  }>>(() =>
    RVIT_TEAM_ROSTER.map((m) => ({
      id: m.id,
      name: m.name,
      rollNumber: m.rollNumber,
      role: m.role,
      department: m.department,
      accessRole: m.accessRole || 'member',
      workMode: m.workMode || 'team',
      currentProject: m.currentProject,
      attendance: { status: 'absent' as const },
    })),
  );
  const [opsTeams, setOpsTeams] = useState<Array<{
    id: string;
    name: string;
    projectName: string;
    leaderRollNumber: string;
    memberRollNumbers: string[];
  }>>(() => INITIAL_TEAM_GROUPS);
  const [opsProjects, setOpsProjects] = useState<Array<{
    id: string;
    title: string;
    projectCode?: string;
    clientName?: string;
    status?: string;
  }>>([]);
  const [opsReports, setOpsReports] = useState<Array<{
    id: string;
    date: string;
    teamId?: string;
    teamName: string;
    projectName: string;
    submittedByName: string;
    submittedByRoll: string;
    summary: string;
    blockers: string;
    progressPercent: number;
  }>>([]);
  const [teamName, setTeamName] = useState('');
  const [teamProject, setTeamProject] = useState('');
  const [teamLeader, setTeamLeader] = useState('');
  const [teamMembers, setTeamMembers] = useState<string[]>([]);
  const [allocTeamId, setAllocTeamId] = useState('');
  const [allocProject, setAllocProject] = useState('');
  const [opsLoading, setOpsLoading] = useState(true);
  const [opsError, setOpsError] = useState('');
  const isTeamPositionLabel = (role?: string | null): boolean =>
    /^team\s+(leader|member)(\s*·.*)?$/i.test((role || '').trim());

  const [workRoles, setWorkRoles] = useState<string[]>([
    'FSD',
    'UI & UX Engineer',
    'SD',
    'AI Engineer',
    'Backend Engineer',
    'Cloud & DevOps',
    'QA / Testing',
  ]);
  const [newWorkRoleName, setNewWorkRoleName] = useState('');
  const [editingWorkRole, setEditingWorkRole] = useState<string | null>(null);
  const [editingWorkRoleDraft, setEditingWorkRoleDraft] = useState('');

  useEffect(() => {
    let active = true;
    void ccFetch<{
      todayDate?: string;
      members?: typeof opsMembers;
      workRoles?: string[];
      teams?: typeof opsTeams;
      projects?: typeof opsProjects;
      dailyReports?: typeof opsReports;
    }>('/api/rvit/cc/team-ops').then((res) => {
      if (!active) return;
      setOpsLoading(false);
      if (!res.ok) {
        setOpsError(res.data.error || 'Unable to sync live team operations from backend; showing configured roster.');
        return;
      }
      setOpsError('');
      if (res.data.todayDate) setOpsDate(res.data.todayDate);
      if (Array.isArray(res.data.members) && res.data.members.length > 0) setOpsMembers(res.data.members);
      if (Array.isArray(res.data.workRoles) && res.data.workRoles.length > 0) {
        setWorkRoles(res.data.workRoles.filter((r) => !isTeamPositionLabel(r)));
      }
      if (Array.isArray(res.data.teams) && res.data.teams.length > 0) setOpsTeams(res.data.teams);
      if (Array.isArray(res.data.projects)) setOpsProjects(res.data.projects);
      if (Array.isArray(res.data.dailyReports)) setOpsReports(res.data.dailyReports);
    });
    void ccFetch<{
      tasks?: Array<{
        id: number | string;
        task_code?: string;
        title: string;
        description?: string;
        track?: string;
        assignee_name?: string;
        priority?: string;
        due_date?: string;
        status?: string;
        deliverable_url?: string;
        deliverable_notes?: string;
        comments?: Array<{ id?: string | number; author?: string; body: string; created_at?: string }>;
      }>;
    }>('/api/rvit/cc/tasks').then((res) => {
      if (!active || !res.ok || !Array.isArray(res.data.tasks) || res.data.tasks.length === 0) return;
      setTasks(
        res.data.tasks.map((t) => ({
          id: t.task_code || `TSK-${t.id}`,
          title: t.title,
          description: t.description || '',
          track: (['Engineering', 'Cloud', 'AI / Talksy', 'Design'].includes(String(t.track))
            ? String(t.track)
            : 'Engineering') as WorkspaceTask['track'],
          assignee: t.assignee_name || 'RVITians Crew',
          priority: (['low', 'medium', 'high'].includes(String(t.priority))
            ? String(t.priority)
            : 'medium') as WorkspaceTask['priority'],
          dueDate: t.due_date || 'Upcoming',
          status: (t.status === 'completed'
            ? 'done'
            : t.status === 'submitted_for_review'
              ? 'in_review'
              : ['todo', 'in_progress', 'in_review', 'done'].includes(String(t.status))
                ? String(t.status)
                : 'todo') as WorkspaceTask['status'],
          deliverableUrl: t.deliverable_url || '',
          deliverableNotes: t.deliverable_notes || '',
          comments: Array.isArray(t.comments) ? t.comments : [],
        })),
      );
    });
    return () => { active = false; };
  }, []);

  async function patchMemberOps(
    rollNumber: string,
    patch: {
      accessRole?: string;
      workRole?: string;
      addWorkRole?: string;
      renameWorkRole?: { oldWorkRole: string; newWorkRole: string };
      deleteWorkRole?: string;
      workMode?: 'team' | 'solo' | 'both';
      soloProject?: string;
      soloProjects?: string[];
    },
  ) {
    const res = await ccFetch<{ members?: typeof opsMembers; teams?: typeof opsTeams; workRoles?: string[] }>(
      '/api/rvit/cc/team-ops/role',
      { method: 'PATCH', body: JSON.stringify({ rollNumber, ...patch }) },
    );
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to update employee role/mode.', 'error');
      return;
    }
    if (res.data.members) setOpsMembers(res.data.members);
    if (res.data.teams) setOpsTeams(res.data.teams);
    if (Array.isArray(res.data.workRoles) && res.data.workRoles.length > 0) {
      setWorkRoles(res.data.workRoles.filter((r) => !isTeamPositionLabel(r)));
    }
    if (patch.addWorkRole) {
      onNotify(`Added work role "${patch.addWorkRole}".`, 'success');
    } else if (patch.renameWorkRole) {
      onNotify(`Renamed work role "${patch.renameWorkRole.oldWorkRole}" to "${patch.renameWorkRole.newWorkRole}".`, 'success');
    } else if (patch.deleteWorkRole) {
      onNotify(`Removed work role "${patch.deleteWorkRole}" from catalog.`, 'success');
    } else {
      onNotify(`Updated ${rollNumber}.`, 'success');
    }
  }

  async function handleAddCustomWorkRole(e: FormEvent) {
    e.preventDefault();
    const trimmed = newWorkRoleName.trim();
    if (!trimmed) return;
    if (isTeamPositionLabel(trimmed)) {
      onNotify('Team Leader and Team Member are team positions, not work roles.', 'error');
      return;
    }
    setWorkRoles((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    setNewWorkRoleName('');
    await patchMemberOps('', { addWorkRole: trimmed });
  }

  async function handleRenameWorkRole(oldWorkRole: string) {
    const next = editingWorkRoleDraft.trim();
    if (!next || next === oldWorkRole) {
      setEditingWorkRole(null);
      setEditingWorkRoleDraft('');
      return;
    }
    if (isTeamPositionLabel(next)) {
      onNotify('Team Leader and Team Member are team positions, not work roles.', 'error');
      return;
    }
    setEditingWorkRole(null);
    setEditingWorkRoleDraft('');
    await patchMemberOps('', { renameWorkRole: { oldWorkRole, newWorkRole: next } });
  }

  async function handleDeleteWorkRole(roleName: string) {
    setWorkRoles((prev) => prev.filter((r) => r !== roleName));
    await patchMemberOps('', { deleteWorkRole: roleName });
  }

  async function handleSetMemberAttendance(rollNumber: string, status: 'present' | 'absent') {
    const res = await ccFetch<{ members?: typeof opsMembers; teams?: typeof opsTeams; todayDate?: string }>(
      '/api/rvit/cc/team-ops/attendance',
      { method: 'PATCH', body: JSON.stringify({ rollNumber, status, date: opsDate }) },
    );
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to update attendance.', 'error');
      return;
    }
    if (res.data.members) setOpsMembers(res.data.members);
    if (res.data.teams) setOpsTeams(res.data.teams);
    onNotify(`Marked ${rollNumber} as ${status === 'present' ? 'Present' : 'Absent'}.`, 'success');
  }

  async function handleBulkAttendance(rollNumbers: string[], status: 'present' | 'absent', label?: string) {
    if (rollNumbers.length === 0) return;
    const res = await ccFetch<{ members?: typeof opsMembers; teams?: typeof opsTeams }>(
      '/api/rvit/cc/team-ops/attendance',
      { method: 'PATCH', body: JSON.stringify({ rollNumbers, status, date: opsDate }) },
    );
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to update attendance.', 'error');
      return;
    }
    if (res.data.members) setOpsMembers(res.data.members);
    if (res.data.teams) setOpsTeams(res.data.teams);
    onNotify(`Marked ${label || `${rollNumbers.length} members`} as ${status === 'present' ? 'Present' : 'Absent'}.`, 'success');
  }

  async function allocateSoloProjectToMember(rollNumber: string, soloProject: string) {
    const res = await ccFetch<{ members?: typeof opsMembers; teams?: typeof opsTeams }>(
      '/api/rvit/cc/team-ops/allocate',
      { method: 'PATCH', body: JSON.stringify({ rollNumber, soloProject }) },
    );
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to allocate solo project.', 'error');
      return;
    }
    if (res.data.members) setOpsMembers(res.data.members);
    if (res.data.teams) setOpsTeams(res.data.teams);
    onNotify(soloProject ? `Allocated solo project "${soloProject}" to ${rollNumber}.` : `Cleared solo project for ${rollNumber}.`, 'success');
  }

  async function handleCreateTeamGroup(e: FormEvent) {
    e.preventDefault();
    if (!teamName.trim() || !teamLeader.trim()) {
      onNotify('Team name and team leader are required.', 'error');
      return;
    }
    const res = await ccFetch<{ members?: typeof opsMembers; teams?: typeof opsTeams }>(
      '/api/rvit/cc/team-ops/teams',
      {
        method: 'POST',
        body: JSON.stringify({
          name: teamName.trim(),
          projectName: teamProject.trim(),
          leaderRollNumber: teamLeader.trim(),
          memberRollNumbers: teamMembers,
        }),
      },
    );
    if (!res.ok) {
      onNotify(res.data.error || 'Unable to create team.', 'error');
      return;
    }
    if (res.data.members) setOpsMembers(res.data.members);
    if (res.data.teams) setOpsTeams(res.data.teams);
    setTeamName('');
    setTeamProject('');
    setTeamLeader('');
    setTeamMembers([]);
    onNotify('Team saved!', 'success');
  }

  async function allocateProjectToTeam(teamId: string, projectTitle: string): Promise<boolean> {
    if (!teamId) {
      onNotify('Select an existing team first.', 'error');
      return false;
    }
    const cleanTitle = projectTitle.trim();
    const res = await ccFetch<{ members?: typeof opsMembers; teams?: typeof opsTeams }>(
      '/api/rvit/cc/team-ops/allocate',
      {
        method: 'PATCH',
        body: JSON.stringify({ teamId, projectName: cleanTitle }),
      },
    );
    if (!res.ok) {
      onNotify(res.data.error || 'Unable to allocate project.', 'error');
      return false;
    }
    if (res.data.members) setOpsMembers(res.data.members);
    if (res.data.teams) setOpsTeams(res.data.teams);
    onNotify(cleanTitle ? 'Project allocated to team!' : 'Team marked Available (Free).', 'success');
    return true;
  }

  async function handleAllocateTeamProject(e: FormEvent) {
    e.preventDefault();
    const ok = await allocateProjectToTeam(allocTeamId, allocProject);
    if (ok) {
      setAllocTeamId('');
      setAllocProject('');
    }
  }

  async function handleRemoveTeamGroup(id: string) {
    const res = await ccFetch<{ members?: typeof opsMembers; teams?: typeof opsTeams }>(
      `/api/rvit/cc/team-ops/teams/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
    );
    if (!res.ok) {
      onNotify(res.data.error || 'Unable to remove team.', 'error');
      return;
    }
    if (res.data.members) setOpsMembers(res.data.members);
    if (res.data.teams) setOpsTeams(res.data.teams);
    onNotify('Team removed.', 'info');
  }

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

  async function cycleStatus(id: string) {
    const current = tasks.find((t) => t.id === id);
    if (!current) return;
    const next = nextTaskStatus(current.status);
    const numericId = id.replace(/^TSK-/i, '');
    if (/^\d+$/.test(numericId)) {
      const res = await ccFetch(`/api/rvit/cc/tasks/${numericId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next === 'done' ? 'completed' : next }),
      });
      if (!res.ok) {
        onNotify(res.data.error || `Failed to update status for ${id}.`, 'error');
        return;
      }
    }
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status: next } : t)));
    onNotify(`Updated status for ${id}.`, 'info');
  }

  async function handleCreateTask(e: FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) {
      onNotify('Enter a task title.', 'error');
      return;
    }
    const res = await ccFetch<{ task?: { id: number | string; task_code?: string } }>('/api/rvit/cc/tasks', {
      method: 'POST',
      body: JSON.stringify({
        title: newTitle.trim(),
        track: newTrack,
        assignee: newAssignee,
        priority: newPriority,
        dueDate: newDue.trim() || new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
      }),
    });
    if (!res.ok || !res.data.task) {
      onNotify(res.data.error || 'Failed to create workspace task.', 'error');
      return;
    }
    const createdId = res.data.task.task_code || `TSK-${res.data.task.id}`;
    const task: WorkspaceTask = {
      id: createdId,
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

  async function handleSaveOpsProfile(updated: TeamMember) {
    if (!editingOpsMember) return;
    setEditOpsBusy(true);
    const res = await saveTeamMemberPatch(editingOpsMember, updated);
    setEditOpsBusy(false);
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to save member profile.', 'error');
      return;
    }
    const saved: TeamMember = res.data.member ? { ...updated, ...res.data.member } : updated;
    setOpsMembers((prev) =>
      prev.map((m) =>
        m.rollNumber === saved.rollNumber
          ? {
              ...m,
              name: saved.name,
              department: saved.department,
              accessRole: (saved.accessRole as typeof m.accessRole) || m.accessRole,
              workMode: (saved.workMode as typeof m.workMode) || m.workMode,
              currentProject: saved.currentProject || m.currentProject,
            }
          : m,
      ),
    );
    setEditingOpsMember(null);
    onNotify(`Updated profile for ${saved.name}.`, 'success');
  }

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Team Workspace</h1>
          <p className="cc-view-sub">
            Manage team progress, project allocations, daily attendance, and shared sprint tasks.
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

      {/* Focused Workspace Tabs */}
      <div className="cc-toolbar" style={{ marginBottom: 16 }}>
        <div className="cc-toolbar-left" style={{ flexWrap: 'wrap', gap: 6 }}>
          <button
            type="button"
            className={`cc-btn cc-btn-sm ${workspaceTab === 'progress' ? 'cc-btn-primary' : ''}`}
            onClick={() => setWorkspaceTab('progress')}
          >
            Team Progress &amp; Reports ({opsTeams.length})
          </button>
          <button
            type="button"
            className={`cc-btn cc-btn-sm ${workspaceTab === 'teams' ? 'cc-btn-primary' : ''}`}
            onClick={() => setWorkspaceTab('teams')}
          >
            Teams &amp; Allocation ({opsTeams.length})
          </button>
          <button
            type="button"
            className={`cc-btn cc-btn-sm ${workspaceTab === 'attendance' ? 'cc-btn-primary' : ''}`}
            onClick={() => setWorkspaceTab('attendance')}
          >
            Attendance ({opsMembers.filter((m) => m.attendance?.status === 'present').length}/{opsMembers.length})
          </button>
          <button
            type="button"
            className={`cc-btn cc-btn-sm ${workspaceTab === 'roles' ? 'cc-btn-primary' : ''}`}
            onClick={() => setWorkspaceTab('roles')}
          >
            Working Roles ({workRoles.length})
          </button>
          <button
            type="button"
            className={`cc-btn cc-btn-sm ${workspaceTab === 'tasks' ? 'cc-btn-primary' : ''}`}
            onClick={() => setWorkspaceTab('tasks')}
          >
            Sprint Tasks ({stats.open} open)
          </button>
        </div>
        <span className="cc-meta-line cc-tabular">
          {opsLoading
            ? 'Syncing live team data...'
            : `${opsMembers.filter((m) => m.attendance?.status === 'present').length}/${opsMembers.length} Present · ${opsDate}`}
        </span>
      </div>

      {opsError && (
        <div className="cc-alert cc-alert-error" style={{ marginBottom: 14 }}>
          {opsError}
        </div>
      )}

      <div className="cc-kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
        <button
          type="button"
          className="cc-kpi-card"
          onClick={() => setWorkspaceTab('progress')}
        >
          <span className="cc-kpi-label">Active Teams</span>
          <span className="cc-kpi-val">{opsTeams.length}</span>
          <span className="cc-kpi-meta">
            {opsTeams.filter((t) => Boolean(t.projectName)).length} on projects · {opsTeams.filter((t) => !t.projectName).length} free · View progress
          </span>
        </button>
        <button
          type="button"
          className="cc-kpi-card"
          onClick={() => setWorkspaceTab('attendance')}
        >
          <span className="cc-kpi-label">Present Today</span>
          <span className="cc-kpi-val">{opsMembers.filter((m) => m.attendance?.status === 'present').length}</span>
          <span className="cc-kpi-meta">
            {opsMembers.filter((m) => m.attendance?.status !== 'present').length} absent on {opsDate} · Open attendance
          </span>
        </button>
        <button
          type="button"
          className="cc-kpi-card"
          onClick={() => setWorkspaceTab('tasks')}
        >
          <span className="cc-kpi-label">Open Sprint Tasks</span>
          <span className="cc-kpi-val">{stats.open}</span>
          <span className="cc-kpi-meta">{stats.inProgress} in progress · {stats.completed} done · Open tasks</span>
        </button>
      </div>

      {workspaceTab === 'teams' && (
      <>
      <div className="cc-grid-2" style={{ marginBottom: 18 }}>
        <form className="cc-panel" onSubmit={handleCreateTeamGroup}>
          <div className="cc-panel-head">
            <h2 className="cc-panel-title">Create &amp; Allot Project Team</h2>
            <span className="cc-state cc-state-blue">{opsTeams.length} Teams</span>
          </div>
          <div className="cc-panel-body">
            <div className="cc-form-grid">
              <div className="cc-field">
                <label htmlFor="admin-team-name">Team Name</label>
                <input
                  id="admin-team-name"
                  className="cc-input"
                  placeholder="e.g. Vanguard Core Pod"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  required
                />
              </div>
              <div className="cc-field">
                <label htmlFor="admin-team-project">Initial Project (optional — blank for Free)</label>
                <input
                  id="admin-team-project"
                  list="admin-ops-projects"
                  className="cc-input"
                  placeholder="Leave blank if Free / Available..."
                  value={teamProject}
                  onChange={(e) => setTeamProject(e.target.value)}
                />
                <datalist id="admin-ops-projects">
                  {opsProjects.map((p) => (
                    <option key={p.id} value={p.title} />
                  ))}
                </datalist>
              </div>
            </div>
            <div className="cc-field">
              <label htmlFor="admin-team-leader">Team Leader (View-Only Admin access)</label>
              <select
                id="admin-team-leader"
                className="cc-select"
                value={teamLeader}
                onChange={(e) => setTeamLeader(e.target.value)}
                required
              >
                <option value="">Select Team Leader...</option>
                {opsMembers.map((m) => (
                  <option key={m.rollNumber} value={m.rollNumber}>
                    {m.name} ({m.rollNumber} · {isTeamPositionLabel(m.role) ? 'No work role' : m.role || 'No work role'})
                  </option>
                ))}
              </select>
            </div>
            <div className="cc-field">
              <label>Combine Employees into Team (by Work Role)</label>
              <div style={{ maxHeight: 132, overflowY: 'auto', display: 'grid', gap: 6, padding: 8, border: '1px solid var(--cc-border)', borderRadius: 8 }}>
                {opsMembers.map((m) => (
                  <label key={m.rollNumber} className="cc-check-row">
                    <input
                      type="checkbox"
                      checked={teamMembers.includes(m.rollNumber)}
                      onChange={(e) =>
                        setTeamMembers((prev) =>
                          e.target.checked ? [...prev, m.rollNumber] : prev.filter((r) => r !== m.rollNumber),
                        )
                      }
                    />
                    <span>
                      {m.name}{' '}
                      <span className="cc-meta-line">
                        ({m.rollNumber} · {isTeamPositionLabel(m.role) ? 'No work role' : m.role || 'No work role'})
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
            <button type="submit" className="cc-btn cc-btn-primary">
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Save Team
            </button>
          </div>
        </form>

        <form className="cc-panel" onSubmit={handleAllocateTeamProject}>
          <div className="cc-panel-head">
            <h2 className="cc-panel-title">Allocate Project to Existing Team</h2>
            <span className="cc-meta-line">By availability status</span>
          </div>
          <div className="cc-panel-body">
            <div className="cc-field">
              <label htmlFor="admin-alloc-team">Existing Team</label>
              <select
                id="admin-alloc-team"
                className="cc-select"
                value={allocTeamId}
                onChange={(e) => setAllocTeamId(e.target.value)}
                required
              >
                <option value="">Choose team...</option>
                {opsTeams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} — {t.projectName ? `Ongoing: ${t.projectName}` : 'Free / Available'}
                  </option>
                ))}
              </select>
            </div>
            <div className="cc-field">
              <label htmlFor="admin-alloc-proj">Active Project (select to assign, or release)</label>
              <select
                id="admin-alloc-proj"
                className="cc-select"
                value={allocProject}
                onChange={(e) => setAllocProject(e.target.value)}
              >
                <option value="">— Release Team (Mark Free / Available) —</option>
                {opsProjects.map((p) => (
                  <option key={p.id} value={p.title}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="cc-btn cc-btn-primary" style={{ marginBottom: 14 }}>
              Allocate / Update Project
            </button>

            <div style={{ borderTop: '1px solid var(--cc-border)', paddingTop: 12 }}>
              <strong style={{ display: 'block', fontSize: 12.5, marginBottom: 8 }}>
                Existing Teams ({opsTeams.length}) · <span className="cc-meta-line" style={{ fontWeight: 400 }}>Click any team to inspect</span>
              </strong>
              {opsTeams.map((t) => (
                <div
                  key={t.id}
                  className="cc-breakdown-row cc-clickable-row"
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedTeamId(t.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedTeamId(t.id);
                    }
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 13 }}>{t.name}</strong>
                    <div className="cc-meta-line">Lead: {t.leaderRollNumber} · {t.memberRollNumbers.length} members</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }} onClick={(e) => e.stopPropagation()}>
                    <span className={t.projectName ? 'cc-state cc-state-blue' : 'cc-state cc-state-green'}>
                      {t.projectName || 'Free'}
                    </span>
                    <button
                      type="button"
                      className="cc-btn cc-btn-sm cc-btn-danger"
                      onClick={() => void handleRemoveTeamGroup(t.id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </form>
      </div>
      </>
      )}

      {workspaceTab === 'attendance' && (
      <div className="cc-panel" style={{ marginBottom: 18 }}>
        <div className="cc-panel-head" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2 className="cc-panel-title">Today&apos;s Attendance ({opsDate})</h2>
            <span className="cc-state cc-state-green">
              {opsMembers.filter((m) => m.attendance?.status === 'present').length} Present ·{' '}
              {opsMembers.filter((m) => m.attendance?.status !== 'present').length} Absent
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ display: 'inline-flex', gap: 4 }}>
              <button
                type="button"
                className={`cc-btn cc-btn-sm ${attendanceView === 'all' ? 'cc-btn-primary' : ''}`}
                onClick={() => setAttendanceView('all')}
              >
                All Members
              </button>
              <button
                type="button"
                className={`cc-btn cc-btn-sm ${attendanceView === 'by_team' ? 'cc-btn-primary' : ''}`}
                onClick={() => setAttendanceView('by_team')}
              >
                Team View ({opsTeams.length})
              </button>
            </div>
            <button
              type="button"
              className="cc-btn cc-btn-sm cc-btn-primary"
              onClick={() =>
                void handleBulkAttendance(
                  opsMembers.map((m) => m.rollNumber),
                  'present',
                  'all members',
                )
              }
            >
              Mark All Present
            </button>
            <button
              type="button"
              className="cc-btn cc-btn-sm"
              onClick={() => setWorkspaceTab('roles')}
            >
              Manage Working Roles →
            </button>
          </div>
        </div>
        {attendanceView === 'all' ? (
          <div className="cc-table-wrap">
            <table className="cc-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Roll / ID</th>
                  <th>Attendance</th>
                  <th>Work Mode</th>
                </tr>
              </thead>
              <tbody>
                {opsMembers.map((m) => (
                  <tr
                    key={m.rollNumber}
                    className="cc-row-click"
                    onClick={() => setSelectedOpsRoll(m.rollNumber)}
                  >
                    <td>
                      <strong style={{ display: 'block' }}>{m.name}</strong>
                      <span className="cc-meta-line">{m.department}</span>
                    </td>
                    <td className="cc-tabular">{m.rollNumber}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <select
                        aria-label={`Attendance for ${m.name}`}
                        className="cc-select"
                        style={{ width: 112, height: 28, fontSize: 12 }}
                        value={m.attendance?.status === 'present' ? 'present' : 'absent'}
                        onChange={(e) =>
                          void handleSetMemberAttendance(m.rollNumber, e.target.value as 'present' | 'absent')
                        }
                      >
                        <option value="present">Present</option>
                        <option value="absent">Absent</option>
                      </select>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <select
                        aria-label={`Work mode for ${m.name}`}
                        className="cc-select"
                        style={{ width: 112, height: 28, fontSize: 12 }}
                        value={m.workMode}
                        onChange={(e) => void patchMemberOps(m.rollNumber, { workMode: e.target.value as 'team' | 'solo' | 'both' })}
                      >
                        <option value="team">Team</option>
                        <option value="solo">Solo</option>
                        <option value="both">Team &amp; Solo</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="cc-panel-body" style={{ display: 'grid', gap: 14 }}>
            {(() => {
              const memberByRoll = new Map(opsMembers.map((m) => [m.rollNumber.toUpperCase(), m]));
              const assignedRolls = new Set<string>();
              const teamCards = opsTeams.map((team) => {
                const leaderUpper = (team.leaderRollNumber || '').toUpperCase();
                const rolls = Array.from(
                  new Set(
                    [leaderUpper, ...(team.memberRollNumbers || []).map((r) => (r || '').toUpperCase())].filter(Boolean),
                  ),
                );
                rolls.forEach((r) => assignedRolls.add(r));
                const members = rolls
                  .map((r) => memberByRoll.get(r))
                  .filter((m): m is (typeof opsMembers)[number] => Boolean(m));
                const presentCount = members.filter((m) => m.attendance?.status === 'present').length;
                return { team, leaderUpper, members, presentCount };
              });
              const unassignedMembers = opsMembers.filter(
                (m) => !assignedRolls.has(m.rollNumber.toUpperCase()),
              );

              return (
                <>
                  {teamCards.length === 0 ? (
                    <div className="cc-empty">
                      <strong>No teams formed yet</strong>
                      <span className="cc-meta-line">Create teams in Teams &amp; Allocation to view team-wise attendance.</span>
                    </div>
                  ) : (
                    teamCards.map(({ team, leaderUpper, members, presentCount }) => (
                      <div
                        key={team.id}
                        style={{
                          border: '1px solid var(--cc-border)',
                          borderRadius: 10,
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            flexWrap: 'wrap',
                            padding: '10px 14px',
                            borderBottom: '1px solid var(--cc-border)',
                            background: 'var(--cc-surface-2, rgba(255,255,255,0.02))',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: 13.5 }}>{team.name}</strong>
                            <span className={team.projectName ? 'cc-state cc-state-blue' : 'cc-state cc-state-neutral'}>
                              {team.projectName || 'Free / Available'}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span className={presentCount === members.length && members.length > 0 ? 'cc-state cc-state-green' : 'cc-state cc-state-gold'}>
                              {presentCount}/{members.length} Present
                            </span>
                            {members.length > 0 && (
                              <button
                                type="button"
                                className="cc-btn cc-btn-sm"
                                style={{ height: 26, fontSize: 11 }}
                                onClick={() =>
                                  void handleBulkAttendance(
                                    members.map((m) => m.rollNumber),
                                    'present',
                                    team.name,
                                  )
                                }
                              >
                                Mark Team Present
                              </button>
                            )}
                          </div>
                        </div>
                        {members.length === 0 ? (
                          <div style={{ padding: 12 }} className="cc-meta-line">No active members in this team.</div>
                        ) : (
                          <div className="cc-table-wrap">
                            <table className="cc-table">
                              <thead>
                                <tr>
                                  <th>Member</th>
                                  <th>Team Position</th>
                                  <th>Working Role</th>
                                  <th>Attendance</th>
                                  <th>Work Mode</th>
                                </tr>
                              </thead>
                              <tbody>
                                {members.map((m) => {
                                  const isLeader = m.rollNumber.toUpperCase() === leaderUpper;
                                  const workRoleLabel = isTeamPositionLabel(m.role) ? '' : (m.role || '').trim();
                                  return (
                                    <tr
                                      key={`${team.id}-${m.rollNumber}`}
                                      className="cc-row-click"
                                      onClick={() => setSelectedOpsRoll(m.rollNumber)}
                                    >
                                      <td>
                                        <strong style={{ display: 'block' }}>{m.name}</strong>
                                        <span className="cc-meta-line cc-tabular">{m.rollNumber}</span>
                                      </td>
                                      <td>
                                        <span className={isLeader ? 'cc-state cc-state-gold' : 'cc-state cc-state-neutral'}>
                                          {isLeader ? 'Team Leader' : 'Team Member'}
                                        </span>
                                      </td>
                                      <td>{workRoleLabel || <span className="cc-meta-line">Unassigned</span>}</td>
                                      <td onClick={(e) => e.stopPropagation()}>
                                        <select
                                          aria-label={`Team attendance for ${m.name}`}
                                          className="cc-select"
                                          style={{ width: 108, height: 28, fontSize: 12 }}
                                          value={m.attendance?.status === 'present' ? 'present' : 'absent'}
                                          onChange={(e) =>
                                            void handleSetMemberAttendance(m.rollNumber, e.target.value as 'present' | 'absent')
                                          }
                                        >
                                          <option value="present">Present</option>
                                          <option value="absent">Absent</option>
                                        </select>
                                      </td>
                                      <td style={{ textTransform: 'capitalize' }}>
                                        {m.workMode === 'both' ? 'Team & Solo' : m.workMode}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    ))
                  )}

                  {unassignedMembers.length > 0 && (
                    <div
                      style={{
                        border: '1px solid var(--cc-border)',
                        borderRadius: 10,
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          flexWrap: 'wrap',
                          padding: '10px 14px',
                          borderBottom: '1px solid var(--cc-border)',
                          background: 'var(--cc-surface-2, rgba(255,255,255,0.02))',
                        }}
                      >
                        <strong style={{ fontSize: 13.5 }}>Unassigned / Solo Members ({unassignedMembers.length})</strong>
                        <span className="cc-state cc-state-neutral">
                          {unassignedMembers.filter((m) => m.attendance?.status === 'present').length}/{unassignedMembers.length} Present
                        </span>
                      </div>
                      <div className="cc-table-wrap">
                        <table className="cc-table">
                          <thead>
                            <tr>
                              <th>Member</th>
                              <th>Working Role</th>
                              <th>Attendance</th>
                              <th>Work Mode</th>
                            </tr>
                          </thead>
                          <tbody>
                            {unassignedMembers.map((m) => {
                              const workRoleLabel = isTeamPositionLabel(m.role) ? '' : (m.role || '').trim();
                              return (
                                <tr
                                  key={`unassigned-${m.rollNumber}`}
                                  className="cc-row-click"
                                  onClick={() => setSelectedOpsRoll(m.rollNumber)}
                                >
                                  <td>
                                    <strong style={{ display: 'block' }}>{m.name}</strong>
                                    <span className="cc-meta-line cc-tabular">{m.rollNumber}</span>
                                  </td>
                                  <td>{workRoleLabel || <span className="cc-meta-line">Unassigned</span>}</td>
                                  <td onClick={(e) => e.stopPropagation()}>
                                    <select
                                      aria-label={`Unassigned attendance for ${m.name}`}
                                      className="cc-select"
                                      style={{ width: 108, height: 28, fontSize: 12 }}
                                      value={m.attendance?.status === 'present' ? 'present' : 'absent'}
                                      onChange={(e) =>
                                        void handleSetMemberAttendance(m.rollNumber, e.target.value as 'present' | 'absent')
                                      }
                                    >
                                      <option value="present">Present</option>
                                      <option value="absent">Absent</option>
                                    </select>
                                  </td>
                                  <td style={{ textTransform: 'capitalize' }}>
                                    {m.workMode === 'both' ? 'Team & Solo' : m.workMode}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        )}
      </div>
      )}

      {workspaceTab === 'roles' && (
      <div className="cc-panel" style={{ marginBottom: 18 }}>
        <div className="cc-panel-head" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2 className="cc-panel-title">Working Roles &amp; Member Assignments</h2>
            <span className="cc-state cc-state-neutral">
              {workRoles.length} roles
            </span>
          </div>
          <form onSubmit={(e) => void handleAddCustomWorkRole(e)} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <input
              type="text"
              className="cc-input"
              style={{ width: 205, height: 30, fontSize: 12 }}
              placeholder="New working role (e.g. FSD, AI Engineer)"
              value={newWorkRoleName}
              onChange={(e) => setNewWorkRoleName(e.target.value)}
              aria-label="New working role name"
            />
            <button type="submit" className="cc-btn cc-btn-sm cc-btn-primary" disabled={!newWorkRoleName.trim()}>
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Role</span>
            </button>
          </form>
        </div>
        <div
          style={{
            padding: '10px 16px',
            borderBottom: '1px solid var(--cc-border)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            alignItems: 'center',
          }}
        >
          <span className="cc-meta-line" style={{ fontWeight: 600 }}>Working Roles:</span>
          {workRoles.map((wr) =>
            editingWorkRole === wr ? (
              <span key={wr} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <input
                  type="text"
                  className="cc-input"
                  style={{ width: 150, height: 26, fontSize: 12, padding: '2px 8px' }}
                  value={editingWorkRoleDraft}
                  onChange={(e) => setEditingWorkRoleDraft(e.target.value)}
                  aria-label={`Edit working role ${wr}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleRenameWorkRole(wr);
                    } else if (e.key === 'Escape') {
                      setEditingWorkRole(null);
                      setEditingWorkRoleDraft('');
                    }
                  }}
                />
                <button
                  type="button"
                  className="cc-btn cc-btn-sm cc-btn-primary"
                  style={{ height: 26, padding: '0 8px', fontSize: 11 }}
                  onClick={() => void handleRenameWorkRole(wr)}
                >
                  Save
                </button>
                <button
                  type="button"
                  className="cc-btn cc-btn-sm"
                  style={{ height: 26, padding: '0 8px', fontSize: 11 }}
                  onClick={() => {
                    setEditingWorkRole(null);
                    setEditingWorkRoleDraft('');
                  }}
                >
                  Cancel
                </button>
              </span>
            ) : (
              <span
                key={wr}
                className="cc-state cc-state-neutral"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, paddingRight: 6 }}
              >
                <span>{wr}</span>
                <button
                  type="button"
                  title={`Edit working role ${wr}`}
                  aria-label={`Edit working role ${wr}`}
                  style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', display: 'inline-flex', padding: 1 }}
                  onClick={() => {
                    setEditingWorkRole(wr);
                    setEditingWorkRoleDraft(wr);
                  }}
                >
                  <Pencil className="w-3 h-3" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  title={`Remove working role ${wr}`}
                  aria-label={`Remove working role ${wr}`}
                  style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 700, lineHeight: 1, padding: '0 2px' }}
                  onClick={() => void handleDeleteWorkRole(wr)}
                >
                  ×
                </button>
              </span>
            ),
          )}
        </div>
        <div className="cc-table-wrap">
          <table className="cc-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Roll / ID</th>
                <th>Working Role</th>
                <th>Work Mode</th>
                <th>Active Project</th>
              </tr>
            </thead>
            <tbody>
              {opsMembers.map((m) => {
                const rawRole = (m.role || '').trim();
                const currentWorkRole = isTeamPositionLabel(rawRole) ? '' : rawRole;
                const roleOptions = currentWorkRole && !workRoles.includes(currentWorkRole)
                  ? [currentWorkRole, ...workRoles]
                  : workRoles;
                return (
                <tr
                  key={m.rollNumber}
                  className="cc-row-click"
                  onClick={() => setSelectedOpsRoll(m.rollNumber)}
                >
                  <td>
                    <strong style={{ display: 'block' }}>{m.name}</strong>
                    <span className="cc-meta-line">{m.department}</span>
                  </td>
                  <td className="cc-tabular">{m.rollNumber}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <select
                      aria-label={`Working role for ${m.name}`}
                      className="cc-select"
                      style={{ width: 185, height: 28, fontSize: 12 }}
                      value={currentWorkRole || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val) void patchMemberOps(m.rollNumber, { workRole: val });
                      }}
                    >
                      <option value="">Select Working Role...</option>
                      {roleOptions.map((wr) => (
                        <option key={wr} value={wr}>
                          {wr}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <select
                      aria-label={`Work mode for ${m.name}`}
                      className="cc-select"
                      style={{ width: 112, height: 28, fontSize: 12 }}
                      value={m.workMode}
                      onChange={(e) => void patchMemberOps(m.rollNumber, { workMode: e.target.value as 'team' | 'solo' | 'both' })}
                    >
                      <option value="team">Team</option>
                      <option value="solo">Solo</option>
                      <option value="both">Team &amp; Solo</option>
                    </select>
                  </td>
                  <td>{m.currentProject || 'Unassigned'}</td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {workspaceTab === 'progress' && (
      <>
      <div className="cc-panel" style={{ marginBottom: 18 }}>
        <div className="cc-panel-head">
          <h2 className="cc-panel-title">Team Progress &amp; Active Work Tracker</h2>
          <span className="cc-state cc-state-blue">{opsTeams.length} Teams</span>
        </div>
        <div className="cc-panel-body">
          {opsTeams.length === 0 ? (
            <div className="cc-empty"><strong>No teams configured yet</strong></div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
              {opsTeams.map((t) => {
                const latestReport = opsReports.find(
                  (r) => r.teamId === t.id || r.teamName.toLowerCase() === t.name.toLowerCase(),
                );
                const pct = latestReport ? latestReport.progressPercent : 0;
                const leaderMember = opsMembers.find((m) => m.rollNumber === t.leaderRollNumber);
                return (
                  <button
                    key={t.id}
                    type="button"
                    className="cc-thread-item cc-clickable-card"
                    style={{ marginBottom: 0, textAlign: 'left', width: '100%' }}
                    onClick={() => setSelectedTeamId(t.id)}
                  >
                    <div className="cc-thread-item-head">
                      <strong style={{ color: 'var(--cc-text)', fontSize: 14 }}>{t.name}</strong>
                      <span className={t.projectName ? 'cc-state cc-state-blue' : 'cc-state cc-state-green'}>
                        {t.projectName ? `Working on: ${t.projectName}` : 'Free / Available'}
                      </span>
                    </div>
                    <div className="cc-meta-line" style={{ marginBottom: 8 }}>
                      Lead: <strong>{leaderMember ? `${leaderMember.name} (${t.leaderRollNumber})` : t.leaderRollNumber}</strong> ·{' '}
                      {t.memberRollNumbers.length} members · <span style={{ color: 'var(--cc-gold)', fontWeight: 600 }}>Click to inspect</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                      <span style={{ color: 'var(--cc-text-secondary)' }}>
                        {latestReport ? `Latest (${latestReport.date}): ${latestReport.summary}` : 'No daily progress report submitted yet'}
                      </span>
                      <strong className="cc-tabular" style={{ marginLeft: 8 }}>{pct}%</strong>
                    </div>
                    <div className="cc-progress">
                      <div className="cc-progress-bar" style={{ width: `${pct}%` }} />
                    </div>
                    {latestReport?.blockers && (
                      <div className="cc-meta-line" style={{ color: 'var(--cc-amber)', marginTop: 6 }}>
                        Blockers: {latestReport.blockers}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {opsReports.length > 0 && (
        <div className="cc-panel" style={{ marginBottom: 18 }}>
          <div className="cc-panel-head">
            <h2 className="cc-panel-title">Daily Team Project Reports ({opsReports.length})</h2>
          </div>
          <div className="cc-panel-body">
            {opsReports.map((r) => (
              <button
                key={r.id}
                type="button"
                className="cc-thread-item cc-clickable-card"
                style={{ textAlign: 'left', width: '100%' }}
                onClick={() => setSelectedReportId(r.id)}
              >
                <div className="cc-thread-item-head">
                  <strong style={{ color: 'var(--cc-text)' }}>{r.teamName} · {r.projectName}</strong>
                  <span className="cc-state cc-state-blue">{r.date} · {r.progressPercent}%</span>
                </div>
                <p style={{ margin: '4px 0', color: 'var(--cc-text-secondary)' }}>{r.summary}</p>
                {r.blockers && <div className="cc-meta-line" style={{ color: 'var(--cc-amber)' }}>Blockers: {r.blockers}</div>}
                <div className="cc-meta-line">Submitted by {r.submittedByName} ({r.submittedByRoll}) · Click to inspect</div>
              </button>
            ))}
          </div>
        </div>
      )}
      </>
      )}

      {workspaceTab === 'tasks' && (
      <>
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
                    <strong>{tasks.length === 0 ? 'No sprint tasks assigned yet' : 'No tasks match the current filter.'}</strong>
                    <span style={{ display: 'block', marginBottom: 10 }}>
                      Create a task to assign deliverables and track progress with your crew.
                    </span>
                    <button type="button" className="cc-btn cc-btn-primary cc-btn-sm" onClick={() => setModalOpen(true)}>
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>New Task</span>
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              filteredTasks.map((t) => {
                const st = taskStatusMeta(t.status);
                return (
                  <tr
                    key={t.id}
                    className="cc-row-click"
                    onClick={() => {
                      setSelectedTask(t);
                      setTaskFeedback('');
                    }}
                  >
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
                    <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          type="button"
                          className="cc-btn cc-btn-sm"
                          onClick={() => {
                            setSelectedTask(t);
                            setTaskFeedback('');
                          }}
                        >
                          Inspect
                        </button>
                        <button
                          type="button"
                          className="cc-btn cc-btn-sm"
                          onClick={() => void cycleStatus(t.id)}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Next Stage</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      </>
      )}

      {selectedTask && (
        <CcDrawer
          open={true}
          title={`${selectedTask.id} · ${selectedTask.title}`}
          subtitle={`${selectedTask.track} · Owner: ${selectedTask.assignee}`}
          onClose={() => setSelectedTask(null)}
        >
          <div style={{ display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <CcStatusBadge status={selectedTask.status} label={taskStatusMeta(selectedTask.status).label} />
              <span className="cc-state cc-state-blue">Priority: {selectedTask.priority}</span>
              <span className="cc-state cc-state-neutral">Due: {selectedTask.dueDate}</span>
            </div>

            {selectedTask.description && (
              <div>
                <strong style={{ display: 'block', fontSize: 12.5, marginBottom: 4 }}>Description</strong>
                <p style={{ margin: 0, color: 'var(--cc-text-secondary)' }}>{selectedTask.description}</p>
              </div>
            )}

            <div className="cc-panel" style={{ padding: 12 }}>
              <strong style={{ display: 'block', fontSize: 12.5, marginBottom: 6 }}>Submitted Deliverable</strong>
              {selectedTask.deliverableUrl ? (
                <a href={selectedTask.deliverableUrl} target="_blank" rel="noreferrer" style={{ wordBreak: 'break-all' }}>
                  {selectedTask.deliverableUrl}
                </a>
              ) : (
                <span className="cc-meta-line">No deliverable URL submitted yet.</span>
              )}
              {selectedTask.deliverableNotes && (
                <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--cc-text-secondary)' }}>
                  {selectedTask.deliverableNotes}
                </p>
              )}
            </div>

            <div>
              <strong style={{ display: 'block', fontSize: 12.5, marginBottom: 6 }}>
                Feedback &amp; Activity ({selectedTask.comments?.length || 0})
              </strong>
              {(selectedTask.comments || []).length === 0 ? (
                <span className="cc-meta-line">No comments or admin feedback yet.</span>
              ) : (
                <div style={{ display: 'grid', gap: 8 }}>
                  {(selectedTask.comments || []).map((c, idx) => (
                    <div key={c.id || idx} className="cc-thread-item" style={{ marginBottom: 0 }}>
                      <div className="cc-thread-item-head">
                        <strong>{c.author || 'Admin'}</strong>
                        <span>{c.created_at ? new Date(c.created_at).toLocaleDateString() : 'Recent'}</span>
                      </div>
                      <p style={{ margin: 0, fontSize: 13 }}>{c.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const comment = taskFeedback.trim();
                if (!comment) return;
                const numericId = selectedTask.id.replace(/^TSK-/i, '');
                if (/^\d+$/.test(numericId)) {
                  await ccFetch(`/api/rvit/cc/tasks/${numericId}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ comment }),
                  });
                }
                const nextComment = { id: Date.now(), author: 'Admin Command Center', body: comment, created_at: new Date().toISOString() };
                setTasks((prev) =>
                  prev.map((t) => (t.id === selectedTask.id ? { ...t, comments: [...(t.comments || []), nextComment] } : t)),
                );
                setSelectedTask((prev) => (prev ? { ...prev, comments: [...(prev.comments || []), nextComment] } : null));
                setTaskFeedback('');
                onNotify('Feedback posted to task.', 'success');
              }}
              style={{ display: 'grid', gap: 8 }}
            >
              <label htmlFor="ws-task-feedback" style={{ fontSize: 12.5, fontWeight: 600 }}>
                Post Admin Feedback
              </label>
              <textarea
                id="ws-task-feedback"
                className="cc-textarea"
                rows={3}
                placeholder="Share review feedback or approval notes..."
                value={taskFeedback}
                onChange={(e) => setTaskFeedback(e.target.value)}
              />
              <button type="submit" className="cc-btn cc-btn-primary">
                Send Feedback
              </button>
            </form>
          </div>
        </CcDrawer>
      )}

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

      {selectedTeamId && (() => {
        const team = opsTeams.find((item) => item.id === selectedTeamId);
        if (!team) return null;
        const teamLead = opsMembers.find((m) => m.rollNumber === team.leaderRollNumber);
        const teamMemberList = team.memberRollNumbers.map(
          (roll) => opsMembers.find((m) => m.rollNumber === roll) || {
            id: roll,
            name: roll,
            rollNumber: roll,
            department: 'RVITians',
            accessRole: 'member' as const,
            workMode: 'team' as const,
            currentProject: team.projectName || 'Unassigned',
            attendance: { status: 'absent' as const },
          },
        );
        const teamReports = opsReports.filter(
          (r) => r.teamId === team.id || r.teamName.toLowerCase() === team.name.toLowerCase(),
        );
        const latestPct = teamReports[0]?.progressPercent ?? 0;

        return (
          <CcDrawer
            open={true}
            title={team.name}
            subtitle={team.projectName ? `Assigned Project: ${team.projectName}` : 'Status: Free / Available'}
            onClose={() => {
              setQuickAllocOpen(false);
              setSelectedTeamId(null);
            }}
          >
            <div className="cc-drawer-section">
              <h3>Team Overview</h3>
              <div className="cc-kv-grid">
                <div className="cc-kv">
                  <span>Team Name</span>
                  <strong>{team.name}</strong>
                </div>
                <div className="cc-kv">
                  <span>Allocation</span>
                  <strong>{team.projectName || 'Free / Unassigned'}</strong>
                </div>
                <div className="cc-kv">
                  <span>Team Leader</span>
                  <strong>{teamLead ? `${teamLead.name} (${team.leaderRollNumber})` : team.leaderRollNumber}</strong>
                </div>
                <div className="cc-kv">
                  <span>Roster Count</span>
                  <strong>{teamMemberList.length} members</strong>
                </div>
              </div>
              <div style={{ marginTop: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                  <span className="cc-meta-line">Reported Progress</span>
                  <strong className="cc-tabular">{latestPct}%</strong>
                </div>
                <div className="cc-progress">
                  <div className="cc-progress-bar" style={{ width: `${latestPct}%` }} />
                </div>
              </div>
              <div style={{ position: 'relative', marginTop: 12 }}>
                <div className="cc-actions-row">
                  <button
                    type="button"
                    className="cc-btn cc-btn-sm cc-btn-primary"
                    aria-expanded={quickAllocOpen}
                    onClick={() => setQuickAllocOpen((prev) => !prev)}
                  >
                    <FolderKanban className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Allocate / Change Project</span>
                  </button>
                </div>

                {quickAllocOpen && (
                  <div
                    role="region"
                    aria-label="Allocate Active Project"
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 8px)',
                      left: 0,
                      right: 0,
                      zIndex: 25,
                      background: 'var(--cc-surface)',
                      border: '1px solid var(--cc-gold-border)',
                      borderRadius: 10,
                      boxShadow: 'var(--cc-shadow-pop)',
                      overflow: 'hidden',
                    }}
                  >
                    <div className="cc-popover-head" style={{ background: 'var(--cc-panel-head-bg)' }}>
                      <span>Active Projects ({opsProjects.length})</span>
                      <button
                        type="button"
                        className="cc-btn cc-btn-sm"
                        onClick={() => setQuickAllocOpen(false)}
                      >
                        Close
                      </button>
                    </div>

                    <div style={{ maxHeight: 220, overflowY: 'auto' }}>
                      {team.projectName && (
                        <button
                          type="button"
                          className="cc-popover-item"
                          disabled={quickAllocBusy}
                          onClick={async () => {
                            setQuickAllocBusy(true);
                            const ok = await allocateProjectToTeam(team.id, '');
                            setQuickAllocBusy(false);
                            if (ok) setQuickAllocOpen(false);
                          }}
                        >
                          <strong style={{ color: 'var(--cc-green)' }}>Release Team (Mark Free / Available)</strong>
                          <span>Clear current assignment from {team.name}</span>
                        </button>
                      )}

                      {opsProjects.length === 0 ? (
                        <div className="cc-empty" style={{ padding: '18px 14px' }}>
                          <strong>No active projects found</strong>
                          Create a new project below to get started.
                        </div>
                      ) : (
                        opsProjects.map((proj) => {
                          const isCurrent = team.projectName === proj.title;
                          return (
                            <button
                              key={proj.id}
                              type="button"
                              className="cc-popover-item"
                              disabled={quickAllocBusy}
                              onClick={async () => {
                                setQuickAllocBusy(true);
                                const ok = await allocateProjectToTeam(team.id, proj.title);
                                setQuickAllocBusy(false);
                                if (ok) setQuickAllocOpen(false);
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                                <strong>{proj.title}</strong>
                                {isCurrent && <span className="cc-state cc-state-gold">Current</span>}
                              </div>
                              <span>
                                {[proj.projectCode, proj.clientName, proj.status?.replace(/_/g, ' ')].filter(Boolean).join(' · ') || 'Active Project'}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>

                    <div
                      style={{
                        padding: '10px 12px',
                        borderTop: '1px solid var(--cc-border)',
                        background: 'var(--cc-surface-subtle)',
                      }}
                    >
                      <button
                        type="button"
                        className="cc-btn cc-btn-gold"
                        style={{ width: '100%' }}
                        onClick={() => {
                          setQuickAllocOpen(false);
                          setSelectedTeamId(null);
                          onNavigateView('active_projects');
                        }}
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>New Project</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="cc-drawer-section">
              <h3>Squad Members ({teamMemberList.length})</h3>
              <div style={{ display: 'grid', gap: 8 }}>
                {teamMemberList.map((member) => {
                  const isLead = member.rollNumber === team.leaderRollNumber;
                  return (
                    <button
                      key={member.rollNumber}
                      type="button"
                      className="cc-thread-item cc-clickable-card"
                      style={{ marginBottom: 0, textAlign: 'left', width: '100%' }}
                      onClick={() => {
                        setSelectedTeamId(null);
                        setSelectedOpsRoll(member.rollNumber);
                      }}
                    >
                      <div className="cc-thread-item-head">
                        <strong style={{ color: 'var(--cc-text)', fontSize: 13 }}>
                          {member.name} {isLead ? '· Team Leader' : ''}
                        </strong>
                        <span className={member.attendance?.status === 'present' ? 'cc-state cc-state-green' : 'cc-state cc-state-red'}>
                          {member.attendance?.status === 'present' ? 'Present' : 'Absent'}
                        </span>
                      </div>
                      <span className="cc-meta-line">
                        {member.rollNumber} · {member.role || 'Team Member'} · {member.department} · {member.workMode === 'solo' ? 'Solo' : member.workMode === 'both' ? 'Team & Solo' : 'Team'} Mode
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="cc-drawer-section">
              <h3>Daily Progress Reports ({teamReports.length})</h3>
              {teamReports.length === 0 ? (
                <p className="cc-meta-line">No daily progress reports submitted by this team yet.</p>
              ) : (
                teamReports.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className="cc-thread-item cc-clickable-card"
                    style={{ textAlign: 'left', width: '100%' }}
                    onClick={() => {
                      setSelectedTeamId(null);
                      setSelectedReportId(r.id);
                    }}
                  >
                    <div className="cc-thread-item-head">
                      <strong style={{ color: 'var(--cc-text)' }}>{r.projectName || team.name}</strong>
                      <span className="cc-state cc-state-blue">{r.date} · {r.progressPercent}%</span>
                    </div>
                    <p style={{ margin: '4px 0', color: 'var(--cc-text-secondary)', fontSize: 13 }}>{r.summary}</p>
                    <span className="cc-meta-line">Submitted by {r.submittedByName} ({r.submittedByRoll})</span>
                  </button>
                ))
              )}
            </div>
          </CcDrawer>
        );
      })()}

      {selectedReportId && (() => {
        const rep = opsReports.find((r) => r.id === selectedReportId);
        if (!rep) return null;
        const linkedTeam = opsTeams.find(
          (t) => t.id === rep.teamId || t.name.toLowerCase() === rep.teamName.toLowerCase(),
        );
        return (
          <CcDrawer
            open={true}
            title={`${rep.teamName} · Daily Report`}
            subtitle={`${rep.date} · Submitted by ${rep.submittedByName}`}
            onClose={() => setSelectedReportId(null)}
          >
            <div className="cc-drawer-section">
              <h3>Report Details</h3>
              <div className="cc-kv-grid">
                <div className="cc-kv">
                  <span>Team</span>
                  <strong>{rep.teamName}</strong>
                </div>
                <div className="cc-kv">
                  <span>Project</span>
                  <strong>{rep.projectName || 'General Sprint'}</strong>
                </div>
                <div className="cc-kv">
                  <span>Submitted By</span>
                  <strong>{rep.submittedByName} ({rep.submittedByRoll})</strong>
                </div>
                <div className="cc-kv">
                  <span>Reported Progress</span>
                  <strong>{rep.progressPercent}%</strong>
                </div>
              </div>
              <div style={{ marginTop: 12 }}>
                <div className="cc-progress">
                  <div className="cc-progress-bar" style={{ width: `${rep.progressPercent}%` }} />
                </div>
              </div>
            </div>
            <div className="cc-drawer-section">
              <h3>Summary</h3>
              <p style={{ margin: 0, color: 'var(--cc-text-secondary)', lineHeight: 1.5 }}>{rep.summary}</p>
            </div>
            <div className="cc-drawer-section">
              <h3>Blockers</h3>
              <p style={{ margin: 0, color: rep.blockers ? 'var(--cc-amber)' : 'var(--cc-text-muted)' }}>
                {rep.blockers || 'No blockers reported.'}
              </p>
            </div>
            {linkedTeam && (
              <div className="cc-drawer-section">
                <button
                  type="button"
                  className="cc-btn cc-btn-primary cc-btn-sm"
                  onClick={() => {
                    setSelectedReportId(null);
                    setSelectedTeamId(linkedTeam.id);
                  }}
                >
                  Open {linkedTeam.name} Squad Details
                </button>
              </div>
            )}
          </CcDrawer>
        );
      })()}

      {selectedOpsRoll && (() => {
        const emp = opsMembers.find((m) => m.rollNumber === selectedOpsRoll);
        if (!emp) return null;
        const memberTeams = opsTeams.filter(
          (t) =>
            t.leaderRollNumber === emp.rollNumber ||
            t.memberRollNumbers.includes(emp.rollNumber),
        );
        return (
          <CcDrawer
            open={true}
            title={emp.name}
            subtitle={`${emp.rollNumber} · ${emp.department}`}
            onClose={() => setSelectedOpsRoll(null)}
          >
            <div className="cc-drawer-section">
              <h3>Member Workspace Snapshot</h3>
              <div className="cc-kv-grid">
                <div className="cc-kv">
                  <span>Roll / ID</span>
                  <strong>{emp.rollNumber}</strong>
                </div>
                <div className="cc-kv">
                  <span>Today&apos;s Attendance ({opsDate})</span>
                  <strong>{emp.attendance?.status === 'present' ? 'Present' : 'Absent'}</strong>
                </div>
                <div className="cc-kv">
                  <span>Work Role</span>
                  <select
                    aria-label={`Drawer work role for ${emp.name}`}
                    className="cc-select"
                    style={{ height: 30, fontSize: 12.5, marginTop: 4 }}
                    value={isTeamPositionLabel(emp.role) ? '' : (emp.role || '').trim()}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val) void patchMemberOps(emp.rollNumber, { workRole: val });
                    }}
                  >
                    <option value="">Select Work Role...</option>
                    {(!isTeamPositionLabel(emp.role) && (emp.role || '').trim() && !workRoles.includes((emp.role || '').trim())
                      ? [(emp.role || '').trim(), ...workRoles]
                      : workRoles
                    ).map((wr) => (
                      <option key={wr} value={wr}>
                        {wr}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="cc-kv">
                  <span>Access Role</span>
                  <strong style={{ textTransform: 'capitalize' }}>{emp.accessRole.replace('_', ' ')}</strong>
                </div>
                <div className="cc-kv">
                  <span>Work Mode</span>
                  <strong style={{ textTransform: 'capitalize' }}>
                    {emp.workMode === 'both' ? 'Team & Solo' : emp.workMode}
                  </strong>
                </div>
                <div className="cc-kv">
                  <span>Active Project</span>
                  <strong>{emp.currentProject || 'Unassigned'}</strong>
                </div>
              </div>
            </div>

            <div className="cc-drawer-section">
              <h3>Solo Project Allocation ({(emp.soloProjects || []).length})</h3>
              {(emp.soloProjects || []).length > 0 && (
                <div className="cc-actions-row" style={{ marginBottom: 8, flexWrap: 'wrap' }}>
                  {(emp.soloProjects || []).map((sp) => (
                    <span key={sp} className="cc-state cc-state-blue" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      {sp}
                      <button
                        type="button"
                        aria-label={`Remove solo project ${sp}`}
                        style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 700 }}
                        onClick={() =>
                          void patchMemberOps(emp.rollNumber, {
                            soloProjects: (emp.soloProjects || []).filter((x) => x !== sp),
                          })
                        }
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <select
                  className="cc-select"
                  style={{ flex: 1, minWidth: 180 }}
                  defaultValue=""
                  aria-label="Add solo project to member"
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) return;
                    e.target.value = '';
                    void allocateSoloProjectToMember(emp.rollNumber, val);
                  }}
                >
                  <option value="">+ Allocate a solo project...</option>
                  {opsProjects.map((p) => (
                    <option key={p.id} value={p.title}>
                      {p.title}{p.clientName ? ` (${p.clientName})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="cc-drawer-section">
              <h3>Assigned Teams ({memberTeams.length})</h3>
              {memberTeams.length === 0 ? (
                <p className="cc-meta-line">Not currently grouped into a team.</p>
              ) : (
                <div className="cc-actions-row">
                  {memberTeams.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className="cc-btn cc-btn-sm"
                      onClick={() => {
                        setSelectedOpsRoll(null);
                        setSelectedTeamId(t.id);
                      }}
                    >
                      <Users className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="cc-drawer-section">
              <div className="cc-actions-row">
                <button
                  type="button"
                  className="cc-btn cc-btn-sm cc-btn-primary"
                  onClick={async () => {
                    const res = await ccFetch<{ members?: TeamMember[] }>('/api/rvit/cc/team-members');
                    if (res.ok && Array.isArray(res.data.members)) {
                      const full = res.data.members.find(
                        (m) => m.rollNumber.toUpperCase() === emp.rollNumber.toUpperCase(),
                      );
                      if (full) {
                        setSelectedOpsRoll(null);
                        setEditingOpsMember(full);
                      } else {
                        onNotify('Could not load full member profile.', 'error');
                      }
                    } else {
                      onNotify('Failed to fetch member data.', 'error');
                    }
                  }}
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Edit Member</span>
                </button>
                <button
                  type="button"
                  className="cc-btn cc-btn-sm cc-btn-primary"
                  onClick={() => {
                    setSelectedOpsRoll(null);
                    onNavigateView('team_directory');
                  }}
                >
                  Open Full Team Directory
                </button>
              </div>
            </div>
          </CcDrawer>
        );
      })()}
      {/* Edit Member Modal — Team Workspace */}
      <EditTeamMemberModal
        member={editingOpsMember}
        busy={editOpsBusy}
        onClose={() => setEditingOpsMember(null)}
        onSave={handleSaveOpsProfile}
      />
    </div>
  );
}

// ============================================================================
// 3. Team Communication
// ============================================================================
export function TeamCommunicationView({ onNotify, onNavigateView, userRole }: CcSharedViewProps) {
  const canPostAnnouncements = !userRole || userRole === 'super_admin' || userRole === 'admin';
  const [channels, setChannels] = useState<CommChannel[]>(() => [
    INITIAL_CHANNELS[0],
    ...(canPostAnnouncements
      ? [{ id: 'admins-only', name: 'admins-only', topic: 'Private channel for Super Admin & Admins', unread: 0 }]
      : []),
    ...INITIAL_CHANNELS.slice(1),
  ]);
  const [activeChannelId, setActiveChannelId] = useState<string>('announcements');
  const [messages, setMessages] = useState<CommMessage[]>(INITIAL_MESSAGES);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    let active = true;
    void ccFetch<{
      announcements?: Array<{
        id: number | string;
        title?: string;
        body: string;
        author?: string;
        author_name?: string;
        created_by_name?: string;
        published_at?: string;
        created_at?: string;
      }>;
    }>('/api/rvit/cc/announcements').then((res) => {
      if (!active || !res.ok || !Array.isArray(res.data.announcements) || res.data.announcements.length === 0) return;
      const synced: CommMessage[] = res.data.announcements.map((a) => {
        const rawDate = a.published_at || a.created_at;
        const parsed = rawDate ? new Date(rawDate.replace(' ', 'T')) : null;
        return {
          id: `ann-${a.id}`,
          channelId: 'announcements',
          author: a.created_by_name || a.author_name || a.author || 'Command Center Admin',
          role: 'Leadership Broadcast',
          body: a.title && a.title !== 'Team Announcement' ? `${a.title}: ${a.body}` : a.body,
          timestamp: parsed && !Number.isNaN(parsed.getTime()) ? parsed.toLocaleDateString() : 'Recent',
          pinned: true,
        };
      });
      setMessages((prev) => [
        ...synced,
        ...prev.filter((m) => m.channelId !== 'announcements'),
      ]);
    });
    void ccFetch<{
      messages?: CommMessage[];
    }>('/api/rvit/cc/channels').then((res) => {
      if (!active || !res.ok || !Array.isArray(res.data.messages) || res.data.messages.length === 0) return;
      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        const extra = res.data.messages!.filter((m) => !seen.has(m.id));
        return [...prev, ...extra];
      });
    });
    return () => { active = false; };
  }, []);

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

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const res =
      activeChannel.id === 'announcements'
        ? await ccFetch<{ id?: number | string }>('/api/rvit/cc/announcements', {
            method: 'POST',
            body: JSON.stringify({
              title: 'Team Announcement',
              body: text,
              priority: 'normal',
            }),
          })
        : await ccFetch<{ message?: CommMessage }>('/api/rvit/cc/channels', {
            method: 'POST',
            body: JSON.stringify({
              channelId: activeChannel.id,
              body: text,
            }),
          });
    if (!res.ok) {
      onNotify(res.data?.error || `Failed to post to #${activeChannel.name}.`, 'error');
      return;
    }
    const createdMsg: CommMessage =
      activeChannel.id !== 'announcements' && 'message' in res.data && res.data.message
        ? {
            ...res.data.message,
            timestamp: res.data.message.timestamp
              ? new Date(res.data.message.timestamp).toLocaleString()
              : 'Just now',
          }
        : {
            id:
              activeChannel.id === 'announcements' && 'id' in res.data && res.data.id
                ? `ann-${res.data.id}`
                : `msg-${Date.now()}`,
            channelId: activeChannel.id,
            author: 'Command Center Admin',
            role: 'Leadership Broadcast',
            body: text,
            timestamp: 'Just now',
            pinned: activeChannel.id === 'announcements',
          };
    setMessages((prev) => [...prev, createdMsg]);
    setDraft('');
    onNotify(`Posted to #${activeChannel.name}.`, 'success');
  }

  async function handleDeleteMessage(msg: CommMessage) {
    if (msg.channelId === 'announcements' && msg.id.startsWith('ann-')) {
      const annId = msg.id.slice(4);
      const res = await ccFetch(`/api/rvit/cc/announcements/${encodeURIComponent(annId)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        onNotify(res.data?.error || 'Failed to delete announcement.', 'error');
        return;
      }
      setMessages((prev) => prev.filter((m) => m.id !== msg.id));
      onNotify('Announcement deleted.', 'success');
      return;
    }
    const res = await ccFetch(`/api/rvit/cc/channels/${encodeURIComponent(msg.id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      onNotify(res.data?.error || 'Failed to delete message.', 'error');
      return;
    }
    setMessages((prev) => prev.filter((m) => m.id !== msg.id));
    onNotify('Message deleted.', 'success');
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
                      {(msg.channelId !== 'announcements' || canPostAnnouncements) && (
                        <button
                          type="button"
                          className="cc-btn cc-btn-sm cc-btn-icon"
                          title="Delete message"
                          aria-label="Delete message"
                          onClick={() => void handleDeleteMessage(msg)}
                          style={{ width: 24, height: 24, padding: 0 }}
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                        </button>
                      )}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5 }}>{msg.body}</p>
                </div>
              ))
            )}
          </div>

          {activeChannel.id === 'announcements' && !canPostAnnouncements ? (
            <div
              style={{
                padding: '12px 16px',
                borderTop: '1px solid var(--cc-border)',
                fontSize: 12.5,
                color: 'var(--cc-text-secondary)',
              }}
            >
              Only Admin and Super Admin can publish announcements.
            </div>
          ) : (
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
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 4. Projects Built by Team (Portfolio Attribution: Team vs Person)
// ============================================================================
export function ProjectsBuiltByTeamView({ onNotify, onRefreshBootstrap, onAuthLost, onNavigateView }: CcSharedViewProps) {
  const [projects, setProjects] = useState<CcPortfolioItem[]>([]);
  const [teamGroups, setTeamGroups] = useState<TeamGroupRecord[]>(INITIAL_TEAM_GROUPS);
  const [roster, setRoster] = useState<TeamMember[]>(RVIT_TEAM_ROSTER);
  const [modeFilter, setModeFilter] = useState<'all' | 'team' | 'individual'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [editingProj, setEditingProj] = useState<CcPortfolioItem | null>(null);
  const [assignType, setAssignType] = useState<'team' | 'individual'>('team');
  const [selectedBuilders, setSelectedBuilders] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [pfRes, opsRes] = await Promise.all([
      ccFetch<{ portfolio?: CcPortfolioItem[] }>('/api/rvit/cc/portfolio'),
      ccFetch<{ teams?: TeamGroupRecord[]; members?: TeamMember[] }>('/api/rvit/cc/team-ops'),
    ]);
    setLoading(false);
    if (pfRes.status === 401 || opsRes.status === 401) {
      onAuthLost();
      return;
    }
    if (pfRes.ok && Array.isArray(pfRes.data.portfolio)) {
      setProjects(pfRes.data.portfolio);
    }
    if (opsRes.ok) {
      if (Array.isArray(opsRes.data.teams) && opsRes.data.teams.length > 0) {
        setTeamGroups(opsRes.data.teams);
      }
      if (Array.isArray(opsRes.data.members) && opsRes.data.members.length > 0) {
        setRoster(opsRes.data.members);
      }
    }
  }, [onAuthLost]);

  useEffect(() => {
    void load();
  }, [load]);

  const rosterByRoll = useMemo(() => {
    const map = new Map<string, TeamMember>();
    roster.forEach((m) => map.set(m.rollNumber.toUpperCase(), m));
    return map;
  }, [roster]);

  const classifiedProjects = useMemo(
    () =>
      projects.map((p) => ({
        project: p,
        builders: classifyPortfolioBuilders(p.teamMembers, teamGroups),
      })),
    [projects, teamGroups],
  );

  const counts = useMemo(() => {
    const teamCount = classifiedProjects.filter((item) => item.builders.mode === 'team').length;
    const individualCount = classifiedProjects.length - teamCount;
    return {
      total: classifiedProjects.length,
      team: teamCount,
      individual: individualCount,
    };
  }, [classifiedProjects]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return classifiedProjects.filter(({ project, builders }) => {
      if (modeFilter !== 'all' && builders.mode !== modeFilter) return false;
      if (!q) return true;
      return (
        project.name.toLowerCase().includes(q) ||
        project.filterGroup.toLowerCase().includes(q) ||
        (project.teamMembers || []).some((m) => m.toLowerCase().includes(q)) ||
        project.stack.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [classifiedProjects, modeFilter, search]);

  function openAssignModal(item: { project: CcPortfolioItem; builders: ReturnType<typeof classifyPortfolioBuilders> }) {
    setEditingProj(item.project);
    setAssignType(item.builders.mode);
    setSelectedBuilders(item.project.teamMembers ? [...item.project.teamMembers] : []);
  }

  function toggleBuilder(name: string) {
    setSelectedBuilders((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name],
    );
  }

  async function saveBuilders(e: FormEvent) {
    e.preventDefault();
    if (!editingProj || saving) return;
    if (selectedBuilders.length === 0) {
      onNotify('Select at least one team or individual builder.', 'error');
      return;
    }
    setSaving(true);
    const res = await ccFetch(`/api/rvit/cc/portfolio/${encodeURIComponent(editingProj.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        ...editingProj,
        teamMembers: selectedBuilders,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to update portfolio project builders.', 'error');
      return;
    }
    setEditingProj(null);
    onNotify('Updated portfolio builder attribution.', 'success');
    await Promise.all([load(), onRefreshBootstrap()]);
  }

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Projects Built by Team</h1>
          <p className="cc-view-sub">
            Shows each delivered Portfolio project and whether it was built by a Team or an Individual engineer. Team Directory stays Unassigned while no active client projects are running.
          </p>
        </div>
        <div className="cc-actions-row">
          <button type="button" className="cc-btn" onClick={() => onNavigateView('team_directory')}>
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Team Directory</span>
          </button>
          <button type="button" className="cc-btn cc-btn-primary" onClick={() => onNavigateView('portfolio')}>
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Portfolio CMS</span>
          </button>
        </div>
      </div>

      <div className="cc-kpi-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', marginBottom: 16 }}>
        <div className="cc-kpi-card">
          <span className="cc-kpi-label">Portfolio Projects</span>
          <span className="cc-kpi-val cc-tabular">{counts.total}</span>
        </div>
        <div className="cc-kpi-card">
          <span className="cc-kpi-label">Built by Teams</span>
          <span className="cc-kpi-val cc-tabular" style={{ color: 'var(--cc-gold)' }}>{counts.team}</span>
        </div>
        <div className="cc-kpi-card">
          <span className="cc-kpi-label">Built by Individuals</span>
          <span className="cc-kpi-val cc-tabular" style={{ color: 'var(--cc-green)' }}>{counts.individual}</span>
        </div>
      </div>

      <div className="cc-toolbar">
        <div className="cc-toolbar-left">
          <div className="cc-search-wrap" style={{ width: 250 }}>
            <Search className="w-3.5 h-3.5 cc-search-icon" aria-hidden="true" />
            <input
              type="search"
              className="cc-search-input"
              placeholder="Search project, team, or person..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="cc-select"
            style={{ width: 175 }}
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value as 'all' | 'team' | 'individual')}
            aria-label="Filter by builder type"
          >
            <option value="all">All Projects</option>
            <option value="team">Built by Team</option>
            <option value="individual">Built by Person</option>
          </select>
        </div>
        <span className="cc-meta-line cc-tabular">
          {visible.length} of {projects.length} projects
        </span>
      </div>

      <div className="cc-panel">
        <div className="cc-table-wrap">
          <table className="cc-table">
            <thead>
              <tr>
                <th>Portfolio Project</th>
                <th>Build Type</th>
                <th>Built By (Team or Person)</th>
                <th>Tech Stack</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading && projects.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <div className="cc-empty">
                      <strong>Loading portfolio attribution...</strong>
                    </div>
                  </td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <div className="cc-empty">
                      <strong>No portfolio projects match your filter.</strong>
                    </div>
                  </td>
                </tr>
              ) : (
                visible.map(({ project, builders }) => (
                  <tr key={project.id}>
                    <td>
                      <strong style={{ display: 'block', fontSize: 13.5 }}>{project.name}</strong>
                      <span className="cc-meta-line">
                        {project.filterGroup} · {project.categoryLabel}
                      </span>
                    </td>
                    <td>
                      <CcStatusBadge
                        status={builders.mode === 'team' ? 'in_sprint' : 'available'}
                        label={builders.mode === 'team' ? 'Team Build' : 'Person / Engineers'}
                      />
                    </td>
                    <td>
                      {builders.teams.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {builders.teams.map((team) => {
                            const memberNames = team.memberRollNumbers
                              .map((r) => rosterByRoll.get(r.toUpperCase())?.name || r)
                              .join(', ');
                            return (
                              <div key={team.id}>
                                <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                                  <Users className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{team.name}</span>
                                </strong>
                                <span className="cc-meta-line" style={{ display: 'block' }}>
                                  {memberNames}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                      {builders.individuals.length > 0 && (
                        <div style={{ marginTop: builders.teams.length > 0 ? 4 : 0 }}>
                          <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                            <UserRound className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{builders.individuals.join(', ')}</span>
                          </strong>
                        </div>
                      )}
                    </td>
                    <td>
                      <span className="cc-meta-line" style={{ color: 'var(--cc-text-secondary)' }}>
                        {project.stack.join(' · ')}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="cc-btn cc-btn-sm"
                        onClick={() => openAssignModal({ project, builders })}
                      >
                        Assign Team / Person
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editingProj && (
        <CcModal
          open={true}
          title="Assign Project Builders"
          subtitle={editingProj.name}
          onClose={() => setEditingProj(null)}
        >
          <form onSubmit={saveBuilders}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              <button
                type="button"
                className={`cc-btn cc-btn-sm ${assignType === 'team' ? 'cc-btn-primary' : ''}`}
                onClick={() => {
                  setAssignType('team');
                  setSelectedBuilders((prev) =>
                    prev.filter((name) => teamGroups.some((t) => t.name === name)),
                  );
                }}
              >
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Built by Team</span>
              </button>
              <button
                type="button"
                className={`cc-btn cc-btn-sm ${assignType === 'individual' ? 'cc-btn-primary' : ''}`}
                onClick={() => {
                  setAssignType('individual');
                  setSelectedBuilders((prev) =>
                    prev.filter((name) => !teamGroups.some((t) => t.name === name)),
                  );
                }}
              >
                <UserRound className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Built by Person(s)</span>
              </button>
            </div>

            {assignType === 'team' ? (
              <div style={{ display: 'grid', gap: 8 }}>
                {teamGroups.map((team) => {
                  const checked = selectedBuilders.includes(team.name);
                  const names = team.memberRollNumbers
                    .map((r) => rosterByRoll.get(r.toUpperCase())?.name || r)
                    .join(', ');
                  return (
                    <label
                      key={team.id}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10,
                        padding: '10px 12px',
                        borderRadius: 8,
                        border: checked ? '1px solid var(--cc-gold-border)' : '1px solid var(--cc-border)',
                        background: checked ? 'var(--cc-gold-soft)' : 'var(--cc-surface-subtle)',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => setSelectedBuilders(checked ? [] : [team.name])}
                        style={{ marginTop: 3, width: 14, height: 14, accentColor: 'var(--cc-gold)' }}
                      />
                      <span>
                        <strong style={{ display: 'block', fontSize: 13 }}>{team.name}</strong>
                        <span className="cc-meta-line">{names}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                  gap: 8,
                  maxHeight: 280,
                  overflowY: 'auto',
                  padding: 4,
                }}
              >
                {roster.map((member) => {
                  const checked = selectedBuilders.includes(member.name);
                  return (
                    <label
                      key={member.id}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 8,
                        padding: '7px 9px',
                        borderRadius: 7,
                        border: checked ? '1px solid var(--cc-gold-border)' : '1px solid var(--cc-border)',
                        background: checked ? 'var(--cc-gold-soft)' : 'var(--cc-surface-subtle)',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleBuilder(member.name)}
                        style={{ marginTop: 3, width: 14, height: 14, accentColor: 'var(--cc-gold)' }}
                      />
                      <span>
                        <strong style={{ display: 'block', fontSize: 12.5 }}>{member.name}</strong>
                        <span className="cc-meta-line">{member.role}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            <div className="cc-modal-foot" style={{ padding: '14px 0 0', marginTop: 10 }}>
              <button type="button" className="cc-btn" onClick={() => setEditingProj(null)}>
                Cancel
              </button>
              <button type="submit" className="cc-btn cc-btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Attribution'}
              </button>
            </div>
          </form>
        </CcModal>
      )}
    </div>
  );
}

// ============================================================================
// 5. CRM Team Management (Add / Remove CRM Access)
// ============================================================================
export function CrmTeamView({ onNotify, onNavigateView }: CcSharedViewProps) {
  const [members, setMembers] = useState<Array<{
    id: string;
    name: string;
    rollNumber: string;
    department: string;
    email?: string;
    phone?: string;
    accessRole: 'super_admin' | 'admin' | 'team_leader' | 'crm' | 'member';
    isCrm?: boolean;
    currentProject: string;
  }>>([]);
  const [loading, setLoading] = useState(true);
  const [busyRoll, setBusyRoll] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await ccFetch<{ members?: typeof members }>('/api/rvit/cc/team-ops');
    setLoading(false);
    if (res.ok && Array.isArray(res.data.members)) {
      setMembers(res.data.members);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const crmMembers = useMemo(
    () => members.filter((m) => Boolean(m.isCrm)),
    [members],
  );
  const eligibleToAddCount = useMemo(
    () =>
      members.filter(
        (m) => !m.isCrm && m.rollNumber.toUpperCase() !== 'RVIT-STAFF-001',
      ).length,
    [members],
  );

  async function removeFromCrm(rollNumber: string, label: string) {
    setBusyRoll(rollNumber);
    const res = await ccFetch<{ members?: typeof members }>('/api/rvit/cc/team-ops/role', {
      method: 'PATCH',
      body: JSON.stringify({ rollNumber, isCrm: false }),
    });
    setBusyRoll(null);
    if (!res.ok) {
      onNotify(res.data.error || 'Failed to update CRM team access.', 'error');
      return;
    }
    if (Array.isArray(res.data.members)) {
      setMembers(res.data.members);
    } else {
      await load();
    }
    onNotify(label, 'success');
  }

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">CRM Team</h1>
          <p className="cc-view-sub">
            Manage CRM team members (access to Contact Inquiries CRM, Project Requests, and Clients &amp; Leads).
          </p>
        </div>
        <div className="cc-actions-row">
          <button type="button" className="cc-btn" onClick={() => onNavigateView('inquiries')}>
            <span>Contact Inquiries CRM</span>
          </button>
          <button
            type="button"
            className="cc-btn cc-btn-primary"
            onClick={() => onNavigateView('team_directory', 'crm-select')}
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add to CRM</span>
          </button>
          <button type="button" className="cc-btn" onClick={() => onNavigateView('clients')}>
            <span>Clients &amp; Leads</span>
          </button>
        </div>
      </div>

      <div className="cc-kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', marginBottom: 16 }}>
        <div className="cc-kpi-card">
          <span className="cc-kpi-label">CRM Team Members</span>
          <span className="cc-kpi-val cc-tabular" style={{ color: 'var(--cc-gold)' }}>{crmMembers.length}</span>
          <span className="cc-kpi-meta">Dedicated CRM role</span>
        </div>
        <div className="cc-kpi-card">
          <span className="cc-kpi-label">Available to Add</span>
          <span className="cc-kpi-val cc-tabular">{eligibleToAddCount}</span>
          <span className="cc-kpi-meta">Select via Team Directory</span>
        </div>
      </div>

      <div className="cc-panel">
        <div className="cc-panel-head">
          <h2 className="cc-panel-title">CRM Team Roster ({crmMembers.length})</h2>
        </div>
        <div className="cc-table-wrap">
          <table className="cc-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Roll / ID</th>
                <th>Department</th>
                <th>Role</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading && members.length === 0 ? (
                <tr>
                  <td colSpan={5} className="cc-empty">Loading CRM team...</td>
                </tr>
              ) : crmMembers.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <div className="cc-empty">
                      <strong>No members assigned to CRM Team yet.</strong>
                      Use the selector above to add people to CRM.
                    </div>
                  </td>
                </tr>
              ) : (
                crmMembers.map((m) => (
                  <tr key={m.rollNumber}>
                    <td>
                      <strong style={{ display: 'block' }}>{m.name}</strong>
                      <span className="cc-meta-line">{m.email || m.phone || 'RVITians Member'}</span>
                    </td>
                    <td className="cc-tabular">{m.rollNumber}</td>
                    <td>{m.department}</td>
                    <td>
                      <span className="cc-state cc-state-neutral" style={{ textTransform: 'capitalize', marginRight: 6 }}>
                        {m.accessRole.replace('_', ' ')}
                      </span>
                      <span className="cc-state cc-state-gold">CRM</span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end' }}>
                        <MemberQuickContactIcons phone={m.phone} name={m.name} />
                        <button
                          type="button"
                          className="cc-btn cc-btn-sm cc-btn-danger"
                          disabled={busyRoll === m.rollNumber}
                          onClick={() =>
                            void removeFromCrm(
                              m.rollNumber,
                              `Removed ${m.name} from CRM Team (main role kept as ${m.accessRole.replace('_', ' ')}).`,
                            )
                          }
                        >
                          Remove from CRM
                        </button>
                      </div>
                    </td>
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
