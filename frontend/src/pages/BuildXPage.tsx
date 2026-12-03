import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  Briefcase,
  Calendar,
  CheckCircle2,
  Code2,
  Cpu,
  ExternalLink,
  Layers,
  MessageSquare,
  Rocket,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import type { AppRoute } from '../types/rvitians';
import { withBasePath } from '../utils/basePath';
import { Reveal } from '../components/Reveal';
import { SectionArtBackdrop } from '../components/SectionArtBackdrop';

export interface BuildXWinner {
  rank: string;
  winnerName: string;
  members?: string;
  rollNumbers?: string;
  projectSummary?: string;
  prizeWon?: string;
  liveUrl?: string;
  repoUrl?: string;
}

export interface BuildXChallenge {
  id: string;
  slug: string;
  title: string;
  domainCategory: string;
  department: string;
  status: 'upcoming' | 'open' | 'completed' | 'archived';
  submissionDeadline: string;
  teamSize: string;
  prizePool: string;
  opportunityNote: string;
  description: string;
  requirements: string[];
  criteria: Array<{ name: string; weight: number }>;
  winners: BuildXWinner[];
}

const FALLBACK_CHALLENGES: BuildXChallenge[] = [
  {
    id: '1',
    slug: 'buildx-challenge-1-medico-overseas',
    title: 'BuildX Challenge #1 — Medico Overseas',
    domainCategory: 'Full-Stack Web & SaaS',
    department: 'RVIT Autonomous, Guntur',
    status: 'completed',
    submissionDeadline: 'August 8, 2026',
    teamSize: 'Individual or Team (1–4)',
    prizePool: '₹10,000 Cash + Award',
    opportunityNote: 'Potential direct paid internship opportunities & RVITians team callbacks',
    description:
      'Create a production-ready educational consultancy web platform for Medico Overseas with country-based university guides, lead capture, SEO, and live deployment.',
    requirements: [
      'Home & About pages for educational consultancy',
      'MBBS destination guides (Russia, Georgia, Kyrgyzstan, Uzbekistan, Armenia & Vietnam)',
      'FMGE & NMAT examination information',
      'Contact & lead capture forms',
      'Educational blogs & articles',
      'Mobile responsiveness, SEO & structured data, clean code & production deployment',
    ],
    criteria: [
      { name: 'Code Architecture', weight: 25 },
      { name: 'Innovation & Problem Solving', weight: 25 },
      { name: 'UI/UX Polish', weight: 25 },
      { name: 'Live Deployment', weight: 25 },
    ],
    winners: [],
  },
];

interface BuildXPageProps {
  onNavigate: (
    route: AppRoute,
    options?: { focusId?: string; prefillService?: string; prefillDescription?: string },
  ) => void;
}

const BUILDX_FEATURES = [
  {
    icon: Code2,
    title: 'Student Skill Profiles & Portfolios',
    description:
      'Engineering students showcase verified tech stacks, academic milestones, GitHub repositories, and shipped project deliveries in one structured portfolio.',
  },
  {
    icon: Briefcase,
    title: 'Freelance Marketplace & Live Client Sprints',
    description:
      'Connects student builders directly with real commercial projects, external web portals, and active industry problem statements.',
  },
  {
    icon: Cpu,
    title: 'AI Project Recommendation',
    description:
      'Intelligent matching of student capabilities and domain interests to incoming project requirements and sprint roles.',
  },
  {
    icon: MessageSquare,
    title: 'Real-Time Collaboration & Analytics',
    description:
      'Integrated team communication channels, milestone tracking, dashboard analytics, and version-controlled production delivery workflows.',
  },
  {
    icon: Award,
    title: 'Ratings, Reviews & Structured Stipends',
    description:
      'Transparent delivery feedback paired with structured stipends and rewards as students ship production-ready software.',
  },
  {
    icon: Sparkles,
    title: 'BuildX Challenges & Buildathons',
    description:
      'Competitive engineering sprints and hackathons with prize pools and direct pathways into RVITians and I³ industry internships.',
  },
];

