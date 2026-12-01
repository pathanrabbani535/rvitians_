import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Building2,
  ChevronDown,
  Cloud,
  Code2,
  Compass,
  Cpu,
  Globe,
  Layers,
  Menu,
  Moon,
  Rocket,
  Search,
  Smartphone,
  Sparkles,
  Sun,
  Webhook,
  Workflow,
  X,
  type LucideIcon,
} from 'lucide-react';
import { SERVICES_DETAILED } from '../data/siteData';
import type { AppRoute } from '../types/rvitians';
import { smoothScrollToSection } from './CursorFollower';

const SERVICE_NAV_ICONS: Record<string, LucideIcon> = {
  'custom-software-development': Code2,
  'website-development': Globe,
  'mobile-application-development': Smartphone,
  'enterprise-application-development': Building2,
  'ai-machine-learning': Cpu,
  'cloud-solutions': Cloud,
  'api-development-integration': Webhook,
  'ui-ux-design': Layers,
  'erp-business-automation': Workflow,
  'digital-transformation': Sparkles,
  'data-analytics': BarChart3,
  'it-consulting': Compass,
};

interface NavbarProps {
  currentRoute: AppRoute;
  activeHomeSection?: string;
  onNavigate: (route: AppRoute, options?: { focusId?: string }) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenQuickFind: () => void;
}

const PRIMARY_NAV_LINKS: { label: string; route: AppRoute; homeSectionIds?: string[] }[] = [
  { label: 'Home', route: '/', homeSectionIds: ['hero-banner'] },
  { label: 'About', route: '/about', homeSectionIds: ['overview'] },
  { label: 'Services', route: '/services', homeSectionIds: ['our-offerings'] },
  { label: 'Solutions', route: '/solutions', homeSectionIds: ['why-rvitians'] },
  { label: 'Products', route: '/products', homeSectionIds: ['ecosystem'] },
  { label: 'Portfolio', route: '/portfolio', homeSectionIds: ['our-work-item-swiper'] },
  { label: 'Careers', route: '/careers', homeSectionIds: ['careers-preview'] },
  { label: 'Contact', route: '/contact', homeSectionIds: ['contact-us'] },
];

const MOBILE_ALL_LINKS: { label: string; route: AppRoute }[] = [
  { label: 'Home', route: '/' },
  { label: 'About', route: '/about' },
  { label: 'Services', route: '/services' },
  { label: 'Solutions', route: '/solutions' },
  { label: 'Products', route: '/products' },
  { label: 'Portfolio', route: '/portfolio' },
  { label: 'Careers', route: '/careers' },
  { label: 'Contact', route: '/contact' },
  { label: 'Start a Project (AI)', route: '/chat' },
  { label: 'Admin Console', route: '/admin' },
];

