export type OverviewRange = 'all' | '7d' | '30d' | '90d';

export interface CcNote {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface CcInquiryRecord {
  id: string;
  referenceId: string;
  fullName: string;
  email: string;
  phone: string;
  companyName: string;
  serviceRequired: string;
  budget: string;
  projectDescription: string;
  status: 'new' | 'contacted' | 'in_proposal' | 'accepted' | 'archived';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  isArchived: boolean;
  notes: CcNote[];
  submittedAt: string;
  updatedAt: string;
}

export interface CcCareerRecord {
  id: string;
  referenceId: string;
  fullName: string;
  email: string;
  phone: string;
  track: string;
  skills: string;
  experienceYears: string;
  portfolioUrl: string;
  githubUrl: string;
  linkedinUrl: string;
  resumeSummary: string;
  status:
    | 'new'
    | 'in_review'
    | 'shortlisted'
    | 'interview_scheduled'
    | 'interview_completed'
    | 'hired'
    | 'rejected';
  interviewDate: string;
  isArchived: boolean;
  notes: CcNote[];
  submittedAt: string;
  updatedAt: string;
}

export interface CcMilestone {
  id: string;
  title: string;
  status: 'pending' | 'in_progress' | 'completed';
  dueDate: string;
  notes: string;
}

export interface CcProjectUpdate {
  id: string;
  updateText: string;
  updateType: 'general' | 'milestone' | 'blocker' | 'deployment';
  authorName: string;
  isClientVisible: boolean;
  createdAt: string;
}

export interface CcProjectFile {
  id: string;
  name: string;
  sizeLabel: string;
  uploadedBy: string;
  isConfidential: boolean;
  createdAt: string;
}

export interface CcActiveProject {
  id: string;
  projectCode: string;
  sourceRequestRef: string;
  title: string;
  clientName: string;
  organization: string;
  assignedTeam: string;
  leadDeveloper: string;
  status: 'planning' | 'design' | 'in_development' | 'testing' | 'completed' | 'on_hold' | 'delayed';
  delayReason: string;
  progressPercent: number;
  budget: string;
  startDate: string;
  targetDate: string;
  isArchived: boolean;
  milestones: CcMilestone[];
  updates: CcProjectUpdate[];
  files: CcProjectFile[];
  updatedAt: string;
}

export interface CcNotification {
  id: string;
  type: 'inquiry' | 'project_request' | 'career' | 'active_project' | 'security';
  title: string;
  message: string;
  entityRef: string;
  isRead: boolean;
  createdAt: string;
}

export interface InquiryFilterParams {
  q?: string;
  status?: string;
  priority?: string;
  service?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: 'created_at' | 'full_name' | 'status' | 'priority';
  sortDir?: 'ASC' | 'DESC';
  page?: number;
  perPage?: number;
  archived?: boolean;
}

export function calculateMilestoneProgress(milestones: CcMilestone[]): number {
  if (!Array.isArray(milestones) || milestones.length === 0) return 0;
  const completed = milestones.filter((m) => m.status === 'completed').length;
  return Math.round((completed / milestones.length) * 100);
}

export function escapeCsvCell(raw: unknown): string {
  const s = String(raw ?? '');
  const trimmed = s.replace(/\r?\n/g, ' ');
  const safe = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function isWithinRange(iso: string, range: OverviewRange, nowMs = Date.now()): boolean {
  if (range === 'all') return true;
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return false;
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  return nowMs - ts <= days * 86_400_000;
}

export function filterAndPaginateInquiries(
  items: CcInquiryRecord[],
  params: InquiryFilterParams = {},
): { items: CcInquiryRecord[]; total: number; page: number; perPage: number; totalPages: number } {
  const q = (params.q || '').trim().toLowerCase();
  const status = (params.status || 'all').toLowerCase();
  const priority = (params.priority || 'all').toLowerCase();
  const service = (params.service || 'all').toLowerCase();
  const showArchived = Boolean(params.archived);
  const dateFrom = params.dateFrom ? Date.parse(`${params.dateFrom}T00:00:00Z`) : null;
  const dateTo = params.dateTo ? Date.parse(`${params.dateTo}T23:59:59Z`) : null;

  const filtered = items.filter((item) => {
    if (Boolean(item.isArchived) !== showArchived) return false;
    if (status !== 'all' && item.status.toLowerCase() !== status) return false;
    if (priority !== 'all' && item.priority.toLowerCase() !== priority) return false;
    if (service !== 'all' && item.serviceRequired.toLowerCase() !== service) return false;
    const ts = Date.parse(item.submittedAt);
    if (dateFrom && !Number.isNaN(ts) && ts < dateFrom) return false;
    if (dateTo && !Number.isNaN(ts) && ts > dateTo) return false;
    if (!q) return true;
    return (
      item.referenceId.toLowerCase().includes(q) ||
      item.fullName.toLowerCase().includes(q) ||
      item.email.toLowerCase().includes(q) ||
      item.companyName.toLowerCase().includes(q) ||
      item.serviceRequired.toLowerCase().includes(q)
    );
  });

  const sortBy = params.sortBy || 'created_at';
  const dir = params.sortDir === 'ASC' ? 1 : -1;
  const sorted = [...filtered].sort((a, b) => {
    let av = a.submittedAt;
    let bv = b.submittedAt;
    if (sortBy === 'full_name') {
      av = a.fullName.toLowerCase();
      bv = b.fullName.toLowerCase();
    } else if (sortBy === 'status') {
      av = a.status;
      bv = b.status;
    } else if (sortBy === 'priority') {
      av = a.priority;
      bv = b.priority;
    }
    return av < bv ? -1 * dir : av > bv ? 1 * dir : 0;
  });

  const perPage = Math.max(5, Math.min(100, Number(params.perPage || 25)));
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const page = Math.max(1, Math.min(totalPages, Number(params.page || 1)));
  const start = (page - 1) * perPage;
  return {
    items: sorted.slice(start, start + perPage),
    total,
    page,
    perPage,
    totalPages,
  };
}

export interface ClientDirectoryRow {
  key: string;
  name: string;
  email: string;
  phone: string;
  organization: string;
  inquiriesCount: number;
  requestsCount: number;
  activeProjectsCount: number;
  lastActivityAt: string;
}

export function buildClientsDirectory(
  inquiries: CcInquiryRecord[],
  requests: Array<{
    referenceId: string;
    updatedAt: string;
    draft: { clientName: string; email: string; phone: string; organization: string };
  }>,
  activeProjects: CcActiveProject[],
  query = '',
): ClientDirectoryRow[] {
  const map = new Map<string, ClientDirectoryRow>();

  const upsert = (
    email: string,
    name: string,
    phone: string,
    org: string,
    ts: string,
    kind: 'inquiry' | 'request' | 'project',
  ) => {
    const key = (email || name || 'unknown').trim().toLowerCase();
    if (!key) return;
    const cur = map.get(key) || {
      key,
      name: name || email || 'Client',
      email,
      phone,
      organization: org,
      inquiriesCount: 0,
      requestsCount: 0,
      activeProjectsCount: 0,
      lastActivityAt: ts,
    };
    if (!cur.phone && phone) cur.phone = phone;
    if (!cur.organization && org) cur.organization = org;
    if (ts && (!cur.lastActivityAt || ts > cur.lastActivityAt)) cur.lastActivityAt = ts;
    if (kind === 'inquiry') cur.inquiriesCount += 1;
    if (kind === 'request') cur.requestsCount += 1;
    if (kind === 'project') cur.activeProjectsCount += 1;
    map.set(key, cur);
  };

  for (const inq of inquiries) {
    if (!inq.isArchived) {
      upsert(inq.email, inq.fullName, inq.phone, inq.companyName, inq.submittedAt, 'inquiry');
    }
  }
  for (const req of requests) {
    upsert(
      req.draft.email,
      req.draft.clientName,
      req.draft.phone,
      req.draft.organization,
      req.updatedAt,
      'request',
    );
  }
  for (const ap of activeProjects) {
    if (!ap.isArchived) {
      upsert('', ap.clientName, '', ap.organization, ap.updatedAt, 'project');
    }
  }

  const q = query.trim().toLowerCase();
  const rows = Array.from(map.values()).sort((a, b) => (b.lastActivityAt > a.lastActivityAt ? 1 : -1));
  if (!q) return rows;
  return rows.filter(
    (r) =>
      r.name.toLowerCase().includes(q) ||
      r.email.toLowerCase().includes(q) ||
      r.organization.toLowerCase().includes(q),
  );
}

export function formatStatusLabel(status: string): string {
  return String(status || 'unknown')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getStatusTone(status: string): 'green' | 'blue' | 'amber' | 'red' | 'indigo' | 'neutral' {
  const s = String(status || '').toLowerCase();
  if (['accepted', 'completed', 'deployed', 'hired', 'published', 'open', 'ready', 'active'].includes(s)) {
    return 'green';
  }
  if (
    [
      'new',
      'submitted',
      'pending_review',
      'reviewing',
      'in_review',
      'planning',
      'design',
      'in_development',
      'shortlisted',
      'interview_scheduled',
    ].includes(s)
  ) {
    return 'blue';
  }
  if (['questions_sent', 'in_proposal', 'testing', 'busy', 'waitlist', 'paused', 'high', 'on_hold', 'interview_completed', 'draft'].includes(s)) {
    return 'amber';
  }
  if (['declined', 'rejected', 'maintenance', 'urgent', 'delayed', 'closed', 'unpublished'].includes(s)) {
    return 'red';
  }
  if (['contacted', 'archived'].includes(s)) {
    return 'indigo';
  }
  return 'neutral';
}
