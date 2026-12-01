# Deploying RVITians Command Center on cPanel / Apache + PHP + MySQL

This guide walks through deploying the pure-PHP **RVITians Command Center** (`/php/`) to standard cPanel or Apache shared hosting with **PHP 8.2+** and **MySQL 8.0+ / MariaDB 10.6+**.

**Zero Node.js, npm, Vite, React build steps, Python, or background daemons are required.**

---

## 1. Hosting Prerequisites

- **PHP 8.2+** with standard extensions enabled (in cPanel → *Select PHP Version*):
  - `pdo_mysql`
  - `mbstring`
  - `json`
  - `fileinfo` (required for secure MIME inspection on file uploads)
  - `curl` (optional, only needed if enabling live OpenRouter/Gemini AI chat)
- **MySQL 8.0+** or **MariaDB 10.6+** (InnoDB + `utf8mb4` support)
- **Apache** with `mod_rewrite` and `.htaccess` overrides enabled
- **SSL/HTTPS** enabled via cPanel AutoSSL / Let's Encrypt

---

## 2. Upload Application Files

Upload the **contents** of the `/php/` directory directly into your cPanel webroot (`public_html/` or your addon domain's document root):

```text
/home/<cpanel_user>/
├── .env.rvitians          <-- Recommended: place credentials ABOVE public_html
└── public_html/
    ├── .htaccess          <-- Included security rules & clean URL routing
    ├── index.php
    ├── site.php
    ├── chat.php
    ├── careers.php
    ├── admin/
    │   ├── index.php      <-- RVITians Command Center
    │   └── login.php
    ├── api/
    ├── assets/
    ├── database/
    ├── includes/
    ├── storage/
    ├── uploads/
    └── ...
```

> **Security Note:** `.htaccess` already blocks direct HTTP access to `.env`, `.sql`, `.md`, and private folders (`database/`, `includes/`, `storage/`, `uploads/`, `tests/`). Placing your environment file one level above `public_html` as `.env.rvitians` provides an extra layer of defense.

---

## 3. Create the MySQL Database & User in cPanel

1. Open **cPanel → MySQL® Databases**.
2. Create a new database (for example: `cpaneluser_rvitians`).
3. Create a new MySQL user (for example: `cpaneluser_rvitapp`) with a strong password.
4. Under **Add User To Database**, attach the user to the database and grant **ALL PRIVILEGES**.

---

## 4. Configure Environment Variables

Copy `php/.env.example` to `/home/<cpanel_user>/.env.rvitians` (recommended) or `public_html/.env`, and fill in your values:

```env
APP_ENV=production
APP_URL=https://rvitians.com

DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=cpaneluser_rvitians
DB_USER=cpaneluser_rvitapp
DB_PASS=REPLACE_WITH_STRONG_MYSQL_PASSWORD
DB_CHARSET=utf8mb4

# Initial Super Admin account created automatically on first migration
RVIT_ADMIN_NAME="RVITians Super Admin"
RVIT_ADMIN_EMAIL="admin@rvitians.com"
RVIT_ADMIN_PASSWORD="REPLACE_WITH_STRONG_INITIAL_PASSWORD"

# Optional Developer Triage API Key (for X-RVIT-Dev-Key)
RVIT_DEV_KEY="REPLACE_WITH_LONG_RANDOM_SECRET"

# Optional Talksy AI Live LLM Keys (works with deterministic engine even if blank)
OPENROUTER_API_KEY=""
OPENROUTER_MODEL="google/gemini-2.0-flash-001"
GEMINI_API_KEY=""
GEMINI_MODEL="gemini-2.0-flash"

# Session Security
SESSION_LIFETIME=28800
COOKIE_SECURE=auto
```

---

## 5. Run Database Migrations & Import Legacy JSON Records

### Option A — Via cPanel Terminal or SSH (Recommended)

From inside `public_html/`:

```bash
php database/migrate.php
```

This single idempotent command will:
1. Execute `database/migrations/001_initial_schema.sql` (20 normalized InnoDB tables).
2. Execute `database/migrations/002_seed_defaults.sql` (Services, Portfolio, Open Positions, FAQs, Company Settings, Social Links, and Talksy AI defaults).
3. Execute `database/migrations/003_command_center_enhancements.sql` (Admin Notifications, Client-Visible Update/File Privacy Controls, CMS Publishing Workflow, SEO Metadata, Brand Logos, Inquiry Budgets, and Candidate Skills).
4. Create the initial **Super Admin** account using `RVIT_ADMIN_EMAIL` and `RVIT_ADMIN_PASSWORD` (hashed with Argon2id/Bcrypt) if `admin_users` is empty.
5. Safely import any existing legacy JSON records found in `storage/inquiries.json`, `storage/careers.json`, and `storage/requests/RVIT-*.json` without duplicating already-imported references.

### Option B — Via phpMyAdmin (If SSH/Terminal Is Unavailable)

1. Open **cPanel → phpMyAdmin** and select your new database.
2. Go to **Import** and import `database/migrations/001_initial_schema.sql`.
3. Import `database/migrations/002_seed_defaults.sql`.
4. Import `database/migrations/003_command_center_enhancements.sql`.
5. Create your initial Super Admin hash once using a temporary CLI command or PHP snippet (`password_hash('YourStrongPass!', PASSWORD_ARGON2ID)`) and insert into `admin_users`:
   ```sql
   INSERT INTO admin_users (full_name, email, password_hash, role, is_active, must_change_password)
   VALUES ('RVITians Super Admin', 'admin@rvitians.com', '<PASTE_HASH_HERE>', 'super_admin', 1, 1);
   ```

---

## 6. Verify File & Directory Permissions

Standard cPanel permissions:
- Directories: `755` (`chmod 755 uploads uploads/brand uploads/portfolio uploads/projects uploads/resumes uploads/briefs storage storage/requests`)
- PHP/CSS/JS/HTML files: `644`
- Environment file (`.env.rvitians` or `.env`): `600` (`chmod 600 ../.env.rvitians`)

Verify that `uploads/` and `storage/` are writable by the PHP process (shown in **Command Center → System → Settings & Backups** after sign-in).

---

## 7. Run the Automated PHP + MySQL Verification Suite

Before handing the dashboard to your team, run the bundled verification suite via cPanel Terminal / SSH:

```bash
php tests/run_command_center_tests.php
```

It validates database connectivity, migration idempotency (`001`–`003`), RBAC roles, admin notifications, inquiry CRM pagination/budgets/permanent deletes, Talksy project triage & client-visible milestone/file redaction, active project lifecycle & progress calculation, career ATS skills/experience & interview scheduling, CMS publishing workflows, CSV formula escaping, and pure-PHP SQL/JSON backup generation with SHA-256 verification—automatically cleaning up all synthetic test records afterward.

---

## 8. First Sign-In & Production Hardening Checklist

1. Visit `https://yourdomain.com/admin/login.php` (or `https://yourdomain.com/admin`).
2. Sign in with your configured `RVIT_ADMIN_EMAIL` and `RVIT_ADMIN_PASSWORD`.
3. Open **System → Settings & Backups** and rotate your password immediately.
4. Confirm **Uploads Writable** and **Storage Writable** show green in System Posture.
5. Open **System → Admin Users & Roles** to create dedicated least-privilege accounts (`Operations Manager`, `HR Manager`, `Content Manager`, `Developer`) rather than sharing Super Admin credentials.
6. Confirm direct HTTP access to `https://yourdomain.com/.env`, `https://yourdomain.com/database/migrate.php`, and `https://yourdomain.com/uploads/` returns `403 Forbidden`.
7. Test downloading a **SQL Logical Backup** and verifying a **JSON Snapshot (.json)** checksum from **System → Settings & Backups** (uses pure PDO so it works even when `exec()` / `mysqldump` is disabled on shared hosting).
