# RVITians — Complete Migration & XAMPP Technical Audit

**Project Path:** `D:\rvitians` (junctioned at `D:\xampp\htdocs\rvitians`)  
**Target URL:** `http://localhost/rvitians/`  
**Runtime Stack:** Apache 2.4.58 + PHP 8.2.12 + MySQL/MariaDB (`rvitians_db`) — zero Node.js or Python at runtime  
**Visual Source of Truth:** Original React + TypeScript + Tailwind CSS v4 + Three.js frontend (`src/`, `index.html`, `public/`)

---

## 1. Original React Pages and Components

### Pages (`src/pages/`)
1. `HomePage.tsx` (`/`) — Hero video & Three.js `Rvitians3DStage`, `CoreCapabilitiesBento`, `ServicesSpiral`, `ServicesLayeredParallax`, `PortfolioCoverflow`, `LifecycleTimeline`, `TechIsometricFlow`, `VanguardSquadSection`, FAQs, and CTA sections.
2. `AboutPage.tsx` (`/about`) — Company overview, engineering philosophy, and `IdentityExplorer`.
3. `ServicesPage.tsx` (`/services`) — All 12 core engineering & cloud services + `ServiceQuickModal`.
4. `SolutionsPage.tsx` (`/solutions`) — Industry & enterprise solution architectures.
5. `ProductsPage.tsx` (`/products`) — Flagship product suites (`OpsSuite`, `CloudPulse`, `Nexus Core`, `FlowEngine`, `LaunchPad`).
6. `PortfolioPage.tsx` (`/portfolio`) — Case study showcase with live `/api/rvit/portfolio` sync and `PortfolioModal`.
7. `CareersPage.tsx` (`/careers`) — Open tracks and career application intake (`/api/careers`).
8. `ContactPage.tsx` (`/contact`) — Project inquiry intake via `ContactFormCard` (`/api/contact`).
9. `ChatBoardPage.tsx` (`/chat`, alias `/start-project`) — Talksy AI scoping workspace (`/api/rvit/talksy/status`, `/api/rvit/chat`, `/api/rvit/submit`, `/api/rvit/request/*`), `EditRequestModal`, and `ProjectReceiptModal`.
10. `AdminConsolePage.tsx` (`/admin`, alias `/admin-console`) — RVITians Command Center with 21 views across `DashboardOverview`, `OperationsViews`, `RecruitmentCmsViews`, `TeamViews`, `VanguardSquadView`, and `SystemViews`.
11. `LegalAndSitemapPages.tsx` (`/privacy`, `/terms`, `/sitemap`).

### Shared, Interactive & 3D Components (`src/components/`, `src/three/`)
- `Navbar.tsx`, `Footer.tsx`, `OrbitalPageLoader.tsx`, `CursorFollower.tsx`, `FloatingShareMenu.tsx`, `TalksyAiPill.tsx`, `QuickFinderModal.tsx` (`Ctrl/Cmd + K`), `PortfolioModal.tsx`, `ServiceQuickModal.tsx`, `ResilientImage.tsx`, `Reveal.tsx`, `TechLogo.tsx`.
- `three/Rvitians3DStage.tsx`, `three/SpatialFeatureCard.tsx`, `three/geometry.ts`, `three/materials.ts`.

---

## 2. Apache & XAMPP Findings (Including `AH00036` Investigation)

- **Apache `httpd.conf`:** `mod_rewrite` enabled (`LoadModule rewrite_module modules/mod_rewrite.so`), `DocumentRoot "D:/xampp/htdocs"`, `AllowOverride All`.
- **Root Cause of `AH00036: access to /rvitians/** failed` & HTTP 403:**
  - Inspected `D:\xampp\apache\logs\error.log` and `D:\xampp\apache\logs\access.log` (entries at `16:39:17` and `16:39:35`).
  - Access log showed direct browser navigation (`Referer: "-"`) to `GET /rvitians/**?utm_source=chatgpt.com`.
  - Codebase search confirmed zero `/**` URL references in `src/` or `php/`. On Windows, Apache Core rejects `*` in URI paths with HTTP 403 (`(20025)The given path contained wildcard characters`) before `.htaccess` runs because `*` is an illegal NTFS path character.
- **Subdirectory `.htaccess` Precedence Finding:**
  - `D:\rvitians\php\.htaccess` had its own `RewriteEngine On`, overriding parent `D:\rvitians\.htaccess` rules for `php/config.php` and `php/api/v2_router.php`. Updated `php/.htaccess` to explicitly return `403 Forbidden` for `config.php`, `router.php`, and `api/v2_router.php`.

