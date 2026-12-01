import { RVITIANS_LETTERS } from '../data/siteData';

const BADGE_STYLES: Record<string, string> = {
  rv: 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-[0_6px_14px_rgba(37,99,235,0.3)]',
  i1: 'bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-[0_6px_14px_rgba(14,165,233,0.3)]',
  t: 'bg-gradient-to-br from-cyan-500 to-teal-500 text-white shadow-[0_6px_14px_rgba(6,182,212,0.3)]',
  i2: 'bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-[0_6px_14px_rgba(139,92,246,0.3)]',
  a: 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-[0_6px_14px_rgba(245,158,11,0.32)]',
  n: 'bg-gradient-to-br from-blue-500 to-cyan-500 text-white shadow-[0_6px_14px_rgba(59,130,246,0.3)]',
  s: 'bg-gradient-to-br from-emerald-500 to-green-600 text-white shadow-[0_6px_14px_rgba(16,185,129,0.3)]',
};

export function IdentityExplorer() {
  return (
    <div className="space-y-4">
      <div className="text-center">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
          What RVITians Stands For · 7 Core Pillars
        </p>
      </div>

      {/* Frosted Showcase Capsule Strip */}
      <div className="relative rounded-[28px] border border-slate-200/90 dark:border-sky-400/20 bg-gradient-to-b from-white/85 via-blue-50/45 to-white/80 dark:from-slate-900/80 dark:via-[#0B152C]/80 dark:to-slate-900/85 backdrop-blur-xl p-3 sm:p-4 shadow-[0_20px_50px_-22px_rgba(37,99,235,0.2)] dark:shadow-[0_22px_52px_-20px_rgba(2,6,23,0.75)]">
        <div
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2.5 sm:gap-3"
          aria-label="RVITians Brand Acronym Letters"
        >
          {RVITIANS_LETTERS.map((item) => {
            const badgeClass =
              BADGE_STYLES[item.id] ??
              'bg-gradient-to-br from-blue-600 to-sky-500 text-white';

            return (
              <article
                key={item.id}
                className="spotlight-card rounded-2xl border border-white/90 dark:border-slate-800/90 bg-white/75 dark:bg-slate-900/60 hover:border-amber-400/70 dark:hover:border-amber-400/50 hover:-translate-y-0.5 p-3.5 flex flex-col items-center text-center space-y-2 transition-all duration-200"
              >
                <span
                  className={`inline-flex items-center justify-center w-9 h-9 rounded-xl font-display text-xs font-extrabold tracking-tight shrink-0 ${badgeClass}`}
                >
                  {item.letter}
                </span>
                <h3 className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white leading-snug">
                  {item.word}
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                  {item.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
