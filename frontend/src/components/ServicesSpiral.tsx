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
  Smartphone,
  Sparkles,
  Webhook,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ServiceDetail } from '../types/rvitians';
import { computeSpiralItemTransform } from '../utils/rvitiansLogic';

interface ServicesSpiralProps {
  services: readonly ServiceDetail[];
  onInspectService: (service: ServiceDetail) => void;
  onViewAllServices: () => void;
}

type BadgeTone = 'blue' | 'amber' | 'slate';

const SERVICE_CARD_VISUALS: Record<
  string,
  {
    icon: LucideIcon;
    tone: BadgeTone;
  }
> = {
  'custom-software-development': { icon: Code2, tone: 'blue' },
  'website-development': { icon: Globe, tone: 'amber' },
  'mobile-application-development': { icon: Smartphone, tone: 'blue' },
  'enterprise-application-development': { icon: Building2, tone: 'slate' },
  'ai-machine-learning': { icon: Cpu, tone: 'amber' },
  'cloud-solutions': { icon: Cloud, tone: 'blue' },
  'api-development-integration': { icon: Webhook, tone: 'slate' },
  'ui-ux-design': { icon: Layers, tone: 'amber' },
  'erp-business-automation': { icon: Workflow, tone: 'blue' },
  'digital-transformation': { icon: Sparkles, tone: 'amber' },
  'data-analytics': { icon: BarChart3, tone: 'blue' },
  'it-consulting': { icon: Compass, tone: 'slate' },
};

const BADGE_TONE_CLASSES: Record<BadgeTone, string> = {
  blue: 'bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-sky-400',
  amber: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400',
  slate: 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200',
};

