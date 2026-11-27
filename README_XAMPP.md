# RVITians — XAMPP (Apache + PHP 8.2+ + MySQL/MariaDB) Setup & Deployment Guide

This guide explains how to run **RVITians** locally on **XAMPP** at:
`http://localhost/rvitians/`

No Node.js or Python runtime is required to run the deployed website.

---

## 1. Prerequisites

- **XAMPP** with **PHP 8.2+**, **Apache** (`mod_rewrite` and `mod_headers` enabled), and **MySQL / MariaDB**.
- PHP extensions: `pdo_mysql`, `mbstring`, `json`, `curl`, `fileinfo`, `openssl`.

---

## 2. Place Project in XAMPP `htdocs`

Copy or symlink the project folder into your XAMPP `htdocs` directory:
- `C:\xampp\htdocs\rvitians\` (or `D:\xampp\htdocs\rvitians\` if XAMPP is installed on `D:\`)

Verify that `index.php`, `.htaccess`, `dist/`, `public/`, and `php/` are directly inside `htdocs\rvitians\`.

> **Note:** Pre-built static browser assets are already compiled in `dist/`. You do **not** need Node.js to run the site.

---

## 3. Create the MySQL Database

Start **Apache** and **MySQL** in the **XAMPP Control Panel**, then create the database via **phpMyAdmin** (`http://localhost/phpmyadmin`) or MySQL CLI:

```sql
CREATE DATABASE IF NOT EXISTS `rvitians_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

---

## 4. Configure Environment Credentials (`php/.env`)

Copy `php/.env.example` to `php/.env` and update the values for your local XAMPP MySQL setup:

```ini
APP_ENV=local
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=rvitians_db
DB_USER=root
DB_PASS=

# Initial Administrator Bootstrap (change before production!)
RVIT_ADMIN_NAME="RVITians Super Admin"
RVIT_ADMIN_EMAIL="admin@rvitians.com"
RVIT_ADMIN_PASSWORD="YourStrongTemporaryPasswordHere!"

# Optional: Talksy AI Provider (never exposed to browser JS)
GEMINI_API_KEY=""
OPENROUTER_API_KEY=""

# Session & Security
COOKIE_SECURE=false
SESSION_LIFETIME=28800
```

> **Security Note:** Never commit `php/.env` or retain sample passwords in production. If `RVIT_ADMIN_PASSWORD` is left blank or set to a sample placeholder, `migrate.php` generates a random temporary password and flags `must_change_password = 1`.

---

## 5. Run Database Migrations

From the project root (`htdocs\rvitians\`), run the PHP migration runner using XAMPP's PHP binary:

```powershell
C:\xampp\php\php.exe php\database\migrate.php
```
*(Or `D:\xampp\php\php.exe php\database\migrate.php` if XAMPP is on `D:\`.)*

This executes migrations `001` through `005` idempotently:
- `001_initial_schema.sql` — Core auth, sessions, CRM, project requests, active projects, portfolio, services, FAQs, company settings, social links, Talksy config, audit logs
- `002_seed_defaults.sql` — Default services, portfolio case studies, FAQs, social links, Talksy config
- `003_command_center_enhancements.sql` — Admin notifications and extended CRM/CMS columns
- `004_people_recruitment_schema.sql` — Workforce, departments, tasks, and internal messaging
- `005_vanguard_products_settings.sql` — Vanguard Squad config/members, Products CMS, and System Settings

---

## 6. Verify Upload & Storage Permissions

Ensure these directories exist and are writable by Apache/PHP:
- `php/storage/`
- `php/uploads/`

Both are protected by `.htaccess` against direct HTTP access.

---

## 7. Open the Website

Visit:
- **Public Website:** `http://localhost/rvitians/`
- **Talksy AI Scoping:** `http://localhost/rvitians/chat`
- **Admin Command Center:** `http://localhost/rvitians/admin`
- **Health Check API:** `http://localhost/rvitians/api/health`
- **Sitemap / Robots:** `http://localhost/rvitians/sitemap.xml` and `http://localhost/rvitians/robots.txt`

---

## 8. Troubleshooting

- **404 on sub-routes (`/rvitians/about`, `/rvitians/admin`):** Ensure Apache `mod_rewrite` is enabled in `httpd.conf` and `AllowOverride All` is set for `htdocs`.
- **Talksy AI says API key unavailable:** Set `GEMINI_API_KEY` or `OPENROUTER_API_KEY` in `php/.env`. The structured scoping engine continues working even without an external AI key, and clearly reports AI configuration status via `/api/rvit/talksy/status`.
- **Database connection error:** Verify MySQL is running in XAMPP and `DB_HOST=127.0.0.1`, `DB_NAME=rvitians_db`, `DB_USER`, `DB_PASS` match `php/.env`.

