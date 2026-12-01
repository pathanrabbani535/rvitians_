-- RVITians Command Center — Migration 005: Vanguard Squad, Products CMS & System Settings
-- Compatible with MySQL 8.0+ and MariaDB 10.6+ (InnoDB, utf8mb4)

SET NAMES utf8mb4;

-- 1. Flagship Products CMS
CREATE TABLE IF NOT EXISTS `products` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `slug` VARCHAR(140) NOT NULL,
    `name` VARCHAR(160) NOT NULL,
    `tagline` VARCHAR(255) NOT NULL DEFAULT '',
    `description` TEXT NOT NULL,
    `capabilities_json` LONGTEXT NULL,
    `category` VARCHAR(80) NOT NULL DEFAULT 'Platform',
    `status` ENUM('published', 'draft', 'archived') NOT NULL DEFAULT 'published',
    `sort_order` INT NOT NULL DEFAULT 0,
    `updated_by_name` VARCHAR(120) NOT NULL DEFAULT '',
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_products_slug` (`slug`),
    KEY `idx_products_status` (`status`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Vanguard Squad Section Configuration (Singleton id = 1)
CREATE TABLE IF NOT EXISTS `vanguard_config` (
    `id` TINYINT UNSIGNED NOT NULL DEFAULT 1,
    `is_visible` TINYINT(1) NOT NULL DEFAULT 1,
    `eyebrow` VARCHAR(140) NOT NULL DEFAULT 'Vanguard Engineering Fellowship',
    `title` VARCHAR(200) NOT NULL DEFAULT 'Vanguard RVIT Core Development Squad',
    `subtitle` TEXT NOT NULL,
    `mentor_json` LONGTEXT NOT NULL,
    `highlights_json` LONGTEXT NOT NULL,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Vanguard Squad Members
CREATE TABLE IF NOT EXISTS `vanguard_members` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `member_key` VARCHAR(80) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `role` VARCHAR(140) NOT NULL,
    `cohort` VARCHAR(120) NOT NULL DEFAULT '',
    `bio` TEXT NOT NULL,
    `specialties_json` LONGTEXT NULL,
    `built_title` VARCHAR(160) NOT NULL DEFAULT '',
    `built_url` VARCHAR(255) NOT NULL DEFAULT '',
    `github_url` VARCHAR(255) NOT NULL DEFAULT '',
    `linkedin_url` VARCHAR(255) NOT NULL DEFAULT '',
    `portfolio_url` VARCHAR(255) NOT NULL DEFAULT '',
    `avatar_url` VARCHAR(360) NOT NULL DEFAULT '',
    `icon_key` VARCHAR(40) NOT NULL DEFAULT 'laptop',
    `display_order` INT NOT NULL DEFAULT 0,
    `is_featured` TINYINT(1) NOT NULL DEFAULT 1,
    `status` ENUM('active', 'alumni', 'hidden') NOT NULL DEFAULT 'active',
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_vanguard_members_key` (`member_key`),
    KEY `idx_vanguard_members_order` (`status`, `display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. System Settings Key-Value Store
CREATE TABLE IF NOT EXISTS `system_settings` (
    `setting_key` VARCHAR(80) NOT NULL,
    `setting_value` TEXT NOT NULL,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed default Products
INSERT IGNORE INTO `products` (`slug`, `name`, `tagline`, `description`, `capabilities_json`, `category`, `status`, `sort_order`) VALUES
('rvitians-opssuite', 'RVITians OpsSuite', 'Unified Enterprise Operations & ERP', 'Modular ERP, billing, inventory, and multi-branch operations platform engineered for growing enterprises.', '["Multi-Branch Inventory","Automated Invoicing & GST","Role-Based Approvals","Real-Time KPI Dashboards"]', 'Enterprise ERP', 'published', 1),
('rvitians-cloudpulse', 'RVITians CloudPulse', 'Cloud Infrastructure & Telemetry', 'Automated AWS/Azure observability, deployment pipelines, and uptime alerting for mission-critical workloads.', '["Zero-Downtime Deploys","Real-Time Telemetry","Automated Backups","SSL & WAF Hardening"]', 'Cloud & DevOps', 'published', 2),
('rvitians-nexus-core', 'RVITians Nexus Core', 'API Gateway & Integration Mesh', 'High-throughput API orchestration layer connecting ERPs, payment gateways, and third-party SaaS.', '["Webhook Orchestration","Rate Limiting & Auth","Schema Validation","Audit Trail Logging"]', 'API & Integration', 'published', 3),
('rvitians-flowengine', 'RVITians FlowEngine', 'AI Workflow & Document Automation', 'Intelligent OCR, document extraction, and LLM-assisted business workflow automation.', '["Document OCR & Parsing","AI Scoping Assistants","Human-in-the-Loop Triage","Custom Model Routing"]', 'AI & Automation', 'published', 4),
('rvitians-launchpad', 'RVITians LaunchPad', 'Rapid SaaS & Portal Accelerator', 'Production-ready web & mobile starter architecture with authentication, RBAC, and responsive UI.', '["Hardened Auth & RBAC","Responsive Design System","SEO & Analytics Ready","CI/CD Preconfigured"]', 'SaaS Accelerator', 'published', 5);

-- Seed default Vanguard Squad Config
INSERT IGNORE INTO `vanguard_config` (`id`, `is_visible`, `eyebrow`, `title`, `subtitle`, `mentor_json`, `highlights_json`) VALUES (
    1,
    1,
    'Vanguard Engineering Fellowship',
    'Vanguard RVIT Core Development Squad',
    'Our hand-picked core engineering fellowship—mentored directly under executive leadership to architect, build, and steward real production platforms with warmth, precision, and lasting craft.',
    '{"badge":"Founder & Executive Mentor","name":"Shri R. Vamsi Krishna","role":"Chairman, RV Institute of Technology Autonomous","statement":"Directly mentoring our core developers to architect and deliver live enterprise software for real organizations—uniting calm engineering standards, human-centered design, and zero-downtime craft.","pledge":"100% Active Executive Mentorship","avatarUrl":"","ctaLabel":"Start a Project With Our Squad","ctaUrl":"/chat"}',
    '[{"id":"vg-hl-infra","iconKey":"server","title":"Production Enterprise Infrastructure","description":"Vanguard developers deploy on high-uptime production cloud environments, stewarding live client web traffic with calm reliability and zero-downtime standards."},{"id":"vg-hl-stipend","iconKey":"award","title":"Monthly Performance Stipend","description":"To honor on-call engineering dedication and stewardship of complex production codebases, core developers receive recurring monthly stipends and executive recognition."}]'
);

-- Seed default Vanguard Squad Members
INSERT IGNORE INTO `vanguard_members` (`member_key`, `name`, `role`, `cohort`, `bio`, `specialties_json`, `built_title`, `built_url`, `github_url`, `linkedin_url`, `portfolio_url`, `avatar_url`, `icon_key`, `display_order`, `is_featured`, `status`) VALUES
('vg-maha-lakshmi', 'Maha Lakshmi K.', 'Lead Full-Stack Architect', 'B.Tech CSE · 3rd Year', 'Architect of the RVIT CMS & Student Portal. Crafts reliable PHP 8.2 platforms, clean MySQL database schemas, and modular backend APIs built to grow smoothly.', '["PHP 8.2","MySQL Architecture","Modular APIs"]', 'RVIT CMS & LMS', '/portfolio', 'https://github.com/rvitians', 'https://www.linkedin.com/company/rvitians/', '/portfolio', '', 'laptop', 1, 1, 'active'),
('vg-k-manoj', 'K. Manoj', 'Senior Systems Engineer', 'B.Tech CSE · 3rd Year', 'Specializes in secure database query optimization, resilient REST APIs, and high-efficiency backend server engineering that stays dependable under real load.', '["Query Optimization","REST APIs","Server Performance"]', 'Exam & Result Portal', '/portfolio', 'https://github.com/rvitians', 'https://www.linkedin.com/company/rvitians/', '/portfolio', '', 'server', 2, 1, 'active'),
('vg-m-venkat-sai', 'M. Venkat Sai', 'UI/UX & Frontend Specialist', 'B.Tech CSE · 3rd Year', 'Crafts welcoming CSS design systems, reusable web components, and smooth micro-interactive layouts that make every product feel natural and effortless.', '["Design Systems","Web Components","Micro-Interactions"]', 'RVIT Design System v3', '/portfolio', 'https://github.com/rvitians', 'https://www.linkedin.com/company/rvitians/', '/portfolio', '', 'palette', 3, 1, 'active'),
('vg-sai-kumar-m', 'Sai Kumar M.', 'Full-Stack & DevOps Engineer', 'B.Tech CSE · 3rd Year', 'DevOps deployment lead overseeing SSL hardening, structured SEO architecture, and zero-downtime cloud launches for live client web applications.', '["DevOps & SSL","Structured SEO","Live Deployments"]', 'Medical Overseas Web App', '/portfolio', 'https://github.com/rvitians', 'https://www.linkedin.com/company/rvitians/', '/portfolio', '', 'cogs', 4, 1, 'active');

-- Seed default System Settings
INSERT IGNORE INTO `system_settings` (`setting_key`, `setting_value`) VALUES
('maintenance_mode', '0'),
('maintenance_message', 'RVITians platform is undergoing scheduled maintenance.'),
('auto_backup_enabled', '1'),
('backup_retention_days', '30'),
('allow_public_chat', '1'),
('session_timeout_minutes', '480');

