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
  Award,
  Bell,
  Bot,
  Box,
  Briefcase,
  Building2,
  ChevronDown,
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
  PhoneCall,
  Search,
  Settings,
  Share2,
  Shield,
  Snowflake,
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
  setCsrfToken,
  type CcBootstrapData,
  type CcSearchResult,
  type CcSharedViewProps,
  type CcViewId,
} from '../components/command-center/ccClient';
import { DashboardOverview } from '../components/command-center/DashboardOverview';
import { AuthGateShell, AuthPasswordField, AuthTextField } from '../components/command-center/AuthGateShell';
import {
  ActiveProjectsView,
  ClientsView,
  InquiriesView,
  RequestsView,
} from '../components/command-center/OperationsViews';
import {
  BuildXChallengesView,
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
  SeasonalAtmosphereView,
  SettingsBackupsView,
} from '../components/command-center/SystemViews';
import {
  CrmTeamView,
  ProjectsBuiltByTeamView,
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
      { id: 'crm_team', label: 'CRM Team', icon: <PhoneCall className="w-4 h-4 shrink-0" aria-hidden="true" /> },
      { id: 'projects_built', label: 'Projects Built by Team', icon: <Layers className="w-4 h-4 shrink-0" aria-hidden="true" /> },
      { id: 'team_workspace', label: 'Team Workspace', icon: <Workflow className="w-4 h-4 shrink-0" aria-hidden="true" /> },
      { id: 'team_communication', label: 'Team Communication', icon: <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" /> },
      { id: 'careers', label: 'Career Applications', icon: <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />, badgeKey: 'newCareers' },
      { id: 'positions', label: 'Open Positions', icon: <Briefcase className="w-4 h-4 shrink-0" aria-hidden="true" /> },
      { id: 'buildx_challenges', label: 'BuildX Challenges', icon: <Award className="w-4 h-4 shrink-0" aria-hidden="true" /> },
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
      { id: 'seasonal', label: 'Seasonal Atmosphere', icon: <Snowflake className="w-4 h-4 shrink-0" aria-hidden="true" /> },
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
  crm_team: { group: 'People & Recruitment', title: 'CRM Team' },
  projects_built: { group: 'People & Recruitment', title: 'Projects Built by Team' },
  team_workspace: { group: 'People & Recruitment', title: 'Team Workspace' },
  team_communication: { group: 'People & Recruitment', title: 'Team Communication' },
  careers: { group: 'People & Recruitment', title: 'Career Applications' },
  positions: { group: 'People & Recruitment', title: 'Open Positions' },
  buildx_challenges: { group: 'People & Recruitment', title: 'BuildX Challenges & Winners' },
  portfolio: { group: 'Website Management', title: 'Portfolio Projects' },
  vanguard: { group: 'Website Management', title: 'Vanguard Core Squad' },
  services: { group: 'Website Management', title: 'Services' },
  faqs: { group: 'Website Management', title: 'FAQs' },
  company: { group: 'Website Management', title: 'Company Information' },
  social: { group: 'Website Management', title: 'Social Media' },
  seasonal: { group: 'Website Management', title: 'Seasonal Atmosphere' },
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

const ROLE_ALLOWED_VIEWS: Record<string, Set<CcViewId>> = {
  admin: new Set([
    'dashboard',
    'inquiries', 'requests', 'active_projects', 'clients',
    'team_directory', 'crm_team', 'projects_built', 'team_workspace', 'team_communication', 'careers', 'positions', 'buildx_challenges',
    'portfolio', 'vanguard', 'services', 'faqs', 'company', 'social', 'seasonal',
    'talksy', 'products',
  ]),
  operations_manager: new Set([
    'dashboard', 'inquiries', 'requests', 'active_projects', 'clients',
    'team_directory', 'projects_built', 'team_workspace', 'team_communication', 'social', 'seasonal',
  ]),
  hr_manager: new Set([
    'dashboard', 'team_directory', 'projects_built', 'team_workspace', 'team_communication', 'careers',
  ]),
  team_lead: new Set([
    'dashboard', 'active_projects', 'team_directory', 'projects_built', 'team_workspace', 'team_communication',
  ]),
  member: new Set([
    'dashboard', 'team_directory', 'projects_built', 'team_workspace', 'team_communication',
  ]),
  content_manager: new Set([
    'dashboard', 'portfolio', 'projects_built', 'vanguard', 'services', 'faqs', 'company', 'social', 'seasonal', 'talksy', 'products',
  ]),
  developer: new Set([
    'dashboard', 'requests', 'active_projects', 'team_directory', 'projects_built', 'team_workspace', 'team_communication', 'talksy',
  ]),
  crm: new Set([
    'dashboard', 'inquiries', 'requests', 'clients', 'team_directory', 'team_communication',
  ]),
};

function canAccessAdminView(role: string | undefined, viewId: CcViewId, isCrm?: boolean): boolean {
  if (!role || role === 'super_admin') return true;
  if (isCrm && (viewId === 'inquiries' || viewId === 'requests' || viewId === 'clients')) return true;
  const allowed = ROLE_ALLOWED_VIEWS[role];
  if (!allowed) return viewId === 'dashboard';
  return allowed.has(viewId);
}

function formatAdminRoleLabel(role: string | undefined, authMode: string | undefined, isCrm?: boolean): string {
  const base = !role || role === 'super_admin'
    ? 'CEO, Founder & Super Admin'
    : role.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const withCrm = isCrm && role !== 'super_admin' && role !== 'crm' ? `${base} · CRM` : base;
  return authMode === 'preview' ? `${withCrm} · Preview` : withCrm;
}

export function AdminConsolePage({ onNavigate, theme, onToggleTheme }: AdminConsolePageProps) {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [previewAvailable, setPreviewAvailable] = useState(false);
  const [adminIdentifier, setAdminIdentifier] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [bootstrap, setBootstrap] = useState<CcBootstrapData | null>(null);
  const [activeView, setActiveView] = useState<CcViewId>('dashboard');
  const [focusRef, setFocusRef] = useState<string | null>(null);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({
    Products: true,
    System: true,
  });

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
    async (opts: { previewSession?: boolean; identifier?: string; password?: string }) => {
      setAuthBusy(true);
      setAuthError('');
      const res = await ccFetch<{ token?: string; csrfToken?: string }>('/api/rvit/admin/login', {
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
      if (res.data.csrfToken) {
        setCsrfToken(res.data.csrfToken);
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
      const res = await ccFetch<{ authenticated?: boolean; previewAvailable?: boolean; csrfToken?: string }>(
        '/api/rvit/admin/verify',
      );
      if (!active) return;
      if (res.data.csrfToken) {
        setCsrfToken(res.data.csrfToken);
      }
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
    setCsrfToken('');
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
    if (!adminIdentifier.trim() || !passphrase.trim()) {
      setAuthError('Enter your administrator ID or email and password to continue.');
      return;
    }
    await handleLogin({ identifier: adminIdentifier.trim(), password: passphrase.trim() });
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
      <AuthGateShell
        variant="admin"
        headlineLead="Command"
        headlineAccent="Center"
        tagline="Manage projects, people and progress with the power of RVITians."
        formTitle="Operations & Delivery Console"
        formSubtitle="Verifying administrator session..."
        versionLabel="RVITians Command Center v2.0"
        theme={theme}
        onToggleTheme={onToggleTheme}
        onBackToWebsite={() => onNavigate('/')}
        switchPortalLabel="Open Crew Workspace"
        onSwitchPortal={() => onNavigate('/crew')}
        verifyingText="Verifying administrator session..."
      />
    );
  }

  if (!authenticated) {
    return (
      <AuthGateShell
        variant="admin"
        headlineLead="Command"
        headlineAccent="Center"
        tagline="Manage projects, people and progress with the power of RVITians."
        formTitle="Operations & Delivery Console"
        formSubtitle="Sign in to manage inquiries, Talksy AI project requests, active builds, recruitment, CMS content, and system backups."
        versionLabel="RVITians Command Center v2.0"
        theme={theme}
        onToggleTheme={onToggleTheme}
        onBackToWebsite={() => onNavigate('/')}
        switchPortalLabel="Open Crew Workspace"
        onSwitchPortal={() => onNavigate('/crew')}
        error={authError}
      >
        <form onSubmit={(e) => void handlePassphraseSubmit(e)}>
          <AuthTextField
            id="cc-admin-identifier"
            label="Administrator ID or Email"
            type="text"
            icon="user"
            value={adminIdentifier}
            onChange={setAdminIdentifier}
            placeholder="Admin ID or admin@rvitians.com"
            disabled={authBusy}
            required
          />

          <AuthPasswordField
            id="cc-passphrase"
            label="Administrator Password"
            value={passphrase}
            onChange={setPassphrase}
            placeholder="Enter administrator password"
            disabled={authBusy}
            required
          />

          <button
            type="submit"
            className="cc-btn cc-auth-primary-submit cc-auth-submit-btn"
            style={{ width: '100%', height: 42 }}
            disabled={authBusy}
          >
            <Lock className={`w-4 h-4 ${authBusy ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{authBusy ? 'Signing In...' : 'Sign In to Command Center'}</span>
            {!authBusy && <ChevronRight className="w-4 h-4" aria-hidden="true" />}
          </button>
        </form>

        {previewAvailable && (
          <div style={{ marginTop: 14 }}>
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
      </AuthGateShell>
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
    if (!canAccessAdminView(currentUser?.role, activeView, currentUser?.isCrm)) {
      return (
        <DashboardOverview
          initialOverview={bootstrap?.overview || null}
          onNavigateView={navigateView}
          onRefreshShell={loadBootstrap}
          onToast={pushToast}
        />
      );
    }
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
      case 'crm_team':
        return <CrmTeamView {...sharedProps} />;
      case 'projects_built':
        return <ProjectsBuiltByTeamView {...sharedProps} />;
      case 'team_workspace':
        return <TeamWorkspaceView {...sharedProps} />;
      case 'team_communication':
        return <TeamCommunicationView {...sharedProps} userRole={currentUser?.role} />;
      case 'careers':
        return <CareersView {...sharedProps} />;
      case 'positions':
        return <PositionsView {...sharedProps} />;
      case 'buildx_challenges':
        return <BuildXChallengesView {...sharedProps} />;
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
      case 'seasonal':
        return <SeasonalAtmosphereView {...sharedProps} />;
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
            {NAV_GROUPS.map((group) => {
              const visibleItems = group.items.filter((item) => canAccessAdminView(currentUser?.role, item.id, currentUser?.isCrm));
              if (visibleItems.length === 0) return null;
              const containsActive = visibleItems.some((item) => item.id === activeView);
              const isGroupCollapsed = !sidebarCollapsed && !containsActive && Boolean(collapsedGroups[group.label]);
              return (
              <div key={group.label} className="cc-nav-group">
                {!sidebarCollapsed && (
                  <button
                    type="button"
                    className="cc-nav-group-label"
                    aria-expanded={!isGroupCollapsed}
                    onClick={() =>
                      setCollapsedGroups((prev) => ({ ...prev, [group.label]: !isGroupCollapsed }))
                    }
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      width: '100%',
                      background: 'transparent',
                      border: 0,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <span>{group.label}</span>
                    {isGroupCollapsed ? (
                      <ChevronRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-3 h-3 shrink-0" aria-hidden="true" />
                    )}
                  </button>
                )}
                {!isGroupCollapsed && visibleItems.map((item) => {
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
              );
            })}
          </nav>

          <div className="cc-sidebar-footer">
            <div className="cc-sidebar-user">
              <span className="cc-avatar" aria-hidden="true">
                {getInitials(currentUser?.fullName || 'RV Admin')}
              </span>
              <div className="cc-sidebar-user-meta">
                <strong>{currentUser?.fullName || 'Vamsi Krishna Ravilla'}</strong>
                <span style={{ color: 'var(--cc-gold)', fontWeight: 600 }}>
                  {formatAdminRoleLabel(currentUser?.role, currentUser?.authMode, currentUser?.isCrm)}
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
                    if (notifOpen && unreadCount > 0) {
                      void handleMarkNotificationsRead();
                    }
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
                    {notifications.filter((n) => !n.isRead).length === 0 ? (
                      <div className="cc-empty" style={{ padding: '20px 14px' }}>
                        <strong>All caught up</strong>
                        No active alerts right now.
                      </div>
                    ) : (
                      notifications.filter((n) => !n.isRead).map((n) => {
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
            {authenticated && bootstrap && activeView === 'settings' && (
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
