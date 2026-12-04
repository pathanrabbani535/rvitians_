import { useEffect, useState } from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { COMPANY_META } from '../data/siteData';
import type { AppRoute, SocialLinkItem } from '../types/rvitians';
import { DEFAULT_SOCIAL_LINKS, getVisibleSocialLinks } from '../utils/rvitiansLogic';
import { withBasePath } from '../utils/basePath';
import { SocialBrandIcon } from './FloatingShareMenu';
import { FooterSeasonalCollection, type SeasonalAtmosphereMode } from './SeasonalSnowfall';

interface FooterProps {
  onNavigate: (route: AppRoute, options?: { focusId?: string }) => void;
  seasonalActive?: boolean;
  seasonMode?: SeasonalAtmosphereMode;
}

export function Footer({ onNavigate, seasonalActive, seasonMode }: FooterProps) {
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>(() =>
    DEFAULT_SOCIAL_LINKS.map((item) => ({ ...item })),
  );

  useEffect(() => {
    let active = true;
    fetch(withBasePath('/api/rvit/social-links'), { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.ok && Array.isArray(data.links)) {
          setSocialLinks(data.links as SocialLinkItem[]);
        }
      })
      .catch(() => undefined);

    const onSocialLinksUpdated = (e: Event) => {
      const detail = (e as CustomEvent<SocialLinkItem[]>).detail;
      if (Array.isArray(detail)) {
        setSocialLinks(detail);
      }
    };
    const onStorageSync = (e: StorageEvent) => {
      if (e.key !== 'rvit_social_links_snapshot' || !e.newValue) return;
      try {
        const parsed = JSON.parse(e.newValue) as { links?: SocialLinkItem[] };
        if (Array.isArray(parsed.links)) setSocialLinks(parsed.links);
      } catch {
        // Ignore malformed snapshot
      }
    };
    window.addEventListener('rvit:social-links-updated', onSocialLinksUpdated);
    window.addEventListener('storage', onStorageSync);
    return () => {
      active = false;
      window.removeEventListener('rvit:social-links-updated', onSocialLinksUpdated);
      window.removeEventListener('storage', onStorageSync);
    };
  }, []);

  const visibleLinks = getVisibleSocialLinks(socialLinks);

  function go(e: React.MouseEvent, route: AppRoute, focusId?: string) {
    e.preventDefault();
    onNavigate(route, focusId ? { focusId } : undefined);
  }

  return (
    <footer className="relative bg-slate-950 text-slate-300 border-t border-slate-800 py-16">
      <FooterSeasonalCollection active={seasonalActive} mode={seasonMode} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-px opacity-60"
        style={{ background: 'linear-gradient(to right, transparent, var(--rvit-season-accent), transparent)' }}
      />
      <div className="relative z-20 max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-slate-800">
          <div className="space-y-4">
            <a
              href="/"
              onClick={(e) => go(e, '/')}
              aria-label="RVITians Home"
              className="inline-flex items-center rounded-xl bg-white/95 px-3 py-1.5 shadow-sm ring-1 ring-white/20 transition-transform hover:scale-[1.02]"
            >
              <img
                src={withBasePath('/assets/rvitians-logo.png')}
                alt="RVITians"
                className="h-8 w-auto object-contain select-none"
              />
            </a>
            <p className="text-xs font-medium text-blue-300 leading-relaxed">
              {COMPANY_META.interpretation}
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">
              {COMPANY_META.positioning}
            </p>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-800 bg-slate-900/90 text-[11px] font-mono text-slate-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
              <span>Available for Software &amp; AI Builds</span>
            </div>

            {/* Social Channel Icons placed below the descriptive paragraph */}
            {visibleLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {visibleLinks.map((item) => (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.label}
                    title={item.label}
                    className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0 p-1 text-slate-300 hover:text-white hover:border-sky-500/50 hover:bg-slate-800 transition-colors"
                  >
                    <SocialBrandIcon id={item.id} className="w-full h-full object-contain" />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white mb-4">Services</h2>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li>
                <a href="/services" onClick={(e) => go(e, '/services', 'custom-software-development')} className="hover:text-white transition-colors">
                  Custom Software
                </a>
              </li>
              <li>
                <a href="/services" onClick={(e) => go(e, '/services', 'website-development')} className="hover:text-white transition-colors">
                  Website Development
                </a>
              </li>
              <li>
                <a href="/services" onClick={(e) => go(e, '/services', 'mobile-application-development')} className="hover:text-white transition-colors">
                  Mobile Applications
                </a>
              </li>
              <li>
                <a href="/services" onClick={(e) => go(e, '/services', 'enterprise-application-development')} className="hover:text-white transition-colors">
                  Enterprise Applications
                </a>
              </li>
              <li>
                <a href="/services" onClick={(e) => go(e, '/services', 'ai-machine-learning')} className="hover:text-white transition-colors">
                  AI &amp; Machine Learning
                </a>
              </li>
              <li>
                <a href="/services" onClick={(e) => go(e, '/services', 'data-analytics')} className="hover:text-white transition-colors">
                  Data Science &amp; Analytics
                </a>
              </li>
              <li>
                <a href="/services" onClick={(e) => go(e, '/services', 'cloud-solutions')} className="hover:text-white transition-colors">
                  Cloud Solutions
                </a>
              </li>
              <li className="pt-1">
                <a href="/services" onClick={(e) => go(e, '/services')} className="font-semibold text-sky-400 hover:underline">
                  Explore All 12 Services &rarr;
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white mb-4">Products</h2>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li>
                <a href="/products" onClick={(e) => go(e, '/products', 'opssuite')} className="hover:text-white transition-colors">
                  OpsSuite Apps
                </a>
              </li>
              <li>
                <a href="/products" onClick={(e) => go(e, '/products', 'cloudpulse')} className="hover:text-white transition-colors">
                  CloudPulse SaaS
                </a>
              </li>
              <li>
                <a href="/products" onClick={(e) => go(e, '/products', 'nexus-core')} className="hover:text-white transition-colors">
                  Nexus Enterprise
                </a>
              </li>
              <li>
                <a href="/products" onClick={(e) => go(e, '/products', 'flowengine')} className="hover:text-white transition-colors">
                  FlowEngine AI
                </a>
              </li>
              <li>
                <a href="/products" onClick={(e) => go(e, '/products', 'launchpad')} className="hover:text-white transition-colors">
                  LaunchPad Platforms
                </a>
              </li>
              <li>
                <a href="/solutions" onClick={(e) => go(e, '/solutions')} className="hover:text-white transition-colors">
                  Solutions Hub
                </a>
              </li>
              <li>
                <a
                  href="/buildx"
                  onClick={(e) => go(e, '/buildx')}
                  className="hover:text-white transition-colors text-amber-300/90 hover:text-amber-200"
                >
                  BuildX – Student Freelancing
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-white">Company &amp; Contact</h2>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <a href="/about" onClick={(e) => go(e, '/about')} className="hover:text-white transition-colors">
                  About RVITians
                </a>
              </li>
              <li>
                <a href="/about#vanguard-dev" onClick={(e) => go(e, '/about', 'vanguard-dev')} className="hover:text-white transition-colors">
                  Vanguard Dev Squad
                </a>
              </li>
              <li>
                <a href="/portfolio" onClick={(e) => go(e, '/portfolio')} className="hover:text-white transition-colors">
                  Portfolio Showcase
                </a>
              </li>
              <li>
                <a href="/careers" onClick={(e) => go(e, '/careers')} className="hover:text-white transition-colors">
                  Careers
                </a>
              </li>
              <li>
                <a href="/contact" onClick={(e) => go(e, '/contact')} className="hover:text-white transition-colors">
                  Contact Us
                </a>
              </li>
              <li>
                <a href="/privacy" onClick={(e) => go(e, '/privacy')} className="hover:text-white transition-colors">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="/terms" onClick={(e) => go(e, '/terms')} className="hover:text-white transition-colors">
                  Terms &amp; Conditions
                </a>
              </li>
            </ul>

            <ul className="pt-2 border-t border-slate-800 space-y-2 text-xs text-slate-400">
              <li className="flex items-start gap-2">
                <Mail className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
                <a href={`mailto:${COMPANY_META.email}`} className="hover:text-white transition-colors break-all">
                  {COMPANY_META.email}
                </a>
              </li>
              <li className="flex items-start gap-2 tabular-nums">
                <Phone className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
                <a href="tel:+919951222238" className="hover:text-white transition-colors">
                  {COMPANY_META.phone}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{COMPANY_META.fullAddress}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            &copy; 2026 RVITians Technologies. Built with care for the teams we serve.
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <a href="/privacy" onClick={(e) => go(e, '/privacy')} className="hover:text-white transition-colors">
              Privacy Policy
            </a>
            <a href="/terms" onClick={(e) => go(e, '/terms')} className="hover:text-white transition-colors">
              Terms &amp; Conditions
            </a>
            <a href="/sitemap" onClick={(e) => go(e, '/sitemap')} className="hover:text-white transition-colors">
              Sitemap
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
