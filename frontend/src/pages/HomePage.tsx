import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Briefcase,
  Check,
  CheckCircle2,
  Compass,
  Cpu,
  GitBranch,
  Headphones,
  Layers,
  Mail,
  MapPin,
  Pause,
  Phone,
  Play,
  Plus,
  Rocket,
  Search,
  Sparkles,
  TrendingUp,
  Users,
  Workflow,
} from 'lucide-react';
import heroPosterImg from '../assets/images/hero_saas_enterprise_1794641962554.jpg';
import { withBasePath } from '../utils/basePath';
import {
  CAREER_TRACKS,
  COMPANY_META,
  FAQ_ITEMS,
  HOME_STORIES_SHOWCASE,
  LIFECYCLE_STAGES,
  PRODUCT_DOMAINS,
  resolvePortfolioImage,
  SERVICES_DETAILED,
  TECH_ECOSYSTEM,
  WHY_CHOOSE_RVITIANS,
  type HomeStoryCase,
} from '../data/siteData';
import type { AppRoute, FaqItem, PortfolioCaseStudy, ProductDomain, ServiceDetail } from '../types/rvitians';
import { easeOutQuart } from '../utils/rvitiansLogic';
import { ContactFormCard } from '../components/ContactFormCard';
import { smoothScrollToSection } from '../components/CursorFollower';
import { IdentityExplorer } from '../components/IdentityExplorer';
import { LifecycleTimeline } from '../components/LifecycleTimeline';
import { OverviewAbstractBackdrop } from '../components/OverviewAbstractBackdrop';
import { OverviewShowcase } from '../components/OverviewShowcase';
import { PortfolioCoverflow } from '../components/PortfolioCoverflow';
import { Reveal } from '../components/Reveal';
import { SectionArtBackdrop } from '../components/SectionArtBackdrop';
import { ServiceQuickModal } from '../components/ServiceQuickModal';
import { ServicesLayeredParallax } from '../components/ServicesLayeredParallax';
import { TechIsometricFlow } from '../components/TechIsometricFlow';

interface HomePageProps {
  onNavigate: (
    route: AppRoute,
    options?: { focusId?: string; prefillService?: string; prefillDescription?: string },
  ) => void;
  onOpenQuickFind: () => void;
}

const HERO_CYCLE_HEADLINES = [
  'RVITIANS INNOVATIVE SERVICE SOLUTIONS',
  'NEXT-GEN ENTERPRISE SAAS ACCELERATION',
  'PRODUCTION-GRADE WEB CLIENT PLATFORMS',
  'AUTONOMOUS CLOUD & AI ECOSYSTEMS',
] as const;

const HERO_PARTICLE_SPECS = [
  { top: '14%', left: '9%', size: 4, dx: '18px', dy: '-24px', dur: '11s', delay: '0s' },
  { top: '24%', left: '22%', size: 3, dx: '-14px', dy: '-18px', dur: '14s', delay: '1.2s' },
  { top: '18%', left: '46%', size: 5, dx: '22px', dy: '16px', dur: '13s', delay: '0.5s' },
  { top: '28%', left: '68%', size: 3, dx: '-20px', dy: '-22px', dur: '12s', delay: '2s' },
  { top: '16%', left: '84%', size: 4, dx: '14px', dy: '-20px', dur: '15s', delay: '0.8s' },
  { top: '44%', left: '14%', size: 3, dx: '16px', dy: '18px', dur: '11s', delay: '1.7s' },
  { top: '48%', left: '34%', size: 4, dx: '-18px', dy: '-14px', dur: '13.5s', delay: '0.4s' },
  { top: '42%', left: '78%', size: 5, dx: '-16px', dy: '20px', dur: '12.5s', delay: '1.4s' },
  { top: '62%', left: '8%', size: 4, dx: '12px', dy: '-16px', dur: '14s', delay: '0.6s', desktopOnly: true },
  { top: '66%', left: '90%', size: 3, dx: '-15px', dy: '-19px', dur: '12s', delay: '2.4s', desktopOnly: true },
  { top: '34%', left: '56%', size: 3, dx: '14px', dy: '-12px', dur: '16s', delay: '1.1s', desktopOnly: true },
  { top: '54%', left: '62%', size: 4, dx: '-12px', dy: '16px', dur: '13s', delay: '2.1s', desktopOnly: true },
] as const;

const CAPABILITY_TICKER_ITEMS = [
  'API ENGINEERING',
  'ERP SYSTEMS',
  'CUSTOM SOFTWARE',
  'CLOUD ARCHITECTURE',
  'AI & AUTOMATION',
  'UI/UX DESIGN',
  'FULL-STACK PLATFORMS',
  'ENTERPRISE SECURITY',
] as const;