---

## 3. PHP Backend & API Findings

Review of `D:\xampp\apache\logs\access.log` (`16:49:46`–`16:53:00`) showed `/api/rvit/admin/login` succeeded (`200`), followed by **HTTP 500** on all `/api/rvit/cc/*` and `/api/rvit/developer/social-links` requests.

Root causes identified and fixed:
1. **Undefined function calls in `php/api/v2_router.php`:** Called `rvit_user_has_permission()` (actual symbol in `php/includes/auth.php` is `rvit_user_can()`), `rvit_validate_draft()` (`rvit_validate_submission()`), `rvit_repo_create_request()` (`rvit_repo_create_project_request()`), `rvit_repo_add_request_message()` (`rvit_repo_post_request_message()`), `rvit_repo_list_audit_logs()` (`rvit_repo_list_activity_logs()`), `rvit_auth_change_own_password()` (`rvit_auth_change_password()`).
2. **Undefined audit call & null status bug in `php/includes/repo_vanguard_products.php`:** Called `rvit_audit_log()` instead of `rvit_log_activity()`, and `rvit_repo_create_vanguard_member()` passed `null` to `status` when omitted.
3. **Snake_case vs CamelCase / DTO Schema Mismatches:**
   - Added [cc_adapter.php](file:///d:/rvitians/php/includes/cc_adapter.php) to map all MySQL repository responses to exact TypeScript interfaces (`CcOverviewData`, `CcInquiryRecord`, `ProjectRequestRecord`, `CcActiveProject`, `CcCareerRecord`, `CcPosition`, `CcPortfolioItem`, `CcServiceItem`, `CcFaqItem`, `CcCompanyInfo`, `CcTalksyConfig`, `CcProductItem`, `CcAdminUser`, `CcAuditLog`, `SocialLinkItem`).
   - Normalized `portfolio_projects` `filterGroup` and added `smart-agriculture` / `cyber-threat` keyword matching in `src/data/siteData.ts`.
4. **Missed `withBasePath()` Calls:**
   - CSV inquiry export in `OperationsViews.tsx`, backup export/verify in `SystemViews.tsx`, and `./` Vite relative asset paths in `basePath.ts`.

---

## 4. Database Verification (`rvitians_db`)

Connected via `php/includes/db.php` PDO (`127.0.0.1:3306`, `rvitians_db`, `utf8mb4`):
- All 5 migrations recorded in `schema_migrations`:
  - `001_initial_schema.sql`
  - `002_seed_defaults.sql`
  - `003_command_center_enhancements.sql`
  - `004_people_recruitment_schema.sql`
  - `005_vanguard_products_settings.sql`
- **54 tables** verified present, including seeded `portfolio_projects` (7), `services` (12), `faqs` (6), `career_positions` (4), `products` (5), `vanguard_config` (1), `vanguard_members` (4), `social_links` (6), `company_settings` (12), `system_settings` (6), `talksy_config` (1), and `admin_users` (1).
- Existing admin user and seeded data were preserved without reset or truncation.

---

## 5. Talksy AI & Security Audit

- **Talksy AI:** Server-side scoping (`php/includes/scoping_engine.php`) + `/api/rvit/chat` + `/api/rvit/talksy/status` work with rate limiting (`45 req / 60s`), maintenance-mode checks, and multi-turn conversation history support.
- **External AI Key Status:** `GEMINI_API_KEY` and `OPENROUTER_API_KEY` are currently empty/unset in `php/.env` (which does not exist yet on disk). Talksy clearly reports `aiConfigured: false` / `engineMode: "heuristic"` and `ChatBoardPage.tsx` displays an explicit configuration banner citing `GEMINI_API_KEY` / `OPENROUTER_API_KEY` in `php/.env`.
- **Security Controls Verified:**
  - Prepared PDO statements (`ATTR_EMULATE_PREPARES = false`).
  - Argon2id/Bcrypt password hashing in `auth.php` + SHA-256 hashed Bearer tokens in `admin_sessions`.
  - HTTP `401` enforced on all protected `/api/rvit/cc/*` and `/api/rvit/developer/*` endpoints.
  - HTTP `403` enforced by Apache `.htaccess` on `src/`, `php/includes/`, `php/database/`, `php/config.php`, `router.php`, `php/api/v2_router.php`, `.env*`, `package.json`, and `*.sql`.
  - No secrets or credentials exposed in browser bundles or reports.
