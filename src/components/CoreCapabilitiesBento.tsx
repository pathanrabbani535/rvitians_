import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CoreCapability } from '../types/rvitians';
import { computeBentoTileMotion } from '../utils/rvitiansLogic';

interface CoreCapabilitiesBentoProps {
  capabilities: readonly CoreCapability[];
  onNavigateServices: () => void;
}

export function CoreCapabilitiesBento({
  capabilities,
  onNavigateServices,
}: CoreCapabilitiesBentoProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const ignoreScrollUntilRef = useRef(0);

  const total = capabilities.length;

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

  // Same vertical scroll rule: scrolling along the tall runway unlocks each Bento capability 1 by 1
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

  const topRow = capabilities.slice(0, 3);
  const bottomRow = capabilities.slice(3, 5);

  const renderBentoTile = (cap: CoreCapability, idx: number) => {
    const motion = computeBentoTileMotion(idx, activeIndex, total);
    const active = motion.isActive;

    return (
      <article
        key={cap.id}
        data-bento-index={idx}
        data-bento-active={active ? 'true' : undefined}
        tabIndex={0}
        onClick={() => scrollToStep(idx, true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            scrollToStep(idx, true);
          } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            e.preventDefault();
            if (activeIndex < total - 1) scrollToStep(activeIndex + 1, true);
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (activeIndex > 0) scrollToStep(activeIndex - 1, true);
          }
        }}
        style={{
          flexGrow: motion.flexWeight,
          flexBasis: '0%',
          transition:
            'flex-grow 580ms cubic-bezier(0.22, 1, 0.36, 1), transform 520ms cubic-bezier(0.22, 1, 0.36, 1), border-color 340ms ease, box-shadow 380ms ease, background-color 340ms ease',
        }}
        className={`group relative overflow-hidden rounded-3xl border cursor-pointer select-none flex flex-col justify-between focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
          active
            ? 'p-4 sm:p-6 md:p-7 sm:-translate-y-1 bg-white dark:bg-[#0D1730] border-blue-600 dark:border-sky-400 shadow-[0_24px_54px_-14px_rgba(37,99,235,0.42)]'
            : 'px-3.5 py-2 sm:p-5 md:p-6 bg-white/95 dark:bg-[#0B1120] border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-sky-500/70'
        }`}
      >
        {/* Ambient Active Radial Wash */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.18),rgba(37,99,235,0.06)_52%,transparent_72%)] transition-opacity duration-500 ${
            active ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <div className="relative z-10 space-y-1.5 sm:space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`font-mono text-xs font-bold tabular-nums px-2.5 py-0.5 rounded-lg transition-colors duration-300 ${
                active
                  ? 'bg-blue-600 text-white'
                  : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-sky-300'
              }`}
            >
              0{idx + 1}
            </span>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {active ? 'Focused Capability' : 'Scroll / Click'}
            </span>
          </div>

          <h3
            className={`font-display font-bold leading-snug transition-colors duration-300 ${
              active
                ? 'text-lg sm:text-xl md:text-2xl text-slate-900 dark:text-white'
                : 'text-sm sm:text-base md:text-lg text-slate-800 dark:text-slate-100'
            }`}
          >
            {cap.title}
          </h3>

          <p
            className={`text-slate-600 dark:text-slate-300 leading-relaxed transition-all duration-300 ${
              active
                ? 'text-xs sm:text-sm line-clamp-3 opacity-100'
                : 'hidden sm:line-clamp-2 sm:text-xs md:text-sm opacity-80'
            }`}
          >
            {cap.summary}
          </p>

          <div
            className={`grid grid-cols-2 gap-1.5 sm:gap-2 pt-0.5 sm:pt-1 ${
              active ? 'grid' : 'hidden md:grid'
            }`}
          >
            {cap.points.map((point) => (
              <div
                key={point}
                className={`flex items-start gap-1.5 sm:gap-2 text-[11px] sm:text-xs capitalize transition-colors duration-300 ${
                  active
                    ? 'text-slate-800 dark:text-slate-100 font-medium'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <CheckCircle2
                  className={`w-3.5 h-3.5 shrink-0 mt-0.5 transition-colors duration-300 ${
                    active
                      ? 'text-blue-600 dark:text-sky-400'
                      : 'text-slate-400 dark:text-slate-600'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{point}</span>
              </div>
            ))}
          </div>
        </div>

        <div
          className={`relative z-10 mt-2 sm:mt-3 pt-2 sm:pt-2.5 border-t border-slate-100 dark:border-slate-800 items-center justify-end sm:justify-between gap-2 ${
            active ? 'flex' : 'hidden sm:flex'
          }`}
        >
          <span className="hidden sm:inline font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {active ? 'Engineering Ideas Into Impact.' : `${cap.points.length} practice pillars`}
          </span>

          {active ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNavigateServices();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-sky-300 hover:underline whitespace-nowrap shrink-0"
            >
              <span>Explore Service Details</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : (
            <span className="text-xs font-semibold text-blue-700 dark:text-sky-400 whitespace-nowrap shrink-0 opacity-75 group-hover:opacity-100 transition-opacity">
              Focus &rarr;
            </span>
          )}
        </div>

        {/* Bottom Bento Motion Accent Bar */}
        <div
          aria-hidden="true"
          style={{
            transform: active ? 'scaleX(1)' : 'scaleX(0)',
            transformOrigin: 'left center',
            transition: 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="absolute bottom-0 inset-x-0 h-[3px] bg-gradient-to-r from-blue-600 via-sky-400 to-indigo-400"
        />
      </article>
    );
  };

  return (
    <div
      ref={runwayRef}
      data-bento-runway="true"
      data-bento-active={activeIndex}
      className="relative w-full h-[2200px] sm:h-[2600px]"
    >
      <div className="sticky top-0 w-full min-h-[100svh] flex flex-col justify-center pt-16 pb-6 sm:pt-24 sm:pb-10 overflow-clip">
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 space-y-3 sm:space-y-6">
          {/* Header Row */}
          <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
            <div className="max-w-2xl space-y-1 sm:space-y-1.5">
              <p className="font-mono text-[11px] sm:text-xs font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400">
                Core Capabilities &amp; Engineering Services
              </p>
              <h2 className="text-xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                Five Core Capabilities Across Twelve Disciplines
              </h2>
            </div>

            <div className="flex items-center gap-4">
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                0{activeIndex + 1} / 0{total}
              </span>
              <a
                href="/services"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateServices();
                }}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                <span>Inspect All 12 Service Disciplines</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* 5-Tile Kinetic Bento Grid (Asymmetric Flex Rows Driven 1-by-1 by Scroll) */}
          <div className="space-y-2 sm:space-y-4">
            <div className="flex flex-col md:flex-row gap-2 sm:gap-4 md:min-h-[250px] lg:min-h-[268px]">
              {topRow.map((cap, i) => renderBentoTile(cap, i))}
            </div>
            <div className="flex flex-col md:flex-row gap-2 sm:gap-4 md:min-h-[225px] lg:min-h-[242px]">
              {bottomRow.map((cap, i) => renderBentoTile(cap, i + 3))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