const PRODUCT_DOMAIN_META: Record<
  string,
  {
    envLabel: string;
    subtitle: string;
    footerTag: string;
    bullets: [string, string, string];
    icon: typeof Briefcase;
  }
> = {
  opssuite: {
    envLabel: 'Cloud & On-Premise',
    subtitle: 'Operational Suites Built for Daily Business Velocity',
    footerTag: 'RVITians OpsSuite • Custom & Turnkey Deployment',
    bullets: [
      'Role-based team workspaces',
      'Automated billing, PDF & report generation',
      'Real-time audit & activity timelines',
    ],
    icon: Briefcase,
  },
  cloudpulse: {
    envLabel: 'Multi-Tenant Cloud',
    subtitle: 'Scalable Multi-Tenant Cloud Software Platforms',
    footerTag: 'RVITians CloudPulse • Production Multi-Tenant Engine',
    bullets: [
      'Secure multi-tenant isolation',
      'Subscription, seats & workspace billing',
      'REST & Webhook extensible core',
    ],
    icon: Layers,
  },
  'nexus-core': {
    envLabel: 'Enterprise Governance',
    subtitle: 'Mission-Critical Platforms for Large Organizations',
    footerTag: 'RVITians Nexus Core • High-Availability Enterprise Suite',
    bullets: [
      'Granular RBAC & SSO authentication',
      'High-volume relational data engines',
      'Cross-system ERP & API orchestration',
    ],
    icon: Compass,
  },
  flowengine: {
    envLabel: 'AI & Rule Automation',
    subtitle: 'Eliminate Repetitive Manual Bottlenecks at Scale',
    footerTag: 'RVITians FlowEngine • Intelligent Workflow Automation',
    bullets: [
      'Real-time webhook & event triggers',
      'Automated validation, OCR & routing',
      'Instant anomaly & retry alerts',
    ],
    icon: Workflow,
  },
  launchpad: {
    envLabel: 'Full Ecosystem',
    subtitle: 'End-to-End Marketplaces, Portals & Ecosystems',
    footerTag: 'RVITians LaunchPad • Bespoke Web & Mobile Ecosystem',
    bullets: [
      'Multi-role customer & vendor portals',
      'Real-time notifications & live chat',
      'Elastic cloud-native scaling',
    ],
    icon: Sparkles,
  },
};

const ADVANTAGE_ICONS = [
  Users,
  Layers,
  Cpu,
  CheckCircle2,
  Headphones,
  TrendingUp,
] as const;