const BUILDX_WORKFLOW = [
  {
    step: '01',
    title: 'Skill & Portfolio Onboarding',
    detail: 'Students create verified profiles with their core stack, projects, and preferred engineering track.',
  },
  {
    step: '02',
    title: 'AI Matching & Team Formation',
    detail: 'Projects are matched to balanced student squads across Full-Stack, UI/UX, AI/Data, and Cloud roles.',
  },
  {
    step: '03',
    title: 'Mentored Live Client Sprint',
    detail: 'Squads collaborate in real time with code reviews, sprint milestones, and production deployment pipelines.',
  },
  {
    step: '04',
    title: 'Verified Delivery & Stipend',
    detail: 'Completed builds earn client ratings, portfolio proof, and structured stipends—turning freshers into experienced engineers.',
  },
];

const BUILDX_TRACKS = [
  {
    id: 'fullstack',
    label: 'Full-Stack Engineering',
    stack: ['React', 'TypeScript', 'PHP 8.2+', 'Node.js', 'MySQL / PostgreSQL'],
    outcome: 'Production SaaS dashboards, REST APIs, and enterprise portals.',
  },
  {
    id: 'ai',
    label: 'AI & Data Science',
    stack: ['Python', 'LLMs & RAG', 'Pandas', 'Apache Spark', 'Predictive ML'],
    outcome: 'Intelligent assistants, OCR/document pipelines, and analytics dashboards.',
  },
  {
    id: 'uiux',
    label: 'UI/UX & Product Design',
    stack: ['Figma', 'Design Systems', 'Accessibility', 'Prototyping', 'Tailwind CSS'],
    outcome: 'Calm, high-contrast light/dark interfaces and reusable component libraries.',
  },
  {
    id: 'mobile',
    label: 'Mobile & Cloud',
    stack: ['React Native', 'Docker', 'CI/CD', 'Linux', 'Cloud Deployment'],
    outcome: 'Cross-platform mobile apps and resilient containerized deployments.',
  },
];

