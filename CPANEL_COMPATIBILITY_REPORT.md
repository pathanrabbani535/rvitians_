# RVITians — cPanel Compatibility & Production Security / PWA Scope Audit Report

**Project:** `D:\rvitians` (XAMPP junction `D:\xampp\htdocs\rvitians`)  
**Audit Date:** 2026-11-25

---

## 1. Compatibility & Production Security Checklist

| Audit Item | Status | Observed Evidence / Implementation |
|---|---|---|
| 1. `/admin-sw.js` legal registration with `/admin` scope (XAMPP & cPanel) | **PASS** | Served at `<base>/admin-sw.js` with `scope: <base>/admin` (a sub-path of `<base>/` per W3C Path Restriction) AND explicit `Service-Worker-Allowed: <base>/admin`. Chrome confirmed `active: true` at `http://localhost/rvitians/admin`. |
| 2. `Service-Worker-Allowed` & Security Header Inspection | **PASS (FIXED)** | Confirmed `Service-Worker-Allowed: /rvitians/admin`. Fixed duplicate `X-Content-Type-Options: nosniff,nosniff` and `X-Frame-Options: SAMEORIGIN,SAMEORIGIN` in [.htaccess](file:///d:/rvitians/.htaccess) via `Header unset` before `Header always set` — Apache now emits single clean `nosniff` and `SAMEORIGIN` headers. |
| 3. Service Worker cannot control public website routes | **PASS** | With `admin-sw.js` active on `/rvitians/admin`, Chrome visited `/`, `/about`, `/services`, `/portfolio`, `/careers`, `/contact`, and `/chat`: `controlled: false`, `controllerScript: null`, `hasManifest: false` on all 7 public routes. |
| 4. Manifest `scope` and `start_url` for domain-root & subdirectory | **PASS** | Subdirectory `/rvitians/`: `start_url: "/rvitians/admin"`, `scope: "/rvitians/admin"`. Domain-root `/`: `start_url: "/admin"`, `scope: "/admin"` (verified via `verify_root_domain.php`). |
| 5. Logout & expired sessions unregister SW and purge caches | **PASS** | Logout & `401` expiry call `purgeAdminPwaState()` (`PURGE_ADMIN_CACHES` + `reg.unregister()`) and clear `sessionStorage`. Verified `cachesAfterLogout: 0`, `swAfterLogout: 0`, `tokenCleared: true`. |
| 6. Direct navigation to `/admin` always checks PHP authentication | **PASS** | `/admin` is served with `Cache-Control: no-store, no-cache, must-revalidate`, `admin-sw.js` uses network-only (`cache: 'no-store'`) for HTML navigation, and `AdminConsolePage` immediately executes `GET /api/rvit/admin/verify` (`cache: 'no-store'`) backed by `admin_sessions` in MySQL. |
| 7. Installed Admin PWA cannot expose private data after logout/expiry | **PASS** | Real MySQL `expires_at` expiration returned `HTTP 401` on both `/api/rvit/admin/verify` and `/api/rvit/cc/bootstrap`; offline fallback (`admin-offline.html`) contains zero private data; Cache Storage holds `sensitiveCached: []`. |
| 8. Manifest & SW MIME types and `Cache-Control` headers | **PASS** | `admin-sw.js`: `application/javascript; charset=utf-8`, `Cache-Control: no-store, no-cache, must-revalidate`. `admin-manifest.webmanifest`: `application/manifest+json; charset=utf-8`, `Cache-Control: no-store, no-cache, must-revalidate`. `admin-offline.html`: `text/html; charset=utf-8`, `Cache-Control: no-cache`. |
| 9. HTTPS installation requirements | **PASS** | `AdminPwaInstallCard.tsx` and `AdminConsolePage.tsx` gate SW registration and PWA install status on `window.isSecureContext` (satisfied by `http://localhost` locally and by HTTPS/AutoSSL on cPanel); non-secure contexts display clear HTTPS requirement guidance. |
| 10. Production build, PHP syntax checks & cPanel `.htaccess` blocks | **PASS** | `tsc --noEmit` (`0`), `vite build` (`dist/`), `php -l` (`ALL_PHP_SYNTAX_OK`), and `HTTP 403` on `.env.example`, `*.md`, `php/config.php`, `php/includes/db.php`, `src/App.tsx`, `001_initial_schema.sql`. |

---

## 2. Hosting Notes for Live cPanel Deployment

- Enable **AutoSSL / HTTPS** on the cPanel domain before testing interactive PWA installation (`beforeinstallprompt` requires a secure origin).
- Place `.env.rvitians` outside `public_html/` (e.g. `/home/<cpanel_user>/.env.rvitians`, mode `0600`) with `COOKIE_SECURE=true` and `APP_ENV=production`.
- Set `GEMINI_API_KEY` or `OPENROUTER_API_KEY` in `.env.rvitians` to activate live LLM responses in Talksy AI.
