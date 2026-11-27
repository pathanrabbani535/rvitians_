import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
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
  const [focusedIdx, setFocusedIdx] = useState(0);
  const total = RVITIANS_LETTERS.length;

  const stepFocus = (delta: number) => {
    setFocusedIdx((prev) => (prev + delta + total) % total);
  };

  return (
    <div className="space-y-4">
      <div className="text-center">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
          What RVITians Stands For · 7 Core Pillars
        </p>
      </div>

      {/* Frosted Showcase Capsule Strip */}
      <div className="relative rounded-[28px] border border-slate-200/90 dark:border-sky-400/20 bg-gradient-to-b from-white/85 via-blue-50/45 to-white/80 dark:from-slate-900/80 dark:via-[#0B152C]/80 dark:to-slate-900/85 backdrop-blur-xl p-3 sm:p-4 shadow-[0_20px_50px_-22px_rgba(37,99,235,0.2)] dark:shadow-[0_22px_52px_-20px_rgba(2,6,23,0.75)]">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => stepFocus(-1)}
            aria-label="Highlight previous RVITians pillar"
            className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 text-slate-600 dark:text-slate-300 hover:border-blue-500 hover:text-blue-700 dark:hover:text-sky-400 transition-colors shrink-0 shadow-sm"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          <div
            className="flex-1 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2.5 sm:gap-3"
            aria-label="RVITians Brand Acronym Letters"
          >
            {RVITIANS_LETTERS.map((item, idx) => {
              const isHighlighted = idx === focusedIdx;
              const badgeClass =
                BADGE_STYLES[item.id] ??
                'bg-gradient-to-br from-blue-600 to-sky-500 text-white';

              return (
                <article
                  key={item.id}
                  onMouseEnter={() => setFocusedIdx(idx)}
                  onClick={() => setFocusedIdx(idx)}
                  className={`spotlight-card cursor-pointer rounded-2xl border p-3.5 flex flex-col items-center text-center space-y-2 transition-all duration-200 ${
                    isHighlighted
                      ? 'border-blue-500/75 dark:border-sky-400/75 bg-white dark:bg-slate-900/95 shadow-[0_12px_28px_-12px_rgba(37,99,235,0.28)] -translate-y-0.5'
                      : 'border-white/90 dark:border-slate-800/90 bg-white/75 dark:bg-slate-900/60 hover:border-blue-300 dark:hover:border-sky-500/50'
                  }`}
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

          <button
            type="button"
            onClick={() => stepFocus(1)}
            aria-label="Highlight next RVITians pillar"
            className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 text-slate-600 dark:text-slate-300 hover:border-blue-500 hover:text-blue-700 dark:hover:text-sky-400 transition-colors shrink-0 shadow-sm"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Bottom Subtle Progress Indicator Track */}
        <div className="mt-3 flex items-center justify-center gap-1.5" aria-hidden="true">
          {RVITIANS_LETTERS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              tabIndex={-1}
              onClick={() => setFocusedIdx(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === focusedIdx
                  ? 'w-6 bg-blue-600 dark:bg-sky-400'
                  : 'w-1.5 bg-slate-300 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
