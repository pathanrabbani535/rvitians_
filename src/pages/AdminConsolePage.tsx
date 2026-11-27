import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  Activity,
  Bell,
  Bot,
  Box,
  Briefcase,
  Building2,
  ChevronRight,
  Crown,
  ExternalLink,
  FolderKanban,
  HelpCircle,
  Inbox,
  KeyRound,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Moon,
  Search,
  Settings,
  Share2,
  Shield,
  Sun,
  UserCheck,
  Users,
  UsersRound,
  Workflow,
  Wrench,
  X,
} from 'lucide-react';
import type { AppRoute } from '../types/rvitians';
import {
  ADMIN_TOKEN_STORAGE,
  ccFetch,
  formatDateTime,
  type CcBootstrapData,
  type CcSearchResult,
  type CcSharedViewProps,
  type CcViewId,
} from '../components/command-center/ccClient';
import { DashboardOverview } from '../components/command-center/DashboardOverview';
import {
  ActiveProjectsView,
  ClientsView,
  InquiriesView,
  RequestsView,
} from '../components/command-center/OperationsViews';
import {
  CareersView,
  CompanyInfoView,
  FaqsView,
  PortfolioView,
  PositionsView,
  ProductsView,
  ServicesView,
  SocialMediaView,
  TalksyAiView,
} from '../components/command-center/RecruitmentCmsViews';
import {
  AdminUsersView,
  AuditLogsView,
  SettingsBackupsView,
} from '../components/command-center/SystemViews';
import {
  TeamCommunicationView,
  TeamDirectoryView,
  TeamWorkspaceView,
} from '../components/command-center/TeamViews';
import { VanguardSquadView } from '../components/command-center/VanguardSquadView';
import {
  AdminPwaInstallCard,
  type BeforeInstallPromptEvent,
} from '../components/command-center/AdminPwaInstallCard';
import { withBasePath } from '../utils/basePath';

