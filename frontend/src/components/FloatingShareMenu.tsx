import { useEffect, useId, useRef, useState } from 'react';
import { ArrowUpRight, ChevronUp, Share2, Users, X } from 'lucide-react';
import type { SocialLinkItem, SocialPlatformId } from '../types/rvitians';
import { getVisibleSocialLinks } from '../utils/rvitiansLogic';
import { SnowCapOverlay, type SeasonalAtmosphereMode } from './SeasonalSnowfall';

const SOCIAL_SUBTITLES: Record<SocialPlatformId, string> = {
  instagram: 'Follow our journey',
  facebook: 'Join our community',
  youtube: 'Watch our insights',
  github: 'Explore our code',
  linkedin: 'Connect professionally',
  whatsapp: 'Get real-time updates',
};

export function SocialBrandIcon({
  id,
  className = 'w-5 h-5',
}: {
  id: SocialPlatformId;
  className?: string;
}) {
  const uid = useId();
  const igGradId = `rvit-ig-grad-${uid}`;

  switch (id) {
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={igGradId} x1="2" y1="22" x2="22" y2="2" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F58529" />
              <stop offset="45%" stopColor="#DD2A7B" />
              <stop offset="80%" stopColor="#8134AF" />
              <stop offset="100%" stopColor="#515BD4" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="20" height="20" rx="5.5" fill={`url(#${igGradId})`} />
          <rect x="6.5" y="6.5" width="11" height="11" rx="3.2" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="12" cy="12" r="2.7" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="15.8" cy="8.2" r="0.9" fill="#FFFFFF" />
        </svg>
      );

    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#1877F2" />
          <path
            fill="#FFFFFF"
            d="M15.1 12.6l.44-2.85h-2.74V7.9c0-.78.38-1.54 1.6-1.54h1.24V3.93s-1.12-.19-2.2-.19c-2.25 0-3.72 1.36-3.72 3.83v2.18H7.2v2.85h2.52v6.9a10.2 10.2 0 003.08 0v-6.9h2.3z"
          />
        </svg>
      );

    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#FF0000"
            d="M21.58 7.19a2.75 2.75 0 00-1.94-1.94C17.93 4.8 12 4.8 12 4.8s-5.93 0-7.64.45a2.75 2.75 0 00-1.94 1.94C2 8.9 2 12 2 12s0 3.1.42 4.81a2.75 2.75 0 001.94 1.94c1.71.45 7.64.45 7.64.45s5.93 0 7.64-.45a2.75 2.75 0 001.94-1.94C22 15.1 22 12 22 12s0-3.1-.42-4.81z"
          />
          <polygon fill="#FFFFFF" points="10,15.1 15.4,12 10,8.9" />
        </svg>
      );

    case 'github':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="10" fill="#181717" />
          <path
            fill="#FFFFFF"
            d="M12 3.2A8.8 8.8 0 003.2 12c0 3.89 2.52 7.19 6.02 8.36.44.08.6-.19.6-.42v-1.49c-2.45.53-2.96-1.18-2.96-1.18-.4-1.02-.98-1.29-.98-1.29-.8-.55.06-.54.06-.54.88.06 1.35.91 1.35.91.79 1.35 2.06.96 2.56.73.08-.57.31-.96.56-1.18-1.95-.22-4.01-.98-4.01-4.34 0-.96.34-1.74.91-2.36-.09-.22-.39-1.12.09-2.33 0 0 .74-.24 2.42.9a8.44 8.44 0 014.4 0c1.68-1.14 2.42-.9 2.42-.9.48 1.21.18 2.11.09 2.33.57.62.91 1.4.91 2.36 0 3.37-2.06 4.12-4.02 4.34.32.27.6.81.6 1.63v2.42c0 .23.16.51.6.42A8.8 8.8 0 0020.8 12 8.8 8.8 0 0012 3.2z"
          />
        </svg>
      );

    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4.5" fill="#0A66C2" />
          <path
            fill="#FFFFFF"
            d="M7.5 9.8h2.2v7.1H7.5V9.8zm1.1-3.5a1.28 1.28 0 110 2.56 1.28 1.28 0 010-2.56zm2.9 3.5h2.1v.97h.03c.29-.55 1.01-1.13 2.08-1.13 2.22 0 2.63 1.46 2.63 3.36v3.9h-2.2v-3.46c0-.83-.02-1.89-1.15-1.89-1.16 0-1.33.9-1.33 1.83v3.52H11.5V9.8z"
          />
        </svg>
      );

    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#25D366"
            d="M12 2a9.9 9.9 0 00-8.54 14.92L2 22l5.23-1.37A9.92 9.92 0 1012 2z"
          />
          <path
            fill="#FFFFFF"
            d="M16.95 14.37c-.27-.14-1.6-.79-1.85-.88-.25-.09-.43-.14-.61.14-.18.27-.7.88-.86 1.06-.16.18-.32.2-.59.07-.27-.14-1.14-.42-2.17-1.34-.8-.71-1.34-1.6-1.5-1.87-.16-.27-.02-.42.12-.55.12-.12.27-.32.41-.48.14-.16.18-.27.27-.45.09-.18.05-.34-.02-.48-.07-.14-.61-1.47-.84-2.01-.22-.53-.44-.46-.61-.47h-.52c-.18 0-.47.07-.72.34-.25.27-.95.93-.95 2.26 0 1.33.97 2.62 1.11 2.8.14.18 1.91 2.91 4.62 4.08.65.28 1.15.45 1.54.57.65.21 1.24.18 1.71.11.52-.08 1.6-.65 1.83-1.28.23-.63.23-1.17.16-1.28-.07-.11-.25-.18-.52-.32z"
          />
        </svg>
      );
  }
}

