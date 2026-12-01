import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Bell,
  CheckCircle2,
  Crown,
  ExternalLink,
  FileText,
  FolderKanban,
  Github,
  Globe,
  KeyRound,
  Layers,
  LayoutDashboard,
  Linkedin,
  ListChecks,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  MessageSquare,
  Moon,
  Pencil,
  Plus,
  Save,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Sun,
  UserRound,
  UsersRound,
  X,
} from 'lucide-react';
import { withBasePath } from '../utils/basePath';
import { AuthGateShell, AuthPasswordField, AuthTextField } from '../components/command-center/AuthGateShell';
import type { PortfolioCaseStudy } from '../types/rvitians';
import { classifyPortfolioBuilders, INITIAL_TEAM_GROUPS, RVIT_TEAM_ROSTER } from '../utils/teamRoster';

type CrewSection =
  | 'dashboard'
  | 'projects'
  | 'projects_built'
  | 'tasks'
  | 'directory'
  | 'announcements'
  | 'docs'
  | 'team_ops'
  | 'recruitment'
  | 'profile';

interface TodayAttendance {
  rollNumber: string;
  date: string;
  status: 'present' | 'absent';
  markedAt?: string;
}

interface CrewTeamGroup {
  id: string;
  name: string;
  projectName: string;
  status?: 'available' | 'on_project';
  leaderRollNumber: string;
  memberRollNumbers: string[];
  createdAt?: string;
}

interface DailyProjectReport {
  id: string;
  date: string;
  teamId: string;
  teamName: string;
  projectName: string;
  submittedByRoll: string;
  submittedByName: string;
  summary: string;
  blockers: string;
  progressPercent: number;
  submittedAt: string;
}

interface TeamOpsMember {
  id: string;
  name: string;
  rollNumber: string;
  role: string;
  department: string;
  accessRole: 'super_admin' | 'admin' | 'team_leader' | 'crm' | 'member';
  workMode: 'team' | 'solo' | 'both';
  soloProjects?: string[];
  currentProject: string;
  attendance: TodayAttendance;
}

interface TeamOpsProject {
  id: string;
  projectCode?: string;
  title: string;
  clientName?: string;
  status?: string;
}

interface CrewProfile {
  name: string;
  rollNumber: string;
  year: string;
  branch: string;
  role: string;
  department?: string;
  email: string;
  phone: string;
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
  location: string;
  bio: string;
  skills?: string[];
  availabilityStatus: 'available' | 'busy' | 'partially_available' | 'on_leave';
  currentProject?: string;
}

interface CrewTask {
  id: number;
  task_code?: string;
  title: string;
  description?: string;
  track?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: string;
  due_date?: string;
  project_name?: string;
  deliverable_url?: string;
  deliverable_notes?: string;
  comments?: Array<{ id?: string | number; author?: string; author_name?: string; body: string; created_at: string }>;
}

interface CrewProject {
  id: number | string;
  project_code?: string;
  title: string;
  client_name?: string;
  status: string;
  progress_percent?: number;
  target_date?: string;
}

interface CrewAnnouncement {
  id: number | string;
  title: string;
  body: string;
  priority?: string;
  author?: string;
  author_name?: string;
  created_at: string;
}

interface CrewRosterMember {
  id: number | string;
  employee_code?: string;
  full_name: string;
  official_email?: string;
  designation_title?: string;
  department_name?: string;
  academic_year?: string;
  branch?: string;
  availability_status?: string;
  location?: string;
  bio?: string;
  skills?: string[];
  github_url?: string;
  linkedin_url?: string;
  portfolio_url?: string;
  current_project?: string;
}

interface ToastItem {
  id: string;
  message: string;
  kind: 'success' | 'error' | 'info';
}

async function crewFetch<T>(
  url: string,
  init: RequestInit = {},
): Promise<{ ok: boolean; status: number; data: T & { error?: string } }> {
  const response = await fetch(withBasePath(url), {
    ...init,
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  const data = (await response
    .json()
    .catch(() => ({ ok: false, error: 'Invalid server response.' }))) as T & { error?: string };
  return {
    ok: response.ok && data && (data as { ok?: boolean }).ok !== false,
    status: response.status,
    data,
  };
}

function getInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'CR'
  );
}

function availabilityMeta(status: string): { label: string; badgeClass: string } {
  switch (status) {
    case 'available':
      return { label: 'Available', badgeClass: 'cc-state cc-state-green' };
    case 'busy':
      return { label: 'In Sprint / Busy', badgeClass: 'cc-state cc-state-blue' };
    case 'partially_available':
      return { label: 'Focus Mode', badgeClass: 'cc-state cc-state-indigo' };
    case 'on_leave':
      return { label: 'On Leave', badgeClass: 'cc-state cc-state-amber' };
    default:
      return { label: status.replace(/_/g, ' '), badgeClass: 'cc-state cc-state-neutral' };
  }
}

function taskStatusMeta(status: string): { label: string; badgeClass: string } {
  switch (status) {
    case 'todo':
    case 'pending':
      return { label: 'To Do', badgeClass: 'cc-state cc-state-neutral' };
    case 'in_progress':
      return { label: 'In Progress', badgeClass: 'cc-state cc-state-blue' };
    case 'submitted_for_review':
    case 'in_review':
      return { label: 'In Review', badgeClass: 'cc-state cc-state-gold' };
    case 'approved':
    case 'completed':
    case 'done':
      return { label: 'Completed', badgeClass: 'cc-state cc-state-green' };
    default:
      return { label: status.replace(/_/g, ' '), badgeClass: 'cc-state cc-state-neutral' };
  }
}

function priorityBadgeClass(priority: string): string {
  if (priority === 'urgent' || priority === 'high') return 'cc-state cc-state-red';
  if (priority === 'medium') return 'cc-state cc-state-gold';
  return 'cc-state cc-state-neutral';
}

