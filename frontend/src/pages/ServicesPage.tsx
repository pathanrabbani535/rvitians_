import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Search } from 'lucide-react';
import { LIFECYCLE_STAGES, SERVICES_DETAILED } from '../data/siteData';
import type { AppRoute } from '../types/rvitians';
import { SectionArtBackdrop } from '../components/SectionArtBackdrop';

interface ServicesPageProps {
  initialFocusId?: string;
  onNavigate: (route: AppRoute, options?: { prefillService?: string; prefillDescription?: string }) => void;
}

export function ServicesPage({ initialFocusId, onNavigate }: ServicesPageProps) {
  const [selectedId, setSelectedId] = useState<string>(initialFocusId || SERVICES_DETAILED[0].id);
  const [filterQuery, setFilterQuery] = useState('');

  useEffect(() => {
    if (initialFocusId && SERVICES_DETAILED.some((s) => s.id === initialFocusId)) {
      setSelectedId(initialFocusId);
    }
  }, [initialFocusId]);

  const filteredServices = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return SERVICES_DETAILED;
    return SERVICES_DETAILED.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.tagline.toLowerCase().includes(q) ||
        s.technologies.some((t) => t.toLowerCase().includes(q)),
    );
  }, [filterQuery]);

  const active = SERVICES_DETAILED.find((s) => s.id === selectedId) ?? SERVICES_DETAILED[0];
  const related = SERVICES_DETAILED.filter((s) => active.relatedServiceIds.includes(s.id));

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-slate-50 dark:bg-[#070B14] border-b border-slate-200 dark:border-slate-800 py-16 sm:py-20">
        <SectionArtBackdrop variant="foundations" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 space-y-4">
          <p className="font-mono text-xs font-medium text-blue-700 dark:text-blue-400">
            How We Can Help
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white max-w-3xl text-balance">
            Twelve Ways We Help Bring Great Ideas to Life
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            Explore what we build below—explained in plain language, from the everyday problems we help solve to what you can expect when we work together.
          </p>
        </div>
      </section>

      {/* Interactive 12-Service Directory + Full Spec Panel */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-8 items-start">
          <aside className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-3 space-y-2 lg:sticky lg:top-20">
            <div className="px-2 pt-1">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="search"
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  placeholder="Filter services or tech..."
                  aria-label="Filter services"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-8 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
            <div role="tablist" aria-label="RVITians Twelve Services" className="space-y-1">
              {filteredServices.length === 0 ? (
                <p className="px-3 py-4 text-xs text-slate-500 dark:text-slate-400">
                  No matching services found.
                </p>
              ) : (
                filteredServices.map((service) => {
                  const isSelected = service.id === active.id;
                  return (
                    <button
                      key={service.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setSelectedId(service.id)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm transition-colors flex items-center gap-3 ${
                        isSelected
                          ? 'bg-blue-700 text-white font-semibold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <span
                        className={`font-mono text-xs tabular-nums ${
                          isSelected ? 'text-blue-200' : 'text-blue-700 dark:text-blue-400'
                        }`}
                      >
                        {service.number}
                      </span>
                      <span className="truncate">{service.title}</span>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          <article
            role="tabpanel"
            aria-label={active.title}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 sm:p-10 space-y-8"
          >
            {/* Service Hero & Description */}
            <header className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-6">
              <p className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">
                Service {active.number} · {active.tagline}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                {active.title}
              </h2>
              <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {active.description}
              </p>
              {active.exampleHighlight && (
                <p className="text-sm font-medium text-blue-800 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-lg px-4 py-2.5">
                  {active.exampleHighlight}
                </p>
              )}
            </header>

            {/* Business Problems Addressed */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Business Problems Addressed
              </h3>
              <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                {active.problemsAddressed.map((prob) => (
                  <li key={prob} className="flex items-start gap-2.5">
                    <span className="text-blue-700 dark:text-blue-400 font-bold" aria-hidden="true">—</span>
                    <span>{prob}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Capabilities + Deliverables */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-5 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Core Capabilities</h3>
                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                  {active.capabilities.map((cap) => (
                    <li key={cap} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{cap}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-5 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Key Deliverables</h3>
                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                  {active.deliverables.map((deliv) => (
                    <li key={deliv} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{deliv}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Technologies & Typical Use Cases */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Technologies
                </h3>
                <p className="font-mono text-sm text-slate-900 dark:text-slate-100">
                  {active.technologies.join(' · ')}
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Typical Use Cases
                </h3>
                <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc pl-4">
                  {active.useCases.map((uc) => (
                    <li key={uc}>{uc}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Development Process */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-2">
              <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Delivery Lifecycle Followed
              </h3>
              <p className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200">
                {LIFECYCLE_STAGES.map((st) => `${st.step}. ${st.title}`).join('  ->  ')}
              </p>
            </div>

            {/* Related Services + CTA */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
                  Related Services
                </span>
                <div className="flex flex-wrap gap-3">
                  {related.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => setSelectedId(rel.id)}
                      className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      {rel.title}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onNavigate('/contact', {
                    prefillService: active.title === 'API Development & Integration' ? 'API Development' : active.title === 'ERP & Business Automation' ? 'ERP & Automation' : active.title,
                    prefillDescription: `Requesting technical consultation regarding ${active.title}.`,
                  })
                }
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors"
              >
                <span>Inquire About {active.title}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
