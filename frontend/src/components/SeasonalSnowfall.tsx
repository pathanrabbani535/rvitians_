import { useEffect, useRef, useState } from 'react';

export type SeasonalAtmosphereMode =
  | 'auto'
  | 'winter'
  | 'spring'
  | 'summer'
  | 'monsoon'
  | 'autumn'
  | 'off';

export type ActiveSeason = 'winter' | 'spring' | 'summer' | 'monsoon' | 'autumn';

export interface SeasonColorTheme {
  id: ActiveSeason;
  label: string;
  accentLight: string;
  accentDark: string;
  badgeTextLight: string;
  badgeTextDark: string;
}

export const SEASON_THEMES: Record<ActiveSeason, SeasonColorTheme> = {
  winter: {
    id: 'winter',
    label: 'Winter Frost',
    accentLight: '#0284c7',
    accentDark: '#38bdf8',
    badgeTextLight: '#0369a1',
    badgeTextDark: '#7dd3fc',
  },
  spring: {
    id: 'spring',
    label: 'Spring Blossom',
    accentLight: '#db2777',
    accentDark: '#f472b6',
    badgeTextLight: '#be185d',
    badgeTextDark: '#f9a8d4',
  },
  summer: {
    id: 'summer',
    label: 'Summer Radiance',
    accentLight: '#d97706',
    accentDark: '#fbbf24',
    badgeTextLight: '#b45309',
    badgeTextDark: '#fcd34d',
  },
  monsoon: {
    id: 'monsoon',
    label: 'Monsoon Mist',
    accentLight: '#0d9488',
    accentDark: '#2dd4bf',
    badgeTextLight: '#0f766e',
    badgeTextDark: '#5eead4',
  },
  autumn: {
    id: 'autumn',
    label: 'Autumn Amber',
    accentLight: '#ea580c',
    accentDark: '#fb923c',
    badgeTextLight: '#c2410c',
    badgeTextDark: '#fdba74',
  },
};

interface SeasonalSnowfallProps {
  enabled: boolean;
  theme: 'light' | 'dark';
  mode?: SeasonalAtmosphereMode;
}

interface Particle {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  rotation: number;
  rotSpeed: number;
  opacity: number;
  kind: 'primary' | 'secondary';
  tintIdx: number;
}

/**
 * Returns true during winter months (Nov–Feb).
 */
export function isWinterSeason(date: Date = new Date()): boolean {
  const month = date.getMonth();
  return month === 10 || month === 11 || month === 0 || month === 1;
}

/**
 * Resolves the active seasonal effect from admin mode ('auto' maps by month).
 */
export function resolveActiveSeason(
  mode: SeasonalAtmosphereMode = 'auto',
  date: Date = new Date(),
): ActiveSeason | null {
  if (mode === 'off') return null;
  if (mode !== 'auto') return mode;
  const month = date.getMonth();
  if (month === 10 || month === 11 || month === 0 || month === 1) return 'winter';
  if (month === 2 || month === 3) return 'spring';
  if (month === 4 || month === 5) return 'summer';
  if (month >= 6 && month <= 8) return 'monsoon';
  return 'autumn';
}

function drawSnowCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  color: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(0.8, radius * 0.22);

  const branchOffset = radius * 0.54;
  const branchLen = radius * 0.34;

  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const angle = (i * Math.PI) / 3;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    ctx.moveTo(0, 0);
    ctx.lineTo(cos * radius, sin * radius);
    if (radius >= 2.8) {
      const bx = cos * branchOffset;
      const by = sin * branchOffset;
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(angle - 0.58) * branchLen, by + Math.sin(angle - 0.58) * branchLen);
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(angle + 0.58) * branchLen, by + Math.sin(angle + 0.58) * branchLen);
    }
  }
  ctx.stroke();
  ctx.restore();
}

