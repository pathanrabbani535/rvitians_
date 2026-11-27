import { useId, type CSSProperties } from 'react';

interface GlassPanelSpec {
  id: string;
  layer: 1 | 2;
  wrapperClass: string;
  radiusClass: string;
  themeSurfaceClass: string;
  lightBg: string;
  darkBg: string;
  floatX: string;
  floatY: string;
  floatRot: string;
  floatDur: string;
  floatDelay: string;
}

const GLASS_PANELS: GlassPanelSpec[] = [
  {
    id: 'top-left-rect',
    layer: 1,
    wrapperClass: 'hidden sm:block top-4 left-[3%] w-[260px] h-[170px] -rotate-[11deg]',
    radiusClass: 'rounded-[30px] backdrop-blur-md',
    themeSurfaceClass:
      'border-white/80 dark:border-sky-400/30 bg-[image:var(--sg-light)] dark:bg-[image:var(--sg-dark)] shadow-[0_24px_60px_-20px_rgba(37,99,235,0.18),inset_0_1px_2px_rgba(255,255,255,0.85)] dark:shadow-[0_24px_60px_-20px_rgba(2,6,23,0.8),inset_0_1px_1px_rgba(125,211,252,0.28)]',
    lightBg:
      'linear-gradient(135deg, rgba(255,255,255,0.58) 0%, rgba(186,230,253,0.24) 52%, rgba(56,189,248,0.1) 100%)',
    darkBg:
      'linear-gradient(135deg, rgba(14,34,74,0.62) 0%, rgba(15,43,92,0.34) 52%, rgba(56,189,248,0.14) 100%)',
    floatX: '14px',
    floatY: '-16px',
    floatRot: '3deg',
    floatDur: '15s',
    floatDelay: '0s',
  },
  {
    id: 'top-right-square',
    layer: 1,
    wrapperClass: 'top-[6%] right-[2%] sm:right-[4%] w-[230px] h-[230px] lg:w-[270px] lg:h-[270px] rotate-[12deg]',
    radiusClass: 'rounded-[36px] backdrop-blur-lg',
    themeSurfaceClass:
      'border-amber-200/85 dark:border-amber-300/35 bg-[image:var(--sg-light)] dark:bg-[image:var(--sg-dark)] shadow-[0_28px_70px_-22px_rgba(217,119,6,0.18),inset_0_1px_2px_rgba(255,255,255,0.9)] dark:shadow-[0_28px_70px_-22px_rgba(2,6,23,0.85),inset_0_1px_1px_rgba(251,191,36,0.28)]',
    lightBg:
      'linear-gradient(145deg, rgba(255,251,235,0.68) 0%, rgba(253,230,138,0.28) 50%, rgba(245,158,11,0.12) 100%)',
    darkBg:
      'linear-gradient(145deg, rgba(48,34,12,0.5) 0%, rgba(120,53,15,0.26) 50%, rgba(251,191,36,0.14) 100%)',
    floatX: '-14px',
    floatY: '18px',
    floatRot: '-3.2deg',
    floatDur: '17s',
    floatDelay: '-2.5s',
  },
  {
    id: 'bottom-left-rect',
    layer: 1,
    wrapperClass: 'hidden md:block bottom-5 left-[6%] w-[320px] h-[150px] rotate-[6deg]',
    radiusClass: 'rounded-[28px] backdrop-blur-md',
    themeSurfaceClass:
      'border-amber-200/80 dark:border-amber-300/30 bg-[image:var(--sg-light)] dark:bg-[image:var(--sg-dark)] shadow-[0_20px_54px_-18px_rgba(217,119,6,0.16),inset_0_1px_2px_rgba(255,255,255,0.8)] dark:shadow-[0_22px_54px_-18px_rgba(2,6,23,0.8),inset_0_1px_1px_rgba(251,191,36,0.24)]',
    lightBg:
      'linear-gradient(120deg, rgba(255,251,235,0.62) 0%, rgba(253,230,138,0.24) 55%, rgba(245,158,11,0.1) 100%)',
    darkBg:
      'linear-gradient(120deg, rgba(44,30,10,0.48) 0%, rgba(92,45,14,0.24) 55%, rgba(245,158,11,0.12) 100%)',
    floatX: '16px',
    floatY: '-14px',
    floatRot: '-2.2deg',
    floatDur: '19s',
    floatDelay: '-5s',
  },
  {
    id: 'mid-left-vertical',
    layer: 2,
    wrapperClass: 'top-[32%] left-[1.5%] w-[150px] h-[220px] -rotate-[8deg]',
    radiusClass: 'rounded-[26px] backdrop-blur-xl',
    themeSurfaceClass:
      'border-cyan-200/85 dark:border-sky-400/35 bg-[image:var(--sg-light)] dark:bg-[image:var(--sg-dark)] shadow-[0_18px_45px_-16px_rgba(56,189,248,0.22),inset_0_1px_2px_rgba(255,255,255,0.9)] dark:shadow-[0_20px_48px_-16px_rgba(2,6,23,0.8),inset_0_1px_1px_rgba(56,189,248,0.34)]',
    lightBg:
      'linear-gradient(160deg, rgba(255,255,255,0.6) 0%, rgba(224,242,254,0.24) 55%, rgba(14,165,233,0.1) 100%)',
    darkBg:
      'linear-gradient(160deg, rgba(14,42,88,0.62) 0%, rgba(12,32,74,0.34) 55%, rgba(56,189,248,0.18) 100%)',
    floatX: '12px',
    floatY: '20px',
    floatRot: '2.8deg',
    floatDur: '13s',
    floatDelay: '-1.5s',
  },
  {
    id: 'center-square',
    layer: 2,
    wrapperClass: 'hidden lg:block top-[24%] left-[42%] w-[220px] h-[220px] -rotate-[14deg]',
    radiusClass: 'rounded-[32px] backdrop-blur-lg',
    themeSurfaceClass:
      'border-white/80 dark:border-sky-300/26 bg-[image:var(--sg-light)] dark:bg-[image:var(--sg-dark)] shadow-[0_24px_60px_-20px_rgba(56,189,248,0.2),inset_0_1px_2px_rgba(255,255,255,0.85)] dark:shadow-[0_24px_60px_-20px_rgba(2,6,23,0.78),inset_0_1px_1px_rgba(125,211,252,0.26)]',
    lightBg:
      'linear-gradient(135deg, rgba(255,255,255,0.44) 0%, rgba(186,230,253,0.18) 55%, rgba(37,99,235,0.08) 100%)',
    darkBg:
      'linear-gradient(135deg, rgba(14,34,76,0.5) 0%, rgba(16,44,96,0.26) 55%, rgba(56,189,248,0.12) 100%)',
    floatX: '-14px',
    floatY: '-16px',
    floatRot: '3.5deg',
    floatDur: '16s',
    floatDelay: '-4s',
  },
  {
    id: 'bottom-right-square',
    layer: 2,
    wrapperClass: 'bottom-[6%] right-[4%] sm:right-[7%] w-[170px] h-[170px] sm:w-[200px] sm:h-[200px] -rotate-[10deg]',
    radiusClass: 'rounded-[28px] backdrop-blur-xl',
    themeSurfaceClass:
      'border-cyan-200/85 dark:border-sky-400/35 bg-[image:var(--sg-light)] dark:bg-[image:var(--sg-dark)] shadow-[0_20px_50px_-16px_rgba(37,99,235,0.22),inset_0_1px_2px_rgba(255,255,255,0.9)] dark:shadow-[0_20px_50px_-16px_rgba(2,6,23,0.85),inset_0_1px_1px_rgba(56,189,248,0.34)]',
    lightBg:
      'linear-gradient(140deg, rgba(255,255,255,0.56) 0%, rgba(186,230,253,0.24) 52%, rgba(56,189,248,0.1) 100%)',
    darkBg:
      'linear-gradient(140deg, rgba(12,38,84,0.62) 0%, rgba(18,46,98,0.34) 52%, rgba(139,92,246,0.16) 100%)',
    floatX: '-14px',
    floatY: '-18px',
    floatRot: '-3deg',
    floatDur: '14s',
    floatDelay: '-3s',
  },
];

