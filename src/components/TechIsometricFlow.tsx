import type { TechItem } from '../types/rvitians';
import { TechLogo } from './TechLogo';

interface TechIsometricFlowProps {
  items: readonly TechItem[];
}

export function TechIsometricFlow({ items }: TechIsometricFlowProps) {
  return (
    <div className="space-y-10">
      {/* Centered Header: Badge, 2-Line Heading, and Subtitle */}
      <div className="max-w-3xl mx-auto text-center space-y-4">
        <div>
          <span className="inline-block rounded-full bg-blue-50 dark:bg-blue-950/70 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-blue-600 dark:text-sky-400">
            Technology Ecosystem
          </span>
        </div>
        <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#09152E] dark:text-white leading-[1.12]">
          Engineered With Proven,
          <br />
          Modern Technologies
        </h2>
        <p className="max-w-2xl mx-auto text-sm sm:text-base text-slate-500 dark:text-slate-300 leading-relaxed">
          We select the right language, framework, data engine and cloud platform for each workload&mdash;prioritizing stability, security and developer velocity.
        </p>
      </div>

      {/* 6-Column Technology Grid with Elevated 3D Slab Hover */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {items.map((item) => (
          <div
            key={item.id}
            data-tech-id={item.id}
            className="group rounded-2xl border border-white/85 dark:border-slate-800/90 bg-white/84 dark:bg-[#070E22]/78 backdrop-blur-xl px-4 py-6 flex flex-col items-center justify-center text-center shadow-[0_6px_22px_-12px_rgba(37,99,235,0.12)] transition-all duration-300 ease-out hover:-translate-y-2 hover:-translate-x-1 hover:bg-[radial-gradient(circle_at_top_left,rgba(219,234,254,0.6),#ffffff_62%)] dark:hover:bg-[radial-gradient(circle_at_top_left,rgba(30,58,138,0.5),#0D1730_65%)] hover:border-sky-400 dark:hover:border-sky-400 hover:ring-1 hover:ring-amber-300/60 dark:hover:ring-amber-400/35 hover:shadow-[7px_10px_0px_rgba(56,189,248,0.45),0_20px_38px_-8px_rgba(37,99,235,0.28)]"
          >
            <div className="w-12 h-12 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 flex items-center justify-center mb-3.5 transition-colors group-hover:bg-blue-50/90 dark:group-hover:bg-blue-950/80 group-hover:border-blue-200 dark:group-hover:border-sky-500/40">
              <TechLogo
                id={item.id}
                className="w-7 h-7"
              />
            </div>
            <div className="font-display font-bold text-sm sm:text-[15px] text-[#09152E] dark:text-white leading-tight">
              {item.name}
            </div>
            <p className="font-mono text-[11px] text-slate-400 dark:text-slate-400 mt-1">
              {item.role}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
