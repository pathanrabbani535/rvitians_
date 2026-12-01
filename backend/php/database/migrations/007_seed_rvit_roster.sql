-- RVITians Command Center — Migration 007: Idempotent Seed for Real RVITians Roster
-- Seeds departments, all 18 RVITians employees, and invited employee_accounts (no hardcoded passwords).

INSERT IGNORE INTO departments (name, slug, description) VALUES
  ('Engineering', 'engineering', 'Core software engineering and full-stack delivery'),
  ('Design & Product', 'design-product', 'UI/UX architecture and product systems'),
  ('Cloud & DevOps', 'cloud-devops', 'Cloud infrastructure, CI/CD, and security'),
  ('AI & Data', 'ai-data', 'Machine learning, Talksy AI, and data engineering'),
  ('Operations', 'operations', 'People operations, HR, and delivery coordination');

INSERT IGNORE INTO employees
  (employee_code, full_name, official_email, department_id, assigned_team, availability_status, account_status, academic_year, branch)
SELECT 'RVIT-STAFF-001', 'Vamsi Krishna Ravilla', 'ravilla.vamsikrishna@gmail.com', d.id, 'Vanguard Core Squad', 'busy', 'invited', '', ''
FROM departments d WHERE d.slug = 'engineering';

INSERT IGNORE INTO employees
  (employee_code, full_name, official_email, department_id, assigned_team, availability_status, account_status, academic_year, branch)
SELECT 'RVIT-VG-001', 'Maha Lakshmi K.', 'mahalakshmi@rvitians.com', d.id, 'Vanguard Core Squad', 'busy', 'invited', '4th Year', 'CSE'
FROM departments d WHERE d.slug = 'engineering';

INSERT IGNORE INTO employees
  (employee_code, full_name, official_email, department_id, assigned_team, availability_status, account_status, academic_year, branch)
SELECT 'RVIT-VG-002', 'K. Manoj', 'manoj.k@rvitians.com', d.id, 'Vanguard Core Squad', 'busy', 'invited', '4th Year', 'CSE'
FROM departments d WHERE d.slug = 'engineering';

INSERT IGNORE INTO employees
  (employee_code, full_name, official_email, department_id, assigned_team, availability_status, account_status, academic_year, branch)
SELECT 'RVIT-VG-003', 'M. Venkat Sai', 'venkatsai@rvitians.com', d.id, 'Vanguard Core Squad', 'available', 'invited', '4th Year', 'CSE'
FROM departments d WHERE d.slug = 'design-product';

INSERT IGNORE INTO employees
  (employee_code, full_name, official_email, department_id, assigned_team, availability_status, account_status, academic_year, branch)
SELECT 'RVIT-VG-004', 'Sai Kumar M.', 'saikumar@rvitians.com', d.id, 'Vanguard Core Squad', 'busy', 'invited', '4th Year', 'CSE'
FROM departments d WHERE d.slug = 'cloud-devops';

INSERT IGNORE INTO employees
  (employee_code, full_name, official_email, department_id, assigned_team, availability_status, account_status, academic_year, branch)
SELECT '24HU1A05C6', 'K. Hari Chandra Sekhar', '24hu1a05c6@rvitians.com', d.id, '', 'available', 'invited', '3rd Year', 'CSE'
FROM departments d WHERE d.slug = 'engineering';

INSERT IGNORE INTO employees
  (employee_code, full_name, official_email, department_id, assigned_team, availability_status, account_status, academic_year, branch)
SELECT '24HU1A05D2', 'M. Sai Vardhan', '24hu1a05d2@rvitians.com', d.id, '', 'available', 'invited', '3rd Year', 'CSE'
FROM departments d WHERE d.slug = 'engineering';

INSERT IGNORE INTO employees
  (employee_code, full_name, official_email, department_id, assigned_team, availability_status, account_status, academic_year, branch)
SELECT '24HU1A05D9', 'Muhammad Ayyoob Sheik', '24hu1a05d9@rvitians.com', d.id, '', 'available', 'invited', '3rd Year', 'CSE'
FROM departments d WHERE d.slug = 'operations';

INSERT IGNORE INTO employees
  (employee_code, full_name, official_email, department_id, assigned_team, availability_status, account_status, academic_year, branch)