function drawPetal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  color: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.bezierCurveTo(radius * 0.9, -radius * 0.4, radius * 0.7, radius * 0.8, 0, radius);
  ctx.bezierCurveTo(-radius * 0.7, radius * 0.8, -radius * 0.9, -radius * 0.4, 0, -radius);
  ctx.fill();
  ctx.restore();
}

function drawLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  color: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -radius * 1.15);
  ctx.quadraticCurveTo(radius * 0.95, -radius * 0.15, 0, radius * 1.1);
  ctx.quadraticCurveTo(-radius * 0.95, -radius * 0.15, 0, -radius * 1.15);
  ctx.fill();
  ctx.restore();
}

export function SeasonalSnowfall({ enabled, theme, mode = 'auto' }: SeasonalSnowfallProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const season = enabled ? resolveActiveSeason(mode) : null;

  useEffect(() => {
    if (!season) return;
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    const baseCount = season === 'monsoon' ? 76 : season === 'summer' ? 36 : 64;
    const count = width < 640 ? Math.round(baseCount * 0.6) : baseCount;

    const particles: Particle[] = Array.from({ length: count }, (_, idx) => {
      const isPrimary = idx % 3 !== 0;
      if (season === 'monsoon') {
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          radius: 9 + Math.random() * 10,
          speedY: 7.5 + Math.random() * 5.0,
          speedX: -1.4 - Math.random() * 0.8,
          swayAmp: 0,
          swayFreq: 0,
          phase: 0,
          rotation: 0,
          rotSpeed: 0,
          opacity: 0.28 + Math.random() * 0.34,
          kind: isPrimary ? 'primary' : 'secondary',
          tintIdx: idx % 2,
        };
      }
      if (season === 'summer') {
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          radius: 1.5 + Math.random() * 2.4,
          speedY: -(0.28 + Math.random() * 0.55),
          speedX: (Math.random() - 0.5) * 0.25,
          swayAmp: 0.25 + Math.random() * 0.4,
          swayFreq: 0.01 + Math.random() * 0.015,
          phase: Math.random() * Math.PI * 2,
          rotation: 0,
          rotSpeed: 0,
          opacity: 0.32 + Math.random() * 0.45,
          kind: 'primary',
          tintIdx: idx % 2,
        };
      }
      if (season === 'spring' || season === 'autumn') {
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          radius: isPrimary ? 3.2 + Math.random() * 2.8 : 1.4 + Math.random() * 1.4,
          speedY: 0.55 + Math.random() * 0.85,
          speedX: 0.25 + Math.random() * 0.45,
          swayAmp: 0.45 + Math.random() * 0.65,
          swayFreq: 0.012 + Math.random() * 0.014,
          phase: Math.random() * Math.PI * 2,
          rotation: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.028,
          opacity: 0.48 + Math.random() * 0.38,
          kind: isPrimary ? 'primary' : 'secondary',
          tintIdx: idx % 3,
        };
      }
      // Default: winter snow crystals
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius: isPrimary ? 2.6 + Math.random() * 2.8 : 1.1 + Math.random() * 1.4,
        speedY: isPrimary ? 0.42 + Math.random() * 0.85 : 0.6 + Math.random() * 1.05,
        speedX: (Math.random() - 0.5) * 0.28,
        swayAmp: 0.22 + Math.random() * 0.48,
        swayFreq: 0.008 + Math.random() * 0.014,
        phase: Math.random() * Math.PI * 2,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.016,
        opacity: isPrimary ? 0.48 + Math.random() * 0.42 : 0.32 + Math.random() * 0.4,
        kind: isPrimary ? 'primary' : 'secondary',
        tintIdx: idx % 2,
      };
    });

    let pointerX = -9999;
    let pointerY = -9999;
    const onPointerMove = (e: MouseEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
    };
    const onPointerLeave = () => {
      pointerX = -9999;
      pointerY = -9999;
    };
    window.addEventListener('mousemove', onPointerMove, { passive: true });
    window.addEventListener('mouseleave', onPointerLeave, { passive: true });

    let rafId = 0;
    let tick = 0;

    const draw = () => {
      tick += 1;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.y += p.speedY;
        p.x += p.speedX + (p.swayAmp ? Math.sin(tick * p.swayFreq + p.phase) * p.swayAmp : 0);
        p.rotation += p.rotSpeed;

        // Gentle air-wake deflection when cursor goes near a falling particle
        const dx = p.x - pointerX;
        const dy = p.y - pointerY;
        const distSq = dx * dx + dy * dy;
        if (distSq > 1 && distSq < 85 * 85) {
          const dist = Math.sqrt(distSq);
          const force = ((85 - dist) / 85) * 1.85;
          p.x += (dx / dist) * force;
          p.y += (dy / dist) * force * 0.45;
        }

        if (p.speedY >= 0 && p.y > height + 16) {
          p.y = -16;
          p.x = Math.random() * width;
        } else if (p.speedY < 0 && p.y < -16) {
          p.y = height + 16;
          p.x = Math.random() * width;
        }
        if (p.x > width + 16) p.x = -16;
        else if (p.x < -16) p.x = width + 16;

        if (season === 'winter') {
          const color =
            theme === 'dark'
              ? p.tintIdx === 0
                ? `rgba(186, 230, 253, ${p.opacity})`
                : `rgba(255, 255, 255, ${p.opacity})`
              : p.tintIdx === 0
                ? `rgba(59, 130, 246, ${Math.min(0.68, p.opacity * 0.72)})`
                : `rgba(241, 245, 249, ${Math.min(0.92, p.opacity + 0.14)})`;
          if (p.kind === 'primary') {
            drawSnowCrystal(ctx, p.x, p.y, p.radius, p.rotation, color);
          } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
          }
        } else if (season === 'spring') {
          const colors =
            theme === 'dark'
              ? [`rgba(249, 168, 212, ${p.opacity})`, `rgba(253, 230, 238, ${p.opacity})`, `rgba(244, 114, 182, ${p.opacity * 0.85})`]
              : [`rgba(244, 114, 182, ${p.opacity * 0.82})`, `rgba(251, 207, 232, ${p.opacity})`, `rgba(236, 72, 153, ${p.opacity * 0.68})`];
          const color = colors[p.tintIdx % colors.length];
          if (p.kind === 'primary') {
            drawPetal(ctx, p.x, p.y, p.radius, p.rotation, color);
          } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
          }
        } else if (season === 'summer') {
          const pulse = 0.7 + 0.3 * Math.sin(tick * 0.05 + p.phase);
          const color =
            theme === 'dark'
              ? `rgba(253, 224, 71, ${p.opacity * pulse})`
              : `rgba(245, 158, 11, ${p.opacity * 0.72 * pulse})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
        } else if (season === 'monsoon') {
          const color =
            theme === 'dark'
              ? `rgba(125, 211, 252, ${p.opacity})`
              : `rgba(37, 99, 235, ${p.opacity * 0.65})`;
          ctx.strokeStyle = color;
          ctx.lineWidth = p.kind === 'primary' ? 1.2 : 0.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 2.4, p.y + p.radius);
          ctx.stroke();
        } else if (season === 'autumn') {
          const colors = [
            `rgba(245, 158, 11, ${p.opacity})`,
            `rgba(234, 88, 12, ${p.opacity})`,
            `rgba(220, 38, 38, ${p.opacity * 0.85})`,
          ];
          const color = colors[p.tintIdx % colors.length];
          if (p.kind === 'primary') {
            drawLeaf(ctx, p.x, p.y, p.radius, p.rotation, color);
          } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
          }
        }
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('mouseleave', onPointerLeave);
    };
  }, [season, theme]);

  if (!season) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="no-print fixed inset-0 z-40 pointer-events-none select-none"
    />
  );
}

export const SeasonalAtmosphere = SeasonalSnowfall;

/**
 * Slowly accumulates seasonal details (snow drift, petals, droplets, leaves, or solar shimmer)
 * along the top rim of floating pill buttons while the seasonal atmosphere is active.
 * Swiping the cursor over the parent button brushes the buildup away, and it slowly regrows.
 */
export function SnowCapOverlay({
  active,
  mode = 'auto',
}: {
  active?: boolean;
  mode?: SeasonalAtmosphereMode;
}) {
  const season = active ? resolveActiveSeason(mode) : null;
  const hostRef = useRef<HTMLSpanElement | null>(null);
  const [swipedClean, setSwipedClean] = useState(false);

  useEffect(() => {
    if (!season) {
      setSwipedClean(false);
      return;
    }
    const parent = hostRef.current?.parentElement;
    if (!parent) return;

    let regrowTimer: number | null = null;
    const handleSwipe = () => {
      setSwipedClean(true);
      if (regrowTimer !== null) window.clearTimeout(regrowTimer);
      regrowTimer = window.setTimeout(() => {
        setSwipedClean(false);
      }, 14000);
    };

    parent.addEventListener('mousemove', handleSwipe, { passive: true });
    parent.addEventListener('touchmove', handleSwipe, { passive: true });
    return () => {
      parent.removeEventListener('mousemove', handleSwipe);
      parent.removeEventListener('touchmove', handleSwipe);
      if (regrowTimer !== null) window.clearTimeout(regrowTimer);
    };
  }, [season]);

  if (!season) return null;

  const cleanClass = swipedClean ? 'opacity-0 scale-y-0 transition-all duration-300' : 'opacity-100 transition-opacity duration-500';

  if (season === 'winter') {
    return (
      <span
        ref={hostRef}
        aria-hidden="true"
        className={`pointer-events-none select-none absolute -top-[4px] inset-x-3 h-3 overflow-visible z-20 ${cleanClass}`}
      >
        <svg viewBox="0 0 120 14" preserveAspectRatio="none" className="w-full h-full overflow-visible">
          <path
            d="M4 11 C 22 7, 45 9, 64 8 C 86 7, 102 9, 116 11 L 116 13 L 4 13 Z"
            fill="rgba(224, 242, 254, 0.85)"
            className="snow-cap-layer-1"
          />
          <path
            d="M10 11 C 26 4, 42 7, 60 5 C 78 3, 98 6, 110 11 L 110 13 L 10 13 Z"
            fill="rgba(241, 245, 249, 0.92)"
            className="snow-cap-layer-2"
          />
          <path
            d="M18 11 C 34 2, 54 6, 72 2.5 C 88 1, 98 5, 104 11 L 104 13 L 18 13 Z"
            fill="#FFFFFF"
            className="snow-cap-layer-3"
          />
          <circle cx="34" cy="4.5" r="0.9" fill="#E0F2FE" className="snow-cap-layer-3" />
          <circle cx="76" cy="3.2" r="1.0" fill="#FFFFFF" className="snow-cap-layer-3" />
        </svg>
      </span>
    );
  }

  if (season === 'monsoon') {
    return (
      <span
        ref={hostRef}
        aria-hidden="true"
        className={`pointer-events-none select-none absolute -top-[3px] inset-x-4 h-2.5 overflow-visible z-20 ${cleanClass}`}
      >
        <svg viewBox="0 0 120 12" preserveAspectRatio="none" className="w-full h-full overflow-visible">
          <ellipse cx="26" cy="8" rx="4" ry="2.2" fill="rgba(125, 211, 252, 0.85)" className="snow-cap-layer-1" />
          <ellipse cx="62" cy="7.5" rx="5.5" ry="2.6" fill="rgba(186, 230, 253, 0.9)" className="snow-cap-layer-2" />
          <ellipse cx="94" cy="8.2" rx="3.8" ry="2.1" fill="rgba(125, 211, 252, 0.85)" className="snow-cap-layer-3" />
        </svg>
      </span>
    );
  }

  if (season === 'spring') {
    return (
      <span
        ref={hostRef}
        aria-hidden="true"
        className={`pointer-events-none select-none absolute -top-[4px] inset-x-4 h-3 overflow-visible z-20 ${cleanClass}`}
      >
        <svg viewBox="0 0 120 14" preserveAspectRatio="none" className="w-full h-full overflow-visible">
          <ellipse cx="28" cy="8" rx="5.5" ry="2.6" transform="rotate(-12 28 8)" fill="rgba(249, 168, 212, 0.92)" className="snow-cap-layer-1" />
          <ellipse cx="88" cy="7.5" rx="5" ry="2.4" transform="rotate(14 88 7.5)" fill="rgba(251, 207, 232, 0.95)" className="snow-cap-layer-2" />
        </svg>
      </span>
    );
  }

  if (season === 'autumn') {
    return (
      <span
        ref={hostRef}
        aria-hidden="true"
        className={`pointer-events-none select-none absolute -top-[4px] inset-x-4 h-3 overflow-visible z-20 ${cleanClass}`}
      >
        <svg viewBox="0 0 120 14" preserveAspectRatio="none" className="w-full h-full overflow-visible">
          <ellipse cx="32" cy="8" rx="6" ry="2.6" transform="rotate(-10 32 8)" fill="rgba(245, 158, 11, 0.92)" className="snow-cap-layer-1" />
          <ellipse cx="86" cy="7.5" rx="5.5" ry="2.5" transform="rotate(12 86 7.5)" fill="rgba(234, 88, 12, 0.92)" className="snow-cap-layer-2" />
        </svg>
      </span>
    );
  }

  // Summer: soft warm golden rim highlight
  return (
    <span
      ref={hostRef}
      aria-hidden="true"
      className={`pointer-events-none select-none absolute -top-[2px] inset-x-5 h-1 rounded-full bg-gradient-to-r from-amber-300/0 via-amber-300/80 to-amber-300/0 snow-cap-layer-1 z-20 ${cleanClass}`}
    />
  );
}

/**
 * Slowly collects seasonal snowfall, petals, rain droplets, autumn leaves, or golden shimmer
 * along the bottom edge of the site footer while the seasonal atmosphere is active.
 * Swiping the cursor across the bottom of the footer brushes/cleans the buildup away,
 * scattering tiny particles before slowly re-accumulating.
 */
export function FooterSeasonalCollection({
  active,
  mode = 'auto',
}: {
  active?: boolean;
  mode?: SeasonalAtmosphereMode;
}) {
  const season = active ? resolveActiveSeason(mode) : null;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const footerEl = canvas?.parentElement;
    if (!canvas || !footerEl || !season) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const COLS = 160;
    const heights = new Float32Array(COLS);
    // Start lightly seeded if reduced motion, otherwise grow slowly from 0
    if (reducedMotion) {
      heights.fill(0.85);
    }

    // Precompute deterministic organic profile & scatter items (stays between 0.78 and 1.0 so it visibly reaches half-footer height)
    const waveProfile = new Float32Array(COLS);
    for (let i = 0; i < COLS; i++) {
      const t = i / (COLS - 1);
      waveProfile[i] =
        0.88 +
        0.07 * Math.sin(t * Math.PI * 5.2 + 0.4) +
        0.035 * Math.cos(t * Math.PI * 11.7) +
        0.015 * Math.sin(t * Math.PI * 23);
    }

    const scatterItems = Array.from({ length: 260 }, (_, i) => {
      const u = ((i * 53 + 17) % 100) / 100;
      return {
        col: Math.min(COLS - 1, Math.floor((((i * 29 + 7) % 260) / 260) * COLS)),
        rowFrac: 0.02 + u * u * 0.44,
        rx: 5.5 + (i % 4) * 1.4,
        ry: 2.8 + (i % 2) * 0.9,
        rot: ((i % 11) - 5) * 0.34,
        tint: i % 4,
      };
    });

    interface BrushPuff {
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      alpha: number;
      color: string;
    }
    const puffs: BrushPuff[] = [];

    let width = 0;
    let height = 0;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let lastPointerX: number | null = null;
    const brushAt = (clientX: number, clientY: number) => {
      const rect = footerEl.getBoundingClientRect();
      const distFromBottom = rect.bottom - clientY;
      const maxBrushReach = Math.max(72, height + 16);
      if (distFromBottom < -8 || distFromBottom > maxBrushReach) {
        lastPointerX = null;
        return;
      }
      const localX = clientX - rect.left;
      if (localX < 0 || localX > rect.width) return;

      const brushRadiusPx = 58;
      const dx = lastPointerX === null ? 0 : localX - lastPointerX;
      lastPointerX = localX;

      const centerCol = (localX / rect.width) * (COLS - 1);
      const colRadius = (brushRadiusPx / rect.width) * (COLS - 1);
      const minC = Math.max(0, Math.floor(centerCol - colRadius));
      const maxC = Math.min(COLS - 1, Math.ceil(centerCol + colRadius));

      let clearedAmount = 0;
      for (let c = minC; c <= maxC; c++) {
        const normDist = Math.abs(c - centerCol) / Math.max(1, colRadius);
        if (normDist <= 1) {
          const colMaxPx = Math.max(1, waveProfile[c] * height);
          const colHeightPx = heights[c] * colMaxPx;
          // Only brush this column if the cursor actually goes near or inside its current buildup
          if (distFromBottom > colHeightPx + 20) continue;

          const factor = 1 - normDist * normDist;
          const prev = heights[c];
          const targetRatio = distFromBottom <= 24 ? 0 : Math.max(0, (distFromBottom - 18) / colMaxPx);
          const next = Math.min(prev, prev - (prev - targetRatio) * (0.85 * factor));
          clearedAmount += Math.max(0, prev - next);
          heights[c] = next;
        }
      }

      if (!reducedMotion && clearedAmount > 0.22 && puffs.length < 75) {
        const puffColors =
          season === 'winter'
            ? ['rgba(248, 250, 252, 0.9)', 'rgba(224, 242, 254, 0.85)']
            : season === 'spring'
              ? ['rgba(249, 168, 212, 0.9)', 'rgba(251, 207, 232, 0.9)']
              : season === 'autumn'
                ? ['rgba(245, 158, 11, 0.9)', 'rgba(234, 88, 12, 0.9)']
                : season === 'monsoon'
                  ? ['rgba(186, 230, 253, 0.85)', 'rgba(125, 211, 252, 0.85)']
                  : ['rgba(252, 211, 77, 0.8)'];

        const localYInCanvas = Math.max(6, Math.min(height - 4, height - distFromBottom));
        const count = Math.min(5, Math.ceil(clearedAmount * 1.4));
        for (let k = 0; k < count; k++) {
          puffs.push({
            x: localX + (Math.random() - 0.5) * 32,
            y: localYInCanvas + (Math.random() - 0.5) * 14,
            vx: Math.max(-2.8, Math.min(2.8, dx * 0.14)) + (Math.random() - 0.5) * 1.6,
            vy: -(0.7 + Math.random() * 1.5),
            radius: 1.6 + Math.random() * 2.2,
            alpha: 0.9,
            color: puffColors[(k + Math.floor(Math.random() * 3)) % puffColors.length],
          });
        }
      }
    };

    const onMouseMove = (e: MouseEvent) => brushAt(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) brushAt(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onMouseLeave = () => {
      lastPointerX = null;
    };

    footerEl.addEventListener('mousemove', onMouseMove, { passive: true });
    footerEl.addEventListener('touchmove', onTouchMove, { passive: true });
    footerEl.addEventListener('mouseleave', onMouseLeave, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();

    const drawDriftLayer = (scaleY: number, fill: string) => {
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let i = 0; i < COLS; i++) {
        const x = (i / (COLS - 1)) * width;
        const h = heights[i] * waveProfile[i] * height * scaleY;
        ctx.lineTo(x, height - h);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!reducedMotion) {
        // Slowly accumulate across all columns (~40s to rise up to half of the footer)
        for (let i = 0; i < COLS; i++) {
          if (heights[i] < 1) {
            heights[i] = Math.min(1, heights[i] + 0.025 * dt);
          }
        }
      }

      ctx.clearRect(0, 0, width, height);

      if (season === 'winter') {
        drawDriftLayer(0.98, 'rgba(186, 230, 253, 0.28)');
        drawDriftLayer(0.96, 'rgba(224, 242, 254, 0.42)');
        drawDriftLayer(0.94, 'rgba(248, 250, 252, 0.62)');
        drawDriftLayer(0.92, 'rgba(255, 255, 255, 0.88)');
      } else if (season === 'spring' || season === 'autumn') {
        const palette =
          season === 'spring'
            ? [
                'rgba(249, 168, 212, 0.88)',
                'rgba(251, 207, 232, 0.92)',
                'rgba(244, 114, 182, 0.82)',
                'rgba(253, 230, 238, 0.9)',
              ]
            : [
                'rgba(245, 158, 11, 0.92)',
                'rgba(234, 88, 12, 0.92)',
                'rgba(220, 38, 38, 0.85)',
                'rgba(217, 119, 6, 0.9)',
              ];
        for (const item of scatterItems) {
          const h = heights[item.col];
          if (h < item.rowFrac) continue;
          const reveal = Math.min(1, (h - item.rowFrac) / 0.12);
          const x = (item.col / (COLS - 1)) * width;
          const y = height - 4 - item.rowFrac * (height - 10);
          const color = palette[item.tint % palette.length];
          ctx.save();
          ctx.globalAlpha = reveal * 0.92;
          if (season === 'autumn') {
            drawLeaf(ctx, x, y, item.rx * (0.65 + 0.35 * reveal), item.rot, color);
          } else {
            drawPetal(ctx, x, y, item.rx * (0.65 + 0.35 * reveal), item.rot, color);
          }
          ctx.restore();
        }
      } else if (season === 'monsoon') {
        drawDriftLayer(0.96, 'rgba(56, 189, 248, 0.18)');
        drawDriftLayer(0.58, 'rgba(125, 211, 252, 0.26)');
        for (const item of scatterItems) {
          const h = heights[item.col];
          if (h < item.rowFrac) continue;
          const reveal = Math.min(1, (h - item.rowFrac) / 0.12);
          const x = (item.col / (COLS - 1)) * width;
          const y = height - 4 - item.rowFrac * (height - 10);
          ctx.save();
          ctx.globalAlpha = reveal * 0.82;
          ctx.beginPath();
          ctx.ellipse(x, y, item.rx * 0.85, item.ry * 0.65, 0, 0, Math.PI * 2);
          ctx.fillStyle = item.tint % 2 === 0 ? 'rgba(125, 211, 252, 0.74)' : 'rgba(186, 230, 253, 0.82)';
          ctx.fill();
          ctx.restore();
        }
      } else {
        // Summer: warm sunlit glow rising up to half of the footer
        drawDriftLayer(0.96, 'rgba(251, 191, 36, 0.18)');
        drawDriftLayer(0.54, 'rgba(245, 158, 11, 0.26)');
      }

      // Animate brushed-off scatter puffs
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.alpha -= 0.032;
        if (p.alpha <= 0) {
          puffs.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      footerEl.removeEventListener('mousemove', onMouseMove);
      footerEl.removeEventListener('touchmove', onTouchMove);
      footerEl.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [season]);

  if (!season) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none select-none absolute bottom-0 inset-x-0 w-full h-28 z-10"
    />
  );
}
