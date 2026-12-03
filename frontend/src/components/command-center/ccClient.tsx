import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import type { ProjectRequestRecord, SocialLinkItem } from '../../types/rvitians';
import { withBasePath } from '../../utils/basePath';
import {
  formatStatusLabel,
  getStatusTone,
  type CcInquiryRecord,
  type CcNotification,
  type OverviewRange,
} from '../../utils/commandCenterLogic';

export const ADMIN_TOKEN_STORAGE = 'rvit_admin_bearer_token';
export const ADMIN_CSRF_STORAGE = 'rvit_admin_csrf_token';

export function getCsrfToken(): string {
  return window.sessionStorage.getItem(ADMIN_CSRF_STORAGE) || '';
}

export function setCsrfToken(token: string): void {
  if (token) {
    window.sessionStorage.setItem(ADMIN_CSRF_STORAGE, token);
  } else {
    window.sessionStorage.removeItem(ADMIN_CSRF_STORAGE);
  }
}

export type CcViewId =
  | 'dashboard'
  | 'inquiries'
  | 'requests'
  | 'active_projects'
  | 'clients'
  | 'team_directory'
  | 'crm_team'
  | 'team_workspace'
  | 'team_communication'
  | 'projects_built'
  | 'careers'
  | 'positions'
  | 'buildx_challenges'
  | 'portfolio'
  | 'vanguard'
  | 'services'
  | 'faqs'
  | 'company'
  | 'social'
  | 'seasonal'
  | 'talksy'
  | 'products'
  | 'users'
  | 'audit'
  | 'settings';

export interface CcOverviewData {
  range: OverviewRange;
  kpis: {
    totalInquiries: number;
    newInquiries: number;
    totalRequests: number;
    awaitingTriage: number;
    activeProjects: number;
    inDevelopmentProjects: number;
    totalCareers: number;
    newCareers: number;
    publishedPortfolio: number;
    openPositions: number;
    unreadNotifications: number;
    activeSocials: number;
  };
  actionQueue: Array<{
    id: string;
    title: string;
    count: number;
    targetView: CcViewId;
    severity: 'green' | 'amber' | 'blue' | 'indigo' | 'red';
  }>;
  trendDays: Array<{ date: string; label: string; count: number }>;
  requestBreakdown: Array<{ status: string; count: number }>;
  recruitmentBreakdown: Array<{ status: string; count: number }>;
  recentInquiries: CcInquiryRecord[];
  recentRequests: Array<
    ProjectRequestRecord & { meta: { assignedTo: string; priority: string; isArchived: boolean } }
  >;
  recentAudit: Array<{ id: string; actor: string; action: string; summary: string; createdAt: string }>;
}

export interface CcBootstrapData {
  overview: CcOverviewData;
  counts: CcOverviewData['kpis'];
  notifications: CcNotification[];
  unreadCount: number;
  currentUser: {
    id: string;
    fullName: string;
    email: string;
    role: string;
    isCrm?: boolean;
    authMode: 'password' | 'preview';
  };
  socialLinks: SocialLinkItem[];
}

export interface CcSearchResult {
  type: string;
  id: string;
  title: string;
  subtitle: string;
  view: CcViewId;
}

export interface CcViewProps {
  onNavigateView: (view: CcViewId, focusRef?: string) => void;
  onRefreshShell: () => Promise<void>;
  onToast: (message: string, kind?: 'success' | 'error' | 'info') => void;
  focusRef?: string | null;
}

export interface CcSharedViewProps {
  onNotify: (message: string, kind?: 'success' | 'error' | 'info') => void;
  onRefreshBootstrap: () => Promise<void>;
  onAuthLost: () => void;
  onNavigateView: (view: CcViewId, focusRef?: string) => void;
  focusRef?: string | null;
  onClearFocus?: () => void;
  userRole?: string;
}

export interface CcFetchResult<T> {
  ok: boolean;
  status: number;
  data: T & { ok?: boolean; error?: string };
}

