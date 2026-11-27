-- RVITians Command Center — Migration 004: People & Recruitment Management System
-- Compatible with MySQL 8.0+ and MariaDB 10.6+ (InnoDB / utf8mb4_unicode_ci)
-- Extends existing Command Center tables without breaking existing functionality.

-- 1. Expand Admin RBAC roles to include Team Lead
ALTER TABLE admin_users
  MODIFY COLUMN role ENUM('super_admin','operations_manager','hr_manager','team_lead','content_manager','developer') NOT NULL DEFAULT 'developer';

-- 2. Expand Admin Notifications & Internal Notes enums
ALTER TABLE admin_notifications
  MODIFY COLUMN category ENUM('inquiry','project_request','career','active_project','security','system','workforce','task_review','announcement','message','onboarding') NOT NULL DEFAULT 'system';

ALTER TABLE internal_notes
  MODIFY COLUMN entity_type ENUM('inquiry','project_request','career_application','active_project','employee') NOT NULL;

-- 3. Departments & Designations (Normalized Organization Taxonomy)
CREATE TABLE IF NOT EXISTS departments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  slug VARCHAR(140) NOT NULL UNIQUE,
  description VARCHAR(255) NOT NULL DEFAULT '',
  head_employee_id INT UNSIGNED NULL DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS designations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  department_id INT UNSIGNED NULL DEFAULT NULL,
  title VARCHAR(120) NOT NULL,
  level_rank SMALLINT UNSIGNED NOT NULL DEFAULT 10,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_designation_dept_title (department_id, title),
  CONSTRAINT fk_designations_department FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Core Employees / Crew Directory
