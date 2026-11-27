-- RVITians Command Center — Migration 002: Default CMS, Company, Social & Talksy Seed Data
-- Idempotent (INSERT IGNORE / ON DUPLICATE KEY UPDATE safe)

SET NAMES utf8mb4;

-- Company Settings
INSERT IGNORE INTO `company_settings` (`setting_key`, `setting_value`) VALUES
('company_name', 'RVITians Technologies'),
('tagline', 'Real Value, Innovation, Technology, Infrastructure, Applications, Networking & Services.'),
('description', 'RVITians is an independent software engineering and technology solutions company building custom software products, cloud architectures and modern digital platforms.'),
('email', 'ravilla.vamsikrishna@gmail.com'),
('phone', '+91 99512 22238'),
('whatsapp', '+91 99512 22238'),
('office_address', 'Suite 402, Cyber Towers Tech Park, HITEC City, Hyderabad, Telangana 500081, India'),
('short_office', 'HITEC City, Hyderabad, India'),
('footer_copyright', 'RVITians Technologies. All rights reserved. Independent Software & Technology Company.'),
('website_url', 'https://rvitians.com'),
('logo_url', ''),
('favicon_url', '');

-- Social Links (Follow Us floating drawer & Footer Socials)
INSERT IGNORE INTO `social_links` (`platform_key`, `label`, `url`, `is_active`, `show_in_floating`, `show_in_footer`, `sort_order`) VALUES
('linkedin', 'LinkedIn', 'https://www.linkedin.com/company/rvitians', 1, 1, 1, 1),
('github', 'GitHub', 'https://github.com/rvitians', 1, 1, 1, 2),
('instagram', 'Instagram', 'https://www.instagram.com/rvitians', 1, 1, 1, 3),
('x', 'X (Twitter)', 'https://x.com/rvitians', 1, 1, 1, 4),
('youtube', 'YouTube', 'https://www.youtube.com/@rvitians', 1, 1, 1, 5),
('whatsapp', 'WhatsApp', 'https://wa.me/919951222238', 1, 1, 1, 6);

-- Talksy AI Control Center Defaults
INSERT IGNORE INTO `talksy_config` (
    `id`, `availability_status`, `status_headline`, `status_notice`, `greeting_message`,
    `accept_new_requests`, `enable_file_uploads`, `max_attachment_mb`, `require_phone_or_email`, `default_delivery_phases_json`
) VALUES (
    1,
    'ready',
    'Talksy AI Scoping Desk is Online',
    'Our engineering pods are currently accepting new software scoping briefs with 24-hour technical triage.',
    'Hello! Welcome to Talksy AI by RVITians. Share your project idea, timeline, and goals—I will structure your engineering brief and connect you with our developers.',
    1,
    1,
    10,
    1,
    '[{"phase":"Phase 1: Discovery & Architecture","duration":"Weeks 1-2","deliverables":"System blueprint, database schema, UI wireframes"},{"phase":"Phase 2: Core Engineering","duration":"Weeks 3-6","deliverables":"Backend APIs, responsive frontend, auth & role workflows"},{"phase":"Phase 3: QA & Security Hardening","duration":"Weeks 7-8","deliverables":"Automated testing, load tuning, vulnerability review"},{"phase":"Phase 4: Production Launch & Handover","duration":"Week 9+","deliverables":"SSL deployment, backups, documentation & SLA support"}]'
);

