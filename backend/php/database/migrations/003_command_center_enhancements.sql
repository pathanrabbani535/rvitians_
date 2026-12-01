-- RVITians Command Center — Migration 003: CRM, CMS Publishing, Client Updates & Notifications
-- Compatible with MySQL 8.0+ and MariaDB 10.6+

SET NAMES utf8mb4;

-- 1. Notifications Table (Centralized Admin Alerts with Read/Unread Tracking & Deduplication)
CREATE TABLE IF NOT EXISTS `admin_notifications` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `notif_key` VARCHAR(120) NOT NULL,
    `category` ENUM('inquiry', 'project_request', 'career_application', 'milestone_deadline', 'security', 'system') NOT NULL DEFAULT 'system',
    `entity_type` VARCHAR(60) NOT NULL DEFAULT '',
    `entity_id` INT UNSIGNED NULL DEFAULT NULL,
    `entity_ref` VARCHAR(80) NOT NULL DEFAULT '',
    `title` VARCHAR(200) NOT NULL,
    `subtitle` VARCHAR(255) NOT NULL DEFAULT '',
    `is_read` TINYINT(1) NOT NULL DEFAULT 0,
    `read_at` DATETIME NULL DEFAULT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_admin_notifications_key` (`notif_key`),
    KEY `idx_admin_notifications_read` (`is_read`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Contact Inquiries CRM: add budget field
ALTER TABLE `contact_inquiries`
    ADD COLUMN `budget` VARCHAR(100) NOT NULL DEFAULT '' AFTER `service_required`;

-- 3. Project Requests: expand workflow statuses to include development & completion stages
ALTER TABLE `project_requests`
    MODIFY COLUMN `status` ENUM(
        'pending_review',
        'in_review',
        'questions_sent',
        'proposal_sent',
        'accepted',
        'in_development',
        'completed',
        'declined',
        'archived'
    ) NOT NULL DEFAULT 'pending_review';

-- 4. Career Applications ATS: add skills & experience
ALTER TABLE `career_applications`
    ADD COLUMN `skills` VARCHAR(255) NOT NULL DEFAULT '' AFTER `linkedin_url`,
    ADD COLUMN `experience_years` VARCHAR(60) NOT NULL DEFAULT '' AFTER `skills`;

-- 5. Career Positions CMS: add employment_type & modifier attribution
ALTER TABLE `career_positions`
    ADD COLUMN `employment_type` VARCHAR(80) NOT NULL DEFAULT 'Full-Time' AFTER `department`,
    ADD COLUMN `updated_by_name` VARCHAR(120) NOT NULL DEFAULT '' AFTER `sort_order`;

-- 6. Portfolio CMS: full publishing workflow + GitHub URL + SEO metadata + modifier attribution
ALTER TABLE `portfolio_projects`
    ADD COLUMN `github_url` VARCHAR(255) NOT NULL DEFAULT '' AFTER `live_url`,
    ADD COLUMN `seo_title` VARCHAR(180) NOT NULL DEFAULT '' AFTER `status`,
    ADD COLUMN `seo_description` VARCHAR(320) NOT NULL DEFAULT '' AFTER `seo_title`,
    ADD COLUMN `updated_by_name` VARCHAR(120) NOT NULL DEFAULT '' AFTER `sort_order`,
    MODIFY COLUMN `status` ENUM('published', 'draft', 'unpublished', 'archived') NOT NULL DEFAULT 'published';

-- 7. Services CMS: full publishing workflow + CTA controls + modifier attribution
ALTER TABLE `services`
    ADD COLUMN `cta_text` VARCHAR(80) NOT NULL DEFAULT 'Discuss Service' AFTER `icon_key`,
    ADD COLUMN `cta_url` VARCHAR(255) NOT NULL DEFAULT 'chat.php' AFTER `cta_text`,
    ADD COLUMN `updated_by_name` VARCHAR(120) NOT NULL DEFAULT '' AFTER `sort_order`,
    MODIFY COLUMN `status` ENUM('published', 'draft', 'unpublished', 'archived') NOT NULL DEFAULT 'published';

-- 8. FAQs CMS: full publishing workflow + modifier attribution
ALTER TABLE `faqs`
    ADD COLUMN `updated_by_name` VARCHAR(120) NOT NULL DEFAULT '' AFTER `sort_order`,
    MODIFY COLUMN `status` ENUM('published', 'draft', 'unpublished', 'archived') NOT NULL DEFAULT 'published';

-- 9. Active Projects: expanded lifecycle + delay_reason + client visibility controls
ALTER TABLE `active_projects`
    ADD COLUMN `delay_reason` TEXT NULL AFTER `summary`,
    MODIFY COLUMN `status` ENUM(
        'planning',
        'design',
        'development',
        'testing',
        'deployment',
        'kickoff',
        'in_progress',
        'qa_review',
        'deployed',
        'on_hold',
        'completed'
    ) NOT NULL DEFAULT 'planning';

ALTER TABLE `project_updates`
    ADD COLUMN `is_client_visible` TINYINT(1) NOT NULL DEFAULT 0 AFTER `update_type`;

ALTER TABLE `project_attachments`
    ADD COLUMN `is_confidential` TINYINT(1) NOT NULL DEFAULT 1 AFTER `uploaded_by_name`;