CREATE TABLE IF NOT EXISTS employees (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  employee_code VARCHAR(32) NOT NULL UNIQUE,
  admin_user_id INT UNSIGNED NULL DEFAULT NULL,
  source_application_id INT UNSIGNED NULL DEFAULT NULL UNIQUE,
  full_name VARCHAR(160) NOT NULL,
  official_email VARCHAR(190) NOT NULL UNIQUE,
  personal_email VARCHAR(190) NOT NULL DEFAULT '',
  phone VARCHAR(60) NOT NULL DEFAULT '',
  avatar_stored_name VARCHAR(255) NOT NULL DEFAULT '',
  department_id INT UNSIGNED NULL DEFAULT NULL,
  designation_id INT UNSIGNED NULL DEFAULT NULL,
  employment_type ENUM('full_time','part_time','contract','intern') NOT NULL DEFAULT 'full_time',
  assigned_team VARCHAR(140) NOT NULL DEFAULT '',
  team_lead_id INT UNSIGNED NULL DEFAULT NULL,
  availability_status ENUM('available','busy','partially_available','on_leave','unavailable') NOT NULL DEFAULT 'available',
  account_status ENUM('invited','active','inactive','suspended','offboarded') NOT NULL DEFAULT 'invited',
  joining_date DATE NULL DEFAULT NULL,
  experience_years VARCHAR(60) NOT NULL DEFAULT '',
  created_by_admin_id INT UNSIGNED NULL DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_emp_dept_status (department_id, account_status),
  INDEX idx_emp_designation (designation_id),
  INDEX idx_emp_lead (team_lead_id),
  INDEX idx_emp_availability (availability_status),
  CONSTRAINT fk_emp_admin_user FOREIGN KEY (admin_user_id) REFERENCES admin_users(id) ON DELETE SET NULL,
  CONSTRAINT fk_emp_source_app FOREIGN KEY (source_application_id) REFERENCES career_applications(id) ON DELETE SET NULL,
  CONSTRAINT fk_emp_department FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
  CONSTRAINT fk_emp_designation FOREIGN KEY (designation_id) REFERENCES designations(id) ON DELETE SET NULL,
  CONSTRAINT fk_emp_team_lead FOREIGN KEY (team_lead_id) REFERENCES employees(id) ON DELETE SET NULL,
  CONSTRAINT fk_emp_created_by FOREIGN KEY (created_by_admin_id) REFERENCES admin_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Private Employee Profiles (HR / Super Admin / Self Only)
CREATE TABLE IF NOT EXISTS employee_profiles (
  employee_id INT UNSIGNED PRIMARY KEY,
  bio TEXT NULL,
  location VARCHAR(160) NOT NULL DEFAULT '',
  emergency_contact_name VARCHAR(160) NOT NULL DEFAULT '',
  emergency_contact_phone VARCHAR(60) NOT NULL DEFAULT '',
  address VARCHAR(255) NOT NULL DEFAULT '',
  github_url VARCHAR(255) NOT NULL DEFAULT '',
  linkedin_url VARCHAR(255) NOT NULL DEFAULT '',
  portfolio_url VARCHAR(255) NOT NULL DEFAULT '',
  work_history_json LONGTEXT NULL,
  notes_private TEXT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_emp_profile_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Employee Skills Matrix
CREATE TABLE IF NOT EXISTS employee_skills (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  employee_id INT UNSIGNED NOT NULL,
  skill_name VARCHAR(100) NOT NULL,
  proficiency ENUM('beginner','intermediate','advanced','expert') NOT NULL DEFAULT 'intermediate',
  years_experience DECIMAL(4,1) NOT NULL DEFAULT 1.0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_emp_skill (employee_id, skill_name),
  INDEX idx_skill_name (skill_name),
  CONSTRAINT fk_emp_skills_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Employee Team / Pod Assignments History
CREATE TABLE IF NOT EXISTS employee_team_assignments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  employee_id INT UNSIGNED NOT NULL,
  team_name VARCHAR(140) NOT NULL,
  team_lead_id INT UNSIGNED NULL DEFAULT NULL,
  role_in_team VARCHAR(120) NOT NULL DEFAULT 'Member',
  assigned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ended_at DATETIME NULL DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  INDEX idx_eta_emp_active (employee_id, is_active),
  CONSTRAINT fk_eta_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  CONSTRAINT fk_eta_lead FOREIGN KEY (team_lead_id) REFERENCES employees(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Dedicated Crew Member Accounts, Sessions & Secure Invitations
CREATE TABLE IF NOT EXISTS employee_accounts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  employee_id INT UNSIGNED NOT NULL UNIQUE,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL DEFAULT '',
  role ENUM('crew_member','team_lead') NOT NULL DEFAULT 'crew_member',
  is_active TINYINT(1) NOT NULL DEFAULT 0,
  is_suspended TINYINT(1) NOT NULL DEFAULT 0,
  must_change_password TINYINT(1) NOT NULL DEFAULT 0,
  last_login_at DATETIME NULL DEFAULT NULL,
  password_set_at DATETIME NULL DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_emp_acc_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS employee_sessions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  employee_account_id INT UNSIGNED NOT NULL,
  session_token_hash CHAR(64) NOT NULL UNIQUE,
  ip_address VARCHAR(45) NOT NULL DEFAULT '',
  user_agent VARCHAR(255) NOT NULL DEFAULT '',
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_emp_sess_acc_exp (employee_account_id, expires_at),
  CONSTRAINT fk_emp_sess_account FOREIGN KEY (employee_account_id) REFERENCES employee_accounts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS employee_invitations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  employee_id INT UNSIGNED NOT NULL,
  email VARCHAR(190) NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  invited_by_admin_id INT UNSIGNED NULL DEFAULT NULL,
  role ENUM('crew_member','team_lead') NOT NULL DEFAULT 'crew_member',
  expires_at DATETIME NOT NULL,
  accepted_at DATETIME NULL DEFAULT NULL,
  revoked_at DATETIME NULL DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_emp_inv_emp (employee_id, accepted_at, revoked_at),
  CONSTRAINT fk_emp_inv_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  CONSTRAINT fk_emp_inv_admin FOREIGN KEY (invited_by_admin_id) REFERENCES admin_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Onboarding & Offboarding Lifecycle Tracking
CREATE TABLE IF NOT EXISTS employee_onboarding (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  employee_id INT UNSIGNED NOT NULL UNIQUE,
  career_application_id INT UNSIGNED NULL DEFAULT NULL,
  initiated_by_admin_id INT UNSIGNED NULL DEFAULT NULL,
  checklist_json LONGTEXT NULL,
  status ENUM('pending_invite','in_progress','completed','cancelled') NOT NULL DEFAULT 'pending_invite',
  started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME NULL DEFAULT NULL,
  notes TEXT NULL,
  CONSTRAINT fk_onb_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  CONSTRAINT fk_onb_application FOREIGN KEY (career_application_id) REFERENCES career_applications(id) ON DELETE SET NULL,
  CONSTRAINT fk_onb_admin FOREIGN KEY (initiated_by_admin_id) REFERENCES admin_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS employee_offboarding (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  employee_id INT UNSIGNED NOT NULL,
  initiated_by_admin_id INT UNSIGNED NULL DEFAULT NULL,
  reason VARCHAR(255) NOT NULL DEFAULT '',
  last_working_date DATE NULL DEFAULT NULL,
  access_revoked_at DATETIME NULL DEFAULT NULL,
  handover_notes TEXT NULL,
  status ENUM('initiated','in_progress','completed') NOT NULL DEFAULT 'initiated',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME NULL DEFAULT NULL,
  INDEX idx_offb_emp (employee_id, status),
  CONSTRAINT fk_offb_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  CONSTRAINT fk_offb_admin FOREIGN KEY (initiated_by_admin_id) REFERENCES admin_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Connect Active Projects, Career Positions, and Career Applications
ALTER TABLE active_projects
  ADD COLUMN project_lead_employee_id INT UNSIGNED NULL DEFAULT NULL AFTER lead_developer,
  ADD INDEX idx_ap_lead_emp (project_lead_employee_id),
  ADD CONSTRAINT fk_ap_lead_employee FOREIGN KEY (project_lead_employee_id) REFERENCES employees(id) ON DELETE SET NULL;

ALTER TABLE career_positions
  ADD COLUMN responsibilities_json LONGTEXT NULL AFTER requirements_json,
  ADD COLUMN required_skills VARCHAR(500) NOT NULL DEFAULT '' AFTER responsibilities_json,
  ADD COLUMN openings_count SMALLINT UNSIGNED NOT NULL DEFAULT 1 AFTER required_skills,
  ADD COLUMN application_deadline DATE NULL DEFAULT NULL AFTER openings_count,
  ADD COLUMN is_published TINYINT(1) NOT NULL DEFAULT 1 AFTER status,
  ADD COLUMN is_archived TINYINT(1) NOT NULL DEFAULT 0 AFTER is_published,
  ADD COLUMN archived_at DATETIME NULL DEFAULT NULL AFTER is_archived,
  MODIFY COLUMN status ENUM('draft','open','paused','closed','archived') NOT NULL DEFAULT 'open';

ALTER TABLE career_applications
  ADD COLUMN interview_notes TEXT NULL AFTER interview_date,
  ADD COLUMN evaluation_score TINYINT UNSIGNED NULL DEFAULT NULL AFTER interview_notes,
  ADD COLUMN evaluation_summary TEXT NULL AFTER evaluation_score,
  ADD COLUMN hired_employee_id INT UNSIGNED NULL DEFAULT NULL AFTER is_archived,
  ADD INDEX idx_ca_hired_emp (hired_employee_id),
  ADD CONSTRAINT fk_ca_hired_employee FOREIGN KEY (hired_employee_id) REFERENCES employees(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS career_application_status_history (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  career_application_id INT UNSIGNED NOT NULL,
  from_status VARCHAR(40) NOT NULL DEFAULT '',
  to_status VARCHAR(40) NOT NULL,
  note VARCHAR(255) NOT NULL DEFAULT '',
  changed_by_admin_id INT UNSIGNED NULL DEFAULT NULL,
  changed_by_name VARCHAR(120) NOT NULL DEFAULT 'System',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_cash_app_time (career_application_id, created_at),
  CONSTRAINT fk_cash_application FOREIGN KEY (career_application_id) REFERENCES career_applications(id) ON DELETE CASCADE,
  CONSTRAINT fk_cash_admin FOREIGN KEY (changed_by_admin_id) REFERENCES admin_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Project Team Allocation & Task Delivery Engine
CREATE TABLE IF NOT EXISTS project_team_members (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  active_project_id INT UNSIGNED NOT NULL,
  employee_id INT UNSIGNED NOT NULL,
  role_in_project VARCHAR(120) NOT NULL DEFAULT 'Engineer',
  responsibilities TEXT NULL,
  is_project_lead TINYINT(1) NOT NULL DEFAULT 0,
  can_view_client_info TINYINT(1) NOT NULL DEFAULT 0,
  assigned_by_admin_id INT UNSIGNED NULL DEFAULT NULL,
  assigned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  removed_at DATETIME NULL DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  UNIQUE KEY uniq_proj_emp (active_project_id, employee_id),
  INDEX idx_ptm_emp_active (employee_id, is_active),
  CONSTRAINT fk_ptm_project FOREIGN KEY (active_project_id) REFERENCES active_projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_ptm_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  CONSTRAINT fk_ptm_admin FOREIGN KEY (assigned_by_admin_id) REFERENCES admin_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS project_tasks (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  task_code VARCHAR(32) NOT NULL UNIQUE,
  active_project_id INT UNSIGNED NOT NULL,
  milestone_id INT UNSIGNED NULL DEFAULT NULL,
  title VARCHAR(220) NOT NULL,
  description TEXT NULL,
  instructions TEXT NULL,
  priority ENUM('low','normal','high','urgent') NOT NULL DEFAULT 'normal',
  status ENUM('assigned','accepted','in_progress','submitted_for_review','changes_requested','approved','completed') NOT NULL DEFAULT 'assigned',
  requires_approval TINYINT(1) NOT NULL DEFAULT 1,
  start_date DATE NULL DEFAULT NULL,
  due_date DATE NULL DEFAULT NULL,
  delay_reason TEXT NULL,
  created_by_admin_id INT UNSIGNED NULL DEFAULT NULL,
  created_by_employee_id INT UNSIGNED NULL DEFAULT NULL,
  approved_by_admin_id INT UNSIGNED NULL DEFAULT NULL,
  approved_by_employee_id INT UNSIGNED NULL DEFAULT NULL,
  accepted_at DATETIME NULL DEFAULT NULL,
  started_at DATETIME NULL DEFAULT NULL,
  submitted_at DATETIME NULL DEFAULT NULL,
  approved_at DATETIME NULL DEFAULT NULL,
  completed_at DATETIME NULL DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_tasks_project_status (active_project_id, status),
  INDEX idx_tasks_milestone (milestone_id),
  INDEX idx_tasks_due_status (due_date, status),
  CONSTRAINT fk_tasks_project FOREIGN KEY (active_project_id) REFERENCES active_projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_tasks_milestone FOREIGN KEY (milestone_id) REFERENCES project_milestones(id) ON DELETE SET NULL,
  CONSTRAINT fk_tasks_created_admin FOREIGN KEY (created_by_admin_id) REFERENCES admin_users(id) ON DELETE SET NULL,
  CONSTRAINT fk_tasks_created_emp FOREIGN KEY (created_by_employee_id) REFERENCES employees(id) ON DELETE SET NULL,
  CONSTRAINT fk_tasks_approved_admin FOREIGN KEY (approved_by_admin_id) REFERENCES admin_users(id) ON DELETE SET NULL,
  CONSTRAINT fk_tasks_approved_emp FOREIGN KEY (approved_by_employee_id) REFERENCES employees(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS task_assignments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  task_id INT UNSIGNED NOT NULL,
  employee_id INT UNSIGNED NOT NULL,
  assigned_by_admin_id INT UNSIGNED NULL DEFAULT NULL,
  assigned_by_employee_id INT UNSIGNED NULL DEFAULT NULL,
  assigned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  accepted_at DATETIME NULL DEFAULT NULL,
  is_primary TINYINT(1) NOT NULL DEFAULT 1,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  UNIQUE KEY uniq_task_emp (task_id, employee_id),
  INDEX idx_ta_emp_active (employee_id, is_active),
  CONSTRAINT fk_ta_task FOREIGN KEY (task_id) REFERENCES project_tasks(id) ON DELETE CASCADE,
  CONSTRAINT fk_ta_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  CONSTRAINT fk_ta_admin FOREIGN KEY (assigned_by_admin_id) REFERENCES admin_users(id) ON DELETE SET NULL,
  CONSTRAINT fk_ta_by_emp FOREIGN KEY (assigned_by_employee_id) REFERENCES employees(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS task_submissions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  task_id INT UNSIGNED NOT NULL,
  employee_id INT UNSIGNED NOT NULL,
  version_number SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  summary TEXT NOT NULL,
  deliverables_note TEXT NULL,
  blocker_note TEXT NULL,
  status ENUM('submitted','changes_requested','approved') NOT NULL DEFAULT 'submitted',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tsub_task (task_id, created_at),
  CONSTRAINT fk_tsub_task FOREIGN KEY (task_id) REFERENCES project_tasks(id) ON DELETE CASCADE,
  CONSTRAINT fk_tsub_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS task_reviews (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  task_id INT UNSIGNED NOT NULL,
  submission_id INT UNSIGNED NULL DEFAULT NULL,
  reviewer_type ENUM('admin','employee') NOT NULL DEFAULT 'admin',
  reviewer_admin_id INT UNSIGNED NULL DEFAULT NULL,
  reviewer_employee_id INT UNSIGNED NULL DEFAULT NULL,
  reviewer_name VARCHAR(140) NOT NULL DEFAULT '',
  decision ENUM('approved','changes_requested') NOT NULL,
  feedback TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_trev_task (task_id, created_at),
  CONSTRAINT fk_trev_task FOREIGN KEY (task_id) REFERENCES project_tasks(id) ON DELETE CASCADE,
  CONSTRAINT fk_trev_submission FOREIGN KEY (submission_id) REFERENCES task_submissions(id) ON DELETE SET NULL,
  CONSTRAINT fk_trev_admin FOREIGN KEY (reviewer_admin_id) REFERENCES admin_users(id) ON DELETE SET NULL,
  CONSTRAINT fk_trev_emp FOREIGN KEY (reviewer_employee_id) REFERENCES employees(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS task_comments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  task_id INT UNSIGNED NOT NULL,
  parent_comment_id BIGINT UNSIGNED NULL DEFAULT NULL,
  author_type ENUM('admin','employee') NOT NULL,
  author_admin_id INT UNSIGNED NULL DEFAULT NULL,
  author_employee_id INT UNSIGNED NULL DEFAULT NULL,
  author_name VARCHAR(140) NOT NULL,
  body TEXT NOT NULL,
  edit_history_json LONGTEXT NULL,
  edited_at DATETIME NULL DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tcom_task_time (task_id, created_at),
  CONSTRAINT fk_tcom_task FOREIGN KEY (task_id) REFERENCES project_tasks(id) ON DELETE CASCADE,
  CONSTRAINT fk_tcom_parent FOREIGN KEY (parent_comment_id) REFERENCES task_comments(id) ON DELETE SET NULL,
  CONSTRAINT fk_tcom_admin FOREIGN KEY (author_admin_id) REFERENCES admin_users(id) ON DELETE SET NULL,
  CONSTRAINT fk_tcom_emp FOREIGN KEY (author_employee_id) REFERENCES employees(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS task_attachments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  task_id INT UNSIGNED NOT NULL,
  comment_id BIGINT UNSIGNED NULL DEFAULT NULL,
  submission_id INT UNSIGNED NULL DEFAULT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(120) NOT NULL DEFAULT 'application/octet-stream',
  file_size INT UNSIGNED NOT NULL DEFAULT 0,
  uploaded_by_type ENUM('admin','employee') NOT NULL DEFAULT 'admin',
  uploaded_by_id INT UNSIGNED NULL DEFAULT NULL,
  uploaded_by_name VARCHAR(140) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tatt_task (task_id, created_at),
  CONSTRAINT fk_tatt_task FOREIGN KEY (task_id) REFERENCES project_tasks(id) ON DELETE CASCADE,
  CONSTRAINT fk_tatt_comment FOREIGN KEY (comment_id) REFERENCES task_comments(id) ON DELETE SET NULL,
  CONSTRAINT fk_tatt_submission FOREIGN KEY (submission_id) REFERENCES task_submissions(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS task_activity_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  task_id INT UNSIGNED NOT NULL,
  active_project_id INT UNSIGNED NOT NULL,
  actor_type ENUM('admin','employee','system') NOT NULL DEFAULT 'system',
  actor_id INT UNSIGNED NULL DEFAULT NULL,
  actor_name VARCHAR(140) NOT NULL DEFAULT 'System',
  event_type VARCHAR(60) NOT NULL,
  summary VARCHAR(255) NOT NULL,
  details_json LONGTEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tal_task_time (task_id, created_at),
  INDEX idx_tal_actor (actor_type, actor_id, created_at),
  INDEX idx_tal_project (active_project_id, created_at),
  CONSTRAINT fk_tal_task FOREIGN KEY (task_id) REFERENCES project_tasks(id) ON DELETE CASCADE,
  CONSTRAINT fk_tal_project FOREIGN KEY (active_project_id) REFERENCES active_projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Team Communication: Direct Messages, Project Discussions, Announcements & Employee Notifications
CREATE TABLE IF NOT EXISTS direct_conversations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  conversation_key VARCHAR(120) NOT NULL UNIQUE,
  subject VARCHAR(200) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_message_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_dc_last_msg (last_message_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS conversation_participants (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  conversation_id INT UNSIGNED NOT NULL,
  participant_type ENUM('admin','employee') NOT NULL,
  participant_id INT UNSIGNED NOT NULL,
  participant_name VARCHAR(140) NOT NULL,
  last_read_at DATETIME NULL DEFAULT NULL,
  joined_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_conv_part (conversation_id, participant_type, participant_id),
  INDEX idx_cp_lookup (participant_type, participant_id),
  CONSTRAINT fk_cp_conversation FOREIGN KEY (conversation_id) REFERENCES direct_conversations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS direct_messages (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  conversation_id INT UNSIGNED NOT NULL,
  reply_to_message_id BIGINT UNSIGNED NULL DEFAULT NULL,
  sender_type ENUM('admin','employee') NOT NULL,
  sender_id INT UNSIGNED NOT NULL,
  sender_name VARCHAR(140) NOT NULL,
  body TEXT NOT NULL,
  attachment_stored_name VARCHAR(255) NOT NULL DEFAULT '',
  attachment_original_name VARCHAR(255) NOT NULL DEFAULT '',
  attachment_mime_type VARCHAR(120) NOT NULL DEFAULT '',
  attachment_size INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_dm_conv_time (conversation_id, created_at),
  CONSTRAINT fk_dm_conversation FOREIGN KEY (conversation_id) REFERENCES direct_conversations(id) ON DELETE CASCADE,
  CONSTRAINT fk_dm_reply FOREIGN KEY (reply_to_message_id) REFERENCES direct_messages(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS project_discussions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  active_project_id INT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  created_by_type ENUM('admin','employee') NOT NULL,
  created_by_id INT UNSIGNED NOT NULL,
  created_by_name VARCHAR(140) NOT NULL,
  is_pinned TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_pdisc_project (active_project_id, updated_at),
  CONSTRAINT fk_pdisc_project FOREIGN KEY (active_project_id) REFERENCES active_projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS project_discussion_messages (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  discussion_id INT UNSIGNED NOT NULL,
  active_project_id INT UNSIGNED NOT NULL,
  reply_to_id BIGINT UNSIGNED NULL DEFAULT NULL,
  author_type ENUM('admin','employee') NOT NULL,
  author_id INT UNSIGNED NOT NULL,
  author_name VARCHAR(140) NOT NULL,
  body TEXT NOT NULL,
  mentions_json LONGTEXT NULL,
  attachment_stored_name VARCHAR(255) NOT NULL DEFAULT '',
  attachment_original_name VARCHAR(255) NOT NULL DEFAULT '',
  attachment_mime_type VARCHAR(120) NOT NULL DEFAULT '',
  attachment_size INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_pdm_disc_time (discussion_id, created_at),
  INDEX idx_pdm_project (active_project_id, created_at),
  CONSTRAINT fk_pdm_discussion FOREIGN KEY (discussion_id) REFERENCES project_discussions(id) ON DELETE CASCADE,
  CONSTRAINT fk_pdm_project FOREIGN KEY (active_project_id) REFERENCES active_projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_pdm_reply FOREIGN KEY (reply_to_id) REFERENCES project_discussion_messages(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS announcements (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(220) NOT NULL,
  body TEXT NOT NULL,
  target_type ENUM('organization','department','members','project') NOT NULL DEFAULT 'organization',
  target_department_id INT UNSIGNED NULL DEFAULT NULL,
  target_project_id INT UNSIGNED NULL DEFAULT NULL,
  attachment_stored_name VARCHAR(255) NOT NULL DEFAULT '',
  attachment_original_name VARCHAR(255) NOT NULL DEFAULT '',
  attachment_mime_type VARCHAR(120) NOT NULL DEFAULT '',
  attachment_size INT UNSIGNED NOT NULL DEFAULT 0,
  published_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NULL DEFAULT NULL,
  created_by_admin_id INT UNSIGNED NULL DEFAULT NULL,
  created_by_name VARCHAR(140) NOT NULL DEFAULT 'Administrator',
  is_archived TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ann_pub_exp (is_archived, published_at, expires_at),
  CONSTRAINT fk_ann_dept FOREIGN KEY (target_department_id) REFERENCES departments(id) ON DELETE SET NULL,
  CONSTRAINT fk_ann_project FOREIGN KEY (target_project_id) REFERENCES active_projects(id) ON DELETE SET NULL,
  CONSTRAINT fk_ann_admin FOREIGN KEY (created_by_admin_id) REFERENCES admin_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS announcement_recipients (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  announcement_id INT UNSIGNED NOT NULL,
  employee_id INT UNSIGNED NOT NULL,
  acknowledged_at DATETIME NULL DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_ann_emp (announcement_id, employee_id),
  INDEX idx_ar_emp_ack (employee_id, acknowledged_at),
  CONSTRAINT fk_ar_announcement FOREIGN KEY (announcement_id) REFERENCES announcements(id) ON DELETE CASCADE,
  CONSTRAINT fk_ar_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS employee_notifications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  employee_id INT UNSIGNED NOT NULL,
  category ENUM('task_assigned','task_updated','deadline','overdue','message','mention','review','announcement','project','system') NOT NULL DEFAULT 'system',
  entity_type VARCHAR(60) NOT NULL DEFAULT '',
  entity_id INT UNSIGNED NULL DEFAULT NULL,
  title VARCHAR(200) NOT NULL,
  subtitle VARCHAR(255) NOT NULL DEFAULT '',
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  read_at DATETIME NULL DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_en_emp_read (employee_id, is_read, created_at),
  CONSTRAINT fk_en_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Structural Taxonomy Lookup Defaults (No synthetic employees or demo records)
INSERT IGNORE INTO departments (name, slug, description) VALUES
  ('Engineering', 'engineering', 'Core software, backend, frontend, and mobile engineering'),
  ('Product & Design', 'product-design', 'UI/UX design, product discovery, and systems design'),
  ('Cloud & DevOps', 'cloud-devops', 'Cloud infrastructure, CI/CD, security, and SRE'),
  ('Data & AI', 'data-ai', 'Applied AI, analytics, and data engineering'),
  ('Operations & HR', 'operations-hr', 'Delivery operations, talent acquisition, and people management');

INSERT IGNORE INTO designations (department_id, title, level_rank)
SELECT id, 'Software Engineer', 20 FROM departments WHERE slug = 'engineering';
INSERT IGNORE INTO designations (department_id, title, level_rank)
SELECT id, 'Senior Software Engineer', 30 FROM departments WHERE slug = 'engineering';
INSERT IGNORE INTO designations (department_id, title, level_rank)
SELECT id, 'Team Lead', 40 FROM departments WHERE slug = 'engineering';
INSERT IGNORE INTO designations (department_id, title, level_rank)
SELECT id, 'UI/UX Designer', 25 FROM departments WHERE slug = 'product-design';
INSERT IGNORE INTO designations (department_id, title, level_rank)
SELECT id, 'Cloud Architect', 35 FROM departments WHERE slug = 'cloud-devops';
INSERT IGNORE INTO designations (department_id, title, level_rank)
SELECT id, 'AI / ML Engineer', 30 FROM departments WHERE slug = 'data-ai';
INSERT IGNORE INTO designations (department_id, title, level_rank)
SELECT id, 'HR Specialist', 25 FROM departments WHERE slug = 'operations-hr';
INSERT IGNORE INTO designations (department_id, title, level_rank)
SELECT id, 'Operations Coordinator', 25 FROM departments WHERE slug = 'operations-hr';