export function Navbar({
  currentRoute,
  activeHomeSection = 'hero-banner',
  onNavigate,
  theme,
  onToggleTheme,
  onOpenQuickFind,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hoveredRoute, setHoveredRoute] = useState<AppRoute | null>(null);
  const [servicesMenuOpen, setServicesMenuOpen] = useState(false);
  const closeMenuTimerRef = useRef<number | null>(null);
  const [activePillRect, setActivePillRect] = useState<{ left: number; width: number; visible: boolean }>({
    left: 0,
    width: 0,
    visible: false,
  });
  const [hoverPillRect, setHoverPillRect] = useState<{ left: number; width: number; visible: boolean }>({
    left: 0,
    width: 0,
    visible: false,
  });

  const navRef = useRef<HTMLElement | null>(null);
  const linkRefs = useRef<Partial<Record<AppRoute, HTMLAnchorElement | null>>>({});

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setServicesMenuOpen(false);
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKeyDown);
      if (closeMenuTimerRef.current) {
        window.clearTimeout(closeMenuTimerRef.current);
      }
    };
  }, []);

  const openServicesMenu = useCallback(() => {
    if (closeMenuTimerRef.current) {
      window.clearTimeout(closeMenuTimerRef.current);
      closeMenuTimerRef.current = null;
    }
    setServicesMenuOpen(true);
  }, []);

  const scheduleCloseServicesMenu = useCallback(() => {
    if (closeMenuTimerRef.current) {
      window.clearTimeout(closeMenuTimerRef.current);
    }
    closeMenuTimerRef.current = window.setTimeout(() => {
      setServicesMenuOpen(false);
    }, 130);
  }, []);

  function handleLinkClick(route: AppRoute, options?: { focusId?: string }) {
    setMobileOpen(false);
    setServicesMenuOpen(false);
    if (route === '/' && currentRoute === '/' && !options?.focusId) {
      smoothScrollToSection('hero-banner', 0);
      return;
    }
    onNavigate(route, options);
  }

  const activeRoute = PRIMARY_NAV_LINKS.some((link) => link.route === currentRoute)
    ? currentRoute
    : null;
  const secondaryHoverRoute = hoveredRoute && hoveredRoute !== activeRoute ? hoveredRoute : null;

  const measureIndicators = useCallback(() => {
    const measureRoute = (route: AppRoute | null) => {
      if (!route) return { left: 0, width: 0, visible: false };
      const targetEl = linkRefs.current[route];
      if (!targetEl || targetEl.offsetWidth === 0) {
        return { left: 0, width: 0, visible: false };
      }
      return { left: targetEl.offsetLeft, width: targetEl.offsetWidth, visible: true };
    };

    const nextActive = measureRoute(activeRoute);
    setActivePillRect((prev) =>
      prev.visible === nextActive.visible &&
      prev.left === nextActive.left &&
      prev.width === nextActive.width
        ? prev
        : nextActive,
    );

    const nextHover = measureRoute(secondaryHoverRoute);
    setHoverPillRect((prev) => {
      if (!nextHover.visible) {
        return prev.visible ? { ...prev, visible: false } : prev;
      }
      return prev.visible && prev.left === nextHover.left && prev.width === nextHover.width
        ? prev
        : nextHover;
    });
  }, [activeRoute, secondaryHoverRoute]);

  useLayoutEffect(() => {
    measureIndicators();
  }, [measureIndicators, theme]);

  useEffect(() => {
    const navEl = navRef.current;
    if (!navEl) return undefined;

    const onResize = () => measureIndicators();
    const rafId = window.requestAnimationFrame(measureIndicators);
    const settleTimer = window.setTimeout(measureIndicators, 120);
    window.addEventListener('resize', onResize, { passive: true });
    document.fonts?.ready?.then(() => measureIndicators()).catch(() => {});

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measureIndicators());
      ro.observe(navEl);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
    };
  }, [measureIndicators]);

  const isHeroTop = currentRoute === '/' && !scrolled;
  const isLight = theme === 'light';

  const headerClasses =
    currentRoute === '/'
      ? 'fixed top-0 inset-x-0 z-40 bg-transparent border-b border-transparent pointer-events-none transform-gpu'
      : 'sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#070B14]/95 backdrop-blur-md transform-gpu';

  const navCapsuleClasses = isLight
    ? 'bg-white/95 border-slate-200/95 shadow-[0_8px_28px_rgba(15,23,42,0.14)]'
    : 'bg-[#050918]/85 border-white/20 shadow-[0_8px_28px_rgba(2,6,23,0.55)]';

  return (
    <header className={headerClasses}>
      <div className="max-w-[1400px] mx-auto pl-4 sm:pl-6 lg:pl-10 xl:pl-[84px] pr-2 sm:pr-4 lg:pr-2 xl:pr-2 h-16 sm:h-[70px] flex items-center justify-between gap-2 sm:gap-3">
        {/* Zone 1: Clean Text Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('/');
          }}
          className={`pointer-events-auto inline-flex items-center shrink-0 font-display text-lg sm:text-xl font-extrabold tracking-tight px-3.5 py-1.5 rounded-full border transition-[background-color,border-color,color,box-shadow] duration-200 ${
            isHeroTop
              ? 'border-transparent bg-transparent text-white [text-shadow:0_2px_12px_rgba(2,6,23,0.85)]'
              : currentRoute === '/'
                ? isLight
                  ? 'bg-white/95 text-slate-900 border-slate-200/90 shadow-sm backdrop-blur-md'
                  : 'bg-[#050918]/85 text-white border-white/20 shadow-sm backdrop-blur-md'
                : 'border-transparent bg-transparent text-slate-900 dark:text-white'
          }`}
        >
          RVITians
        </a>

        {/* Zone 2: Single Unified Circular-Cornered Capsule Bar (Navs + Search + Theme Toggle + Start a Project) */}
        <div
          className={`pointer-events-auto flex items-center gap-1 lg:gap-1.5 rounded-full p-1.5 lg:px-2 lg:py-1.5 border backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-300 ml-auto min-w-0 max-w-full ${navCapsuleClasses}`}
        >
          <nav
            ref={navRef}
            onMouseLeave={() => {
              setHoveredRoute(null);
              scheduleCloseServicesMenu();
            }}
            className="hidden lg:flex relative items-center gap-0.5"
            aria-label="Primary Navigation"
          >
            {/* Persistent Active-Page Pill (stays anchored on current page even while hovering other links) */}
            <span
              data-testid="nav-active-pill"
              aria-hidden="true"
              style={{
                transform: `translate3d(${activePillRect.left}px, 0, 0)`,
                width: `${activePillRect.width}px`,
                display: activePillRect.visible ? 'block' : 'none',
              }}
              className={`pointer-events-none absolute inset-y-0 left-0 rounded-full transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
                isLight
                  ? 'bg-slate-900/[0.08] border border-slate-300/90 shadow-[0_1px_6px_rgba(15,23,42,0.08)]'
                  : 'bg-white shadow-[0_2px_14px_rgba(255,255,255,0.22)]'
              }`}
            />

            {/* Second Hover-Only Translucent Pill (only appears when hovering other nav links) */}
            <span
              data-testid="nav-hover-pill"
              aria-hidden="true"
              style={{
                transform: `translate3d(${hoverPillRect.left}px, 0, 0)`,
                width: `${hoverPillRect.width}px`,
                opacity: hoverPillRect.visible ? 1 : 0,
              }}
              className={`pointer-events-none absolute inset-y-0 left-0 rounded-full transition-[transform,width,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
                isLight
                  ? 'bg-transparent border border-slate-300/85'
                  : 'bg-white/12 border border-white/25 backdrop-blur-sm'
              }`}
            />

            {PRIMARY_NAV_LINKS.map((item) => {
              const isSectionInView =
                currentRoute === '/' &&
                item.homeSectionIds !== undefined &&
                item.homeSectionIds.includes(activeHomeSection);
              const isActive = activeRoute === item.route;
              const isHovered = secondaryHoverRoute === item.route;
              const isServicesLink = item.route === '/services';

              return (
                <a
                  key={item.route}
                  ref={(el) => {
                    linkRefs.current[item.route] = el;
                  }}
                  href={item.route}
                  aria-current={
                    isActive ? 'page' : isSectionInView ? 'location' : undefined
                  }
                  aria-expanded={isServicesLink ? servicesMenuOpen : undefined}
                  aria-haspopup={isServicesLink ? 'menu' : undefined}
                  data-inview={isSectionInView ? 'true' : undefined}
                  data-hovered={isHovered ? 'true' : undefined}
                  onMouseEnter={() => {
                    setHoveredRoute(item.route);
                    if (isServicesLink) {
                      openServicesMenu();
                    } else {
                      setServicesMenuOpen(false);
                    }
                  }}
                  onFocus={() => {
                    setHoveredRoute(item.route);
                    if (isServicesLink) openServicesMenu();
                  }}
                  onBlur={() => setHoveredRoute((prev) => (prev === item.route ? null : prev))}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(item.route);
                  }}
                  className={`relative z-10 inline-flex items-center gap-1 px-2 xl:px-3 py-1.5 rounded-full text-[13px] xl:text-[14.5px] font-medium transition-colors duration-200 whitespace-nowrap shrink-0 border border-transparent ${
                    isActive
                      ? activePillRect.visible
                        ? 'text-slate-950 font-semibold'
                        : isLight
                          ? 'text-slate-950 font-semibold bg-slate-900/[0.08] border-slate-300/90'
                          : 'text-slate-950 font-semibold bg-white shadow-[0_2px_14px_rgba(255,255,255,0.22)]'
                      : isHovered
                        ? isLight
                          ? 'text-slate-950'
                          : 'text-white'
                        : isLight
                          ? 'text-slate-700 hover:text-slate-950'
                          : 'text-slate-100 hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {isServicesLink && (
                    <ChevronDown
                      className={`w-3.5 h-3.5 opacity-75 transition-transform duration-200 ${
                        servicesMenuOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  {isSectionInView && !isActive && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-0.5 left-1/2 -translate-x-1/2 w-4 h-[2px] rounded-full bg-gradient-to-r from-blue-500 to-sky-400"
                    />
                  )}
                </a>
              );
            })}

            {/* Services Hover Mega-Dropdown with All Services Footer */}
            {servicesMenuOpen && (
              <div
                onMouseEnter={openServicesMenu}
                onMouseLeave={scheduleCloseServicesMenu}
                className="absolute top-full left-0 pt-3 z-50 w-[560px] max-w-[calc(100vw-2rem)]"
              >
                <div
                  role="menu"
                  aria-label="Services Quick Menu"
                  className={`rounded-2xl border backdrop-blur-xl overflow-hidden ${
                    isLight
                      ? 'bg-white/95 border-slate-200/95 shadow-[0_24px_60px_-16px_rgba(15,23,42,0.2)]'
                      : 'bg-[#070E21]/95 border-sky-400/20 shadow-[0_24px_64px_-16px_rgba(2,6,23,0.88)]'
                  }`}
                >
                  <div
                    className={`px-4 py-2.5 border-b flex items-center justify-between ${
                      isLight ? 'border-slate-200/80 bg-slate-50/70' : 'border-slate-800/90 bg-slate-900/60'
                    }`}
                  >
                    <span className="font-mono text-[10.5px] font-semibold uppercase tracking-widest text-blue-700 dark:text-sky-400">
                      Software &amp; Technology Services
                    </span>
                    <span className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
                      {SERVICES_DETAILED.length} Disciplines
                    </span>
                  </div>

                  <div className="p-2.5 grid grid-cols-2 gap-1">
                    {SERVICES_DETAILED.map((svc) => {
                      const Icon = SERVICE_NAV_ICONS[svc.id] ?? Code2;
                      return (
                        <a
                          key={svc.id}
                          role="menuitem"
                          href={`/services#${svc.id}`}
                          onClick={(e) => {
                            e.preventDefault();
                            handleLinkClick('/services', { focusId: svc.id });
                          }}
                          className={`group flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition-colors ${
                            isLight
                              ? 'hover:bg-blue-50/90 text-slate-800'
                              : 'hover:bg-slate-800/80 text-slate-100'
                          }`}
                        >
                          <span
                            className={`inline-flex items-center justify-center w-7 h-7 rounded-lg shrink-0 transition-colors ${
                              isLight
                                ? 'bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white'
                                : 'bg-blue-950/70 text-sky-400 group-hover:bg-sky-500 group-hover:text-slate-950'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                          </span>
                          <span className="text-xs font-semibold truncate group-hover:text-blue-700 dark:group-hover:text-sky-300 transition-colors">
                            {svc.title}
                          </span>
                        </a>
                      );
                    })}
                  </div>

                  {/* Bottom All Services Bar */}
                  <div
                    className={`border-t px-3 py-2.5 ${
                      isLight
                        ? 'border-slate-200/80 bg-slate-50/85'
                        : 'border-slate-800/90 bg-slate-900/75'
                    }`}
                  >
                    <a
                      role="menuitem"
                      href="/services"
                      onClick={(e) => {
                        e.preventDefault();
                        handleLinkClick('/services');
                      }}
                      className={`group flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                        isLight
                          ? 'bg-blue-700 hover:bg-blue-800 text-white'
                          : 'bg-blue-600 hover:bg-blue-500 text-white'
                      }`}
                    >
                      <span>All Services</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </a>
                  </div>
                </div>
              </div>
            )}
          </nav>

          <span
            aria-hidden="true"
            className={`hidden lg:block h-5 w-px mx-0.5 shrink-0 ${isLight ? 'bg-slate-200' : 'bg-white/20'}`}
          />

          <button
            type="button"
            onClick={onOpenQuickFind}
            aria-label="Search site and quick jump (Ctrl+K)"
            title="Search site (Ctrl+K)"
            className={`inline-flex items-center justify-center sm:justify-between lg:justify-center xl:justify-between gap-1.5 p-2 sm:px-3 sm:py-1.5 lg:p-2 xl:px-3 xl:py-1.5 sm:w-[clamp(96px,18vw,156px)] lg:w-9 lg:h-9 xl:w-[clamp(124px,11vw,164px)] xl:h-auto rounded-full border text-xs xl:text-[13px] font-medium transition-[width,background-color,border-color,color] duration-200 whitespace-nowrap shrink ${
              isLight
                ? 'border-slate-200 bg-slate-100/90 text-slate-700 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700'
                : 'border-white/20 bg-white/10 text-slate-100 hover:bg-white/20 hover:border-sky-400/60'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <Search
                className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-blue-600' : 'text-sky-300'}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline lg:hidden xl:inline truncate">Search...</span>
            </span>
            <kbd
              className={`hidden xl:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono leading-none ${
                isLight
                  ? 'bg-white border border-slate-200 text-slate-500'
                  : 'bg-white/10 border border-white/15 text-slate-300'
              }`}
            >
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            className={`p-2 rounded-full border transition-colors shrink-0 ${
              isLight
                ? 'border-slate-200 bg-slate-100/90 text-slate-700 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700'
                : 'border-white/20 bg-white/10 text-white hover:bg-white/20 hover:border-sky-400/60'
            }`}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <a
            href="/chat"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('/chat');
            }}
            className="btn-sheen inline-flex items-center gap-1.5 px-3 py-1.5 xl:px-4 xl:py-2 rounded-full bg-blue-700 hover:bg-blue-800 text-white text-xs xl:text-sm font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0"
          >
            <Rocket className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Start a Project</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className={`lg:hidden p-1.5 rounded-full border transition-colors shrink-0 ${
              isLight
                ? 'border-slate-200 bg-slate-100/90 text-slate-700 hover:bg-slate-200/80'
                : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="pointer-events-auto lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#070B14]/95 backdrop-blur-md px-4 py-4 space-y-3"
        >
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenQuickFind();
            }}
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-300"
          >
            <Search className="w-4 h-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            <span>Search services, platforms, or pages...</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            {MOBILE_ALL_LINKS.map((item) => {
              const isActive = currentRoute === item.route;
              return (
                <a
                  key={item.route}
                  href={item.route}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(item.route);
                  }}
                  className={`px-3 py-2.5 rounded-lg text-sm font-medium ${
                    isActive
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </div>
        </nav>
      )}

      <div
        id="scrollProgressBar"
        className="scroll-progress-bar"
        aria-hidden="true"
      />
    </header>
  );
}
