import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { CAREER_TRACKS, COMPANY_META } from '../data/siteData';
import type { AppRoute } from '../types/rvitians';
import { validateCareerApplication, type CareerApplicationInput } from '../utils/rvitiansLogic';
import { withBasePath } from '../utils/basePath';
import { SectionArtBackdrop } from '../components/SectionArtBackdrop';

interface CareersPageProps {
  onNavigate?: (route: AppRoute) => void;
}

interface PublicPositionItem {
  id: string;
  title: string;
  arrangement: string;
  summary: string;
  skills: string[];
  responsibilities: string[];
  applicantsCount?: number;
  maxApplications?: number;
  isFull?: boolean;
}

const EMPTY_CAREER_FORM: CareerApplicationInput = {
  fullName: '',
  email: '',
  phone: '',
  track: CAREER_TRACKS[0].title,
  portfolioUrl: '',
  resumeSummary: '',
  websiteHoneypot: '',
};

export function CareersPage({ onNavigate }: CareersPageProps) {
  const [form, setForm] = useState<CareerApplicationInput>(EMPTY_CAREER_FORM);
  const [positions, setPositions] = useState<PublicPositionItem[]>(
    CAREER_TRACKS.map((t) => ({ ...t, applicantsCount: 0, maxApplications: 20, isFull: false })),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{ referenceId: string; message: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetch(withBasePath('/api/rvit/positions'))
      .then((res) => res.json())
      .then((data) => {
        if (!active || !data?.ok || !Array.isArray(data.positions)) return;
        const live: PublicPositionItem[] = data.positions;
        setPositions(live);
        const firstAvailable = live.find((p) => !p.isFull && (p.applicantsCount ?? 0) < (p.maxApplications ?? 20));
        setForm((prev) => ({ ...prev, track: firstAvailable ? firstAvailable.title : '' }));
      })
      .catch(() => {
        // Keep static CAREER_TRACKS fallback when offline
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    const check = validateCareerApplication(form);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const response = await fetch(withBasePath('/api/careers'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const result = await response.json();

      if (!response.ok || !result.ok) {
        if (result.errors) {
          setErrors(result.errors);
        } else {
          setSubmitError(result.error || 'Unable to submit profile right now.');
        }
        return;
      }

      setConfirmation({ referenceId: result.referenceId, message: result.message });
      setPositions((prev) =>
        prev.map((p) => {
          if (p.title.toLowerCase() !== form.track.toLowerCase()) return p;
          const nextCount = (p.applicantsCount ?? 0) + 1;
          const cap = p.maxApplications ?? 20;
          return { ...p, applicantsCount: nextCount, isFull: nextCount >= cap };
        }),
      );
      setForm(EMPTY_CAREER_FORM);
    } catch {
      setSubmitError('Unable to reach the server. Please try again later.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <section className="relative overflow-hidden bg-slate-50 dark:bg-[#070B14] border-b border-slate-200 dark:border-slate-800 py-16 sm:py-20">
        <SectionArtBackdrop variant="careers" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 space-y-4">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400">
            Join the RVITians Team
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white max-w-3xl text-balance">
            Build Meaningful Software With People Who Care
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            We&apos;re always excited to meet kind, curious engineers and designers who take pride in clean craft, love learning together, and want to build things people genuinely enjoy using.
          </p>
          <div className="pt-2">
            <a
              href={withBasePath('/buildx')}
              onClick={(e) => {
                if (onNavigate) {
                  e.preventDefault();
                  onNavigate('/buildx');
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-semibold hover:bg-amber-500/20 transition-colors"
            >
              <span>Explore BuildX – Student Freelancing Platform &rarr;</span>
            </a>
          </div>
        </div>
      </section>

      {/* Four Role Tracks */}
      <section className="bg-white dark:bg-[#0B1120] py-16 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Ways You Can Grow With Us
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Flexible hybrid and remote collaboration across four tracks. Say hello and share what you&apos;ve been building—we read every note personally.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {positions.length === 0 ? (
              <div className="md:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-8 text-center space-y-2">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">No Open Positions Right Now</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  All current hiring tracks are closed or paused. Please check back soon for new openings.
                </p>
              </div>
            ) : (
            positions.map((role) => {
              const appCount = role.applicantsCount ?? 0;
              const maxApps = role.maxApplications ?? 20;
              const isFull = Boolean(role.isFull) || appCount >= maxApps;
              return (
              <article
                key={role.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 sm:p-7 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">{role.title}</h3>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-blue-700 dark:text-blue-400">
                        {role.arrangement}
                      </span>
                      {isFull && (
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded-full border bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30">
                          Applications Closed
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{role.summary}</p>

                  {role.skills.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Core Skills
                      </p>
                      <p className="font-mono text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                        {role.skills.join(' · ')}
                      </p>
                    </div>
                  )}

                  {role.responsibilities.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Key Responsibilities
                      </p>
                      <ul className="space-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 list-disc pl-4">
                        {role.responsibilities.map((resp) => (
                          <li key={resp}>{resp}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                  {isFull ? (
                    <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                      Applications closed for this position
                    </span>
                  ) : (
                    <a
                      href="#apply-track"
                      onClick={(e) => {
                        e.preventDefault();
                        setForm((prev) => ({ ...prev, track: role.title }));
                        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                        document
                          .getElementById('apply-track')
                          ?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
                      }}
                      className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      Introduce Yourself for {role.title} &rarr;
                    </a>
                  )}
                </div>
              </article>
              );
            })
            )}
          </div>
        </div>
      </section>

      {/* Application Process + Resume & Portfolio Submission */}
      <section id="apply-track" className="py-16">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-12 items-start">
          <div className="space-y-6">
            <div className="space-y-2">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                Introduce Yourself
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                Show Us What You Love Building
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                No robotic keyword filters here—we look at real projects, GitHub repos, live demos, or design stories and love having genuine conversations.
              </p>
            </div>

            <ol className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 space-y-3 text-sm text-slate-700 dark:text-slate-300 list-decimal pl-10">
              <li>Share your track, a quick note about your work, and an optional portfolio or GitHub link.</li>
              <li>Our engineering leads review your work thoughtfully and personally.</li>
              <li>We hop on a relaxed, practical chat about what we&apos;re building together.</li>
            </ol>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 space-y-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                <span>{COMPANY_META.email}</span>
              </div>
              <div className="flex items-center gap-2.5 tabular-nums">
                <Phone className="w-4 h-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                <span>{COMPANY_META.phone}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{COMPANY_META.fullAddress}</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 sm:p-8 shadow-sm">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-5">
              Resume &amp; Portfolio Submission
            </h3>

            {confirmation ? (
              <div className="py-4 space-y-4" role="status" aria-live="polite">
                <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                  <h4 className="text-lg font-bold text-slate-900 dark:text-white">Profile Submitted</h4>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300">{confirmation.message}</p>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-4 py-3 text-sm font-mono">
                  Reference: {confirmation.referenceId}
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmation(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  Submit Another Profile
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="career-hp">Leave blank</label>
                  <input
                    id="career-hp"
                    name="websiteHoneypot"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.websiteHoneypot}
                    onChange={(e) => setForm({ ...form, websiteHoneypot: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="career-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Full Name *
                    </label>
                    <input
                      id="career-name"
                      type="text"
                      required
                      aria-invalid={Boolean(errors.fullName)}
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    {errors.fullName && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.fullName}</p>}
                  </div>
                  <div>
                    <label htmlFor="career-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Email Address *
                    </label>
                    <input
                      id="career-email"
                      type="email"
                      required
                      aria-invalid={Boolean(errors.email)}
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    {errors.email && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.email}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="career-phone" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Phone Number *
                    </label>
                    <input
                      id="career-phone"
                      type="tel"
                      required
                      aria-invalid={Boolean(errors.phone)}
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    {errors.phone && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.phone}</p>}
                  </div>
                  <div>
                    <label htmlFor="career-track" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Career Track *
                    </label>
                    <select
                      id="career-track"
                      value={form.track}
                      onChange={(e) => setForm({ ...form, track: e.target.value })}
                      disabled={positions.length === 0}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-60"
                    >
                      {positions.length === 0 ? (
                        <option value="">No open positions available</option>
                      ) : (
                        positions.map((t) => {
                          const full = Boolean(t.isFull) || (t.applicantsCount ?? 0) >= (t.maxApplications ?? 20);
                          return (
                            <option key={t.id} value={t.title} disabled={full}>
                              {t.title}{full ? ' (Closed)' : ''}
                            </option>
                          );
                        })
                      )}
                    </select>
                    {errors.track && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.track}</p>}
                  </div>
                </div>

                <div>
                  <label htmlFor="career-portfolio" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Resume / GitHub / Portfolio URL
                  </label>
                  <input
                    id="career-portfolio"
                    type="url"
                    aria-invalid={Boolean(errors.portfolioUrl)}
                    placeholder="https://github.com/username or resume URL"
                    value={form.portfolioUrl}
                    onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  {errors.portfolioUrl && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.portfolioUrl}</p>}
                </div>

                <div>
                  <label htmlFor="career-summary" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Engineering Experience &amp; Projects Summary *
                  </label>
                  <textarea
                    id="career-summary"
                    rows={4}
                    required
                    aria-invalid={Boolean(errors.resumeSummary)}
                    value={form.resumeSummary}
                    onChange={(e) => setForm({ ...form, resumeSummary: e.target.value })}
                    placeholder="Describe languages, architectures, or systems you have built"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  {errors.resumeSummary && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.resumeSummary}</p>}
                </div>

                {(submitError || errors.form) && (
                  <div className="rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
                    {submitError || errors.form}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-6 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-60 transition-colors"
                >
                  {submitting ? 'Submitting Profile...' : 'Submit Career Introduction'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