interface FloatingShareMenuProps {
  links: readonly SocialLinkItem[];
  snowActive?: boolean;
  seasonMode?: SeasonalAtmosphereMode;
}

export function FloatingShareMenu({ links, snowActive = false, seasonMode = 'auto' }: FloatingShareMenuProps) {
  const [open, setOpen] = useState(false);
  const [hoveredId, setHoveredId] = useState<SocialPlatformId | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const visibleLinks = getVisibleSocialLinks(links);
  const highlightedId = hoveredId ?? visibleLinks[0]?.id ?? null;

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (visibleLinks.length === 0) {
    return null;
  }

  return (
    <div ref={containerRef} className="relative flex flex-col items-end">
      {/* Upward-Opening Glassmorphic Social Channels Widget + Text Message Callout */}
      <div
        id="rvit-share-menu"
        role="menu"
        aria-label="RVITians Official Social Channels"
        aria-hidden={!open}
        className={`absolute bottom-full right-0 mb-3.5 origin-bottom-right transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open
            ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
            : 'opacity-0 translate-y-3 scale-95 pointer-events-none'
        }`}
      >
        {/* Mobile-safe Text Message Callout above widget */}
        <div
          aria-hidden={!open}
          className="sm:hidden mb-2.5 flex justify-end pr-1"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/95 dark:bg-[#0D1730]/95 backdrop-blur-xl border border-indigo-100/90 dark:border-blue-500/35 shadow-[0_12px_30px_-8px_rgba(37,99,235,0.28)]">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 leading-tight">
              Stay connected with RVITians
            </span>
            <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0 text-blue-600 dark:text-sky-400" fill="currentColor" aria-hidden="true">
              <path d="M10 17.5s-6.5-4.1-8.1-8.2C.9 6.7 2.5 3.8 5.4 3.4c1.8-.3 3.5.6 4.6 2 1.1-1.4 2.8-2.3 4.6-2 2.9.4 4.5 3.3 3.5 5.9-1.6 4.1-8.1 8.2-8.1 8.2z" />
            </svg>
          </div>
        </div>

        <div className="relative">
          {/* Desktop Floating Text Message Callout + Subtle Curved Connector (No floating icons next to widget) */}
          <div
            aria-hidden="true"
            className={`hidden sm:flex flex-col items-end absolute right-full top-8 mr-3.5 pointer-events-none transition-all duration-500 delay-75 ${
              open ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-3'
            }`}
          >
            <div className="-rotate-2 px-4 py-2.5 rounded-2xl bg-white/95 dark:bg-[#0E1833]/95 backdrop-blur-xl border border-indigo-100/95 dark:border-blue-500/35 shadow-[0_16px_40px_-10px_rgba(37,99,235,0.28)] dark:shadow-[0_18px_42px_-10px_rgba(37,99,235,0.45)] w-[172px]">
              <p className="text-[13px] font-semibold tracking-tight text-slate-800 dark:text-slate-100 leading-snug">
                Stay connected
                <br />
                <span className="inline-flex items-center gap-1.5">
                  <span>with RVITians</span>
                  <svg
                    viewBox="0 0 20 20"
                    className="w-3.5 h-3.5 inline-block text-blue-600 dark:text-sky-400 shrink-0"
                    fill="currentColor"
                  >
                    <path d="M10 17.5s-6.5-4.1-8.1-8.2C.9 6.7 2.5 3.8 5.4 3.4c1.8-.3 3.5.6 4.6 2 1.1-1.4 2.8-2.3 4.6-2 2.9.4 4.5 3.3 3.5 5.9-1.6 4.1-8.1 8.2-8.1 8.2z" />
                  </svg>
                </span>
              </p>
            </div>
            {/* Delicate curved tether from message bubble into widget card */}
            <svg
              viewBox="0 0 64 26"
              fill="none"
              className="w-14 h-6 -mt-0.5 -mr-3 text-blue-500/60 dark:text-sky-400/65"
            >
              <path
                d="M10 2 C 18 18, 38 20, 58 17"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <circle cx="59" cy="17" r="2.5" fill="currentColor" />
            </svg>
          </div>

          {/* Main Luminous Widget Card */}
          <div className="relative w-[300px] sm:w-[336px] rounded-[26px] border border-indigo-100/95 dark:border-blue-500/30 bg-white/95 dark:bg-[#0B1226]/95 backdrop-blur-2xl shadow-[0_26px_64px_-14px_rgba(37,99,235,0.28),0_0_0_1px_rgba(255,255,255,0.85)_inset] dark:shadow-[0_26px_68px_-12px_rgba(15,23,42,0.85),0_0_36px_-8px_rgba(59,130,246,0.34)] p-4 overflow-hidden">
            {/* Soft Internal Ambient Luminance */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-10 w-44 h-44 rounded-full bg-blue-400/15 dark:bg-blue-500/15 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-12 -left-10 w-44 h-44 rounded-full bg-indigo-400/15 dark:bg-indigo-500/15 blur-2xl"
            />

            {/* Header: Community Badge + Official Social Channels + Live Chip */}
            <div className="relative z-10 flex items-center justify-between gap-2 pb-3.5 px-1">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-50 to-indigo-100/90 dark:from-blue-950/90 dark:to-indigo-950/90 border border-indigo-200/70 dark:border-blue-500/35 flex items-center justify-center text-blue-600 dark:text-sky-400 shadow-[0_4px_14px_-4px_rgba(37,99,235,0.3)] shrink-0">
                  <Users className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[14px] sm:text-[15px] font-bold tracking-tight text-slate-900 dark:text-white leading-[1.2]">
                    Official Social
                    <br />
                    Channels
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                tabIndex={open ? 0 : -1}
                aria-label="Collapse social channels"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200/90 dark:border-slate-700/85 bg-slate-50/95 dark:bg-slate-900/90 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-xs hover:border-blue-400/80 dark:hover:border-sky-400/70 transition-colors shrink-0"
              >
                <span
                  className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)]"
                  aria-hidden="true"
                />
                <span className="tabular-nums">{visibleLinks.length} Live</span>
                <ChevronUp className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              </button>
            </div>

            {/* Social Channel Rows */}
            <div
              className="relative z-10 space-y-0.5"
              onMouseLeave={() => setHoveredId(null)}
            >
              {visibleLinks.map((item) => {
                const isHighlighted = item.id === highlightedId;
                const subtitle = SOCIAL_SUBTITLES[item.id] ?? 'Connect with RVITians';

                return (
                  <a
                    key={item.id}
                    role="menuitem"
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabIndex={open ? 0 : -1}
                    onMouseEnter={() => setHoveredId(item.id)}
                    onFocus={() => setHoveredId(item.id)}
                    onClick={() => setOpen(false)}
                    className={`group relative flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl transition-all duration-200 ${
                      isHighlighted
                        ? 'bg-gradient-to-br from-white via-[#F4F6FF] to-[#EAEEFF] dark:from-[#132043] dark:via-[#111C3B] dark:to-[#18264E] border border-indigo-200/80 dark:border-blue-400/35 shadow-[0_12px_28px_-10px_rgba(37,99,235,0.3)] dark:shadow-[0_14px_30px_-10px_rgba(37,99,235,0.45)]'
                        : 'border border-transparent hover:bg-slate-50/90 dark:hover:bg-slate-800/45'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                          isHighlighted
                            ? 'drop-shadow-[0_4px_10px_rgba(37,99,235,0.2)]'
                            : ''
                        }`}
                      >
                        <SocialBrandIcon id={item.id} className="w-8 h-8 object-contain" />
                      </span>
                      <span className="min-w-0 flex flex-col">
                        <span className="text-[13.5px] font-bold tracking-tight text-slate-900 dark:text-white leading-tight truncate">
                          {item.label}
                        </span>
                        <span className="text-[11.5px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5 truncate">
                          {subtitle}
                        </span>
                      </span>
                    </span>

                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all duration-200 border ${
                        isHighlighted
                          ? 'bg-white dark:bg-[#0D1731] border-indigo-200/90 dark:border-blue-400/45 text-blue-600 dark:text-sky-300 shadow-[0_4px_12px_-3px_rgba(37,99,235,0.28)]'
                          : 'bg-slate-50/90 dark:bg-slate-900/80 border-slate-200/80 dark:border-slate-700/80 text-blue-600 dark:text-sky-400 group-hover:border-blue-400 dark:group-hover:border-sky-400'
                      }`}
                    >
                      <ArrowUpRight
                        className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </span>

                    {/* Subtle divider between non-highlighted rows */}
                    {!isHighlighted && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-3.5 bottom-0 h-px bg-slate-200/65 dark:bg-slate-800/75 group-last:hidden"
                      />
                    )}
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Follow Us Trigger Pill + Curved Connector Arrow When Open */}
      <div className="relative flex items-center">
        {open && (
          <svg
            aria-hidden="true"
            viewBox="0 0 18 32"
            fill="none"
            className="hidden sm:block absolute left-full ml-0.5 bottom-3 w-3.5 h-6 text-blue-500/85 dark:text-sky-400/90 pointer-events-none"
          >
            <path
              d="M1 28 C 10 26, 13 17, 10 4"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M6.5 8 L 10 3.5 L 14 7.5"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}

        <button
          id="rvitShareFloatingBtn"
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-controls="rvit-share-menu"
          aria-label={open ? 'Close follow us menu' : 'Open follow us menu'}
          title="Follow RVITians"
          className={`group relative inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-[13px] font-bold transition-all duration-300 ${
            open
              ? 'bg-gradient-to-r from-[#2563EB] via-[#4F46E5] to-[#6D28D9] text-white border border-sky-300/70 shadow-[0_10px_28px_-5px_rgba(79,70,229,0.68),inset_0_1px_0_rgba(255,255,255,0.35)] scale-[1.02]'
              : 'bg-white/95 dark:bg-[#0D162B]/95 backdrop-blur-md text-slate-800 dark:text-slate-100 border border-indigo-200/80 dark:border-blue-500/40 shadow-[0_10px_26px_-8px_rgba(37,99,235,0.28)] hover:border-blue-500 dark:hover:border-sky-400 hover:text-blue-700 dark:hover:text-sky-300 hover:scale-[1.03] hover:shadow-[0_14px_30px_-6px_rgba(56,189,248,0.42)] active:scale-95'
          }`}
        >
          <SnowCapOverlay active={snowActive} mode={seasonMode} />
          {open ? (
            <X className="w-4 h-4 shrink-0 transition-transform duration-300 rotate-90" aria-hidden="true" />
          ) : (
            <Share2
              className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-12"
              aria-hidden="true"
            />
          )}
          <span>Follow Us</span>
        </button>
      </div>
    </div>
  );
}
