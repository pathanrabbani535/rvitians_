import { useEffect, useState, type MouseEvent } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Code2,
  Cpu,
  Crown,
  ExternalLink,
  Github,
  Globe,
  Heart,
  Laptop,
  Linkedin,
  Palette,
  Server,
  Settings2,
  ShieldCheck,
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react';
import { withBasePath } from '../utils/basePath';
import type {
  AppRoute,
  VanguardHighlightItem,
  VanguardIconKey,
  VanguardMemberRecord,
  VanguardSquadData,
} from '../types/rvitians';
import { normalizeRoutePath } from '../utils/rvitiansLogic';
import {
  buildDefaultVanguardSquad,
  sanitizeVanguardAvatarUrl,
  sanitizeVanguardLinkUrl,
} from '../utils/vanguardDefaults';

interface VanguardSquadSectionProps {
  onNavigate: (
    route: AppRoute,
    options?: { focusId?: string; prefillService?: string; prefillDescription?: string },
  ) => void;
}

const MEMBER_ICONS: Record<VanguardIconKey, LucideIcon> = {
  laptop: Laptop,
  server: Server,
  palette: Palette,
  cogs: Settings2,
  code: Code2,
  cpu: Cpu,
  sparkles: Sparkles,
  shield: ShieldCheck,
};

const HIGHLIGHT_ICONS: Record<VanguardHighlightItem['iconKey'], LucideIcon> = {
  server: Server,
  award: Award,
  shield: ShieldCheck,
  sparkles: Sparkles,
};

