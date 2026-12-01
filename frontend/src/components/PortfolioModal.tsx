import { useEffect } from 'react';
import { ArrowRight, ExternalLink, Github, Users, X } from 'lucide-react';
import { getPortfolioMediaFrame } from '../data/siteData';
import type { PortfolioCaseStudy } from '../types/rvitians';
import { isValidHttpUrl } from '../utils/rvitiansLogic';
import {
  classifyPortfolioBuilders,
  getTeamRoleByName,
  INITIAL_TEAM_GROUPS,
  RVIT_TEAM_ROSTER,
} from '../utils/teamRoster';
import { ResilientImage } from './ResilientImage';

interface PortfolioModalProps {
  project: PortfolioCaseStudy | null;
  onClose: () => void;
  onStartSimilar: (project: PortfolioCaseStudy) => void;
}

export function PortfolioModal({ project, onClose, onStartSimilar }: PortfolioModalProps) {
  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  const hasLive = Boolean(project.liveUrl && isValidHttpUrl(project.liveUrl));
  const hasRepo = Boolean(project.githubUrl && isValidHttpUrl(project.githubUrl));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="portfolio-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-blue-700 dark:text-blue-400 font-semibold">
              {project.categoryLabel}
            </p>
            <h2 id="portfolio-modal-title" className="text-xl font-bold text-slate-900 dark:text-white mt-1">
              {project.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close project story"
            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {(() => {
            const frame = getPortfolioMediaFrame(project.slug || project.id, 'modal');
            return (
              <div
                className={`h-52 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 ${frame.containerClass}`}
              >
                <ResilientImage
                  src={project.image}
                  alt={project.imageAlt}
                  fallbackTitle={project.name}
                  className={frame.imgClass}
                />
              </div>
            );
          })()}

          {(hasLive || hasRepo) && (
            <div className="flex flex-wrap items-center gap-3">
              {hasLive && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Visit Live Site</span>
                </a>
              )}
              {hasRepo && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-blue-500 text-xs font-semibold transition-colors"
                >
                  <Github className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>View Repository</span>
                </a>
              )}
            </div>
          )}

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              The Story
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {project.summary}
            </p>
            {project.problemContext && (
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {project.problemContext}
              </p>
            )}
          </div>

          {project.technicalImplementation && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                How We Built It
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {project.technicalImplementation}
              </p>
            </div>
          )}

          {project.features && project.features.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4 space-y-2">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
                What It Brings to the Table
              </h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                {project.features.map((feat) => (
                  <li key={feat}>{feat}</li>
                ))}
              </ul>
            </div>
          )}

          {project.teamMembers && project.teamMembers.length > 0 && (() => {
            const builderSummary = classifyPortfolioBuilders(project.teamMembers);
            return (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    Built By ({builderSummary.mode === 'team' ? 'Team Delivery' : 'Individual Engineers'})
                  </h3>
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                  {builderSummary.mode === 'team' ? 'Team Build' : 'Person / Pod'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {project.teamMembers.map((member) => {
                  const matchedTeam = INITIAL_TEAM_GROUPS.find(
                    (t) => t.name.trim().toLowerCase() === member.trim().toLowerCase(),
                  );
                  const teamMemberNames = matchedTeam
                    ? matchedTeam.memberRollNumbers
                        .map((roll) => RVIT_TEAM_ROSTER.find((r) => r.rollNumber.toUpperCase() === roll.toUpperCase())?.name || roll)
                        .join(', ')
                    : '';
                  const initials = member
                    .split(' ')
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();
                  return (
                    <div
                      key={member}
                      className="flex items-center gap-2.5 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 px-3 py-2"
                    >
                      <span className="w-7 h-7 rounded-full bg-blue-700/10 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-[11px] font-bold flex items-center justify-center shrink-0">
                        {initials}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {matchedTeam ? `Team: ${member}` : member}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {teamMemberNames || getTeamRoleByName(member)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            );
          })()}

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {project.stack.join(' · ')}
            </span>
            <button
              type="button"
              onClick={() => onStartSimilar(project)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors"
            >
              <span>Let&apos;s Build Something Like This</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