export function getAuthHeaders(): Record<string, string> {
  const token = window.sessionStorage.getItem(ADMIN_TOKEN_STORAGE) || '';
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function ccFetch<T = Record<string, unknown>>(
  url: string,
  init: RequestInit = {},
): Promise<CcFetchResult<T>> {
  const method = (init.method || 'GET').toUpperCase();
  const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
  let csrf = getCsrfToken();
  if (isMutation && !csrf && !url.includes('/api/rvit/admin/login') && !url.includes('/api/rvit/csrf')) {
    try {
      const csrfRes = await fetch(withBasePath('/api/rvit/csrf'), { cache: 'no-store' });
      const csrfJson = (await csrfRes.json().catch(() => ({}))) as { csrfToken?: string };
      if (csrfJson.csrfToken) {
        csrf = csrfJson.csrfToken;
        setCsrfToken(csrf);
      }
    } catch {
      // Proceed; server will enforce auth/CSRF rules
    }
  }

  const headers: Record<string, string> = {
    ...getAuthHeaders(),
    ...(isMutation && csrf ? { 'X-CSRF-Token': csrf } : {}),
    ...(init.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
    ...(init.headers as Record<string, string> | undefined),
  };
  try {
    const res = await fetch(withBasePath(url), { cache: 'no-store', ...init, headers });
    const data = (await res
      .json()
      .catch(() => ({ ok: false, error: 'Invalid server response.' }))) as T & {
      ok?: boolean;
      error?: string;
    };
    const ok = res.ok && data.ok !== false;
    return { ok, status: res.status, data };
  } catch {
    return {
      ok: false,
      status: 0,
      data: { ok: false, error: 'Unable to reach Command Center API.' } as T & {
        ok?: boolean;
        error?: string;
      },
    };
  }
}

export async function ccDownload(url: string, fallbackName: string): Promise<{ sha256: string | null }> {
  const res = await fetch(withBasePath(url), { headers: getAuthHeaders() });
  if (!res.ok) throw new Error(`Export failed (${res.status})`);
  const sha256 = res.headers.get('X-Backup-SHA256');
  const disp = res.headers.get('Content-Disposition') || '';
  const match = disp.match(/filename="([^"]+)"/);
  const filename = match ? match[1] : fallbackName;
  const blob = await res.blob();
  const objUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objUrl), 2500);
  return { sha256 };
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso || iso === 'Never') return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso || iso === 'Never') return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function statusClass(status: string): string {
  const normalized = String(status || '').toLowerCase();
  if (['green', 'amber', 'red', 'blue', 'indigo', 'neutral'].includes(normalized)) {
    return `cc-state cc-state-${normalized}`;
  }
  return `cc-state cc-state-${getStatusTone(status)}`;
}

export function CcStatusBadge({ status, label }: { status: string; label?: string }) {
  return <span className={statusClass(status)}>{label ?? formatStatusLabel(status)}</span>;
}

export function CcDrawer({
  open,
  title,
  subtitle,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="cc-drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Detail inspector'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cc-drawer">
        <div className="cc-drawer-head">
          <div style={{ minWidth: 0 }}>
            <h2>{title}</h2>
            {subtitle && <div className="cc-meta-line" style={{ marginTop: 2 }}>{subtitle}</div>}
          </div>
          <button
            type="button"
            className="cc-btn cc-btn-icon"
            aria-label="Close inspector"
            onClick={onClose}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="cc-drawer-body">{children}</div>
      </div>
    </div>
  );
}

export function CcModal({
  open,
  title,
  subtitle,
  onClose,
  footer,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="cc-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Modal dialog'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cc-modal">
        <div className="cc-modal-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <div className="cc-meta-line" style={{ marginTop: 2 }}>{subtitle}</div>}
          </div>
          <button
            type="button"
            className="cc-btn cc-btn-icon"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="cc-modal-body">{children}</div>
        {footer && <div className="cc-modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export { formatStatusLabel };