-- Services CMS (12 Core Services)
INSERT IGNORE INTO `services` (`service_number`, `slug`, `title`, `summary`, `details`, `icon_key`, `status`, `sort_order`) VALUES
('01', 'custom-software-development', 'Custom Software Development', 'Tailor-engineered software systems built around your exact operational workflows, domain logic and long-term scalability.', 'Full-lifecycle custom engineering covering discovery, relational data modeling, modular APIs, automated testing and production deployment.', 'code', 'published', 1),
('02', 'website-development', 'Website Development', 'High-velocity corporate platforms, interactive web experiences and custom portals engineered for speed, SEO and conversion.', 'Responsive web architectures built with semantic HTML, optimized assets, clean URL routing and measurable performance budgets.', 'globe', 'published', 2),
('03', 'mobile-application-development', 'Mobile Application Development', 'Intuitive, responsive Android and iOS mobile experiences designed for reliability, fluid touch interactions and offline resilience.', 'Cross-platform and native mobile apps with secure API sync, push notifications and field-ready offline caching.', 'smartphone', 'published', 3),
('04', 'enterprise-application-development', 'Enterprise Application Development', 'Mission-critical multi-tenant systems with role-based governance, audit trails and high-availability data architecture.', 'Department-spanning software suites enforcing granular RBAC, approval workflows and relational integrity.', 'building', 'published', 4),
('05', 'ai-machine-learning', 'AI & Machine Learning', 'Practical intelligent systems, LLM workflows, predictive models and smart document pipelines integrated into real products.', 'Applied AI engineering including OCR extraction, structured triage assistants and human-in-the-loop automation.', 'cpu', 'published', 5),
('06', 'cloud-solutions', 'Cloud Solutions', 'Resilient cloud architectures, containerized deployments and automated CI/CD pipelines across modern cloud environments.', 'AWS, Azure and cPanel/VPS deployments engineered for uptime, observability and automated database backups.', 'cloud', 'published', 6),
('07', 'api-development-integration', 'API Development & Integration', 'Clean, versioned APIs and reliable third-party integrations connecting payment gateways, CRMs, ERPs and partner platforms.', 'REST and webhook architectures with strict payload validation, rate limiting and clear documentation.', 'link', 'published', 7),
('08', 'ui-ux-design', 'UI/UX Design', 'Human-centered interface systems, interactive prototypes and cohesive design languages that make complex software effortless.', 'Accessible typography, responsive grids and design tokens tested against real operational user journeys.', 'layers', 'published', 8),
('09', 'erp-business-automation', 'ERP & Business Automation', 'Centralized operations platforms automating approvals, inventory, billing, reporting and cross-team business processes.', 'Eliminate spreadsheet bottlenecks with unified internal consoles, PDF invoicing and automated status notifications.', 'workflow', 'published', 9),
('10', 'digital-transformation', 'Digital Transformation', 'End-to-end modernization converting legacy workflows and outdated applications into agile, cloud-ready digital ecosystems.', 'Phased migration strategies preserving historical records while upgrading architecture, security and usability.', 'refresh', 'published', 10),
('11', 'data-analytics', 'Data Analytics', 'Structured data pipelines, interactive telemetry dashboards and KPI reporting systems that turn raw data into clarity.', 'Actionable SQL reporting, CSV exports and executive dashboards backed by clean normalized schemas.', 'bar-chart', 'published', 11),
('12', 'it-consulting', 'IT Consulting', 'Independent technical advisory covering system architecture, technology selection, security posture and product roadmaps.', 'Objective engineering reviews helping leadership reduce technical risk and scope MVPs realistically.', 'compass', 'published', 12);