function ProductDomainCard({
  domain,
  onInspect,
}: {
  domain: ProductDomain;
  onInspect: (id: string) => void;
}) {
  const meta = PRODUCT_DOMAIN_META[domain.id] ?? PRODUCT_DOMAIN_META.opssuite;
  const Icon = meta.icon;

  return (
    <article className="spotlight-card is-tiltable h-full rounded-2xl border border-white/85 dark:border-slate-800/90 bg-white/82 dark:bg-[#070E22]/74 backdrop-blur-xl p-4 sm:p-5 flex flex-col justify-between space-y-3.5 shadow-[0_14px_34px_-18px_rgba(37,99,235,0.14)] dark:shadow-[0_14px_36px_-18px_rgba(2,6,23,0.75)]">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2.5">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-amber-50/90 dark:bg-amber-950/50 border border-amber-300/75 dark:border-amber-400/40 text-amber-600 dark:text-amber-300">
            <Icon className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="font-mono text-[10px] font-semibold text-amber-700/90 dark:text-amber-300/85">
            {meta.envLabel}
          </span>
        </div>

        <div className="space-y-1">
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
            {domain.category}
          </h3>
          <p className="text-xs font-semibold text-blue-700 dark:text-sky-400">
            {meta.subtitle}
          </p>
        </div>

        <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-snug">
          {domain.description}
        </p>

        <ul className="space-y-1 pt-0.5">
          {meta.bullets.map((bullet) => (
            <li
              key={bullet}
              className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200"
            >
              <Check
                className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2.5">
        <span className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
          {meta.footerTag}
        </span>
        <a
          href="/products"
          onClick={(e) => {
            e.preventDefault();
            onInspect(domain.id);
          }}
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
        >
          <span>Inspect</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}

export function HomePage({ onNavigate, onOpenQuickFind }: HomePageProps) {
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);
  const metricsBandRef = useRef<HTMLDivElement | null>(null);

  const [videoPlaying, setVideoPlaying] = useState(true);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [phase, setPhase] = useState<'typing' | 'holding' | 'erasing'>('holding');
  const [typedLength, setTypedLength] = useState<number>(HERO_CYCLE_HEADLINES[0].length);

  const [tickerPaused, setTickerPaused] = useState(false);
  const [inspectedService, setInspectedService] = useState<ServiceDetail | null>(null);
  const [liveFaqs, setLiveFaqs] = useState<FaqItem[]>(FAQ_ITEMS);
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0]?.id ?? null);
  const [liveStories, setLiveStories] = useState<HomeStoryCase[]>(HOME_STORIES_SHOWCASE);

  useEffect(() => {
    let active = true;
    const applyFaqs = (raw: unknown) => {
      if (!Array.isArray(raw)) return;
      const normalized: FaqItem[] = raw
        .filter((f): f is { id: string | number; question: string; answer: string } =>
          Boolean(f && typeof f === 'object' && 'question' in f && 'answer' in f),
        )
        .map((f) => ({
          id: String(f.id),
          question: String(f.question),
          answer: String(f.answer),
        }));
      setLiveFaqs(normalized);
      setOpenFaqId((prev) =>
        prev && normalized.some((item) => item.id === prev) ? prev : (normalized[0]?.id ?? null),
      );
    };

    fetch(withBasePath('/api/rvit/faqs'), { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.ok && Array.isArray(data.faqs)) {
          applyFaqs(data.faqs);
        }
      })
      .catch(() => undefined);

    const onFaqsUpdated = (e: Event) => {
      applyFaqs((e as CustomEvent).detail);
    };
    const onStorageSync = (e: StorageEvent) => {
      if (e.key !== 'rvit_faqs_snapshot' || !e.newValue) return;
      try {
        const parsed = JSON.parse(e.newValue) as { faqs?: unknown };
        applyFaqs(parsed.faqs);
      } catch {
        // Ignore malformed snapshot
      }
    };
    window.addEventListener('rvit:faqs-updated', onFaqsUpdated);
    window.addEventListener('storage', onStorageSync);
    return () => {
      active = false;
      window.removeEventListener('rvit:faqs-updated', onFaqsUpdated);
      window.removeEventListener('storage', onStorageSync);
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch(withBasePath('/api/rvit/portfolio'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.ok || !Array.isArray(data.portfolio) || data.portfolio.length === 0) {
          return;
        }
        const mapped: HomeStoryCase[] = data.portfolio.map(
          (proj: Omit<PortfolioCaseStudy, 'image' | 'imageAlt'>) => {
            const media = resolvePortfolioImage(`${proj.slug || proj.id} ${proj.name}`, proj.filterGroup);
            return {
              id: proj.id,
              name: proj.name,
              title: proj.categoryLabel ? `${proj.name} – ${proj.categoryLabel}` : proj.name,
              domain: proj.filterGroup,
              summary: proj.summary,
              architectureNote: proj.technicalImplementation,
              highlights: Array.isArray(proj.features) ? proj.features : [],
              stack: Array.isArray(proj.stack) ? proj.stack : [],
              image: media.image,
              imageAlt: media.imageAlt,
            };
          },
        );
        setLiveStories(mapped);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const metricTargets = useMemo(
    () => [
      {
        id: 'disciplines',
        target: SERVICES_DETAILED.length,
        label: 'Engineering Disciplines',
        icon: Layers,
      },
      {
        id: 'technologies',
        target: TECH_ECOSYSTEM.length,
        label: 'Core Technologies',
        icon: Cpu,
      },
      {
        id: 'suites',
        target: PRODUCT_DOMAINS.length,
        label: 'Product Suites',
        icon: Sparkles,
      },
      {
        id: 'stages',
        target: LIFECYCLE_STAGES.length,
        label: 'Stage Delivery Model',
        icon: GitBranch,
      },
    ],
    [],
  );

  const [metricCounts, setMetricCounts] = useState<number[]>(() =>
    metricTargets.map((item) => item.target),
  );
  const metricsAnimatedRef = useRef(false);

  const activeHeadline = HERO_CYCLE_HEADLINES[phraseIndex] ?? HERO_CYCLE_HEADLINES[0];

  useEffect(() => {
    const heroEl = heroSectionRef.current;
    if (!heroEl) return undefined;
    if (
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }

    let rafId = 0;
    let pointerX = '50%';
    let pointerY = '65%';

    const flush = () => {
      rafId = 0;
      heroEl.style.setProperty('--pointer-x', pointerX);
      heroEl.style.setProperty('--pointer-y', pointerY);
    };

    const onPointerMove = (e: MouseEvent) => {
      const rect = heroEl.getBoundingClientRect();
      pointerX = `${(e.clientX - rect.left).toFixed(1)}px`;
      pointerY = `${(e.clientY - rect.top).toFixed(1)}px`;
      if (!rafId) {
        rafId = window.requestAnimationFrame(flush);
      }
    };

    heroEl.addEventListener('mousemove', onPointerMove, { passive: true });
    return () => {
      heroEl.removeEventListener('mousemove', onPointerMove);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const bandEl = metricsBandRef.current;
    if (!bandEl) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setMetricCounts(metricTargets.map((item) => item.target));
      return undefined;
    }

    let rafId = 0;
    const runCounters = () => {
      if (metricsAnimatedRef.current) return;
      metricsAnimatedRef.current = true;
      const startTime = performance.now();
      const duration = 950;

      const step = (now: number) => {
        const progress = Math.min(1, (now - startTime) / duration);
        const eased = easeOutQuart(progress);
        setMetricCounts(
          metricTargets.map((item) => Math.max(1, Math.round(item.target * eased))),
        );
        if (progress < 1) {
          rafId = window.requestAnimationFrame(step);
        } else {
          setMetricCounts(metricTargets.map((item) => item.target));
        }
      };

      setMetricCounts(metricTargets.map(() => 0));
      rafId = window.requestAnimationFrame(step);
    };

    if (typeof IntersectionObserver === 'undefined') {
      runCounters();
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          runCounters();
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );

    observer.observe(bandEl);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(rafId);
    };
  }, [metricTargets]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) {
      setPhraseIndex(0);
      setTypedLength(HERO_CYCLE_HEADLINES[0].length);
      setPhase('holding');
      if (heroVideoRef.current) {
        heroVideoRef.current.pause();
        setVideoPlaying(false);
      }
      return;
    }

    let timer: number;
    if (document.hidden) {
      timer = window.setTimeout(() => {
        setTypedLength((prev) => prev);
      }, 500);
      return () => window.clearTimeout(timer);
    }

    if (phase === 'typing') {
      if (typedLength < activeHeadline.length) {
        const jitter = Math.random() * 25;
        timer = window.setTimeout(() => {
          setTypedLength((prev) => prev + 1);
        }, 60 + jitter);
      } else {
        setPhase('holding');
        return;
      }
    } else if (phase === 'holding') {
      timer = window.setTimeout(() => {
        setPhase('erasing');
      }, 3200);
    } else {
      if (typedLength > 0) {
        timer = window.setTimeout(() => {
          setTypedLength((prev) => Math.max(0, prev - 1));
        }, 30);
      } else {
        timer = window.setTimeout(() => {
          setPhraseIndex((prev) => (prev + 1) % HERO_CYCLE_HEADLINES.length);
          setPhase('typing');
        }, 420);
      }
    }

    return () => window.clearTimeout(timer);
  }, [activeHeadline, phase, typedLength]);

  function toggleHeroVideo() {
    const vid = heroVideoRef.current;
    if (!vid) return;
    if (vid.paused) {
      void vid.play().catch(() => undefined);
      setVideoPlaying(true);
    } else {
      vid.pause();
      setVideoPlaying(false);
    }
  }

  function scrollToSection(e: FormEvent | React.MouseEvent, id: string) {
    e.preventDefault();
    smoothScrollToSection(id, 72);
  }

  return (
    <div>
      {/* 1. Full-Bleed Video Hero Banner (Preserved Bottom-Centered Hero Content & Theme) */}
      <section
        id="hero-banner"
        ref={heroSectionRef}
        className="relative min-h-[94svh] sm:min-h-[860px] flex items-end justify-center overflow-hidden bg-[#050918] border-b border-slate-800"
      >
        <video
          ref={heroVideoRef}
          autoPlay
          loop
          muted
          playsInline
          poster={heroPosterImg}
          aria-label="RVITians Software-as-a-Service enterprise engineering backdrop video"
          className="absolute inset-0 w-full h-full object-cover"
        >
          <source
            src={withBasePath('/assets/aistudio/take_this_image_and_gfenerate_processed_bb3dac8a.mp4')}
            type="video/mp4"
          />
        </video>

        {/* Subtle ambient particles & pointer glow over hero video */}
        <div className="hero-particles" aria-hidden="true">
          {HERO_PARTICLE_SPECS.map((p, idx) => (
            <span
              key={idx}
              className={`hero-particle ${'desktopOnly' in p && p.desktopOnly ? 'hidden sm:block' : ''}`}
              style={
                {
                  top: p.top,
                  left: p.left,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  '--p-dx': p.dx,
                  '--p-dy': p.dy,
                  '--p-dur': p.dur,
                  '--p-delay': p.delay,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
        <div className="hero-pointer-glow" aria-hidden="true" />

        {/* Crystal-clear video background with soft bottom contrast band behind text */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#050918]/20 via-[#050918]/25 via-42% to-[#050918]/92"
        />

        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 pt-16 pb-14 sm:pb-[74px] text-center">
          <div className="mx-auto w-full space-y-2.5 flex flex-col items-center">
            <h1
              id="hero-banner-head"
              data-testid="hero-cycling-headline"
              className="hero-h3-head"
            >
              <span id="hero-type-text" className="hero-type-text">
                {activeHeadline.slice(0, typedLength)}
              </span>
              <span className="hero-cursor" aria-hidden="true">|</span>
            </h1>

            <p className="hero-saas-label">
              Software-as-a-Service
            </p>

            <p className="hero-inter-copy text-xs sm:text-sm lg:text-[13.5px] xl:text-sm font-light text-slate-200/90 leading-relaxed max-w-2xl lg:max-w-none lg:whitespace-nowrap mx-auto pt-1 [text-shadow:0_2px_12px_rgba(0,0,0,0.95)]">
              Ideas Built With Care &mdash; partnering with founders and teams to craft thoughtful web apps, mobile tools, and intelligent AI software.
            </p>

            <div className="hero-inter-copy flex flex-wrap items-center justify-center gap-3 pt-2">
              <a
                href="/chat"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/chat');
                }}
                className="btn-sheen inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shadow-lg"
              >
                <Rocket className="w-4 h-4" aria-hidden="true" />
                <span>Start a Project</span>
              </a>

              <a
                href="#contact-us"
                onClick={(e) => scrollToSection(e, 'contact-us')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/30 bg-slate-950/55 hover:bg-slate-900/80 backdrop-blur-sm text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
              >
                <span>Request Services</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={onOpenQuickFind}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/25 bg-slate-950/50 hover:bg-slate-900/75 backdrop-blur-sm text-slate-100 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
              >
                <Search className="w-4 h-4 text-sky-300" aria-hidden="true" />
                <span>Quick Find</span>
              </button>
            </div>

            <a
              href="#overview"
              onClick={(e) => scrollToSection(e, 'overview')}
              aria-label="Scroll down to explore RVITians overview"
              className="group inline-flex flex-col items-center gap-1.5 pt-3 text-slate-300/85 hover:text-white transition-colors"
            >
              <span className="hero-scroll-pill" aria-hidden="true">
                <span className="hero-scroll-dot" />
              </span>
              <span className="font-mono text-[10px] tracking-[0.22em] uppercase">
                Scroll to Explore
              </span>
            </a>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleHeroVideo}
          aria-label={videoPlaying ? 'Pause background video' : 'Play background video'}
          title={videoPlaying ? 'Pause background video' : 'Play background video'}
          className="hidden sm:inline-flex absolute bottom-12 left-4 z-10 items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/25 bg-slate-950/75 text-white text-xs font-semibold hover:bg-slate-900 transition-colors"
        >
          {videoPlaying ? (
            <>
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pause Video</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Play Video</span>
            </>
          )}
        </button>
      </section>

      {/* 1B. Floating Glass Metrics Band + Animated Counters */}
      <div
        ref={metricsBandRef}
        className="relative z-20 -mt-5 sm:-mt-7 px-4 sm:px-6 bg-transparent"
      >
        <div className="metrics-shell spotlight-card max-w-6xl mx-auto rounded-2xl border border-amber-200/80 dark:border-amber-400/25 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-xl shadow-xl">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-amber-100/70 dark:bg-slate-800/80">
            {metricTargets.map((metric, idx) => {
              const Icon = metric.icon;
              const isGoldAccent = idx % 2 === 1;
              return (
                <div
                  key={metric.id}
                  className="bg-white/95 dark:bg-[#0B1120]/95 px-4 sm:px-5 py-5 sm:py-6 flex flex-col items-center text-center space-y-1.5"
                >
                  <span
                    className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border ${isGoldAccent
                        ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300/80 dark:border-amber-400/45 text-amber-600 dark:text-amber-300'
                        : 'bg-blue-50 dark:bg-blue-950/60 border-blue-200/70 dark:border-blue-800/60 text-blue-700 dark:text-sky-400'
                      }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div
                    data-testid={`metric-count-${metric.id}`}
                    className={`font-display text-2xl sm:text-3xl font-extrabold tabular-nums tracking-tight ${isGoldAccent
                        ? 'text-amber-600 dark:text-amber-300'
                        : 'text-blue-700 dark:text-sky-400'
                      }`}
                  >
                    {metricCounts[idx] ?? metric.target}
                  </div>
                  <p className="font-mono text-[10px] sm:text-[11px] font-medium uppercase tracking-widest text-slate-600 dark:text-slate-400">
                    {metric.label}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 1C. Capability Ticker Marquee Ribbon */}
      <div className="mt-5 bg-[#070D1D] text-slate-100 border-y border-slate-800 py-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-4">
          <div
            className={`capability-ticker flex-1 ${tickerPaused ? 'is-paused' : ''}`}
            aria-label="Core Software Engineering Capabilities Ticker"
          >
            <div className="ticker-track">
              {CAPABILITY_TICKER_ITEMS.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-wider text-slate-200 whitespace-nowrap"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400" aria-hidden="true" />
                  <span>{item}</span>
                </span>
              ))}
              {CAPABILITY_TICKER_ITEMS.map((item) => (
                <span
                  key={`${item}-dup`}
                  aria-hidden="true"
                  className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-wider text-slate-200 whitespace-nowrap"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                  <span>{item}</span>
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setTickerPaused((prev) => !prev)}
            aria-pressed={tickerPaused}
            aria-label={tickerPaused ? 'Play capability ticker' : 'Pause capability ticker'}
            title={tickerPaused ? 'Play capability ticker' : 'Pause capability ticker'}
            className="shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-700 bg-slate-900/90 text-slate-200 hover:bg-slate-800 hover:text-sky-300 transition-colors"
          >
            {tickerPaused ? (
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* 2. About RVITians & Brand Acronym Identity */}
      <section
        id="overview"
        className="scroll-mt-20 relative overflow-hidden bg-[#F5F9FF] dark:bg-[#050918] py-16 sm:py-24 border-b border-slate-200 dark:border-slate-800"
      >
        <OverviewAbstractBackdrop />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <OverviewShowcase
            onNavigate={onNavigate}
            onScrollToServices={() => smoothScrollToSection('our-offerings', 72)}
          />

          <div className="pt-4">
            <IdentityExplorer />
          </div>
        </div>
      </section>

      {/* 3. 12 Services 3D Flip Wall (01-06 <-> 07-12) */}
      <section
        id="our-offerings"
        className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050918] overflow-x-clip"
      >
        <div className="w-full">
          <ServicesLayeredParallax
            services={SERVICES_DETAILED}
            onInspectService={(svc) => setInspectedService(svc)}
            onViewAllServices={() => onNavigate('/services')}
          />
        </div>
      </section>

      {/* 4. Modular Platforms & Enterprise Product Suites */}
      <section
        id="product-suites"
        className="scroll-mt-20 relative overflow-hidden py-12 sm:py-16 border-b border-slate-200 dark:border-slate-800 bg-[#F4F8FF] dark:bg-[#020512]"
      >
        <SectionArtBackdrop variant="foundations" />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400">
                Products &amp; Solutions
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                Foundations Shaped Around Your Team
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Five flexible software foundations we customize to fit your exact workflow&mdash;giving you a strong head start without boxing you into rigid templates.
              </p>
            </div>

            <a
              href="/products"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/products');
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] text-xs sm:text-sm font-semibold text-slate-900 dark:text-white hover:border-blue-500 transition-colors whitespace-nowrap"
            >
              <span>Explore Products &amp; Solutions</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>

          <div className="space-y-4 sm:space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
              {PRODUCT_DOMAINS.slice(0, 2).map((domain) => (
                <ProductDomainCard
                  key={domain.id}
                  domain={domain}
                  onInspect={(id) => onNavigate('/products', { focusId: id })}
                />
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {PRODUCT_DOMAINS.slice(2).map((domain) => (
                <ProductDomainCard
                  key={domain.id}
                  domain={domain}
                  onInspect={(id) => onNavigate('/products', { focusId: id })}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Engineered With Proven, Modern Technologies */}
      <section
        id="tech-ecosystem"
        className="scroll-mt-20 relative overflow-hidden py-16 sm:py-20 border-b border-slate-200 dark:border-slate-800 bg-[#F4F8FF] dark:bg-[#020512]"
      >
        <SectionArtBackdrop variant="technologies" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6">
          <TechIsometricFlow items={TECH_ECOSYSTEM} />
        </div>
      </section>

      {/* 6. Our 7-Stage Software Engineering Process (1-for-1 Scroll & Swipe Showcase) */}
      <section
        id="engineering-process"
        className="scroll-mt-20 relative overflow-hidden py-12 sm:py-16 border-b border-slate-200 dark:border-slate-800 bg-[#F5F9FF] dark:bg-[#020512]"
      >
        <SectionArtBackdrop variant="lifecycle" />
        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6">
          <LifecycleTimeline onStartProject={() => onNavigate('/chat')} />
        </div>
      </section>

      {/* 7. Portfolio & Engineered Solutions */}
      <section
        id="our-work-item-swiper"
        className="scroll-mt-20 relative bg-[#F4F8FF] dark:bg-[#020512] pt-10 sm:pt-12 pb-0 overflow-x-clip"
      >
        <SectionArtBackdrop variant="portfolio" />
        <div className="relative z-10">
          <PortfolioCoverflow stories={liveStories} onNavigate={onNavigate} />
        </div>
      </section>

      {/* 8. Why Choose RVITians? */}
      <section
        id="why-rvitians"
        className="scroll-mt-20 relative overflow-hidden bg-[#F5F9FF] dark:bg-[#020512] py-16 sm:py-20 border-b border-slate-200 dark:border-slate-800"
      >
        <SectionArtBackdrop variant="why" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400">
                Why Teams Enjoy Working With Us
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                Why Choose RVITians?
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Great software comes from genuine care, honest communication, and builders who take real pride in every detail they ship.
              </p>
            </div>

            <a
              href="/solutions"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/solutions');
              }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline"
            >
              <span>Review Business Solutions</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHY_CHOOSE_RVITIANS.map((item, idx) => {
              const Icon = ADVANTAGE_ICONS[idx % ADVANTAGE_ICONS.length] ?? CheckCircle2;
              return (
                <Reveal key={item.title} delay={idx * 0.04}>
                  <article className="spotlight-card is-tiltable h-full rounded-2xl border border-amber-200/65 dark:border-amber-400/25 bg-white/86 dark:bg-[#0B1530]/82 backdrop-blur-xl p-6 space-y-3 shadow-[0_12px_30px_-16px_rgba(217,119,6,0.12)] dark:shadow-[0_14px_34px_-16px_rgba(2,6,23,0.75)]">
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300/75 dark:border-amber-400/40 text-amber-600 dark:text-amber-300">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-xs font-semibold text-amber-600/80 dark:text-amber-300/80 tabular-nums">
                        0{idx + 1}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.description}
                    </p>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. Build Meaningful Software With Curious Minds */}
      <section
        id="careers-preview"
        className="scroll-mt-20 relative overflow-hidden py-16 sm:py-20 border-b border-slate-200 dark:border-slate-800 bg-[#F6FAFF] dark:bg-[#020512]"
      >
        <SectionArtBackdrop variant="careers" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400">
                Careers at RVITians
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                Build Meaningful Software With Curious Minds
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                We welcome passionate software developers, UI/UX designers, cloud architects and technology enthusiasts who care deeply about clean code, thoughtful design and solving real-world engineering challenges.
              </p>
            </div>

            <div className="flex flex-col sm:items-end gap-3">
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs sm:text-right">
                Open engineering, design and cloud tracks available across hybrid and remote collaboration models.
              </p>
              <a
                href="/careers"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/careers');
                }}
                className="btn-sheen inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <span>Explore Opportunities</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {CAREER_TRACKS.map((track, idx) => (
              <Reveal key={track.id} delay={idx * 0.04}>
                <article className="spotlight-card is-tiltable h-full rounded-2xl border border-white/85 dark:border-sky-400/28 bg-white/84 dark:bg-[#081128]/88 backdrop-blur-xl p-6 flex flex-col justify-between space-y-4 shadow-[0_12px_30px_-16px_rgba(37,99,235,0.12)] dark:shadow-[0_14px_34px_-16px_rgba(2,6,23,0.8)]">
                  <div className="space-y-2.5">
                    <span className="font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                      {track.arrangement}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {track.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {track.summary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {track.skills.slice(0, 3).join(' · ')}
                    </span>
                    <a
                      href="/careers"
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate('/careers');
                      }}
                      className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      Apply &rarr;
                    </a>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 10. Frequently Asked Questions */}
      <section
        id="faq"
        className="scroll-mt-20 relative overflow-hidden bg-[#F6FAFF] dark:bg-[#020512] text-slate-900 dark:text-white py-16 sm:py-20 border-b border-slate-200 dark:border-slate-800"
      >
        <SectionArtBackdrop variant="faq" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-full max-w-4xl bg-[radial-gradient(ellipse_at_center,rgba(248,251,255,0.72)_0%,transparent_76%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(2,5,18,0.62)_0%,transparent_75%)]"
        />
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="text-center space-y-3">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-700 dark:text-sky-400">
              Common Questions
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white dark:[text-shadow:0_2px_16px_rgba(2,6,23,0.8)]">
              Frequently Asked Questions
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-200 leading-relaxed max-w-2xl mx-auto dark:[text-shadow:0_2px_12px_rgba(2,6,23,0.85)]">
              Quick answers about our services, technologies, delivery approach and how to start a project with RVITians.
            </p>
          </div>

          <div className="space-y-3" data-testid="faq-accordion">
            {liveFaqs.map((item) => {
              const isOpen = openFaqId === item.id;
              const panelId = `${item.id}-panel`;
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border backdrop-blur-xl transition-all duration-200 ${isOpen
                      ? 'border-blue-500/75 bg-white/88 shadow-[0_14px_38px_-14px_rgba(37,99,235,0.22)] dark:border-sky-400/75 dark:bg-[#070E22]/85 dark:shadow-[0_14px_38px_-14px_rgba(56,189,248,0.35)]'
                      : 'border-white/85 bg-white/78 hover:border-blue-300 hover:bg-white/90 shadow-[0_8px_24px_-14px_rgba(37,99,235,0.12)] dark:border-white/15 dark:bg-[#070E22]/72 dark:hover:border-sky-400/45 dark:hover:bg-[#08122B]/80 dark:shadow-none'
                    }`}
                >
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                      className="w-full px-6 py-4 text-left flex items-center justify-between gap-4"
                    >
                      <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                        {item.question}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-blue-700 dark:text-sky-300 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-45 bg-blue-100 dark:bg-sky-400/15' : 'bg-blue-50/90 dark:bg-white/5'
                          }`}
                      >
                        <Plus className="w-4 h-4" />
                      </span>
                    </button>
                  </h3>
                  <div
                    id={panelId}
                    aria-hidden={!isOpen}
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                  >
                    <div className="overflow-hidden">
                      <div className="px-6 pb-5 text-xs sm:text-sm text-slate-600 dark:text-slate-200 leading-relaxed">
                        {item.answer}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 11. Start a Conversation — Contact & Inquiry */}
      <section
        id="contact-us"
        className="relative overflow-hidden bg-[#eaf2ff] dark:bg-[#050b1c] text-slate-900 dark:text-white py-16 sm:py-20 border-b border-slate-200 dark:border-slate-800"
      >
        <img
          src={withBasePath('/assets/aistudio/image_146625a7.png')}
          alt="RVITians futuristic interactive office and customer interaction hub background"
          className="absolute inset-0 w-full h-full object-cover opacity-100 brightness-[1.14] contrast-[1.03] saturate-[1.06] dark:brightness-[1.08]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_48%_36%_at_22%_24%,rgba(248,251,255,0.72)_0%,rgba(248,251,255,0.28)_55%,transparent_82%)] dark:bg-gradient-to-r dark:from-[#040a1e]/48 dark:via-[#040a1e]/20 dark:to-[#040a1e]/28"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-10 items-start">
          <div className="space-y-6">
            <div className="space-y-3">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-700 dark:text-sky-300">
                Say Hello
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white dark:[text-shadow:0_2px_16px_rgba(2,6,23,0.85)]">
                Let&apos;s Build Something You&apos;re Proud Of
              </h2>
              <p className="text-sm sm:text-base text-slate-700 dark:text-slate-100 leading-relaxed font-medium dark:font-normal dark:[text-shadow:0_2px_12px_rgba(2,6,23,0.9)]">
                Whether you have a full plan or just an early spark of an idea, we&apos;d love to hear about it. Send us a note and we&apos;ll reply thoughtfully with clear, practical next steps.
              </p>
            </div>

            <div className="space-y-3">
              <div className="spotlight-card rounded-2xl border border-white/85 dark:border-white/15 bg-white/84 dark:bg-[#070E22]/76 backdrop-blur-xl p-4 flex items-start gap-3.5 shadow-[0_10px_28px_-14px_rgba(37,99,235,0.16)] dark:shadow-none">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-blue-50 dark:bg-slate-800/90 text-blue-700 dark:text-sky-400 shrink-0">
                  <Mail className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 space-y-0.5">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    Email Us
                  </p>
                  <a
                    href={`mailto:${COMPANY_META.email}`}
                    className="text-sm font-semibold text-slate-900 dark:text-white hover:text-blue-700 dark:hover:text-sky-300 transition-colors break-all"
                  >
                    {COMPANY_META.email}
                  </a>
                </div>
              </div>

              <div className="spotlight-card rounded-2xl border border-white/85 dark:border-white/15 bg-white/84 dark:bg-[#070E22]/76 backdrop-blur-xl p-4 flex items-start gap-3.5 shadow-[0_10px_28px_-14px_rgba(37,99,235,0.16)] dark:shadow-none">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-blue-50 dark:bg-slate-800/90 text-blue-700 dark:text-sky-400 shrink-0">
                  <Phone className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="space-y-0.5">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    Phone &amp; WhatsApp
                  </p>
                  <a
                    href="tel:+919951222238"
                    className="text-sm font-semibold text-slate-900 dark:text-white hover:text-blue-700 dark:hover:text-sky-300 transition-colors tabular-nums"
                  >
                    {COMPANY_META.phone}
                  </a>
                </div>
              </div>

              <div className="spotlight-card rounded-2xl border border-white/85 dark:border-white/15 bg-white/84 dark:bg-[#070E22]/76 backdrop-blur-xl p-4 flex items-start gap-3.5 shadow-[0_10px_28px_-14px_rgba(37,99,235,0.16)] dark:shadow-none">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-blue-50 dark:bg-slate-800/90 text-blue-700 dark:text-sky-400 shrink-0">
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="space-y-1">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    Based In
                  </p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                    {COMPANY_META.fullAddress}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="text-slate-900 dark:text-white">
            <ContactFormCard onNavigate={onNavigate} />
          </div>
        </div>
      </section>

      <ServiceQuickModal
        service={inspectedService}
        onClose={() => setInspectedService(null)}
        onNavigate={onNavigate}
      />
    </div>
  );
}
