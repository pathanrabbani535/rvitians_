import { useEffect } from 'react';
import { ArrowRight, CheckCircle2, Rocket, X } from 'lucide-react';
import type { AppRoute, ServiceDetail } from '../types/rvitians';

interface ServiceQuickModalProps {
  service: ServiceDetail | null;
  onClose: () => void;
  onNavigate: (route: AppRoute, options?: { focusId?: string }) => void;
}

export function ServiceQuickModal({ service, onClose, onNavigate }: ServiceQuickModalProps) {
  useEffect(() => {
    if (!service) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [service, onClose]);

  if (!service) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-quick-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 sm:p-8 shadow-2xl space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="space-y-1">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400">
              Discipline {service.number} · Service Overview
            </p>
            <h3
              id="service-quick-modal-title"
              className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white"
            >
              {service.title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">{service.tagline}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close service preview"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {service.description}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4 space-y-2.5">
            <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              Engineering Capabilities
            </h4>
            <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
              {service.capabilities.slice(0, 5).map((cap) => (
                <li key={cap} className="flex items-start gap-2">
                  <CheckCircle2
                    className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{cap}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4 space-y-2.5">
            <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              Key Deliverables
            </h4>
            <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
              {service.deliverables.slice(0, 4).map((deliv) => (
                <li key={deliv} className="flex items-start gap-2">
                  <CheckCircle2
                    className="w-3.5 h-3.5 text-sky-500 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{deliv}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 mr-1">
            Core Stack:
          </span>
          {service.technologies.map((tech) => (
            <span
              key={tech}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-[11px] text-slate-700 dark:text-slate-300"
            >
              {tech}
            </span>
          ))}
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('/services', { focusId: service.id });
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <span>Open Full Service Specs</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('/chat');
            }}
            className="btn-sheen inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold transition-colors"
          >
            <Rocket className="w-4 h-4" aria-hidden="true" />
            <span>Scope With Talksy AI</span>
          </button>
        </div>
      </div>
    </div>
  );
}