-- Portfolio Projects CMS
INSERT IGNORE INTO `portfolio_projects` (`slug`, `classification`, `type_label`, `category`, `endpoint`, `title`, `short_description`, `highlights_json`, `stack_json`, `image_url`, `is_featured`, `status`, `sort_order`) VALUES
('medico-overseas', 'Delivered Real Project', 'Real Production Project', 'Healthcare SaaS', 'medico-overseas.portal/admissions-core', 'Medico Overseas — International Healthcare & Admissions SaaS', 'Medical consultation and cross-border university routing platform unifying counselor triage, eligibility verification, encrypted student dossiers and zero-downtime admissions portals.', '["Encrypted Document Vault & Counselor Workflow","Eligibility & Country Routing Automation","Live Consultation Booking & Telemetry"]', '["React","TypeScript","Node.js","PostgreSQL"]', 'assets/images/project_healthcare_medico.jpg', 1, 'published', 1),
('automated-educational-timetable-platform', 'Delivered Real Project', 'Real Production Project', 'Academic Constraint Engine', 'scheduler.rvitians.cloud/constraint-solver', 'Automated Educational Timetable Platform', 'Algorithmic clash-free academic scheduling engine resolving faculty availability, lab capacities, elective overlaps and room assignments across departments in seconds.', '["Conflict-Free Faculty & Room Allocation","Department-Level Substitution Rules","Instant PDF & Portal Schedule Export"]', '["Python","Constraint Solver","React","PostgreSQL"]', 'assets/images/project_edtech_campus.jpg', 1, 'published', 2),
('enterprise-learning-management-system', 'Delivered Real Project', 'Real Production Project', 'EdTech & Skill Telemetry', 'lms.rvitians.cloud/workspace', 'Enterprise Learning Management System (LMS)', 'Full-stack digital academy platform delivering cohort roadmaps, hands-on project milestones, code review rubrics and verifiable skill progress tracking.', '["Cohort Skill Progression Dashboards","Hands-On Project & Code Evaluation Flows","Role-Scoped Mentor & Learner Tracking"]', '["TypeScript","React","Supabase","Node.js"]', 'assets/images/hero_saas_enterprise.jpg', 1, 'published', 3),
('smart-agriculture-farm-intelligence', 'Delivered Real Project', 'Real Production Project', 'IoT & Agritech Advisory', 'agritech.rvitians.cloud/telemetry', 'Smart Agriculture & Farm Intelligence', 'Real-time environmental sensor dashboard and offline-ready field advisor visualizing soil moisture trends, irrigation thresholds and crop health advisories for regional growers.', '["Soil Moisture & Weather Station Streams","Early Anomaly & Irrigation Threshold Alerts","Offline-First Mobile Field Advisor Sync"]', '["React Native","Python","IoT REST APIs","AWS"]', 'assets/images/project_agritech_field.jpg', 1, 'published', 4),
('cyber-threat-detection-security-suite', 'Delivered Real Project', 'Real Production Project', 'Security & Anomaly Suite', 'secops.rvitians.cloud/anomaly-stream', 'Cyber Threat Detection & Security Suite', 'Real-time HTTP and system log ingestion pipeline flagging brute-force bursts, suspicious traversal patterns and policy anomalies before incidents escalate.', '["Sliding-Window Request Burst Detection","Path Traversal & Header Policy Auditing","Structured Console Alerting & Forensics"]', '["Node.js","Python","Docker","PostgreSQL"]', 'assets/images/offerings_cloud_platform.jpg', 1, 'published', 5),
('nexusops-client-operations-portal', 'Architectural Showcase Example', 'Production Web Suite', 'Web Applications', 'portal.rvitians.cloud/dashboard', 'NexusOps – Unified Client & Operations Web Portal', 'Architectural blueprint for a full-stack operational web portal featuring role-based workspaces, real-time SLA milestone tracking, encrypted document vaults and executive analytics dashboards.', '["Real-Time Analytics","RBAC Multi-Role Portal","Encrypted Document Vault"]', '["React","TypeScript","PHP 8+","PostgreSQL"]', 'assets/images/offerings_cloud_platform.jpg', 0, 'published', 6),
('tradevelocity-b2b-ordering', 'Architectural Showcase Example', 'B2B Commerce', 'Web Applications', 'tradehub.portal/catalog-engine', 'TradeVelocity – High-Speed B2B Digital Ordering Platform', 'Architectural blueprint for a custom B2B wholesale ordering platform with account-specific pricing tiers, instant SKU search, bulk CSV cart uploads, live stock sync and GST-ready invoicing.', '["Sub-Second Search","Tiered Distributor Pricing","Bulk Reorder Engine"]', '["PHP 8+","JavaScript","MySQL","Docker"]', 'assets/images/offerings_cloud_platform.jpg', 0, 'published', 7);

