import { useId } from 'react';
import lifecycleStageDark from '../assets/images/lifecycle_stage_dark.jpg';
import lifecycleStageLight from '../assets/images/lifecycle_stage_light.jpg';

export type SectionArtVariant =
  | 'foundations'
  | 'technologies'
  | 'lifecycle'
  | 'portfolio'
  | 'why'
  | 'careers'
  | 'faq';

interface SectionArtBackdropProps {
  variant: SectionArtVariant;
}

const SECTION_BASE_GRADIENTS: Record<
  SectionArtVariant,
  { light: string; dark: string; auraTop: string; auraBottom: string }
> = {
  foundations: {
    light: 'linear-gradient(128deg, #fafcff 0%, #eef5ff 46%, #dfedff 100%)',
    dark: 'linear-gradient(128deg, #020512 0%, #050c22 48%, #070d26 100%)',
    auraTop: 'radial-gradient(circle, rgba(56,189,248,0.34) 0%, rgba(37,99,235,0.16) 52%, transparent 74%)',
    auraBottom: 'radial-gradient(circle, rgba(139,92,246,0.28) 0%, rgba(56,189,248,0.18) 50%, transparent 74%)',
  },
  technologies: {
    light: 'linear-gradient(128deg, #fafcff 0%, #eff6ff 48%, #dfedff 100%)',
    dark: 'linear-gradient(128deg, #020512 0%, #040a1e 50%, #070d26 100%)',
    auraTop: 'radial-gradient(circle, rgba(56,189,248,0.34) 0%, rgba(37,99,235,0.14) 50%, transparent 74%)',
    auraBottom: 'radial-gradient(circle, rgba(139,92,246,0.26) 0%, rgba(56,189,248,0.18) 50%, transparent 74%)',
  },
  lifecycle: {
    light: 'linear-gradient(128deg, #fafcff 0%, #eff6ff 48%, #dfedff 100%)',
    dark: 'linear-gradient(128deg, #020512 0%, #040a1e 50%, #070d26 100%)',
    auraTop: 'radial-gradient(circle, rgba(56,189,248,0.32) 0%, rgba(37,99,235,0.14) 50%, transparent 74%)',
    auraBottom: 'radial-gradient(circle, rgba(139,92,246,0.24) 0%, rgba(56,189,248,0.18) 50%, transparent 74%)',
  },
  portfolio: {
    light: 'linear-gradient(128deg, #fafcff 0%, #eff6ff 48%, #dfedff 100%)',
    dark: 'linear-gradient(128deg, #020512 0%, #040a1e 50%, #070d26 100%)',
    auraTop: 'radial-gradient(circle, rgba(56,189,248,0.32) 0%, rgba(37,99,235,0.14) 50%, transparent 72%)',
    auraBottom: 'radial-gradient(circle, rgba(139,92,246,0.26) 0%, rgba(56,189,248,0.18) 50%, transparent 74%)',
  },
  why: {
    light: 'linear-gradient(128deg, #fafcff 0%, #eff6ff 48%, #dfedff 100%)',
    dark: 'linear-gradient(128deg, #020512 0%, #040a1e 50%, #070d26 100%)',
    auraTop: 'radial-gradient(circle, rgba(56,189,248,0.3) 0%, rgba(37,99,235,0.14) 52%, transparent 74%)',
    auraBottom: 'radial-gradient(circle, rgba(139,92,246,0.24) 0%, rgba(56,189,248,0.16) 52%, transparent 74%)',
  },
  careers: {
    light: 'linear-gradient(128deg, #fafcff 0%, #eff6ff 48%, #dfedff 100%)',
    dark: 'linear-gradient(128deg, #020512 0%, #040a1e 50%, #070d26 100%)',
    auraTop: 'radial-gradient(circle, rgba(56,189,248,0.32) 0%, rgba(37,99,235,0.14) 52%, transparent 74%)',
    auraBottom: 'radial-gradient(circle, rgba(139,92,246,0.24) 0%, rgba(56,189,248,0.18) 52%, transparent 74%)',
  },
  faq: {
    light: 'linear-gradient(135deg, #fbfdff 0%, #edf5ff 48%, #dfeeff 100%)',
    dark: 'linear-gradient(135deg, #020512 0%, #040a1e 50%, #070d26 100%)',
    auraTop: 'radial-gradient(circle, rgba(56,189,248,0.34) 0%, rgba(37,99,235,0.14) 50%, transparent 74%)',
    auraBottom: 'radial-gradient(circle, rgba(139,92,246,0.24) 0%, rgba(56,189,248,0.18) 50%, transparent 74%)',
  },
};

const CAREERS_GLOBE_CENTER = { cx: 1215, cy: 405, r: 286 };

// Finely dotted continents on an upper-right orthographic sphere matching the reference theme
const CAREERS_GLOBE_DOTS = (() => {
  const { cx, cy, r } = CAREERS_GLOBE_CENTER;
  const lobes: Array<{ lat: number; lon: number; rLat: number; rLon: number }> = [
    { lat: 0.72, lon: -0.58, rLat: 0.36, rLon: 0.52 }, // North America / Greenland
    { lat: 0.14, lon: -0.42, rLat: 0.38, rLon: 0.32 }, // Americas bridge
    { lat: -0.44, lon: -0.34, rLat: 0.42, rLon: 0.28 }, // South America
    { lat: 0.56, lon: 0.18, rLat: 0.34, rLon: 0.44 }, // Europe / Eurasia
    { lat: 0.04, lon: 0.12, rLat: 0.42, rLon: 0.32 }, // Africa
    { lat: 0.46, lon: 0.68, rLat: 0.36, rLon: 0.36 }, // East Asia
    { lat: -0.32, lon: 0.56, rLat: 0.24, rLon: 0.28 }, // Oceania
  ];
  const dots: Array<{ x: number; y: number; r: number; opacity: number }> = [];
  for (let latDeg = -78; latDeg <= 80; latDeg += 4.4) {
    const lat = (latDeg * Math.PI) / 180;
    const lonStep = 4.4 / Math.max(0.28, Math.cos(lat));
    for (let lonDeg = -84; lonDeg <= 84; lonDeg += lonStep) {
      const lon = (lonDeg * Math.PI) / 180;
      const inLand = lobes.some((l) => {
        const dLat = (lat - l.lat) / l.rLat;
        const dLon = (lon - l.lon) / l.rLon;
        const wobble = 0.24 * Math.sin(lat * 8 + lon * 6);
        return dLat * dLat + dLon * dLon < 1 + wobble;
      });
      if (!inLand) continue;
      const jitter = Math.sin(lat * 23 + lon * 17);
      if (jitter < -0.45) continue;
      const x = +(cx + r * Math.cos(lat) * Math.sin(lon)).toFixed(1);
      const y = +(cy - r * Math.sin(lat)).toFixed(1);
      const bright = jitter > 0.62;
      dots.push({
        x,
        y,
        r: bright ? 1.85 : jitter > 0.1 ? 1.35 : 0.95,
        opacity: bright ? 0.92 : jitter > 0.1 ? 0.62 : 0.34,
      });
    }
  }
  return dots;
})();

const CAREERS_RISING_STREAKS = [
  { x: 96, y: 745, h: 120, violet: true },
  { x: 168, y: 740, h: 155, violet: true },
  { x: 256, y: 732, h: 95, violet: false },
  { x: 358, y: 726, h: 130, violet: true },
  { x: 472, y: 718, h: 80, violet: false },
  { x: 705, y: 708, h: 88, violet: false },
  { x: 895, y: 708, h: 96, violet: false },
  { x: 1035, y: 718, h: 118, violet: false },
  { x: 1148, y: 728, h: 145, violet: false },
  { x: 1290, y: 740, h: 92, violet: false },
];

const FAQ_GLOBE_CENTER = { cx: 235, cy: 315, r: 238 };

// Deterministic illuminated continent clusters on an orthographic sphere
const { dots: FAQ_GLOBE_DOTS, edges: FAQ_GLOBE_EDGES } = (() => {
  const { cx, cy, r } = FAQ_GLOBE_CENTER;
  const lobes: Array<{ lat: number; lon: number; rLat: number; rLon: number }> = [
    { lat: 0.68, lon: -0.45, rLat: 0.42, rLon: 0.56 }, // North land mass
    { lat: 0.05, lon: -0.05, rLat: 0.45, rLon: 0.34 }, // Central-east mass
    { lat: -0.52, lon: -0.25, rLat: 0.36, rLon: 0.28 }, // Southern peninsula
    { lat: 0.52, lon: 0.52, rLat: 0.34, rLon: 0.42 }, // Right upper arch
    { lat: -0.22, lon: 0.62, rLat: 0.28, rLon: 0.30 }, // Right lower cluster
  ];
  const dots: Array<{ x: number; y: number; size: number; bright: boolean }> = [];
  const hubs: Array<{ x: number; y: number }> = [];

  for (let latDeg = -76; latDeg <= 78; latDeg += 7.5) {
    const lat = (latDeg * Math.PI) / 180;
    const lonStep = 7.5 / Math.max(0.32, Math.cos(lat));
    for (let lonDeg = -82; lonDeg <= 82; lonDeg += lonStep) {
      const lon = (lonDeg * Math.PI) / 180;
      const inLand = lobes.some((l) => {
        const dLat = (lat - l.lat) / l.rLat;
        const dLon = (lon - l.lon) / l.rLon;
        const wobble = 0.22 * Math.sin(lat * 7 + lon * 5);
        return dLat * dLat + dLon * dLon < 1 + wobble;
      });
      if (!inLand) continue;
      const jitter = Math.sin(lat * 19 + lon * 13);
      if (jitter < -0.55) continue;
      const x = +(cx + r * Math.cos(lat) * Math.sin(lon)).toFixed(1);
      const y = +(cy - r * Math.sin(lat)).toFixed(1);
      const bright = jitter > 0.72;
      dots.push({ x, y, size: bright ? 2.4 : jitter > 0.15 ? 1.65 : 1.15, bright });
      if (bright && hubs.length < 34) hubs.push({ x, y });
    }
  }

  const edges: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  for (let i = 0; i < hubs.length; i += 1) {
    for (let j = i + 1; j < hubs.length; j += 1) {
      const dx = hubs[i].x - hubs[j].x;
      const dy = hubs[i].y - hubs[j].y;
      const dist = Math.hypot(dx, dy);
      if (dist > 28 && dist < 110) {
        edges.push({ x1: hubs[i].x, y1: hubs[i].y, x2: hubs[j].x, y2: hubs[j].y });
      }
    }
  }
  return { dots, edges: edges.slice(0, 48) };
})();

