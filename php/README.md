# RVITians Platform & Command Center — Pure PHP 8.2+ & MySQL/MariaDB Edition

The authoritative production implementation of the **RVITians Technologies** public website, **Talksy AI** project scoping engine, and the **RVITians Command Center** (Phases 1, 2, and 3)—built with **Core PHP 8.2+**, **MySQL/MariaDB via PDO prepared statements**, **HTML5/CSS3**, and **vanilla JavaScript**, ready for standard cPanel / Apache shared hosting with zero Node.js runtime dependencies.

## Architecture Overview

```text
php/
├── .env.example                           # MySQL PDO, Session, Super Admin & optional AI keys
├── .htaccess                              # Security headers, private path blocking & clean URLs
├── DEPLOYMENT_CPANEL.md                   # Complete step-by-step cPanel / MySQL deployment guide
├── config.php                             # .env loader, hardened session cookies, CSRF & helpers
├── router.php                             # Built-in PHP dev server friendly-URL router
├── admin/
│   ├── login.php                          # Production Email + Password sign-in (throttled + CSRF)
│   └── index.php                          # RVITians Command Center shell (Light/Dark, RBAC sidebar)
├── api/
│   ├── command_center.php                 # Unified RESTful JSON API for Phases 1–3
│   ├── admin.php                          # Backward-compatible MySQL adapter for legacy endpoints
│   ├── upload.php                         # Validated multipart uploads & authenticated downloads
│   ├── public.php                         # Read-only public CMS & Talksy availability API
│   ├── chat.php                           # Talksy AI 4-stage scoping engine
│   ├── submit.php                         # Project brief submission & receipt token issuance
│   ├── request.php                        # Token-verified client tracking & messaging
│   ├── contact.php                        # Contact inquiry intake (MySQL PDO)
│   ├── careers.php                        # Career application intake with resume upload
│   └── developer.php                      # X-RVIT-Dev-Key developer triage endpoint
├── assets/
│   ├── css/
│   │   ├── style.css                      # Public website & Talksy AI styles
│   │   └── command-center.css             # Linear-inspired SaaS Command Center UI (Light & Dark)
│   └── js/
│       ├── main.js                        # Public website interactivity & Follow Us drawer
│       └── command-center/
│           ├── core.js                    # API client, CSRF, modals, drawers, toasts & theme
│           ├── views-operations.js        # Overview, Inquiries CRM, Requests, Active Projects, Clients, Careers ATS
│           ├── views-cms.js               # Portfolio, Services, Positions, FAQs, Company Info, Socials, Talksy AI
│           ├── views-system.js            # Admin Users & RBAC, Security Logs, Settings & Backups
│           └── app.js                     # Router, sidebar collapse, global search & notifications
├── database/
│   ├── migrate.php                        # Pure-PHP migration runner, Super Admin bootstrap & legacy JSON importer
│   └── migrations/
│       ├── 001_initial_schema.sql         # 20 normalized InnoDB utf8mb4 tables
│       └── 002_seed_defaults.sql          # Idempotent initial CMS, Socials & Talksy defaults
├── includes/
│   ├── db.php                             # PDO singleton & safe readiness probe
│   ├── auth.php                           # Argon2id/Bcrypt auth, 5-role RBAC, DB sessions, throttling & audit logs
│   ├── uploads.php                        # finfo MIME validation & safe upload storage
│   ├── repo_operations.php                # Dashboard KPIs, CRM, Triage, ATS, Active Projects & Clients
│   ├── repo_cms.php                       # Live CMS CRUD & public site bundle
│   ├── repo_system.php                    # RBAC user management, audit logs, CSV & pure-PHP SQL/JSON backups
│   ├── repository.php                     # Repository facade
│   ├── scoping_engine.php                 # Talksy AI scoping logic, validation & CSV escaping
│   ├── header.php                         # Shared public header
│   └── footer.php                         # Live MySQL Company Info, Footer Socials & Follow Us drawer
├── tests/
│   ├── run_command_center_tests.php       # Full MySQL PDO integration suite (Phases 1–3)
│   └── run_e2e_tests.php                  # Legacy scoping engine tests
├── uploads/
│   └── .htaccess                          # Blocks direct HTTP access & script execution
├── index.php, site.php, chat.php, careers.php, project.php, offering.php, about.php, ...
└── admin-console.php                      # Redirects cleanly to admin/index.php
```

## Implemented Command Center Capabilities

- **Phase 1 — Operations & Intake**: Overview Dashboard with clickable KPI cards, global search, pending action notifications, Contact Inquiries CRM (statuses, priorities, notes, archive/restore, permanent delete, CSV export, Convert Inquiry → Project Request), Project Requests Inspector (Conceptual Brief, attachments, tech stack, 4 delivery phases, client/developer message thread, triage actions), Career Applications ATS (7 stages, interview date scheduling, resume & profile links, CSV export), and Follow Us & Footer Socials manager.
- **Phase 2 — Live Website CMS & Talksy Controls**: Portfolio Projects CMS (with server-side image upload), Services CMS, Open Career Positions CMS, FAQs CMS, Company Information settings, and Talksy AI Availability Controls (`ready`, `busy`, `waitlist`, `maintenance`, notices, and upload limits) wired directly into `site.php`, `careers.php`, `chat.php`, `project.php`, and `footer.php`.
- **Phase 3 — Delivery, RBAC & Hardening**: Active Projects & Milestone Delivery Tracking (promote accepted requests, milestones CRUD with auto-progress recalculation, project files, internal updates), unified Clients & Leads directory, Argon2id/Bcrypt authentication with revocable DB sessions and brute-force throttling, 5-role RBAC (`super_admin`, `operations_manager`, `hr_manager`, `content_manager`, `developer`), Password Management, Security & Activity Audit Logs, and pure-PHP SQL/JSON Database Backups.

## Local Development (PHP 8.2+ & MySQL/MariaDB)

```bash
cd php
cp .env.example .env
# Edit .env with your local MySQL credentials
php database/migrate.php
php tests/run_command_center_tests.php
php -S localhost:8000 router.php
```

Then visit:
- `http://localhost:8000/` — Public Landing Cover
- `http://localhost:8000/site` — Live MySQL-backed Flagship Platform
- `http://localhost:8000/chat` — Talksy AI Project Scoping Assistant
- `http://localhost:8000/careers` — Live Open Positions & Application Desk
- `http://localhost:8000/admin` — RVITians Command Center

For production shared-hosting instructions, see [`DEPLOYMENT_CPANEL.md`](./DEPLOYMENT_CPANEL.md).