-- Open Career Positions CMS
INSERT IGNORE INTO `career_positions` (`slug`, `title`, `department`, `work_model`, `location`, `experience_level`, `description`, `requirements_json`, `status`, `sort_order`) VALUES
('full-stack-software-engineer', 'Full-Stack Software Engineer', 'Engineering', 'Hybrid & Remote', 'Hyderabad / Remote', '1-4 Years', 'Design and build production web platforms, PHP/Node APIs, and relational database architectures across client and internal products.', '["Strong proficiency in PHP 8.2+, TypeScript, or Python","Hands-on MySQL/PostgreSQL schema design and query optimization","Clean Git workflows and security-conscious coding habits"]', 'open', 1),
('frontend-mobile-engineer', 'Frontend & Mobile Engineer', 'Engineering', 'Hybrid & Remote', 'Hyderabad / Remote', '1-3 Years', 'Craft responsive web interfaces and cross-platform mobile apps focused on accessibility, crisp typography, and fluid performance.', '["Modern HTML5, CSS3, JavaScript/TypeScript mastery","Experience shipping responsive dashboards or React Native apps","Attention to micro-interactions and accessibility standards"]', 'open', 2),
('product-ui-ux-designer', 'Product & UI/UX Designer', 'Design', 'Hybrid & Remote', 'Hyderabad / Remote', '1-4 Years', 'Translate complex operational workflows into calm, intuitive SaaS dashboards, mobile interfaces, and cohesive design systems.', '["Portfolio demonstrating SaaS or enterprise UI systems","Proficiency in Figma and component token architecture","Strong visual hierarchy and usability testing mindset"]', 'open', 3),
('cloud-data-ai-engineer', 'Cloud, Data & AI Engineer', 'AI & Cloud', 'Hybrid & Remote', 'Hyderabad / Remote', '2-5 Years', 'Architect cloud deployments, document OCR/LLM workflows, and automated telemetry pipelines for enterprise clients.', '["Experience with AWS/Azure, Linux administration, or Docker","Applied experience integrating LLM APIs and data pipelines","Strong foundation in security, logging, and reliability"]', 'open', 4);

-- FAQs CMS
INSERT IGNORE INTO `faqs` (`question`, `answer`, `category`, `status`, `sort_order`) VALUES
('How does Talksy AI project scoping work?', 'Talksy AI guides you through a structured 4-stage conversation to capture your project goals, features, timeline, and contact details. Once you confirm your Project Request, our engineering leads review the conceptual brief and respond with concrete next steps.', 'Process', 'published', 1),
('What types of software does RVITians engineer?', 'We build custom web applications, multi-tenant SaaS platforms, Android/iOS mobile apps, enterprise ERP/automation consoles, API integrations, and applied AI workflows.', 'Services', 'published', 2),
('Can RVITians deploy on standard cPanel / shared PHP hosting as well as AWS or Azure?', 'Yes. We engineer solutions to fit your operational and budget constraints—whether that is zero-maintenance PHP 8.2 + MySQL hosting on cPanel or containerized multi-region deployments on AWS and Azure.', 'Technology', 'published', 3),
('How are project timelines and milestones tracked?', 'Accepted requests move into structured delivery milestones covering Discovery, Core Engineering, QA & Security Hardening, and Production Deployment, with transparent progress updates throughout each phase.', 'Delivery', 'published', 4),
('Do you provide post-launch maintenance and support?', 'Yes. Every production release can include ongoing SLA maintenance, security patching, database backup monitoring, and iterative feature enhancements.', 'Support', 'published', 5),
('How can I track an active project request after submitting?', 'Every confirmed submission receives a unique Reference ID (such as RVIT-2026-00001) and a private tracking token so you can check live status and exchange messages directly with our engineering pod.', 'Process', 'published', 6);