const FAQ_WAVE_STRANDS = Array.from({ length: 16 }, (_, idx) => {
  const t = idx / 15;
  const spread = (t - 0.5) * 92;
  const phase = Math.sin(t * Math.PI * 1.4) * 26;
  const y0 = 515 + spread * 0.72;
  const y1 = 445 + spread * 0.55 - phase;
  const y2 = 665 + spread * 0.85 + phase * 0.6;
  const y3 = 520 + spread * 0.6 - phase * 0.45;
  const y4 = 470 + spread * 0.75;
  return {
    d: `M -70 ${y0.toFixed(1)} C 210 ${y1.toFixed(1)}, 470 ${y2.toFixed(1)}, 860 ${y3.toFixed(1)} S 1350 ${(y2 - 70).toFixed(1)}, 1660 ${y4.toFixed(1)}`,
    opacity: +(0.18 + Math.sin(t * Math.PI) * 0.58).toFixed(2),
    width: idx === 7 || idx === 8 ? 2.1 : 1.05,
  };
});

const FAQ_SPEECH_BUBBLES = [
  { x: 16, y: 88, w: 46, h: 36, rot: -10, delay: '0s', dur: '6.2s' },
  { x: 64, y: 178, w: 40, h: 32, rot: -6, delay: '-1.8s', dur: '5.5s' },
  { x: 256, y: 196, w: 44, h: 34, rot: 8, delay: '-3.1s', dur: '6.8s' },
  { x: 306, y: 118, w: 38, h: 30, rot: 12, delay: '-0.9s', dur: '5.9s' },
];

interface ModularCubeSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  dx: number;
  dy: number;
  tone: 'cyan' | 'violet' | 'deep';
}

const FOUNDATION_CUBES: ModularCubeSpec[] = [
  // Left architectural cluster — framed cleanly inside the 1600x900 safe viewport
  { x: 42, y: 270, w: 176, h: 184, r: 30, dx: 20, dy: -14, tone: 'violet' },
  { x: 74, y: 382, w: 158, h: 148, r: 28, dx: 24, dy: -18, tone: 'cyan' },
  { x: 78, y: 112, w: 88, h: 86, r: 18, dx: 15, dy: -11, tone: 'cyan' },
  { x: 256, y: 215, w: 68, h: 66, r: 15, dx: 13, dy: -10, tone: 'cyan' },
  { x: 162, y: 540, w: 120, h: 104, r: 20, dx: 13, dy: -9, tone: 'deep' },
  { x: 356, y: 472, w: 64, h: 62, r: 15, dx: 12, dy: -9, tone: 'cyan' },
  // Right architectural cluster
  { x: 1384, y: 112, w: 160, h: 160, r: 28, dx: -18, dy: -14, tone: 'cyan' },
  { x: 1344, y: 326, w: 184, h: 190, r: 32, dx: -20, dy: -16, tone: 'cyan' },
  { x: 1400, y: 372, w: 102, h: 108, r: 22, dx: -14, dy: -10, tone: 'violet' },
  { x: 1198, y: 175, w: 84, h: 82, r: 18, dx: -14, dy: -10, tone: 'cyan' },
  { x: 1128, y: 452, w: 70, h: 68, r: 16, dx: -12, dy: -9, tone: 'violet' },
  { x: 1284, y: 402, w: 64, h: 62, r: 15, dx: -11, dy: -8, tone: 'cyan' },
];

const FOUNDATION_PLINTHS: Array<{ x: number; y: number; w: number; h: number; r: number }> = [
  // Left tiered base platforms
  { x: 36, y: 658, w: 280, h: 26, r: 10 },
  { x: 68, y: 626, w: 230, h: 28, r: 12 },
  // Right 3-tier stacked holographic podium slabs
  { x: 1068, y: 648, w: 488, h: 38, r: 12 },
  { x: 1116, y: 610, w: 422, h: 34, r: 12 },
  { x: 1152, y: 568, w: 220, h: 34, r: 12 },
];

const FOUNDATION_TRACES = [
  'M 72 108 L 72 78 L 410 78 L 450 118 L 620 118',
  'M 120 154 L 315 154 L 352 195 L 540 195',
  'M 192 465 L 430 465 L 478 492 L 730 492',
  'M 192 530 L 380 530 L 468 618 L 685 618',
  'M 1510 110 L 1510 74 L 1220 74 L 1165 128 L 990 128',
  'M 1218 218 L 1030 218 L 980 268 L 875 268',
  'M 1138 490 L 920 490 L 860 492 L 730 492',
  'M 1152 585 L 985 585 L 935 538 L 785 538',
];

const FOUNDATION_NODES: Array<{ cx: number; cy: number; violet?: boolean }> = [
  { cx: 620, cy: 118 },
  { cx: 540, cy: 195 },
  { cx: 730, cy: 492 },
  { cx: 685, cy: 618, violet: true },
  { cx: 352, cy: 195 },
  { cx: 990, cy: 128 },
  { cx: 875, cy: 268 },
  { cx: 860, cy: 492, violet: true },
  { cx: 785, cy: 538 },
  { cx: 1030, cy: 218 },
];

const TECH_TRACES = [
  'M 0 180 L 210 180 L 265 235 L 430 235',
  'M 40 760 L 290 760 L 365 685 L 590 685',
  'M 1600 220 L 1465 220 L 1405 280 L 1220 280',
  'M 1600 740 L 1310 740 L 1235 665 L 1010 665',
  'M 1185 82 L 1340 82 L 1380 122',
  'M 1550 82 L 1420 82 L 1380 122',
];

const PORTFOLIO_SIDE_FRAMES = [
  { x: 18, y: 255, w: 180, h: 250, rx: 22, violet: false },
  { x: 112, y: 315, w: 135, h: 190, rx: 18, violet: true },
  { x: 1355, y: 235, w: 185, h: 260, rx: 22, violet: false },
  { x: 1445, y: 310, w: 145, h: 195, rx: 18, violet: true },
];

const WHY_BADGES: Array<{ x: number; y: number; kind: 'trust' | 'rocket' | 'gem' | 'team' | 'support' | 'chart' }> = [
  { x: 48, y: 390, kind: 'trust' },
  { x: 48, y: 615, kind: 'gem' },
  { x: 1145, y: 112, kind: 'rocket' },
  { x: 1490, y: 128, kind: 'team' },
  { x: 1552, y: 395, kind: 'support' },
  { x: 1552, y: 615, kind: 'chart' },
];

const CAREERS_SKYLINE_TOWERS = [
  { x: 64, w: 46, h: 148 },
  { x: 120, w: 62, h: 196 },
  { x: 192, w: 52, h: 138 },
  { x: 256, w: 44, h: 172 },
  { x: 314, w: 68, h: 225 },
  { x: 412, w: 48, h: 152 },
  { x: 1138, w: 54, h: 165 },
  { x: 1204, w: 68, h: 220 },
  { x: 1284, w: 50, h: 150 },
  { x: 1348, w: 60, h: 198 },
  { x: 1420, w: 52, h: 142 },
  { x: 1484, w: 56, h: 174 },
];

const CAREERS_HORIZON_DOTS = Array.from({ length: 44 }, (_, i) => {
  const angle = Math.PI * (0.14 + (i / 43) * 0.72);
  const rad = 465 + (i % 4) * 34;
  return {
    cx: +(800 - Math.cos(angle) * rad).toFixed(1),
    cy: +(885 - Math.sin(angle) * rad).toFixed(1),
    r: i % 3 === 0 ? 2.4 : 1.5,
  };
});

function CosmicFloorStage({ uid, gridY = 670 }: { uid: string; gridY?: number }) {
  return (
    <g>
      <rect x="0" y={gridY - 50} width="1600" height={950 - gridY} fill={`url(#${uid}-st-floor-light)`} className="dark:hidden" />
      <rect x="0" y={gridY - 50} width="1600" height={950 - gridY} fill={`url(#${uid}-st-floor-dark)`} className="hidden dark:block" />
      <g className="stroke-blue-600/18 dark:stroke-sky-400/20" strokeWidth="1">
        <line x1="0" y1={gridY} x2="1600" y2={gridY} />
        <line x1="0" y1={gridY + 56} x2="1600" y2={gridY + 56} />
        <line x1="0" y1={gridY + 126} x2="1600" y2={gridY + 126} />
        <line x1="280" y1={gridY - 50} x2="30" y2="900" />
        <line x1="570" y1={gridY - 50} x2="400" y2="900" />
        <line x1="800" y1={gridY - 50} x2="800" y2="900" />
        <line x1="1040" y1={gridY - 50} x2="1220" y2="900" />
        <line x1="1320" y1={gridY - 50} x2="1570" y2="900" />
      </g>
    </g>
  );
}

function StageGlyph({ kind, x, y }: { kind: string; x: number; y: number }) {
  const s = 'stroke-blue-700 dark:stroke-cyan-200';
  return (
    <g transform={`translate(${x} ${y})`} fill="none" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      {(kind === 'code') && (
        <path d="M -10 -4 L -16 0 L -10 4 M 10 -4 L 16 0 L 10 4 M 3 -8 L -3 8" className={s} />
      )}
      {kind === 'bulb' && (
        <>
          <path d="M -6 -2 A 8 8 0 1 1 6 -2 C 6 2 4 4 4 6 L -4 6 C -4 4 -6 2 -6 -2 Z" className={s} />
          <line x1="-3" y1="9" x2="3" y2="9" className={s} />
        </>
      )}
      {(kind === 'gear') && (
        <>
          <circle cx="0" cy="0" r="6" className={s} />
          <circle cx="0" cy="0" r="11" strokeDasharray="3.5 3.5" className={s} />
        </>
      )}
      {kind === 'rocket' && (
        <>
          <path d="M 0 -12 C 6 -5 6 3 2 9 L -2 9 C -6 3 -6 -5 0 -12 Z" className={s} />
          <path d="M -5 5 L -9 9 M 5 5 L 9 9" className={s} />
        </>
      )}
      {kind === 'check' && <path d="M -9 1 L -2 7 L 10 -7" className={s} strokeWidth="2.4" />}
      {kind === 'trust' && (
        <path d="M -10 0 L -4 -5 L 2 0 L 10 -5 M -7 4 L 0 8 L 7 4" className={s} />
      )}
      {kind === 'gem' && (
        <polygon points="-9,-3 -5,-9 5,-9 9,-3 0,9" className={s} />
      )}
      {(kind === 'team') && (
        <>
          <circle cx="0" cy="-4" r="3.5" className={s} />
          <circle cx="-7" cy="-2" r="2.6" className={s} />
          <circle cx="7" cy="-2" r="2.6" className={s} />
          <path d="M -9 8 C -8 3 -3 2 0 2 C 3 2 8 3 9 8" className={s} />
        </>
      )}
      {(kind === 'support' || kind === 'cloud') && (
        <path d="M -8 5 L 8 5 A 5 5 0 0 0 6 -4 A 6 6 0 0 0 -6 -3 A 4.5 4.5 0 0 0 -8 5 Z" className={s} />
      )}
      {(kind === 'chart' || kind === 'db') && (
        <path d="M -8 8 L -8 2 M -2 8 L -2 -3 M 4 8 L 4 -7 M 10 8 L 10 -1" className={s} />
      )}
      {kind === 'net' && (
        <>
          <circle cx="0" cy="-7" r="2.5" className={s} />
          <circle cx="-8" cy="6" r="2.5" className={s} />
          <circle cx="8" cy="6" r="2.5" className={s} />
          <path d="M 0 -4 L -6 4 M 0 -4 L 6 4 M -5 6 L 5 6" className={s} />
        </>
      )}
    </g>
  );
}

