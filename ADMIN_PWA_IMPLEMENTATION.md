# RVITians — Admin-Only PWA Implementation

The RVITians **Command Center (`/admin`)** is implemented as an **authenticated-only Progressive Web App (PWA)**. Public visitors never see PWA installation UI, manifest links, or Service Worker registrations.

---

## 1. Architecture & Isolation

| Surface | Manifest `<link>` | Service Worker | Install UI |
|---|---|---|---|
| **Public Pages** (`/`, `/about`, `/services`, `/solutions`, `/products`, `/portfolio`, `/careers`, `/contact`, `/chat`, `/privacy`, `/terms`, `/sitemap`, `404`) | **None** | **None** | **None** |
| **Admin Login Page** (`/admin` unauthenticated) | `admin-manifest.webmanifest` (for standalone launch) | **Unregistered / None** | **Hidden** |
| **Authenticated Admin Console** (`/admin` after PHP verify + bootstrap) | `admin-manifest.webmanifest` | `admin-sw.js` (scope: `<base>/admin`) | **Shown** (`Install RVITians Admin App`) |

---

## 2. Implemented Files

1. **Icons (`public/assets/pwa/` & `dist/assets/pwa/`):**
   - [admin-icon.svg](file:///d:/rvitians/public/assets/pwa/admin-icon.svg)
   - [admin-icon-192.png](file:///d:/rvitians/public/assets/pwa/admin-icon-192.png) (`192×192`, `any maskable`)
   - [admin-icon-512.png](file:///d:/rvitians/public/assets/pwa/admin-icon-512.png) (`512×512`, `any maskable`)

2. **Dynamic Manifest, Offline Page & Service Worker ([index.php](file:///d:/rvitians/index.php)):**
   - `GET /admin-manifest.webmanifest` — Dynamic JSON manifest setting `start_url`, `scope`, and `icons[].src` dynamically for either `/` or `/rvitians/`.
   - `GET /admin-offline.html` — Static unauthenticated offline fallback showing **Connection Required** with zero confidential/admin data.
   - `GET /admin-sw.js` — Service Worker served with `Service-Worker-Allowed: <base>/admin` and `Cache-Control: no-store`.

3. **Frontend Component & Auth Lifecycle:**
   - [AdminPwaInstallCard.tsx](file:///d:/rvitians/src/components/command-center/AdminPwaInstallCard.tsx) — Displays:
     - Title: `Install RVITians Admin App`
     - Description: `Install the Admin Command Center on your device for a convenient app-like experience.`
     - Status badge: `Installed`, `Ready to Install`, `Manual Install`, or `Not Supported`
     - Button: `Install Admin App` (shown when `beforeinstallprompt` is supported and app is not yet installed)
     - Platform-specific manual install instructions (iOS Safari, macOS Safari, Chrome/Edge address bar, Firefox unsupported notice)
   - [AdminConsolePage.tsx](file:///d:/rvitians/src/pages/AdminConsolePage.tsx) — Registers `/admin-sw.js` **only** when `authenticated && Boolean(bootstrap)` is confirmed by PHP; mounts `AdminPwaInstallCard` only inside the authenticated dashboard/settings views; unregisters `/admin-sw.js` and sends `PURGE_ADMIN_CACHES` on logout or `401` session expiration.
   - [ccClient.tsx](file:///d:/rvitians/src/components/command-center/ccClient.tsx) — Enforces `cache: 'no-store'` on all `ccFetch` API requests.

---

## 3. Caching & Security Rules (`admin-sw.js`)

- **Network-Only (Never Cached):**
  - All `POST`, `PUT`, `PATCH`, `DELETE` requests
  - All `/api/*` and `/php/*` requests (returns JSON `503 { ok: false, offline: true }` if offline)
  - All `/admin` HTML navigation requests (network-only `{ cache: 'no-store' }`; falls back to unauthenticated `admin-offline.html` only when offline)
- **Cached Safe Static Assets Only:**
  - `<base>/admin-offline.html`
  - `<base>/assets/pwa/admin-icon-192.png`, `<base>/assets/pwa/admin-icon-512.png`
  - `<base>/dist/assets/*` (public static Vite JS/CSS bundles)
- **PWA Launch Security:** Launching the installed PWA opens `<base>/admin`, which always verifies the session against PHP `/api/rvit/admin/verify` (`401` redirects immediately to the login gate and clears any cached/session state).