const SERVICES_TRACES = [
  'M 64 138 L 285 138 L 332 184 L 520 184',
  'M 95 430 L 340 430 L 390 478 L 620 478',
  'M 120 715 L 410 715 L 460 668 L 690 668',
  'M 1525 148 L 1280 148 L 1228 200 L 1040 200',
  'M 1490 455 L 1220 455 L 1168 504 L 965 504',
  'M 1465 724 L 1180 724 L 1125 676 L 910 676',
];

const SERVICES_NODES: Array<{ cx: number; cy: number; violet?: boolean }> = [
  { cx: 520, cy: 184 },
  { cx: 332, cy: 184, violet: true },
  { cx: 620, cy: 478 },
  { cx: 690, cy: 668, violet: true },
  { cx: 1040, cy: 200 },
  { cx: 1228, cy: 200, violet: true },
  { cx: 965, cy: 504 },
  { cx: 910, cy: 676, violet: true },
];

function FloatingGlassLayer({ layer, parallaxFactor }: { layer: 1 | 2; parallaxFactor: number }) {
  const panels = GLASS_PANELS.filter((panel) => panel.layer === layer);
  return (
    <div
      className="absolute inset-0 transition-transform duration-150 ease-out"
      style={{ transform: `translate3d(0, calc(var(--svc-parallax, 0) * ${parallaxFactor}px), 0)` }}
    >
      {panels.map((panel) => (
        <div key={panel.id} className={`absolute ${panel.wrapperClass}`}>
          <div
            className={`glass-float w-full h-full border ${panel.radiusClass} ${panel.themeSurfaceClass}`}
            style={
              {
                '--sg-light': panel.lightBg,
                '--sg-dark': panel.darkBg,
                '--gf-x': panel.floatX,
                '--gf-y': panel.floatY,
                '--gf-rot': panel.floatRot,
                '--gf-dur': panel.floatDur,
                '--gf-delay': panel.floatDelay,
              } as CSSProperties
            }
          />
        </div>
      ))}
    </div>
  );
}