export function ServicesSpiral({
  services,
  onInspectService,
  onViewAllServices,
}: ServicesSpiralProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [spreadScale, setSpreadScale] = useState(1);
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const didDragRef = useRef(false);
  const ignoreScrollUntilRef = useRef(0);

  const total = services.length;

  const scrollToStep = useCallback(
    (targetIdx: number, syncScroll = true) => {
      const clamped = Math.max(0, Math.min(total - 1, targetIdx));
      setActiveIndex(clamped);

      if (!syncScroll || total <= 1) return;
      const runwayEl = runwayRef.current;
      if (!runwayEl) return;

      const rect = runwayEl.getBoundingClientRect();
      const scrollableSpan = rect.height - window.innerHeight;
      if (scrollableSpan <= 0) return;

      const runwayAbsTop = window.scrollY + rect.top;
      const targetY = Math.round(runwayAbsTop + (clamped / (total - 1)) * scrollableSpan);
      ignoreScrollUntilRef.current = Date.now() + 700;
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    },
    [total],
  );

  const stepPrev = useCallback(() => {
    if (activeIndex <= 0) return;
    scrollToStep(activeIndex - 1, true);
  }, [activeIndex, scrollToStep]);

  const stepNext = useCallback(() => {
    if (activeIndex >= total - 1) return;
    scrollToStep(activeIndex + 1, true);
  }, [activeIndex, scrollToStep, total]);

  useEffect(() => {
    const updateScale = () => {
      const w = window.innerWidth;
      if (w < 640) setSpreadScale(0.14);
      else if (w < 1024) setSpreadScale(0.68);
      else if (w < 1280) setSpreadScale(0.9);
      else setSpreadScale(1.08);
    };
    updateScale();
    window.addEventListener('resize', updateScale, { passive: true });
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  // Natural vertical scroll along the long runway drives the 3D spiral one by one
  useEffect(() => {
    if (total <= 1) return undefined;

    let rafId = 0;

    const syncFromScroll = () => {
      rafId = 0;
      if (Date.now() < ignoreScrollUntilRef.current) return;

      const runwayEl = runwayRef.current;
      if (!runwayEl) return;

      const rect = runwayEl.getBoundingClientRect();
      const scrollableSpan = rect.height - window.innerHeight;
      if (scrollableSpan <= 0) return;

      const rawProgress = Math.min(1, Math.max(0, -rect.top / scrollableSpan));
      const nextIndex = Math.min(total - 1, Math.max(0, Math.round(rawProgress * (total - 1))));
      setActiveIndex((prev) => (prev === nextIndex ? prev : nextIndex));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(syncFromScroll);
      }
    };

    syncFromScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [total]);

  return (
    <div
      ref={runwayRef}
      data-spiral-runway="true"
      className="relative w-full h-[3300px] sm:h-[4000px]"
    >
      {/* Full-Viewport Sticky Stage — Uses Entire Vertical Height & Unlocks Services 1 by 1 */}
      <div className="sticky top-0 w-full h-[100svh] overflow-hidden">
        {/* Interactive Full-Height Vertical 3D Helical Spiral Stage */}
        <div
          role="region"
          aria-roledescription="vertical spiral showcase"
          aria-label="Twelve RVITians Services Spiral"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
              e.preventDefault();
              stepPrev();
            } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
              e.preventDefault();
              stepNext();
            }
          }}
          onPointerDown={(e) => {
            pointerStartRef.current = { x: e.clientX, y: e.clientY };
            didDragRef.current = false;
          }}
          onPointerMove={(e) => {
            if (!pointerStartRef.current) return;
            const dx = e.clientX - pointerStartRef.current.x;
            const dy = e.clientY - pointerStartRef.current.y;
            if (Math.abs(dy) >= 48 || Math.abs(dx) >= 48) {
              didDragRef.current = true;
              pointerStartRef.current = { x: e.clientX, y: e.clientY };
              const dominant = Math.abs(dy) >= Math.abs(dx) ? dy : dx;
              if (dominant > 0) stepPrev();
              else stepNext();
            }
          }}
          onPointerUp={() => {
            pointerStartRef.current = null;
          }}
          onPointerCancel={() => {
            pointerStartRef.current = null;
          }}
          className="relative w-full h-full overflow-hidden cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          {/* Ambient Full-Height Radial Glow */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[620px] max-w-full bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.14),rgba(37,99,235,0.05)_52%,transparent_76%)] pointer-events-none"
          />

          {/* Full-Height Vertical Double-Helix SVG Strands */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 1000"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none opacity-65 dark:opacity-75"
          >
            <defs>
              <linearGradient id="rvitVertHelixA" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#2563eb" stopOpacity="0.16" />
                <stop offset="28%" stopColor="#38bdf8" stopOpacity="0.58" />
                <stop offset="50%" stopColor="#2563eb" stopOpacity="0.9" />
                <stop offset="72%" stopColor="#38bdf8" stopOpacity="0.58" />
                <stop offset="100%" stopColor="#818cf8" stopOpacity="0.16" />
              </linearGradient>
              <linearGradient id="rvitVertHelixB" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.16" />
                <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.52" />
                <stop offset="100%" stopColor="#2563eb" stopOpacity="0.16" />
              </linearGradient>
            </defs>
            <path
              d="M 380 0 C 120 180, 1020 340, 600 520 C 180 700, 1020 840, 760 1000"
              fill="none"
              stroke="url(#rvitVertHelixA)"
              strokeWidth="2.5"
              strokeDasharray="6 6"
            />
            <path
              d="M 820 0 C 1080 180, 180 340, 600 520 C 1020 700, 180 840, 440 1000"
              fill="none"
              stroke="url(#rvitVertHelixB)"
              strokeWidth="1.75"
            />
            <ellipse
              cx="600"
              cy="520"
              rx="220"
              ry="440"
              fill="none"
              stroke="url(#rvitVertHelixA)"
              strokeWidth="1.25"
              opacity="0.4"
            />
          </svg>

          {/* Inside-Spiral Top Row: Title on Left, All Services -> Link on Opposite Right */}
          <div className="relative z-30 pt-20 sm:pt-24 max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4 pointer-events-none">
            <h3 className="text-lg sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-left">
              Software &amp; Technology Services
            </h3>
            <a
              href="/services"
              onClick={(e) => {
                e.preventDefault();
                onViewAllServices();
              }}
              className="pointer-events-auto inline-flex items-center gap-1.5 text-xs sm:text-base font-semibold text-blue-700 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
            >
              <span>All Services</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>

          {/* 3D Vertical Spiral Cards Stage (Full Height with Smooth Top Fade Under Title Row) */}
          <div
            className="absolute inset-0 w-full h-full [mask-image:linear-gradient(to_bottom,transparent_0%,transparent_16%,black_25%,black_95%,transparent_100%)]"
            style={{ perspective: '1250px', transformStyle: 'preserve-3d' }}
          >
            {services.map((svc, idx) => {
              const tr = computeSpiralItemTransform(idx, activeIndex, total, spreadScale);
              const absOffset = Math.abs(tr.offset);
              const depthFilter =
                absOffset === 0
                  ? 'none'
                  : absOffset === 1
                    ? 'brightness(0.92) saturate(0.95)'
                    : absOffset === 2
                      ? 'brightness(0.82) saturate(0.88)'
                      : absOffset === 3
                        ? 'brightness(0.7) saturate(0.8)'
                        : 'brightness(0.58) saturate(0.72)';
              const transformStr = `translate3d(calc(-50% + ${tr.xPx}px), calc(-50% + ${tr.yPx}px), ${tr.zPx}px) rotateY(${tr.rotateYDeg}deg) rotateZ(${tr.rotateZDeg}deg) scale(${tr.scale})`;

              const visual = SERVICE_CARD_VISUALS[svc.id] ?? {
                icon: Code2,
                tone: 'blue' as BadgeTone,
              };
              const Icon = visual.icon;
              const badgeToneClass = BADGE_TONE_CLASSES[visual.tone];

              return (
                <article
                  key={svc.id}
                  data-spiral-index={idx}
                  data-spiral-center={tr.isCenter ? 'true' : undefined}
                  aria-hidden={!tr.isVisible}
                  onClick={() => {
                    if (didDragRef.current) {
                      didDragRef.current = false;
                      return;
                    }
                    if (!tr.isCenter) {
                      scrollToStep(idx, true);
                    }
                  }}
                  style={{
                    position: 'absolute',
                    top: '55%',
                    left: '50%',
                    transform: transformStr,
                    opacity: tr.isVisible ? 1 : 0,
                    filter: depthFilter,
                    zIndex: tr.zIndex,
                    pointerEvents: tr.isVisible ? 'auto' : 'none',
                    transition:
                      'transform 620ms cubic-bezier(0.22, 1, 0.36, 1), opacity 380ms ease, filter 380ms ease, border-color 300ms ease, box-shadow 300ms ease',
                  }}
                  className={`w-[310px] sm:w-[460px] h-[222px] sm:h-[244px] rounded-3xl px-7 py-4 sm:px-10 sm:py-5 flex flex-col justify-between select-none ${
                    tr.isCenter
                      ? 'bg-[radial-gradient(circle_at_top_left,rgba(219,234,254,0.55),#ffffff_58%)] dark:bg-[radial-gradient(circle_at_top_left,rgba(30,58,138,0.45),#0D1730_62%)] border-[1.5px] border-sky-400/90 dark:border-sky-400 ring-1 ring-amber-300/60 dark:ring-amber-400/35 shadow-[0_24px_54px_-12px_rgba(37,99,235,0.28)]'
                      : 'cursor-pointer bg-white dark:bg-[#0B1120] border border-slate-200/90 dark:border-slate-800 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.12)] hover:border-blue-300 dark:hover:border-sky-500/70'
                  }`}
                >
                  <div className="space-y-2.5 overflow-hidden">
                    {/* Top Row: Color-Coded Icon Tile on Left + Number Pill on Right */}
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`inline-flex items-center justify-center w-10 h-10 rounded-xl shrink-0 ${badgeToneClass}`}
                      >
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <span className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 font-mono text-[11px] font-bold text-slate-500 dark:text-slate-300 tabular-nums">
                        {svc.number}
                      </span>
                    </div>

                    {/* Title & Tagline */}
                    <div className="space-y-1">
                      <h4 className="font-display text-base sm:text-xl font-bold text-[#09152E] dark:text-white leading-snug line-clamp-1">
                        {svc.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-300 leading-snug line-clamp-3">
                        {svc.tagline}
                      </p>
                    </div>
                  </div>

                  {/* Bottom Divider + Learn More ↗ */}
                  <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/90 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (tr.isCenter) {
                          onInspectService(svc);
                        } else {
                          scrollToStep(idx, true);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-bold text-[#09152E] dark:text-white hover:text-blue-600 dark:hover:text-sky-400 transition-colors"
                    >
                      <span>Learn More</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Right Vertical Helix Progress Rail */}
          <div
            aria-hidden="true"
            className="hidden md:flex flex-col items-center gap-1.5 absolute right-6 top-1/2 -translate-y-1/2 z-20"
          >
            {services.map((svc, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={svc.id}
                  type="button"
                  tabIndex={-1}
                  onClick={() => scrollToStep(idx, true)}
                  aria-label={`Jump to ${svc.title}`}
                  className={`rounded-full transition-all ${
                    active
                      ? 'w-2 h-6 bg-blue-600 dark:bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.65)]'
                      : 'w-1.5 h-1.5 bg-slate-300 dark:bg-slate-700 hover:bg-blue-400'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
