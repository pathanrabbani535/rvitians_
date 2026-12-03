import { useEffect } from 'react';
import { ArrowDown, ArrowRight, Crown } from 'lucide-react';
import {
  COMPANY_META,
  CORE_CAPABILITIES,
  ENGINEERING_PRINCIPLES,
} from '../data/siteData';
import type { AppRoute } from '../types/rvitians';
import { IdentityExplorer } from '../components/IdentityExplorer';
import { LifecycleTimeline } from '../components/LifecycleTimeline';
import { Reveal } from '../components/Reveal';
import { SectionArtBackdrop } from '../components/SectionArtBackdrop';
import { VanguardSquadSection } from '../components/VanguardSquadSection';

interface AboutPageProps {
  initialFocusId?: string;
  onNavigate: (
    route: AppRoute,
    options?: { focusId?: string; prefillService?: string; prefillDescription?: string },
  ) => void;
}

export function AboutPage({ initialFocusId, onNavigate }: AboutPageProps) {
  useEffect(() => {
    const hashTarget =
      initialFocusId ||
      (typeof window !== 'undefined' && window.location.hash
        ? window.location.hash.replace(/^#/, '')
        : '');
    if (!hashTarget) return undefined;

    const timer = window.setTimeout(() => {
      const target = document.getElementById(hashTarget);
      if (target) {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      }
    }, 120);

    return () => window.clearTimeout(timer);
  }, [initialFocusId]);

  return (
    <div>
      {/* Section 1: Hero */}
      <section className="bg-slate-50 dark:bg-[#070B14] border-b border-slate-200 dark:border-slate-800 py-16 sm:py-20 bg-architectural-grid">
        <div className="max-w-7xl mx-auto px-6 space-y-5">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400">
            About RVITians
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white max-w-3xl text-balance">
            Built With Care. Designed for Real People.
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
            We bring together thoughtful engineering, honest advice, and human-friendly design to build software your team genuinely enjoys relying on every day.
          </p>
          <div className="pt-2">
            <a
              href="#vanguard-dev"
              onClick={(e) => {
                e.preventDefault();
                const el = document.getElementById('vanguard-dev');
                if (el) {
                  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                  el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
                  window.history.replaceState({}, '', '/about#vanguard-dev');
                }
              }}
              className="group inline-flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-300 hover:text-blue-700 dark:hover:text-sky-300 transition-colors"
            >
              <Crown className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Meet the Vanguard Core Development Squad</span>
              <ArrowDown
                className="w-4 h-4 transition-transform duration-300 group-hover:translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          </div>
        </div>
      </section>

      {/* Section 2: Who We Are */}
      <section className="bg-white dark:bg-[#0B1120] py-16 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-12 items-start">
          <Reveal className="space-y-4">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              Who We Are
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              A Hands-On Software Team That Treats Your Product Like Our Own
            </h2>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              {COMPANY_META.positioning}
            </p>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              You won&apos;t get bounced between account layers here. You talk directly with the engineers and designers crafting your product—so questions get clear answers and every detail gets the attention it deserves.
            </p>
          </Reveal>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { title: 'Product Thinking', detail: 'Balancing business priorities, user clarity, and realistic iteration milestones.' },
              { title: 'Software Architecture', detail: 'Modular service boundaries, normalized databases, and explicit API contracts.' },
              { title: 'Clean Engineering', detail: 'Readable, peer-reviewed, validated code built in TypeScript, Java, Python, and PHP.' },
              { title: 'Business Utility & Reliability', detail: 'Resilient systems designed for dependable day-to-day operational value and maintainability.' },
            ].map((item) => (
              <div key={item.title} className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sections 3 & 4: Mission & Vision (transparent proposed statements) */}
      <section className="py-16 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <article className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-8 space-y-3">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              Our Mission
            </p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              To build calm, dependable software that solves everyday business challenges and makes work feel lighter.
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Every line of code and every interface decision is guided by one simple question: does this genuinely help the people using it?
            </p>
          </article>

          <article className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-8 space-y-3">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              Our Vision
            </p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              To be the long-term technology partner teams love calling—known for warmth, honesty, and lasting craft.
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              We want every partnership to feel steady, open, and rewarding long after the first launch.
            </p>
          </article>
        </div>
      </section>

      {/* Section 4B: Vanguard RVIT Core Development Squad (#vanguard-dev — Admin Controlled) */}
      <VanguardSquadSection onNavigate={onNavigate} />

      {/* Section 5: Core Pillars */}
      <section className="bg-white dark:bg-[#0B1120] py-16 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              Core Pillars
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Five Disciplines Uniting Strategy &amp; Code
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {CORE_CAPABILITIES.map((pillar) => (
              <div key={pillar.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-5 space-y-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{pillar.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{pillar.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6: Brand Meaning */}
      <section className="py-16 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              Brand Meaning
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              What RVITians Represents
            </h2>
          </div>
          <IdentityExplorer />
        </div>
      </section>

      {/* Section 7: Engineering Principles */}
      <section className="bg-white dark:bg-[#0B1120] py-16 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              Engineering Principles
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Six Standards Behind Every Build
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ENGINEERING_PRINCIPLES.map((item, idx) => (
              <article key={item.title} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 space-y-2">
                <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                  0{idx + 1}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 8: How We Work */}
      <section className="py-16 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              How We Work
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Discover &rarr; Strategize &rarr; Design &rarr; Develop &rarr; Test &rarr; Deploy &rarr; Support
            </h2>
          </div>
          <LifecycleTimeline />
        </div>
      </section>

      {/* Section 8B: BuildX — RVIT Autonomous Student Freelancing Platform */}
      <section className="relative overflow-hidden bg-slate-50 dark:bg-[#070B14] py-16 border-b border-slate-200 dark:border-slate-800">
        <SectionArtBackdrop variant="why" />
        <div className="relative z-10 max-w-7xl mx-auto px-6">
          <div className="rounded-2xl border border-amber-500/30 bg-white dark:bg-slate-900/70 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 shadow-sm">
            <div className="max-w-3xl space-y-3">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                RVIT Autonomous Guntur · Student Freelancing Ecosystem
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                BuildX – Student Freelancing Platform
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Developed at RV Institute of Technology (RVIT Autonomous), Guntur, BuildX connects engineering students with live client sprints, verified skill portfolios, AI project matching, real-time collaboration, and industry-ready internship pathways.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {['Student Skill Portfolios', 'Live Client Sprints', 'AI Project Matching', 'Real-Time Collaboration'].map((tag) => (
                  <span
                    key={tag}
                    className="font-mono text-[11px] px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <div className="shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('/buildx')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors shadow-sm"
              >
                <span>Explore BuildX</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 9: Careers Introduction */}
      <section className="bg-slate-900 dark:bg-slate-950 text-white py-16">
        <div className="max-w-7xl mx-auto px-6 flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-blue-400">
              Engineering Culture &amp; Careers
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold">
              Come Build Meaningful Software With Kind, Curious Minds
            </h2>
            <p className="text-sm sm:text-base text-slate-300">
              Love clean code, thoughtful design, and solving real problems together? We&apos;d love to meet you.
            </p>
          </div>
          <a
            href="/careers"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/careers');
            }}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-sm font-semibold transition-colors"
          >
            <span>See Open Tracks</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </section>
    </div>
  );
}