/**
 * Pure background futuristic glassmorphism + architectural circuit composition for the Software & Technology Services section.
 * Features translucent frosted crystal-glass panels continuously floating at multiple depths, perspective engineering
 * grid lines, and luminous circuit traces with glowing nodes.
 */
export function ServicesGlassBackdrop() {
  const uid = useId().replace(/:/g, '');

  return (
    <div
      aria-hidden="true"
      data-services-glass-bg="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none [--sg-trace-end:#d97706] dark:[--sg-trace-end:#fbbf24]"
    >
      {/* Light Mode Icy-Blue, Sky-Blue & White Base Gradient */}
      <div
        className="absolute inset-0 opacity-100 dark:opacity-0 transition-opacity duration-300"
        style={{
          background:
            'linear-gradient(128deg, #f9fcff 0%, #edf5ff 38%, #dff0ff 72%, #cfe6ff 100%)',
        }}
      />

      {/* Dark Mode Sapphire & Deep Cosmic Blue Base Gradient */}
      <div
        className="absolute inset-0 opacity-0 dark:opacity-100 transition-opacity duration-300"
        style={{
          background:
            'linear-gradient(128deg, #020512 0%, #050c22 44%, #081534 76%, #0c1f4a 100%)',
        }}
      />

      {/* Gentle Atmospheric Glow Pools */}
      <div
        className="absolute -top-24 -left-24 w-[620px] h-[620px] rounded-full blur-3xl opacity-65 dark:opacity-45"
        style={{
          background:
            'radial-gradient(circle, rgba(56,189,248,0.34) 0%, rgba(37,99,235,0.16) 52%, transparent 74%)',
        }}
      />
      <div
        className="dark:hidden absolute -bottom-28 right-0 w-[680px] h-[680px] rounded-full blur-3xl opacity-85"
        style={{
          background:
            'radial-gradient(circle, rgba(251,191,36,0.28) 0%, rgba(245,158,11,0.14) 46%, transparent 72%)',
        }}
      />
      <div
        className="hidden dark:block absolute -bottom-28 right-0 w-[680px] h-[680px] rounded-full blur-3xl opacity-45"
        style={{
          background:
            'radial-gradient(circle, rgba(245,158,11,0.22) 0%, rgba(56,189,248,0.16) 50%, transparent 74%)',
        }}
      />

      {/* Architectural Engineering Grid + Luminous Circuit Traces & Nodes */}
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid meet"
        className="absolute inset-0 w-full h-full"
      >
        <defs>
          <linearGradient id={`${uid}-svc-trace`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.1" />
            <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.72" />
            <stop offset="100%" stopColor="var(--sg-trace-end)" stopOpacity="0.52" />
          </linearGradient>
          <linearGradient id={`${uid}-svc-grid`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
            <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#818cf8" stopOpacity="0.06" />
          </linearGradient>
          <filter id={`${uid}-svc-glow`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>

        {/* Subtle Architectural Grid Lines */}
        <g stroke={`url(#${uid}-svc-grid)`} strokeWidth="1" className="opacity-35 dark:opacity-50">
          {[140, 290, 440, 590, 740].map((y) => (
            <line key={`h-${y}`} x1="60" y1={y} x2="1540" y2={y} />
          ))}
          {[160, 380, 600, 800, 1000, 1220, 1440].map((x) => (
            <line key={`v-${x}`} x1={x} y1="70" x2={x} y2="830" />
          ))}
        </g>

        {/* Luminous Circuit Traces */}
        {SERVICES_TRACES.map((d, idx) => (
          <path
            key={idx}
            d={d}
            fill="none"
            stroke={`url(#${uid}-svc-trace)`}
            strokeWidth={idx % 2 === 0 ? 1.5 : 1.1}
            className="opacity-65 dark:opacity-85"
          />
        ))}

        {/* Glowing Circuit Nodes */}
        {SERVICES_NODES.map((n, idx) => (
          <g key={idx}>
            <circle
              cx={n.cx}
              cy={n.cy}
              r="11"
              fill={n.violet ? '#a855f7' : '#38bdf8'}
              className="opacity-22 dark:opacity-40"
              filter={`url(#${uid}-svc-glow)`}
            />
            <circle
              cx={n.cx}
              cy={n.cy}
              r="2.8"
              className={n.violet ? 'fill-purple-500 dark:fill-purple-200' : 'fill-sky-600 dark:fill-cyan-200'}
            />
          </g>
        ))}
      </svg>

      {/* Layer 1 (Deep Soft Floating Glass Panels) & Layer 2 (Mid-Depth Crisp Floating Glass Panels) */}
      <FloatingGlassLayer layer={1} parallaxFactor={-22} />
      <FloatingGlassLayer layer={2} parallaxFactor={20} />
    </div>
  );
}
