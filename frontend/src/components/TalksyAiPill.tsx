import { useId, type MouseEvent } from 'react';
import { SnowCapOverlay, type SeasonalAtmosphereMode } from './SeasonalSnowfall';

interface TalksyAiPillProps {
  /** Compact badge for the chat top bar vs. full floating launcher pill */
  size?: 'sm' | 'md';
  label?: string;
  href?: string;
  id?: string;
  ariaLabel?: string;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
  className?: string;
  snowActive?: boolean;
  seasonMode?: SeasonalAtmosphereMode;
}

/**
 * Refined Talksy AI Sparkle mark — preserves the familiar cyan 4-point star,
 * top-right mini star, and bottom-left dot while upgrading geometry and glow.
 */
function TalksySparkleIcon({ size }: { size: 'sm' | 'md' }) {
  const uid = useId();
  const strokeId = `talksySparkStroke-${uid}`;
  const fillId = `talksySparkFill-${uid}`;
  const dim = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`${dim} shrink-0 talksy-spark-icon`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={strokeId} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="52%" stopColor="#bae6fd" />
          <stop offset="100%" stopColor="#e9d5ff" />
        </linearGradient>
        <linearGradient id={fillId} x1="4" y1="4" x2="20" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.22" />
        </linearGradient>
      </defs>
      {/* Primary curved 4-pointed star */}
      <path
        d="M11.2 4.2C11.55 8.15 12.65 9.25 16.6 9.6C12.65 9.95 11.55 11.05 11.2 15C10.85 11.05 9.75 9.95 5.8 9.6C9.75 9.25 10.85 8.15 11.2 4.2Z"
        fill={`url(#${fillId})`}
        stroke={`url(#${strokeId})`}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Top-right secondary sparkle */}
      <path
        d="M18.2 3.2C18.38 4.85 18.85 5.32 20.5 5.5C18.85 5.68 18.38 6.15 18.2 7.8C18.02 6.15 17.55 5.68 15.9 5.5C17.55 5.32 18.02 4.85 18.2 3.2Z"
        fill="#f0f9ff"
      />
      {/* Bottom-left subtle accent orbit dot */}
      <circle
        cx="6.4"
        cy="17.2"
        r="1.75"
        fill="#ffffff"
        fillOpacity="0.28"
        stroke="#bae6fd"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function TalksyAiPill({
  size = 'md',
  label = 'Talksy AI',
  href,
  id,
  ariaLabel,
  onClick,
  className = '',
  snowActive = false,
  seasonMode = 'auto',
}: TalksyAiPillProps) {
  const isSm = size === 'sm';
  const sizeClasses = isSm
    ? 'px-3.5 py-1.5 min-w-[106px] text-[11px] gap-1.5 talksy-glow-sm'
    : 'px-5 py-2.5 min-w-[164px] text-sm gap-2 talksy-glow-md';

  const innerContent = (
    <>
      <SnowCapOverlay active={snowActive && !isSm} mode={seasonMode} />
      {/* Wide & mid outer chromatic bloom behind dark fill */}
      <span className="talksy-glow-layer talksy-glow-wide" aria-hidden="true" />
      <span className="talksy-glow-layer talksy-glow-mid" aria-hidden="true" />

      {/* Deep obsidian-navy fill preserving the Talksy AI pill identity */}
      <span className="talksy-pill-fill" aria-hidden="true" />

      {/* Crisp inner sheen + razor-sharp chromatic ring over the edge */}
      <span className="talksy-glow-layer talksy-glow-near" aria-hidden="true" />
      <span className="talksy-glow-layer talksy-glow-core" aria-hidden="true" />

      {/* Static foreground sparkle + crisp label */}
      <span className="relative z-10 inline-flex items-center gap-[inherit]">
        <TalksySparkleIcon size={size} />
        <span className="font-bold tracking-tight text-white">{label}</span>
      </span>
    </>
  );

  if (href) {
    return (
      <a
        id={id}
        href={href}
        onClick={onClick}
        aria-label={ariaLabel ?? label}
        className={`talksy-glow-shell talksy-glow-interactive ${sizeClasses} ${className}`}
      >
        {innerContent}
      </a>
    );
  }

  return (
    <span
      id={id}
      aria-label={ariaLabel}
      className={`talksy-glow-shell ${sizeClasses} ${className}`}
    >
      {innerContent}
    </span>
  );
}
