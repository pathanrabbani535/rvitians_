import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { SOLUTIONS_DETAILED } from '../data/siteData';
import type { AppRoute } from '../types/rvitians';

interface SolutionsPageProps {
  onNavigate: (route: AppRoute, options?: { prefillService?: string; prefillDescription?: string }) => void;
}

export function SolutionsPage({ onNavigate }: SolutionsPageProps) {
  return (
    <div>
      <section className="bg-slate-50 dark:bg-[#070B14] border-b border-slate-200 dark:border-slate-800 py-16 bg-architectural-grid">
        <div className="max-w-7xl mx-auto px-6 space-y-4">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400">
            Practical Solutions
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white max-w-3xl text-balance">
            Thoughtful Software Built Around Everyday Relief
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            Every choice we make starts with making work calmer and smoother—cutting out manual copy-paste, bringing scattered teams onto one page, and upgrading older tools gently.
          </p>
        </div>
      </section>

      <section className="py-16 space-y-10">
        <div className="max-w-7xl mx-auto px-6 space-y-10">
          {SOLUTIONS_DETAILED.map((sol) => (
            <article
              key={sol.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 sm:p-10 space-y-8"
            >
              <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
                <div className="space-y-2 max-w-3xl">
                  <p className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">
                    Solution {sol.number} · Expected Outcome: {sol.outcome}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                    {sol.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('/contact', {
                      prefillService: sol.id === 'legacy-modernization' ? 'Digital Transformation' : sol.id === 'intelligent-data-ai' ? 'AI & Machine Learning' : 'Custom Software Development',
                      prefillDescription: `Exploring solution architecture: ${sol.title}.`,
                    })
                  }
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <span>Discuss This Solution</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </header>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-5 space-y-2">
                  <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Problem Statement
                  </h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {sol.problemStatement}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-5 space-y-2">
                  <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Proposed Solution
                  </h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {sol.proposedSolution}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-5 space-y-2">
                  <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Architecture Overview
                  </h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {sol.architectureOverview}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Capabilities Included
                  </h3>
                  <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                    {sol.capabilities.map((cap) => (
                      <li key={cap} className="flex items-start gap-2">
                        <span className="text-blue-700 dark:text-blue-400" aria-hidden="true">·</span>
                        <span>{cap}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Main Features
                  </h3>
                  <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                    {sol.mainFeatures.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Expected Business Benefits
                    </h3>
                    <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-4">
                      {sol.expectedBenefits.map((ben) => (
                        <li key={ben}>{ben}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Technology Stack
                    </h3>
                    <p className="font-mono text-xs text-slate-800 dark:text-slate-200">
                      {sol.technologyStack.join(' · ')}
                    </p>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
