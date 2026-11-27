import { COMPANY_META, PRIVACY_SECTIONS, SERVICES_DETAILED, TERMS_SECTIONS, PRODUCT_DOMAINS } from '../data/siteData';
import type { AppRoute } from '../types/rvitians';

export function PrivacyPage() {
  return (
    <section className="py-16">
      <div className="max-w-4xl mx-auto px-6 space-y-8">
        <header className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-6">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400">
            Legal Documentation
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Privacy Policy
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Published by RVITians ({COMPANY_META.officialUrl}). Reflects current website and form-processing practices; subject to formal legal counsel review prior to commercial updates.
          </p>
        </header>

        <div className="space-y-6">
          {PRIVACY_SECTIONS.map((sec) => (
            <article
              key={sec.title}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 space-y-2"
            >
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{sec.title}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{sec.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function TermsPage() {
  return (
    <section className="py-16">
      <div className="max-w-4xl mx-auto px-6 space-y-8">
        <header className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-6">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400">
            Legal Documentation
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Terms &amp; Conditions
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Applies to access and use of {COMPANY_META.officialUrl}. Formal client engagements remain governed by executed Master Services Agreements (MSAs) and Statements of Work (SOWs).
          </p>
        </header>

        <div className="space-y-6">
          {TERMS_SECTIONS.map((sec) => (
            <article
              key={sec.title}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 space-y-2"
            >
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{sec.title}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{sec.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SitemapPage({
  onNavigate,
}: {
  onNavigate: (route: AppRoute, options?: { focusId?: string }) => void;
}) {
  const routes: { route: AppRoute; title: string; summary: string }[] = [
    { route: '/', title: 'Home', summary: 'Complete company overview, capabilities, identity, services, platforms, technology ecosystem, lifecycle, portfolio, and CTA.' },
    { route: '/about', title: 'About RVITians', summary: 'Company positioning, mission & vision statements, core pillars, RVITians meaning, principles, and work approach.' },
    { route: '/services', title: 'Services', summary: 'All twelve specialized software engineering, cloud, AI, design, and consulting disciplines.' },
    { route: '/solutions', title: 'Solutions', summary: 'Four outcome-driven business solutions from legacy modernization to AI data pipelines.' },
    { route: '/products', title: 'Products & Platforms', summary: 'Five customizable platform domains: OpsSuite, CloudPulse, Nexus Core, FlowEngine, and LaunchPad.' },
    { route: '/portfolio', title: 'Portfolio', summary: 'Seven engineered showcase case studies filterable by domain.' },
    { route: '/careers', title: 'Careers', summary: 'Engineering culture, four technical tracks, and portfolio submission workflow.' },
    { route: '/contact', title: 'Contact', summary: 'Published Chebrolu, Guntur AP office details, hours, and validated inquiry workflow.' },
    { route: '/chat', title: 'AI Project Scoping Chatboard', summary: 'Interactive project scoping assistant, live requirement brief builder, and active request status tracker.' },
    { route: '/admin', title: 'Engineering Triage Console', summary: 'Authenticated RVITians developer operations portal for briefs, triage actions, and client messaging.' },
    { route: '/privacy', title: 'Privacy Policy', summary: 'Data collection, security, retention, and user privacy rights.' },
    { route: '/terms', title: 'Terms & Conditions', summary: 'Website usage terms, IP, MSA/SOW governance, and Indian law jurisdiction.' },
    { route: '/sitemap', title: 'Sitemap', summary: 'Complete route directory across the RVITians website.' },
  ];

  return (
    <section className="py-16">
      <div className="max-w-7xl mx-auto px-6 space-y-10">
        <header className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-6">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400">
            Directory
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Website Sitemap
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Navigate directly to every page, service discipline, and customizable platform domain across RVITians.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {routes.map((item) => (
            <a
              key={item.route}
              href={item.route}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(item.route);
              }}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 hover:border-blue-500 transition-colors space-y-1.5"
            >
              <div className="font-mono text-xs text-blue-700 dark:text-blue-400">{item.route}</div>
              <div className="text-base font-bold text-slate-900 dark:text-white">{item.title}</div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.summary}</p>
            </a>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Service Deep Links (/services)</h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {SERVICES_DETAILED.map((s) => (
                <li key={s.id}>
                  <a
                    href="/services"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/services', { focusId: s.id });
                    }}
                    className="text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    {s.number}. {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Platform Domains (/products)</h2>
            <ul className="space-y-2 text-xs">
              {PRODUCT_DOMAINS.map((p) => (
                <li key={p.id}>
                  <a
                    href="/products"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/products', { focusId: p.id });
                    }}
                    className="text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    {p.name} — {p.category}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
