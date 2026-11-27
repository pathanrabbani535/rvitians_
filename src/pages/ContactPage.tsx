import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { COMPANY_META } from '../data/siteData';
import type { AppRoute } from '../types/rvitians';
import { ContactFormCard } from '../components/ContactFormCard';

interface ContactPageProps {
  prefillService?: string;
  prefillDescription?: string;
  onNavigate: (route: AppRoute) => void;
}

export function ContactPage({
  prefillService = '',
  prefillDescription = '',
  onNavigate,
}: ContactPageProps) {
  return (
    <div>
      <section className="bg-slate-50 dark:bg-[#070B14] border-b border-slate-200 dark:border-slate-800 py-16 bg-architectural-grid">
        <div className="max-w-7xl mx-auto px-6 space-y-4">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400">
            Say Hello
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white max-w-3xl text-balance">
            Let&apos;s Build Something Meaningful Together.
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            Have a fresh idea, a tricky workflow, or a system that needs a little love? Reach out anytime—we&apos;d love to listen and figure out the best next step together.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-[1fr_1.2fr] gap-12 items-start">
          <div className="space-y-8">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] divide-y divide-slate-200 dark:divide-slate-800">
              <div className="p-5 flex items-start gap-3.5">
                <Mail className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Email</div>
                  <a
                    href={`mailto:${COMPANY_META.email}`}
                    className="text-sm font-semibold text-slate-900 dark:text-white hover:underline"
                  >
                    {COMPANY_META.email}
                  </a>
                </div>
              </div>

              <div className="p-5 flex items-start gap-3.5">
                <Phone className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Phone &amp; WhatsApp</div>
                  <a
                    href="tel:+919951222238"
                    className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums hover:underline"
                  >
                    {COMPANY_META.phone}
                  </a>
                </div>
              </div>

              <div className="p-5 flex items-start gap-3.5">
                <MapPin className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Based In</div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {COMPANY_META.fullAddress}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Working with teams everywhere (hybrid &amp; remote)
                  </p>
                </div>
              </div>

              <div className="p-5 flex items-start gap-3.5">
                <Clock className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Hours</div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {COMPANY_META.businessHours}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 space-y-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                What Happens After You Write In
              </h2>
              <ol className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300 list-decimal pl-5">
                <li>
                  <strong className="text-slate-900 dark:text-white">A real person reads your note</strong> — Our engineering leads review your goals carefully (never an automated sales script).
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">A relaxed discovery chat</strong> — We talk through your ideas, timelines, and the simplest path forward.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">A clear, honest plan</strong> — You get a straightforward roadmap with milestones you can actually trust.
                </li>
              </ol>
            </div>
          </div>

          <ContactFormCard
            prefillService={prefillService}
            prefillDescription={prefillDescription}
            onNavigate={onNavigate}
          />
        </div>
      </section>
    </div>
  );
}
