import { Component, type ErrorInfo, type ReactNode, Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, Snowflake } from 'lucide-react';
import { CursorFollower } from './components/CursorFollower';
import { FloatingShareMenu } from './components/FloatingShareMenu';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { OrbitalPageLoader } from './components/OrbitalPageLoader';
import { PortfolioModal } from './components/PortfolioModal';
import { QuickFinderModal } from './components/QuickFinderModal';
import {
  isWinterSeason,
  resolveActiveSeason,
  SEASON_THEMES,
  SeasonalSnowfall,
  type SeasonalAtmosphereMode,
} from './components/SeasonalSnowfall';
import { TalksyAiPill } from './components/TalksyAiPill';
import { HomePage } from './pages/HomePage';
import type { AppRoute, PortfolioCaseStudy, SocialLinkItem } from './types/rvitians';
import {
  DEFAULT_SOCIAL_LINKS,
  getRouteSeoMeta,
  HOME_NAV_SECTIONS,
  normalizeRoutePath,
  resolveActiveHomeSection,
} from './utils/rvitiansLogic';
import { isKnownAppRoute, stripBasePath, withBasePath } from './utils/basePath';

const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const ServicesPage = lazy(() =>
  import('./pages/ServicesPage').then((m) => ({ default: m.ServicesPage })),
);
const SolutionsPage = lazy(() =>
  import('./pages/SolutionsPage').then((m) => ({ default: m.SolutionsPage })),
);
const ProductsPage = lazy(() =>
  import('./pages/ProductsPage').then((m) => ({ default: m.ProductsPage })),
);
const PortfolioPage = lazy(() =>
  import('./pages/PortfolioPage').then((m) => ({ default: m.PortfolioPage })),
);
const BuildXPage = lazy(() => import('./pages/BuildXPage').then((m) => ({ default: m.BuildXPage })));
const CareersPage = lazy(() => import('./pages/CareersPage').then((m) => ({ default: m.CareersPage })));
const ContactPage = lazy(() => import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const ChatBoardPage = lazy(() =>
  import('./pages/ChatBoardPage').then((m) => ({ default: m.ChatBoardPage })),
);
const AdminConsolePage = lazy(() =>
  import('./pages/AdminConsolePage').then((m) => ({ default: m.AdminConsolePage })),
);
const CrewConsolePage = lazy(() =>
  import('./pages/CrewConsolePage').then((m) => ({ default: m.CrewConsolePage })),
);
const PrivacyPage = lazy(() =>
  import('./pages/LegalAndSitemapPages').then((m) => ({ default: m.PrivacyPage })),
);
const TermsPage = lazy(() =>
  import('./pages/LegalAndSitemapPages').then((m) => ({ default: m.TermsPage })),
);
const SitemapPage = lazy(() =>
  import('./pages/LegalAndSitemapPages').then((m) => ({ default: m.SitemapPage })),
);

interface NavigateOptions {
  focusId?: string;
  prefillService?: string;
  prefillDescription?: string;
}

class PageErrorBoundary extends Component<
  { routeKey: string; children: ReactNode },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected workspace render error' };
  }

  componentDidUpdate(prevProps: { routeKey: string }) {
    if (prevProps.routeKey !== this.props.routeKey && this.state.hasError) {
      this.setState({ hasError: false, message: '' });
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('PageErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-slate-950 text-slate-100">
          <div className="max-w-md w-full rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-semibold text-white">Something went wrong loading this view</h2>
            <p className="text-sm text-slate-300 break-words">{this.state.message}</p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-semibold text-sm hover:bg-amber-400"
              >
                Reload Page
              </button>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="px-4 py-2 rounded-lg border border-slate-700 text-slate-200 text-sm hover:bg-slate-800"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined'
      ? normalizeRoutePath(stripBasePath(window.location.pathname))
      : '/',
  );
  const [isNotFound, setIsNotFound] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? Boolean(window.__RVIT_NOT_FOUND__) || !isKnownAppRoute(window.location.pathname)
      : false,
  );
  const [previousRoute, setPreviousRoute] = useState<AppRoute>('/');
  const [focusId, setFocusId] = useState<string | undefined>(() =>
    typeof window !== 'undefined' && window.location.hash
      ? window.location.hash.replace(/^#/, '')
      : undefined,
  );
  const [prefillService, setPrefillService] = useState<string>('');
  const [prefillDescription, setPrefillDescription] = useState<string>('');
  const [modalProject, setModalProject] = useState<PortfolioCaseStudy | null>(null);
  const [quickFindOpen, setQuickFindOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [activeHomeSection, setActiveHomeSection] = useState<string>('hero-banner');
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>(() =>
    DEFAULT_SOCIAL_LINKS.map((item) => ({ ...item })),
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('rvitians_theme');
      if (saved === 'dark' || saved === 'light') return saved;
      return 'dark';
    }
    return 'dark';
  });
  const [snowEnabled, setSnowEnabled] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('rvitians_snow_enabled');
      if (saved === '1') return true;
      if (saved === '0') return false;
    }
    return isWinterSeason();
  });
  const [adminSeasonMode, setAdminSeasonMode] = useState<SeasonalAtmosphereMode>('auto');
  const activeSeason = resolveActiveSeason(adminSeasonMode);

  useEffect(() => {
    const root = document.documentElement;
    const isCcRoute = currentRoute === '/admin' || currentRoute === '/crew';
    if (activeSeason && !isCcRoute) {
      root.setAttribute('data-season', activeSeason);
    } else {
      root.removeAttribute('data-season');
    }
    return () => {
      root.removeAttribute('data-season');
    };
  }, [activeSeason, currentRoute]);

  useEffect(() => {
    try {
      window.localStorage.setItem('rvitians_snow_enabled', snowEnabled ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [snowEnabled]);
  const [pageLoaderVisible, setPageLoaderVisible] = useState(true);
  const [pageLoaderFading, setPageLoaderFading] = useState(false);
  const hasMountedLoaderRef = useRef(false);
  const loaderTimersRef = useRef<{ fade?: number; hide?: number }>({});

  const triggerPageLoader = useCallback((holdMs: number) => {
    if (loaderTimersRef.current.fade) window.clearTimeout(loaderTimersRef.current.fade);
    if (loaderTimersRef.current.hide) window.clearTimeout(loaderTimersRef.current.hide);

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const effectiveHold = reduced ? Math.min(holdMs, 160) : holdMs;
    const fadeDuration = reduced ? 120 : 280;

    setPageLoaderVisible(true);
    setPageLoaderFading(false);

    loaderTimersRef.current.fade = window.setTimeout(() => {
      setPageLoaderFading(true);
      loaderTimersRef.current.hide = window.setTimeout(() => {
        setPageLoaderVisible(false);
        setPageLoaderFading(false);
      }, fadeDuration);
    }, effectiveHold);
  }, []);

  useEffect(() => {
    const hold = hasMountedLoaderRef.current ? 1420 : 1540;
    hasMountedLoaderRef.current = true;
    triggerPageLoader(hold);
  }, [currentRoute, triggerPageLoader]);

  useEffect(() => {
    return () => {
      if (loaderTimersRef.current.fade) window.clearTimeout(loaderTimersRef.current.fade);
      if (loaderTimersRef.current.hide) window.clearTimeout(loaderTimersRef.current.hide);
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch(withBasePath('/api/rvit/social-links'), { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.ok) return;
        if (Array.isArray(data.links)) {
          setSocialLinks(data.links as SocialLinkItem[]);
        }
        if (typeof data.seasonalAtmosphere === 'string') {
          setAdminSeasonMode(data.seasonalAtmosphere as SeasonalAtmosphereMode);
        }
      })
      .catch(() => undefined);

    const onSocialLinksUpdated = (e: Event) => {
      const detail = (e as CustomEvent<SocialLinkItem[]>).detail;
      if (Array.isArray(detail)) {
        setSocialLinks(detail);
      }
    };
    const onStorageSync = (e: StorageEvent) => {
      if (e.key !== 'rvit_social_links_snapshot' || !e.newValue) return;
      try {
        const parsed = JSON.parse(e.newValue) as { links?: SocialLinkItem[] };
        if (Array.isArray(parsed.links)) setSocialLinks(parsed.links);
      } catch {
        // Ignore malformed snapshot
      }
    };
    window.addEventListener('rvit:social-links-updated', onSocialLinksUpdated);
    window.addEventListener('storage', onStorageSync);
    return () => {
      active = false;
      window.removeEventListener('rvit:social-links-updated', onSocialLinksUpdated);
      window.removeEventListener('storage', onStorageSync);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('rvitians_theme', theme);
  }, [theme]);

  useEffect(() => {
    let rafId = 0;

    const updateScrollState = () => {
      rafId = 0;
      setShowScrollTop(window.scrollY > 360);
      if (currentRoute === '/') {
        const rects = HOME_NAV_SECTIONS.map((sec) => {
          const el = document.getElementById(sec.id);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { id: sec.id, top: r.top, bottom: r.bottom };
        }).filter((entry): entry is { id: string; top: number; bottom: number } => entry !== null);

        if (rects.length > 0) {
          const isAtBottom =
            window.scrollY > 40 &&
            window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 16;
          setActiveHomeSection(resolveActiveHomeSection(rects, 240, isAtBottom));
        }
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScrollState);
      }
    };

    updateScrollState();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.cancelAnimationFrame(rafId);
    };
  }, [currentRoute]);

  useEffect(() => {
    const onShortcut = (e: KeyboardEvent) => {
      if (currentRoute === '/admin') return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickFindOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, [currentRoute]);

  useEffect(() => {
    const meta = getRouteSeoMeta(currentRoute);
    document.title = meta.title;
    const canonicalHref = `${window.location.origin}${withBasePath(meta.canonicalPath)}`;
    const isPrivate = currentRoute === '/admin' || currentRoute === '/crew' || isNotFound;

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };

    setMeta('meta[name="description"]', meta.description);
    setMeta('meta[name="keywords"]', meta.keywords);
    setMeta(
      'meta[name="robots"]',
      isPrivate
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    );
    setMeta('meta[property="og:url"]', canonicalHref);
    setMeta('meta[property="og:title"]', meta.title);
    setMeta('meta[property="og:description"]', meta.description);
    setMeta('meta[name="twitter:title"]', meta.title);
    setMeta('meta[name="twitter:description"]', meta.description);

    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) {
      canonical.setAttribute('href', canonicalHref);
    }
  }, [currentRoute, isNotFound]);

  useEffect(() => {
    const onPopState = () => {
      setIsNotFound(!isKnownAppRoute(window.location.pathname));
      setCurrentRoute(normalizeRoutePath(stripBasePath(window.location.pathname)));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleNavigate = useCallback((route: AppRoute, options?: NavigateOptions) => {
    setIsNotFound(false);
    setFocusId(options?.focusId);
    setPrefillService(options?.prefillService ?? '');
    setPrefillDescription(options?.prefillDescription ?? '');
    setModalProject(null);
    setQuickFindOpen(false);

    if (route === '/chat' && currentRoute !== '/chat') {
      setPreviousRoute(currentRoute);
    }

    const targetUrl = withBasePath(
      route === '/about' && options?.focusId ? `${route}#${options.focusId}` : route,
    );
    if (`${window.location.pathname}${window.location.hash}` !== targetUrl) {
      window.history.pushState({}, '', targetUrl);
    }
    setCurrentRoute(route);
    if (!(route === '/about' && options?.focusId)) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    }
  }, [currentRoute]);

  const handleBackFromChat = useCallback(() => {
    const target: AppRoute = previousRoute && previousRoute !== '/chat' ? previousRoute : '/';
    handleNavigate(target);
  }, [handleNavigate, previousRoute]);

  function renderPage() {
    if (isNotFound) {
      return (
        <section className="min-h-[70vh] flex items-center justify-center px-6 py-24">
          <div className="max-w-lg text-center space-y-5">
            <p className="text-xs font-mono uppercase tracking-[0.25em] text-blue-600 dark:text-blue-400">
              404 · Route Not Found
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              This page could not be found
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base">
              The requested path does not match an active RVITians page. Return to the main platform or explore our services.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleNavigate('/')}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors"
              >
                Back to Home
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('/sitemap')}
                className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium transition-colors"
              >
                View Sitemap
              </button>
            </div>
          </div>
        </section>
      );
    }

    switch (currentRoute) {
      case '/':
        return (
          <HomePage
            onNavigate={handleNavigate}
            onOpenQuickFind={() => setQuickFindOpen(true)}
          />
        );
      case '/about':
        return <AboutPage initialFocusId={focusId} onNavigate={handleNavigate} />;
      case '/services':
        return <ServicesPage initialFocusId={focusId} onNavigate={handleNavigate} />;
      case '/solutions':
        return <SolutionsPage onNavigate={handleNavigate} />;
      case '/products':
        return <ProductsPage initialFocusId={focusId} onNavigate={handleNavigate} />;
      case '/portfolio':
        return <PortfolioPage onSelectProject={(project) => setModalProject(project)} />;
      case '/buildx':
        return <BuildXPage onNavigate={handleNavigate} />;
      case '/careers':
        return <CareersPage onNavigate={handleNavigate} />;
      case '/contact':
        return (
          <ContactPage
            prefillService={prefillService}
            prefillDescription={prefillDescription}
            onNavigate={handleNavigate}
          />
        );
      case '/chat':
        return (
          <ChatBoardPage
            onNavigate={handleNavigate}
            onBack={handleBackFromChat}
            theme={theme}
            onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          />
        );
      case '/admin':
        return (
          <AdminConsolePage
            onNavigate={handleNavigate}
            theme={theme}
            onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          />
        );
      case '/crew':
        return <CrewConsolePage />;
      case '/privacy':
        return <PrivacyPage />;
      case '/terms':
        return <TermsPage />;
      case '/sitemap':
        return <SitemapPage onNavigate={handleNavigate} />;
      default:
        return (
          <HomePage
            onNavigate={handleNavigate}
            onOpenQuickFind={() => setQuickFindOpen(true)}
          />
        );
    }
  }

  const isCommandCenter = currentRoute === '/admin' || currentRoute === '/crew';
  const isChatScreen = currentRoute === '/chat';
  const hideSiteChrome = isCommandCenter || isChatScreen;

  return (
    <div
      className={`${
        isChatScreen ? 'h-[100dvh] overflow-hidden' : 'min-h-screen'
      } flex flex-col bg-[#F8FAFC] dark:bg-[#050918] text-[#0F172A] dark:text-[#F8FAFC] transition-colors`}
    >
      <OrbitalPageLoader visible={pageLoaderVisible} fading={pageLoaderFading} />

      {!isCommandCenter && <CursorFollower />}
      {!isCommandCenter && (
        <SeasonalSnowfall
          enabled={snowEnabled && adminSeasonMode !== 'off'}
          theme={theme}
          mode={adminSeasonMode}
        />
      )}

      {!hideSiteChrome && (
        <Navbar
          currentRoute={currentRoute}
          activeHomeSection={activeHomeSection}
          onNavigate={handleNavigate}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onOpenQuickFind={() => setQuickFindOpen(true)}
        />
      )}

      <main className={isChatScreen ? 'flex-1 min-h-0 overflow-hidden' : 'flex-1'}>
        <div
          key={currentRoute}
          className={isChatScreen ? 'h-full overflow-hidden' : 'transition-opacity duration-200'}
        >
          <PageErrorBoundary routeKey={currentRoute}>
            <Suspense fallback={<OrbitalPageLoader inline visible />}>
              {renderPage()}
            </Suspense>
          </PageErrorBoundary>
        </div>
      </main>

      {!hideSiteChrome && (
        <Footer
          onNavigate={handleNavigate}
          seasonalActive={snowEnabled && adminSeasonMode !== 'off'}
          seasonMode={adminSeasonMode}
        />
      )}

      {/* Scroll-to-Top + Share + Talksy AI Floating Controls */}
      {!hideSiteChrome && (
        <div className="fixed bottom-4 right-4 z-30 flex flex-col items-end gap-2">
          <button
            id="scrollTopBtn"
            type="button"
            onClick={() => {
              const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
              window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
            }}
            aria-label="Scroll to top"
            aria-hidden={!showScrollTop}
            tabIndex={showScrollTop ? 0 : -1}
            className={`scroll-up p-2.5 rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 shadow-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-300 ${
              showScrollTop
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-3 pointer-events-none'
            }`}
          >
            <ArrowUp className="w-4 h-4" aria-hidden="true" />
          </button>

          {adminSeasonMode !== 'off' && activeSeason && (
            <button
              type="button"
              onClick={() => setSnowEnabled((prev) => !prev)}
              aria-label={snowEnabled ? 'Pause seasonal effect' : 'Enable seasonal effect'}
              aria-pressed={snowEnabled}
              title={`${SEASON_THEMES[activeSeason].label} — Effect ${snowEnabled ? 'On' : 'Off'}`}
              style={
                snowEnabled
                  ? {
                      borderColor: 'var(--rvit-season-border)',
                      color: 'var(--rvit-season-accent)',
                    }
                  : undefined
              }
              className={`p-2.5 rounded-xl border shadow-md transition-all duration-300 ${
                snowEnabled
                  ? 'bg-white/95 dark:bg-[#0B1120]/95 hover:scale-105'
                  : 'bg-white dark:bg-[#0B1120] border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Snowflake className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <FloatingShareMenu
            links={socialLinks}
            snowActive={snowEnabled && adminSeasonMode !== 'off'}
            seasonMode={adminSeasonMode}
          />

          <TalksyAiPill
            id="rvitAiFloatingLauncher"
            size="md"
            label="Talksy AI"
            snowActive={snowEnabled && adminSeasonMode !== 'off'}
            seasonMode={adminSeasonMode}
            href={withBasePath('/chat')}
            ariaLabel="Open Talksy — RVITians AI Assistant"
            onClick={(e) => {
              e.preventDefault();
              handleNavigate('/chat');
            }}
          />
        </div>
      )}

      <QuickFinderModal
        open={quickFindOpen}
        onClose={() => setQuickFindOpen(false)}
        onNavigate={handleNavigate}
        onSelectProject={(project) => setModalProject(project)}
      />

      <PortfolioModal
        project={modalProject}
        onClose={() => setModalProject(null)}
        onStartSimilar={(proj) =>
          handleNavigate('/contact', {
            prefillService:
              proj.filterGroup === 'AgriTech & AI'
                ? 'AI & Machine Learning'
                : proj.filterGroup === 'Global Healthcare'
                  ? 'Website Development'
                  : proj.filterGroup === 'Cybersecurity & Forensics'
                    ? 'Enterprise Application Development'
                    : 'Custom Software Development',
            prefillDescription: `Interested in discussing an architecture similar to ${proj.name} (${proj.categoryLabel}).`,
          })
        }
      />
    </div>
  );
}
