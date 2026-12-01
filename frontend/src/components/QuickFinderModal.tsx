import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Compass, Search, X } from 'lucide-react';
import {
  PORTFOLIO_CASE_STUDIES,
  PRODUCT_DOMAINS,
  SERVICES_DETAILED,
  SOLUTIONS_DETAILED,
} from '../data/siteData';
import type { AppRoute, PortfolioCaseStudy } from '../types/rvitians';

interface QuickFinderModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (
    route: AppRoute,
    options?: { focusId?: string; prefillService?: string; prefillDescription?: string },
  ) => void;
  onSelectProject: (project: PortfolioCaseStudy) => void;
}

interface SearchEntry {
  id: string;
  kind: 'Page' | 'Service' | 'Platform' | 'Solution' | 'Case Study';
  title: string;
  subtitle: string;
  keywords: string;
  action: () => void;
}

const QUICK_PAGES: { label: string; route: AppRoute; summary: string }[] = [
  { label: 'AI Project Scoping Chatboard', route: '/chat', summary: 'Interactive AI project scoping, live brief extraction & request status tracking' },
  { label: 'Engineering Triage Console', route: '/admin', summary: 'Authenticated developer triage portal for scoped briefs, inquiries & client threads' },
  { label: 'Services (12 Disciplines)', route: '/services', summary: 'Custom software, web, mobile, AI, cloud & ERP' },
  { label: 'Platforms (5 Domains)', route: '/products', summary: 'OpsSuite, CloudPulse, Nexus Core, FlowEngine, LaunchPad' },
  { label: 'Business Solutions', route: '/solutions', summary: 'Legacy modernization, unified ops, portals & AI pipelines' },
  { label: 'Portfolio Case Studies', route: '/portfolio', summary: 'Medico Overseas, Timetable Management, Traya Yukti LMS, ANNADHATTA SARATHI & MetaExtractor' },
  { label: 'About RVITians', route: '/about', summary: 'Company mission, principles & engineering mindset' },
  { label: 'Careers & Tracks', route: '/careers', summary: 'Full-stack, data science & analytics, frontend/mobile & UI/UX roles' },
  { label: 'Start a Project / Contact', route: '/contact', summary: 'Project intake, consultation & Chebrolu, Guntur AP office details' },
];

export function QuickFinderModal({
  open,
  onClose,
  onNavigate,
  onSelectProject,
}: QuickFinderModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const entries: SearchEntry[] = useMemo(() => {
    const list: SearchEntry[] = [];

    QUICK_PAGES.forEach((p) => {
      list.push({
        id: `page-${p.route}`,
        kind: 'Page',
        title: p.label,
        subtitle: p.summary,
        keywords: `${p.label} ${p.summary} ${p.route}`.toLowerCase(),
        action: () => {
          onNavigate(p.route);
          onClose();
        },
      });
    });

    SERVICES_DETAILED.forEach((s) => {
      list.push({
        id: `service-${s.id}`,
        kind: 'Service',
        title: `${s.number}. ${s.title}`,
        subtitle: s.tagline,
        keywords: `${s.title} ${s.tagline} ${s.capabilities.join(' ')} ${s.technologies.join(' ')}`.toLowerCase(),
        action: () => {
          onNavigate('/services', { focusId: s.id });
          onClose();
        },
      });
    });

    PRODUCT_DOMAINS.forEach((d) => {
      list.push({
        id: `platform-${d.id}`,
        kind: 'Platform',
        title: d.name,
        subtitle: `${d.category} · ${d.tagline}`,
        keywords: `${d.name} ${d.category} ${d.tagline} ${d.features.join(' ')}`.toLowerCase(),
        action: () => {
          onNavigate('/products', { focusId: d.id });
          onClose();
        },
      });
    });

    SOLUTIONS_DETAILED.forEach((sol) => {
      list.push({
        id: `solution-${sol.id}`,
        kind: 'Solution',
        title: sol.title,
        subtitle: sol.outcome,
        keywords: `${sol.title} ${sol.outcome} ${sol.capabilities.join(' ')}`.toLowerCase(),
        action: () => {
          onNavigate('/solutions');
          onClose();
        },
      });
    });

    PORTFOLIO_CASE_STUDIES.forEach((proj) => {
      list.push({
        id: `case-${proj.id}`,
        kind: 'Case Study',
        title: `${proj.name} — ${proj.categoryLabel}`,
        subtitle: proj.stack.join(' · '),
        keywords: `${proj.name} ${proj.categoryLabel} ${proj.summary} ${proj.stack.join(' ')}`.toLowerCase(),
        action: () => {
          onClose();
          onSelectProject(proj);
        },
      });
    });

    return list;
  }, [onNavigate, onClose, onSelectProject]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 9);
    return entries.filter((item) => item.keywords.includes(q)).slice(0, 12);
  }, [entries, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0,
        );
      } else if (e.key === 'Enter' && filtered.length > 0) {
        const selected = filtered[activeIndex] ?? filtered[0];
        if (selected) {
          e.preventDefault();
          selected.action();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, filtered, activeIndex]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-slate-950/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Quick Find and Navigation"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1120] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search services, AI, ERP, mobile apps, platforms, or pages..."
            aria-label="Search RVITians"
            className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Quick Find"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Compass className="w-6 h-6 text-slate-400 mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No direct match for &ldquo;{query}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => {
                  onNavigate('/contact', { prefillDescription: `Inquiry regarding: ${query}` });
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800"
              >
                <span>Ask Our Engineering Team</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            filtered.map((item, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={item.action}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-colors flex items-center justify-between gap-4 group ${
                    isSelected
                      ? 'bg-blue-50/90 dark:bg-blue-950/60 ring-1 ring-blue-500/30 dark:ring-sky-400/30'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800/80'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                        {item.kind}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-display font-bold text-sm text-slate-900 dark:text-white truncate">
                        {item.title}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 truncate mt-0.5">
                      {item.subtitle}
                    </p>
                  </div>
                  <ArrowRight
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      isSelected
                        ? 'text-blue-700 dark:text-sky-400 translate-x-0.5'
                        : 'text-slate-400 group-hover:text-blue-700 dark:group-hover:text-blue-400'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>Use ↑/↓ arrows, Enter to open, Esc to close</span>
          <button
            type="button"
            onClick={() => {
              onNavigate('/sitemap');
              onClose();
            }}
            className="font-semibold text-blue-700 dark:text-blue-400 hover:underline"
          >
            View Complete Sitemap
          </button>
        </div>
      </div>
    </div>
  );
}