interface AdminConsolePageProps {
  onNavigate: (
    route: AppRoute,
    options?: { focusId?: string; prefillService?: string; prefillDescription?: string },
  ) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

interface ToastItem {
  id: string;
  message: string;
  kind: 'success' | 'error' | 'info';
}

interface NavItemConfig {
  id: CcViewId;
  label: string;
  icon: ReactNode;
  badgeKey?: keyof CcBootstrapData['counts'];
}

interface NavGroupConfig {
  label: string;
  items: NavItemConfig[];
}

const NAV_GROUPS: NavGroupConfig[] = [
  {
    label: 'Overview',
    items: [{ id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" /> }],
  },
  {
    label: 'Business Operations',
    items: [
      { id: 'inquiries', label: 'Contact Inquiries', icon: <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />, badgeKey: 'newInquiries' },
      { id: 'requests', label: 'Project Requests', icon: <Inbox className="w-4 h-4 shrink-0" aria-hidden="true" />, badgeKey: 'awaitingTriage' },
      { id: 'active_projects', label: 'Active Projects', icon: <FolderKanban className="w-4 h-4 shrink-0" aria-hidden="true" />, badgeKey: 'activeProjects' },
      { id: 'clients', label: 'Clients & Leads', icon: <Users className="w-4 h-4 shrink-0" aria-hidden="true" /> },
    ],
  },
  {
    label: 'People & Recruitment',
    items: [
      { id: 'team_directory', label: 'Team Directory', icon: <UsersRound className="w-4 h-4 shrink-0" aria-hidden="true" /> },
      { id: 'team_workspace', label: 'Team Workspace', icon: <Workflow className="w-4 h-4 shrink-0" aria-hidden="true" /> },
      { id: 'team_communication', label: 'Team Communication', icon: <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" /> },
      { id: 'careers', label: 'Career Applications', icon: <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />, badgeKey: 'newCareers' },
      { id: 'positions', label: 'Open Positions', icon: <Briefcase className="w-4 h-4 shrink-0" aria-hidden="true" /> },
    ],
  },
  {
    label: 'Website Management',
    items: [
      { id: 'portfolio', label: 'Portfolio Projects', icon: <Layers className="w-4 h-4 shrink-0" aria-hidden="true" /> },
      { id: 'vanguard', label: 'Vanguard Squad', icon: <Crown className="w-4 h-4 shrink-0" aria-hidden="true" /> },
      { id: 'services', label: 'Services', icon: <Wrench className="w-4 h-4 shrink-0" aria-hidden="true" /> },
      { id: 'faqs', label: 'FAQs', icon: <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" /> },
      { id: 'company', label: 'Company Information', icon: <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" /> },
      { id: 'social', label: 'Social Media', icon: <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" /> },
    ],
  },
  {
    label: 'Products',
    items: [
      { id: 'talksy', label: 'Talksy AI', icon: <Bot className="w-4 h-4 shrink-0" aria-hidden="true" /> },
      { id: 'products', label: 'Other Products', icon: <Box className="w-4 h-4 shrink-0" aria-hidden="true" /> },
    ],
  },
  {
    label: 'System',
    items: [
      { id: 'users', label: 'Admin Users & Roles', icon: <Shield className="w-4 h-4 shrink-0" aria-hidden="true" /> },
      { id: 'audit', label: 'Security & Activity Logs', icon: <Activity className="w-4 h-4 shrink-0" aria-hidden="true" /> },
      { id: 'settings', label: 'Settings & Backups', icon: <Settings className="w-4 h-4 shrink-0" aria-hidden="true" /> },
    ],
  },
];

const VIEW_LABELS: Record<CcViewId, { group: string; title: string }> = {
  dashboard: { group: 'Overview', title: 'Dashboard' },
  inquiries: { group: 'Business Operations', title: 'Contact Inquiries' },
  requests: { group: 'Business Operations', title: 'Project Requests' },
  active_projects: { group: 'Business Operations', title: 'Active Projects' },
  clients: { group: 'Business Operations', title: 'Clients & Leads' },
  team_directory: { group: 'People & Recruitment', title: 'Team Directory' },
  team_workspace: { group: 'People & Recruitment', title: 'Team Workspace' },
  team_communication: { group: 'People & Recruitment', title: 'Team Communication' },
  careers: { group: 'People & Recruitment', title: 'Career Applications' },
  positions: { group: 'People & Recruitment', title: 'Open Positions' },
  portfolio: { group: 'Website Management', title: 'Portfolio Projects' },
  vanguard: { group: 'Website Management', title: 'Vanguard Core Squad' },
  services: { group: 'Website Management', title: 'Services' },
  faqs: { group: 'Website Management', title: 'FAQs' },
  company: { group: 'Website Management', title: 'Company Information' },
  social: { group: 'Website Management', title: 'Social Media' },
  talksy: { group: 'Products', title: 'Talksy AI' },
  products: { group: 'Products', title: 'Other Products' },
  users: { group: 'System', title: 'Admin Users & Roles' },
  audit: { group: 'System', title: 'Security & Activity Logs' },
  settings: { group: 'System', title: 'Settings & Backups' },
};

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'RV';
}

export function AdminConsolePage({ onNavigate, theme, onToggleTheme }: AdminConsolePageProps) {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [previewAvailable, setPreviewAvailable] = useState(false);
  const [passphrase, setPassphrase] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [bootstrap, setBootstrap] = useState<CcBootstrapData | null>(null);
  const [activeView, setActiveView] = useState<CcViewId>('dashboard');
  const [focusRef, setFocusRef] = useState<string | null>(null);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<CcSearchResult[]>([]);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const topbarRightRef = useRef<HTMLDivElement | null>(null);

  const [notifOpen, setNotifOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [deferredInstallPrompt, setDeferredInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const purgeAdminPwaState = useCallback(async () => {
    setDeferredInstallPrompt(null);
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    try {
      navigator.serviceWorker.controller?.postMessage({ type: 'PURGE_ADMIN_CACHES' });
      const regs = await navigator.serviceWorker.getRegistrations();
      const swPath = withBasePath('/admin-sw.js');
      await Promise.all(
        regs
          .filter((r) => r.active?.scriptURL?.includes(swPath) || r.scope.endsWith('/admin'))
          .map((r) => r.unregister()),
      );
    } catch {
      // ignore SW cleanup errors
    }
  }, []);

  const pushToast = useCallback((message: string, kind: 'success' | 'error' | 'info' = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3800);
  }, []);

  const handleAuthLost = useCallback(() => {
    window.sessionStorage.removeItem(ADMIN_TOKEN_STORAGE);
    setAuthenticated(false);
    setBootstrap(null);
    setAuthError('Session expired. Sign in again to continue.');
    void purgeAdminPwaState();
  }, [purgeAdminPwaState]);

  const loadBootstrap = useCallback(async () => {
    const res = await ccFetch<CcBootstrapData>('/api/rvit/cc/bootstrap');
    if (res.status === 401) {
      handleAuthLost();
      return;
    }
    if (res.ok) {
      setBootstrap(res.data);
      if (Array.isArray(res.data.socialLinks)) {
        window.dispatchEvent(new CustomEvent('rvit:social-links-updated', { detail: res.data.socialLinks }));
      }
    }
  }, [handleAuthLost]);

  const handleLogin = useCallback(
    async (opts: { previewSession?: boolean; password?: string }) => {
      setAuthBusy(true);
      setAuthError('');
      const res = await ccFetch<{ token?: string }>('/api/rvit/admin/login', {
        method: 'POST',
        body: JSON.stringify(opts),
      });
      setAuthBusy(false);
      if (!res.ok) {
        setAuthError(res.data.error || 'Authentication failed.');
        return;
      }
      if (res.data.token) {
        window.sessionStorage.setItem(ADMIN_TOKEN_STORAGE, res.data.token);
      }
      setPassphrase('');
      setAuthenticated(true);
      await loadBootstrap();
      pushToast('Signed in to RVITians Command Center.', 'success');
    },
    [loadBootstrap, pushToast],
  );

  // Initial session check (and optional ?autostart=1 preview unlock)
  useEffect(() => {
    let active = true;
    (async () => {
      const res = await ccFetch<{ authenticated?: boolean; previewAvailable?: boolean }>(
        '/api/rvit/admin/verify',
      );
      if (!active) return;
      const isAuthed = Boolean(res.ok && res.data.authenticated);
      const canPreview = Boolean(res.data.previewAvailable);
      setPreviewAvailable(canPreview);
      setAuthenticated(isAuthed);
      setAuthChecked(true);
      if (isAuthed) {
        await loadBootstrap();
      } else {
        window.sessionStorage.removeItem(ADMIN_TOKEN_STORAGE);
        void purgeAdminPwaState();
        if (canPreview && new URLSearchParams(window.location.search).get('autostart') === '1') {
          await handleLogin({ previewSession: true });
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [loadBootstrap, handleLogin, purgeAdminPwaState]);

  // Capture browser install prompt ONLY on /admin; never shown until PHP auth & bootstrap succeed
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  // Register Admin-only Service Worker strictly AFTER authenticated session & bootstrap are confirmed
  useEffect(() => {
    if (!authenticated || !bootstrap) return;
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    if (!window.isSecureContext) return;
    navigator.serviceWorker
      .register(withBasePath('/admin-sw.js'), { scope: withBasePath('/admin') })
      .catch(() => undefined);
  }, [authenticated, bootstrap]);

  // Global "/" shortcut to focus topbar search & Escape to close popovers
  useEffect(() => {
    if (!authenticated) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === '/' && !isEditable) {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authenticated]);

  // Click outside topbar popovers closes them
  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (topbarRightRef.current && !topbarRightRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, []);

  // Debounced global search
  useEffect(() => {
    if (!authenticated) return;
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }
    setSearchLoading(true);
    const timer = window.setTimeout(async () => {
      const res = await ccFetch<{ results: CcSearchResult[] }>(
        `/api/rvit/cc/search?q=${encodeURIComponent(q)}`,
      );
      setSearchLoading(false);
      if (res.status === 401) {
        handleAuthLost();
        return;
      }
      if (res.ok) {
        setSearchResults(res.data.results || []);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [searchQuery, authenticated, handleAuthLost]);

  const navigateView = useCallback((view: CcViewId, refId?: string) => {
    setActiveView(view);
    setFocusRef(refId || null);
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setNotifOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const clearFocus = useCallback(() => {
    setFocusRef(null);
  }, []);

  async function handleLogout() {
    await ccFetch('/api/rvit/admin/logout', { method: 'POST' });
    window.sessionStorage.removeItem(ADMIN_TOKEN_STORAGE);
    setAuthenticated(false);
    setBootstrap(null);
    setActiveView('dashboard');
    await purgeAdminPwaState();
    pushToast('Signed out of Command Center.', 'info');
  }

  async function handleMarkNotificationsRead(id?: string) {
    const res = await ccFetch<{ notifications: CcBootstrapData['notifications']; unreadCount: number }>(
      '/api/rvit/cc/notifications/read',
      {
        method: 'POST',
        body: JSON.stringify(id ? { id } : { all: true }),
      },
    );
    if (res.ok && bootstrap) {
      setBootstrap({
        ...bootstrap,
        notifications: res.data.notifications,
        unreadCount: res.data.unreadCount,
      });
    }
  }

  async function handlePassphraseSubmit(e: FormEvent) {
    e.preventDefault();
    if (!passphrase.trim()) {
      setAuthError('Enter the administrator passphrase to continue.');
      return;
    }
    await handleLogin({ password: passphrase.trim() });
  }

  const sharedProps: CcSharedViewProps = useMemo(
    () => ({
      onNotify: pushToast,
      onRefreshBootstrap: loadBootstrap,
      onAuthLost: handleAuthLost,
      onNavigateView: navigateView,
      focusRef,
      onClearFocus: clearFocus,
    }),
    [pushToast, loadBootstrap, handleAuthLost, navigateView, focusRef, clearFocus],
  );

  // =========================================================================
  // Loading / Authentication Gate
  // =========================================================================
  if (!authChecked) {
    return (
      <div className="cc-auth-page">
        <div className="cc-auth-card" style={{ textAlign: 'center' }}>
          <div className="cc-brand-mark" style={{ justifyContent: 'center', marginBottom: 14 }}>
            <span className="cc-brand-badge">RV</span>
            <div className="cc-brand-text" style={{ textAlign: 'left' }}>
              <strong>RVITians</strong>
              <span>Command Center</span>
            </div>
          </div>
          <p className="cc-meta-line">Verifying administrator session...</p>
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="cc-auth-page">
        <div className="cc-auth-card">
          <div className="cc-auth-brand">
            <div className="cc-brand-mark">
              <span className="cc-brand-badge">RV</span>
              <div className="cc-brand-text">
                <strong>RVITians</strong>
                <span>Command Center</span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="cc-btn cc-btn-icon"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                className="cc-btn cc-btn-sm"
                onClick={() => onNavigate('/')}
              >
                Back to Website
              </button>
            </div>
          </div>

          <h1 className="cc-view-title" style={{ fontSize: 18, marginBottom: 4 }}>
            Operations &amp; Delivery Console
          </h1>
          <p className="cc-view-sub" style={{ marginBottom: 18 }}>
            Sign in to manage inquiries, Talksy AI project requests, active builds, recruitment,
            CMS content, and system backups.
          </p>

          {authError && (
            <div className="cc-alert cc-alert-error" role="alert">
              {authError}
            </div>
          )}

          <form onSubmit={(e) => void handlePassphraseSubmit(e)}>
            <div className="cc-field">
              <label htmlFor="cc-passphrase">Administrator Passphrase</label>
              <input
                id="cc-passphrase"
                type="password"
                className="cc-input"
                autoComplete="current-password"
                placeholder="Enter administrator passphrase"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                disabled={authBusy}
              />
            </div>

            <button
              type="submit"
              className="cc-btn cc-btn-primary"
              style={{ width: '100%', height: 36 }}
              disabled={authBusy}
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              {authBusy ? 'Signing In...' : 'Sign In to Command Center'}
            </button>
          </form>

          {previewAvailable && (
            <div
              style={{
                marginTop: 16,
                paddingTop: 16,
                borderTop: '1px solid var(--cc-border)',
              }}
            >
              <p className="cc-meta-line" style={{ marginBottom: 10 }}>
                Preview environment detected — launch an authenticated workspace session directly:
              </p>
              <button
                type="button"
                className="cc-btn"
                style={{ width: '100%', height: 36 }}
                disabled={authBusy}
                onClick={() => void handleLogin({ previewSession: true })}
              >
                <KeyRound className="w-4 h-4" aria-hidden="true" />
                Enter Preview Admin Console
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // Authenticated RVITians Command Center Shell
  // =========================================================================
  const counts = bootstrap?.counts;
  const currentUser = bootstrap?.currentUser;
  const activeMeta = VIEW_LABELS[activeView] || VIEW_LABELS.dashboard;
  const unreadCount = bootstrap?.unreadCount || 0;
  const notifications = bootstrap?.notifications || [];

  function renderActiveView() {
    switch (activeView) {
      case 'dashboard':
        return (
          <DashboardOverview
            initialOverview={bootstrap?.overview || null}
            onNavigateView={navigateView}
            onRefreshShell={loadBootstrap}
            onToast={pushToast}
          />
        );
      case 'inquiries':
        return <InquiriesView {...sharedProps} />;
      case 'requests':
        return <RequestsView {...sharedProps} />;
      case 'active_projects':
        return <ActiveProjectsView {...sharedProps} />;
      case 'clients':
        return <ClientsView {...sharedProps} />;
      case 'team_directory':
        return <TeamDirectoryView {...sharedProps} />;
      case 'team_workspace':
        return <TeamWorkspaceView {...sharedProps} />;
      case 'team_communication':
        return <TeamCommunicationView {...sharedProps} />;
      case 'careers':
        return <CareersView {...sharedProps} />;
      case 'positions':
        return <PositionsView {...sharedProps} />;
      case 'portfolio':
        return <PortfolioView {...sharedProps} />;
      case 'vanguard':
        return (
          <VanguardSquadView
            {...sharedProps}
            onPreviewLive={() => onNavigate('/about', { focusId: 'vanguard-dev' })}
          />
        );
      case 'services':
        return <ServicesView {...sharedProps} />;
      case 'faqs':
        return <FaqsView {...sharedProps} />;
      case 'company':
        return <CompanyInfoView {...sharedProps} />;
      case 'social':
        return <SocialMediaView {...sharedProps} />;
      case 'talksy':
        return <TalksyAiView {...sharedProps} />;
      case 'products':
        return <ProductsView {...sharedProps} />;
      case 'users':
        return <AdminUsersView {...sharedProps} />;
      case 'audit':
        return <AuditLogsView {...sharedProps} />;
      case 'settings':
        return <SettingsBackupsView {...sharedProps} />;
      default:
        return (
          <DashboardOverview
            initialOverview={bootstrap?.overview || null}
            onNavigateView={navigateView}
            onRefreshShell={loadBootstrap}
            onToast={pushToast}
          />
        );
    }
  }

  return (
    <div className="cc-shell">
      <div
        className={`cc-layout ${sidebarCollapsed ? 'is-collapsed' : ''} ${
          mobileMenuOpen ? 'is-mobile-open' : ''
        }`}
      >
        {mobileMenuOpen && (
          <div
            className="cc-mobile-backdrop"
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        {/* Fixed Collapsible Left Sidebar */}
        <aside className="cc-sidebar" aria-label="Command Center Sidebar">
          <div className="cc-sidebar-header">
            <div className="cc-brand-mark">
              <button
                type="button"
                className="cc-brand-badge cc-brand-circle-toggle"
                onClick={() => {
                  if (mobileMenuOpen) {
                    setMobileMenuOpen(false);
                  } else {
                    setSidebarCollapsed((prev) => !prev);
                  }
                }}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-expanded={!sidebarCollapsed}
              >
                RV
              </button>
              <button
                type="button"
                className="cc-brand-text cc-brand-home"
                onClick={() => navigateView('dashboard')}
                aria-label="Go to Overview Dashboard"
              >
                <strong>RVITians</strong>
                <span>Command Center</span>
              </button>
            </div>
            {mobileMenuOpen && (
              <button
                type="button"
                className="cc-btn cc-btn-icon"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <nav className="cc-sidebar-nav" aria-label="Command Center Sections">
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="cc-nav-group">
                <div className="cc-nav-group-label">{group.label}</div>
                {group.items.map((item) => {
                  const badgeVal =
                    item.badgeKey && counts ? Number(counts[item.badgeKey] || 0) : 0;
                  const isActive = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`cc-nav-item ${isActive ? 'is-active' : ''}`}
                      aria-current={isActive ? 'page' : undefined}
                      title={sidebarCollapsed ? item.label : undefined}
                      onClick={() => navigateView(item.id)}
                    >
                      {item.icon}
                      <span className="cc-nav-label">{item.label}</span>
                      {badgeVal > 0 && <span className="cc-nav-badge">{badgeVal}</span>}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className="cc-sidebar-footer">
            <div className="cc-sidebar-user">
              <span className="cc-avatar" aria-hidden="true">
                {getInitials(currentUser?.fullName || 'RV Admin')}
              </span>
              <div className="cc-sidebar-user-meta">
                <strong>{currentUser?.fullName || 'RVITians Lead Architect'}</strong>
                <span>
                  {currentUser?.authMode === 'preview' ? 'Super Admin · Preview' : 'Super Admin'}
                </span>
              </div>
            </div>
            <button
              type="button"
              className="cc-nav-item"
              onClick={() => void handleLogout()}
              title={sidebarCollapsed ? 'Sign Out' : undefined}
            >
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="cc-nav-label">Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Main Column */}
        <div className="cc-main">
          <header className="cc-topbar">
            <div className="cc-topbar-left">
              <button
                type="button"
                className="cc-btn cc-btn-icon cc-mobile-only"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Open navigation menu"
                aria-expanded={mobileMenuOpen}
              >
                <Menu className="w-4 h-4" aria-hidden="true" />
              </button>

              <nav className="cc-breadcrumb" aria-label="Breadcrumb">
                <span className="hidden sm:inline">{activeMeta.group}</span>
                <ChevronRight className="w-3.5 h-3.5 hidden sm:inline shrink-0" aria-hidden="true" />
                <strong>{activeMeta.title}</strong>
              </nav>
            </div>

            <div className="cc-topbar-right" ref={topbarRightRef}>
              {/* Global Search */}
              <div className="cc-search-wrap">
                <Search className="w-3.5 h-3.5 cc-search-icon" aria-hidden="true" />
                <input
                  ref={searchInputRef}
                  type="search"
                  className="cc-search-input"
                  aria-label="Global Command Center Search"
                  placeholder="Search records..."
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                />
                {!searchQuery && (
                  <span className="cc-search-kbd" aria-hidden="true">
                    /
                  </span>
                )}

                {searchOpen && searchQuery.trim().length > 0 && (
                  <div className="cc-popover" role="region" aria-label="Search results">
                    <div className="cc-popover-head">
                      <span>Global Search Results</span>
                      <span className="cc-tabular">{searchResults.length}</span>
                    </div>
                    {searchLoading ? (
                      <div className="cc-empty" style={{ padding: '18px 14px' }}>
                        Searching across Command Center...
                      </div>
                    ) : searchResults.length === 0 ? (
                      <div className="cc-empty" style={{ padding: '18px 14px' }}>
                        <strong>No matches for &ldquo;{searchQuery}&rdquo;</strong>
                        Try a reference ID, client name, or project code.
                      </div>
                    ) : (
                      searchResults.map((hit) => (
                        <button
                          key={`${hit.view}-${hit.id}`}
                          type="button"
                          className="cc-popover-item"
                          onClick={() => {
                            setSearchQuery('');
                            navigateView(hit.view, hit.id);
                          }}
                        >
                          <strong>{hit.title}</strong>
                          <span>
                            {hit.type} · {hit.subtitle}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Notifications Popover */}
              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  className="cc-btn cc-btn-icon"
                  aria-label="Notifications"
                  aria-expanded={notifOpen}
                  onClick={() => {
                    setNotifOpen((prev) => !prev);
                    setSearchOpen(false);
                  }}
                >
                  <Bell className="w-4 h-4" aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span className="cc-notif-count" aria-label={`${unreadCount} unread notifications`}>
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="cc-popover" role="region" aria-label="Notifications list">
                    <div className="cc-popover-head">
                      <span>Notifications ({unreadCount} unread)</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          className="cc-btn cc-btn-sm"
                          onClick={() => void handleMarkNotificationsRead()}
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <div className="cc-empty" style={{ padding: '20px 14px' }}>
                        <strong>All caught up</strong>
                        No active alerts right now.
                      </div>
                    ) : (
                      notifications.map((n) => {
                        const targetView: CcViewId =
                          n.type === 'inquiry'
                            ? 'inquiries'
                            : n.type === 'project_request'
                              ? 'requests'
                              : n.type === 'career'
                                ? 'careers'
                                : n.type === 'active_project'
                                  ? 'active_projects'
                                  : 'audit';
                        return (
                          <div
                            key={n.id}
                            className={`cc-notif-item ${!n.isRead ? 'is-unread' : ''}`}
                          >
                            {!n.isRead && <span className="cc-notif-dot" aria-hidden="true" />}
                            <button
                              type="button"
                              className="cc-notif-main"
                              onClick={() => {
                                void handleMarkNotificationsRead(n.id);
                                navigateView(targetView, n.entityRef);
                              }}
                            >
                              <strong>{n.title}</strong>
                              <span>
                                {n.message} · {formatDateTime(n.createdAt)}
                              </span>
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              {/* Theme Toggle */}
              <button
                type="button"
                className="cc-btn cc-btn-icon"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              {/* Live Site Link */}
              <button
                type="button"
                className="cc-btn"
                onClick={() => onNavigate('/')}
                aria-label="Open Live Site"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Live Site</span>
              </button>
            </div>
          </header>

          <div className="cc-content">
            {renderActiveView()}
            {authenticated && bootstrap && (activeView === 'dashboard' || activeView === 'settings') && (
              <AdminPwaInstallCard
                deferredPrompt={deferredInstallPrompt}
                onPromptConsumed={() => setDeferredInstallPrompt(null)}
                onNotify={pushToast}
              />
            )}
          </div>
        </div>
      </div>

      {/* Auto-dismissing Toast Stack */}
      {toasts.length > 0 && (
        <div className="cc-toast-stack" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`cc-toast ${
                t.kind === 'error' ? 'is-error' : t.kind === 'success' ? 'is-success' : ''
              }`}
            >
              {t.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
