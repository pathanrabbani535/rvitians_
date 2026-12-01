import { useEffect, useState } from 'react';
import { ArrowRight, Users } from 'lucide-react';
import {
  getPortfolioOverlayFrame,
  PORTFOLIO_CASE_STUDIES,
  PORTFOLIO_FILTER_GROUPS,
  resolvePortfolioImage,
} from '../data/siteData';
import type { PortfolioCaseStudy } from '../types/rvitians';
import { filterByCategory, isValidHttpUrl } from '../utils/rvitiansLogic';
import { classifyPortfolioBuilders } from '../utils/teamRoster';
import { ResilientImage } from '../components/ResilientImage';
import { withBasePath } from '../utils/basePath';

interface PortfolioPageProps {
  onSelectProject: (project: PortfolioCaseStudy) => void;
}

export function PortfolioPage({ onSelectProject }: PortfolioPageProps) {
  const [filter, setFilter] = useState<string>('All');
  const [projects, setProjects] = useState<PortfolioCaseStudy[]>(PORTFOLIO_CASE_STUDIES);

  useEffect(() => {
    let active = true;
    fetch(withBasePath('/api/rvit/portfolio'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.ok || !Array.isArray(data.portfolio) || data.portfolio.length === 0) {
          return;
        }
        const mapped: PortfolioCaseStudy[] = data.portfolio.map(
          (item: Omit<PortfolioCaseStudy, 'image' | 'imageAlt'>) => {
            const media = resolvePortfolioImage(`${item.slug || item.id} ${item.name}`, item.filterGroup);
            return {
              ...item,
              features: Array.isArray(item.features) ? item.features : [],
              stack: Array.isArray(item.stack) ? item.stack : [],
              teamMembers: Array.isArray(item.teamMembers) ? item.teamMembers : [],
              liveUrl: item.liveUrl && isValidHttpUrl(item.liveUrl) ? item.liveUrl : '',
              githubUrl: item.githubUrl && isValidHttpUrl(item.githubUrl) ? item.githubUrl : '',
              image: media.image,
              imageAlt: media.imageAlt,
            };
          },
        );
        setProjects(mapped);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const filterGroups = Array.from(
    new Set([
      ...PORTFOLIO_FILTER_GROUPS,
      ...projects.map((p) => p.filterGroup).filter((g): g is string => Boolean(g && g.trim())),
    ]),
  );
  const visibleProjects = filterByCategory(projects, filter);

  return (
    <div>
      <section className="bg-slate-50 dark:bg-[#070B14] border-b border-slate-200 dark:border-slate-800 py-16 bg-architectural-grid">
        <div className="max-w-7xl mx-auto px-6 space-y-4">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400">
            Things We&apos;ve Built
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white max-w-3xl text-balance">
            Work Crafted With Care &amp; Real Purpose
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            Every project here started with a real conversation and a genuine need. Explore the global healthcare, EdTech, AgriTech, and digital forensics platforms engineered by RVITians.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Portfolio Categories">
            {filterGroups.map((group) => {
              const active = filter === group;
              return (
                <button
                  key={group}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(group)}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white dark:bg-[#0B1120] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-400'
                  }`}
                >
                  {group}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleProjects.map((proj) => {
              const frame = getPortfolioOverlayFrame(`${proj.image} ${proj.slug || proj.id} ${proj.name}`, 'card');
              const builders = classifyPortfolioBuilders(proj.teamMembers);
              return (
                <article
                  key={proj.id}
                  onClick={() => onSelectProject(proj)}
                  className={`group relative rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-blue-500/80 dark:hover:border-sky-400/75 hover:shadow-[0_0_28px_-8px_rgba(37,99,235,0.45)] overflow-hidden h-[340px] sm:h-[360px] flex flex-col justify-end cursor-pointer transition-all duration-300 ${frame.cardBg}`}
                >
                  {/* Full-Background Project Visual (No color fade overlay) */}
                  <div className={`absolute ${frame.imgWrap} pointer-events-none`}>
                    <ResilientImage
                      src={proj.image}
                      alt={proj.imageAlt}
                      fallbackTitle={proj.name}
                      className={`${frame.imgClass} transition-transform duration-500 group-hover:scale-[1.03]`}
                    />
                  </div>

                  {/* Minimal Foreground: Project Name, Tech Stack, Builders & Explore */}
                  <div className={`relative z-10 px-5 py-4 flex items-end justify-between gap-3 ${frame.footerScrim}`}>
                    <div className="min-w-0 space-y-1">
                      <h2
                        className={`text-lg font-bold leading-snug truncate ${
                          frame.isDarkSurface
                            ? 'text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.92)]'
                            : 'text-slate-950'
                        }`}
                      >
                        {proj.name}
                      </h2>
                      {proj.stack && proj.stack.length > 0 && (
                        <p
                          className={`font-mono text-[11px] truncate ${
                            frame.isDarkSurface
                              ? 'text-slate-100 drop-shadow-[0_1px_8px_rgba(0,0,0,0.92)]'
                              : 'text-slate-600'
                          }`}
                        >
                          {proj.stack.join(' · ')}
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

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectProject(proj);
                      }}
                      className={`inline-flex items-center gap-1 text-xs font-semibold hover:underline whitespace-nowrap shrink-0 ${
                        frame.isDarkSurface
                          ? 'text-sky-300 hover:text-white drop-shadow-[0_1px_8px_rgba(0,0,0,0.92)]'
                          : 'text-blue-700 hover:text-blue-900'
                      }`}
                    >
                      <span>Explore</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
