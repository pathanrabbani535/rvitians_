# RVITians — Final XAMPP & cPanel Deployment Readiness Report

**Project:** `D:\rvitians` (XAMPP junction `D:\xampp\htdocs\rvitians`)  
**Local URL:** `http://localhost/rvitians/`  
**Admin PWA URL:** `http://localhost/rvitians/admin`  
**Database:** `rvitians_db` (MySQL/MariaDB via PDO, migrations `001`–`005` applied)

---

## 1. Runtime Architecture

```text
Browser
  │
  ▼
Apache (.htaccess)
  ├── Public routes (/*)           ──► index.php (no PWA manifest/SW) ──► dist/ static bundle
  ├── Admin route (/admin)         ──► index.php + admin-manifest.webmanifest + admin-sw.js (registered ONLY post-auth)
  ├── Static assets (/dist, /assets) ─► Served directly by Apache (no Node.js)
  └── REST APIs (/api/*)           ──► index.php ──► php/api/v2_router.php ──► MySQL (rvitians_db)
```

---

## 2. Readiness Summary

- **cPanel Compatibility:** Static Vite build (`dist/`), PHP 8.2+ front controller + PDO APIs, outside-`public_html` `.env.rvitians` loading, CGI/FPM/LSAPI `Authorization` header extraction, domain-root (`/`) and subdirectory (`/rvitians/`) auto-detection, and strict `.htaccess` blocking of `.env*`, `*.sql`, `*.md`, `src/`, `php/includes/`, `php/database/`, `php/config.php`, `router.php`, and `php/api/v2_router.php`.
- **Admin-Only PWA:** Manifest and Service Worker (`admin-sw.js`, scope `<base>/admin`) are isolated strictly to authenticated `/admin` sessions. Cache Storage caches only safe static assets and `admin-offline.html` (`sensitiveCached: []`), uses network-only (`cache: 'no-store'`) for all API/auth/HTML requests, and purges caches + unregisters SW on logout or `401` expiry.
- **Preserved Frontend & Backend:** Original React/TypeScript UI, animations, Talksy AI, Contact/Careers forms, and all 21 Admin Command Center modules remain intact and verified against MySQL `rvitians_db`.

---

## 3. Remaining Manual Actions & Production Deployment Requirements

1. **Create `.env.rvitians` (cPanel) or `php/.env` (XAMPP):**
   - Set `APP_ENV=production`, `APP_URL`, `COOKIE_SECURE=true` (on HTTPS), `DB_*` credentials, and `GEMINI_API_KEY` or `OPENROUTER_API_KEY` for Talksy AI.
2. **Test Interactive OS PWA Installation on HTTPS / Chrome / Edge:**
   - Sign in at `/admin` and click **Install Admin App** in the **Install RVITians Admin App** card (or use the browser address-bar install icon / iOS Safari *Add to Home Screen*) to verify native OS standalone installation.
3. **Rotate Admin Password:**
   - Sign in at `/admin` and update the administrator password via **Admin Users & Roles**.
4. **cPanel Upload:**
   - Follow [CPANEL_DEPLOYMENT_GUIDE.md](file:///d:/rvitians/CPANEL_DEPLOYMENT_GUIDE.md) for exact directory structure, database import, AutoSSL, and permissions.