export function CrewConsolePage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [needsPasswordChange, setNeedsPasswordChange] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [profile, setProfile] = useState<CrewProfile | null>(null);
  const [skillsText, setSkillsText] = useState('');
  const [csrfToken, setCsrfToken] = useState('');
  const [activeSection, setActiveSection] = useState<CrewSection>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('rvitians_theme');
      if (saved === 'light' || saved === 'dark') return saved;
    }
    return 'dark';
  });

  // Workspace data
  const [tasks, setTasks] = useState<CrewTask[]>([]);
  const [projects, setProjects] = useState<CrewProject[]>([]);
  const [portfolioProjects, setPortfolioProjects] = useState<PortfolioCaseStudy[]>([]);
  const [announcements, setAnnouncements] = useState<CrewAnnouncement[]>([]);
  const [channelMessages, setChannelMessages] = useState<Array<{
    id: string;
    channelId: string;
    author: string;
    role: string;
    body: string;
    timestamp: string;
  }>>([]);
  const [activeCrewChannel, setActiveCrewChannel] = useState<string>('admins-only');
  const [crewChannelDraft, setCrewChannelDraft] = useState('');
  const [roster, setRoster] = useState<CrewRosterMember[]>([]);
  const [todayAttendance, setTodayAttendance] = useState<TodayAttendance>({
    rollNumber: '',
    date: new Date().toISOString().slice(0, 10),
    status: 'absent',
  });
  const [myTeams, setMyTeams] = useState<CrewTeamGroup[]>([]);
  const [allTeams, setAllTeams] = useState<CrewTeamGroup[]>([]);
  const [accessRole, setAccessRole] = useState<'super_admin' | 'admin' | 'team_leader' | 'crm' | 'member'>('member');
  const [workMode, setWorkMode] = useState<'team' | 'solo' | 'both'>('team');
  const [soloProjects, setSoloProjects] = useState<string[]>([]);
  const [canManageTeams, setCanManageTeams] = useState(false);
  const [canViewAdminOps, setCanViewAdminOps] = useState(false);

  // Admin / Team Leader Ops & Recruitment state
  const [opsMembers, setOpsMembers] = useState<TeamOpsMember[]>([]);
  const [opsTeams, setOpsTeams] = useState<CrewTeamGroup[]>([]);
  const [opsProjects, setOpsProjects] = useState<TeamOpsProject[]>([]);
  const [opsReports, setOpsReports] = useState<DailyProjectReport[]>([]);
  const [careersList, setCareersList] = useState<Array<{
    referenceId: string;
    fullName: string;
    email: string;
    role: string;
    status: string;
    submittedAt: string;
  }>>([]);
  const [positionsList, setPositionsList] = useState<Array<{
    id: string;
    title: string;
    department: string;
    type: string;
    isOpen: boolean;
  }>>([]);
  const [myReports, setMyReports] = useState<DailyProjectReport[]>([]);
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
  const [todayDate, setTodayDate] = useState(new Date().toISOString().slice(0, 10));
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamProject, setNewTeamProject] = useState('');
  const [newTeamLeader, setNewTeamLeader] = useState('');
  const [newTeamMembers, setNewTeamMembers] = useState<string[]>([]);
  const [allocTeamId, setAllocTeamId] = useState('');
  const [allocProjectName, setAllocProjectName] = useState('');
  const [reportTeamId, setReportTeamId] = useState('');
  const [reportSummary, setReportSummary] = useState('');
  const [reportBlockers, setReportBlockers] = useState('');
  const [reportProgress, setReportProgress] = useState(50);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Filters & drawers
  const [taskFilter, setTaskFilter] = useState<string>('all');
  const [taskSearch, setTaskSearch] = useState('');
  const [selectedTask, setSelectedTask] = useState<CrewTask | null>(null);
  const [deliverableUrl, setDeliverableUrl] = useState('');
  const [deliverableNotes, setDeliverableNotes] = useState('');
  const [commentText, setCommentText] = useState('');
  const [dirSearch, setDirSearch] = useState('');
  const [dirDept, setDirDept] = useState('all');

  // Password change
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', theme === 'dark');
      document.documentElement.setAttribute('data-theme', theme);
      window.localStorage.setItem('rvitians_theme', theme);
    }
  }, [theme]);

  const pushToast = useCallback((message: string, kind: ToastItem['kind'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const loadTeamOps = useCallback(async () => {
    const res = await crewFetch<{
      todayDate?: string;
      members?: TeamOpsMember[];
      workRoles?: string[];
      teams?: CrewTeamGroup[];
      projects?: TeamOpsProject[];
      dailyReports?: DailyProjectReport[];
    }>('/api/rvit/crew/team-ops');
    if (res.ok) {
      if (res.data.todayDate) setTodayDate(res.data.todayDate);
      setOpsMembers(Array.isArray(res.data.members) ? res.data.members : []);
      if (Array.isArray(res.data.workRoles) && res.data.workRoles.length > 0) {
        setWorkRoles(res.data.workRoles.filter((r) => !isTeamPositionLabel(r)));
      }
      setOpsTeams(Array.isArray(res.data.teams) ? res.data.teams : []);
      setOpsProjects(Array.isArray(res.data.projects) ? res.data.projects : []);
      setOpsReports(Array.isArray(res.data.dailyReports) ? res.data.dailyReports : []);
    }
    const recRes = await crewFetch<{
      careers?: typeof careersList;
      positions?: typeof positionsList;
    }>('/api/rvit/crew/recruitment');
    if (recRes.ok) {
      setCareersList(Array.isArray(recRes.data.careers) ? recRes.data.careers : []);
      setPositionsList(Array.isArray(recRes.data.positions) ? recRes.data.positions : []);
    }
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    const dashRes = await crewFetch<{
      tasks?: CrewTask[];
      projects?: CrewProject[];
      announcements?: CrewAnnouncement[];
      channelMessages?: Array<{
        id: string;
        channelId: string;
        author: string;
        role: string;
        body: string;
        timestamp: string;
      }>;
      roster?: CrewRosterMember[];
      todayAttendance?: TodayAttendance;
      myTeams?: CrewTeamGroup[];
      allTeams?: CrewTeamGroup[];
      soloProjects?: string[];
      dailyReports?: DailyProjectReport[];
      accessRole?: 'super_admin' | 'admin' | 'team_leader' | 'crm' | 'member';
      workMode?: 'team' | 'solo' | 'both';
      canManageTeams?: boolean;
      canViewAdminOps?: boolean;
    }>('/api/rvit/crew/dashboard');
    if (dashRes.ok) {
      setTasks(Array.isArray(dashRes.data.tasks) ? dashRes.data.tasks : []);
      setProjects(Array.isArray(dashRes.data.projects) ? dashRes.data.projects : []);
      setAnnouncements(Array.isArray(dashRes.data.announcements) ? dashRes.data.announcements : []);
      setChannelMessages(Array.isArray(dashRes.data.channelMessages) ? dashRes.data.channelMessages : []);
      setRoster(Array.isArray(dashRes.data.roster) ? dashRes.data.roster : []);
      if (dashRes.data.todayAttendance) setTodayAttendance(dashRes.data.todayAttendance);
      const teamsList = Array.isArray(dashRes.data.myTeams) ? dashRes.data.myTeams : [];
      const soloList = Array.isArray(dashRes.data.soloProjects) ? dashRes.data.soloProjects : [];
      setMyTeams(teamsList);
      setSoloProjects(soloList);
      setAllTeams(Array.isArray(dashRes.data.allTeams) ? dashRes.data.allTeams : teamsList);
      setMyReports(Array.isArray(dashRes.data.dailyReports) ? dashRes.data.dailyReports : []);
      const firstAllocated = teamsList.find((t) => Boolean(t.projectName));
      if (firstAllocated) {
        setReportTeamId((prev) => prev || `team:${firstAllocated.id}`);
      } else if (soloList.length > 0) {
        setReportTeamId((prev) => prev || `solo:${soloList[0]}`);
      }
      setAccessRole(dashRes.data.accessRole || 'member');
      setWorkMode(dashRes.data.workMode || 'team');
      const mgr = Boolean(dashRes.data.canManageTeams);
      const viewer = Boolean(dashRes.data.canViewAdminOps ?? mgr);
      setCanManageTeams(mgr);
      setCanViewAdminOps(viewer);
      if (viewer) {
        void loadTeamOps();
      }
    }
    const pfRes = await crewFetch<{ portfolio?: PortfolioCaseStudy[] }>('/api/rvit/portfolio');
    if (pfRes.ok && Array.isArray(pfRes.data.portfolio)) {
      setPortfolioProjects(pfRes.data.portfolio);
    }
  }, [loadTeamOps]);

  const loadProfile = useCallback(async () => {
    const session = await crewFetch<{
      crew: {
        must_change_password?: boolean;
        employee_code?: string;
        full_name?: string;
        email?: string;
        phone?: string;
        department_name?: string;
        designation_title?: string;
        academic_year?: string;
        branch?: string;
        availability_status?: CrewProfile['availabilityStatus'];
        assigned_team?: string;
      };
      csrfToken: string;
    }>('/api/rvit/crew/session');
    if (!session.ok) {
      setAuthenticated(false);
      setProfile(null);
      setNeedsPasswordChange(false);
      setAuthChecked(true);
      return;
    }
    setCsrfToken(session.data.csrfToken || '');
    const mustChangePassword = Boolean(session.data.crew?.must_change_password);
    setNeedsPasswordChange(mustChangePassword);
    if (mustChangePassword) setActiveSection('profile');
    const result = await crewFetch<{ profile: CrewProfile; workRoles?: string[] }>('/api/rvit/crew/profile');
    if (result.ok && result.data.profile) {
      const cleanProfile = {
        ...result.data.profile,
        role: isTeamPositionLabel(result.data.profile.role) ? '' : (result.data.profile.role || ''),
      };
      setProfile(cleanProfile);
      setSkillsText((Array.isArray(result.data.profile.skills) ? result.data.profile.skills : []).join(', '));
      if (Array.isArray(result.data.workRoles) && result.data.workRoles.length > 0) {
        setWorkRoles(result.data.workRoles.filter((r) => !isTeamPositionLabel(r)));
      }
    } else {
      const c = session.data.crew || {};
      setProfile({
        name: c.full_name || c.employee_code || 'Crew Member',
        rollNumber: c.employee_code || '',
        year: c.academic_year || '3rd Year',
        branch: c.branch || 'CSE',
        role: isTeamPositionLabel(c.designation_title) ? '' : (c.designation_title || ''),
        department: c.department_name || 'Engineering',
        email: c.email || '',
        phone: c.phone || '',
        githubUrl: '',
        linkedinUrl: '',
        portfolioUrl: '',
        location: '',
        bio: '',
        skills: [],
        availabilityStatus: c.availability_status || 'available',
        currentProject: c.assigned_team || 'Unassigned',
      });
      setSkillsText('');
    }
    setAuthenticated(true);
    await loadWorkspaceData();
    setAuthChecked(true);
  }, [loadWorkspaceData]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const res = await crewFetch<{ crew: unknown; csrfToken: string }>('/api/rvit/crew/login', {
      method: 'POST',
      body: JSON.stringify({ rollNumber: loginId.trim().toUpperCase(), password }),
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.data.error || 'Invalid roll number or password.');
      return;
    }
    setCsrfToken(res.data.csrfToken || '');
    setPassword('');
    await loadProfile();
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    if (!profile) return;
    if (isTeamPositionLabel(profile.role)) {
      const msg = 'Team Leader and Team Member are team positions, not work roles.';
      setError(msg);
      pushToast(msg, 'error');
      return;
    }
    setBusy(true);
    setError('');
    const skills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await crewFetch<{ message?: string; profile?: CrewProfile; workRoles?: string[] }>('/api/rvit/crew/profile', {
      method: 'PATCH',
      headers: { 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({ ...profile, skills }),
    });
    setBusy(false);
    if (!res.ok) {
      const msg = res.data.error || 'Unable to update profile.';
      setError(msg);
      pushToast(msg, 'error');
      return;
    }
    if (res.data.profile) {
      setProfile(res.data.profile);
      setSkillsText((res.data.profile.skills || skills).join(', '));
    } else {
      setProfile((prev) => (prev ? { ...prev, skills } : prev));
    }
    if (Array.isArray(res.data.workRoles) && res.data.workRoles.length > 0) {
      setWorkRoles(res.data.workRoles.filter((r) => !isTeamPositionLabel(r)));
    }
    void loadWorkspaceData();
    pushToast('Crew profile saved and synced.', 'success');
  }

  async function handleQuickAvailability(nextStatus: CrewProfile['availabilityStatus']) {
    if (!profile) return;
    const prevStatus = profile.availabilityStatus;
    setProfile({ ...profile, availabilityStatus: nextStatus });
    const res = await crewFetch('/api/rvit/crew/profile', {
      method: 'PATCH',
      headers: { 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({ availabilityStatus: nextStatus }),
    });
    if (!res.ok) {
      setProfile({ ...profile, availabilityStatus: prevStatus });
      pushToast(res.data.error || 'Could not update availability.', 'error');
      return;
    }
    void loadWorkspaceData();
    pushToast(`Status updated to ${availabilityMeta(nextStatus).label}.`, 'success');
  }

  async function handleTaskStatusChange(task: CrewTask, nextStatus: string) {
    const res = await crewFetch<{ task?: CrewTask }>(`/api/rvit/crew/tasks/${task.id}`, {
      method: 'PATCH',
      headers: { 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!res.ok) {
      pushToast(res.data.error || 'Unable to update task status.', 'error');
      return;
    }
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));
    setSelectedTask((prev) => (prev && prev.id === task.id ? { ...prev, status: nextStatus } : prev));
    pushToast(`Task ${task.task_code || `#${task.id}`} moved to ${taskStatusMeta(nextStatus).label}.`, 'success');
  }

  async function handleSubmitDeliverable(e: FormEvent) {
    e.preventDefault();
    if (!selectedTask) return;
    setBusy(true);
    const res = await crewFetch<{ task?: CrewTask }>(`/api/rvit/crew/tasks/${selectedTask.id}`, {
      method: 'PATCH',
      headers: { 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({ deliverableUrl, deliverableNotes }),
    });
    setBusy(false);
    if (!res.ok) {
      pushToast(res.data.error || 'Unable to submit deliverable.', 'error');
      return;
    }
    setTasks((prev) =>
      prev.map((t) =>
        t.id === selectedTask.id
          ? { ...t, status: 'submitted_for_review', deliverable_url: deliverableUrl, deliverable_notes: deliverableNotes }
          : t,
      ),
    );
    setSelectedTask((prev) =>
      prev
        ? { ...prev, status: 'submitted_for_review', deliverable_url: deliverableUrl, deliverable_notes: deliverableNotes }
        : prev,
    );
    pushToast('Deliverable submitted for review.', 'success');
  }

  async function handleAddComment(e: FormEvent) {
    e.preventDefault();
    if (!selectedTask || !commentText.trim()) return;
    const res = await crewFetch<{ comment?: { id?: string; author?: string; body: string; created_at: string } }>(
      `/api/rvit/crew/tasks/${selectedTask.id}`,
      {
        method: 'PATCH',
        headers: { 'X-CSRF-Token': csrfToken },
        body: JSON.stringify({ comment: commentText.trim() }),
      },
    );
    if (!res.ok) {
      pushToast(res.data.error || 'Could not post comment.', 'error');
      return;
    }
    const newComment = res.data.comment || {
      id: `c-${Date.now()}`,
      author: profile?.name || 'Crew Member',
      body: commentText.trim(),
      created_at: new Date().toISOString(),
    };
    setTasks((prev) =>
      prev.map((t) =>
        t.id === selectedTask.id ? { ...t, comments: [...(t.comments || []), newComment] } : t,
      ),
    );
    setSelectedTask((prev) =>
      prev ? { ...prev, comments: [...(prev.comments || []), newComment] } : prev,
    );
    setCommentText('');
    pushToast('Comment added.', 'success');
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    if (newPw.length < 8) {
      pushToast('New password must be at least 8 characters.', 'error');
      return;
    }
    if (newPw !== confirmPw) {
      pushToast('New passwords do not match.', 'error');
      return;
    }
    setBusy(true);
    const res = await crewFetch<{ message?: string }>('/api/rvit/crew/password', {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
    });
    setBusy(false);
    if (!res.ok) {
      pushToast(res.data.error || 'Failed to update password.', 'error');
      return;
    }
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
    setNeedsPasswordChange(false);
    pushToast('Password updated successfully.', 'success');
  }

  async function handleMarkPresent() {
    setBusy(true);
    const res = await crewFetch<{ attendance?: TodayAttendance; message?: string }>('/api/rvit/crew/attendance', {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    setBusy(false);
    if (!res.ok) {
      pushToast(res.data.error || 'Could not mark attendance.', 'error');
      return;
    }
    if (res.data.attendance) setTodayAttendance(res.data.attendance);
    pushToast('Marked Present for today!', 'success');
    if (canViewAdminOps || canEnterAttendance) void loadTeamOps();
  }

  async function handleSetMemberAttendance(rollNumber: string, status: 'present' | 'absent') {
    const res = await crewFetch<{
      members?: TeamOpsMember[];
      teams?: CrewTeamGroup[];
      todayDate?: string;
    }>('/api/rvit/crew/team-ops/attendance', {
      method: 'PATCH',
      headers: { 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({ rollNumber, status, date: todayDate }),
    });
    if (!res.ok) {
      pushToast(res.data.error || 'Failed to update attendance.', 'error');
      return;
    }
    if (res.data.members) setOpsMembers(res.data.members);
    if (res.data.teams) setOpsTeams(res.data.teams);
    if (profile && rollNumber.toUpperCase() === profile.rollNumber.toUpperCase()) {
      setTodayAttendance((prev) => ({
        ...prev,
        date: todayDate,
        status,
        markedAt: status === 'present' ? new Date().toISOString() : undefined,
      }));
    }
    pushToast(`Marked ${rollNumber} as ${status === 'present' ? 'Present' : 'Absent'}.`, 'success');
  }

  async function handleBulkAttendance(rollNumbers: string[], status: 'present' | 'absent', label?: string) {
    if (rollNumbers.length === 0) return;
    const res = await crewFetch<{
      members?: TeamOpsMember[];
      teams?: CrewTeamGroup[];
    }>('/api/rvit/crew/team-ops/attendance', {
      method: 'PATCH',
      headers: { 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({ rollNumbers, status, date: todayDate }),
    });
    if (!res.ok) {
      pushToast(res.data.error || 'Failed to update attendance.', 'error');
      return;
    }
    if (res.data.members) setOpsMembers(res.data.members);
    if (res.data.teams) setOpsTeams(res.data.teams);
    pushToast(`Marked ${label || `${rollNumbers.length} members`} as ${status === 'present' ? 'Present' : 'Absent'}.`, 'success');
  }

  async function handleUpdateMemberOps(
    rollNumber: string,
    patch: {
      accessRole?: string;
      workRole?: string;
      addWorkRole?: string;
      renameWorkRole?: { oldWorkRole: string; newWorkRole: string };
      deleteWorkRole?: string;
      workMode?: 'team' | 'solo' | 'both';
      currentProject?: string;
    },
  ) {
    const res = await crewFetch<{
      members?: TeamOpsMember[];
      teams?: CrewTeamGroup[];
      workRoles?: string[];
      projects?: TeamOpsProject[];
    }>('/api/rvit/crew/team-ops/role', {
      method: 'PATCH',
      headers: { 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({ rollNumber, ...patch }),
    });
    if (!res.ok) {
      pushToast(res.data.error || 'Failed to update employee role/mode.', 'error');
      return;
    }
    if (res.data.members) setOpsMembers(res.data.members);
    if (res.data.teams) setOpsTeams(res.data.teams);
    if (Array.isArray(res.data.workRoles) && res.data.workRoles.length > 0) {
      setWorkRoles(res.data.workRoles.filter((r) => !isTeamPositionLabel(r)));
    }
    if (patch.addWorkRole) {
      pushToast(`Added work role "${patch.addWorkRole}".`, 'success');
    } else if (patch.renameWorkRole) {
      pushToast(`Renamed work role "${patch.renameWorkRole.oldWorkRole}" to "${patch.renameWorkRole.newWorkRole}".`, 'success');
    } else if (patch.deleteWorkRole) {
      pushToast(`Removed work role "${patch.deleteWorkRole}" from catalog.`, 'success');
    } else {
      pushToast(`Updated ${rollNumber}.`, 'success');
    }
  }

  async function handleAddCustomWorkRole(e: FormEvent) {
    e.preventDefault();
    const trimmed = newWorkRoleName.trim();
    if (!trimmed) return;
    if (isTeamPositionLabel(trimmed)) {
      pushToast('Team Leader and Team Member are team positions, not work roles.', 'error');
      return;
    }
    setWorkRoles((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    setNewWorkRoleName('');
    await handleUpdateMemberOps('', { addWorkRole: trimmed });
  }

  async function handleRenameWorkRole(oldWorkRole: string) {
    const next = editingWorkRoleDraft.trim();
    if (!next || next === oldWorkRole) {
      setEditingWorkRole(null);
      setEditingWorkRoleDraft('');
      return;
    }
    if (isTeamPositionLabel(next)) {
      pushToast('Team Leader and Team Member are team positions, not work roles.', 'error');
      return;
    }
    setEditingWorkRole(null);
    setEditingWorkRoleDraft('');
    await handleUpdateMemberOps('', { renameWorkRole: { oldWorkRole, newWorkRole: next } });
  }

  async function handleDeleteWorkRole(roleName: string) {
    setWorkRoles((prev) => prev.filter((r) => r !== roleName));
    await handleUpdateMemberOps('', { deleteWorkRole: roleName });
  }

  async function handleCreateTeam(e: FormEvent) {
    e.preventDefault();
    if (!newTeamName.trim() || !newTeamLeader.trim()) {
      pushToast('Team name and team leader are required.', 'error');
      return;
    }
    setBusy(true);
    const res = await crewFetch<{
      members?: TeamOpsMember[];
      teams?: CrewTeamGroup[];
    }>('/api/rvit/crew/team-ops/teams', {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({
        name: newTeamName.trim(),
        projectName: newTeamProject.trim(),
        leaderRollNumber: newTeamLeader.trim(),
        memberRollNumbers: newTeamMembers,
      }),
    });
    setBusy(false);
    if (!res.ok) {
      pushToast(res.data.error || 'Unable to create team.', 'error');
      return;
    }
    if (res.data.members) setOpsMembers(res.data.members);
    if (res.data.teams) setOpsTeams(res.data.teams);
    setNewTeamName('');
    setNewTeamProject('');
    setNewTeamLeader('');
    setNewTeamMembers([]);
    pushToast('Team created!', 'success');
  }

  async function handleAllocateProject(e: FormEvent) {
    e.preventDefault();
    if (!allocTeamId) {
      pushToast('Select an existing team to allocate.', 'error');
      return;
    }
    setBusy(true);
    const res = await crewFetch<{ members?: TeamOpsMember[]; teams?: CrewTeamGroup[] }>(
      '/api/rvit/crew/team-ops/allocate',
      {
        method: 'PATCH',
        headers: { 'X-CSRF-Token': csrfToken },
        body: JSON.stringify({ teamId: allocTeamId, projectName: allocProjectName.trim() }),
      },
    );
    setBusy(false);
    if (!res.ok) {
      pushToast(res.data.error || 'Failed to allocate project.', 'error');
      return;
    }
    if (res.data.members) setOpsMembers(res.data.members);
    if (res.data.teams) setOpsTeams(res.data.teams);
    setAllocTeamId('');
    setAllocProjectName('');
    pushToast(allocProjectName.trim() ? 'Project allocated to team!' : 'Team released to Available.', 'success');
  }

  const reportableTargets = useMemo(() => {
    const list: Array<{ key: string; teamId: string; projectName: string; label: string }> = [];
    for (const t of myTeams) {
      const pName = (t.projectName || '').trim();
      if (pName) {
        list.push({
          key: `team:${t.id}`,
          teamId: t.id,
          projectName: pName,
          label: `${t.name} (Team) — ${pName}`,
        });
      }
    }
    for (const sp of soloProjects) {
      const clean = sp.trim();
      if (clean) {
        list.push({
          key: `solo:${clean}`,
          teamId: '',
          projectName: clean,
          label: `${clean} (Solo)`,
        });
      }
    }
    return list;
  }, [myTeams, soloProjects]);

  async function handleSubmitDailyReport(e: FormEvent) {
    e.preventDefault();
    const target =
      reportableTargets.find((t) => t.key === reportTeamId) || reportableTargets[0] || null;
    if (!target || !reportSummary.trim()) {
      pushToast('Enter your daily work summary for your allocated project.', 'error');
      return;
    }
    setBusy(true);
    const res = await crewFetch<{ report?: DailyProjectReport }>('/api/rvit/crew/project-report', {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({
        teamId: target.teamId,
        projectName: target.projectName,
        summary: reportSummary.trim(),
        blockers: reportBlockers.trim(),
        progressPercent: reportProgress,
      }),
    });
    setBusy(false);
    if (!res.ok) {
      pushToast(res.data.error || 'Failed to submit daily report.', 'error');
      return;
    }
    if (res.data.report) {
      const rep = res.data.report;
      setMyReports((prev) => [rep, ...prev.filter((r) => !(r.date === rep.date && r.teamId === rep.teamId))]);
    }
    setReportSummary('');
    setReportBlockers('');
    pushToast('Daily project report submitted!', 'success');
    if (canViewAdminOps) void loadTeamOps();
  }

  async function handleDeleteTeam(teamId: string) {
    const res = await crewFetch<{ members?: TeamOpsMember[]; teams?: CrewTeamGroup[] }>(
      `/api/rvit/crew/team-ops/teams/${encodeURIComponent(teamId)}`,
      { method: 'DELETE', headers: { 'X-CSRF-Token': csrfToken } },
    );
    if (!res.ok) {
      pushToast(res.data.error || 'Failed to delete team.', 'error');
      return;
    }
    if (res.data.members) setOpsMembers(res.data.members);
    if (res.data.teams) setOpsTeams(res.data.teams);
    pushToast('Team removed.', 'info');
  }

  async function handleLogout() {
    await crewFetch('/api/rvit/crew/logout', {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    setAuthenticated(false);
    setProfile(null);
  }

  const taskCounts = useMemo(() => {
    const active = tasks.filter((t) => !['approved', 'completed', 'done'].includes(t.status)).length;
    const inReview = tasks.filter((t) => ['submitted_for_review', 'in_review'].includes(t.status)).length;
    const completed = tasks.filter((t) => ['approved', 'completed', 'done'].includes(t.status)).length;
    return { active, inReview, completed, total: tasks.length };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = taskSearch.trim().toLowerCase();
    return tasks.filter((t) => {
      if (taskFilter !== 'all') {
        if (taskFilter === 'completed' && !['approved', 'completed', 'done'].includes(t.status)) return false;
        if (taskFilter === 'in_review' && !['submitted_for_review', 'in_review'].includes(t.status)) return false;
        if (taskFilter !== 'completed' && taskFilter !== 'in_review' && t.status !== taskFilter) return false;
      }
      if (!q) return true;
      return (
        (t.title || '').toLowerCase().includes(q) ||
        (t.task_code || '').toLowerCase().includes(q) ||
        (t.project_name || '').toLowerCase().includes(q)
      );
    });
  }, [tasks, taskFilter, taskSearch]);

  const filteredRoster = useMemo(() => {
    const q = dirSearch.trim().toLowerCase();
    return roster.filter((m) => {
      if (dirDept !== 'all' && m.department_name !== dirDept) return false;
      if (!q) return true;
      return (
        (m.full_name || '').toLowerCase().includes(q) ||
        (m.designation_title || '').toLowerCase().includes(q) ||
        (m.employee_code || '').toLowerCase().includes(q) ||
        (m.skills || []).some((s) => (s || '').toLowerCase().includes(q))
      );
    });
  }, [roster, dirSearch, dirDept]);

  const departments = useMemo(
    () => Array.from(new Set(roster.map((m) => m.department_name).filter(Boolean))) as string[],
    [roster],
  );

  const canEnterAttendance = useMemo(() => {
    if (accessRole === 'super_admin' || accessRole === 'admin' || accessRole === 'team_leader') return true;
    const myRoll = (profile?.rollNumber || '').toUpperCase();
    if (myRoll && allTeams.some((t) => (t.leaderRollNumber || '').toUpperCase() === myRoll)) return true;
    if (/\bhr\b/i.test(profile?.role || '') || /\b(hr|human\s+resources)\b/i.test(profile?.department || '')) return true;
    return false;
  }, [accessRole, profile?.rollNumber, profile?.role, profile?.department, allTeams]);

  useEffect(() => {
    if (authenticated && (canViewAdminOps || canEnterAttendance) && opsMembers.length === 0) {
      void loadTeamOps();
    }
  }, [authenticated, canViewAdminOps, canEnterAttendance, opsMembers.length, loadTeamOps]);

  const unseenAnnouncementsCount = announcements.filter(
    (a) => !(a as unknown as { acknowledged_at?: string | null }).acknowledged_at,
  ).length;

  useEffect(() => {
    if (!authenticated || activeSection !== 'announcements' || unseenAnnouncementsCount === 0 || !csrfToken) return;
    setAnnouncements((prev) =>
      prev.map((a) =>
        (a as unknown as { acknowledged_at?: string | null }).acknowledged_at
          ? a
          : ({ ...a, acknowledged_at: new Date().toISOString() } as typeof a),
      ),
    );
    void crewFetch('/api/rvit/crew/announcements/seen', {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrfToken },
    });
  }, [authenticated, activeSection, unseenAnnouncementsCount, csrfToken]);

  if (!authChecked) {
    return (
      <AuthGateShell
        variant="crew"
        headlineLead="Crew"
        headlineAccent="Workspace"
        tagline="Track daily sprints, attendance, tasks and engineering teams in one unified workspace."
        formTitle="Crew Member Sign In"
        formSubtitle="Loading RVITians Crew Workspace..."
        versionLabel="RVITians Crew Workspace v2.0"
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onBackToWebsite={() => window.location.assign(withBasePath('/'))}
        switchPortalLabel="Open Admin Console"
        onSwitchPortal={() => window.location.assign(withBasePath('/admin'))}
        verifyingText="Loading RVITians Crew Workspace..."
      />
    );
  }

  if (!authenticated) {
    return (
      <AuthGateShell
        variant="crew"
        headlineLead="Crew"
        headlineAccent="Workspace"
        tagline="Track daily sprints, attendance, tasks and engineering teams in one unified workspace."
        formTitle="Crew Member Sign In"
        formSubtitle="Sign in with your RVITians roll number / staff ID or official email."
        versionLabel="RVITians Crew Workspace v2.0"
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onBackToWebsite={() => window.location.assign(withBasePath('/'))}
        switchPortalLabel="Open Admin Console"
        onSwitchPortal={() => window.location.assign(withBasePath('/admin'))}
        error={error}
      >
        <form onSubmit={handleLogin}>
          <AuthTextField
            id="crew-roll"
            label="Roll Number / Staff ID"
            type="text"
            icon="user"
            value={loginId}
            onChange={setLoginId}
            placeholder="24HU1A05F2 or member@rvitians.com"
            disabled={busy}
            required
          />
          <AuthPasswordField
            id="crew-password"
            label="Workspace Password"
            value={password}
            onChange={setPassword}
            placeholder="Enter workspace password"
            disabled={busy}
            required
          />
          <button
            type="submit"
            className="cc-btn cc-auth-primary-submit cc-auth-primary-submit--crew cc-auth-submit-btn"
            style={{ width: '100%', height: 42 }}
            disabled={busy}
          >
            <KeyRound className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{busy ? 'Signing in...' : 'Sign In to Crew Workspace'}</span>
          </button>
        </form>
      </AuthGateShell>
    );
  }

  if (!profile) {
    return (
      <div className="cc-shell">
        <div className="cc-auth-wrap">
          <div className="cc-auth-card" style={{ textAlign: 'center' }}>
            <div className="cc-brand-badge" style={{ margin: '0 auto 14px' }}>RV</div>
            <h1 style={{ fontSize: 18, marginBottom: 6 }}>Loading Crew Workspace...</h1>
            <p className="cc-meta-line" style={{ marginBottom: 16 }}>
              Syncing your crew profile and team assignments.
            </p>
            <div className="cc-actions-row" style={{ justifyContent: 'center' }}>
              <button type="button" className="cc-btn cc-btn-primary" onClick={() => void loadProfile()}>
                Retry
              </button>
              <button type="button" className="cc-btn" onClick={() => void handleLogout()}>
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const profileFields = [
    profile.email,
    profile.phone,
    profile.githubUrl,
    profile.linkedinUrl,
    profile.location,
    profile.role,
    profile.bio,
  ];
  const completeCount = profileFields.filter((v) => String(v || '').trim()).length;
  const completionPct = Math.round((completeCount / profileFields.length) * 100);
  const availInfo = availabilityMeta(profile.availabilityStatus || 'available');

  const navItems: Array<{ id: CrewSection; label: string; icon: typeof LayoutDashboard; badge?: number }> = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'projects', label: 'My Team & Projects', icon: FolderKanban, badge: projects.length + myTeams.length },
    { id: 'projects_built', label: 'Projects Built by Team', icon: Layers, badge: portfolioProjects.length },
    { id: 'tasks', label: 'My Tasks', icon: ListChecks, badge: taskCounts.active },
    { id: 'directory', label: 'Teams & People', icon: UsersRound },
    { id: 'announcements', label: 'Communication', icon: Megaphone, badge: unseenAnnouncementsCount },
    { id: 'docs', label: 'Shared Documents', icon: FileText },
    ...(canViewAdminOps || canEnterAttendance
      ? [
          { id: 'team_ops' as CrewSection, label: 'People & Teams', icon: Crown, badge: opsTeams.length },
          ...(canViewAdminOps
            ? [{ id: 'recruitment' as CrewSection, label: 'Recruitment & ATS', icon: Sparkles, badge: careersList.length }]
            : []),
        ]
      : []),
    { id: 'profile', label: 'My Profile', icon: UserRound },
  ];

  const sectionTitles: Record<CrewSection, string> = {
    dashboard: 'Crew Overview',
    projects: 'My Team & Projects',
    projects_built: 'Projects Built by Team',
    tasks: 'My Assigned Tasks',
    directory: 'Teams & People',
    announcements: 'Communication & Announcements',
    docs: 'Shared Documents',
    team_ops: 'People, Teams & Daily Attendance',
    recruitment: 'Recruitment (ATS)',
    profile: 'My Profile & Security',
  };

  return (
    <div className="cc-shell">
      <div
        className={`cc-layout ${sidebarCollapsed ? 'is-collapsed' : ''} ${
          mobileMenuOpen ? 'is-mobile-open' : ''
        }`}
      >
        {mobileMenuOpen && (
          <div className="cc-mobile-backdrop" aria-hidden="true" onClick={() => setMobileMenuOpen(false)} />
        )}

        <aside className="cc-sidebar" aria-label="Crew Workspace Navigation">
          <div className="cc-sidebar-header">
            <div className="cc-brand-mark">
              <button
                type="button"
                className="cc-brand-badge cc-brand-circle-toggle"
                onClick={() => {
                  if (mobileMenuOpen) setMobileMenuOpen(false);
                  else setSidebarCollapsed((p) => !p);
                }}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                RV
              </button>
              <button
                type="button"
                className="cc-brand-text cc-brand-home"
                onClick={() => setActiveSection('dashboard')}
              >
                <strong>RVITians</strong>
                <span style={{ color: 'var(--cc-gold)', fontWeight: 600 }}>Crew Workspace</span>
              </button>
            </div>
            {mobileMenuOpen && (
              <button
                type="button"
                className="cc-btn cc-btn-icon"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <nav className="cc-sidebar-nav">
            <div className="cc-nav-group">
              <div className="cc-nav-group-label">Workspace</div>
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`cc-nav-item ${isActive ? 'is-active' : ''}`}
                    title={sidebarCollapsed ? item.label : undefined}
                    onClick={() => {
                      setActiveSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="cc-nav-label">{item.label}</span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span className="cc-nav-badge">{item.badge}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>

          <div className="cc-sidebar-footer">
            <div className="cc-sidebar-user">
              <span className="cc-avatar">{getInitials(profile.name || profile.rollNumber)}</span>
              <div className="cc-sidebar-user-meta">
                <strong>{profile.name || profile.rollNumber}</strong>
                <span style={{ color: 'var(--cc-gold)', fontWeight: 600 }}>
                  {profile.role || 'Crew Member'}
                </span>
              </div>
            </div>
            <button
              type="button"
              className="cc-nav-item"
              onClick={() => void handleLogout()}
              title={sidebarCollapsed ? 'Sign Out' : undefined}
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className="cc-nav-label">Sign Out</span>
            </button>
          </div>
        </aside>

        <div className="cc-main">
          <header className="cc-topbar">
            <div className="cc-topbar-left">
              <button
                type="button"
                className="cc-btn cc-btn-icon cc-mobile-only"
                onClick={() => setMobileMenuOpen((p) => !p)}
                aria-label="Open navigation menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="cc-breadcrumb">
                <span className="hidden sm:inline">Crew</span>
                <span className="hidden sm:inline">/</span>
                <strong>{sectionTitles[activeSection]}</strong>
              </div>
            </div>

            <div className="cc-topbar-right">
              {todayAttendance.status === 'present' ? (
                <span className="cc-state cc-state-green">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Present Today
                </span>
              ) : canEnterAttendance ? (
                <button
                  type="button"
                  className="cc-btn cc-btn-primary cc-btn-sm"
                  disabled={busy}
                  onClick={() => void handleMarkPresent()}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Mark Present
                </button>
              ) : (
                <span className="cc-state cc-state-red" title="Attendance is entered by HR, Admins, or Team Leaders">
                  Absent Today
                </span>
              )}
              <button
                type="button"
                className="cc-btn cc-btn-icon"
                onClick={() => setTheme((p) => (p === 'dark' ? 'light' : 'dark'))}
                aria-label="Toggle color theme"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <a href={withBasePath('/')} className="cc-btn" style={{ textDecoration: 'none' }}>
                <ExternalLink className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Live Site</span>
              </a>
            </div>
          </header>

          <div className="cc-content">
            {error && <div className="cc-alert cc-alert-error">{error}</div>}

            {activeSection === 'dashboard' && (
              <>
                <div className="cc-view-head">
                  <div>
                    <h1 className="cc-view-title">
                      Welcome back, {profile.name || profile.rollNumber}
                    </h1>
                    <p className="cc-view-sub">
                      {profile.rollNumber}
                      {profile.year ? ` · ${profile.year}` : ''}
                      {profile.branch ? ` · ${profile.branch}` : ''} ·{' '}
                      <span style={{ color: 'var(--cc-gold)', fontWeight: 600 }}>
                        {profile.department || 'RVITians Crew'}
                      </span>
                    </p>
                  </div>
                  <div className="cc-actions-row">
                    <select
                      aria-label="Quick availability status"
                      className="cc-select"
                      style={{ width: 'auto', height: 34 }}
                      value={profile.availabilityStatus}
                      onChange={(e) =>
                        void handleQuickAvailability(e.target.value as CrewProfile['availabilityStatus'])
                      }
                    >
                      <option value="available">Available</option>
                      <option value="busy">In Sprint / Busy</option>
                      <option value="partially_available">Focus Mode</option>
                      <option value="on_leave">On Leave</option>
                    </select>
                    <button
                      type="button"
                      className="cc-btn cc-btn-gold"
                      onClick={() => setActiveSection('tasks')}
                    >
                      <ListChecks className="w-3.5 h-3.5" />
                      Open My Tasks
                    </button>
                  </div>
                </div>

                <div className="cc-kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
                  <button type="button" className="cc-kpi-card" onClick={() => setActiveSection('tasks')}>
                    <span className="cc-kpi-label">Pending Tasks</span>
                    <span className="cc-kpi-val">{taskCounts.active}</span>
                    <span className="cc-kpi-meta">{taskCounts.total} total assigned</span>
                  </button>
                  <button type="button" className="cc-kpi-card" onClick={() => setActiveSection('tasks')}>
                    <span className="cc-kpi-label">In Review</span>
                    <span className="cc-kpi-val" style={{ color: 'var(--cc-gold)' }}>{taskCounts.inReview}</span>
                    <span className="cc-kpi-meta">Awaiting lead sign-off</span>
                  </button>
                  <button type="button" className="cc-kpi-card" onClick={() => setActiveSection('projects')}>
                    <span className="cc-kpi-label">Assigned Projects</span>
                    <span className="cc-kpi-val">{projects.length}</span>
                    <span className="cc-kpi-meta">{taskCounts.completed} tasks completed</span>
                  </button>
                </div>

                <div className="cc-grid-2">
                  <div className="cc-panel">
                    <div className="cc-panel-head">
                      <h2 className="cc-panel-title">Today&apos;s Priorities &amp; Deadlines</h2>
                      <button type="button" className="cc-btn cc-btn-sm" onClick={() => setActiveSection('tasks')}>
                        View All
                      </button>
                    </div>
                    <div className="cc-panel-body">
                      {tasks.length === 0 ? (
                        <div className="cc-empty">
                          <strong>No tasks assigned yet</strong>
                          <span>Assigned sprint tasks from your lead will appear here.</span>
                        </div>
                      ) : (
                        tasks.slice(0, 4).map((task) => {
                          const sm = taskStatusMeta(task.status);
                          return (
                            <div
                              key={task.id}
                              className="cc-breakdown-row"
                              style={{ cursor: 'pointer' }}
                              onClick={() => {
                                setSelectedTask(task);
                                setDeliverableUrl(task.deliverable_url || '');
                                setDeliverableNotes(task.deliverable_notes || '');
                              }}
                            >
                              <div style={{ minWidth: 0 }}>
                                <strong style={{ display: 'block', fontSize: 13 }}>{task.title}</strong>
                                <span className="cc-meta-line">
                                  {task.task_code || `TSK-${task.id}`} · {task.project_name || 'RVITians'}
                                  {task.due_date ? ` · Due ${task.due_date}` : ''}
                                </span>
                              </div>
                              <span className={sm.badgeClass}>{sm.label}</span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <div className="cc-panel">
                    <div className="cc-panel-head">
                      <h2 className="cc-panel-title">
                        <Megaphone className="w-4 h-4 inline mr-1.5" style={{ color: 'var(--cc-gold)' }} />
                        Recent Admin Feedback &amp; Updates
                      </h2>
                      <button
                        type="button"
                        className="cc-btn cc-btn-sm"
                        onClick={() => setActiveSection('announcements')}
                      >
                        All Updates
                      </button>
                    </div>
                    <div className="cc-panel-body">
                      {announcements.length === 0 ? (
                        <div className="cc-empty">
                          <strong>All caught up</strong>
                          <span>No active announcements or feedback right now.</span>
                        </div>
                      ) : (
                        announcements.slice(0, 3).map((ann) => (
                          <div key={ann.id} className="cc-thread-item">
                            <div className="cc-thread-item-head">
                              <strong style={{ color: 'var(--cc-text)' }}>{ann.title}</strong>
                              {ann.priority === 'important' && (
                                <span className="cc-state cc-state-blue">Important</span>
                              )}
                            </div>
                            <p style={{ margin: '4px 0 6px', fontSize: 12.5, color: 'var(--cc-text-secondary)' }}>
                              {ann.body}
                            </p>
                            <span className="cc-meta-line">
                              By {ann.author || ann.author_name || 'RVITians Lead'}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {reportableTargets.length > 0 && (
                <div className="cc-panel" style={{ marginTop: 16 }}>
                  <div className="cc-panel-head">
                    <h2 className="cc-panel-title">Daily Project Report ({todayAttendance.date})</h2>
                    {myReports.some((r) => r.date === todayAttendance.date) ? (
                      <span className="cc-state cc-state-green">Submitted Today</span>
                    ) : (
                      <span className="cc-state cc-state-amber">Pending Today</span>
                    )}
                  </div>
                  <div className="cc-panel-body">
                    <form onSubmit={handleSubmitDailyReport}>
                      <div className="cc-form-grid">
                        <div className="cc-field">
                          <label htmlFor="rep-team">Allocated Project (Team / Solo)</label>
                          <select
                            id="rep-team"
                            className="cc-select"
                            value={
                              reportableTargets.some((t) => t.key === reportTeamId)
                                ? reportTeamId
                                : (reportableTargets[0]?.key || '')
                            }
                            onChange={(e) => setReportTeamId(e.target.value)}
                          >
                            {reportableTargets.map((t) => (
                              <option key={t.key} value={t.key}>
                                {t.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="cc-field">
                          <label htmlFor="rep-prog">Project Progress ({reportProgress}%)</label>
                          <input
                            id="rep-prog"
                            type="range"
                            min={0}
                            max={100}
                            value={reportProgress}
                            onChange={(e) => setReportProgress(Number(e.target.value))}
                            style={{ width: '100%' }}
                          />
                        </div>
                      </div>
                      <div className="cc-field">
                        <label htmlFor="rep-summary">Today&apos;s Work Summary</label>
                        <textarea
                          id="rep-summary"
                          rows={2}
                          className="cc-textarea"
                          placeholder="What did your team accomplish on the allocated project today?"
                          value={reportSummary}
                          onChange={(e) => setReportSummary(e.target.value)}
                          required
                        />
                      </div>
                      <div className="cc-field">
                        <label htmlFor="rep-blockers">Blockers / Dependencies (optional)</label>
                        <input
                          id="rep-blockers"
                          className="cc-input"
                          placeholder="Any blockers or APIs needed..."
                          value={reportBlockers}
                          onChange={(e) => setReportBlockers(e.target.value)}
                        />
                      </div>
                      <button type="submit" className="cc-btn cc-btn-primary" disabled={busy}>
                        <Send className="w-3.5 h-3.5" />
                        Submit Today&apos;s Project Report
                      </button>
                    </form>
                  </div>
                </div>
                )}
              </>
            )}

            {activeSection === 'projects_built' && (
              <>
                <div className="cc-view-head">
                  <div>
                    <h1 className="cc-view-title">Projects Built by Team</h1>
                    <p className="cc-view-sub">
                      Portfolio deliverables built by RVITians squads or individual engineers. Active team allocations remain Unassigned when no client sprint is running.
                    </p>
                  </div>
                  <span className="cc-state cc-state-gold">{portfolioProjects.length} Portfolio Builds</span>
                </div>

                <div className="cc-panel">
                  <div className="cc-table-wrap">
                    {portfolioProjects.length === 0 ? (
                      <div className="cc-empty">
                        <strong>No portfolio projects found</strong>
                      </div>
                    ) : (
                      <table className="cc-table">
                        <thead>
                          <tr>
                            <th>Portfolio Project</th>
                            <th>Build Type</th>
                            <th>Built By (Team or Person)</th>
                            <th>Tech Stack</th>
                          </tr>
                        </thead>
                        <tbody>
                          {portfolioProjects.map((proj) => {
                            const builders = classifyPortfolioBuilders(
                              proj.teamMembers,
                              allTeams.length > 0 ? allTeams : INITIAL_TEAM_GROUPS,
                            );
                            return (
                              <tr key={proj.id}>
                                <td>
                                  <strong>{proj.name}</strong>
                                  <div className="cc-meta-line">
                                    {proj.filterGroup} · {proj.categoryLabel}
                                  </div>
                                </td>
                                <td>
                                  <span className={builders.mode === 'team' ? 'cc-state cc-state-blue' : 'cc-state cc-state-green'}>
                                    {builders.mode === 'team' ? 'Team Build' : 'Person / Engineers'}
                                  </span>
                                </td>
                                <td>
                                  {builders.teams.length > 0 && (
                                    <div>
                                      <strong>Team: {builders.teams.map((t) => t.name).join(', ')}</strong>
                                      <div className="cc-meta-line">
                                        {builders.teams
                                          .flatMap((t) => t.memberRollNumbers)
                                          .map((roll) => RVIT_TEAM_ROSTER.find((r) => r.rollNumber.toUpperCase() === roll.toUpperCase())?.name || roll)
                                          .join(', ')}
                                      </div>
                                    </div>
                                  )}
                                  {builders.individuals.length > 0 && (
                                    <strong>{builders.individuals.join(', ')}</strong>
                                  )}
                                </td>
                                <td className="cc-meta-line">{proj.stack.join(' · ')}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </>
            )}

            {activeSection === 'tasks' && (
              <>
                <div className="cc-view-head">
                  <div>
                    <h1 className="cc-view-title">My Assigned Tasks</h1>
                    <p className="cc-view-sub">Track sprint deliverables, update status, and submit work for review.</p>
                  </div>
                </div>

                <div className="cc-toolbar">
                  <div className="cc-toolbar-left">
                    <input
                      type="search"
                      className="cc-input"
                      placeholder="Search tasks..."
                      value={taskSearch}
                      onChange={(e) => setTaskSearch(e.target.value)}
                    />
                    <select
                      className="cc-select"
                      value={taskFilter}
                      onChange={(e) => setTaskFilter(e.target.value)}
                    >
                      <option value="all">All Statuses</option>
                      <option value="todo">To Do</option>
                      <option value="in_progress">In Progress</option>
                      <option value="in_review">In Review</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                </div>

                <div className="cc-panel">
                  <div className="cc-table-wrap">
                    {filteredTasks.length === 0 ? (
                      <div className="cc-empty">
                        <strong>No matching tasks</strong>
                        <span>Try clearing your search or status filter.</span>
                      </div>
                    ) : (
                      <table className="cc-table">
                        <thead>
                          <tr>
                            <th>Code</th>
                            <th>Task &amp; Project</th>
                            <th>Priority</th>
                            <th>Status</th>
                            <th>Due</th>
                            <th className="num">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredTasks.map((t) => {
                            const sm = taskStatusMeta(t.status);
                            return (
                              <tr
                                key={t.id}
                                className="cc-row-click"
                                onClick={() => {
                                  setSelectedTask(t);
                                  setDeliverableUrl(t.deliverable_url || '');
                                  setDeliverableNotes(t.deliverable_notes || '');
                                }}
                              >
                                <td className="cc-tabular">{t.task_code || `TSK-${t.id}`}</td>
                                <td>
                                  <strong>{t.title}</strong>
                                  <div className="cc-meta-line">{t.project_name || t.track || 'RVITians'}</div>
                                </td>
                                <td>
                                  <span className={priorityBadgeClass(t.priority)} style={{ textTransform: 'capitalize' }}>
                                    {t.priority}
                                  </span>
                                </td>
                                <td>
                                  <span className={sm.badgeClass}>{sm.label}</span>
                                </td>
                                <td className="cc-tabular">{t.due_date || '—'}</td>
                                <td className="num" onClick={(e) => e.stopPropagation()}>
                                  <button
                                    type="button"
                                    className="cc-btn cc-btn-sm"
                                    onClick={() => {
                                      setSelectedTask(t);
                                      setDeliverableUrl(t.deliverable_url || '');
                                      setDeliverableNotes(t.deliverable_notes || '');
                                    }}
                                  >
                                    Open
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </>
            )}

            {activeSection === 'projects' && (
              <>
                <div className="cc-view-head">
                  <div>
                    <h1 className="cc-view-title">My Team &amp; Projects</h1>
                    <p className="cc-view-sub">
                      Your assigned squad(s), teammates, solo allocations, and active client builds.
                    </p>
                  </div>
                  <span className="cc-state cc-state-blue">
                    Work Mode: {workMode === 'both' ? 'Team & Solo' : workMode === 'solo' ? 'Solo' : 'Team'}
                  </span>
                </div>

                {soloProjects.length > 0 && (
                  <div className="cc-panel" style={{ marginBottom: 16 }}>
                    <div className="cc-panel-head">
                      <h2 className="cc-panel-title">My Solo Allocated Projects ({soloProjects.length})</h2>
                      <span className="cc-state cc-state-green">Individual</span>
                    </div>
                    <div className="cc-panel-body">
                      <div className="cc-actions-row" style={{ flexWrap: 'wrap' }}>
                        {soloProjects.map((sp) => (
                          <span key={sp} className="cc-state cc-state-blue">
                            {sp}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div className="cc-panel" style={{ marginBottom: 16 }}>
                  <div className="cc-panel-head">
                    <h2 className="cc-panel-title">My Team(s) ({myTeams.length})</h2>
                    <span className="cc-state cc-state-gold">{myTeams.length} Assigned</span>
                  </div>
                  <div className="cc-panel-body">
                    {myTeams.length === 0 ? (
                      <div className="cc-empty">
                        <strong>No team assigned yet.</strong>
                        <span>
                          {soloProjects.length > 0
                            ? 'You are currently working on solo allocated project(s).'
                            : 'You are currently available on the bench.'}
                        </span>
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gap: 14 }}>
                        {myTeams.map((team) => {
                          const leaderRoll = (team.leaderRollNumber || '').toUpperCase();
                          const memberRolls = Array.from(
                            new Set([leaderRoll, ...(team.memberRollNumbers || []).map((r) => (r || '').toUpperCase())].filter(Boolean)),
                          );
                          return (
                            <div key={team.id} className="cc-panel">
                              <div className="cc-panel-head">
                                <div>
                                  <h3 className="cc-panel-title">{team.name}</h3>
                                  <span className="cc-meta-line">
                                    Allocated Project:{' '}
                                    <strong style={{ color: 'var(--cc-text)' }}>
                                      {team.projectName || 'Available — Bench'}
                                    </strong>
                                  </span>
                                </div>
                                <span className={`cc-state ${team.projectName ? 'cc-state-blue' : 'cc-state-green'}`}>
                                  {team.projectName ? 'On Project' : 'Available'}
                                </span>
                              </div>
                              <div className="cc-table-wrap">
                                <table className="cc-table">
                                  <thead>
                                    <tr>
                                      <th>Member</th>
                                      <th>Roll / ID</th>
                                      <th>Role</th>
                                      <th>Department</th>
                                      <th>Availability</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {memberRolls.map((mr) => {
                                      const info = roster.find((r) => (r.employee_code || '').toUpperCase() === mr);
                                      const isLeader = mr === leaderRoll;
                                      const isMe = mr === (profile.rollNumber || '').toUpperCase();
                                      const av = availabilityMeta(info?.availability_status || 'available');
                                      return (
                                        <tr key={mr}>
                                          <td>
                                            <strong style={{ fontSize: 13.5 }}>
                                              {info?.full_name || mr}
                                              {isMe ? ' (You)' : ''}
                                            </strong>
                                            {isLeader && (
                                              <span className="cc-state cc-state-amber" style={{ marginLeft: 8 }}>
                                                Team Leader
                                              </span>
                                            )}
                                          </td>
                                          <td><code>{mr}</code></td>
                                          <td>{info?.designation_title || (isLeader ? 'Team Leader' : 'Team Member')}</td>
                                          <td>{info?.department_name || 'Engineering'}</td>
                                          <td>
                                            <span className={av.badgeClass}>{av.label}</span>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <div className="cc-grid-2">
                  {projects.length === 0 ? (
                    <div className="cc-panel">
                      <div className="cc-empty">
                        <strong>No active project cards linked yet</strong>
                        <span>Live client &amp; internal RVITians builds linked to your account will appear here.</span>
                      </div>
                    </div>
                  ) : (
                    projects.map((p) => (
                      <div key={p.id} className="cc-panel">
                        <div className="cc-panel-head">
                          <div>
                            <span className="cc-meta-line cc-tabular">{p.project_code || 'PRJ'}</span>
                            <h2 className="cc-panel-title">{p.title}</h2>
                          </div>
                          <span className="cc-state cc-state-gold" style={{ textTransform: 'capitalize' }}>
                            {(p.status || 'active').replace(/_/g, ' ')}
                          </span>
                        </div>
                        <div className="cc-panel-body">
                          <p className="cc-meta-line" style={{ marginBottom: 10 }}>
                            Client: <strong style={{ color: 'var(--cc-text)' }}>{p.client_name || 'RVITians'}</strong>
                            {p.target_date ? ` · Target: ${p.target_date}` : ''}
                          </p>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                            <span>Delivery Progress</span>
                            <strong className="cc-tabular">{p.progress_percent ?? 0}%</strong>
                          </div>
                          <div className="cc-progress">
                            <div className="cc-progress-bar" style={{ width: `${p.progress_percent ?? 0}%` }} />
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}

            {activeSection === 'announcements' && (
              <>
                <div className="cc-view-head">
                  <div>
                    <h1 className="cc-view-title">Team Announcements</h1>
                    <p className="cc-view-sub">Sprint notices, release schedules, and leadership updates.</p>
                  </div>
                </div>
                <div className="cc-panel">
                  <div className="cc-panel-body">
                    {announcements.length === 0 ? (
                      <div className="cc-empty">
                        <strong>No announcements yet</strong>
                      </div>
                    ) : (
                      announcements.map((ann) => (
                        <div key={ann.id} className="cc-thread-item">
                          <div className="cc-thread-item-head">
                            <strong style={{ fontSize: 14, color: 'var(--cc-text)' }}>{ann.title}</strong>
                            {ann.priority === 'important' && (
                              <span className="cc-state cc-state-blue">
                                <Sparkles className="w-3 h-3" /> Important
                              </span>
                            )}
                          </div>
                          <p style={{ margin: '6px 0 8px', color: 'var(--cc-text-secondary)' }}>{ann.body}</p>
                          <span className="cc-meta-line">
                            Posted by {(ann as unknown as { created_by_name?: string }).created_by_name || ann.author || ann.author_name || 'RVITians Lead'} ·{' '}
                            {(() => {
                              const raw = (ann as unknown as { published_at?: string }).published_at || ann.created_at;
                              const dt = raw ? new Date(String(raw).replace(' ', 'T')) : null;
                              return dt && !Number.isNaN(dt.getTime()) ? dt.toLocaleDateString() : 'Recent';
                            })()}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {canManageTeams && (
                <div className="cc-panel" style={{ marginTop: 16 }}>
                  <div className="cc-panel-head">
                    <h2 className="cc-panel-title">Admins Channel (#admins-only)</h2>
                    <span className="cc-state cc-state-gold">Admins &amp; Super Admin Only</span>
                  </div>
                  <div className="cc-panel-body">
                    {channelMessages.filter((m) => m.channelId === 'admins-only').length === 0 ? (
                      <div className="cc-empty">
                        <strong>No messages in #admins-only yet.</strong>
                      </div>
                    ) : (
                      channelMessages
                        .filter((m) => m.channelId === 'admins-only')
                        .map((msg) => (
                          <div key={msg.id} className="cc-thread-item">
                            <div className="cc-thread-item-head">
                              <span>
                                <strong style={{ color: 'var(--cc-text)', marginRight: 6 }}>{msg.author}</strong>
                                {msg.role}
                              </span>
                              <span className="cc-meta-line">
                                {(() => {
                                  const dt = msg.timestamp ? new Date(msg.timestamp) : null;
                                  return dt && !Number.isNaN(dt.getTime()) ? dt.toLocaleString() : msg.timestamp;
                                })()}
                              </span>
                            </div>
                            <p style={{ margin: '4px 0 0', fontSize: 13.5 }}>{msg.body}</p>
                          </div>
                        ))
                    )}
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const text = crewChannelDraft.trim();
                        if (!text) return;
                        const res = await crewFetch<{ message?: typeof channelMessages[number]; messages?: typeof channelMessages }>(
                          '/api/rvit/crew/channels',
                          {
                            method: 'POST',
                            headers: { 'X-CSRF-Token': csrfToken },
                            body: JSON.stringify({ channelId: 'admins-only', body: text }),
                          },
                        );
                        if (!res.ok) {
                          pushToast(res.data.error || 'Failed to send message.', 'error');
                          return;
                        }
                        if (Array.isArray(res.data.messages)) {
                          setChannelMessages(res.data.messages);
                        } else if (res.data.message) {
                          setChannelMessages((prev) => [...prev, res.data.message!]);
                        }
                        setCrewChannelDraft('');
                      }}
                      style={{ display: 'flex', gap: 8, marginTop: 12 }}
                    >
                      <input
                        type="text"
                        className="cc-input"
                        style={{ flex: 1 }}
                        value={crewChannelDraft}
                        onChange={(e) => setCrewChannelDraft(e.target.value)}
                        placeholder="Message #admins-only..."
                      />
                      <button type="submit" className="cc-btn cc-btn-primary">
                        <Send className="w-3.5 h-3.5" />
                        <span>Send</span>
                      </button>
                    </form>
                  </div>
                </div>
                )}
              </>
            )}

            {activeSection === 'docs' && (
              <>
                <div className="cc-view-head">
                  <div>
                    <h1 className="cc-view-title">Shared Documents &amp; Runbooks</h1>
                    <p className="cc-view-sub">Engineering standards, delivery checklists, and onboarding guides.</p>
                  </div>
                </div>
                <div className="cc-panel">
                  <div className="cc-panel-body">
                    <div className="cc-empty">
                      <strong>No shared documents published yet</strong>
                      <span>
                        Engineering runbooks, SOPs, and onboarding guides will appear here once published to the backend repository.
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeSection === 'directory' && (
              <>
                <div className="cc-view-head">
                  <div>
                    <h1 className="cc-view-title">
                      {canManageTeams ? 'RVITians Team Directory' : 'Cross-Team Pulse — Who Is Doing What'}
                    </h1>
                    <p className="cc-view-sub">
                      {canManageTeams
                        ? 'Connect with teammates across Engineering, Cloud, AI, and Design.'
                        : 'See active teams, allotted projects, and what teammates are working on for cross-team coordination.'}
                    </p>
                  </div>
                </div>

                {allTeams.length > 0 && (
                  <div className="cc-panel cc-panel-gold" style={{ marginBottom: 16 }}>
                    <div className="cc-panel-head">
                      <h2 className="cc-panel-title">Active Teams &amp; Ongoing Projects</h2>
                      <span className="cc-state cc-state-gold">{allTeams.length} Teams</span>
                    </div>
                    <div className="cc-panel-body">
                      <div className="cc-grid-2" style={{ marginBottom: 0 }}>
                        {allTeams.map((t) => (
                          <div key={t.id} className="cc-thread-item" style={{ marginBottom: 0 }}>
                            <div className="cc-thread-item-head">
                              <strong style={{ color: 'var(--cc-text)' }}>{t.name}</strong>
                              <span className={t.projectName ? 'cc-state cc-state-gold' : 'cc-state cc-state-green'}>
                                {t.projectName ? `Ongoing: ${t.projectName}` : 'Available (Free)'}
                              </span>
                            </div>
                            <span className="cc-meta-line">
                              Lead: <strong>{t.leaderRollNumber}</strong> · Members: {t.memberRollNumbers.join(', ')}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                <div className="cc-toolbar">
                  <div className="cc-toolbar-left">
                    <div className="cc-search-wrap" style={{ width: 220 }}>
                      <Search className="w-3.5 h-3.5 cc-search-icon" />
                      <input
                        type="search"
                        className="cc-search-input"
                        placeholder="Search crew or skills..."
                        value={dirSearch}
                        onChange={(e) => setDirSearch(e.target.value)}
                      />
                    </div>
                    <select className="cc-select" value={dirDept} onChange={(e) => setDirDept(e.target.value)}>
                      <option value="all">All Departments</option>
                      {departments.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="cc-grid-2">
                  {filteredRoster.map((m) => {
                    const av = availabilityMeta(m.availability_status || 'available');
                    return (
                      <div key={m.id} className="cc-panel">
                        <div className="cc-panel-body">
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <span className="cc-avatar">{getInitials(m.full_name)}</span>
                              <div>
                                <strong style={{ display: 'block', fontSize: 14 }}>{m.full_name}</strong>
                                <span className="cc-meta-line">{m.designation_title || 'Crew Member'}</span>
                              </div>
                            </div>
                            <span className={av.badgeClass}>{av.label}</span>
                          </div>
                          <div className="cc-meta-line" style={{ marginTop: 10, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                            <span><Crown className="w-3 h-3 inline mr-1" style={{ color: 'var(--cc-gold)' }} />{m.department_name || 'Engineering'}</span>
                            {(m.academic_year || m.branch) && (
                              <span>{[m.academic_year, m.branch].filter(Boolean).join(' · ')}</span>
                            )}
                            {m.current_project && <span>Project: <strong style={{ color: 'var(--cc-text)' }}>{m.current_project}</strong></span>}
                            {m.location && <span><MapPin className="w-3 h-3 inline mr-1" />{m.location}</span>}
                          </div>
                          {m.bio && (
                            <p style={{ margin: '8px 0 0', fontSize: 12.5, color: 'var(--cc-text-secondary)', lineHeight: 1.45 }}>
                              {m.bio}
                            </p>
                          )}
                          {Array.isArray(m.skills) && m.skills.length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                              {m.skills.slice(0, 5).map((sk) => (
                                <span key={sk} className="cc-state cc-state-neutral">{sk}</span>
                              ))}
                            </div>
                          )}
                          {(m.portfolio_url || m.github_url || m.linkedin_url) && (
                            <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                              {m.portfolio_url && (
                                <a href={m.portfolio_url} target="_blank" rel="noreferrer" className="cc-btn cc-btn-sm">
                                  <Globe className="w-3.5 h-3.5" /> Portfolio
                                </a>
                              )}
                              {m.github_url && (
                                <a href={m.github_url} target="_blank" rel="noreferrer" className="cc-btn cc-btn-sm">
                                  <Github className="w-3.5 h-3.5" /> GitHub
                                </a>
                              )}
                              {m.linkedin_url && (
                                <a href={m.linkedin_url} target="_blank" rel="noreferrer" className="cc-btn cc-btn-sm">
                                  <Linkedin className="w-3.5 h-3.5" /> LinkedIn
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {activeSection === 'team_ops' && canViewAdminOps && (
              <>
                <div className="cc-view-head">
                  <div>
                    <h1 className="cc-view-title">Teams, Roles &amp; Daily Attendance</h1>
                    <p className="cc-view-sub">
                      {canManageTeams
                        ? `Manage project teams, assign Team Leaders, toggle Solo vs Team work, and track today’s attendance (${todayDate}).`
                        : `View-only Admin overview for Team Leaders (${todayDate}) — contact an Admin or Super Admin to modify teams or roles.`}
                    </p>
                  </div>
                  {!canManageTeams && <span className="cc-state cc-state-gold">View-Only (Team Leader)</span>}
                </div>

                <div className="cc-kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))' }}>
                  <div className="cc-kpi-card" style={{ cursor: 'default' }}>
                    <span className="cc-kpi-label">Present Today</span>
                    <span className="cc-kpi-val" style={{ color: 'var(--cc-green)' }}>
                      {opsMembers.filter((m) => m.attendance?.status === 'present').length}
                    </span>
                    <span className="cc-kpi-meta">Marked present on {todayDate}</span>
                  </div>
                  <div className="cc-kpi-card" style={{ cursor: 'default' }}>
                    <span className="cc-kpi-label">Absent Today</span>
                    <span className="cc-kpi-val" style={{ color: 'var(--cc-red)' }}>
                      {opsMembers.filter((m) => m.attendance?.status !== 'present').length}
                    </span>
                    <span className="cc-kpi-meta">Not logged in / marked yet</span>
                  </div>
                  <div className="cc-kpi-card" style={{ cursor: 'default' }}>
                    <span className="cc-kpi-label">Active Project Teams</span>
                    <span className="cc-kpi-val" style={{ color: 'var(--cc-gold)' }}>{opsTeams.length}</span>
                    <span className="cc-kpi-meta">Allotted to live projects</span>
                  </div>
                  <div className="cc-kpi-card" style={{ cursor: 'default' }}>
                    <span className="cc-kpi-label">Solo Contributors</span>
                    <span className="cc-kpi-val">{opsMembers.filter((m) => m.workMode === 'solo').length}</span>
                    <span className="cc-kpi-meta">Working independently</span>
                  </div>
                </div>

                <div className="cc-grid-2">
                  {canManageTeams && (
                  <form className="cc-panel cc-panel-gold" onSubmit={handleCreateTeam}>
                    <div className="cc-panel-head">
                      <h2 className="cc-panel-title">Create &amp; Allot Project Team</h2>
                    </div>
                    <div className="cc-panel-body">
                      {needsPasswordChange && (
                        <div className="cc-alert cc-alert-info" role="alert" style={{ marginBottom: 14 }}>
                          You are using the temporary crew password. Please choose a personal password now.
                        </div>
                      )}
                      <div className="cc-field">
                        <label htmlFor="ops-team-name">Team Name</label>
                        <input
                          id="ops-team-name"
                          className="cc-input"
                          placeholder="e.g. Vanguard Web Pod"
                          value={newTeamName}
                          onChange={(e) => setNewTeamName(e.target.value)}
                          required
                        />
                      </div>
                      <div className="cc-field">
                        <label htmlFor="ops-team-proj">Allotted Project (optional — leave empty if Free)</label>
                        <input
                          id="ops-team-proj"
                          list="ops-proj-list"
                          className="cc-input"
                          placeholder="Leave empty for Available / Free team..."
                          value={newTeamProject}
                          onChange={(e) => setNewTeamProject(e.target.value)}
                        />
                        <datalist id="ops-proj-list">
                          {opsProjects.map((p) => (
                            <option key={p.id} value={p.title} />
                          ))}
                        </datalist>
                      </div>
                      <div className="cc-field">
                        <label htmlFor="ops-team-lead">Team Leader (gets Admin-level team access)</label>
                        <select
                          id="ops-team-lead"
                          className="cc-select"
                          value={newTeamLeader}
                          onChange={(e) => setNewTeamLeader(e.target.value)}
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
                        <div style={{ maxHeight: 150, overflowY: 'auto', display: 'grid', gap: 6, padding: 8, border: '1px solid var(--cc-border)', borderRadius: 8 }}>
                          {opsMembers.map((m) => {
                            const checked = newTeamMembers.includes(m.rollNumber);
                            return (
                              <label key={m.rollNumber} className="cc-check-row">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={(e) => {
                                    setNewTeamMembers((prev) =>
                                      e.target.checked ? [...prev, m.rollNumber] : prev.filter((r) => r !== m.rollNumber),
                                    );
                                  }}
                                />
                                <span>
                                  {m.name}{' '}
                                  <span className="cc-meta-line">
                                    ({m.rollNumber} · {isTeamPositionLabel(m.role) ? 'No work role' : m.role || 'No work role'})
                                  </span>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                      <button type="submit" className="cc-btn cc-btn-gold" disabled={busy}>
                        Create &amp; Allot Team
                      </button>
                    </div>
                  </form>
                  )}

                  <div className="cc-panel">
                    <div className="cc-panel-head">
                      <h2 className="cc-panel-title">
                        {canManageTeams ? 'Allocate Project to Existing Team' : 'Project Teams & Status'}
                      </h2>
                    </div>
                    <div className="cc-panel-body">
                      {canManageTeams && (
                      <form onSubmit={handleAllocateProject} style={{ marginBottom: 14, paddingBottom: 14, borderBottom: '1px solid var(--cc-border)' }}>
                        <div className="cc-field">
                          <label htmlFor="ops-alloc-team">Select Existing Team (by current status)</label>
                          <select
                            id="ops-alloc-team"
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
                          <label htmlFor="ops-alloc-proj">Project to Allocate (leave blank to release team)</label>
                          <input
                            id="ops-alloc-proj"
                            list="ops-proj-list"
                            className="cc-input"
                            placeholder="Select or enter project..."
                            value={allocProjectName}
                            onChange={(e) => setAllocProjectName(e.target.value)}
                          />
                        </div>
                        <button type="submit" className="cc-btn cc-btn-gold" disabled={busy}>
                          Allocate / Update Team Project
                        </button>
                      </form>
                      )}
                      {opsTeams.length === 0 ? (
                        <div className="cc-empty"><strong>No teams created yet</strong></div>
                      ) : (
                        opsTeams.map((t) => (
                          <div key={t.id} className="cc-thread-item">
                            <div className="cc-thread-item-head">
                              <strong style={{ color: 'var(--cc-text)', fontSize: 14 }}>{t.name}</strong>
                              <span className={t.projectName ? 'cc-state cc-state-gold' : 'cc-state cc-state-green'}>
                                {t.projectName ? `Ongoing: ${t.projectName}` : 'Free / Available'}
                              </span>
                            </div>
                            <div className="cc-meta-line" style={{ marginTop: 4 }}>
                              Leader: <strong style={{ color: 'var(--cc-text)' }}>{t.leaderRollNumber}</strong> · Members: {t.memberRollNumbers.join(', ')}
                            </div>
                            {canManageTeams && (
                            <div style={{ marginTop: 8 }}>
                              <button type="button" className="cc-btn cc-btn-sm cc-btn-danger" onClick={() => void handleDeleteTeam(t.id)}>
                                Remove Team
                              </button>
                            </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                <div className="cc-panel cc-panel-gold" style={{ marginTop: 16 }}>
                  <div className="cc-panel-head">
                    <h2 className="cc-panel-title">Team Progress &amp; Active Work Tracker</h2>
                    <span className="cc-state cc-state-gold">{opsTeams.length} Teams</span>
                  </div>
                  <div className="cc-panel-body">
                    {opsTeams.length === 0 ? (
                      <div className="cc-empty"><strong>No teams configured yet</strong></div>
                    ) : (
                      <div className="cc-grid-2" style={{ marginBottom: 0 }}>
                        {opsTeams.map((t) => {
                          const latestRep = opsReports.find(
                            (r) => r.teamId === t.id || (r.teamName || '').toLowerCase() === (t.name || '').toLowerCase(),
                          );
                          const pct = latestRep ? latestRep.progressPercent : 0;
                          return (
                            <div key={t.id} className="cc-thread-item" style={{ marginBottom: 0 }}>
                              <div className="cc-thread-item-head">
                                <strong style={{ color: 'var(--cc-text)' }}>{t.name}</strong>
                                <span className={t.projectName ? 'cc-state cc-state-gold' : 'cc-state cc-state-green'}>
                                  {t.projectName ? `Working on: ${t.projectName}` : 'Free / Available'}
                                </span>
                              </div>
                              <div className="cc-meta-line" style={{ marginBottom: 6 }}>
                                Lead: <strong>{t.leaderRollNumber}</strong> · {t.memberRollNumbers.length} members
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                                <span style={{ color: 'var(--cc-text-secondary)' }}>
                                  {latestRep ? `Latest (${latestRep.date}): ${latestRep.summary}` : 'No daily report submitted yet'}
                                </span>
                                <strong className="cc-tabular" style={{ marginLeft: 8 }}>{pct}%</strong>
                              </div>
                              <div className="cc-progress">
                                <div className="cc-progress-bar" style={{ width: `${pct}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <div className="cc-panel" style={{ marginTop: 16 }}>
                  <div className="cc-panel-head">
                    <h2 className="cc-panel-title">Daily Project Reports ({opsReports.length})</h2>
                  </div>
                  <div className="cc-panel-body">
                    {opsReports.length === 0 ? (
                      <div className="cc-empty"><strong>No daily project reports submitted yet</strong></div>
                    ) : (
                      opsReports.map((r) => (
                        <div key={r.id} className="cc-thread-item">
                          <div className="cc-thread-item-head">
                            <strong style={{ color: 'var(--cc-text)' }}>{r.teamName} · {r.projectName}</strong>
                            <span className="cc-state cc-state-gold">{r.date} · {r.progressPercent}%</span>
                          </div>
                          <p style={{ margin: '4px 0', color: 'var(--cc-text-secondary)' }}>{r.summary}</p>
                          {r.blockers && <div className="cc-meta-line" style={{ color: 'var(--cc-amber)' }}>Blockers: {r.blockers}</div>}
                          <div className="cc-meta-line">Submitted by {r.submittedByName} ({r.submittedByRoll})</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="cc-panel" style={{ marginTop: 16 }}>
                  <div className="cc-panel-head" style={{ flexWrap: 'wrap', gap: 10 }}>
                    <h2 className="cc-panel-title">Employee Attendance, Work Roles &amp; Work Mode ({todayDate})</h2>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                      {canEnterAttendance && opsMembers.length > 0 && (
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
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark All Present</span>
                        </button>
                      )}
                      {canManageTeams && (
                      <form onSubmit={(e) => void handleAddCustomWorkRole(e)} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <input
                          type="text"
                          className="cc-input"
                          style={{ width: 190, height: 30, fontSize: 12 }}
                          placeholder="New work role (e.g. FSD, AI Engineer)"
                          value={newWorkRoleName}
                          onChange={(e) => setNewWorkRoleName(e.target.value)}
                          aria-label="New work role name"
                        />
                        <button type="submit" className="cc-btn cc-btn-sm cc-btn-primary" disabled={!newWorkRoleName.trim()}>
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Add Role</span>
                        </button>
                          </form>
                      )}
                    </div>
                  </div>
                  {canManageTeams && (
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
                      <span className="cc-meta-line" style={{ fontWeight: 600 }}>Work Roles:</span>
                      {workRoles.map((wr) =>
                        editingWorkRole === wr ? (
                          <span key={wr} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <input
                              type="text"
                              className="cc-input"
                              style={{ width: 150, height: 26, fontSize: 12, padding: '2px 8px' }}
                              value={editingWorkRoleDraft}
                              onChange={(e) => setEditingWorkRoleDraft(e.target.value)}
                              aria-label={`Edit work role ${wr}`}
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
                              title={`Edit work role ${wr}`}
                              aria-label={`Edit work role ${wr}`}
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
                              title={`Remove work role ${wr}`}
                              aria-label={`Remove work role ${wr}`}
                              style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 700, lineHeight: 1, padding: '0 2px' }}
                              onClick={() => void handleDeleteWorkRole(wr)}
                            >
                              ×
                            </button>
                          </span>
                        ),
                      )}
                    </div>
                  )}
                  <div className="cc-table-wrap">
                    <table className="cc-table">
                      <thead>
                        <tr>
                          <th>Employee</th>
                          <th>Attendance Today</th>
                          <th>Work Role</th>
                          <th>Access Role</th>
                          <th>Work Mode</th>
                          <th>Allotted Project</th>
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
                          <tr key={m.rollNumber}>
                            <td>
                              <strong>{m.name}</strong>
                              <div className="cc-meta-line">{m.rollNumber} · {m.department}</div>
                            </td>
                            <td>
                              {canEnterAttendance ? (
                                <select
                                  aria-label={`Attendance for ${m.name}`}
                                  className="cc-select"
                                  style={{ width: 112, height: 30, fontSize: 12 }}
                                  value={m.attendance?.status === 'present' ? 'present' : 'absent'}
                                  onChange={(e) =>
                                    void handleSetMemberAttendance(m.rollNumber, e.target.value as 'present' | 'absent')
                                  }
                                >
                                  <option value="present">Present</option>
                                  <option value="absent">Absent</option>
                                </select>
                              ) : (
                                <span className={m.attendance?.status === 'present' ? 'cc-state cc-state-green' : 'cc-state cc-state-red'}>
                                  {m.attendance?.status === 'present' ? 'Present' : 'Absent'}
                                </span>
                              )}
                              {m.attendance?.markedAt && (
                                <div className="cc-meta-line">
                                  {new Date(m.attendance.markedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </div>
                              )}
                            </td>
                            <td>
                              {canManageTeams ? (
                                <select
                                  aria-label={`Work role for ${m.name}`}
                                  className="cc-select"
                                  style={{ width: 170, height: 30, fontSize: 12 }}
                                  value={currentWorkRole || ''}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    if (val) void handleUpdateMemberOps(m.rollNumber, { workRole: val });
                                  }}
                                >
                                  <option value="">Select Work Role...</option>
                                  {roleOptions.map((wr) => (
                                    <option key={wr} value={wr}>
                                      {wr}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span className="cc-state cc-state-neutral">
                                  {currentWorkRole || 'Unassigned'}
                                </span>
                              )}
                            </td>
                            <td>
                              {(m.rollNumber || '').toUpperCase() === 'RVIT-STAFF-001' ? (
                                <span className="cc-state cc-state-gold">Main Super Admin · Protected</span>
                              ) : m.accessRole === 'super_admin' && accessRole !== 'super_admin' ? (
                                <span className="cc-state cc-state-gold">Super Admin</span>
                              ) : canManageTeams ? (
                                <select
                                  className="cc-select"
                                  style={{ width: 145, height: 30 }}
                                  value={m.accessRole}
                                  onChange={(e) => void handleUpdateMemberOps(m.rollNumber, { accessRole: e.target.value })}
                                >
                                  {accessRole === 'super_admin' && <option value="super_admin">Super Admin</option>}
                                  {accessRole === 'super_admin' && <option value="admin">Admin</option>}
                                  <option value="team_leader">Team Leader</option>
                                  <option value="member">Member</option>
                                </select>
                              ) : (
                                <span className="cc-state cc-state-neutral" style={{ textTransform: 'capitalize' }}>
                                  {(m.accessRole || 'member').replace('_', ' ')}
                                </span>
                              )}
                            </td>
                            <td>
                              {canManageTeams ? (
                              <select
                                className="cc-select"
                                style={{ width: 135, height: 30 }}
                                value={m.workMode}
                                onChange={(e) => void handleUpdateMemberOps(m.rollNumber, { workMode: e.target.value as 'team' | 'solo' | 'both' })}
                              >
                                <option value="team">Team</option>
                                <option value="solo">Solo</option>
                                <option value="both">Team &amp; Solo</option>
                              </select>
                              ) : (
                                <span className="cc-state cc-state-neutral" style={{ textTransform: 'capitalize' }}>
                                  {m.workMode}
                                </span>
                              )}
                            </td>
                            <td>{m.currentProject || 'Unassigned'}</td>
                          </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {activeSection === 'recruitment' && canViewAdminOps && (
              <>
                <div className="cc-view-head">
                  <div>
                    <h1 className="cc-view-title">People &amp; Recruitment (ATS)</h1>
                    <p className="cc-view-sub">
                      {canManageTeams
                        ? 'Review incoming career applications and view active hiring positions.'
                        : 'View-only Recruitment overview for Team Leaders.'}
                    </p>
                  </div>
                  {!canManageTeams && <span className="cc-state cc-state-gold">View-Only (Team Leader)</span>}
                </div>

                <div className="cc-kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
                  <div className="cc-kpi-card" style={{ cursor: 'default' }}>
                    <span className="cc-kpi-label">Career Applications</span>
                    <span className="cc-kpi-val">{careersList.length}</span>
                    <span className="cc-kpi-meta">Total candidate submissions</span>
                  </div>
                  <div className="cc-kpi-card" style={{ cursor: 'default' }}>
                    <span className="cc-kpi-label">Open Positions</span>
                    <span className="cc-kpi-val" style={{ color: 'var(--cc-gold)' }}>
                      {positionsList.filter((p) => p.isOpen).length}
                    </span>
                    <span className="cc-kpi-meta">{positionsList.length} total tracks</span>
                  </div>
                </div>

                <div className="cc-grid-2">
                  <div className="cc-panel">
                    <div className="cc-panel-head">
                      <h2 className="cc-panel-title">Career Applications ({careersList.length})</h2>
                    </div>
                    <div className="cc-table-wrap">
                      {careersList.length === 0 ? (
                        <div className="cc-empty"><strong>No career applications yet</strong></div>
                      ) : (
                        <table className="cc-table">
                          <thead>
                            <tr>
                              <th>Candidate</th>
                              <th>Role</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {careersList.map((c) => (
                              <tr key={c.referenceId}>
                                <td>
                                  <strong>{c.fullName}</strong>
                                  <div className="cc-meta-line">{c.email} · {c.referenceId}</div>
                                </td>
                                <td>{c.role}</td>
                                <td>
                                  {canManageTeams ? (
                                  <select
                                    className="cc-select"
                                    style={{ width: 130, height: 28, fontSize: 12 }}
                                    value={c.status}
                                    onChange={async (e) => {
                                      const nextStatus = e.target.value;
                                      const res = await crewFetch(`/api/rvit/crew/careers/${encodeURIComponent(c.referenceId)}`, {
                                        method: 'PATCH',
                                        headers: { 'X-CSRF-Token': csrfToken },
                                        body: JSON.stringify({ status: nextStatus }),
                                      });
                                      if (res.ok) {
                                        setCareersList((prev) =>
                                          prev.map((item) => (item.referenceId === c.referenceId ? { ...item, status: nextStatus } : item)),
                                        );
                                        pushToast(`Updated ${c.fullName} to ${nextStatus}.`, 'success');
                                      }
                                    }}
                                  >
                                    <option value="new">New</option>
                                    <option value="shortlisted">Shortlisted</option>
                                    <option value="interviewing">Interviewing</option>
                                    <option value="hired">Hired</option>
                                    <option value="rejected">Rejected</option>
                                  </select>
                                  ) : (
                                    <span className="cc-state cc-state-neutral" style={{ textTransform: 'capitalize' }}>
                                      {c.status}
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>

                  <div className="cc-panel cc-panel-gold">
                    <div className="cc-panel-head">
                      <h2 className="cc-panel-title">Open Hiring Positions</h2>
                    </div>
                    <div className="cc-panel-body">
                      {positionsList.length === 0 ? (
                        <div className="cc-empty"><strong>No open positions configured</strong></div>
                      ) : (
                        positionsList.map((pos) => (
                          <div key={pos.id} className="cc-breakdown-row">
                            <div>
                              <strong>{pos.title}</strong>
                              <div className="cc-meta-line">{pos.department} · {pos.type}</div>
                            </div>
                            <span className={pos.isOpen ? 'cc-state cc-state-green' : 'cc-state cc-state-neutral'}>
                              {pos.isOpen ? 'Open' : 'Closed'}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeSection === 'profile' && (
              <div className="cc-grid-2">
                <form onSubmit={handleSaveProfile}>
                  <div className="cc-panel">
                    <div className="cc-panel-head">
                      <h2 className="cc-panel-title">Profile Details</h2>
                      <span className="cc-state cc-state-gold">{completionPct}% Complete</span>
                    </div>
                    <div className="cc-panel-body">
                      <div className="cc-form-grid">
                        <div className="cc-field">
                          <label>Roll number / login ID</label>
                          <input className="cc-input" value={profile.rollNumber} readOnly />
                        </div>
                        <div className="cc-field">
                          <label htmlFor="crew-name">Full Name</label>
                          <input
                            id="crew-name"
                            className="cc-input"
                            value={profile.name}
                            onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                          />
                        </div>
                        <div className="cc-field">
                          <label htmlFor="crew-year">Year</label>
                          <select
                            id="crew-year"
                            className="cc-select"
                            value={profile.year}
                            onChange={(e) => setProfile({ ...profile, year: e.target.value })}
                          >
                            <option>1st Year</option>
                            <option>2nd Year</option>
                            <option>3rd Year</option>
                            <option>4th Year</option>
                          </select>
                        </div>
                        <div className="cc-field">
                          <label htmlFor="crew-branch">Branch</label>
                          <select
                            id="crew-branch"
                            className="cc-select"
                            value={profile.branch}
                            onChange={(e) => setProfile({ ...profile, branch: e.target.value })}
                          >
                            <option>CSE</option>
                            <option>CSE - AIML</option>
                            <option>CSE - DS</option>
                          </select>
                        </div>
                        <div className="cc-field">
                          <label htmlFor="crew-role">Work Role</label>
                          <select
                            id="crew-role-select"
                            className="cc-select"
                            value={
                              !profile.role.trim()
                                ? ''
                                : workRoles.includes(profile.role.trim())
                                  ? profile.role.trim()
                                  : '__custom__'
                            }
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '__custom__') {
                                if (workRoles.includes(profile.role.trim())) {
                                  setProfile({ ...profile, role: '' });
                                }
                              } else {
                                setProfile({ ...profile, role: val });
                              }
                            }}
                          >
                            <option value="">Select Work Role...</option>
                            {workRoles.map((wr) => (
                              <option key={wr} value={wr}>
                                {wr}
                              </option>
                            ))}
                            <option value="__custom__">Custom / Other Role...</option>
                          </select>
                          <input
                            id="crew-role"
                            className="cc-input"
                            style={{ marginTop: 6 }}
                            placeholder="Or type your work role (e.g. FSD, AI Engineer, UI & UX Engineer)"
                            value={isTeamPositionLabel(profile.role) ? '' : profile.role}
                            onChange={(e) => setProfile({ ...profile, role: e.target.value })}
                          />
                        </div>
                        <div className="cc-field">
                          <label htmlFor="crew-avail">Availability Status</label>
                          <select
                            id="crew-avail"
                            className="cc-select"
                            value={profile.availabilityStatus}
                            onChange={(e) =>
                              setProfile({
                                ...profile,
                                availabilityStatus: e.target.value as CrewProfile['availabilityStatus'],
                              })
                            }
                          >
                            <option value="available">Available</option>
                            <option value="busy">In Sprint / Busy</option>
                            <option value="partially_available">Focus Mode</option>
                            <option value="on_leave">On Leave</option>
                          </select>
                        </div>
                        <div className="cc-field">
                          <label htmlFor="crew-email">Email</label>
                          <input
                            id="crew-email"
                            type="email"
                            className="cc-input"
                            value={profile.email}
                            onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                          />
                        </div>
                        <div className="cc-field">
                          <label htmlFor="crew-phone">Phone</label>
                          <input
                            id="crew-phone"
                            className="cc-input"
                            value={profile.phone}
                            onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                          />
                        </div>
                        <div className="cc-field">
                          <label htmlFor="crew-location">Location</label>
                          <input
                            id="crew-location"
                            className="cc-input"
                            value={profile.location}
                            onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                          />
                        </div>
                        <div className="cc-field">
                          <label htmlFor="crew-portfolio">
                            <Globe className="w-3.5 h-3.5 inline mr-1" />Portfolio URL
                          </label>
                          <input
                            id="crew-portfolio"
                            type="url"
                            className="cc-input"
                            value={profile.portfolioUrl}
                            onChange={(e) => setProfile({ ...profile, portfolioUrl: e.target.value })}
                          />
                        </div>
                        <div className="cc-field">
                          <label htmlFor="crew-github">
                            <Github className="w-3.5 h-3.5 inline mr-1" />GitHub URL
                          </label>
                          <input
                            id="crew-github"
                            type="url"
                            className="cc-input"
                            value={profile.githubUrl}
                            onChange={(e) => setProfile({ ...profile, githubUrl: e.target.value })}
                          />
                        </div>
                        <div className="cc-field">
                          <label htmlFor="crew-linkedin">
                            <Linkedin className="w-3.5 h-3.5 inline mr-1" />LinkedIn URL
                          </label>
                          <input
                            id="crew-linkedin"
                            type="url"
                            className="cc-input"
                            value={profile.linkedinUrl}
                            onChange={(e) => setProfile({ ...profile, linkedinUrl: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="cc-field">
                        <label htmlFor="crew-skills">Skills (comma-separated)</label>
                        <input
                          id="crew-skills"
                          className="cc-input"
                          value={skillsText}
                          onChange={(e) => setSkillsText(e.target.value)}
                          placeholder="React, TypeScript, Cloud, Python"
                        />
                      </div>
                      <div className="cc-field">
                        <label htmlFor="crew-bio">Bio</label>
                        <textarea
                          id="crew-bio"
                          rows={3}
                          className="cc-textarea"
                          value={profile.bio}
                          onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                          placeholder="Short summary of your specialization and current focus..."
                        />
                      </div>
                      <div className="cc-actions-row">
                        <button type="submit" className="cc-btn cc-btn-gold" disabled={busy}>
                          <Save className="w-3.5 h-3.5" />
                          {busy ? 'Saving...' : 'Save Profile'}
                        </button>
                      </div>
                    </div>
                  </div>
                </form>

                <form onSubmit={handleChangePassword}>
                  <div className="cc-panel">
                    <div className="cc-panel-head">
                      <h2 className="cc-panel-title">
                        <ShieldCheck className="w-4 h-4 inline mr-1.5" style={{ color: 'var(--cc-gold)' }} />
                        Account Security
                      </h2>
                    </div>
                    <div className="cc-panel-body">
                      <div className="cc-field">
                        <label htmlFor="crew-curr-pw">Current Password</label>
                        <input
                          id="crew-curr-pw"
                          type="password"
                          className="cc-input"
                          value={currentPw}
                          onChange={(e) => setCurrentPw(e.target.value)}
                          required
                        />
                      </div>
                      <div className="cc-field">
                        <label htmlFor="crew-new-pw">New Password</label>
                        <input
                          id="crew-new-pw"
                          type="password"
                          className="cc-input"
                          value={newPw}
                          onChange={(e) => setNewPw(e.target.value)}
                          minLength={8}
                          required
                        />
                      </div>
                      <div className="cc-field">
                        <label htmlFor="crew-conf-pw">Confirm New Password</label>
                        <input
                          id="crew-conf-pw"
                          type="password"
                          className="cc-input"
                          value={confirmPw}
                          onChange={(e) => setConfirmPw(e.target.value)}
                          minLength={8}
                          required
                        />
                      </div>
                      <button type="submit" className="cc-btn cc-btn-primary" disabled={busy}>
                        <KeyRound className="w-3.5 h-3.5" />
                        Update Password
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Task Detail Drawer */}
      {selectedTask && (
        <div className="cc-drawer-backdrop" onClick={() => setSelectedTask(null)}>
          <div className="cc-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="cc-drawer-head">
              <div>
                <span className="cc-meta-line cc-tabular">
                  {selectedTask.task_code || `TSK-${selectedTask.id}`} · {selectedTask.project_name || 'RVITians'}
                </span>
                <h2>{selectedTask.title}</h2>
              </div>
              <button type="button" className="cc-btn cc-btn-icon" onClick={() => setSelectedTask(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="cc-drawer-body">
              <div className="cc-drawer-section">
                <h3>Task Status</h3>
                <div className="cc-actions-row">
                  {['todo', 'in_progress', 'submitted_for_review', 'completed'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`cc-btn cc-btn-sm ${selectedTask.status === st ? 'cc-btn-gold' : ''}`}
                      onClick={() => void handleTaskStatusChange(selectedTask, st)}
                    >
                      {taskStatusMeta(st).label}
                    </button>
                  ))}
                </div>
                {selectedTask.description && (
                  <p style={{ marginTop: 12, color: 'var(--cc-text-secondary)' }}>{selectedTask.description}</p>
                )}
              </div>

              <div className="cc-drawer-section">
                <h3>Submit Deliverable</h3>
                <form onSubmit={handleSubmitDeliverable}>
                  <div className="cc-field">
                    <label htmlFor="deliv-url">PR / Build / Artifact URL</label>
                    <input
                      id="deliv-url"
                      type="url"
                      className="cc-input"
                      placeholder="https://github.com/..."
                      value={deliverableUrl}
                      onChange={(e) => setDeliverableUrl(e.target.value)}
                    />
                  </div>
                  <div className="cc-field">
                    <label htmlFor="deliv-notes">Submission Notes</label>
                    <textarea
                      id="deliv-notes"
                      rows={2}
                      className="cc-textarea"
                      placeholder="Summary of changes or verification steps..."
                      value={deliverableNotes}
                      onChange={(e) => setDeliverableNotes(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="cc-btn cc-btn-gold" disabled={busy}>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Submit for Review
                  </button>
                </form>
              </div>

              <div className="cc-drawer-section">
                <h3>
                  <MessageSquare className="w-3.5 h-3.5 inline mr-1" />
                  Comments ({(selectedTask.comments || []).length})
                </h3>
                {(selectedTask.comments || []).map((c, idx) => (
                  <div key={c.id || idx} className="cc-thread-item">
                    <div className="cc-thread-item-head">
                      <strong style={{ color: 'var(--cc-text)' }}>{c.author || c.author_name || 'Crew'}</strong>
                      <span>{new Date(c.created_at).toLocaleString()}</span>
                    </div>
                    <p style={{ margin: 0 }}>{c.body}</p>
                  </div>
                ))}
                <form onSubmit={handleAddComment} style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                  <input
                    className="cc-input"
                    placeholder="Add a comment..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                  />
                  <button type="submit" className="cc-btn cc-btn-primary">
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {toasts.length > 0 && (
        <div className="cc-toast-stack" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`cc-toast ${t.kind === 'error' ? 'is-error' : t.kind === 'success' ? 'is-success' : ''}`}>
              {t.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
