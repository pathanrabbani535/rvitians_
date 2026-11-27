-- RVITians Command Center — Migration 001: Normalized Relational Schema
-- Compatible with MySQL 8.0+ and MariaDB 10.6+ (InnoDB, utf8mb4)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS `schema_migrations` (
    `version` VARCHAR(80) NOT NULL,
    `applied_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`version`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 1. Admin Users & Role-Based Access Control
CREATE TABLE IF NOT EXISTS `admin_users` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `full_name` VARCHAR(120) NOT NULL,
    `email` VARCHAR(190) NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `role` ENUM('super_admin', 'operations_manager', 'hr_manager', 'content_manager', 'developer') NOT NULL DEFAULT 'developer',
    `is_active` TINYINT(1) NOT NULL DEFAULT 1,
    `must_change_password` TINYINT(1) NOT NULL DEFAULT 0,
    `last_login_at` DATETIME NULL DEFAULT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_admin_users_email` (`email`),
    KEY `idx_admin_users_role_active` (`role`, `is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Admin Sessions (Revocable Server-Side Session Tracking)
CREATE TABLE IF NOT EXISTS `admin_sessions` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `admin_user_id` INT UNSIGNED NOT NULL,
    `session_token_hash` CHAR(64) NOT NULL,
    `ip_address` VARCHAR(45) NOT NULL DEFAULT '',
    `user_agent` VARCHAR(255) NOT NULL DEFAULT '',
    `expires_at` DATETIME NOT NULL,
    `revoked_at` DATETIME NULL DEFAULT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_admin_sessions_token` (`session_token_hash`),
    KEY `idx_admin_sessions_user` (`admin_user_id`, `expires_at`),
    CONSTRAINT `fk_admin_sessions_user`
        FOREIGN KEY (`admin_user_id`) REFERENCES `admin_users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Login Attempt Throttling
CREATE TABLE IF NOT EXISTS `login_attempts` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `identifier` VARCHAR(190) NOT NULL,
    `ip_address` VARCHAR(45) NOT NULL,
    `succeeded` TINYINT(1) NOT NULL DEFAULT 0,
    `attempted_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_login_attempts_lookup` (`ip_address`, `identifier`, `attempted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Project Requests (Talksy AI & Converted Inquiries)
CREATE TABLE IF NOT EXISTS `project_requests` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `reference_id` VARCHAR(32) NOT NULL,
    `status` ENUM('pending_review', 'in_review', 'questions_sent', 'proposal_sent', 'accepted', 'declined', 'archived') NOT NULL DEFAULT 'pending_review',
    `priority` ENUM('low', 'normal', 'high', 'urgent') NOT NULL DEFAULT 'normal',
    `client_name` VARCHAR(120) NOT NULL,
    `organization` VARCHAR(140) NOT NULL DEFAULT '',
    `email` VARCHAR(190) NOT NULL DEFAULT '',
    `phone` VARCHAR(40) NOT NULL DEFAULT '',
    `project_title` VARCHAR(160) NOT NULL DEFAULT '',
    `project_type` VARCHAR(120) NOT NULL DEFAULT '',
    `project_goal` TEXT NOT NULL,
    `recommended_service` VARCHAR(120) NOT NULL DEFAULT 'Custom Software Development',
    `recommended_platform` VARCHAR(120) NOT NULL DEFAULT 'RVITians OpsSuite',
    `features_json` LONGTEXT NULL,
    `additional_requirements` TEXT NULL,
    `budget_range` VARCHAR(100) NOT NULL DEFAULT '',
    `timeline` VARCHAR(100) NOT NULL DEFAULT '',
    `deployment_preference` VARCHAR(120) NOT NULL DEFAULT 'Cloud (AWS / Azure)',
    `conceptual_brief_json` LONGTEXT NULL,
    `delivery_phases_json` LONGTEXT NULL,
    `tech_stack_json` LONGTEXT NULL,
    `tracking_token_hash` CHAR(64) NOT NULL DEFAULT '',
    `dedupe_key` CHAR(64) NOT NULL DEFAULT '',
    `source_inquiry_id` INT UNSIGNED NULL DEFAULT NULL,
    `is_archived` TINYINT(1) NOT NULL DEFAULT 0,
    `archived_at` DATETIME NULL DEFAULT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_project_requests_ref` (`reference_id`),
    KEY `idx_project_requests_status` (`status`, `is_archived`, `created_at`),
    KEY `idx_project_requests_dedupe` (`dedupe_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Contact Inquiries CRM
CREATE TABLE IF NOT EXISTS `contact_inquiries` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `reference_id` VARCHAR(32) NOT NULL,
    `full_name` VARCHAR(120) NOT NULL,
    `email` VARCHAR(190) NOT NULL,
    `phone` VARCHAR(40) NOT NULL DEFAULT '',
    `company_name` VARCHAR(140) NOT NULL DEFAULT '',
    `service_required` VARCHAR(140) NOT NULL DEFAULT '',
    `project_description` TEXT NOT NULL,
    `status` ENUM('new', 'contacted', 'in_proposal', 'closed') NOT NULL DEFAULT 'new',
    `priority` ENUM('low', 'normal', 'high', 'urgent') NOT NULL DEFAULT 'normal',
    `source` VARCHAR(60) NOT NULL DEFAULT 'website_contact',
    `converted_request_id` INT UNSIGNED NULL DEFAULT NULL,
    `is_archived` TINYINT(1) NOT NULL DEFAULT 0,
    `archived_at` DATETIME NULL DEFAULT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_contact_inquiries_ref` (`reference_id`),
    KEY `idx_contact_inquiries_status` (`status`, `is_archived`, `created_at`),
    CONSTRAINT `fk_contact_inquiries_converted_request`
        FOREIGN KEY (`converted_request_id`) REFERENCES `project_requests` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Project Communication History
CREATE TABLE IF NOT EXISTS `project_messages` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `project_request_id` INT UNSIGNED NOT NULL,
    `sender_role` ENUM('client', 'developer', 'system') NOT NULL DEFAULT 'developer',
    `author_name` VARCHAR(120) NOT NULL,
    `content` TEXT NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_project_messages_req` (`project_request_id`, `created_at`),
    CONSTRAINT `fk_project_messages_request`
        FOREIGN KEY (`project_request_id`) REFERENCES `project_requests` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Active Projects & Delivery Tracking (Phase 3)
CREATE TABLE IF NOT EXISTS `active_projects` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `project_code` VARCHAR(32) NOT NULL,
    `source_request_id` INT UNSIGNED NULL DEFAULT NULL,
    `title` VARCHAR(180) NOT NULL,
    `client_name` VARCHAR(120) NOT NULL,
    `organization` VARCHAR(140) NOT NULL DEFAULT '',
    `client_email` VARCHAR(190) NOT NULL DEFAULT '',
    `client_phone` VARCHAR(40) NOT NULL DEFAULT '',
    `service_category` VARCHAR(120) NOT NULL DEFAULT 'Custom Software Development',
    `assigned_team` VARCHAR(255) NOT NULL DEFAULT '',
    `lead_developer` VARCHAR(120) NOT NULL DEFAULT '',
    `status` ENUM('kickoff', 'in_progress', 'qa_review', 'deployed', 'on_hold', 'completed') NOT NULL DEFAULT 'kickoff',
    `progress_percent` TINYINT UNSIGNED NOT NULL DEFAULT 0,
    `budget` VARCHAR(100) NOT NULL DEFAULT '',
    `start_date` DATE NULL DEFAULT NULL,
    `target_date` DATE NULL DEFAULT NULL,
    `repository_url` VARCHAR(255) NOT NULL DEFAULT '',
    `staging_url` VARCHAR(255) NOT NULL DEFAULT '',
    `summary` TEXT NULL,
    `is_archived` TINYINT(1) NOT NULL DEFAULT 0,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_active_projects_code` (`project_code`),
    KEY `idx_active_projects_status` (`status`, `is_archived`),
    CONSTRAINT `fk_active_projects_request`
        FOREIGN KEY (`source_request_id`) REFERENCES `project_requests` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Project Milestones
CREATE TABLE IF NOT EXISTS `project_milestones` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `active_project_id` INT UNSIGNED NOT NULL,
    `title` VARCHAR(180) NOT NULL,
    `phase_name` VARCHAR(80) NOT NULL DEFAULT 'Implementation',
    `due_date` DATE NULL DEFAULT NULL,
    `status` ENUM('pending', 'in_progress', 'completed', 'blocked') NOT NULL DEFAULT 'pending',
    `sort_order` INT NOT NULL DEFAULT 0,
    `completed_at` DATETIME NULL DEFAULT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_project_milestones_project` (`active_project_id`, `sort_order`),
    CONSTRAINT `fk_project_milestones_project`
        FOREIGN KEY (`active_project_id`) REFERENCES `active_projects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Active Project Internal Updates
CREATE TABLE IF NOT EXISTS `project_updates` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `active_project_id` INT UNSIGNED NOT NULL,
    `author_admin_id` INT UNSIGNED NULL DEFAULT NULL,
    `author_name` VARCHAR(120) NOT NULL,
    `update_type` ENUM('milestone', 'status', 'client_sync', 'release', 'note') NOT NULL DEFAULT 'note',
    `content` TEXT NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_project_updates_project` (`active_project_id`, `created_at`),
    CONSTRAINT `fk_project_updates_project`
        FOREIGN KEY (`active_project_id`) REFERENCES `active_projects` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_project_updates_admin`
        FOREIGN KEY (`author_admin_id`) REFERENCES `admin_users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Open Career Positions (Careers CMS)
CREATE TABLE IF NOT EXISTS `career_positions` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `slug` VARCHAR(140) NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `department` VARCHAR(100) NOT NULL DEFAULT 'Engineering',
    `work_model` VARCHAR(80) NOT NULL DEFAULT 'Hybrid & Remote',
    `location` VARCHAR(120) NOT NULL DEFAULT 'Hyderabad / Remote',
    `experience_level` VARCHAR(80) NOT NULL DEFAULT 'Mid-Senior',
    `description` TEXT NOT NULL,
    `requirements_json` LONGTEXT NULL,
    `status` ENUM('open', 'paused', 'closed') NOT NULL DEFAULT 'open',
    `sort_order` INT NOT NULL DEFAULT 0,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_career_positions_slug` (`slug`),
    KEY `idx_career_positions_status` (`status`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Career Applications ATS
CREATE TABLE IF NOT EXISTS `career_applications` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `reference_id` VARCHAR(32) NOT NULL,
    `position_id` INT UNSIGNED NULL DEFAULT NULL,
    `full_name` VARCHAR(120) NOT NULL,
    `email` VARCHAR(190) NOT NULL,
    `phone` VARCHAR(40) NOT NULL DEFAULT '',
    `track` VARCHAR(140) NOT NULL,
    `portfolio_url` VARCHAR(255) NOT NULL DEFAULT '',
    `github_url` VARCHAR(255) NOT NULL DEFAULT '',
    `linkedin_url` VARCHAR(255) NOT NULL DEFAULT '',
    `resume_summary` TEXT NOT NULL,
    `status` ENUM('new', 'shortlisted', 'interview_scheduled', 'interview_completed', 'selected', 'hired', 'rejected') NOT NULL DEFAULT 'new',
    `interview_date` DATETIME NULL DEFAULT NULL,
    `is_archived` TINYINT(1) NOT NULL DEFAULT 0,
    `archived_at` DATETIME NULL DEFAULT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_career_applications_ref` (`reference_id`),
    KEY `idx_career_applications_status` (`status`, `is_archived`, `created_at`),
    CONSTRAINT `fk_career_applications_position`
        FOREIGN KEY (`position_id`) REFERENCES `career_positions` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Uploaded Attachments (Project Requests, Active Projects, Career Resumes)
CREATE TABLE IF NOT EXISTS `project_attachments` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `project_request_id` INT UNSIGNED NULL DEFAULT NULL,
    `active_project_id` INT UNSIGNED NULL DEFAULT NULL,
    `career_application_id` INT UNSIGNED NULL DEFAULT NULL,
    `original_name` VARCHAR(255) NOT NULL,
    `stored_name` VARCHAR(255) NOT NULL DEFAULT '',
    `mime_type` VARCHAR(120) NOT NULL DEFAULT 'application/octet-stream',
    `file_size` INT UNSIGNED NOT NULL DEFAULT 0,
    `uploaded_by_role` VARCHAR(40) NOT NULL DEFAULT 'client',
    `uploaded_by_name` VARCHAR(120) NOT NULL DEFAULT '',
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_attachments_request` (`project_request_id`),
    KEY `idx_attachments_active_project` (`active_project_id`),
    KEY `idx_attachments_career` (`career_application_id`),
    CONSTRAINT `fk_attachments_request`
        FOREIGN KEY (`project_request_id`) REFERENCES `project_requests` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_attachments_active_project`
        FOREIGN KEY (`active_project_id`) REFERENCES `active_projects` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_attachments_career`
        FOREIGN KEY (`career_application_id`) REFERENCES `career_applications` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Internal Notes (Unified Polymorphic Notes Across CRM / ATS / Projects)
CREATE TABLE IF NOT EXISTS `internal_notes` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `entity_type` ENUM('inquiry', 'project_request', 'career_application', 'active_project') NOT NULL,
    `entity_id` INT UNSIGNED NOT NULL,
    `author_admin_id` INT UNSIGNED NULL DEFAULT NULL,
    `author_name` VARCHAR(120) NOT NULL,
    `note_body` TEXT NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_internal_notes_entity` (`entity_type`, `entity_id`, `created_at`),
    CONSTRAINT `fk_internal_notes_admin`
        FOREIGN KEY (`author_admin_id`) REFERENCES `admin_users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. Portfolio Projects CMS
CREATE TABLE IF NOT EXISTS `portfolio_projects` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `slug` VARCHAR(160) NOT NULL,
    `classification` VARCHAR(100) NOT NULL DEFAULT 'Delivered Real Project',
    `type_label` VARCHAR(100) NOT NULL DEFAULT 'Real Production Project',
    `category` VARCHAR(100) NOT NULL DEFAULT 'Web Applications',
    `endpoint` VARCHAR(180) NOT NULL DEFAULT '',
    `title` VARCHAR(200) NOT NULL,
    `short_description` TEXT NOT NULL,
    `full_description` TEXT NULL,
    `highlights_json` LONGTEXT NULL,
    `stack_json` LONGTEXT NULL,
    `image_url` VARCHAR(255) NOT NULL DEFAULT 'assets/images/hero_saas_enterprise.jpg',
    `live_url` VARCHAR(255) NOT NULL DEFAULT '',
    `is_featured` TINYINT(1) NOT NULL DEFAULT 1,
    `status` ENUM('published', 'draft') NOT NULL DEFAULT 'published',
    `sort_order` INT NOT NULL DEFAULT 0,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_portfolio_projects_slug` (`slug`),
    KEY `idx_portfolio_projects_status` (`status`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. Services CMS
CREATE TABLE IF NOT EXISTS `services` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `service_number` VARCHAR(10) NOT NULL DEFAULT '01',
    `slug` VARCHAR(140) NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `summary` TEXT NOT NULL,
    `details` TEXT NULL,
    `icon_key` VARCHAR(60) NOT NULL DEFAULT 'code',
    `status` ENUM('published', 'draft') NOT NULL DEFAULT 'published',
    `sort_order` INT NOT NULL DEFAULT 0,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_services_slug` (`slug`),
    KEY `idx_services_status` (`status`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. FAQs CMS
CREATE TABLE IF NOT EXISTS `faqs` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `question` VARCHAR(255) NOT NULL,
    `answer` TEXT NOT NULL,
    `category` VARCHAR(80) NOT NULL DEFAULT 'General',
    `status` ENUM('published', 'draft') NOT NULL DEFAULT 'published',
    `sort_order` INT NOT NULL DEFAULT 0,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_faqs_status` (`status`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. Company Information Key-Value Settings
CREATE TABLE IF NOT EXISTS `company_settings` (
    `setting_key` VARCHAR(80) NOT NULL,
    `setting_value` TEXT NOT NULL,
    `updated_by` INT UNSIGNED NULL DEFAULT NULL,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`setting_key`),
    CONSTRAINT `fk_company_settings_admin`
        FOREIGN KEY (`updated_by`) REFERENCES `admin_users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 18. Follow Us & Footer Social Media Links
CREATE TABLE IF NOT EXISTS `social_links` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `platform_key` VARCHAR(40) NOT NULL,
    `label` VARCHAR(80) NOT NULL,
    `url` VARCHAR(255) NOT NULL DEFAULT '',
    `is_active` TINYINT(1) NOT NULL DEFAULT 1,
    `show_in_floating` TINYINT(1) NOT NULL DEFAULT 1,
    `show_in_footer` TINYINT(1) NOT NULL DEFAULT 1,
    `sort_order` INT NOT NULL DEFAULT 0,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_social_links_platform` (`platform_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 19. Talksy AI Availability & Scoping Controls
CREATE TABLE IF NOT EXISTS `talksy_config` (
    `id` TINYINT UNSIGNED NOT NULL DEFAULT 1,
    `availability_status` ENUM('ready', 'busy', 'waitlist', 'maintenance') NOT NULL DEFAULT 'ready',
    `status_headline` VARCHAR(160) NOT NULL DEFAULT 'Talksy AI Scoping Desk is Online',
    `status_notice` TEXT NOT NULL,
    `greeting_message` TEXT NOT NULL,
    `accept_new_requests` TINYINT(1) NOT NULL DEFAULT 1,
    `enable_file_uploads` TINYINT(1) NOT NULL DEFAULT 1,
    `max_attachment_mb` TINYINT UNSIGNED NOT NULL DEFAULT 10,
    `require_phone_or_email` TINYINT(1) NOT NULL DEFAULT 1,
    `default_delivery_phases_json` LONGTEXT NULL,
    `updated_by` INT UNSIGNED NULL DEFAULT NULL,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    CONSTRAINT `fk_talksy_config_admin`
        FOREIGN KEY (`updated_by`) REFERENCES `admin_users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 20. Security & Activity Audit Logs
CREATE TABLE IF NOT EXISTS `activity_logs` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `admin_user_id` INT UNSIGNED NULL DEFAULT NULL,
    `actor_name` VARCHAR(120) NOT NULL DEFAULT 'System',
    `actor_role` VARCHAR(60) NOT NULL DEFAULT 'system',
    `action` VARCHAR(80) NOT NULL,
    `entity_type` VARCHAR(60) NOT NULL DEFAULT '',
    `entity_ref` VARCHAR(80) NOT NULL DEFAULT '',
    `details_json` LONGTEXT NULL,
    `ip_address` VARCHAR(45) NOT NULL DEFAULT '',
    `user_agent` VARCHAR(255) NOT NULL DEFAULT '',
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_activity_logs_created` (`created_at`),
    KEY `idx_activity_logs_entity` (`entity_type`, `entity_ref`),
    KEY `idx_activity_logs_admin` (`admin_user_id`),
    CONSTRAINT `fk_activity_logs_admin`
        FOREIGN KEY (`admin_user_id`) REFERENCES `admin_users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
