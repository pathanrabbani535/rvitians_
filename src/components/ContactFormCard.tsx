import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { CONTACT_SERVICE_DROPDOWN } from '../data/siteData';
import type { AppRoute } from '../types/rvitians';
import { validateContactForm, type ContactFormInput } from '../utils/rvitiansLogic';
import { withBasePath } from '../utils/basePath';

interface ContactFormCardProps {
  prefillService?: string;
  prefillDescription?: string;
  onNavigate?: (route: AppRoute) => void;
}

const EMPTY_FORM: ContactFormInput = {
  fullName: '',
  email: '',
  phone: '',
  companyName: '',
  serviceRequired: '',
  projectDescription: '',
  websiteHoneypot: '',
};

export function ContactFormCard({
  prefillService = '',
  prefillDescription = '',
  onNavigate,
}: ContactFormCardProps) {
  const [form, setForm] = useState<ContactFormInput>(() => ({
    ...EMPTY_FORM,
    serviceRequired: prefillService,
    projectDescription: prefillDescription,
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{ referenceId: string; message: string } | null>(null);

  useEffect(() => {
    if (prefillService || prefillDescription) {
      setConfirmation(null);
      setForm((prev) => ({
        ...prev,
        serviceRequired: prefillService || prev.serviceRequired,
        projectDescription: prefillDescription || prev.projectDescription,
      }));
    }
  }, [prefillService, prefillDescription]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    const check = validateContactForm(form);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const response = await fetch(withBasePath('/api/contact'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const result = await response.json();

      if (!response.ok || !result.ok) {
        if (result.errors) {
          setErrors(result.errors);
        } else {
          setSubmitError(result.error || 'Submission could not be completed. Please review your entries.');
        }
        return;
      }

      setConfirmation({
        referenceId: result.referenceId,
        message: result.message,
      });
      setForm(EMPTY_FORM);
    } catch {
      setSubmitError('Unable to reach the server right now. Please try again or reach out by email.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 sm:p-8 shadow-sm">
      <div className="mb-6 pb-4 border-b border-slate-200 dark:border-slate-800">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Project &amp; Business Inquiry
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Protected with server-side validation, CSRF security and encrypted database handling.
        </p>
      </div>

      {confirmation ? (
        <div className="py-4 space-y-5" role="status" aria-live="polite">
          <div className="flex items-center gap-3 text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-7 h-7 shrink-0" aria-hidden="true" />
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              Inquiry Received
            </h3>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {confirmation.message}
          </p>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-4 py-3 text-sm">
            Reference ID:{' '}
            <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
              {confirmation.referenceId}
            </span>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
            <p className="text-xs font-semibold text-slate-900 dark:text-white">
              Published Next Steps
            </p>
            <ol className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-decimal pl-4">
              <li>Technical triage</li>
              <li>Discovery discussion</li>
              <li>Technical blueprint and milestone planning</li>
            </ol>
          </div>

          <button
            type="button"
            onClick={() => setConfirmation(null)}
            className="px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            Submit Another Inquiry
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Honeypot field hidden from human visitors for spam prevention */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="contact-website-hp">Leave this field empty</label>
            <input
              id="contact-website-hp"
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
              <label htmlFor="fullName" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Full Name *
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                required
                placeholder="Your full name"
                aria-invalid={Boolean(errors.fullName)}
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.fullName && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.fullName}</p>}
            </div>

            <div>
              <label htmlFor="email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Email Address *
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                placeholder="you@company.com"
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
              <label htmlFor="phone" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Phone Number *
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                required
                placeholder="+91 98765 43210"
                aria-invalid={Boolean(errors.phone)}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.phone && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.phone}</p>}
            </div>

            <div>
              <label htmlFor="companyName" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Company Name
              </label>
              <input
                id="companyName"
                name="companyName"
                type="text"
                placeholder="Your organization (optional)"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="serviceRequired" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Service Required *
            </label>
            <select
              id="serviceRequired"
              name="serviceRequired"
              required
              aria-invalid={Boolean(errors.serviceRequired)}
              value={form.serviceRequired}
              onChange={(e) => setForm({ ...form, serviceRequired: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="">Select a service or inquiry area...</option>
              {CONTACT_SERVICE_DROPDOWN.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            {errors.serviceRequired && (
              <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.serviceRequired}</p>
            )}
          </div>

          <div>
            <label htmlFor="projectDescription" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Project Description *
            </label>
            <textarea
              id="projectDescription"
              name="projectDescription"
              rows={4}
              required
              aria-invalid={Boolean(errors.projectDescription)}
              value={form.projectDescription}
              onChange={(e) => setForm({ ...form, projectDescription: e.target.value })}
              placeholder="Tell us about your project goals, key features, desired timeline or technical requirements..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {errors.projectDescription && (
              <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.projectDescription}</p>
            )}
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
            {submitting ? 'Sending Inquiry...' : 'Send Project Inquiry'}
          </button>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            By submitting this inquiry, you agree that RVITians may process these details strictly to evaluate your request in accordance with our{' '}
            {onNavigate ? (
              <a
                href="/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/privacy');
                }}
                className="underline hover:text-slate-800 dark:hover:text-slate-200"
              >
                Privacy Policy
              </a>
            ) : (
              'Privacy Policy'
            )}
            .
          </p>
        </form>
      )}
    </div>
  );
}
