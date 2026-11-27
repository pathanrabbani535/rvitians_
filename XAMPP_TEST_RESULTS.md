# RVITians — Final XAMPP, cPanel & Admin-Only PWA Test Results

**Execution Date:** 2026-11-25  
**Environment:** Windows + XAMPP (`Apache/2.4.58`, `PHP 8.2.12`, `MySQL 8.0 / MariaDB`), `D:\xampp\htdocs\rvitians` → `D:\rvitians`, headless Google Chrome (`playwright-core` in isolated scratch directory)

---

## 1. Automated Build & Static Analysis

| Test | Type | Status | Observed Evidence |
|---|---|---|---|
| TypeScript check (`npm run lint`) | Automated CLI | **PASS** | `tsc --noEmit` exited with code `0` after final edit. |
| Vite production build (`npm run build`) | Automated CLI | **PASS** | `vite build` bundled 1,711 modules (`dist/.vite/manifest.json` + Admin PWA icons) in `1.88s`. |
| PHP syntax check (`php -l`) across all `.php` files | Automated CLI | **PASS** | `0` syntax errors across all root & `php/` files. |
| Domain-root (`/`) simulation (`verify_root_domain.php`) | Automated CLI | **PASS** | Confirmed `window.__RVIT_BASE__ = ""`, `start_url: "/admin"`, `scope: "/admin"`, icon `/assets/pwa/admin-icon-192.png`. |

---

## 2. Automated Database & Live Apache HTTP Tests (`rvitians_db`)

| Test | Type | Status | Observed Evidence |
|---|---|---|---|
| MySQL PDO connection & 5 migrations (`001`–`005`) | Automated DB | **PASS** | 54 tables intact; `PASS=12, FAIL=0` across repository CRUD & backup SHA-256 tests. |
| All 13 SPA routes + `/robots.txt` + `/sitemap.xml` + `/does-not-exist-qa` (`404`) | Automated HTTP | **PASS** | `200` on all 13 routes + SEO files; `404` on unknown route. |
| Protected Admin endpoints (24 authenticated, 4 unauthenticated) | Automated HTTP | **PASS** | `401` when unauthenticated; `200` on all 24 endpoints with Bearer token (`PASS=27, FAIL=0`). |
| Contact & Careers APIs (`POST /api/contact`, `POST /api/careers`, `POST /api/rvit/chat`) | Automated HTTP | **PASS** | `POST /api/contact` returned `201` (`RVT-...`); `GET` returned `405`; Talksy chat returned `200`. |
| cPanel `.htaccess` security blocks (`*.md`, `.env.example`, `php/config.php`, `php/includes/db.php`, `src/App.tsx`, `001_initial_schema.sql`) | Automated Browser/HTTP | **PASS** | All returned `HTTP 403 Forbidden`. |

---

## 3. Automated Admin-Only PWA & Browser QA Suite (`run_pwa_cpanel_qa.php`)

| # | Requirement Tested | Type | Status | Observed Evidence |
|---|---|---|---|---|
| 1 | Public website has NO PWA installation UI, manifest, or SW (`/`, `/about`, `/portfolio`, `/chat`, `/contact`) | Automated Browser | **PASS** | `hasManifestLink: false`, `hasInstallUi: false`, `swRegs: 0` on all 5 public routes. |
| 2 | Admin login page has NO installation UI & no active SW | Automated Browser | **PASS** | `hasInstallUi: false`, `hasLoginGate: true`, `swRegs: 0`, `unauthVerifyStatus: 401`, `manifestHref: "/rvitians/admin-manifest.webmanifest"`. |
| 3 | Successful admin login displays `Install RVITians Admin App` & registers SW | Automated Browser | **PASS** | `hasCardTitle: true`, `hasDesc: true`, `swCount: 1`, `scope: "http://localhost/rvitians/admin"`, `active: true`. |
| 4 | Refreshing authenticated admin session preserves session & install card | Automated Browser | **PASS** | `stillAuthed: true`, `installCardVisible: true`. |
| 5 | Admin logout hides install card, clears token & purges caches/SW | Automated Browser | **PASS** | `loginGateVisible: true`, `installUiHidden: true`, `tokenCleared: true`, `cachesAfterLogout: 0`, `swAfterLogout: 0`. |
| 6 | Expired/invalid session returns user to login, clears token & hides install UI | Automated Browser | **PASS** | `loginGateVisible: true`, `installUiHidden: true`, `tokenCleared: true`. |
| 7 | Unauthenticated admin APIs return `401` | Automated Browser/HTTP | **PASS** | `/api/rvit/admin/verify`, `/api/rvit/cc/bootstrap`, `/api/rvit/cc/users`, `/api/rvit/developer/social-links` returned `401`. |
| 8 | Admin APIs remain functional with active SW (`FAQs`, `Bootstrap`, `Overview`) | Automated Browser | **PASS** | Loaded cleanly with `pageErrors: []`. |
| 9 | Public pages, navigation, responsive layouts (`1440×900`, `768×1024`, `390×844`) & reduced motion | Automated Browser | **PASS** | `0` broken images, `fontStatus: "loaded"`, `overflow: false` across viewports. |
| 10 | Contact & Careers forms validation and MySQL persistence | Automated Browser/HTTP | **PASS** | Careers form confirmed in browser (`careersOk: true`); Contact form confirmed in browser (`RVT-20261125-0002`) and re-verified `POST /api/contact` (`HTTP 201`); test rows cleaned up. |
| 11 | Talksy AI PHP integration & status reporting | Automated Browser | **PASS** | `replyOk: true`, `sidebarEmailOk: true`. |
| 12 | Offline fallback works without exposing private data | Automated Browser | **PASS** | `offlineHtmlShowsConnectionRequired: true`, `offlineHtmlHasNoPrivateData: true`, offline API fetch returned `503 { ok: false, offline: true }`. |
| 13 | Zero sensitive API responses in Cache Storage (`window.caches`) | Automated Browser | **PASS** | `sensitiveCached: []`; only `/admin-offline.html`, `/assets/pwa/admin-icon-*.png`, and `/dist/assets/*` cached. |
| 14 | Production Vite build & PHP syntax checks | Automated CLI | **PASS** | `tsc --noEmit` (`0`), `vite build` (`1.88s`), `php -l` (`ALL_PHP_SYNTAX_OK`). |

---

## 4. Not Tested / Requires Manual or Live Hosting Action

| Item | Status | Notes |
|---|---|---|
| Native OS browser install prompt (`beforeinstallprompt` click → desktop/mobile standalone window launch) | **NOT TESTED** | Headless Chrome does not trigger interactive OS install dialogs; test manually on HTTPS (cPanel AutoSSL) or Chrome/Edge at `http://localhost/rvitians/admin`. |
| Live cPanel server upload & AutoSSL verification | **NOT TESTED** | Local environment is XAMPP (`D:\xampp`); deploy following [CPANEL_DEPLOYMENT_GUIDE.md](file:///d:/rvitians/CPANEL_DEPLOYMENT_GUIDE.md). |
| Live Gemini / OpenRouter LLM responses in Talksy AI | **BLOCKED (MISSING KEY)** | `GEMINI_API_KEY` and `OPENROUTER_API_KEY` are not configured in `php/.env` / `.env.rvitians`. |
| Manual admin passphrase login & rotation | **NOT TESTED** | Existing admin password left untouched; test manually at `/admin`. |
