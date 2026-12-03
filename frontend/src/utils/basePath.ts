import { VALID_ROUTES } from './rvitiansLogic';

declare global {
  interface Window {
    __RVIT_BASE__?: string;
    __RVIT_NOT_FOUND__?: boolean;
    __RVIT_CSRF__?: string;
  }
}

/**
 * Returns the deployment base path without trailing slash (e.g. "/rvitians" or "").
 * Reads PHP-injected window.__RVIT_BASE__ first, falling back to "/rvitians" when
 * hosted under /rvitians/ in XAMPP.
 */
export function getBasePath(): string {
  if (typeof window === 'undefined') return '';
  if (typeof window.__RVIT_BASE__ === 'string') {
    const clean = window.__RVIT_BASE__.trim().replace(/\/+$/, '');
    return clean === '/' ? '' : clean;
  }
  const path = window.location.pathname || '/';
  if (path === '/rvitians' || path.startsWith('/rvitians/')) {
    return '/rvitians';
  }
  return '';
}

/**
 * Strips the deployment base path from a browser pathname so route matching
 * always sees canonical routes like "/", "/about", "/admin", etc.
 */
export function stripBasePath(pathname: string): string {
  const base = getBasePath();
  let p = pathname || '/';
  if (base && (p === base || p.startsWith(`${base}/`))) {
    p = p.slice(base.length) || '/';
  }
  return p.startsWith('/') ? p : `/${p}`;
}

/**
 * Prefixes a root-relative path ("/api/...", "/assets/...", "/about") with the
 * active deployment base path when running under a subdirectory like /rvitians/.
 */
export function withBasePath(path: string): string {
  if (!path) return path;
  if (/^(https?:|mailto:|tel:|data:|blob:|#|\.\/|\.\.\/)/i.test(path)) {
    return path;
  }
  const base = getBasePath();
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (!base) return normalized;
  if (normalized === base || normalized.startsWith(`${base}/`)) {
    return normalized;
  }
  return `${base}${normalized}`;
}

export function isKnownAppRoute(pathname: string): boolean {
  const stripped = stripBasePath(pathname).split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  let lower = stripped.toLowerCase();
  if (lower.endsWith('.php')) {
    lower = lower.slice(0, -4) || '/';
  }
  if (lower === '/index' || lower === '/start-project' || lower === '/admin-console') return true;
  return (VALID_ROUTES as readonly string[]).includes(lower);
}