function getInitials(name: string): string {
  const parts = name
    .replace(/^(Shri|Smt\.?|Dr\.?|Mr\.?|Ms\.?|Prof\.?)\s+/i, '')
    .split(/[\s.]+/)
    .filter(Boolean);
  if (parts.length === 0) return 'RV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  const fullWords = parts.filter((p) => p.length > 1);
  if (fullWords.length >= 2) {
    return `${fullWords[0][0]}${fullWords[1][0]}`.toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

export function VanguardSquadSection({ onNavigate }: VanguardSquadSectionProps) {
  const [squad, setSquad] = useState<VanguardSquadData>(() => buildDefaultVanguardSquad());
  const [selectedMember, setSelectedMember] = useState<VanguardMemberRecord | null>(null);

  useEffect(() => {
    let active = true;
    fetch(withBasePath('/api/rvit/vanguard'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.ok && data.squad) {
          setSquad(data.squad as VanguardSquadData);
        }
      })
      .catch(() => undefined);

    const onUpdated = (e: Event) => {
      const detail = (e as CustomEvent<VanguardSquadData>).detail;
      if (detail && Array.isArray(detail.members)) {
        setSquad({
          ...detail,
          members: detail.members
            .filter((m) => m.status === 'active')
            .sort((a, b) => a.displayOrder - b.displayOrder),
        });
      }
    };
    window.addEventListener('rvit:vanguard-updated', onUpdated);
    return () => {
      active = false;
      window.removeEventListener('rvit:vanguard-updated', onUpdated);
    };
  }, []);

  useEffect(() => {
    if (!selectedMember) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedMember(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedMember]);

  if (!squad.isVisible) {
    return null;
  }

  function handleSmartLinkClick(e: MouseEvent<HTMLAnchorElement>, rawUrl: string) {
    const safeUrl = sanitizeVanguardLinkUrl(rawUrl);
    if (!safeUrl) {
      e.preventDefault();
      return;
    }
    if (!isExternalUrl(safeUrl)) {
      e.preventDefault();
      const [pathPart, hashPart] = safeUrl.split('#');
      const normalized = normalizeRoutePath(pathPart || '/');
      onNavigate(normalized, hashPart ? { focusId: hashPart } : undefined);
    }
  }

  const activeMembers = squad.members
    .filter((m) => m.status === 'active')
    .sort((a, b) => a.displayOrder - b.displayOrder);
  const mentorAvatar = sanitizeVanguardAvatarUrl(squad.mentor.avatarUrl);
  const mentorCtaUrl = sanitizeVanguardLinkUrl(squad.mentor.ctaUrl);

  return (
    <section
      id="vanguard-dev"
      aria-labelledby="vanguard-squad-heading"
      className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800 bg-gradient-to-b from-[#FAFBFD] via-[#F4F7FC] to-[#FAFBFD] dark:from-[#060B1A] dark:via-[#081026] dark:to-[#050918] py-20 sm:py-24 scroll-mt-24"
    >
      {/* Prestige Ambient Atmospheric Horizon (Champagne Gold + Royal Cobalt) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_62%_42%_at_50%_0%,rgba(245,158,11,0.09),transparent_70%),radial-gradient(ellipse_55%_45%_at_18%_65%,rgba(37,99,235,0.08),transparent_68%),radial-gradient(ellipse_50%_45%_at_85%_80%,rgba(56,189,248,0.08),transparent_65%)] dark:bg-[radial-gradient(ellipse_60%_42%_at_50%_0%,rgba(251,191,36,0.12),transparent_70%),radial-gradient(ellipse_55%_48%_at_16%_62%,rgba(37,99,235,0.18),transparent_70%),radial-gradient(ellipse_50%_45%_at_84%_82%,rgba(56,189,248,0.12),transparent_68%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-50 dark:opacity-35 [background-image:radial-gradient(rgba(148,163,184,0.28)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:radial-gradient(ellipse_80%_75%_at_50%_45%,black_30%,transparent_100%)]"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 space-y-12 sm:space-y-14">
        {/* Editorial Crown Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 text-amber-700 dark:text-amber-300">
              <Crown className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em]">
                {squad.eyebrow}
              </span>
            </div>

            <h2
              id="vanguard-squad-heading"
              className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12] text-balance"
            >
              {squad.title}
            </h2>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              {squad.subtitle}
            </p>
          </div>

          {/* Clean Unboxed Fellowship Metadata */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
              {activeMembers.length} Core {activeMembers.length === 1 ? 'Builder' : 'Builders'}
            </span>
            <span aria-hidden="true">&middot;</span>
            <span>Executive Mentored</span>
            <span aria-hidden="true">&middot;</span>
            <span>Live Production Craft</span>
          </div>
        </div>

        {/* Executive Mentor Prestige Centerpiece */}
        <article className="relative overflow-hidden rounded-3xl border border-amber-300/60 dark:border-amber-400/25 bg-white/95 dark:bg-[#0B142B]/95 shadow-[0_24px_60px_-28px_rgba(15,23,42,0.16)] dark:shadow-[0_28px_70px_-26px_rgba(2,6,23,0.85)]">
          {/* Delicate Champagne Gold to Cobalt Top Shimmer Hairline */}
          <div
            aria-hidden="true"
            className="h-px w-full bg-gradient-to-r from-transparent via-amber-400/90 to-sky-400/80"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.14),transparent_68%)] dark:bg-[radial-gradient(circle,rgba(251,191,36,0.16),transparent_68%)]"
          />

          <div className="relative p-7 sm:p-9 lg:p-10 grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-8 items-center">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
              {/* Regal Mentor Monogram / Portrait Crest */}
              <div className="relative shrink-0">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full p-[3px] bg-gradient-to-br from-amber-400 via-amber-200 to-blue-600 shadow-[0_12px_30px_-10px_rgba(245,158,11,0.45)]">
                  {mentorAvatar ? (
                    <img
                      src={mentorAvatar}
                      alt={squad.mentor.name}
                      className="w-full h-full rounded-full object-cover bg-slate-900"
                    />
                  ) : (
                    <div className="w-full h-full rounded-full bg-gradient-to-br from-[#0B1633] via-[#132554] to-[#1D4ED8] flex items-center justify-center text-amber-200 font-display text-xl sm:text-2xl font-bold tracking-tight">
                      {getInitials(squad.mentor.name)}
                    </div>
                  )}
                </div>
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-white dark:bg-[#0B142B] border border-amber-300 dark:border-amber-400/50 flex items-center justify-center text-amber-600 dark:text-amber-300 shadow-sm"
                >
                  <Crown className="w-3.5 h-3.5" />
                </span>
              </div>

              <div className="space-y-2 max-w-2xl">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-700 dark:text-amber-300">
                  {squad.mentor.badge}
                </p>
                <div className="space-y-0.5">
                  <h3 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                    {squad.mentor.name}
                  </h3>
                  <p className="text-sm font-medium text-blue-700 dark:text-sky-300">
                    {squad.mentor.role}
                  </p>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                  {squad.mentor.statement}
                </p>
              </div>
            </div>

            {/* Mentorship Pledge & Active CTA */}
            <div className="lg:pl-8 lg:border-l lg:border-slate-200/90 dark:lg:border-slate-800 flex flex-col items-start lg:items-end justify-center gap-4">
              <div className="space-y-1 lg:text-right">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                  <Heart className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{squad.mentor.pledge}</span>
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Direct guidance from architecture to live launch
                </p>
              </div>

              {mentorCtaUrl && squad.mentor.ctaLabel && (
                <a
                  href={mentorCtaUrl}
                  target={isExternalUrl(mentorCtaUrl) ? '_blank' : undefined}
                  rel={isExternalUrl(mentorCtaUrl) ? 'noopener noreferrer' : undefined}
                  onClick={(e) => handleSmartLinkClick(e, mentorCtaUrl)}
                  className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all whitespace-nowrap"
                >
                  <span>{squad.mentor.ctaLabel}</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </a>
              )}
            </div>
          </div>
        </article>

        {/* Core Developers Prestigious Roster Grid */}
        {activeMembers.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {activeMembers.map((member) => {
              const Icon = MEMBER_ICONS[member.iconKey] || Laptop;
              const avatar = sanitizeVanguardAvatarUrl(member.avatarUrl);
              const builtUrl = sanitizeVanguardLinkUrl(member.builtUrl);
              const githubUrl = sanitizeVanguardLinkUrl(member.githubUrl);
              const linkedinUrl = sanitizeVanguardLinkUrl(member.linkedinUrl);
              const portfolioUrl = sanitizeVanguardLinkUrl(member.portfolioUrl);

              return (
                <article
                  key={member.id}
                  onClick={() => setSelectedMember(member)}
                  className="group relative cursor-pointer rounded-2xl border border-slate-200/90 dark:border-slate-800/90 bg-white/95 dark:bg-[#0B1328]/95 p-6 flex flex-col justify-between gap-6 shadow-[0_14px_36px_-22px_rgba(15,23,42,0.14)] dark:shadow-[0_18px_42px_-22px_rgba(2,6,23,0.75)] hover:-translate-y-1.5 hover:border-amber-400/80 dark:hover:border-amber-400/55 hover:shadow-[0_24px_50px_-20px_rgba(37,99,235,0.2)] transition-all duration-300"
                >
                  {/* Subtle Top Warm Shimmer Line on Hover */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  />

                  {/* Top Portrait Crest & Identity */}
                  <div className="space-y-5">
                    <div className="flex flex-col items-center text-center space-y-3.5 pt-1">
                      <div className="relative">
                        <div className="w-[78px] h-[78px] rounded-full p-[2.5px] bg-gradient-to-br from-amber-300 via-sky-300 to-blue-600 dark:from-amber-400/90 dark:via-sky-400/80 dark:to-blue-600 shadow-[0_10px_24px_-10px_rgba(37,99,235,0.38)] group-hover:scale-[1.03] transition-transform duration-300">
                          {avatar ? (
                            <img
                              src={avatar}
                              alt={member.name}
                              className="w-full h-full rounded-full object-cover bg-slate-900"
                            />
                          ) : (
                            <div className="w-full h-full rounded-full bg-gradient-to-br from-[#0E1B3D] via-[#152B61] to-[#1E3A8A] flex items-center justify-center text-amber-100 font-display text-lg font-bold tracking-wide">
                              {getInitials(member.name)}
                            </div>
                          )}
                        </div>
                        <span
                          aria-hidden="true"
                          className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-white dark:bg-[#0D1730] border border-slate-200 dark:border-slate-700 group-hover:border-amber-400/80 flex items-center justify-center text-blue-600 dark:text-sky-300 shadow-sm transition-colors"
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h3 className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-sky-300 transition-colors">
                          {member.name}
                        </h3>
                        <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                          {member.role}
                        </p>
                        {member.cohort && (
                          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {member.cohort}
                          </p>
                        )}
                      </div>
                    </div>

                    <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed text-center line-clamp-3">
                      {member.bio}
                    </p>

                    {member.specialties.length > 0 && (
                      <p className="font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400 text-center truncate">
                        {member.specialties.slice(0, 3).join(' · ')}
                      </p>
                    )}
                  </div>

                  {/* Bottom Signature Build & Active Links */}
                  <div className="space-y-3.5 pt-4 border-t border-slate-100 dark:border-slate-800/90">
                    {member.builtTitle && (
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-500 dark:text-slate-400 shrink-0">Built</span>
                        {builtUrl ? (
                          <a
                            href={builtUrl}
                            target={isExternalUrl(builtUrl) ? '_blank' : undefined}
                            rel={isExternalUrl(builtUrl) ? 'noopener noreferrer' : undefined}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSmartLinkClick(e, builtUrl);
                            }}
                            className="inline-flex items-center gap-1 font-semibold text-slate-900 dark:text-white hover:text-blue-700 dark:hover:text-sky-300 transition-colors truncate"
                          >
                            <span className="truncate">{member.builtTitle}</span>
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="font-semibold text-slate-900 dark:text-white truncate">
                            {member.builtTitle}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <div className="flex items-center gap-1.5">
                        {githubUrl && (
                          <a
                            href={githubUrl}
                            target={isExternalUrl(githubUrl) ? '_blank' : undefined}
                            rel={isExternalUrl(githubUrl) ? 'noopener noreferrer' : undefined}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSmartLinkClick(e, githubUrl);
                            }}
                            aria-label={`${member.name} on GitHub`}
                            title="GitHub"
                            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-sky-300 hover:border-blue-300 dark:hover:border-sky-500/60 transition-colors"
                          >
                            <Github className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        )}
                        {linkedinUrl && (
                          <a
                            href={linkedinUrl}
                            target={isExternalUrl(linkedinUrl) ? '_blank' : undefined}
                            rel={isExternalUrl(linkedinUrl) ? 'noopener noreferrer' : undefined}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSmartLinkClick(e, linkedinUrl);
                            }}
                            aria-label={`${member.name} on LinkedIn`}
                            title="LinkedIn"
                            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-sky-300 hover:border-blue-300 dark:hover:border-sky-500/60 transition-colors"
                          >
                            <Linkedin className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        )}
                        {portfolioUrl && (
                          <a
                            href={portfolioUrl}
                            target={isExternalUrl(portfolioUrl) ? '_blank' : undefined}
                            rel={isExternalUrl(portfolioUrl) ? 'noopener noreferrer' : undefined}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSmartLinkClick(e, portfolioUrl);
                            }}
                            aria-label={`${member.name} portfolio`}
                            title="Portfolio & Work"
                            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-sky-300 hover:border-blue-300 dark:hover:border-sky-500/60 transition-colors"
                          >
                            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedMember(member);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-sky-400 hover:text-amber-700 dark:hover:text-amber-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded px-1 py-0.5"
                      >
                        <span>Profile</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Infrastructure & Stipend Fellowship Highlights (Clean Editorial Hairline Grid) */}
        {squad.highlights.length > 0 && (
          <div className="pt-8 border-t border-slate-200/90 dark:border-slate-800/90 grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
            {squad.highlights.map((hl) => {
              const HlIcon = HIGHLIGHT_ICONS[hl.iconKey] || Sparkles;
              return (
                <div key={hl.id} className="flex items-start gap-4">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl shrink-0 bg-white dark:bg-[#0D1730] border border-slate-200 dark:border-slate-800 text-amber-600 dark:text-amber-300 shadow-sm">
                    <HlIcon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {hl.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {hl.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Warm Prestigious Builder Spotlight Modal */}
      {selectedMember && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="vanguard-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
          onClick={() => setSelectedMember(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg rounded-3xl border border-amber-300/60 dark:border-amber-400/30 bg-white dark:bg-[#0B1328] shadow-2xl overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="h-1 w-full bg-gradient-to-r from-blue-600 via-amber-400 to-sky-400"
            />
            <button
              type="button"
              onClick={() => setSelectedMember(null)}
              aria-label="Close builder spotlight"
              className="absolute top-4 right-4 w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="p-7 sm:p-8 space-y-6">
              <div className="flex items-center gap-4 pr-8">
                <div className="w-16 h-16 rounded-full p-[2.5px] bg-gradient-to-br from-amber-300 via-sky-300 to-blue-600 shrink-0">
                  {sanitizeVanguardAvatarUrl(selectedMember.avatarUrl) ? (
                    <img
                      src={sanitizeVanguardAvatarUrl(selectedMember.avatarUrl)}
                      alt={selectedMember.name}
                      className="w-full h-full rounded-full object-cover bg-slate-900"
                    />
                  ) : (
                    <div className="w-full h-full rounded-full bg-gradient-to-br from-[#0E1B3D] to-[#1E3A8A] flex items-center justify-center text-amber-100 font-display text-lg font-bold">
                      {getInitials(selectedMember.name)}
                    </div>
                  )}
                </div>

                <div className="space-y-0.5 min-w-0">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-amber-700 dark:text-amber-300">
                    Vanguard Core Builder
                  </p>
                  <h3
                    id="vanguard-modal-title"
                    className="font-display text-2xl font-bold text-slate-900 dark:text-white truncate"
                  >
                    {selectedMember.name}
                  </h3>
                  <p className="text-sm font-medium text-blue-700 dark:text-sky-300">
                    {selectedMember.role}
                    {selectedMember.cohort ? ` · ${selectedMember.cohort}` : ''}
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {selectedMember.bio}
              </p>

              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800 text-sm">
                {selectedMember.builtTitle && (
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400">Flagship Build</span>
                    {sanitizeVanguardLinkUrl(selectedMember.builtUrl) ? (
                      <a
                        href={sanitizeVanguardLinkUrl(selectedMember.builtUrl)}
                        target={isExternalUrl(sanitizeVanguardLinkUrl(selectedMember.builtUrl)) ? '_blank' : undefined}
                        rel={isExternalUrl(sanitizeVanguardLinkUrl(selectedMember.builtUrl)) ? 'noopener noreferrer' : undefined}
                        onClick={(e) => {
                          setSelectedMember(null);
                          handleSmartLinkClick(e, selectedMember.builtUrl);
                        }}
                        className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-sky-300 hover:underline"
                      >
                        <span>{selectedMember.builtTitle}</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {selectedMember.builtTitle}
                      </span>
                    )}
                  </div>
                )}

                {selectedMember.specialties.length > 0 && (
                  <div className="flex items-start justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400 shrink-0">Craft Focus</span>
                    <span className="font-mono text-xs text-slate-700 dark:text-slate-200 text-right">
                      {selectedMember.specialties.join(' · ')}
                    </span>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {sanitizeVanguardLinkUrl(selectedMember.githubUrl) && (
                    <a
                      href={sanitizeVanguardLinkUrl(selectedMember.githubUrl)}
                      target={isExternalUrl(sanitizeVanguardLinkUrl(selectedMember.githubUrl)) ? '_blank' : undefined}
                      rel={isExternalUrl(sanitizeVanguardLinkUrl(selectedMember.githubUrl)) ? 'noopener noreferrer' : undefined}
                      onClick={(e) => handleSmartLinkClick(e, selectedMember.githubUrl)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition-colors"
                    >
                      <Github className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>GitHub</span>
                    </a>
                  )}
                  {sanitizeVanguardLinkUrl(selectedMember.linkedinUrl) && (
                    <a
                      href={sanitizeVanguardLinkUrl(selectedMember.linkedinUrl)}
                      target={isExternalUrl(sanitizeVanguardLinkUrl(selectedMember.linkedinUrl)) ? '_blank' : undefined}
                      rel={isExternalUrl(sanitizeVanguardLinkUrl(selectedMember.linkedinUrl)) ? 'noopener noreferrer' : undefined}
                      onClick={(e) => handleSmartLinkClick(e, selectedMember.linkedinUrl)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition-colors"
                    >
                      <Linkedin className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>LinkedIn</span>
                    </a>
                  )}
                  {sanitizeVanguardLinkUrl(selectedMember.portfolioUrl) && (
                    <a
                      href={sanitizeVanguardLinkUrl(selectedMember.portfolioUrl)}
                      target={isExternalUrl(sanitizeVanguardLinkUrl(selectedMember.portfolioUrl)) ? '_blank' : undefined}
                      rel={isExternalUrl(sanitizeVanguardLinkUrl(selectedMember.portfolioUrl)) ? 'noopener noreferrer' : undefined}
                      onClick={(e) => {
                        setSelectedMember(null);
                        handleSmartLinkClick(e, selectedMember.portfolioUrl);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition-colors"
                    >
                      <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Work</span>
                    </a>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedMember(null);
                    onNavigate('/chat');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-semibold transition-colors"
                >
                  <span>Build With Our Squad</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
