import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { getPortfolioOverlayFrame, type HomeStoryCase } from '../data/siteData';
import type { AppRoute } from '../types/rvitians';
import { computeCoverflowTransform } from '../utils/rvitiansLogic';
import { classifyPortfolioBuilders, getDefaultTeamForProject } from '../utils/teamRoster';
import { ResilientImage } from './ResilientImage';

interface PortfolioCoverflowProps {
  stories: readonly HomeStoryCase[];
  onNavigate: (route: AppRoute) => void;
}

export function PortfolioCoverflow({ stories, onNavigate }: PortfolioCoverflowProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pointerStartX = useRef<number | null>(null);
  const pointerStartY = useRef<number | null>(null);
  const didDragRef = useRef(false);
  const stepTakenInDragRef = useRef(false);
  const lastWheelStepRef = useRef(0);
  const wheelAccumXRef = useRef(0);

  const total = stories.length;

  const stepPrev = useCallback(() => {
    setActiveIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const stepNext = useCallback(() => {
    setActiveIndex((prev) => Math.min(total - 1, prev + 1));
  }, [total]);

  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl || total <= 1) return undefined;

    const handleWheel = (e: WheelEvent) => {
      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);
      const isHorizontalIntent = (absX > 3 && absX >= absY * 0.65) || (e.shiftKey && absY > 3);
      if (!isHorizontalIntent) return;

      // Prevent browser horizontal history swipe / tab navigation & vertical shake
      e.preventDefault();
      e.stopPropagation();

      const delta = absX >= absY ? e.deltaX : e.deltaY;
      wheelAccumXRef.current += delta;

      const now = Date.now();
      if (now - lastWheelStepRef.current < 360) return;

      if (Math.abs(wheelAccumXRef.current) >= 24) {
        const dir = wheelAccumXRef.current > 0 ? 1 : -1;
        wheelAccumXRef.current = 0;
        lastWheelStepRef.current = now;
        if (dir > 0) stepNext();
        else stepPrev();
      }
    };

    // Prevent iOS/Android/Windows touch horizontal swipes from triggering browser back/forward history
    let touchStartX = 0;
    let touchStartY = 0;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const dx = Math.abs(e.touches[0].clientX - touchStartX);
      const dy = Math.abs(e.touches[0].clientY - touchStartY);
      if (dx > 8 && dx > dy) {
        e.preventDefault();
      }
    };

    stageEl.addEventListener('wheel', handleWheel, { passive: false });
    stageEl.addEventListener('touchstart', onTouchStart, { passive: true });
    stageEl.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      stageEl.removeEventListener('wheel', handleWheel);
      stageEl.removeEventListener('touchstart', onTouchStart);
      stageEl.removeEventListener('touchmove', onTouchMove);
    };
  }, [stepNext, stepPrev, total]);

  return (
    <div className="w-full space-y-4">
      {/* Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-end justify-between gap-4">
        <div className="max-w-2xl space-y-1.5">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400">
            Things We&apos;ve Built
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
            Work We&apos;re Proud to Share
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            A closer look at the global healthcare, EdTech, smart agriculture, and digital forensics platforms engineered by RVITians.
          </p>
        </div>

        {/* Effortless Left / Right Controls Alongside Swipe */}
        {total > 1 && (
          <div className="flex items-center gap-2 shrink-0 pb-1">
            <button
              type="button"
              onClick={stepPrev}
              disabled={activeIndex === 0}
              aria-label="Previous project"
              className="w-9 h-9 rounded-full border border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-[#0B1120]/90 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:border-blue-500 dark:hover:border-sky-400 disabled:opacity-35 disabled:pointer-events-none transition-colors shadow-sm"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={stepNext}
              disabled={activeIndex >= total - 1}
              aria-label="Next project"
              className="w-9 h-9 rounded-full border border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-[#0B1120]/90 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:border-blue-500 dark:hover:border-sky-400 disabled:opacity-35 disabled:pointer-events-none transition-colors shadow-sm"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* 3D Perspective Cover Flow Stage */}
      <div
        ref={stageRef}
        role="region"
        aria-roledescription="coverflow carousel"
        aria-label="Delivered RVITians Projects Cover Flow"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            stepPrev();
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            stepNext();
          }
        }}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement | null)?.closest('a, button')) return;
          pointerStartX.current = e.clientX;
          pointerStartY.current = e.clientY;
          didDragRef.current = false;
          stepTakenInDragRef.current = false;
        }}
        onPointerMove={(e) => {
          if (pointerStartX.current === null || pointerStartY.current === null) return;
          const deltaX = e.clientX - pointerStartX.current;
          const deltaY = e.clientY - pointerStartY.current;
          if (Math.abs(deltaX) > 10 && Math.abs(deltaX) >= Math.abs(deltaY)) {
            didDragRef.current = true;
            if (!stepTakenInDragRef.current && Math.abs(deltaX) >= 40) {
              stepTakenInDragRef.current = true;
              if (deltaX > 0) stepPrev();
              else stepNext();
            }
          }
        }}
        onPointerUp={() => {
          pointerStartX.current = null;
          pointerStartY.current = null;
          stepTakenInDragRef.current = false;
        }}
        onPointerCancel={() => {
          pointerStartX.current = null;
          pointerStartY.current = null;
          stepTakenInDragRef.current = false;
        }}
        className="relative w-full overflow-x-clip overscroll-x-contain h-[385px] sm:h-[415px] cursor-grab active:cursor-grabbing touch-pan-y select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
      >
        <div
          className="relative w-full h-full"
          style={{ perspective: '1250px', transformStyle: 'preserve-3d' }}
        >
          {stories.map((story, idx) => {
            const tr = computeCoverflowTransform(idx, activeIndex, total);
            const absOffset = Math.abs(tr.offset);
            const depthFilter =
              absOffset === 0
                ? 'none'
                : absOffset === 1
                  ? 'brightness(0.84) saturate(0.9)'
                  : 'brightness(0.66) saturate(0.8)';
            const transformStr = `translate3d(calc(-50% + ${tr.translateXPercent}%), -50%, ${tr.translateZPx}px) rotateY(${tr.rotateYDeg}deg) scale(${tr.scale})`;
            const frame = getPortfolioOverlayFrame(`${story.image} ${story.id} ${story.title}`, 'coverflow');
            const projectName = story.name || story.title.split(' – ')[0];
            const storyTeamList = (story as HomeStoryCase & { teamMembers?: string[] }).teamMembers;
            const builders = classifyPortfolioBuilders(
              storyTeamList && storyTeamList.length > 0 ? storyTeamList : getDefaultTeamForProject(story.id),
            );

            return (
              <article
                key={story.id}
                data-coverflow-index={idx}
                data-coverflow-center={tr.isCenter ? 'true' : undefined}
                aria-hidden={!tr.isVisible}
                onClick={() => {
                  if (didDragRef.current) {
                    didDragRef.current = false;
                    return;
                  }
                  if (!tr.isCenter) {
                    setActiveIndex(idx);
                  }
                }}
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: transformStr,
                  opacity: tr.isVisible ? 1 : 0,
                  filter: depthFilter,
                  zIndex: tr.zIndex,
                  pointerEvents: tr.isVisible ? 'auto' : 'none',
                  transition:
                    'transform 640ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease, filter 420ms ease, border-color 300ms ease, box-shadow 300ms ease',
                }}
                className={`w-[88%] max-w-[520px] sm:max-w-[580px] h-[340px] sm:h-[370px] rounded-3xl border overflow-hidden select-none flex flex-col justify-end ${frame.cardBg} ${
                  tr.isCenter
                    ? 'border-blue-500 dark:border-sky-400/90 ring-1 ring-sky-400/40 shadow-[0_0_34px_-6px_rgba(56,189,248,0.48),0_22px_48px_-14px_rgba(37,99,235,0.45)]'
                    : 'cursor-pointer border-slate-300/80 dark:border-slate-700/90 shadow-2xl hover:border-blue-400 dark:hover:border-sky-400/70'
                }`}
              >
                {/* Bounded Project Artwork Stage */}
                <div className={`absolute ${frame.imgWrap} pointer-events-none`}>
                  <ResilientImage
                    src={story.image}
                    alt={story.imageAlt}
                    fallbackTitle={projectName}
                    className={frame.imgClass}
                  />
                </div>

                {/* Clean Contrast Footer: Project Name, Tech Stack & Explore Only */}
                <div className={`relative z-10 px-5 sm:px-6 py-3.5 sm:py-4 flex items-end justify-between gap-4 ${frame.footerScrim}`}>
                  <div className="min-w-0 space-y-1">
                    <h3
                      className={`text-lg sm:text-xl font-bold leading-tight truncate ${
                        frame.isDarkSurface
                          ? 'text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.92)]'
                          : 'text-slate-950'
                      }`}
                    >
                      {projectName}
                    </h3>
                    {story.stack.length > 0 && (
                      <p
                        className={`font-mono text-[11px] sm:text-xs truncate ${
                          frame.isDarkSurface
                            ? 'text-slate-100 drop-shadow-[0_1px_8px_rgba(0,0,0,0.92)]'
                            : 'text-slate-600'
                        }`}
                      >
                        {story.stack.join(' · ')}
                      </p>
                    )}
                    <p
                      className={`inline-flex items-center gap-1.5 text-[11px] font-semibold truncate max-w-full ${
                        frame.isDarkSurface
                          ? 'text-amber-200 drop-shadow-[0_1px_8px_rgba(0,0,0,0.92)]'
                          : 'text-blue-700'
                      }`}
                    >
                      <Users className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{builders.label}</span>
                    </p>
                  </div>

                  {tr.isCenter ? (
                    <a
                      href="/portfolio"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onNavigate('/portfolio');
                      }}
                      className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold hover:underline whitespace-nowrap shrink-0 ${
                        frame.isDarkSurface
                          ? 'text-sky-300 hover:text-white drop-shadow-[0_1px_8px_rgba(0,0,0,0.92)]'
                          : 'text-blue-700 hover:text-blue-900'
                      }`}
                    >
                      <span>Explore</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 ${
                        frame.isDarkSurface
                          ? 'text-sky-300 drop-shadow-[0_1px_8px_rgba(0,0,0,0.92)]'
                          : 'text-blue-700'
                      }`}
                    >
                      <span>Explore</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Merged Luminous Blue Border with Integrated Portfolio CTA */}
      <div className="relative pt-3 pb-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-14 bg-[radial-gradient(50%_100%_at_50%_50%,rgba(56,189,248,0.22),transparent_75%)]"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-center">
          <div
            aria-hidden="true"
            className="flex-1 h-px bg-gradient-to-r from-transparent via-blue-500/50 to-sky-400/90 shadow-[0_0_12px_rgba(56,189,248,0.6)]"
          />
          <a
            href="/portfolio"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/portfolio');
            }}
            className="relative z-10 inline-flex items-center gap-2 px-6 py-2.5 rounded-full border border-blue-500/75 dark:border-sky-400/85 bg-white dark:bg-[#081226] text-slate-900 dark:text-white text-xs sm:text-sm font-semibold shadow-[0_0_26px_-4px_rgba(56,189,248,0.6)] hover:border-blue-600 dark:hover:border-sky-300 hover:shadow-[0_0_34px_-2px_rgba(56,189,248,0.75)] hover:bg-blue-50 dark:hover:bg-[#0C1A36] transition-all"
          >
            <span>Explore Complete Portfolio</span>
            <ArrowRight className="w-4 h-4 text-blue-600 dark:text-sky-300" aria-hidden="true" />
          </a>
          <div
            aria-hidden="true"
            className="flex-1 h-px bg-gradient-to-l from-transparent via-blue-500/50 to-sky-400/90 shadow-[0_0_12px_rgba(56,189,248,0.6)]"
          />
        </div>
      </div>
    </div>
  );
}
