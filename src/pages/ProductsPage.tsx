import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Info } from 'lucide-react';
import { PRODUCT_DOMAINS } from '../data/siteData';
import type { AppRoute } from '../types/rvitians';

interface ProductsPageProps {
  initialFocusId?: string;
  onNavigate: (route: AppRoute, options?: { prefillService?: string; prefillDescription?: string }) => void;
}

export function ProductsPage({ initialFocusId, onNavigate }: ProductsPageProps) {
  const [selectedId, setSelectedId] = useState<string>(initialFocusId || PRODUCT_DOMAINS[0].id);

  useEffect(() => {
    if (initialFocusId && PRODUCT_DOMAINS.some((p) => p.id === initialFocusId)) {
      setSelectedId(initialFocusId);
    }
  }, [initialFocusId]);

  const active = PRODUCT_DOMAINS.find((p) => p.id === selectedId) ?? PRODUCT_DOMAINS[0];

  return (
    <div>
      <section className="bg-slate-50 dark:bg-[#070B14] border-b border-slate-200 dark:border-slate-800 py-16 bg-architectural-grid">
        <div className="max-w-7xl mx-auto px-6 space-y-5">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400">
            Our Software Foundations
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white max-w-3xl text-balance">
            Five Flexible Foundations Shaped Around Your Team
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            Instead of forcing your team into rigid off-the-shelf tools, we start from proven foundations and tailor every screen and workflow so it fits like a glove.
          </p>

          <div className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/40 p-4 flex items-start gap-3 max-w-3xl">
            <Info className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              <strong className="text-slate-900 dark:text-white">Tailored for You:</strong> Every platform below is customized and deployed around your exact workflows—so you get a fast head start with software that genuinely belongs to your team.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
            role="tablist"
            aria-label="RVITians Five Product Platform Domains"
          >
            {PRODUCT_DOMAINS.map((prod) => {
              const isSelected = prod.id === active.id;
              return (
                <button
                  key={prod.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedId(prod.id)}
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    isSelected
                      ? 'bg-slate-900 dark:bg-blue-700 text-white border-slate-900 dark:border-blue-600'
                      : 'bg-white dark:bg-[#0B1120] text-slate-900 dark:text-white border-slate-200 dark:border-slate-800 hover:border-blue-400'
                  }`}
                >
                  <div
                    className={`font-mono text-[11px] font-semibold ${
                      isSelected ? 'text-blue-300 dark:text-blue-100' : 'text-blue-700 dark:text-blue-400'
                    }`}
                  >
                    {prod.category}
                  </div>
                  <div className="font-display font-bold text-sm mt-1">{prod.name}</div>
                </button>
              );
            })}
          </div>

          <article
            role="tabpanel"
            aria-label={active.name}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 sm:p-10 space-y-8"
          >
            <header className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-6">
              <p className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">
                {active.category} <span aria-hidden="true">·</span> {active.tagline}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                {active.name}
              </h2>
              <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                {active.description}
              </p>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {active.availabilityNote}
              </p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Purpose &amp; Architecture Overview</h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{active.purpose}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pt-2 border-t border-slate-200 dark:border-slate-800">
                  {active.architectureOverview}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Core Feature Breakdown</h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-slate-700 dark:text-slate-300">
                  {active.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Target User Roles
                </h3>
                <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc pl-4">
                  {active.userRoles.map((role) => (
                    <li key={role}>{role}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Primary Use Cases
                </h3>
                <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc pl-4">
                  {active.useCases.map((uc) => (
                    <li key={uc}>{uc}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Integrations
                </h3>
                <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc pl-4">
                  {active.integrations.map((integ) => (
                    <li key={integ}>{integ}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Deployment Approach
                  </h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">
                    {active.deploymentApproach}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Customization
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    {active.customizationPossibilities}
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Scoped, customized, and deployed specifically for your organization&apos;s requirements.
              </span>
              <button
                type="button"
                onClick={() =>
                  onNavigate('/contact', {
                    prefillService: active.category === 'Enterprise Solutions' ? 'Enterprise Application Development' : active.category === 'Automation Tools' ? 'ERP & Automation' : 'Custom Software Development',
                    prefillDescription: `Interested in tailoring ${active.name} (${active.category}) for our organization.`,
                  })
                }
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors"
              >
                <span>Request Architecture Walkthrough</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
