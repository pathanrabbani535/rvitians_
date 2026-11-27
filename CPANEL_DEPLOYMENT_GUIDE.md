# RVITians — cPanel Shared Hosting Deployment Guide

This guide covers deploying **RVITians** onto conventional **cPanel shared hosting** (Apache + PHP 8.2+ + MySQL/MariaDB) with **zero Node.js or Python runtime dependency**.

---

## 1. Server Requirements

| Component | Requirement |
|---|---|
| **Web Server** | Apache 2.4+ (or LiteSpeed Enterprise with Apache `.htaccess` support) |
| **Apache Modules** | `mod_rewrite`, `mod_headers`, `mod_authz_core` |
| **PHP Version** | PHP **8.2+** (tested on PHP 8.2.12) |
| **PHP Extensions** | `pdo_mysql`, `mbstring`, `json`, `curl`, `fileinfo`, `openssl` |
| **Database** | MySQL **8.0+** or MariaDB **10.6+** (`InnoDB`, `utf8mb4`) |
| **SSL / HTTPS** | Let's Encrypt / AutoSSL enabled (required for Admin-Only PWA installation on live domains) |

---

## 2. Exact cPanel Upload Directory Structure

### Recommended Layout (Domain Root `public_html/`, secrets outside webroot)

```text
/home/<cpanel_user>/
├── .env.rvitians                      # Secrets OUTSIDE public_html (DB creds, AI keys)
└── public_html/
    ├── .htaccess                      # Clean SPA/API routing + security blocks
    ├── index.php                      # Front controller, SEO, Admin PWA manifest/SW
    ├── dist/                          # Prebuilt Vite static assets (JS, CSS, media)
    │   ├── .vite/manifest.json
    │   └── assets/
    ├── public/
    │   └── assets/                    # Portfolio images, hero video, PWA icons
    │       ├── aistudio/
    │       ├── portfolio/
    │       └── pwa/
    │           ├── admin-icon.svg
    │           ├── admin-icon-192.png
    │           └── admin-icon-512.png
    └── php/
        ├── .htaccess                  # Blocks internal PHP directories & config.php
        ├── config.php                 # Auto-loads /home/<user>/.env.rvitians
        ├── api/
        │   └── v2_router.php          # REST API router (MySQL PDO)
        ├── database/
        │   ├── migrate.php
        │   └── migrations/
        │       ├── 001_initial_schema.sql
        │       ├── 002_seed_defaults.sql
        │       ├── 003_command_center_enhancements.sql
        │       ├── 004_people_recruitment_schema.sql
        │       └── 005_vanguard_products_settings.sql
        ├── includes/                  # Auth, DB PDO, Repositories, Scoping Engine
        ├── storage/                   # Writable (0755/0775), protected by .htaccess
        └── uploads/                   # Writable (0755/0775), protected by .htaccess
```

> **Subdirectory Support:** If deploying into `public_html/rvitians/`, upload the same files inside `public_html/rvitians/`. `index.php` and `.htaccess` automatically detect `/rvitians` vs `/` with zero code changes. Place `.env.rvitians` at `/home/<cpanel_user>/.env.rvitians` (which `php/config.php` checks automatically via `dirname(BASE_PATH, 3) . '/.env.rvitians'`).

> **Do NOT upload to production:** `node_modules/`, `src/` (optional; blocked by `.htaccess`), `server.ts`, `bun.lock`, `package.json`, `.env.example` (or keep blocked via `.htaccess`).

---

## 3. MySQL Database Creation & Import Instructions

1. In cPanel → **MySQL Databases**:
   - Create a database (e.g. `cpaneluser_rvitians`).
   - Create a dedicated database user (e.g. `cpaneluser_rvitadmin`) with a strong password.
   - Assign **ALL PRIVILEGES** to that user on the new database.
2. **Import / Migrate:**
   - **Option A (cPanel Terminal / SSH — recommended):**
     ```bash
     cd ~/public_html
     php php/database/migrate.php
     ```
   - **Option B (phpMyAdmin):**
     Select the database in **phpMyAdmin → Import** and import the 5 SQL files in exact order:
     1. `php/database/migrations/001_initial_schema.sql`
     2. `php/database/migrations/002_seed_defaults.sql`
     3. `php/database/migrations/003_command_center_enhancements.sql`
     4. `php/database/migrations/004_people_recruitment_schema.sql`
     5. `php/database/migrations/005_vanguard_products_settings.sql`

---

## 4. PHP Environment Configuration (`/home/<cpanel_user>/.env.rvitians`)

Create `/home/<cpanel_user>/.env.rvitians` (permissions `0600`) using [php/.env.example](file:///d:/rvitians/php/.env.example) as a template:

```ini
APP_ENV=production
APP_URL=https://yourdomain.com
SESSION_LIFETIME=28800
COOKIE_SECURE=true

DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=cpaneluser_rvitians
DB_USER=cpaneluser_rvitadmin
DB_PASS=REPLACE_WITH_STRONG_MYSQL_PASSWORD
DB_CHARSET=utf8mb4

# Used once during initial bootstrap if admin_users is empty
RVIT_ADMIN_NAME="RVITians Super Admin"
RVIT_ADMIN_EMAIL="admin@yourdomain.com"
RVIT_ADMIN_PASSWORD="REPLACE_WITH_STRONG_TEMP_PASSWORD"

# Optional Talksy AI External LLM Key (never exposed to browser JS)
GEMINI_API_KEY=""
OPENROUTER_API_KEY=""
```

---

## 5. Directory Permissions

- `php/storage/` → `0755` (or `0775` if PHP runs as non-owner)
- `php/uploads/` → `0755` (or `0775`)
- `/home/<cpanel_user>/.env.rvitians` → `0600`

---

## 6. Deployment Checklist

- [ ] Confirm `dist/` contains fresh `vite build` output (`dist/.vite/manifest.json` present).
- [ ] Upload application files to `public_html/` (or `public_html/rvitians/`).
- [ ] Place `.env.rvitians` outside `public_html/` with `0600` permissions.
- [ ] Create MySQL database + least-privilege user and run migrations `001`–`005`.
- [ ] Verify HTTPS (`AutoSSL`) is active and `COOKIE_SECURE=true` is set.
- [ ] Verify `https://yourdomain.com/api/health` returns `{"ok":true,"database":"connected"}`.
- [ ] Verify `https://yourdomain.com/.env.example`, `/php/config.php`, `/php/includes/db.php`, `/CPANEL_DEPLOYMENT_GUIDE.md` return `403 Forbidden`.
- [ ] Sign in at `/admin` and rotate the administrator password in **Admin Users & Roles**.
- [ ] Test installing the Admin PWA (`Install RVITians Admin App` card inside authenticated `/admin`).