SELECT '24HU1A4220', 'Kavya Gunataka', '24hu1a4220@rvitians.com', d.id, 'R-Nova', 'available', 'invited', '3rd Year', 'CSE - AIML'
FROM departments d WHERE d.slug = 'ai-data';

INSERT IGNORE INTO employees
  (employee_code, full_name, official_email, department_id, assigned_team, availability_status, account_status, academic_year, branch)
SELECT '24HU1A42E1', 'KOMALSAI PODA', '24hu1a42e1@rvitians.com', d.id, 'Fantastic Four', 'available', 'invited', '3rd Year', 'CSE - AIML'
FROM departments d WHERE d.slug = 'ai-data';

INSERT IGNORE INTO employees
  (employee_code, full_name, official_email, department_id, assigned_team, availability_status, account_status, academic_year, branch)
SELECT '25HU1A05B3', 'DANIEL', '25hu1a05b3@rvitians.com', d.id, 'Fantastic Four', 'available', 'invited', '3rd Year', 'CSE'
FROM departments d WHERE d.slug = 'engineering';

INSERT IGNORE INTO employees
  (employee_code, full_name, official_email, department_id, assigned_team, availability_status, account_status, academic_year, branch)
SELECT '24HU1A42A4', 'Raviteja Javvadi', '24hu1a42a4@rvitians.com', d.id, '', 'available', 'invited', '3rd Year', 'CSE - AIML'
FROM departments d WHERE d.slug = 'ai-data';

INSERT IGNORE INTO employees
  (employee_code, full_name, official_email, department_id, assigned_team, availability_status, account_status, academic_year, branch)
SELECT '24HU1A42D8', 'Pendyala Sanjay', '24hu1a42d8@rvitians.com', d.id, '', 'available', 'invited', '3rd Year', 'CSE - AIML'
FROM departments d WHERE d.slug = 'ai-data';

INSERT IGNORE INTO employees
  (employee_code, full_name, official_email, department_id, assigned_team, availability_status, account_status, academic_year, branch)
SELECT '24HU1A05I6', 'Syed Ahad', '24hu1a05i6@rvitians.com', d.id, 'R-Nova', 'available', 'invited', '3rd Year', 'CSE'
FROM departments d WHERE d.slug = 'engineering';

INSERT IGNORE INTO employees
  (employee_code, full_name, official_email, department_id, assigned_team, availability_status, account_status, academic_year, branch)
SELECT '24HU1A4273', 'Vurlaganti Nagamani', '24hu1a4273@rvitians.com', d.id, 'Fantastic Four', 'available', 'invited', '3rd Year', 'CSE - AIML'
FROM departments d WHERE d.slug = 'ai-data';

INSERT IGNORE INTO employees
  (employee_code, full_name, official_email, department_id, assigned_team, availability_status, account_status, academic_year, branch)
SELECT '24HU1A44A7', 'SK Jafurulla', '24hu1a44a7@rvitians.com', d.id, 'R-Nova', 'available', 'invited', '3rd Year', 'CSE - DS'
FROM departments d WHERE d.slug = 'ai-data';

INSERT IGNORE INTO employees
  (employee_code, full_name, official_email, department_id, assigned_team, availability_status, account_status, academic_year, branch)
SELECT '24HU1A05F2', 'Pathan Rabbani', '24hu1a05f2@rvitians.com', d.id, 'R-Nova', 'available', 'invited', '3rd Year', 'CSE'
FROM departments d WHERE d.slug = 'engineering';

INSERT IGNORE INTO employees
  (employee_code, full_name, official_email, department_id, assigned_team, availability_status, account_status, academic_year, branch)
SELECT '24HU1A42F8', 'Shaik Muhammad Asad', '24hu1a42f8@rvitians.com', d.id, 'Fantastic Four', 'available', 'invited', '3rd Year', 'CSE - AIML'
FROM departments d WHERE d.slug = 'ai-data';

INSERT IGNORE INTO employee_accounts (employee_id, email, password_hash, role, is_active)
SELECT e.id, e.official_email, '',
  CASE
    WHEN e.employee_code IN ('RVIT-VG-001', '24HU1A42E1', '24HU1A05F2') THEN 'team_lead'
    ELSE 'crew_member'
  END,
  0
FROM employees e;

