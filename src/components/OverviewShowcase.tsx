import {
  ArrowRight,
  BarChart3,
  Building2,
  Code2,
  Compass,
  Cpu,
  Play,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { COMPANY_META } from '../data/siteData';
import type { AppRoute } from '../types/rvitians';

interface OverviewShowcaseProps {
  onNavigate: (route: AppRoute) => void;
  onScrollToServices: () => void;
}

interface CapabilityGlassCardSpec {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  badgeClasses: string;
}

const OVERVIEW_CAPABILITIES: CapabilityGlassCardSpec[] = [
  {
    id: 'product-engineering',
    title: 'Product Engineering',
    description:
      'Thoughtful software crafted from first sketch to clean, dependable code that stays a joy to grow.',
    icon: Code2,
    badgeClasses:
      'bg-gradient-to-br from-blue-600 to-sky-500 text-white shadow-[0_6px_16px_rgba(37,99,235,0.32)]',
  },
  {
    id: 'digital-innovation',
    title: 'Digital Innovation',
    description:
      'Welcoming web, mobile, and cloud experiences designed around real people so every interaction feels smooth.',
    icon: Sparkles,
    badgeClasses:
      'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-[0_6px_16px_rgba(245,158,11,0.32)]',
  },
  {
    id: 'data-analytics',
    title: 'Data Science & Business Analytics',
    description:
      'Clear dashboards, clean pipelines, and sharper forecasts turning raw numbers into confident decisions.',
    icon: BarChart3,
    badgeClasses:
      'bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-[0_6px_16px_rgba(6,182,212,0.32)]',
  },
  {
    id: 'intelligent-automation',
    title: 'Intelligent Automation',
    description:
      'Practical workflows and grounded AI helpers that take repetitive busywork off your team’s plate.',
    icon: Cpu,
    badgeClasses:
      'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-[0_6px_16px_rgba(99,102,241,0.32)]',
  },
  {
    id: 'enterprise-solutions',
    title: 'Enterprise Solutions',
    description:
      'Calm, dependable multi-team systems with clear permissions, clean data, and smooth integrations.',
    icon: Building2,
    badgeClasses:
      'bg-gradient-to-br from-blue-700 to-indigo-600 text-white shadow-[0_6px_16px_rgba(29,78,216,0.32)]',
  },
  {
    id: 'technology-consulting',
    title: 'Technology Consulting',
    description:
      'Honest, plain-spoken advice on architecture, stack choices, and modernization roadmaps.',
    icon: Compass,
    badgeClasses:
      'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-[0_6px_16px_rgba(16,185,129,0.32)]',
  },
];

export function OverviewShowcase({ onNavigate, onScrollToServices }: OverviewShowcaseProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[0.82fr_1.18fr] gap-10 lg:gap-12 items-center">
      {/* Left Narrative Column — placed over the clean bright/spacious side of the backdrop */}
      <div className="space-y-6">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 dark:border-sky-500/30 bg-white/90 dark:bg-slate-900/80 backdrop-blur-md px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-blue-700 dark:text-sky-300 shadow-sm">
            <span
              className="w-2 h-2 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.9)]"
              aria-hidden="true"
            />
            <span>About RVITians</span>
          </span>
        </div>

        <h2 className="font-display text-4xl sm:text-5xl xl:text-[52px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.06]">
          Good Software
          <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-700 via-sky-500 to-cyan-400 dark:from-sky-400 dark:via-cyan-300 dark:to-blue-400">
            Starts
          </span>
          <br />
          With Listening.
        </h2>

        <div className="space-y-4 border-l-2 border-blue-500/75 dark:border-sky-400/70 pl-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>
            <strong className="font-bold text-slate-900 dark:text-white">RVITians</strong> stands for{' '}
            <strong className="font-semibold text-slate-800 dark:text-slate-100">
              Real Value, Innovation, Technology, Infrastructure, Applications, Networking &amp; Services
            </strong>{' '}
            &mdash; a dedicated team of builders who love turning everyday business challenges into calm, reliable software.
          </p>
          <p>
            We believe technology should feel welcoming, never overwhelming. {COMPANY_META.philosophy} &mdash; pairing careful engineering with human-centered design so every product feels right in your hands from day one.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <a
            href="/about"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/about');
            }}
            className="btn-sheen inline-flex items-center gap-3 pl-5 pr-2 py-2 rounded-full bg-[#09152E] hover:bg-[#112248] dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold shadow-[0_12px_28px_-8px_rgba(15,23,42,0.45)] dark:shadow-[0_12px_28px_-8px_rgba(37,99,235,0.5)] transition-all"
          >
            <span>Discover Our Approach</span>
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-white/15 border border-white/20">
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </a>

          <button
            type="button"
            onClick={onScrollToServices}
            className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full border border-slate-200/90 dark:border-slate-700 bg-white/85 dark:bg-slate-900/75 backdrop-blur-md text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-blue-500 dark:hover:border-sky-400 hover:text-blue-700 dark:hover:text-sky-300 shadow-sm transition-colors"
          >
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full border border-slate-300 dark:border-slate-600">
              <Play className="w-2.5 h-2.5 fill-current ml-0.5" aria-hidden="true" />
            </span>
            <span>Explore Services</span>
          </button>
        </div>
      </div>

      {/* Right Column: 6 Balanced Translucent Glass Cards Floating Cleanly Over Orbital Backdrop */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {OVERVIEW_CAPABILITIES.map((cap, idx) => {
          const Icon = cap.icon;
          const isStaggeredRight = idx % 2 === 1;
          return (
            <article
              key={cap.id}
              className={`spotlight-card rounded-2xl border border-white/85 dark:border-sky-400/20 bg-white/76 dark:bg-slate-900/72 backdrop-blur-xl p-5 sm:p-6 space-y-3 shadow-[0_14px_34px_-16px_rgba(37,99,235,0.18)] dark:shadow-[0_16px_38px_-16px_rgba(2,6,23,0.75)] transition-all duration-300 hover:-translate-y-1 hover:border-blue-400/80 dark:hover:border-sky-400/70 ${
                isStaggeredRight ? 'lg:translate-y-3' : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`inline-flex items-center justify-center w-9 h-9 rounded-xl shrink-0 ${cap.badgeClasses}`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </span>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white leading-snug">
                  {cap.title}
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {cap.description}
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