export function BuildXPage({ onNavigate }: BuildXPageProps) {
  const [activeTrackId, setActiveTrackId] = useState<string>(BUILDX_TRACKS[0].id);
  const [challenges, setChallenges] = useState<BuildXChallenge[]>(FALLBACK_CHALLENGES);
  const activeTrack = BUILDX_TRACKS.find((t) => t.id === activeTrackId) || BUILDX_TRACKS[0];

  useEffect(() => {
    let active = true;
    fetch(withBasePath('/api/rvit/buildx/challenges'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.ok && Array.isArray(data.challenges) && data.challenges.length > 0) {
          setChallenges(data.challenges);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-50 dark:bg-[#070B14] border-b border-slate-200 dark:border-slate-800 py-16 sm:py-24">
        <SectionArtBackdrop variant="technologies" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-mono font-semibold">
            <span>RVIT Autonomous, Guntur · I³ Student Ecosystem</span>
          </div>

          <div className="max-w-3xl space-y-4">
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white text-balance">
              BuildX – Student Freelancing Platform
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              Bridging academia and industry at RV Institute of Technology (RVIT Autonomous), Guntur—empowering student engineers to collaborate on real client builds, earn structured stipends, and graduate with verified production experience.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/careers')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition-colors shadow-sm"
            >
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>Join as a Student Builder</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() =>
                onNavigate('/contact', {
                  prefillService: 'Custom Software Development',
                  prefillDescription:
                    'Interested in launching a project or sprint with the BuildX student freelancing ecosystem.',
                })
              }
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 font-semibold text-sm transition-colors"
            >
              <Rocket className="w-4 h-4" aria-hidden="true" />
              <span>Post a Client Sprint</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/chat')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm transition-colors"
            >
              <span>Ask Talksy AI</span>
            </button>
          </div>
        </div>
      </section>

      {/* BuildX Challenges, Prizes & Winners */}
      <section className="relative overflow-hidden bg-white dark:bg-[#0B1120] py-16 border-b border-slate-200 dark:border-slate-800">
        <SectionArtBackdrop variant="portfolio" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Challenges, Prizes &amp; Winners
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Live &amp; Historical BuildX Challenges
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Real-world engineering challenges with transparent judging criteria, cash prizes, internship pathways, and verified winner showcases.
            </p>
          </div>

          <div className="space-y-8">
            {challenges.map((ch) => {
              const statusBadge =
                ch.status === 'open'
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                  : ch.status === 'upcoming'
                    ? 'bg-blue-500/10 text-blue-700 dark:text-sky-300 border-blue-500/30'
                    : 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-400/30';
              const statusLabel =
                ch.status === 'open'
                  ? 'Open for Submissions'
                  : ch.status === 'upcoming'
                    ? 'Upcoming'
                    : 'Completed (Historical)';

              return (
                <article
                  key={ch.id}
                  className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/75 backdrop-blur-sm overflow-hidden shadow-sm hover:shadow-md hover:border-blue-500/35 dark:hover:border-sky-400/35 transition-all duration-200"
                >
                  <div className="h-1 w-full bg-gradient-to-r from-blue-600 via-sky-400 to-amber-500" aria-hidden="true" />
                  <div className="p-6 sm:p-8 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
                    <div className="space-y-3 max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${statusBadge}`}>
                          {statusLabel}
                        </span>
                        <span className="font-mono text-xs text-blue-700 dark:text-sky-400">
                          {ch.domainCategory}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          · {ch.department}
                        </span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                        {ch.title}
                      </h3>
                      <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                        {ch.description}
                      </p>
                      <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-600 dark:text-slate-300">
                        {ch.submissionDeadline && (
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                            <strong>Deadline:</strong> {ch.submissionDeadline}
                          </span>
                        )}
                        {ch.teamSize && (
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-blue-500" aria-hidden="true" />
                            <strong>Team Size:</strong> {ch.teamSize}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 sm:min-w-[260px] space-y-1.5">
                      <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                        <Trophy className="w-4 h-4" aria-hidden="true" />
                        <span>Prize &amp; Opportunity</span>
                      </div>
                      <p className="text-lg font-extrabold text-slate-900 dark:text-white">
                        {ch.prizePool || 'Award & Recognition'}
                      </p>
                      {ch.opportunityNote && (
                        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                          {ch.opportunityNote}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-8 border-b border-slate-200 dark:border-slate-800">
                    {ch.requirements.length > 0 && (
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Challenge Requirements
                        </h4>
                        <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-200">
                          {ch.requirements.map((req) => (
                            <li key={req} className="flex items-start gap-2">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                              <span>{req}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {ch.criteria.length > 0 && (
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Evaluation Framework
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {ch.criteria.map((c) => (
                            <div
                              key={c.name}
                              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 p-3.5 space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200">
                                  {c.name}
                                </span>
                                <span className="font-mono text-xs font-bold text-blue-700 dark:text-sky-400">
                                  {c.weight}%
                                </span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-blue-600 to-amber-500"
                                  style={{ width: `${Math.min(100, Math.max(0, c.weight))}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Winners & Details */}
                  <div className="p-6 sm:p-8 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                        <Award className="w-4 h-4 text-amber-500" aria-hidden="true" />
                        <span>Winners &amp; Project Details</span>
                      </h4>
                      {ch.status === 'open' && (
                        <button
                          type="button"
                          onClick={() => onNavigate('/careers')}
                          className="text-xs font-semibold text-blue-700 dark:text-sky-400 hover:underline"
                        >
                          Participate in this Challenge &rarr;
                        </button>
                      )}
                    </div>

                    {ch.winners.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-950/40 p-5 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                        Winner details will appear here once published by the RVITians Admin team.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {ch.winners.map((w, idx) => (
                          <div
                            key={`${ch.id}-w-${idx}`}
                            className="rounded-xl border border-amber-500/30 bg-white dark:bg-slate-950/70 p-5 space-y-2.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-amber-700 dark:text-amber-300">
                                <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                                {w.rank || 'Winner'}
                              </span>
                              {w.prizeWon && (
                                <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                                  {w.prizeWon}
                                </span>
                              )}
                            </div>
                            <h5 className="text-base font-bold text-slate-900 dark:text-white">
                              {w.winnerName}
                            </h5>
                            {(w.members || w.rollNumbers) && (
                              <p className="text-xs text-slate-600 dark:text-slate-400">
                                {[w.members, w.rollNumbers].filter(Boolean).join(' · ')}
                              </p>
                            )}
                            {w.projectSummary && (
                              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                {w.projectSummary}
                              </p>
                            )}
                            {(w.liveUrl || w.repoUrl) && (
                              <div className="flex flex-wrap gap-3 pt-1">
                                {w.liveUrl && (
                                  <a
                                    href={w.liveUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-sky-400 hover:underline"
                                  >
                                    <span>Live Demo</span>
                                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                  </a>
                                )}
                                {w.repoUrl && (
                                  <a
                                    href={w.repoUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:underline"
                                  >
                                    <span>GitHub Repo</span>
                                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                  </a>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Core Platform Capabilities */}
      <section className="bg-white dark:bg-[#0B1120] py-16 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              Platform Capabilities
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Everything Students Need to Ship Real Software
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {BUILDX_FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <Reveal key={feat.title} delay={idx * 40}>
                <article
                  className="h-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 space-y-3 hover:-translate-y-0.5 hover:border-blue-500/40 dark:hover:border-sky-400/40 transition-all duration-200"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-600/10 dark:bg-sky-500/15 border border-blue-600/20 dark:border-sky-400/25 flex items-center justify-center text-blue-700 dark:text-sky-300">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{feat.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{feat.description}</p>
                </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Sprint Tracks */}
      <section className="bg-slate-50 dark:bg-[#070B14] py-16 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Engineering Tracks
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Explore BuildX Squad Specializations
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {BUILDX_TRACKS.map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => setActiveTrackId(track.id)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors ${
                  activeTrackId === track.id
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-500/50'
                }`}
              >
                {track.label}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
            <div className="lg:col-span-2 space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-blue-700 dark:text-sky-400">
                <Layers className="w-4 h-4" aria-hidden="true" />
                <span>{activeTrack.label}</span>
              </div>
              <p className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                {activeTrack.outcome}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {activeTrack.stack.map((tech) => (
                  <span
                    key={tech}
                    className="font-mono text-xs px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-2.5 lg:items-end">
              <button
                type="button"
                onClick={() => onNavigate('/careers')}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors"
              >
                <span>Apply for {activeTrack.label}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* How BuildX Works */}
      <section className="bg-white dark:bg-[#0B1120] py-16 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              How BuildX Works
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              From Campus Talent to Production Delivery
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {BUILDX_WORKFLOW.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 space-y-2.5"
              >
                <span className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
                  STEP {item.step}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="bg-slate-900 dark:bg-slate-950 text-white py-14">
        <div className="max-w-7xl mx-auto px-6 flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-400">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>RVIT Autonomous × RVITians I³ Ecosystem</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold">
              Ready to Build or Sponsor a Student Sprint?
            </h2>
            <p className="text-sm text-slate-300">
              Collaborate with RVITians engineers and student squads on production web, mobile, and AI builds.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/portfolio')}
              className="px-5 py-2.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-sm font-semibold transition-colors"
            >
              View Shipped Builds
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold transition-colors"
            >
              Get in Touch
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

