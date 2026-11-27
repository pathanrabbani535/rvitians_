import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Building2,
  Cloud,
  Code2,
  Compass,
  Cpu,
  Globe,
  Layers,
  RefreshCw,
  Smartphone,
  Sparkles,
  Webhook,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ServiceDetail } from '../types/rvitians';
import { ServicesGlassBackdrop } from './ServicesGlassBackdrop';

interface ServicesLayeredParallaxProps {
  services: readonly ServiceDetail[];
  onInspectService: (service: ServiceDetail) => void;
  onViewAllServices: () => void;
}

type IconTone = 'blue' | 'sky' | 'slate';

const SERVICE_VISUALS: Record<string, { icon: LucideIcon; tone: IconTone }> = {
  'custom-software-development': { icon: Code2, tone: 'blue' },
  'website-development': { icon: Globe, tone: 'sky' },
  'mobile-application-development': { icon: Smartphone, tone: 'blue' },
  'enterprise-application-development': { icon: Building2, tone: 'slate' },
  'ai-machine-learning': { icon: Cpu, tone: 'sky' },
  'cloud-solutions': { icon: Cloud, tone: 'blue' },
  'api-development-integration': { icon: Webhook, tone: 'slate' },
  'ui-ux-design': { icon: Layers, tone: 'sky' },
  'erp-business-automation': { icon: Workflow, tone: 'blue' },
  'digital-transformation': { icon: Sparkles, tone: 'sky' },
  'data-analytics': { icon: BarChart3, tone: 'blue' },
  'it-consulting': { icon: Compass, tone: 'slate' },
};

const ICON_TONE_CLASSES: Record<IconTone, string> = {
  blue: 'bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-sky-400 group-hover:bg-blue-600 group-hover:text-white dark:group-hover:bg-sky-500 dark:group-hover:text-slate-950',
  sky: 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-300 group-hover:bg-sky-600 group-hover:text-white dark:group-hover:bg-sky-400 dark:group-hover:text-slate-950',
  slate:
    'bg-slate-100 dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 group-hover:bg-slate-900 group-hover:text-white dark:group-hover:bg-white dark:group-hover:text-slate-950',
};

