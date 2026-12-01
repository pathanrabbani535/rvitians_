import { useEffect, useId, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Pause,
  Play,
  Settings,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { LIFECYCLE_STAGES } from '../data/siteData';

type ProcessStage = (typeof LIFECYCLE_STAGES)[number];

interface LifecycleTimelineProps {
  onStartProject?: () => void;
}

interface StageVisualMeta {
  tagline: string;
  accentDot: string;
  plateLightColor: string;
  deepDiveNote: string;
}

const STAGE_META: Record<string, StageVisualMeta> = {
  '01': {
    tagline: 'Understand Your Vision',
    accentDot: 'bg-amber-400 text-slate-950',
    plateLightColor: '#fbbf24',
    deepDiveNote:
      'We align business objectives, technical constraints, and user workflows early so every engineering decision begins with shared clarity.',
  },
  '02': {
    tagline: 'Define the Strategy',
    accentDot: 'bg-sky-400 text-slate-950',
    plateLightColor: '#38bdf8',
    deepDiveNote:
      'You receive a clear data architecture, pragmatic technology stack, and sprint roadmap before any production code is written.',
  },
  '03': {
    tagline: 'Shape the Experience',
    accentDot: 'bg-fuchsia-400 text-slate-950',
    plateLightColor: '#c084fc',
    deepDiveNote:
      'Clickable wireframes and high-contrast interfaces let your stakeholders test real user journeys and polish responsiveness early.',
  },
  '04': {
    tagline: 'Engineer the Solution',
    accentDot: 'bg-emerald-400 text-slate-950',
    plateLightColor: '#22d3ee',
    deepDiveNote:
      'Modular frontend and hardened backend services evolve through transparent weekly sprints with working previews you can inspect live.',
  },
  '05': {
    tagline: 'Ensure Excellence',
    accentDot: 'bg-amber-400 text-slate-950',
    plateLightColor: '#60a5fa',
    deepDiveNote:
      'Cross-browser flows, responsive layouts, security gates, and performance checks validate every critical user journey ahead of launch.',
  },
  '06': {
    tagline: 'Go Live Smoothly',
    accentDot: 'bg-teal-400 text-slate-950',
    plateLightColor: '#fb923c',
    deepDiveNote:
      'Managed production rollout, HTTPS automation, automated backups, and team walkthroughs make launch day calm and reliable.',
  },
  '07': {
    tagline: 'Grow Together',
    accentDot: 'bg-purple-400 text-slate-950',
    plateLightColor: '#38bdf8',
    deepDiveNote:
      'Proactive health checks, responsive human support, and incremental capabilities help your product evolve smoothly alongside growth.',
  },
};

/**
 * True isometric 3D stepped cylindrical circular plate under each floating icon.
 */
function CircularStepPlate({
  uid,
  glowColor,
  isSelected,
  isReached,
}: {
  uid: string;
  glowColor: string;
  isSelected: boolean;
  isReached: boolean;
}) {
  return (
    <svg
      viewBox="0 0 120 52"
      className="w-[96px] xl:w-[106px] h-[42px] overflow-visible pointer-events-none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${uid}-halo`} cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor={glowColor} stopOpacity={isSelected ? '0.78' : '0.35'} />
          <stop offset="55%" stopColor="#38bdf8" stopOpacity={isSelected ? '0.34' : '0.14'} />
          <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-skirt`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#081336" />
          <stop offset="22%" stopColor="#1e40af" />
          <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.92" />
          <stop offset="78%" stopColor="#4338ca" />
          <stop offset="100%" stopColor="#090d29" />
        </linearGradient>
        <linearGradient id={`${uid}-rim`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="45%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#818cf8" />
        </linearGradient>
        <radialGradient id={`${uid}-top`} cx="50%" cy="46%" r="55%">
          <stop offset="0%" stopColor={glowColor} stopOpacity={isSelected ? '0.72' : '0.36'} />
          <stop offset="48%" stopColor="#0f2966" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#040c24" stopOpacity="0.96" />
        </radialGradient>
      </defs>

      <ellipse cx="60" cy="37" rx="58" ry="15" fill={`url(#${uid}-halo)`} />

      <ellipse
        cx="60"
        cy="34"
        rx="54"
        ry="14"
        fill="none"
        stroke="#38bdf8"
        strokeOpacity={isSelected ? 0.9 : isReached ? 0.52 : 0.32}
        strokeWidth="1.2"
      />

      <path
        d="M 12 22 L 12 31 A 48 13 0 0 0 108 31 L 108 22 Z"
        fill={`url(#${uid}-skirt)`}
        stroke="#60a5fa"
        strokeOpacity="0.45"
        strokeWidth="0.9"
      />

      <path
        d="M 13 27 A 48 13 0 0 0 107 27"
        fill="none"
        stroke="#7dd3fc"
        strokeOpacity={isSelected ? 0.9 : 0.48}
        strokeWidth="1"
      />

      <ellipse
        cx="60"
        cy="22"
        rx="48"
        ry="13"
        fill={`url(#${uid}-top)`}
        stroke={`url(#${uid}-rim)`}
        strokeWidth={isSelected ? '2.5' : '1.7'}
      />

      <ellipse
        cx="60"
        cy="22"
        rx="37"
        ry="9.2"
        fill="none"
        stroke="#bae6fd"
        strokeOpacity={isSelected ? 0.92 : 0.52}
        strokeWidth="1.15"
      />
    </svg>
  );
}

/**
 * Sculpted volumetric 3D SVG icons floating cleanly above each circular plate.
 */
function StageIllustration({
  step,
  uid,
  sizeClass = 'w-14 h-14',
}: {
  step: string;
  uid: string;
  sizeClass?: string;
}) {
  return (
    <svg
      viewBox="0 0 96 96"
      className={`${sizeClass} overflow-visible drop-shadow-[0_10px_20px_rgba(14,165,233,0.42)] dark:drop-shadow-[0_10px_26px_rgba(56,189,248,0.68)]`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-g-cyan`} x1="10%" y1="8%" x2="90%" y2="92%">
          <stop offset="0%" stopColor="#f0f9ff" />
          <stop offset="38%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
        <linearGradient id={`${uid}-g-cobalt`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="45%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </linearGradient>
        <linearGradient id={`${uid}-g-violet`} x1="15%" y1="10%" x2="88%" y2="92%">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="48%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#9333ea" />
        </linearGradient>
        <radialGradient id={`${uid}-g-bulb`} cx="44%" cy="36%" r="60%">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="32%" stopColor="#fde047" />
          <stop offset="70%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#ea580c" />
        </radialGradient>
        <radialGradient id={`${uid}-g-bulb-aura`} cx="50%" cy="45%" r="52%">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
      </defs>

      {step === '01' && (
        <g transform="translate(48 48)">
          <circle cx="0" cy="-8" r="34" fill={`url(#${uid}-g-bulb-aura)`} />
          <path
            d="M -16 -9 A 17 17 0 1 1 16 -9 C 16 1 9 6 8 15 L -8 15 C -9 6 -16 1 -16 -9 Z"
            fill={`url(#${uid}-g-bulb)`}
            stroke="#fef9c3"
            strokeWidth="2"
          />
          <path d="M -6 -8 C -2.5 -14 2.5 -14 6 -8 M 0 -11 L 0 9" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
          <path d="M -10 -16 A 12 12 0 0 1 3 -21" fill="none" stroke="#ffffff" strokeOpacity="0.9" strokeWidth="2.3" strokeLinecap="round" />
          <rect x="-7.5" y="16" width="15" height="4" rx="2" fill="#cbd5e1" stroke="#f8fafc" strokeWidth="1" />
          <rect x="-6.5" y="21" width="13" height="4" rx="2" fill="#94a3b8" stroke="#e2e8f0" strokeWidth="0.9" />
          <path d="M -3.5 25.5 L 3.5 25.5 L 1.8 29 L -1.8 29 Z" fill="#475569" />
        </g>
      )}

      {step === '02' && (
        <g transform="translate(48 48) rotate(-8) skewY(-6)">
          <rect x="-24" y="-15" width="52" height="36" rx="6" fill="#0f172a" fillOpacity="0.45" />
          <path
            d="M -25 -19 L 23 -19 C 28 -19 30 -12 27 -7 L 27 16 L -19 16 C -24 16 -26 12 -25 7 Z"
            fill={`url(#${uid}-g-cyan)`}
            fillOpacity="0.96"
            stroke="#e0f2fe"
            strokeWidth="2"
          />
          <ellipse cx="-24" cy="-1.5" rx="5.5" ry="17.5" fill={`url(#${uid}-g-cobalt)`} stroke="#bae6fd" strokeWidth="1.6" />
          <g stroke="#ffffff" strokeOpacity="0.92" strokeWidth="1.4" fill="none">
            <rect x="-13" y="-12" width="15" height="10" rx="1.6" />
            <rect x="6" y="-12" width="15" height="19" rx="1.6" />
            <path d="M -13 6 L -1 6 L 2 2 L 6 2" />
          </g>
          <circle cx="-13" cy="6" r="2.2" fill="#fef08a" />
          <circle cx="6" cy="2" r="2.2" fill="#e0f2fe" />
        </g>
      )}

      {step === '03' && (
        <g transform="translate(48 48) skewY(-5)">
          <rect x="-28" y="-18" width="52" height="38" rx="7" fill="#312e81" fillOpacity="0.72" stroke="#818cf8" strokeWidth="1.4" />
          <rect x="-24" y="-21" width="54" height="40" rx="7" fill={`url(#${uid}-g-cyan)`} fillOpacity="0.96" stroke="#ffffff" strokeWidth="2.1" />
          <line x1="-22" y1="-11" x2="28" y2="-11" stroke="#bae6fd" strokeWidth="1.4" />
          <circle cx="-16" cy="-16" r="1.7" fill="#ffffff" />
          <circle cx="-10" cy="-16" r="1.7" fill="#c084fc" />
          <rect x="-18" y="-5" width="23" height="18" rx="3.5" fill="#0f172a" fillOpacity="0.45" stroke="#e0f2fe" strokeWidth="1.2" />
          <path d="M -14 10 L -8 2 L -3 7 L 0 4 L 3 10" fill="none" stroke="#7dd3fc" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="-1" cy="0" r="2" fill="#fef08a" />
          <rect x="9" y="-5" width="15" height="5.5" rx="2.75" fill="#ffffff" fillOpacity="0.95" />
          <rect x="9" y="3" width="15" height="4" rx="2" fill="#bae6fd" fillOpacity="0.85" />
          <rect x="9" y="9" width="11" height="4" rx="2" fill="#c084fc" />
        </g>
      )}

      {step === '04' && (
        <g transform="translate(48 48)">
          <rect x="-30" y="-21" width="56" height="40" rx="9" fill="#1e1b4b" fillOpacity="0.78" stroke="#6366f1" strokeWidth="1.5" />
          <rect x="-25" y="-18" width="56" height="40" rx="9" fill={`url(#${uid}-g-cyan)`} fillOpacity="0.96" stroke="#ffffff" strokeWidth="2.2" />
          <rect x="-21" y="-14" width="48" height="32" rx="6" fill="#0c2d6b" fillOpacity="0.52" />
          <path d="M -7 -4 L -16 3 L -7 10 M 10 -4 L 19 3 L 10 10 M 5 -8 L -2 14" fill="none" stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {step === '05' && (
        <g transform="translate(48 48)">
          <path d="M -2 -26 L 22 -16 L 22 4 C 22 18 11 27 -2 31 C -15 27 -26 18 -26 4 L -26 -16 Z" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.5" />
          <path d="M 2 -26 L 24 -16 L 24 4 C 24 18 13 27 2 31 C -9 27 -20 18 -20 4 L -20 -16 Z" fill={`url(#${uid}-g-cobalt)`} stroke="#e0f2fe" strokeWidth="2.2" />
          <path d="M 2 -24 L 22 -15 L 22 3 C 22 15 12 24 2 28 Z" fill="#38bdf8" fillOpacity="0.24" />
          <path d="M -7 2 L 0.5 10 L 12 -6" fill="none" stroke="#0f172a" strokeOpacity="0.35" strokeWidth="6.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M -7 2 L 0.5 10 L 12 -6" fill="none" stroke="#ffffff" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {step === '06' && (
        <g transform="translate(48 48)">
          <ellipse cx="-2" cy="28" rx="16" ry="5" fill="#fb923c" opacity="0.62" />
          <g transform="translate(3 -3) rotate(24)">
            <path d="M -6 14 Q 0 36 6 14 Z" fill="#f97316" />
            <path d="M -3.5 14 Q 0 29 3.5 14 Z" fill="#fef08a" />
            <path d="M -1.5 14 Q 0 22 1.5 14 Z" fill="#ffffff" />
            <path d="M -8 5 L -16 17 L -6 13 Z M 8 5 L 16 17 L 6 13 Z" fill={`url(#${uid}-g-violet)`} stroke="#e0f2fe" strokeWidth="1.4" />
            <path d="M 0 -26 C 10 -12 11 4 6.5 16 L -6.5 16 C -11 4 -10 -12 0 -26 Z" fill={`url(#${uid}-g-cyan)`} stroke="#ffffff" strokeWidth="2" />
            <circle cx="0" cy="-5" r="4.6" fill="#0f172a" fillOpacity="0.65" stroke="#bae6fd" strokeWidth="1.8" />
            <circle cx="-1" cy="-6" r="1.5" fill="#ffffff" />
          </g>
        </g>
      )}

      {step === '07' && (
        <g transform="translate(48 48)">
          <circle cx="0" cy="0" r="30" fill="#38bdf8" opacity="0.14" />
          <path d="M -20 4 L -20 -4 A 20 20 0 0 1 20 -4 L 20 4" fill="none" stroke={`url(#${uid}-g-cyan)`} strokeWidth="5.4" strokeLinecap="round" />
          <path d="M -16 -9 A 18 18 0 0 1 16 -9" fill="none" stroke="#ffffff" strokeOpacity="0.72" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="-26" y="-4" width="10.5" height="19" rx="5.2" fill={`url(#${uid}-g-violet)`} stroke="#e0f2fe" strokeWidth="1.9" />
          <rect x="15.5" y="-4" width="10.5" height="19" rx="5.2" fill={`url(#${uid}-g-cyan)`} stroke="#e0f2fe" strokeWidth="1.9" />
          <path d="M 20 13 C 19 23 10 27 2 25.5" fill="none" stroke="#bae6fd" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="0" cy="25.5" r="3.4" fill="#fef08a" stroke="#38bdf8" strokeWidth="1.4" />
        </g>
      )}
    </svg>
  );
}

interface StageInspectorProps {
  current: ProcessStage;
  meta: StageVisualMeta;
  uid: string;
  slideDirection: 1 | -1;
  progressPct: number;
  onExplore: () => void;
}

function StageCardBody({
  stage,
  meta,
  uid,
  onExplore,
}: {
  stage: ProcessStage;
  meta: StageVisualMeta;
  uid: string;
  onExplore?: () => void;
}) {
  return (
    <div className="p-4 sm:p-5 h-full flex flex-col justify-between gap-3 bg-white dark:bg-[#06102A]">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl border border-blue-200/80 dark:border-sky-400/35 bg-gradient-to-br from-blue-50 to-sky-100/80 dark:from-[#0C1D47] dark:to-[#07122D] flex items-center justify-center shrink-0">
              <StageIllustration step={stage.step} uid={`${uid}-panel`} sizeClass="w-8 h-8" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-blue-700 dark:text-sky-300 truncate">
                Stage {stage.step} · {meta.tagline}
              </p>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-tight truncate">
                {stage.title}
              </h3>
            </div>
          </div>
          <span className="shrink-0 rounded-full border border-blue-200/80 dark:border-sky-400/30 bg-blue-50/90 dark:bg-sky-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-blue-700 dark:text-sky-300 tabular-nums">
            {stage.step} / 07
          </span>
        </div>

        <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed md:line-clamp-2 md:min-h-[42px]">
          {stage.summary}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {stage.focus.map((item) => (
            <div
              key={item}
              className="flex items-start gap-1.5 rounded-xl border border-slate-200/80 dark:border-slate-800/90 bg-slate-50/85 dark:bg-[#0A1738]/75 px-2.5 py-1.5 text-[11px] text-slate-700 dark:text-slate-200"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
        <span>
          Deliverable:{' '}
          <strong className="text-slate-900 dark:text-sky-200 font-semibold">{stage.outcome}</strong>
        </span>
        <button
          type="button"
          onClick={onExplore}
          className="inline-flex items-center gap-1 rounded-full border border-blue-500/35 dark:border-sky-400/40 bg-blue-50/85 dark:bg-sky-500/15 hover:bg-blue-600 hover:text-white dark:hover:bg-sky-400 dark:hover:text-slate-950 px-3 py-1 text-[11px] font-sans font-bold text-blue-700 dark:text-sky-200 transition-colors"
        >
          <span>Explore Stage</span>
          <ArrowRight className="w-3 h-3" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function StageInspectorCard({
  current,
  meta,
  uid,
  slideDirection,
  progressPct,
  onExplore,
}: StageInspectorProps) {
  const prevRef = useRef<{ stage: ProcessStage; meta: StageVisualMeta } | null>(null);
  const [leaving, setLeaving] = useState<{ stage: ProcessStage; meta: StageVisualMeta; dir: 1 | -1 } | null>(null);

  useEffect(() => {
    const prev = prevRef.current;
    if (prev && prev.stage.step !== current.step) {
      setLeaving({ stage: prev.stage, meta: prev.meta, dir: slideDirection });
      const t = window.setTimeout(() => setLeaving(null), 860);
      prevRef.current = { stage: current, meta };
      return () => window.clearTimeout(t);
    }
    prevRef.current = { stage: current, meta };
    return undefined;
  }, [current, meta, slideDirection]);

  return (
    <div
      role="tabpanel"
      aria-label={current.title}
      data-lifecycle-inspector="true"
      className="relative overflow-hidden rounded-[16px] border border-blue-200/90 dark:border-sky-400/35 bg-white/92 dark:bg-[#06102A]/88 backdrop-blur-xl shadow-[0_18px_42px_-16px_rgba(37,99,235,0.22)] dark:shadow-[0_18px_46px_-16px_rgba(2,6,23,0.86)] md:h-[248px] flex flex-col justify-between"
    >
      {/* Stationary Outer Progress Glow Bar */}
      <div className="relative z-20 h-[3px] w-full bg-slate-200/70 dark:bg-slate-800/80 shrink-0">
        <div
          className="h-full bg-gradient-to-r from-amber-500 via-blue-600 to-indigo-600 dark:from-amber-400 dark:via-sky-400 dark:to-blue-500 transition-[width] duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Vertical Shutter: Previous Card Acts as Cover Over Next Card */}
      <div className="relative flex-1 overflow-hidden">
        {leaving && (
          <div
            key={`leave-${leaving.stage.step}`}
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 ${
              leaving.dir >= 0 ? 'z-20 lc-exit-next' : 'z-10'
            }`}
          >
            <StageCardBody stage={leaving.stage} meta={leaving.meta} uid={`${uid}-leave`} />
          </div>
        )}

        <div
          key={current.step}
          className={`relative h-full ${
            leaving && slideDirection < 0 ? 'z-20 lc-slide-prev' : 'z-10'
          }`}
        >
          <StageCardBody stage={current} meta={meta} uid={uid} onExplore={onExplore} />
        </div>
      </div>
    </div>
  );
}

export function LifecycleTimeline({ onStartProject }: LifecycleTimelineProps) {
  const uid = useId().replace(/:/g, '');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const prevIdxRef = useRef<number>(0);

  const [activeStep, setActiveStep] = useState<string>(LIFECYCLE_STAGES[0].step);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [autoWalk, setAutoWalk] = useState(false);
  const [exploredStage, setExploredStage] = useState<ProcessStage | null>(null);

  const activeIndex = Math.max(
    0,
    LIFECYCLE_STAGES.findIndex((s) => s.step === activeStep),
  );
  const current = LIFECYCLE_STAGES[activeIndex] ?? LIFECYCLE_STAGES[0];
  const currentMeta = STAGE_META[current.step] ?? STAGE_META['01'];
  const progressPct = Math.round(((activeIndex + 1) / LIFECYCLE_STAGES.length) * 100);

  function selectStepWithDirection(nextStep: string) {
    const nextIdx = LIFECYCLE_STAGES.findIndex((s) => s.step === nextStep);
    if (nextIdx !== -1 && nextIdx !== prevIdxRef.current) {
      setSlideDir(nextIdx >= prevIdxRef.current ? 1 : -1);
      prevIdxRef.current = nextIdx;
    }
    setActiveStep(nextStep);
  }

  function handleStepPrev() {
    if (activeIndex <= 0) return;
    setAutoWalk(false);
    selectStepWithDirection(LIFECYCLE_STAGES[activeIndex - 1].step);
  }

  function handleStepNext() {
    if (activeIndex >= LIFECYCLE_STAGES.length - 1) return;
    setAutoWalk(false);
    selectStepWithDirection(LIFECYCLE_STAGES[activeIndex + 1].step);
  }

  // Optional auto-walkthrough respecting prefers-reduced-motion
  useEffect(() => {
    if (!autoWalk) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setAutoWalk(false);
      return undefined;
    }
    const timer = window.setInterval(() => {
      setActiveStep((prev) => {
        const idx = LIFECYCLE_STAGES.findIndex((s) => s.step === prev);
        const nextIdx = (idx + 1) % LIFECYCLE_STAGES.length;
        setSlideDir(nextIdx > idx || (idx === LIFECYCLE_STAGES.length - 1 && nextIdx === 0) ? 1 : -1);
        prevIdxRef.current = nextIdx;
        return LIFECYCLE_STAGES[nextIdx].step;
      });
    }, 2600);
    return () => window.clearInterval(timer);
  }, [autoWalk]);

  // Escape key closes explorer dialog without locking body scroll
  useEffect(() => {
    if (!exploredStage) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExploredStage(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exploredStage]);

  function handleSelectStage(step: string) {
    setAutoWalk(false);
    selectStepWithDirection(step);
  }

  return (
    <div
      ref={rootRef}
      className="relative space-y-5 lg:space-y-6"
    >
      {/* =====================================================================
          UPPER BAND: Left Display Headline + Stats + Watch Our Process
                      Right Start Your Project + Slide-In Stage Inspector Box Above Horizontal Steps
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-[0.88fr_1.12fr] gap-6 lg:gap-8 items-start">
        {/* Left Editorial Text, Grounded Stats & Watch Our Process */}
        <header className="space-y-3">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/55 dark:border-sky-400/55 bg-white/88 dark:bg-[#051232]/82 backdrop-blur-md px-4 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-blue-700 dark:text-sky-200 shadow-[0_6px_20px_-8px_rgba(37,99,235,0.28)] dark:shadow-[0_0_24px_rgba(56,189,248,0.28)]">
              <Settings className="w-3.5 h-3.5 text-sky-500 dark:text-cyan-300" aria-hidden="true" />
              <span>The RVITians Method</span>
            </span>
          </div>

          <h2 className="font-display text-3xl sm:text-5xl xl:text-[54px] font-black tracking-tight text-slate-900 dark:text-white leading-[1.0]">
            <span className="whitespace-nowrap">
              From{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-500 via-blue-600 to-purple-600 dark:from-cyan-300 dark:via-blue-400 dark:to-purple-400">
                Imagination
              </span>
            </span>
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-700 via-sky-500 to-purple-600 dark:from-sky-300 dark:via-blue-400 dark:to-purple-400">
              to Innovation.
            </span>
          </h2>

          <p className="font-display text-sm sm:text-base xl:text-[18px] font-bold text-slate-700 dark:text-slate-100 leading-snug">
            Our Engineering Process Turns Ideas Into Solutions.
          </p>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-md">
            Seven stages. One transparent journey. A product built around your vision.
          </p>

          {/* Stats Strip Directly Below Left Text */}
          <div className="grid grid-cols-3 items-center divide-x divide-slate-300/80 dark:divide-slate-700/80 max-w-md pt-0.5">
            <div className="flex items-center gap-1.5 pr-2 py-0.5 min-w-0">
              <Users className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight truncate">Direct</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">Engineer Partner</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 min-w-0">
              <Award className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight truncate">100%</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">Open Sprints</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 pl-2.5 py-0.5 min-w-0">
              <Zap className="w-4 h-4 text-purple-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight truncate">7-Step</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">Proven Process</div>
              </div>
            </div>
          </div>

          {/* Watch Our Process + Start Your Project on Mobile/Tablet (< lg) */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onStartProject}
              className="lg:hidden btn-sheen inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-sky-500 via-blue-600 to-purple-600 text-white text-xs font-semibold shadow-lg"
            >
              <span>Start Your Project</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-pressed={autoWalk}
              onClick={() => setAutoWalk((prev) => !prev)}
              className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full border border-slate-300 dark:border-sky-300/45 bg-white/88 dark:bg-[#06112E]/82 hover:border-blue-500 dark:hover:border-sky-300 hover:bg-blue-50/75 dark:hover:bg-[#0B1B42]/90 backdrop-blur-md text-slate-900 dark:text-white text-xs sm:text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap"
            >
              {autoWalk ? (
                <>
                  <Pause className="w-3.5 h-3.5 text-blue-600 dark:text-sky-300" aria-hidden="true" />
                  <span>Pause Process</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-blue-600 dark:text-sky-300" aria-hidden="true" />
                  <span>Watch Our Process</span>
                </>
              )}
            </button>
          </div>
        </header>

        {/* Right Side Above Horizontal Steps: Start Your Project (Top-Right) + Slide-In Stage Card */}
        <div className="flex flex-col justify-between gap-4">
          <div className="hidden lg:flex items-center justify-end">
            <button
              type="button"
              onClick={onStartProject}
              className="btn-sheen group inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-gradient-to-r from-sky-500 via-blue-600 to-purple-600 hover:from-sky-400 hover:to-purple-500 text-white text-xs xl:text-sm font-semibold shadow-[0_12px_28px_-6px_rgba(37,99,235,0.52)] dark:shadow-[0_12px_30px_-6px_rgba(56,189,248,0.55)] transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 whitespace-nowrap"
            >
              <span>Start Your Project</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            {/* Up & Down Stage Controls on Left Side of the Card */}
            <div className="flex flex-col items-center gap-2 shrink-0" role="group" aria-label="Step through engineering stages">
              <button
                type="button"
                onClick={handleStepPrev}
                disabled={activeIndex === 0}
                aria-label="Previous engineering stage"
                className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-blue-200/90 dark:border-sky-400/35 bg-white/92 dark:bg-[#06102A]/88 backdrop-blur-xl text-slate-700 dark:text-sky-200 shadow-[0_10px_24px_-12px_rgba(37,99,235,0.28)] dark:shadow-[0_10px_26px_-12px_rgba(2,6,23,0.85)] hover:border-blue-500 dark:hover:border-sky-300 hover:bg-blue-50/90 dark:hover:bg-[#0B1B42] disabled:opacity-35 disabled:cursor-not-allowed transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleStepNext}
                disabled={activeIndex === LIFECYCLE_STAGES.length - 1}
                aria-label="Next engineering stage"
                className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-blue-200/90 dark:border-sky-400/35 bg-white/92 dark:bg-[#06102A]/88 backdrop-blur-xl text-slate-700 dark:text-sky-200 shadow-[0_10px_24px_-12px_rgba(37,99,235,0.28)] dark:shadow-[0_10px_26px_-12px_rgba(2,6,23,0.85)] hover:border-blue-500 dark:hover:border-sky-300 hover:bg-blue-50/90 dark:hover:bg-[#0B1B42] disabled:opacity-35 disabled:cursor-not-allowed transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 min-w-0">
              <StageInspectorCard
                current={current}
                meta={currentMeta}
                uid={uid}
                slideDirection={slideDir}
                progressPct={progressPct}
                onExplore={() => setExploredStage(current)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          HORIZONTAL 7-STAGE 3D CIRCULAR STEP ROW BELOW INSPECTOR CARD (lg+)
         ===================================================================== */}
      <div
        className="hidden lg:grid grid-cols-7 gap-2.5 xl:gap-3.5 items-end pt-2"
        role="tablist"
        aria-label="Seven-Stage Horizontal Engineering Journey"
      >
        {LIFECYCLE_STAGES.map((stage, idx) => {
          const meta = STAGE_META[stage.step] ?? STAGE_META['01'];
          const isSelected = stage.step === current.step;
          const isReached = idx <= activeIndex;
          const stepNum = idx + 1;

          return (
            <button
              key={stage.step}
              type="button"
              role="tab"
              aria-selected={isSelected}
              data-lifecycle-step={stage.step}
              onClick={() => handleSelectStage(stage.step)}
              className="group relative flex flex-col items-center text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-2xl p-1"
            >
              {/* 3D Floating Icon + Isometric Circular Plate */}
              <div className="relative w-full h-[96px] flex flex-col items-center justify-end">
                <div className="transition-transform duration-300 group-hover:scale-105">
                  <CircularStepPlate
                    uid={`${uid}-hplate-${stage.step}`}
                    glowColor={meta.plateLightColor}
                    isSelected={isSelected}
                    isReached={isReached}
                  />
                </div>
                <div
                  style={{ animationDelay: `${idx * 0.36}s` }}
                  className={`lc-float absolute bottom-[22px] transition-transform duration-300 ease-out motion-reduce:transition-none ${
                    isSelected ? 'scale-110 -translate-y-1.5' : 'group-hover:-translate-y-1.5'
                  }`}
                >
                  <StageIllustration
                    step={stage.step}
                    uid={`${uid}-h-${stage.step}`}
                    sizeClass="w-[54px] h-[54px] xl:w-[58px] xl:h-[58px]"
                  />
                </div>
              </div>

              {/* Compact Frosted Pill Label Directly Under Circular Step */}
              <div
                className={`relative w-full rounded-2xl border px-2.5 py-2 backdrop-blur-xl transition-all duration-300 mt-1.5 ${
                  isSelected
                    ? '-translate-y-1 border-blue-500 dark:border-cyan-300 bg-white/96 dark:bg-[#081942]/96 shadow-[0_14px_32px_-6px_rgba(56,189,248,0.72)] ring-2 ring-sky-400/60 dark:ring-cyan-300/65'
                    : 'border-white/85 dark:border-sky-400/30 bg-white/84 dark:bg-[#050e28]/82 hover:border-blue-400 dark:hover:border-sky-300/80 shadow-[0_8px_20px_-12px_rgba(15,23,42,0.2)]'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-extrabold mb-1 shadow-sm ${meta.accentDot}`}
                >
                  {stepNum}
                </span>
                <div className="text-[11px] xl:text-xs font-bold text-slate-900 dark:text-white leading-tight truncate">
                  {stage.title}
                </div>
                <div className="text-[10px] font-medium text-slate-500 dark:text-sky-200/80 truncate mt-0.5">
                  {meta.tagline}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          TABLET HORIZONTAL SCROLLING STRIP (md .. lg-1) & MOBILE VERTICAL (< md)
         ===================================================================== */}
      <div
        className="hidden md:grid lg:hidden grid-cols-7 gap-2 items-stretch"
        role="tablist"
        aria-label="Seven-Stage Tablet Horizontal Journey"
      >
        {LIFECYCLE_STAGES.map((stage, idx) => {
          const meta = STAGE_META[stage.step] ?? STAGE_META['01'];
          const isSelected = stage.step === current.step;
          const stepNum = idx + 1;

          return (
            <button
              key={stage.step}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleSelectStage(stage.step)}
              className={`flex flex-col items-center justify-between rounded-xl border p-2 text-center backdrop-blur-xl transition-all ${
                isSelected
                  ? '-translate-y-1 border-amber-400/90 dark:border-amber-300 bg-white/95 dark:bg-[#081942]/95 shadow-lg ring-2 ring-amber-400/45 dark:ring-amber-400/40'
                  : 'border-white/85 dark:border-sky-400/25 bg-white/82 dark:bg-[#050e28]/82'
              }`}
            >
              <div className="flex justify-center mb-1">
                <StageIllustration step={stage.step} uid={`${uid}-t-${stage.step}`} sizeClass="w-8 h-8" />
              </div>
              <span className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[9px] font-extrabold mb-1 ${meta.accentDot}`}>
                {stepNum}
              </span>
              <div className="text-[10px] font-bold text-slate-900 dark:text-white leading-tight line-clamp-2 min-h-[25px] flex items-center">
                {stage.title}
              </div>
            </button>
          );
        })}
      </div>

      {/* Mobile Compact Selector Pills Below Card */}
      <div
        className="md:hidden flex gap-2.5 overflow-x-auto pb-2 snap-x"
        role="tablist"
        aria-label="Seven-Stage Horizontal Mobile Journey"
      >
        {LIFECYCLE_STAGES.map((stage, idx) => {
          const meta = STAGE_META[stage.step] ?? STAGE_META['01'];
          const isSelected = stage.step === current.step;
          const stepNum = idx + 1;

          return (
            <button
              key={stage.step}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleSelectStage(stage.step)}
              className={`snap-start shrink-0 w-[156px] rounded-2xl border p-3 text-center backdrop-blur-xl transition-all ${
                isSelected
                  ? 'border-blue-500 dark:border-sky-300 bg-white/95 dark:bg-[#09183D]/95 shadow-lg ring-1 ring-sky-400/35'
                  : 'border-white/85 dark:border-sky-400/25 bg-white/84 dark:bg-[#06112C]/84'
              }`}
            >
              <div className="flex justify-center mb-1.5">
                <StageIllustration step={stage.step} uid={`${uid}-m-${stage.step}`} sizeClass="w-10 h-10" />
              </div>
              <span className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[9px] font-extrabold mb-1 ${meta.accentDot}`}>
                {stepNum}
              </span>
              <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">{stage.title}</div>
              <div className="text-[9.5px] text-slate-500 dark:text-sky-200/80 truncate">{meta.tagline}</div>
            </button>
          );
        })}
      </div>

      {/* Non-Scroll-Locking Deep-Dive Explorer Dialog */}
      {exploredStage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Stage ${exploredStage.step}: ${exploredStage.title}`}
          onClick={() => setExploredStage(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl border border-blue-200 dark:border-sky-400/40 bg-white/96 dark:bg-[#06112D]/96 backdrop-blur-2xl p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl border border-blue-200 dark:border-sky-400/35 bg-gradient-to-br from-blue-50 to-sky-100 dark:from-[#0C1D47] dark:to-[#07122D] flex items-center justify-center shrink-0">
                  <StageIllustration step={exploredStage.step} uid={`${uid}-dlg-${exploredStage.step}`} sizeClass="w-10 h-10" />
                </div>
                <div>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-blue-700 dark:text-sky-300">
                    Stage {exploredStage.step} · {(STAGE_META[exploredStage.step] ?? STAGE_META['01']).tagline}
                  </p>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{exploredStage.title}</h3>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close stage explorer"
                onClick={() => setExploredStage(null)}
                className="w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{exploredStage.summary}</p>

            <div className="rounded-2xl border border-blue-100 dark:border-sky-400/20 bg-blue-50/70 dark:bg-sky-500/10 p-3.5 text-xs text-slate-700 dark:text-sky-100 leading-relaxed flex items-start gap-2.5">
              <Compass className="w-4 h-4 text-blue-600 dark:text-sky-300 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{(STAGE_META[exploredStage.step] ?? STAGE_META['01']).deepDiveNote}</span>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Key Stage Activities
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {exploredStage.focus.map((item) => (
                  <div
                    key={item}
                    className="flex items-start gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0A1738]/75 p-2.5 text-xs text-slate-700 dark:text-slate-200"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Deliverable: <strong className="text-slate-900 dark:text-sky-200">{exploredStage.outcome}</strong>
              </div>
              <button
                type="button"
                onClick={() => {
                  setExploredStage(null);
                  onStartProject?.();
                }}
                className="btn-sheen inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-sky-500 via-blue-600 to-purple-600 text-white text-xs font-semibold shadow-lg"
              >
                <span>Start Project at Stage {exploredStage.step}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