/**
 * Bespoke multi-layered translucent glassmorphism and SVG vector lighting backdrops
 * crafted per homepage section, supporting both Light & Dark themes with clean center legibility.
 */
export function SectionArtBackdrop({ variant }: SectionArtBackdropProps) {
  const uid = useId().replace(/:/g, '');
  const palette = SECTION_BASE_GRADIENTS[variant];

  const blurId = `${uid}-blur`;

  return (
    <div
      aria-hidden="true"
      data-section-art-backdrop={variant}
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Adaptive Base Gradients */}
      <div
        className="absolute inset-0 opacity-100 dark:opacity-0 transition-opacity duration-300"
        style={{ background: palette.light }}
      />
      <div
        className="absolute inset-0 opacity-0 dark:opacity-100 transition-opacity duration-300"
        style={{ background: palette.dark }}
      />

      {/* Atmospheric Glow Pools */}
      <div
        className="absolute -top-24 -left-20 w-[540px] h-[540px] rounded-full blur-3xl opacity-70 dark:opacity-45"
        style={{ background: palette.auraTop }}
      />
      <div
        className="absolute -bottom-28 right-0 w-[620px] h-[620px] rounded-full blur-3xl opacity-75 dark:opacity-45"
        style={{ background: palette.auraBottom }}
      />
      {/* Warm Champagne-Gold Ambient Wash (Light + Dark) */}
      <div
        className="absolute top-[12%] right-[8%] w-[580px] h-[440px] rounded-full blur-3xl opacity-80 dark:opacity-28"
        style={{
          background:
            'radial-gradient(circle, rgba(251,191,36,0.22) 0%, rgba(245,158,11,0.1) 48%, transparent 74%)',
        }}
      />

      {/* Section-Specific Architectural Glass & Vector Composition */}
      {variant === 'foundations' && (
        <div
          className="
            absolute inset-0
            [--fd-cube-a:#e0f2fe] [--fd-cube-b:#38bdf8] [--fd-cube-c:#f59e0b]
            [--fd-rim-a:#ffffff] [--fd-rim-b:#0284c7] [--fd-rim-c:#d97706]
            dark:[--fd-cube-a:#0a193f] dark:[--fd-cube-b:#1e3a8a] dark:[--fd-cube-c:#78350f]
            dark:[--fd-rim-a:#e0f2fe] dark:[--fd-rim-b:#38bdf8] dark:[--fd-rim-c:#fbbf24]
          "
        >
          {/* 3D Extruded Modular Rounded-Square Glass Architecture + Circuit Traces + Reflective Podium Floor */}
          <svg
            viewBox="0 0 1600 900"
            preserveAspectRatio="xMidYMid meet"
            className="absolute inset-0 w-full h-full"
          >
            <defs>
              <linearGradient id={`${uid}-fd-face`} x1="12%" y1="8%" x2="88%" y2="92%">
                <stop offset="0%" stopColor="var(--fd-cube-a)" stopOpacity="0.48" />
                <stop offset="52%" stopColor="var(--fd-cube-b)" stopOpacity="0.22" />
                <stop offset="100%" stopColor="var(--fd-cube-c)" stopOpacity="0.34" />
              </linearGradient>
              <linearGradient id={`${uid}-fd-side`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.36" />
                <stop offset="50%" stopColor="#1d4ed8" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.42" />
              </linearGradient>
              <linearGradient id={`${uid}-fd-rim-cyan`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--fd-rim-a)" stopOpacity="0.95" />
                <stop offset="48%" stopColor="var(--fd-rim-b)" stopOpacity="0.9" />
                <stop offset="100%" stopColor="var(--fd-rim-c)" stopOpacity="0.82" />
              </linearGradient>
              <linearGradient id={`${uid}-fd-rim-violet`} x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#a855f7" stopOpacity="0.92" />
                <stop offset="52%" stopColor="#38bdf8" stopOpacity="0.86" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.9" />
              </linearGradient>
              <linearGradient id={`${uid}-fd-trace`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.68" />
                <stop offset="55%" stopColor="#6366f1" stopOpacity="0.58" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.1" />
              </linearGradient>
              <linearGradient id={`${uid}-fd-floor-light`} x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#eff6ff" stopOpacity="0" />
                <stop offset="42%" stopColor="#dbeafe" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#c7dcff" stopOpacity="0.86" />
              </linearGradient>
              <linearGradient id={`${uid}-fd-floor-dark`} x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#020512" stopOpacity="0" />
                <stop offset="42%" stopColor="#040c24" stopOpacity="0.74" />
                <stop offset="100%" stopColor="#01030b" stopOpacity="0.95" />
              </linearGradient>
              <radialGradient id={`${uid}-fd-pool-l`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.52" />
                <stop offset="52%" stopColor="#7c3aed" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`${uid}-fd-pool-r`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#a855f7" stopOpacity="0.48" />
                <stop offset="48%" stopColor="#38bdf8" stopOpacity="0.26" />
                <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
              </radialGradient>
              <filter id={blurId} x="-25%" y="-25%" width="150%" height="150%">
                <feGaussianBlur stdDeviation="16" />
              </filter>
            </defs>

            {/* Reflective Perspective Floor Wash & Horizon Glow */}
            <rect x="0" y="610" width="1600" height="290" fill={`url(#${uid}-fd-floor-light)`} className="dark:hidden" />
            <rect x="0" y="610" width="1600" height="290" fill={`url(#${uid}-fd-floor-dark)`} className="hidden dark:block" />
            <ellipse cx="205" cy="732" rx="320" ry="72" fill={`url(#${uid}-fd-pool-l)`} className="opacity-45 dark:opacity-75" />
            <ellipse cx="1375" cy="742" rx="360" ry="76" fill={`url(#${uid}-fd-pool-r)`} className="opacity-45 dark:opacity-75" />

            {/* Subtle Overhead Sweeping Curved Glass Ribbons (Top-Left & Top-Right Corners) */}
            <path
              d="M 120 -10 Q 250 110 430 60"
              fill="none"
              stroke={`url(#${uid}-fd-rim-cyan)`}
              strokeWidth="44"
              strokeOpacity="0.1"
            />
            <path
              d="M 1140 -15 Q 1340 120 1560 40"
              fill="none"
              stroke={`url(#${uid}-fd-rim-cyan)`}
              strokeWidth="48"
              strokeOpacity="0.11"
            />

            {/* Perspective Floor Grid */}
            <g className="stroke-blue-600/18 dark:stroke-sky-400/20" strokeWidth="1">
              <line x1="0" y1="672" x2="1600" y2="672" />
              <line x1="0" y1="730" x2="1600" y2="730" />
              <line x1="0" y1="804" x2="1600" y2="804" />
              <line x1="290" y1="615" x2="40" y2="900" />
              <line x1="590" y1="615" x2="420" y2="900" />
              <line x1="820" y1="615" x2="820" y2="900" />
              <line x1="1060" y1="615" x2="1240" y2="900" />
              <line x1="1330" y1="615" x2="1580" y2="890" />
            </g>

            {/* Angular Modular Circuit Routing Traces & Luminous Nodes */}
            {FOUNDATION_TRACES.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill="none"
                stroke={`url(#${uid}-fd-trace)`}
                strokeWidth={idx % 2 === 0 ? 1.5 : 1.1}
                className="opacity-65 dark:opacity-85"
              />
            ))}
            {FOUNDATION_NODES.map((n, idx) => (
              <g key={idx}>
                <circle
                  cx={n.cx}
                  cy={n.cy}
                  r="10"
                  fill={n.violet ? '#a855f7' : '#38bdf8'}
                  className="opacity-22 dark:opacity-35"
                  filter={`url(#${blurId})`}
                />
                <circle
                  cx={n.cx}
                  cy={n.cy}
                  r="2.6"
                  className={n.violet ? 'fill-purple-500 dark:fill-purple-200' : 'fill-sky-600 dark:fill-cyan-200'}
                />
              </g>
            ))}

            {/* Stepped Glass Base Plinths / Architectural Podium Slabs */}
            {FOUNDATION_PLINTHS.map((p, idx) => (
              <g key={idx}>
                <rect
                  x={p.x}
                  y={p.y}
                  width={p.w}
                  height={p.h}
                  rx={p.r}
                  fill={`url(#${uid}-fd-side)`}
                  stroke={idx >= 2 ? `url(#${uid}-fd-rim-violet)` : `url(#${uid}-fd-rim-cyan)`}
                  strokeWidth="1.8"
                />
                <line
                  x1={p.x + p.r}
                  y1={p.y + 1.5}
                  x2={p.x + p.w - p.r}
                  y2={p.y + 1.5}
                  stroke="#ffffff"
                  strokeOpacity="0.72"
                  strokeWidth="1.6"
                />
              </g>
            ))}

            {/* Downward Glossy Floor Reflection Streaks Under Plinths */}
            <polygon points="68,718 288,718 308,860 52,860" fill={`url(#${uid}-fd-pool-l)`} className="opacity-28 dark:opacity-45" />
            <polygon points="1090,722 1520,722 1546,868 1066,868" fill={`url(#${uid}-fd-pool-r)`} className="opacity-30 dark:opacity-48" />

            {/* Left & Right 3D Extruded Crystal-Glass Modular Cubes */}
            {FOUNDATION_CUBES.map((c, idx) => {
              const rim = c.tone === 'violet' ? `url(#${uid}-fd-rim-violet)` : `url(#${uid}-fd-rim-cyan)`;
              return (
                <g key={idx}>
                  {/* Rear Extruded Glass Depth Frame */}
                  <rect
                    x={c.x + c.dx}
                    y={c.y + c.dy}
                    width={c.w}
                    height={c.h}
                    rx={c.r}
                    fill={`url(#${uid}-fd-side)`}
                    stroke={rim}
                    strokeOpacity={c.tone === 'deep' ? 0.32 : 0.52}
                    strokeWidth="1.4"
                  />
                  {/* Front Crystal Glass Cube Face */}
                  <rect
                    x={c.x}
                    y={c.y}
                    width={c.w}
                    height={c.h}
                    rx={c.r}
                    fill={`url(#${uid}-fd-face)`}
                    stroke={rim}
                    strokeOpacity={c.tone === 'deep' ? 0.45 : 0.92}
                    strokeWidth={c.w >= 170 ? 2.4 : 1.8}
                  />
                  {/* Diagonal Glass Specular Sheen Across Top-Left Corner */}
                  <path
                    d={`M ${c.x + c.r} ${c.y + 5} L ${c.x + c.w - c.r} ${c.y + 5}`}
                    fill="none"
                    stroke="#ffffff"
                    strokeOpacity={c.tone === 'deep' ? 0.35 : 0.72}
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </g>
              );
            })}

            {/* Inner Nested Glow Frame inside Hero Left Cube */}
            <rect
              x="128"
              y="446"
              width="108"
              height="100"
              rx="20"
              fill="none"
              stroke={`url(#${uid}-fd-rim-violet)`}
              strokeOpacity="0.45"
              strokeWidth="1.3"
            />
          </svg>
        </div>
      )}

      {variant === 'technologies' && (
        <div
          className="
            absolute inset-0
            [--st-chip-fill:#dbeafe] [--st-chip-edge:#0284c7] [--st-chip-violet:#d97706]
            dark:[--st-chip-fill:#08163a] dark:[--st-chip-edge:#38bdf8] dark:[--st-chip-violet:#fbbf24]
          "
        >
          {/* Section 5: Tech Stack — Isometric Stepped Microprocessor Podium + Hex < /> Crystal + Flanking Tech Nodes */}
          <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full">
            <defs>
              <linearGradient id={`${uid}-st-floor-light`} x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#eff6ff" stopOpacity="0" />
                <stop offset="45%" stopColor="#dbeafe" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#c7dcff" stopOpacity="0.86" />
              </linearGradient>
              <linearGradient id={`${uid}-st-floor-dark`} x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#020512" stopOpacity="0" />
                <stop offset="45%" stopColor="#040c24" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#01030b" stopOpacity="0.95" />
              </linearGradient>
              <linearGradient id={`${uid}-tc-beam`} x1="50%" y1="100%" x2="50%" y2="0%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.46" />
                <stop offset="55%" stopColor="#6366f1" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`${uid}-tc-rim`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                <stop offset="45%" stopColor="var(--st-chip-edge)" stopOpacity="0.92" />
                <stop offset="100%" stopColor="var(--st-chip-violet)" stopOpacity="0.88" />
              </linearGradient>
              <linearGradient id={`${uid}-tc-fill`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--st-chip-fill)" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.24" />
              </linearGradient>
              <radialGradient id={`${uid}-tc-pool`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.48" />
                <stop offset="52%" stopColor="#7c3aed" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
              </radialGradient>
              <filter id={blurId} x="-25%" y="-25%" width="150%" height="150%">
                <feGaussianBlur stdDeviation="16" />
              </filter>
            </defs>

            <CosmicFloorStage uid={uid} gridY={690} />
            <ellipse cx="1365" cy="765" rx="330" ry="72" fill={`url(#${uid}-tc-pool)`} className="opacity-45 dark:opacity-75" />
            <ellipse cx="235" cy="765" rx="280" ry="62" fill={`url(#${uid}-tc-pool)`} className="opacity-35 dark:opacity-65" />

            {/* Diagonal Neon Tech Circuit Pins */}
            {TECH_TRACES.map((d, i) => (
              <path
                key={i}
                d={d}
                fill="none"
                stroke={`url(#${uid}-tc-rim)`}
                strokeWidth={i % 2 === 0 ? 1.6 : 1.15}
                strokeOpacity="0.65"
              />
            ))}

            {/* Right-Upper Isometric Microprocessor Tiered Chip Podium */}
            <ellipse cx="1415" cy="245" rx="175" ry="40" fill={`url(#${uid}-tc-pool)`} className="opacity-45 dark:opacity-72" />
            <polygon points="1310,228 1520,228 1550,55 1280,55" fill={`url(#${uid}-tc-beam)`} />
            {[
              { dy: 26, rx: 142, ry: 32, w: 2.2 },
              { dy: 13, rx: 114, ry: 25, w: 1.9 },
              { dy: 0, rx: 88, ry: 19, w: 2.3 },
            ].map((tier, idx) => (
              <g key={idx} transform={`translate(1415 ${225 + tier.dy})`}>
                <polygon
                  points={`0,${-tier.ry} ${tier.rx},0 0,${tier.ry} ${-tier.rx},0`}
                  fill={`url(#${uid}-tc-fill)`}
                  stroke={`url(#${uid}-tc-rim)`}
                  strokeWidth={tier.w}
                />
              </g>
            ))}

            {/* Floating Holographic Hexagon < / > Badge Above Right Podium */}
            <g transform="translate(1415 106)">
              <polygon
                points="0,-64 56,-32 56,32 0,64 -56,32 -56,-32"
                fill={`url(#${uid}-tc-fill)`}
                stroke={`url(#${uid}-tc-rim)`}
                strokeWidth="2.8"
                className="drop-shadow-[0_10px_22px_rgba(37,99,235,0.28)] dark:drop-shadow-[0_0_24px_rgba(56,189,248,0.58)]"
              />
              <polygon
                points="0,-52 45,-26 45,26 0,52 -45,26 -45,-26"
                fill="none"
                stroke="#ffffff"
                strokeOpacity="0.55"
                strokeWidth="1.2"
              />
              <StageGlyph kind="code" x={0} y={2} />
            </g>

            {/* Symmetrical Flanking Mini Frosted Glass Tech Chips (Top-Left & Top-Right beside Centered Title) */}
            {[
              { x: 115, y: 120, kind: 'net' },
              { x: 255, y: 205, kind: 'cloud' },
              { x: 1190, y: 185, kind: 'db' },
              { x: 1525, y: 175, kind: 'gear' },
            ].map((chip, idx) => (
              <g key={idx} transform={`translate(${chip.x} ${chip.y})`}>
                <rect
                  x="-32"
                  y="-30"
                  width="64"
                  height="60"
                  rx="14"
                  fill={`url(#${uid}-tc-fill)`}
                  stroke={`url(#${uid}-tc-rim)`}
                  strokeWidth="1.8"
                />
                <StageGlyph kind={chip.kind} x={0} y={1} />
              </g>
            ))}
          </svg>
        </div>
      )}

      {variant === 'lifecycle' && (
        <div
          className="
            absolute inset-0 pointer-events-none overflow-hidden
            [--lc-edge:#0284c7] [--lc-violet:#7c3aed]
            dark:[--lc-edge:#38bdf8] dark:[--lc-violet:#a855f7]
          "
        >
          {/* Seamless Theme-Matched 3D Architectural Scenic Plates (Text-Free & UI-Free) */}
          <img
            src={lifecycleStageLight}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center dark:hidden select-none"
          />
          <img
            src={lifecycleStageDark}
            alt=""
            aria-hidden="true"
            className="hidden dark:block absolute inset-0 w-full h-full object-cover object-center select-none"
          />

          {/* Feather Left Readability Scrim & Seamless Edge Blending Into Neighboring Sections */}
          <div
            className="
              absolute inset-0
              bg-[linear-gradient(90deg,rgba(245,249,255,0.92)_0%,rgba(245,249,255,0.68)_36%,rgba(245,249,255,0.14)_66%,transparent_100%)]
              dark:bg-[linear-gradient(90deg,rgba(2,5,18,0.88)_0%,rgba(2,5,18,0.62)_36%,rgba(2,5,18,0.16)_68%,transparent_100%)]
            "
          />
          <div
            className="
              absolute inset-x-0 top-0 h-20
              bg-gradient-to-b from-[#F5F9FF] to-transparent
              dark:from-[#020512] dark:to-transparent
            "
          />
          <div
            className="
              absolute inset-x-0 bottom-0 h-20
              bg-gradient-to-t from-[#F5F9FF] to-transparent
              dark:from-[#020512] dark:to-transparent
            "
          />

          {/* Live Vector Depth Layer: Ambient Floating Digital Particles & Horizon Glow */}
          <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full">
            {[
              [420, 440], [560, 360], [690, 210], [820, 145], [960, 190],
              [1150, 120], [1340, 185], [1490, 260], [720, 560], [1040, 590],
            ].map(([px, py], i) => (
              <circle
                key={i}
                cx={px}
                cy={py}
                r={i % 3 === 0 ? 2.2 : 1.4}
                style={{ animationDelay: `${(i % 5) * 0.7}s` }}
                className="lc-particle fill-sky-500/45 dark:fill-sky-200/75"
              />
            ))}
          </svg>
        </div>
      )}

      {variant === 'portfolio' && (
        <div
          className="
            absolute inset-0
            [--pf-fill:#dbeafe] [--pf-edge:#0284c7] [--pf-violet:#d97706]
            dark:[--pf-fill:#08163a] dark:[--pf-edge:#38bdf8] dark:[--pf-violet:#fbbf24]
          "
        >
          {/* Section 7: Portfolio Showcase — Concentric Exhibition Stage Rings, Halo Arcs & Side Glass Gallery Frames */}
          <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full">
            <defs>
              <linearGradient id={`${uid}-st-floor-light`} x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#eff6ff" stopOpacity="0" />
                <stop offset="45%" stopColor="#dbeafe" stopOpacity="0.58" />
                <stop offset="100%" stopColor="#c7dcff" stopOpacity="0.88" />
              </linearGradient>
              <linearGradient id={`${uid}-st-floor-dark`} x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#020512" stopOpacity="0" />
                <stop offset="45%" stopColor="#040c24" stopOpacity="0.75" />
                <stop offset="100%" stopColor="#01030b" stopOpacity="0.96" />
              </linearGradient>
              <linearGradient id={`${uid}-pf-arc`} x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="var(--pf-edge)" stopOpacity="0.18" />
                <stop offset="35%" stopColor="var(--pf-edge)" stopOpacity="0.86" />
                <stop offset="72%" stopColor="var(--pf-violet)" stopOpacity="0.82" />
                <stop offset="100%" stopColor="var(--pf-edge)" stopOpacity="0.2" />
              </linearGradient>
              <linearGradient id={`${uid}-pf-glass`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--pf-fill)" stopOpacity="0.58" />
                <stop offset="100%" stopColor="var(--pf-violet)" stopOpacity="0.2" />
              </linearGradient>
              <radialGradient id={`${uid}-pf-pool`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.46" />
                <stop offset="52%" stopColor="#7c3aed" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
              </radialGradient>
              <filter id={blurId} x="-25%" y="-25%" width="150%" height="150%">
                <feGaussianBlur stdDeviation="18" />
              </filter>
            </defs>

            <CosmicFloorStage uid={uid} gridY={705} />
            <ellipse cx="800" cy="778" rx="640" ry="96" fill={`url(#${uid}-pf-pool)`} className="opacity-45 dark:opacity-78" />

            {/* Sweeping Exhibition Orbital Halo Arcs Over Stage */}
            <path
              d="M -60 510 Q 800 55 1660 440"
              fill="none"
              stroke={`url(#${uid}-pf-arc)`}
              strokeWidth="28"
              className="opacity-14 dark:opacity-26"
              filter={`url(#${blurId})`}
            />
            <path d="M -60 510 Q 800 55 1660 440" fill="none" stroke={`url(#${uid}-pf-arc)`} strokeWidth="2.4" opacity="0.72" />
            <path d="M -20 565 Q 810 120 1635 495" fill="none" stroke={`url(#${uid}-pf-arc)`} strokeWidth="1.4" opacity="0.48" />

            {/* Large Concentric Circular Exhibition Stage Rings Underneath Coverflow */}
            {[690, 560, 420].map((rx, i) => (
              <ellipse
                key={i}
                cx="800"
                cy="778"
                rx={rx}
                ry={rx * 0.145}
                fill="none"
                stroke={`url(#${uid}-pf-arc)`}
                strokeWidth={2.5 - i * 0.35}
                opacity={0.78 - i * 0.12}
              />
            ))}

            {/* Top-Right Constellation Dots Hinting Global Delivery */}
            {CAREERS_HORIZON_DOTS.slice(0, 18).map((d, idx) => (
              <circle
                key={idx}
                cx={1180 + (idx % 6) * 58}
                cy={85 + Math.floor(idx / 6) * 42 + Math.sin(idx) * 14}
                r={d.r}
                className="fill-blue-600/45 dark:fill-sky-300/65"
              />
            ))}

            {/* Asymmetric Side Frosted Glass Exhibition Gallery Frames */}
            {PORTFOLIO_SIDE_FRAMES.map((f, idx) => (
              <g key={idx}>
                <rect
                  x={f.x}
                  y={f.y}
                  width={f.w}
                  height={f.h}
                  rx={f.rx}
                  fill={`url(#${uid}-pf-glass)`}
                  stroke={`url(#${uid}-pf-arc)`}
                  strokeWidth={f.violet ? 1.8 : 2.2}
                />
                <line
                  x1={f.x + 18}
                  y1={f.y + 22}
                  x2={f.x + f.w - 36}
                  y2={f.y + 22}
                  stroke="#ffffff"
                  strokeOpacity="0.65"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </g>
            ))}
          </svg>
        </div>
      )}

      {variant === 'why' && (
        <div
          className="
            absolute inset-0
            [--wy-fill:#dbeafe] [--wy-edge:#0284c7] [--wy-violet:#d97706]
            dark:[--wy-fill:#08163a] dark:[--wy-edge:#38bdf8] dark:[--wy-violet:#fbbf24]
          "
        >
          {/* Section 8: Why Choose RVITians? — Holographic Trust Shield + Checkmark Over Concentric Pedestal & Value Badges */}
          <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full">
            <defs>
              <linearGradient id={`${uid}-st-floor-light`} x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#eff6ff" stopOpacity="0" />
                <stop offset="45%" stopColor="#dbeafe" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#c7dcff" stopOpacity="0.86" />
              </linearGradient>
              <linearGradient id={`${uid}-st-floor-dark`} x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#020512" stopOpacity="0" />
                <stop offset="45%" stopColor="#040c24" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#01030b" stopOpacity="0.95" />
              </linearGradient>
              <linearGradient id={`${uid}-wy-rim`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                <stop offset="45%" stopColor="var(--wy-edge)" stopOpacity="0.92" />
                <stop offset="100%" stopColor="var(--wy-violet)" stopOpacity="0.88" />
              </linearGradient>
              <linearGradient id={`${uid}-wy-fill`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--wy-fill)" stopOpacity="0.65" />
                <stop offset="100%" stopColor="var(--wy-violet)" stopOpacity="0.26" />
              </linearGradient>
              <radialGradient id={`${uid}-wy-pool`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.5" />
                <stop offset="52%" stopColor="#7c3aed" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
              </radialGradient>
              <filter id={blurId} x="-25%" y="-25%" width="150%" height="150%">
                <feGaussianBlur stdDeviation="16" />
              </filter>
            </defs>

            <CosmicFloorStage uid={uid} gridY={690} />

            {/* Lower-Left Curved Trust Aurora Stream & Center Floor Ring */}
            <path
              d="M -60 725 C 240 605, 510 795, 880 735 C 1180 685, 1420 755, 1650 695"
              fill="none"
              stroke={`url(#${uid}-wy-rim)`}
              strokeWidth="26"
              className="opacity-14 dark:opacity-28"
              filter={`url(#${blurId})`}
            />
            <path
              d="M -60 725 C 240 605, 510 795, 880 735 C 1180 685, 1420 755, 1650 695"
              fill="none"
              stroke={`url(#${uid}-wy-rim)`}
              strokeWidth="2.4"
              opacity="0.72"
            />

            {/* Right-Upper Holographic Trust Shield Emblem + Concentric Base Stage (Cleanly Above Action Link) */}
            <g transform="translate(1310 120) scale(0.74)">
              <ellipse cx="0" cy="112" rx="180" ry="38" fill={`url(#${uid}-wy-pool)`} className="opacity-50 dark:opacity-78" />
              <ellipse cx="0" cy="112" rx="145" ry="26" fill="none" stroke={`url(#${uid}-wy-rim)`} strokeWidth="2.2" />
              <ellipse cx="0" cy="110" rx="108" ry="18" fill="none" className="stroke-sky-600/70 dark:stroke-cyan-300/85" strokeWidth="1.8" />
              {/* Sweeping Orbit Around Shield */}
              <ellipse
                cx="0"
                cy="18"
                rx="132"
                ry="38"
                transform="rotate(-14)"
                fill="none"
                stroke={`url(#${uid}-wy-rim)`}
                strokeWidth="1.7"
                opacity="0.75"
              />
              {/* 3D Glass Shield Crest with Checkmark */}
              <path
                d="M 0 -78 L 64 -52 L 64 12 C 64 56 36 86 0 100 C -36 86 -64 56 -64 12 L -64 -52 Z"
                fill={`url(#${uid}-wy-fill)`}
                stroke={`url(#${uid}-wy-rim)`}
                strokeWidth="2.8"
                className="drop-shadow-[0_12px_24px_rgba(37,99,235,0.28)] dark:drop-shadow-[0_0_26px_rgba(56,189,248,0.55)]"
              />
              <path
                d="M 0 -64 L 50 -44 L 50 10 C 50 45 27 70 0 82 C -27 70 -50 45 -50 10 L -50 -44 Z"
                fill="none"
                stroke="#ffffff"
                strokeOpacity="0.58"
                strokeWidth="1.4"
              />
              <path
                d="M -22 10 L -6 26 L 26 -10"
                fill="none"
                className="stroke-blue-700 dark:stroke-cyan-100"
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* 6 Floating Glass Advantage Value Badges Across Side Gutters */}
            {WHY_BADGES.map((b, idx) => (
              <g key={idx} transform={`translate(${b.x} ${b.y})`}>
                <rect
                  x="-30"
                  y="-28"
                  width="60"
                  height="56"
                  rx="14"
                  fill={`url(#${uid}-wy-fill)`}
                  stroke={`url(#${uid}-wy-rim)`}
                  strokeWidth="1.8"
                />
                <StageGlyph kind={b.kind} x={0} y={1} />
              </g>
            ))}
          </svg>
        </div>
      )}

      {variant === 'careers' && (
        <div
          className="
            absolute inset-0 pointer-events-none overflow-hidden
            [--cr-glass-a:rgba(255,251,235,0.68)] [--cr-glass-b:rgba(253,230,138,0.24)]
            [--cr-rim:#d97706] [--cr-cyan:#0284c7] [--cr-violet:#d97706] [--cr-globe:#1d4ed8]
            dark:[--cr-glass-a:rgba(46,32,12,0.42)] dark:[--cr-glass-b:rgba(217,119,6,0.14)]
            dark:[--cr-rim:#fbbf24] dark:[--cr-cyan:#38bdf8] dark:[--cr-violet:#fbbf24] dark:[--cr-globe:#2563eb]
          "
        >
          {/* Pure Vector Recreation: Dotted Orbital Globe + Horizon Podium + Layered Glass Corner Plates */}
          <svg
            viewBox="0 0 1600 900"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 w-full h-full"
          >
            <defs>
              <radialGradient id={`${uid}-cr-sphere`} cx="36%" cy="28%" r="70%">
                <stop offset="0%" stopColor="var(--cr-cyan)" stopOpacity="0.28" />
                <stop offset="55%" stopColor="var(--cr-globe)" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#020512" stopOpacity="0" />
              </radialGradient>
              <linearGradient id={`${uid}-cr-globe-rim`} x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.95" />
                <stop offset="52%" stopColor="var(--cr-cyan)" stopOpacity="0.68" />
                <stop offset="100%" stopColor="var(--cr-violet)" stopOpacity="0.28" />
              </linearGradient>
              <linearGradient id={`${uid}-cr-orbit`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--cr-cyan)" stopOpacity="0.08" />
                <stop offset="48%" stopColor="#7dd3fc" stopOpacity="0.88" />
                <stop offset="100%" stopColor="var(--cr-violet)" stopOpacity="0.62" />
              </linearGradient>
              <linearGradient id={`${uid}-cr-glass`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--cr-glass-a)" />
                <stop offset="100%" stopColor="var(--cr-glass-b)" />
              </linearGradient>
              <linearGradient id={`${uid}-cr-horizon`} x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="var(--cr-violet)" stopOpacity="0.35" />
                <stop offset="16%" stopColor="var(--cr-violet)" stopOpacity="0.82" />
                <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.98" />
                <stop offset="84%" stopColor="var(--cr-cyan)" stopOpacity="0.72" />
                <stop offset="100%" stopColor="var(--cr-cyan)" stopOpacity="0.18" />
              </linearGradient>
              <radialGradient id={`${uid}-cr-podium-glow`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.55" />
                <stop offset="45%" stopColor="#2563eb" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`${uid}-cr-left-bloom`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#a855f7" stopOpacity="0.48" />
                <stop offset="60%" stopColor="#6366f1" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
              </radialGradient>
              <linearGradient id={`${uid}-cr-streak-c`} x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="var(--cr-cyan)" stopOpacity="0.58" />
                <stop offset="100%" stopColor="var(--cr-cyan)" stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`${uid}-cr-streak-v`} x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="var(--cr-violet)" stopOpacity="0.58" />
                <stop offset="100%" stopColor="var(--cr-violet)" stopOpacity="0" />
              </linearGradient>
              <radialGradient id={`${uid}-cr-node-cyan`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.82" />
                <stop offset="42%" stopColor="#38bdf8" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`${uid}-cr-node-violet`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#a855f7" stopOpacity="0.82" />
                <stop offset="42%" stopColor="#a855f7" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
              </radialGradient>
              <filter id={blurId} filterUnits="userSpaceOnUse" x="-120" y="-120" width="1840" height="1140">
                <feGaussianBlur stdDeviation="14" />
              </filter>
            </defs>

            {/* Upper-Right Dotted 3D Earth Globe */}
            <circle cx={CAREERS_GLOBE_CENTER.cx} cy={CAREERS_GLOBE_CENTER.cy} r={CAREERS_GLOBE_CENTER.r} fill={`url(#${uid}-cr-sphere)`} />
            <circle
              cx={CAREERS_GLOBE_CENTER.cx}
              cy={CAREERS_GLOBE_CENTER.cy}
              r={CAREERS_GLOBE_CENTER.r}
              fill="none"
              stroke={`url(#${uid}-cr-globe-rim)`}
              strokeWidth="6"
              className="opacity-28 dark:opacity-55"
              filter={`url(#${blurId})`}
            />
            <circle
              cx={CAREERS_GLOBE_CENTER.cx}
              cy={CAREERS_GLOBE_CENTER.cy}
              r={CAREERS_GLOBE_CENTER.r}
              fill="none"
              stroke={`url(#${uid}-cr-globe-rim)`}
              strokeWidth="2"
              className="opacity-70 dark:opacity-90"
            />

            {/* Dotted Continents Matrix */}
            {CAREERS_GLOBE_DOTS.map((d, idx) => (
              <circle
                key={idx}
                cx={d.x}
                cy={d.y}
                r={d.r}
                opacity={d.opacity}
                className="fill-blue-600 dark:fill-sky-300"
              />
            ))}

            {/* 3 Sweeping Elliptical Orbital Rings + Glowing Satellite Nodes */}
            <g fill="none" stroke={`url(#${uid}-cr-orbit)`}>
              <ellipse
                cx="1190"
                cy="395"
                rx="480"
                ry="165"
                transform="rotate(-14 1190 395)"
                strokeWidth="1.5"
                className="opacity-70 dark:opacity-85"
              />
              <ellipse
                cx="1215"
                cy="425"
                rx="430"
                ry="135"
                transform="rotate(12 1215 425)"
                strokeWidth="1.4"
                className="opacity-65 dark:opacity-80"
              />
              <ellipse
                cx="1275"
                cy="365"
                rx="380"
                ry="118"
                transform="rotate(-28 1275 365)"
                strokeWidth="1.2"
                className="opacity-50 dark:opacity-68"
              />
            </g>

            {/* Bright Orbital Satellite Nodes */}
            {[
              { cx: 932, cy: 268, r: 4.2, violet: false },
              { cx: 846, cy: 482, r: 3.6, violet: true },
              { cx: 1384, cy: 294, r: 4.8, violet: false },
              { cx: 1488, cy: 196, r: 3.8, violet: false },
              { cx: 1418, cy: 562, r: 4.2, violet: false },
              { cx: 1588, cy: 446, r: 3.8, violet: true },
            ].map((node, idx) => (
              <g key={idx}>
                <circle
                  cx={node.cx}
                  cy={node.cy}
                  r="26"
                  fill={node.violet ? `url(#${uid}-cr-node-violet)` : `url(#${uid}-cr-node-cyan)`}
                  className="opacity-45 dark:opacity-85"
                />
                <circle
                  cx={node.cx}
                  cy={node.cy}
                  r={node.r}
                  className={node.violet ? 'fill-purple-500 dark:fill-purple-200' : 'fill-sky-600 dark:fill-cyan-100'}
                />
              </g>
            ))}

            {/* Rising Vertical Data Beams & Floating Horizon Bokeh */}
            {CAREERS_RISING_STREAKS.map((s, idx) => (
              <line
                key={idx}
                x1={s.x}
                y1={s.y}
                x2={s.x}
                y2={s.y - s.h}
                stroke={s.violet ? `url(#${uid}-cr-streak-v)` : `url(#${uid}-cr-streak-c)`}
                strokeWidth="1.4"
                className="opacity-45 dark:opacity-75"
              />
            ))}
            {[
              [112, 678], [186, 610], [238, 692], [326, 650], [452, 684], [1072, 668], [1165, 624],
            ].map(([bx, by], idx) => (
              <circle key={idx} cx={bx} cy={by} r="2.2" className="fill-sky-500/60 dark:fill-cyan-300/75" />
            ))}

            {/* Curved Luminous Horizon Stage + Concentric Floor Rings */}
            <ellipse cx="775" cy="708" rx="220" ry="38" fill={`url(#${uid}-cr-podium-glow)`} className="opacity-55 dark:opacity-95" />
            <ellipse cx="180" cy="738" rx="165" ry="32" fill={`url(#${uid}-cr-left-bloom)`} className="opacity-45 dark:opacity-85" />

            <path
              d="M -20 778 Q 800 662 1620 778"
              fill="none"
              stroke={`url(#${uid}-cr-horizon)`}
              strokeWidth="6"
              className="opacity-35 dark:opacity-70"
              filter={`url(#${blurId})`}
            />
            <path
              d="M -20 778 Q 800 662 1620 778"
              fill="none"
              stroke={`url(#${uid}-cr-horizon)`}
              strokeWidth="2.2"
              className="opacity-75 dark:opacity-95"
            />
            <g fill="none" stroke="var(--cr-cyan)">
              <ellipse cx="800" cy="818" rx="560" ry="74" strokeWidth="1.2" className="opacity-22 dark:opacity-34" />
              <ellipse cx="800" cy="818" rx="400" ry="52" strokeWidth="1.3" className="opacity-28 dark:opacity-44" />
              <ellipse cx="800" cy="818" rx="240" ry="30" strokeWidth="1.5" className="opacity-35 dark:opacity-55" />
            </g>

            {/* Top-Left Layered Chamfered Glass Plates + Edge Flare */}
            <g>
              <path
                d="M -20 -20 L 490 -20 L 420 58 Q 406 72 384 72 L 180 72 L 118 142 Q 104 156 82 156 L -20 156 Z"
                fill={`url(#${uid}-cr-glass)`}
                stroke="var(--cr-rim)"
                strokeOpacity="0.48"
                strokeWidth="1.4"
              />
              <path
                d="M -20 -20 L 340 -20 L 250 76 Q 236 90 214 90 L 140 90 L 62 178 Q 48 192 26 192 L -20 192 Z"
                fill={`url(#${uid}-cr-glass)`}
                stroke="var(--cr-rim)"
                strokeOpacity="0.62"
                strokeWidth="1.6"
              />
              <circle cx="14" cy="192" r="42" fill={`url(#${uid}-cr-node-cyan)`} className="opacity-40 dark:opacity-90" />
            </g>

            {/* Bottom-Left Subtle Stepped Corner Glass Accent */}
            <path
              d="M -20 688 L 46 688 Q 66 688 80 704 L 185 820 L 265 920 L -20 920 Z"
              fill={`url(#${uid}-cr-glass)`}
              stroke="var(--cr-violet)"
              strokeOpacity="0.42"
              strokeWidth="1.4"
            />

            {/* Bottom-Right Stacked Angled Glass Podium Wedges */}
            <g>
              <path
                d="M 1210 920 L 1320 792 Q 1334 776 1356 776 L 1445 776 L 1516 696 Q 1530 680 1552 680 L 1620 680 L 1620 920 Z"
                fill={`url(#${uid}-cr-glass)`}
                stroke="var(--cr-rim)"
                strokeOpacity="0.52"
                strokeWidth="1.5"
              />
              <path
                d="M 1295 920 L 1388 812 Q 1402 796 1424 796 L 1485 796 L 1550 722 Q 1564 706 1586 706 L 1620 706 L 1620 920 Z"
                fill={`url(#${uid}-cr-glass)`}
                stroke="var(--cr-rim)"
                strokeOpacity="0.68"
                strokeWidth="1.6"
              />
              <path
                d="M 1382 920 L 1468 820 Q 1482 804 1504 804 L 1620 804 L 1620 920 Z"
                fill={`url(#${uid}-cr-glass)`}
                stroke="#7dd3fc"
                strokeOpacity="0.58"
                strokeWidth="1.4"
              />
            </g>
          </svg>
        </div>
      )}

      {variant === 'faq' && (
        <div
          className="
            absolute inset-0
            [--faq-wave-a:#0284c7] [--faq-wave-b:#2563eb] [--faq-wave-c:#d97706] [--faq-wave-d:#0ea5e9]
            [--faq-wave2-a:#2563eb] [--faq-wave2-b:#f59e0b] [--faq-wave2-c:#0284c7]
            [--faq-beam-0:#38bdf8] [--faq-beam-1:#2563eb] [--faq-beam-2:#d97706]
            [--faq-q-core:#dbeafe] [--faq-q-mid:#38bdf8] [--faq-q-deep:#1d4ed8] [--faq-q-violet:#d97706]
            dark:[--faq-wave-a:#0ea5e9] dark:[--faq-wave-b:#38bdf8] dark:[--faq-wave-c:#fbbf24] dark:[--faq-wave-d:#38bdf8]
            dark:[--faq-wave2-a:#60a5fa] dark:[--faq-wave2-b:#fbbf24] dark:[--faq-wave2-c:#38bdf8]
            dark:[--faq-beam-0:#38bdf8] dark:[--faq-beam-1:#3b82f6] dark:[--faq-beam-2:#fbbf24]
            dark:[--faq-q-core:#081638] dark:[--faq-q-mid:#38bdf8] dark:[--faq-q-deep:#2563eb] dark:[--faq-q-violet:#fbbf24]
          "
        >
          {/* Panoramic Dotted Constellation Globe + Multi-Strand Silk Energy Waves + Perspective Floor */}
          <svg
            viewBox="0 0 1600 900"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 w-full h-full"
          >
            <defs>
              <radialGradient id={`${uid}-faq-globe-light`} cx="45%" cy="42%" r="54%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.28" />
                <stop offset="56%" stopColor="#3b82f6" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#eff6ff" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`${uid}-faq-globe-dark`} cx="45%" cy="42%" r="54%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.42" />
                <stop offset="56%" stopColor="#1d4ed8" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#020512" stopOpacity="0" />
              </radialGradient>
              <linearGradient id={`${uid}-faq-wave1`} x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="var(--faq-wave-a)" stopOpacity="0.15" />
                <stop offset="28%" stopColor="var(--faq-wave-b)" stopOpacity="0.9" />
                <stop offset="60%" stopColor="#6366f1" stopOpacity="0.86" />
                <stop offset="86%" stopColor="var(--faq-wave-c)" stopOpacity="0.82" />
                <stop offset="100%" stopColor="var(--faq-wave-d)" stopOpacity="0.16" />
              </linearGradient>
              <linearGradient id={`${uid}-faq-wave2`} x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="var(--faq-wave2-a)" stopOpacity="0.06" />
                <stop offset="35%" stopColor="var(--faq-wave2-a)" stopOpacity="0.72" />
                <stop offset="72%" stopColor="var(--faq-wave2-b)" stopOpacity="0.78" />
                <stop offset="100%" stopColor="var(--faq-wave2-c)" stopOpacity="0.24" />
              </linearGradient>
              <linearGradient id={`${uid}-faq-floorwash-light`} x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#eff6ff" stopOpacity="0" />
                <stop offset="40%" stopColor="#dbeafe" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#c7dcff" stopOpacity="0.82" />
              </linearGradient>
              <linearGradient id={`${uid}-faq-floorwash-dark`} x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#020512" stopOpacity="0" />
                <stop offset="45%" stopColor="#040b24" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#01030b" stopOpacity="0.94" />
              </linearGradient>
              <radialGradient id={`${uid}-faq-pool-cyan`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
                <stop offset="55%" stopColor="#2563eb" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`${uid}-faq-pool-violet`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#a855f7" stopOpacity="0.38" />
                <stop offset="55%" stopColor="#6366f1" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
              </radialGradient>
              <filter id={blurId} x="-25%" y="-25%" width="150%" height="150%">
                <feGaussianBlur stdDeviation="18" />
              </filter>
            </defs>

            {/* Left Dotted Constellation World Globe */}
            <circle
              cx={FAQ_GLOBE_CENTER.cx}
              cy={FAQ_GLOBE_CENTER.cy}
              r="305"
              fill={`url(#${uid}-faq-globe-light)`}
              className="dark:hidden"
            />
            <circle
              cx={FAQ_GLOBE_CENTER.cx}
              cy={FAQ_GLOBE_CENTER.cy}
              r="305"
              fill={`url(#${uid}-faq-globe-dark)`}
              className="hidden dark:block"
            />
            <g>
              {/* Luminous outer rim & wireframe latitude/longitude arcs */}
              <circle
                cx={FAQ_GLOBE_CENTER.cx}
                cy={FAQ_GLOBE_CENTER.cy}
                r={FAQ_GLOBE_CENTER.r}
                fill="none"
                className="stroke-sky-500/40 dark:stroke-sky-400/45"
                strokeWidth="2.4"
              />
              <circle
                cx={FAQ_GLOBE_CENTER.cx}
                cy={FAQ_GLOBE_CENTER.cy}
                r={FAQ_GLOBE_CENTER.r - 1}
                fill="none"
                className="stroke-blue-600/20 dark:stroke-cyan-300/35"
                strokeWidth="6"
                filter={`url(#${blurId})`}
              />
              <ellipse
                cx={FAQ_GLOBE_CENTER.cx}
                cy={FAQ_GLOBE_CENTER.cy}
                rx={FAQ_GLOBE_CENTER.r}
                ry="80"
                fill="none"
                className="stroke-blue-600/20 dark:stroke-sky-400/20"
                strokeWidth="0.9"
              />
              <ellipse
                cx={FAQ_GLOBE_CENTER.cx}
                cy={FAQ_GLOBE_CENTER.cy}
                rx={FAQ_GLOBE_CENTER.r}
                ry="158"
                fill="none"
                className="stroke-blue-600/16 dark:stroke-sky-400/15"
                strokeWidth="0.9"
              />
              <ellipse
                cx={FAQ_GLOBE_CENTER.cx}
                cy={FAQ_GLOBE_CENTER.cy}
                rx="96"
                ry={FAQ_GLOBE_CENTER.r}
                fill="none"
                className="stroke-blue-600/18 dark:stroke-sky-400/18"
                strokeWidth="0.9"
              />
              <ellipse
                cx={FAQ_GLOBE_CENTER.cx}
                cy={FAQ_GLOBE_CENTER.cy}
                rx="178"
                ry={FAQ_GLOBE_CENTER.r}
                fill="none"
                className="stroke-blue-600/14 dark:stroke-sky-400/14"
                strokeWidth="0.9"
              />

              {/* Constellation Mesh Network Edges */}
              <g className="stroke-blue-600/25 dark:stroke-sky-300/28" strokeWidth="0.85">
                {FAQ_GLOBE_EDGES.map((e, i) => (
                  <line key={i} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} />
                ))}
              </g>

              {/* Dense Halftone Landmass Constellation Dots */}
              {FAQ_GLOBE_DOTS.map((d, i) => (
                <circle
                  key={i}
                  cx={d.x}
                  cy={d.y}
                  r={d.size}
                  className={
                    d.bright
                      ? 'fill-sky-600 dark:fill-cyan-200'
                      : 'fill-blue-600/65 dark:fill-sky-300/75'
                  }
                />
              ))}
            </g>

            {/* Sweeping Orbital Rings Around Left Globe */}
            <ellipse
              cx="245"
              cy="325"
              rx="320"
              ry="84"
              transform="rotate(-17 245 325)"
              fill="none"
              stroke={`url(#${uid}-faq-wave1)`}
              strokeWidth="2.2"
              className="opacity-70 dark:opacity-90"
            />
            <ellipse
              cx="235"
              cy="335"
              rx="288"
              ry="68"
              transform="rotate(14 235 335)"
              fill="none"
              stroke={`url(#${uid}-faq-wave2)`}
              strokeWidth="1.4"
              className="opacity-45 dark:opacity-60"
            />

            {/* Glossy Reflective Perspective Floor Base */}
            <rect
              x="0"
              y="620"
              width="1600"
              height="280"
              fill={`url(#${uid}-faq-floorwash-light)`}
              className="dark:hidden"
            />
            <rect
              x="0"
              y="620"
              width="1600"
              height="280"
              fill={`url(#${uid}-faq-floorwash-dark)`}
              className="hidden dark:block"
            />
            <ellipse cx="420" cy="770" rx="280" ry="62" fill={`url(#${uid}-faq-pool-cyan)`} className="opacity-40 dark:opacity-65" />
            <ellipse cx="960" cy="795" rx="340" ry="68" fill={`url(#${uid}-faq-pool-violet)`} className="opacity-35 dark:opacity-60" />

            {/* Perspective Floor Reflection Grid */}
            <g className="stroke-blue-600/18 dark:stroke-sky-400/20" strokeWidth="1">
              <line x1="0" y1="690" x2="1600" y2="690" />
              <line x1="0" y1="742" x2="1600" y2="742" />
              <line x1="0" y1="812" x2="1600" y2="812" />
              <line x1="280" y1="640" x2="40" y2="900" />
              <line x1="580" y1="640" x2="410" y2="900" />
              <line x1="860" y1="640" x2="860" y2="900" />
              <line x1="1140" y1="640" x2="1320" y2="900" />
              <line x1="1400" y1="640" x2="1620" y2="860" />
            </g>

            {/* Luminous Multi-Strand Silk Energy Wave Ribbons */}
            <path
              d="M -70 520 C 210 445, 470 670, 860 525 S 1350 600, 1660 470"
              fill="none"
              stroke={`url(#${uid}-faq-wave1)`}
              strokeWidth="42"
              className="opacity-22 dark:opacity-36"
              filter={`url(#${blurId})`}
            />
            <path
              d="M -70 540 C 220 475, 480 695, 880 548 S 1380 615, 1660 495"
              fill="none"
              stroke={`url(#${uid}-faq-wave2)`}
              strokeWidth="22"
              className="opacity-20 dark:opacity-32"
              filter={`url(#${blurId})`}
            />
            {FAQ_WAVE_STRANDS.map((strand, idx) => (
              <path
                key={idx}
                d={strand.d}
                fill="none"
                stroke={idx % 2 === 0 ? `url(#${uid}-faq-wave1)` : `url(#${uid}-faq-wave2)`}
                strokeWidth={strand.width}
                strokeOpacity={strand.opacity}
              />
            ))}

            {/* Subtle Sky Sparkles / Star Specks */}
            {[
              [420, 110], [560, 175], [760, 92], [980, 138], [1160, 108], [1340, 145],
              [640, 275], [1080, 238], [1280, 265], [820, 195], [150, 95], [385, 62],
            ].map(([sx, sy], idx) => (
              <circle
                key={idx}
                cx={sx}
                cy={sy}
                r={idx % 3 === 0 ? 2.1 : 1.3}
                className="fill-blue-600/50 dark:fill-sky-100/80"
              />
            ))}
          </svg>

          {/* Right-Side Unified 3D Holographic "?" + Tiered Pedestal + 4 Speech Bubbles (Above Follow Us) */}
          <div
            className="
              hidden lg:block
              absolute right-[0.5%] xl:right-[1.5%] bottom-[17%]
              w-[215px] xl:w-[270px] h-[300px] xl:h-[365px]
            "
          >
            {/* Soft Ambient Cyan-Violet Stage Glow */}
            <div
              className="
                absolute inset-x-3 top-6 bottom-8 rounded-full blur-2xl
                bg-[radial-gradient(circle,rgba(56,189,248,0.36)_0%,rgba(99,102,241,0.2)_55%,transparent_78%)]
                dark:bg-[radial-gradient(circle,rgba(56,189,248,0.5)_0%,rgba(139,92,246,0.32)_55%,transparent_78%)]
              "
            />

            <svg
              viewBox="0 0 360 440"
              className="w-full h-full overflow-visible"
            >
              <defs>
                <linearGradient id={`${uid}-ped-wall`} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#0284c7" stopOpacity="0.88" />
                  <stop offset="28%" stopColor="#0f172a" stopOpacity="0.92" />
                  <stop offset="52%" stopColor="#38bdf8" stopOpacity="0.72" />
                  <stop offset="78%" stopColor="#31105f" stopOpacity="0.92" />
                  <stop offset="100%" stopColor="#a855f7" stopOpacity="0.88" />
                </linearGradient>
                <linearGradient id={`${uid}-ped-top`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.58" />
                  <stop offset="50%" stopColor="#1e3a8a" stopOpacity="0.82" />
                  <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.62" />
                </linearGradient>
                <linearGradient id={`${uid}-ped-beam`} x1="50%" y1="100%" x2="50%" y2="0%">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.62" />
                  <stop offset="48%" stopColor="#6366f1" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
                </linearGradient>
                <linearGradient id={`${uid}-ped-reflect`} x1="50%" y1="0%" x2="50%" y2="100%">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.55" />
                  <stop offset="50%" stopColor="#8b5cf6" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                </linearGradient>
                <linearGradient id={`${uid}-q-crystal`} x1="15%" y1="8%" x2="88%" y2="92%">
                  <stop offset="0%" stopColor="var(--faq-q-core)" stopOpacity="0.84" />
                  <stop offset="45%" stopColor="var(--faq-q-mid)" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="var(--faq-q-violet)" stopOpacity="0.48" />
                </linearGradient>
                <linearGradient id={`${uid}-q-rim`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
                  <stop offset="42%" stopColor="#38bdf8" stopOpacity="0.95" />
                  <stop offset="76%" stopColor="#818cf8" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#c084fc" stopOpacity="0.92" />
                </linearGradient>
                <radialGradient id={`${uid}-q-orb`} cx="36%" cy="30%" r="68%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                  <stop offset="32%" stopColor="#7dd3fc" stopOpacity="0.72" />
                  <stop offset="74%" stopColor="#1e3a8a" stopOpacity="0.82" />
                  <stop offset="100%" stopColor="#a855f7" stopOpacity="0.88" />
                </radialGradient>
              </defs>

              {/* Floor Specular Downward Reflection + Pedestal Base Halo */}
              <ellipse cx="180" cy="364" rx="158" ry="30" fill={`url(#${uid}-faq-pool-cyan)`} opacity="0.65" />
              <polygon points="122,366 238,366 254,438 106,438" fill={`url(#${uid}-ped-reflect)`} />

              {/* Outer Floor Luminous Concentric Pedestal Rings */}
              <ellipse cx="180" cy="360" rx="154" ry="26" fill="none" stroke={`url(#${uid}-faq-wave1)`} strokeWidth="2.4" opacity="0.85" />
              <ellipse cx="180" cy="358" rx="126" ry="21" fill="none" className="stroke-sky-500/75 dark:stroke-cyan-300/85" strokeWidth="2" />

              {/* 3D Layered Metallic/Glass Pedestal Cylinder */}
              <path
                d="M 76 340 L 76 354 A 104 17 0 0 0 284 354 L 284 340 Z"
                fill={`url(#${uid}-ped-wall)`}
                stroke="#7dd3fc"
                strokeOpacity="0.45"
                strokeWidth="1.2"
              />
              <ellipse cx="180" cy="340" rx="104" ry="17" fill={`url(#${uid}-ped-top)`} stroke="#7dd3fc" strokeWidth="1.8" strokeOpacity="0.85" />
              <ellipse cx="180" cy="336" rx="82" ry="13" fill="none" stroke="#ffffff" strokeOpacity="0.72" strokeWidth="1.4" />

              {/* Vertical Upward Holographic Beam & Light Rays Behind "?" */}
              <polygon points="106,336 254,336 286,185 74,185" fill={`url(#${uid}-ped-beam)`} />
              <g className="stroke-cyan-500/45 dark:stroke-cyan-300/55" strokeWidth="1.4">
                <line x1="138" y1="336" x2="138" y2="232" />
                <line x1="162" y1="338" x2="162" y2="215" />
                <line x1="180" y1="340" x2="180" y2="205" strokeWidth="2.2" />
                <line x1="198" y1="338" x2="198" y2="218" />
                <line x1="222" y1="336" x2="222" y2="236" />
              </g>
              <ellipse cx="180" cy="336" rx="22" ry="6" fill="#e0f2fe" opacity="0.88" />

              {/* Sweeping Back Half of Orbital Halo Ring */}
              <path
                d="M 28 248 A 154 44 -10 0 1 332 195"
                fill="none"
                stroke={`url(#${uid}-faq-wave1)`}
                strokeWidth="2.6"
                opacity="0.72"
              />

              {/* Floating Crystal-Glass 3D "?" + 4 Tilted Speech Bubbles */}
              <g
                className="glass-float"
                style={
                  {
                    '--gf-x': '3px',
                    '--gf-y': '-10px',
                    '--gf-rot': '1.6deg',
                    '--gf-dur': '7.2s',
                  } as React.CSSProperties
                }
              >
                {/* 4 Tilted Translucent "?" Speech-Bubble Badges */}
                {FAQ_SPEECH_BUBBLES.map((b, bi) => (
                  <g key={bi} transform={`translate(${b.x} ${b.y}) rotate(${b.rot})`}>
                    <rect
                      x="0"
                      y="0"
                      width={b.w}
                      height={b.h}
                      rx="8"
                      className="fill-white/70 dark:fill-[#0c1b44]/75 stroke-blue-500/55 dark:stroke-sky-400/65"
                      strokeWidth="1.4"
                    />
                    <polygon
                      points={`10,${b.h - 1} 19,${b.h - 1} 12,${b.h + 7}`}
                      className="fill-white/70 dark:fill-[#0c1b44]/75 stroke-blue-500/55 dark:stroke-sky-400/65"
                      strokeWidth="1.1"
                    />
                    <text
                      x={b.w / 2}
                      y={b.h / 2 + 5}
                      textAnchor="middle"
                      className="fill-blue-700 dark:fill-sky-100 font-bold"
                      fontSize="18"
                    >
                      ?
                    </text>
                  </g>
                ))}

                {/* 3D Extruded Crystal Bevel Sidewall of "?" */}
                <g transform="translate(10 4)" opacity="0.65">
                  <path
                    d="M 122 104 C 120 56, 154 30, 194 32 C 234 34, 256 62, 254 98 C 252 132, 224 150, 202 166 C 190 175, 186 184, 186 198 L 186 210 C 186 219, 177 226, 168 224 C 159 223, 154 215, 154 206 L 154 193 C 154 169, 165 153, 184 139 C 202 127, 217 116, 217 95 C 217 76, 204 64, 185 64 C 166 64, 154 78, 154 100 C 154 111, 145 119, 136 118 C 127 117, 122 111, 122 104 Z"
                    fill="#3b82f6"
                    fillOpacity="0.42"
                    stroke="#a855f7"
                    strokeOpacity="0.72"
                    strokeWidth="1.6"
                  />
                  <circle cx="170" cy="264" r="22" fill="#4f46e5" fillOpacity="0.45" />
                </g>

                {/* Translucent Crystal Glass "?" Front Body */}
                <path
                  d="M 114 102 C 112 54, 146 28, 186 30 C 226 32, 248 60, 246 96 C 244 130, 216 148, 194 164 C 182 173, 178 182, 178 196 L 178 208 C 178 217, 169 224, 160 222 C 151 221, 146 213, 146 204 L 146 191 C 146 167, 157 151, 176 137 C 194 125, 209 114, 209 93 C 209 74, 196 62, 177 62 C 158 62, 146 76, 146 98 C 146 109, 137 117, 128 116 C 119 115, 114 109, 114 102 Z"
                  fill={`url(#${uid}-q-crystal)`}
                  stroke={`url(#${uid}-q-rim)`}
                  strokeWidth="2.8"
                  className="drop-shadow-[0_12px_24px_rgba(37,99,235,0.28)] dark:drop-shadow-[0_0_24px_rgba(56,189,248,0.58)]"
                />
                {/* Crisp Inner Specular Glass Facet Highlights */}
                <path
                  d="M 128 92 C 130 60, 152 44, 182 44 C 210 44, 230 61, 231 89 C 231 112, 212 128, 188 145"
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity="0.8"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <path
                  d="M 158 198 L 158 188 C 158 172, 168 158, 184 146"
                  fill="none"
                  stroke="#7dd3fc"
                  strokeOpacity="0.72"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />

                {/* Faceted Crystal Glass "?" Sphere Dot */}
                <circle
                  cx="162"
                  cy="262"
                  r="22"
                  fill={`url(#${uid}-q-orb)`}
                  stroke={`url(#${uid}-q-rim)`}
                  strokeWidth="2.6"
                  className="drop-shadow-[0_10px_18px_rgba(37,99,235,0.3)] dark:drop-shadow-[0_0_18px_rgba(56,189,248,0.6)]"
                />
                <ellipse cx="155" cy="253" rx="8" ry="4.5" transform="rotate(-24 155 253)" fill="#ffffff" opacity="0.82" />
              </g>

              {/* Sweeping Front Half of Orbital Halo Ring */}
              <path
                d="M 332 195 A 154 44 -10 0 1 28 248"
                fill="none"
                stroke={`url(#${uid}-faq-wave1)`}
                strokeWidth="3"
                opacity="0.92"
              />
              <circle cx="38" cy="222" r="3" fill="#e0f2fe" />
              <circle cx="322" cy="212" r="2.6" fill="#e9d5ff" />
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}