function ServiceParallaxCard({
  service,
  elevated,
  hidden,
  onInspectService,
}: {
  service: ServiceDetail;
  elevated?: boolean;
  hidden?: boolean;
  onInspectService: (service: ServiceDetail) => void;
}) {
  const visual = SERVICE_VISUALS[service.id] ?? { icon: Code2, tone: 'blue' as IconTone };
  const Icon = visual.icon;
  const iconToneClass = ICON_TONE_CLASSES[visual.tone];
  const stackLine = service.technologies.slice(0, 3).join(' · ');

  return (
    <article
      aria-hidden={hidden || undefined}
      onClick={() => {
        if (!hidden) onInspectService(service);
      }}
      className={`spotlight-card is-tiltable group relative h-full cursor-pointer rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 backdrop-blur-xl transition-all duration-300 ease-out hover:-translate-y-1 ${
        hidden ? 'pointer-events-none select-none' : ''
      } ${
        elevated
          ? 'bg-white/88 dark:bg-[#0D162B]/88 border border-white/90 dark:border-sky-400/20 shadow-[0_16px_38px_-18px_rgba(37,99,235,0.18)] dark:shadow-[0_20px_44px_-18px_rgba(2,6,23,0.72)] hover:border-blue-400/90 dark:hover:border-sky-400/80 hover:shadow-[0_22px_44px_-16px_rgba(37,99,235,0.24)]'
          : 'bg-white/84 dark:bg-[#0A1122]/86 border border-white/85 dark:border-slate-800/90 shadow-[0_10px_26px_-16px_rgba(15,23,42,0.12)] dark:shadow-[0_14px_32px_-16px_rgba(2,6,23,0.58)] hover:border-blue-300/90 dark:hover:border-sky-500/70 hover:shadow-[0_18px_38px_-16px_rgba(37,99,235,0.18)]'
      }`}
    >
      {/* Compact Top Content (icon + title + tagline, no numeric stamps) */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center justify-center w-8 h-8 rounded-lg shrink-0 transition-colors duration-300 ${iconToneClass}`}
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
          </span>
          <h3 className="font-display text-base sm:text-[17px] font-bold tracking-tight text-slate-900 dark:text-white leading-snug group-hover:text-blue-700 dark:group-hover:text-sky-300 transition-colors line-clamp-1">
            {service.title}
          </h3>
        </div>

        <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
          {service.tagline}
        </p>
      </div>

      {/* Compact Bottom Metadata + Action */}
      <div className="space-y-2 pt-0.5">
        {stackLine && (
          <p className="font-mono text-[10.5px] font-medium text-slate-500 dark:text-slate-400 truncate">
            {stackLine}
          </p>
        )}

        <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-800/90 flex items-center justify-between gap-2.5">
          <button
            type="button"
            tabIndex={hidden ? -1 : 0}
            onClick={(e) => {
              e.stopPropagation();
              if (!hidden) onInspectService(service);
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-sky-400 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 rounded"
          >
            <span>Learn More</span>
            <ArrowUpRight
              className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-sky-400 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </button>

          <span className="text-[10.5px] font-medium text-slate-400 dark:text-slate-500">
            {service.capabilities.length} capabilities
          </span>
        </div>
      </div>
    </article>
  );
}

function ServiceFlipSlot({
  frontService,
  backService,
  flipped,
  slotIndex,
  reducedMotion,
  elevated,
  onInspectService,
}: {
  frontService: ServiceDetail;
  backService?: ServiceDetail;
  flipped: boolean;
  slotIndex: number;
  reducedMotion: boolean;
  elevated?: boolean;
  onInspectService: (service: ServiceDetail) => void;
}) {
  if (reducedMotion || !backService) {
    const active = flipped && backService ? backService : frontService;
    return (
      <ServiceParallaxCard
        service={active}
        elevated={elevated}
        onInspectService={onInspectService}
      />
    );
  }

  return (
    <div className="h-full" style={{ perspective: '1400px' }}>
      <div
        className="h-full grid grid-cols-1 grid-rows-1 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          transformStyle: 'preserve-3d',
          transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          transitionDelay: `${slotIndex * 55}ms`,
        }}
      >
        {/* Front Face (First 6 Services) */}
        <div
          className="col-start-1 row-start-1 h-full"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(0deg)',
          }}
        >
          <ServiceParallaxCard
            service={frontService}
            elevated={elevated}
            hidden={flipped}
            onInspectService={onInspectService}
          />
        </div>

        {/* Back Face (Next 6 Services) */}
        <div
          className="col-start-1 row-start-1 h-full"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
        >
          <ServiceParallaxCard
            service={backService}
            elevated={elevated}
            hidden={!flipped}
            onInspectService={onInspectService}
          />
        </div>
      </div>
    </div>
  );
}

export function ServicesLayeredParallax({
  services,
  onInspectService,
  onViewAllServices,
}: ServicesLayeredParallaxProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [flipped, setFlipped] = useState(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  // Pair first 6 services on the front wall with next 6 services on the flipped wall
  const slots = useMemo(() => {
    const firstSix = services.slice(0, 6);
    const nextSix = services.slice(6, 12);
    return firstSix.map((front, idx) => ({
      front,
      back: nextSix[idx],
      index: idx,
    }));
  }, [services]);

  useEffect(() => {
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      setReducedMotion(reducedMotionQuery.matches);
      const container = containerRef.current;
      if (!container) return;

      if (reducedMotionQuery.matches) {
        container.style.setProperty('--svc-parallax', '0');
        return;
      }

      const rect = container.getBoundingClientRect();
      const viewportH = window.innerHeight || 900;
      const totalTravel = rect.height + viewportH;
      const raw = totalTravel > 0 ? (viewportH - rect.top) / totalTravel : 0.5;
      const progress = Math.max(0, Math.min(1, raw));
      const centered = (progress - 0.5) * 2;
      container.style.setProperty('--svc-parallax', centered.toFixed(3));
    };

    const scheduleUpdate = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    updateParallax();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    reducedMotionQuery.addEventListener('change', scheduleUpdate);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      reducedMotionQuery.removeEventListener('change', scheduleUpdate);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-services-parallax="true"
      data-services-flipped={flipped ? 'true' : 'false'}
      className="relative w-full overflow-hidden py-14 sm:py-16 lg:py-20"
    >
      {/* Futuristic Translucent Floating Glassmorphism Backdrop */}
      <ServicesGlassBackdrop />

      {/* Foreground Content Container */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6">
        {/* Editorial Section Header + Arrow-Free Flip Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-7 sm:pb-9">
          <div className="max-w-xl space-y-2">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-700 dark:text-sky-400">
              Our Services · {flipped ? '07 – 12' : '01 – 06'} of 12
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
              Software &amp; Technology Services
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Twelve focused engineering practices—from custom software and AI workflows to cloud foundations built to grow with your team.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 self-start lg:self-end shrink-0">
            <div
              role="group"
              aria-label="Select services wall side"
              className="inline-flex items-center gap-1 p-1 rounded-xl border border-white/80 dark:border-slate-800 bg-white/85 dark:bg-[#0B1120]/85 backdrop-blur-md shadow-sm"
            >
              <button
                type="button"
                onClick={() => setFlipped(false)}
                aria-pressed={!flipped}
                aria-label="Show first 6 services (01 to 06)"
                className={`px-3 py-1.5 rounded-lg font-mono text-xs font-semibold transition-colors ${
                  !flipped
                    ? 'bg-blue-700 dark:bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800'
                }`}
              >
                01–06
              </button>

              <button
                type="button"
                onClick={() => setFlipped(true)}
                aria-pressed={flipped}
                aria-label="Show next 6 services (07 to 12)"
                className={`px-3 py-1.5 rounded-lg font-mono text-xs font-semibold transition-colors ${
                  flipped
                    ? 'bg-blue-700 dark:bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800'
                }`}
              >
                07–12
              </button>
            </div>

            <button
              type="button"
              onClick={() => setFlipped((prev) => !prev)}
              aria-label={
                flipped ? 'Flip wall back to services 01 to 06' : 'Flip wall to services 07 to 12'
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 transition-transform duration-500 ${flipped ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
              <span>{flipped ? 'Show 01–06' : 'Flip for 07–12'}</span>
            </button>

            <a
              href="/services"
              onClick={(e) => {
                e.preventDefault();
                onViewAllServices();
              }}
              className="group inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300/90 dark:border-slate-700 bg-white/85 dark:bg-[#0B1120]/85 backdrop-blur-md text-xs sm:text-sm font-semibold text-slate-900 dark:text-white hover:border-blue-600 dark:hover:border-sky-400 hover:text-blue-700 dark:hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
            >
              <span>All Services</span>
              <ArrowRight
                className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
          </div>
        </div>

        {/* 6-Card Compact Interactive 3D Flip Wall */}
        <div
          role="region"
          aria-label="Software and Technology Services"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6 items-stretch pt-1 pb-8"
        >
          {slots.map(({ front, back, index }) => (
            <ServiceFlipSlot
              key={front.id}
              frontService={front}
              backService={back}
              flipped={flipped}
              slotIndex={index}
              reducedMotion={reducedMotion}
              elevated={index % 3 === 1}
              onInspectService={onInspectService}
            />
          ))}
        </div>

        {/* Bottom Flip Bar (Centered so bottom-right floating controls never overlap it) */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-3 border-t border-slate-200/60 dark:border-slate-800/70">
          <p className="font-mono text-xs text-slate-500 dark:text-slate-400 text-center">
            {flipped
              ? 'Showing Services 07–12 · Flip back to view 01–06'
              : 'Showing Services 01–06 · Flip to view 07–12'}
          </p>

          <button
            type="button"
            onClick={() => setFlipped((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-white/80 dark:border-slate-700 bg-white/85 dark:bg-[#0B1120]/85 backdrop-blur-md text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-blue-500 dark:hover:border-sky-400 transition-colors shadow-sm"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 transition-transform duration-500 ${flipped ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
            <span>{flipped ? 'Flip to 01–06' : 'Flip to 07–12'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
