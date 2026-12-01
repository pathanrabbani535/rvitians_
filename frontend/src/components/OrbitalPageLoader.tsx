interface OrbitalLoaderGlyphProps {
  size?: number;
  className?: string;
}

export function OrbitalLoaderGlyph({ size = 122, className = '' }: OrbitalLoaderGlyphProps) {
  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {/* Subtle electric-blue + gold ambient halo */}
      <div className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.18)_0%,rgba(37,99,235,0.24)_38%,rgba(14,165,233,0.12)_58%,transparent_74%)] dark:bg-[radial-gradient(circle,rgba(251,191,36,0.2)_0%,rgba(29,99,255,0.32)_40%,rgba(56,189,248,0.14)_60%,transparent_74%)] blur-md" />

      <svg
        viewBox="0 0 220 220"
        width={size}
        height={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 overflow-visible text-blue-600 dark:text-[#1D74FF]"
      >
        <defs>
          <linearGradient id="rvitOrbitalArcPrimary" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="55%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
          <linearGradient id="rvitOrbitalArcBright" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#7DD3FC" />
            <stop offset="50%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#0EA5E9" />
          </linearGradient>
          <linearGradient id="rvitOrbitalArcGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
          <filter id="rvitOrbitalGlow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Layer 1: Outer thin guide + segmented cobalt arcs (clockwise) */}
        <g className="orbital-ring-cw-slow">
          <circle
            cx="110"
            cy="110"
            r="98"
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="1.25"
          />
          <circle
            cx="110"
            cy="110"
            r="98"
            stroke="url(#rvitOrbitalArcPrimary)"
            strokeWidth="3.2"
            strokeLinecap="butt"
            strokeDasharray="124 44 74 52 146 176"
            filter="url(#rvitOrbitalGlow)"
          />
          {/* Tiny orbital index nodes on outer track */}
          <circle cx="110" cy="12" r="2.4" fill="#FBBF24" />
          <circle cx="208" cy="110" r="2.0" fill="#38BDF8" />
          <circle cx="110" cy="208" r="2.4" fill="#F59E0B" />
        </g>

        {/* Layer 2: Translucent radar sector sweeps (counter-clockwise) */}
        <g className="orbital-ring-ccw-med">
          <circle
            cx="110"
            cy="110"
            r="79"
            stroke="currentColor"
            strokeOpacity="0.16"
            strokeWidth="20"
            strokeDasharray="112 136 92 156"
          />
          <circle
            cx="110"
            cy="110"
            r="89"
            stroke="#FBBF24"
            strokeOpacity="0.62"
            strokeWidth="1.5"
            strokeDasharray="48 24 14 24 88 94"
          />
        </g>

        {/* Layer 3: Precision radial tick ring (clockwise very slow) */}
        <g className="orbital-ring-cw-ticks">
          <circle
            cx="110"
            cy="110"
            r="83"
            stroke="#38BDF8"
            strokeOpacity="0.6"
            strokeWidth="6.5"
            strokeDasharray="1.6 7.08"
          />
          <circle
            cx="110"
            cy="110"
            r="75"
            stroke="currentColor"
            strokeOpacity="0.28"
            strokeWidth="1"
            strokeDasharray="36 12 18 12"
          />
        </g>

        {/* Layer 4: Mid bold technical segmented arcs (counter-clockwise fast) */}
        <g className="orbital-ring-ccw-fast">
          <circle
            cx="110"
            cy="110"
            r="64"
            stroke="url(#rvitOrbitalArcBright)"
            strokeWidth="5.5"
            strokeLinecap="butt"
            strokeDasharray="86 38 42 26 98 112"
            filter="url(#rvitOrbitalGlow)"
          />
          <circle
            cx="110"
            cy="110"
            r="56"
            stroke="#38BDF8"
            strokeOpacity="0.72"
            strokeWidth="1.5"
            strokeDasharray="60 40 28 52"
          />
        </g>

        {/* Layer 5: Inner dotted telemetry track & twin brackets (clockwise fast) */}
        <g className="orbital-ring-cw-fast">
          <circle
            cx="110"
            cy="110"
            r="46"
            stroke="#38BDF8"
            strokeOpacity="0.82"
            strokeWidth="3.2"
            strokeDasharray="3.2 7.2"
            strokeLinecap="round"
          />
          <circle
            cx="110"
            cy="110"
            r="39"
            stroke="currentColor"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <circle
            cx="110"
            cy="110"
            r="39"
            stroke="url(#rvitOrbitalArcGold)"
            strokeWidth="3.2"
            strokeDasharray="52 70 46 77"
          />
        </g>

        {/* Layer 6: Central luminous precision core ring */}
        <g className="orbital-core-pulse">
          <circle
            cx="110"
            cy="110"
            r="24"
            stroke="url(#rvitOrbitalArcGold)"
            strokeWidth="4.2"
            strokeDasharray="124 27"
            strokeLinecap="round"
            filter="url(#rvitOrbitalGlow)"
          />
          <circle
            cx="110"
            cy="110"
            r="16"
            stroke="#38BDF8"
            strokeOpacity="0.55"
            strokeWidth="1.2"
            strokeDasharray="24 10 14 10"
          />
          <circle cx="110" cy="110" r="3.6" fill="#FBBF24" filter="url(#rvitOrbitalGlow)" />
        </g>
      </svg>
    </div>
  );
}

interface OrbitalPageLoaderProps {
  visible?: boolean;
  fading?: boolean;
  inline?: boolean;
}

export function OrbitalPageLoader({
  visible = true,
  fading = false,
  inline = false,
}: OrbitalPageLoaderProps) {
  if (!visible) return null;

  if (inline) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label="Loading page"
        className="min-h-[60vh] w-full flex flex-col items-center justify-center gap-4 px-6 py-24"
      >
        <OrbitalLoaderGlyph size={106} />
        <span className="font-display text-xs font-semibold uppercase tracking-[0.28em] text-blue-700/80 dark:text-sky-300/80">
          RVITians
        </span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading page"
      className={`fixed inset-0 z-[80] flex flex-col items-center justify-center gap-4 bg-[#F8FAFC]/94 dark:bg-[#040813]/94 backdrop-blur-md transition-all duration-300 ease-out ${
        fading ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      <OrbitalLoaderGlyph size={126} />
      <span className="font-display text-xs font-semibold uppercase tracking-[0.3em] text-blue-700/85 dark:text-sky-300/85">
        RVITians
      </span>
    </div>
  );
}
