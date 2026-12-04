import { useEffect, useRef, useState, type ReactNode } from 'react';
import { withBasePath } from '../../utils/basePath';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  Home,
  Lock,
  Mail,
  Moon,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  UserRound,
  Users,
  Zap,
} from 'lucide-react';

interface AuthGateShellProps {
  variant: 'admin' | 'crew';
  headlineLead: string;
  headlineAccent: string;
  tagline: string;
  formTitle: string;
  formSubtitle: string;
  versionLabel: string;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onBackToWebsite: () => void;
  switchPortalLabel: string;
  onSwitchPortal: () => void;
  error?: string;
  verifyingText?: string;
  children?: ReactNode;
}

interface StarNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  depth: number;
  phase: number;
  accent: boolean;
}

interface ActiveEdge {
  a: number;
  b: number;
  progress: number;
  target: number;
  pulseOffset: number;
  hasSignal: boolean;
}

interface ClickRipple {
  x: number;
  y: number;
  radius: number;
  alpha: number;
}

function ConstellationCanvas({
  variant,
  theme,
}: {
  variant: 'admin' | 'crew';
  theme: 'light' | 'dark';
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.parentElement?.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const nodeCount = Math.max(44, Math.min(82, Math.floor((width * height) / 18000)));
    const nodes: StarNode[] = Array.from({ length: nodeCount }, (_, idx) => {
      const depth = 0.45 + Math.random() * 0.75;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.28 * depth,
        vy: (Math.random() - 0.5) * 0.28 * depth,
        r: (1.0 + Math.random() * 1.8) * depth,
        depth,
        phase: Math.random() * Math.PI * 2,
        accent: idx % 4 === 0,
      };
    });

    const edges = new Map<string, ActiveEdge>();
    const ripples: ClickRipple[] = [];
    const pointer = { x: width * 0.5, y: height * 0.5, tx: width * 0.5, ty: height * 0.5, active: false };

    const handleMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.tx = e.clientX - rect.left;
      pointer.ty = e.clientY - rect.top;
      pointer.active = true;
    };
    const handleLeave = () => {
      pointer.active = false;
    };
    const handleDown = (e: PointerEvent) => {
      if (prefersReduced) return;
      const rect = canvas.getBoundingClientRect();
      const rx = e.clientX - rect.left;
      const ry = e.clientY - rect.top;
      ripples.push({ x: rx, y: ry, radius: 6, alpha: 0.75 });
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const dx = n.x - rx;
        const dy = n.y - ry;
        const dist = Math.hypot(dx, dy);
        if (dist > 4 && dist < 190) {
          const push = ((190 - dist) / 190) * 1.15 * n.depth;
          n.vx += (dx / dist) * push;
          n.vy += (dy / dist) * push;
        }
      }
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerdown', handleDown, { passive: true });
    window.addEventListener('pointerleave', handleLeave);

    let rafId = 0;
    let tick = 0;
    const maxLinkDist = 148;
    const pointerLinkDist = 195;

    const renderFrame = () => {
      tick += 0.02;
      ctx.clearRect(0, 0, width, height);

      // Smooth cursor interpolation
      pointer.x += (pointer.tx - pointer.x) * 0.14;
      pointer.y += (pointer.ty - pointer.y) * 0.14;

      const isDark = theme === 'dark';
      const isCrew = variant === 'crew';

      const baseLineRgb = isCrew ? '56, 189, 248' : '99, 102, 241';
      const goldRgb = isDark ? '251, 191, 36' : '245, 158, 11';
      const brightGoldRgb = '253, 224, 71';
      const cyanRgb = '56, 189, 248';
      const accentRgb = goldRgb;
      const starRgb = isDark ? '224, 242, 254' : '219, 234, 254';

      const pxOffset = pointer.active ? (pointer.x / Math.max(1, width) - 0.5) * 14 : 0;
      const pyOffset = pointer.active ? (pointer.y / Math.max(1, height) - 0.5) * 14 : 0;

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (!prefersReduced) {
          // Gentle damping back to cruise speed after click ripples
          const speed = Math.hypot(n.vx, n.vy);
          const maxCruise = 0.36 * n.depth;
          if (speed > maxCruise) {
            n.vx *= 0.96;
            n.vy *= 0.96;
          }
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < -24) n.x = width + 24;
          if (n.x > width + 24) n.x = -24;
          if (n.y < -24) n.y = height + 24;
          if (n.y > height + 24) n.y = -24;
        }
      }

      // Soft cursor aura
      if (pointer.active) {
        const aura = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, pointerLinkDist);
        aura.addColorStop(0, `rgba(${accentRgb}, ${isDark ? 0.14 : 0.16})`);
        aura.addColorStop(1, `rgba(${accentRgb}, 0)`);
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, pointerLinkDist, 0, Math.PI * 2);
        ctx.fill();
      }

      // Self-drawing constellation edges
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[j].x - nodes[i].x;
          const dy = nodes[j].y - nodes[i].y;
          const dist = Math.hypot(dx, dy);
          const key = `${i}-${j}`;
          if (dist < maxLinkDist) {
            const strength = 1 - dist / maxLinkDist;
            const existing = edges.get(key);
            if (existing) {
              existing.target = strength;
              existing.progress = Math.min(1, existing.progress + (prefersReduced ? 1 : 0.035));
            } else {
              edges.set(key, {
                a: i,
                b: j,
                progress: prefersReduced ? 1 : 0.06,
                target: strength,
                pulseOffset: Math.random(),
                hasSignal: (i + j) % 7 === 0,
              });
            }
          } else {
            const existing = edges.get(key);
            if (existing) {
              existing.progress -= 0.05;
              if (existing.progress <= 0) edges.delete(key);
            }
          }
        }
      }

      edges.forEach((edge) => {
        const na = nodes[edge.a];
        const nb = nodes[edge.b];
        const ax = na.x + pxOffset * na.depth;
        const ay = na.y + pyOffset * na.depth;
        const bx = nb.x + pxOffset * nb.depth;
        const by = nb.y + pyOffset * nb.depth;
        const px = ax + (bx - ax) * edge.progress;
        const py = ay + (by - ay) * edge.progress;

        let pointerBoost = 0;
        if (pointer.active) {
          const midX = (ax + bx) * 0.5;
          const midY = (ay + by) * 0.5;
          const pd = Math.hypot(pointer.x - midX, pointer.y - midY);
          if (pd < pointerLinkDist) pointerBoost = (1 - pd / pointerLinkDist) * 0.28;
        }

        const alpha = edge.target * edge.progress * ((isDark ? 0.38 : 0.32) + pointerBoost);
        const isGoldEdge = na.accent || nb.accent || pointerBoost > 0.08 || (edge.a + edge.b) % 3 === 0;

        if (isGoldEdge) {
          const lineGrad = ctx.createLinearGradient(ax, ay, px, py);
          lineGrad.addColorStop(0, `rgba(${goldRgb}, ${alpha.toFixed(3)})`);
          lineGrad.addColorStop(0.55, `rgba(${brightGoldRgb}, ${(alpha * 0.95).toFixed(3)})`);
          lineGrad.addColorStop(1, `rgba(${cyanRgb}, ${(alpha * 0.85).toFixed(3)})`);
          ctx.strokeStyle = lineGrad;
        } else {
          ctx.strokeStyle = `rgba(${baseLineRgb}, ${(alpha * 0.85).toFixed(3)})`;
        }

        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(px, py);
        ctx.lineWidth = pointerBoost > 0.1 ? 1.35 : isGoldEdge ? 1.05 : 0.85;
        ctx.stroke();

        // Subtle traveling gold signal spark along selected finished edges
        if (!prefersReduced && edge.hasSignal && edge.progress > 0.92) {
          const t = (tick * 0.28 + edge.pulseOffset) % 1;
          const sx = ax + (bx - ax) * t;
          const sy = ay + (by - ay) * t;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.75, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${brightGoldRgb}, ${Math.min(1, edge.target * 0.9).toFixed(3)})`;
          ctx.fill();
        }
      });

      // Interactive cursor constellation lines (cyan-to-gold gradient rays)
      if (pointer.active) {
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          const nx = n.x + pxOffset * n.depth;
          const ny = n.y + pyOffset * n.depth;
          const d = Math.hypot(pointer.x - nx, pointer.y - ny);
          if (d < pointerLinkDist) {
            const strength = 1 - d / pointerLinkDist;
            const grad = ctx.createLinearGradient(nx, ny, pointer.x, pointer.y);
            grad.addColorStop(0, `rgba(${cyanRgb}, ${(strength * 0.32).toFixed(3)})`);
            grad.addColorStop(0.55, `rgba(${goldRgb}, ${(strength * 0.62).toFixed(3)})`);
            grad.addColorStop(1, `rgba(${brightGoldRgb}, ${(strength * 0.8).toFixed(3)})`);
            ctx.beginPath();
            ctx.moveTo(nx, ny);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.strokeStyle = grad;
            ctx.lineWidth = 1.35;
            ctx.stroke();
          }
        }
      }

      // Click ripple rings
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.radius += 5.2;
        rp.alpha *= 0.94;
        if (rp.alpha < 0.02) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${accentRgb}, ${rp.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Star dots with twinkle + cursor flare
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const nx = n.x + pxOffset * n.depth;
        const ny = n.y + pyOffset * n.depth;
        const pulse = prefersReduced ? 1 : 0.72 + 0.28 * Math.sin(tick * 1.15 + n.phase);

        let proximity = 0;
        if (pointer.active) {
          const pd = Math.hypot(pointer.x - nx, pointer.y - ny);
          if (pd < pointerLinkDist) proximity = 1 - pd / pointerLinkDist;
        }

        const radius = n.r * (0.92 + 0.16 * pulse + proximity * 0.65);
        const rgb = n.accent || proximity > 0.25 ? accentRgb : starRgb;

        if (n.accent || proximity > 0.18) {
          ctx.beginPath();
          ctx.arc(nx, ny, radius * (3.1 + proximity * 1.4), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${accentRgb}, ${((0.14 + proximity * 0.2) * pulse).toFixed(3)})`;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(nx, ny, radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${Math.min(1, (isDark ? 0.8 : 0.72) * pulse + proximity * 0.25).toFixed(3)})`;
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointerleave', handleLeave);
    };
  }, [variant, theme]);

  return <canvas ref={canvasRef} className="cc-auth-constellation" aria-hidden="true" />;
}

export function AuthGateShell({
  variant,
  headlineLead,
  headlineAccent,
  tagline,
  formTitle,
  formSubtitle,
  versionLabel,
  theme,
  onToggleTheme,
  onBackToWebsite,
  switchPortalLabel,
  onSwitchPortal,
  error,
  verifyingText,
  children,
}: AuthGateShellProps) {
  const isCrew = variant === 'crew';
  const stageRef = useRef<HTMLElement | null>(null);

  const handleStageMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 18;
    const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 18;
    el.style.setProperty('--auth-px', `${nx.toFixed(1)}px`);
    el.style.setProperty('--auth-py', `${ny.toFixed(1)}px`);
  };

  return (
    <main
      ref={stageRef}
      onMouseMove={handleStageMouseMove}
      className={`cc-auth-page cc-auth-stage ${isCrew ? 'cc-auth-stage--crew' : 'cc-auth-stage--admin'}`}
    >
      {/* Full-viewport luminous backdrop matching reference aesthetic */}
      <div className="cc-auth-backdrop" aria-hidden="true">
        <div className="cc-auth-sky-gradient" />
        <ConstellationCanvas variant={variant} theme={theme} />

        {/* Sweeping orbital ring behind card */}
        <div className="cc-auth-sweep-ring" />

        {/* Glowing horizon globe along bottom edge */}
        <div className="cc-auth-horizon-dome" />

        {/* Floating ambient 3D glass cubes & mini analytics widget */}
        <div className="cc-auth-float-widget">
          <BarChart3 className="w-5 h-5" />
        </div>
        <div className="cc-auth-cube cc-auth-cube--tr" />
        <div className="cc-auth-cube cc-auth-cube--br" />
        <div className="cc-auth-cube cc-auth-cube--bl" />
      </div>

      {verifyingText ? (
        <section className="cc-auth-card cc-auth-card--animated cc-auth-verify-card">
          <div className="cc-auth-top-beam" aria-hidden="true" />
          <div className="cc-auth-verifying" role="status" aria-live="polite">
            <div className="cc-auth-spinner-wrap" aria-hidden="true">
              <span className="cc-auth-spinner-outer" />
              <span className="cc-auth-spinner-inner" />
              {isCrew ? (
                <Sparkles className="w-4 h-4 cc-auth-spinner-icon" />
              ) : (
                <ShieldCheck className="w-4 h-4 cc-auth-spinner-icon" />
              )}
            </div>
            <p className="cc-meta-line" style={{ margin: 0 }}>{verifyingText}</p>
          </div>
        </section>
      ) : (
        <section className="cc-auth-split cc-auth-card--animated">
          <div className="cc-auth-top-beam" aria-hidden="true" />

          {/* Left Deep Sapphire Brand & 3D Isometric Showcase */}
          <div className="cc-auth-showcase">
            <div className="cc-auth-showcase-glow" aria-hidden="true" />

            <div className="cc-auth-stagger-1">
              <div className="cc-auth-logo-row">
                <span className="inline-flex items-center rounded-xl bg-white/95 px-3 py-1.5 shadow-sm ring-1 ring-white/25">
                  <img
                    src={withBasePath('/assets/rvitians-logo.png')}
                    alt="RVITians"
                    className="h-8 w-auto object-contain select-none"
                  />
                </span>
              </div>
              <p className="cc-auth-logo-motto">Building Technology. Creating Possibilities.</p>

              <h2 className="cc-auth-showcase-title">
                <span>{headlineLead} </span>
                <span className="cc-auth-showcase-accent">{headlineAccent}</span>
              </h2>
              <p className="cc-auth-showcase-sub">{tagline}</p>
            </div>

            {/* 3D Isometric Glowing Stack + Floating Nodes */}
            <div className="cc-auth-iso-stage cc-auth-stagger-2" aria-hidden="true">
              <div className="cc-auth-iso-floor-glow" />
              <div className="cc-auth-iso-ring" />

              {/* Floating satellite cards */}
              <div className="cc-auth-sat cc-auth-sat--left">
                <Settings className="w-4 h-4" />
              </div>
              <div className="cc-auth-sat cc-auth-sat--top-right">
                <Users className="w-4 h-4" />
              </div>
              <div className="cc-auth-sat cc-auth-sat--bottom-right">
                <CheckCircle2 className="w-4 h-4" />
              </div>

              {/* Stacked isometric glass plates */}
              <div className="cc-auth-iso-stack">
                <div className="cc-auth-iso-plate cc-auth-iso-plate--base" />
                <div className="cc-auth-iso-plate cc-auth-iso-plate--mid" />
                <div className="cc-auth-iso-plate cc-auth-iso-plate--top">
                  <span>RV</span>
                </div>
              </div>
            </div>

            {/* Bottom 3 Trust Badges matching reference */}
            <div className="cc-auth-trust-row cc-auth-stagger-3">
              <div className="cc-auth-trust-item">
                <ShieldCheck className="w-4 h-4 cc-auth-trust-icon" aria-hidden="true" />
                <span>Secure<br />Access</span>
              </div>
              <div className="cc-auth-trust-item">
                <Zap className="w-4 h-4 cc-auth-trust-icon" aria-hidden="true" />
                <span>Trusted<br />Platform</span>
              </div>
              <div className="cc-auth-trust-item">
                <Cloud className="w-4 h-4 cc-auth-trust-icon" aria-hidden="true" />
                <span>Scalable<br />Solutions</span>
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="cc-auth-form-pane">
            <div className="cc-auth-pane-topbar cc-auth-stagger-1">
              <div className="cc-auth-mobile-brand">
                <span className="inline-flex items-center rounded-lg bg-white/95 px-2.5 py-1 shadow-xs ring-1 ring-slate-200">
                  <img
                    src={withBasePath('/assets/rvitians-logo.png')}
                    alt="RVITians"
                    className="h-6 w-auto object-contain select-none"
                  />
                </span>
              </div>

              {/* Segmented Sun / Moon Pill Toggle matching reference */}
              <div className="cc-auth-theme-pill" role="group" aria-label="Color theme">
                <button
                  type="button"
                  className={`cc-auth-theme-opt ${theme === 'light' ? 'is-active' : ''}`}
                  onClick={() => {
                    if (theme !== 'light') onToggleTheme();
                  }}
                  aria-label="Light mode"
                  title="Light mode"
                >
                  <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={`cc-auth-theme-opt ${theme === 'dark' ? 'is-active' : ''}`}
                  onClick={() => {
                    if (theme !== 'dark') onToggleTheme();
                  }}
                  aria-label="Dark mode"
                  title="Dark mode"
                >
                  <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="cc-auth-stagger-2">
              <h1 className="cc-auth-form-title">{formTitle}</h1>
              <p className="cc-auth-form-sub">{formSubtitle}</p>
            </div>

            {error && (
              <div key={error} className="cc-alert cc-alert-error cc-auth-alert-shake" role="alert">
                {error}
              </div>
            )}

            <div className="cc-auth-stagger-3">{children}</div>

            <div className="cc-auth-or-divider cc-auth-stagger-4" aria-hidden="true">
              <span>or</span>
            </div>

            <div className="cc-auth-quick-actions cc-auth-stagger-4">
              <button type="button" className="cc-auth-secondary-btn" onClick={onSwitchPortal}>
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{switchPortalLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button type="button" className="cc-auth-secondary-btn" onClick={onBackToWebsite}>
                <Home className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Return to Website</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Clean 3-part footer matching reference */}
      <footer className="cc-auth-footer-bar">
        <span className="cc-auth-footer-status">
          <span className="cc-auth-beacon" aria-hidden="true" />
          <span>Online &amp; Secure</span>
        </span>
        <span className="cc-auth-footer-version">
          <span className="cc-auth-footer-dot" aria-hidden="true" />
          <span>{versionLabel}</span>
        </span>
        <span className="cc-auth-footer-tagline">Engineering Ideas Into Impact.</span>
      </footer>
    </main>
  );
}

interface AuthTextFieldProps {
  id: string;
  label: string;
  type?: 'text' | 'email';
  icon?: 'mail' | 'user';
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  disabled?: boolean;
  required?: boolean;
}

export function AuthTextField({
  id,
  label,
  type = 'text',
  icon = 'mail',
  value,
  onChange,
  placeholder,
  autoComplete = 'username',
  disabled = false,
  required = true,
}: AuthTextFieldProps) {
  return (
    <div className="cc-field">
      <label htmlFor={id} className="cc-auth-icon-label">
        {icon === 'mail' ? (
          <Mail className="w-3.5 h-3.5 cc-auth-label-icon" aria-hidden="true" />
        ) : (
          <UserRound className="w-3.5 h-3.5 cc-auth-label-icon" aria-hidden="true" />
        )}
        <span>{label}</span>
      </label>
      <div className="cc-auth-pass-wrap">
        <input
          id={id}
          type={type}
          required={required}
          className="cc-input cc-auth-modern-input cc-auth-pass-input"
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
        />
        <span className="cc-auth-trailing-icon" aria-hidden="true">
          {icon === 'mail' ? <Mail className="w-4 h-4" /> : <UserRound className="w-4 h-4" />}
        </span>
      </div>
    </div>
  );
}

interface AuthPasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  disabled?: boolean;
  required?: boolean;
}

export function AuthPasswordField({
  id,
  label,
  value,
  onChange,
  placeholder,
  autoComplete = 'current-password',
  disabled = false,
  required = true,
}: AuthPasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="cc-field">
      <label htmlFor={id} className="cc-auth-icon-label">
        <Lock className="w-3.5 h-3.5 cc-auth-label-icon" aria-hidden="true" />
        <span>{label}</span>
      </label>
      <div className="cc-auth-pass-wrap">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          required={required}
          className="cc-input cc-auth-modern-input cc-auth-pass-input"
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
        />
        <button
          type="button"
          className="cc-auth-eye-btn"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          title={visible ? 'Hide password' : 'Show password'}
          disabled={disabled}
        >
          {visible ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
