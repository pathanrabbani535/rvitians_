<?php
declare(strict_types=1);

/**
 * RVITians Technologies Structured Domain Data (synced with rvitians.com)
 */

$SITE_NAV = [
    ['label' => 'Start a Project', 'href' => 'chat.php'],
    ['label' => 'About', 'href' => 'site.php#about'],
    ['label' => 'Services', 'href' => 'site.php#services'],
    ['label' => 'Solutions', 'href' => 'site.php#solutions'],
    ['label' => 'Portfolio', 'href' => 'site.php#portfolio'],
    ['label' => 'Contact', 'href' => 'site.php#contact'],
];

$BUSINESS_DIMENSIONS = [
    [
        'number' => '01',
        'title' => 'Service-Based Engineering',
        'description' => 'Tailored software, web, mobile, enterprise, AI, cloud and IT consulting services delivered end to end.',
    ],
    [
        'number' => '02',
        'title' => 'Product Platforms',
        'description' => 'Customizable business suites, SaaS engines, automation tools and enterprise platforms built for accelerated deployment.',
    ],
    [
        'number' => '03',
        'title' => 'Technology Consulting',
        'description' => 'Strategic architecture guidance, legacy modernization roadmaps and practical systems transformation.',
    ],
];

$ABOUT_PILLARS = [
    ['title' => 'Product Engineering', 'description' => 'End-to-end software design, clean system architecture, resilient backend services, responsive frontends and iterative delivery.'],
    ['title' => 'Digital Innovation', 'description' => 'Modern web experiences, mobile applications and cloud-native interfaces engineered to elevate customer touchpoints and operational speed.'],
    ['title' => 'Intelligent Automation', 'description' => 'Applied AI/ML, smart OCR and workflow orchestration pipelines reducing manual bottlenecks and accelerating operational decision-making.'],
    ['title' => 'Enterprise Solutions', 'description' => 'High-availability multi-role systems with RBAC governance, clean APIs, relational data integrity and audit-ready workflows.'],
    ['title' => 'Technology Consulting', 'description' => 'Objective guidance on stack selection, modernization roadmaps, cloud migration planning, security posture and MVP scoping.'],
];

$RVITIANS_ACRONYM = [
    ['letter' => 'RV', 'word' => 'Real Value', 'description' => 'Technology built around measurable business outcomes, usability and genuine return on investment.'],
    ['letter' => 'I', 'word' => 'Innovation', 'description' => 'Modern frameworks, cloud patterns, automation and forward-thinking product engineering.'],
    ['letter' => 'T', 'word' => 'Technology', 'description' => 'Deep fluency across languages, databases, infrastructure and full-stack software craft.'],
    ['letter' => 'i', 'word' => 'Infrastructure', 'description' => 'Resilient hosting, containerization, automated pipelines and hardened cloud architectures.'],
    ['letter' => 'a', 'word' => 'Applications', 'description' => 'Production web, mobile, SaaS and enterprise platforms tailored for daily operations.'],
    ['letter' => 'n', 'word' => 'Networking', 'description' => 'Seamless API ecosystems, system integrations, real-time data synchronization and connectivity.'],
    ['letter' => 's', 'word' => 'Services', 'description' => 'Dedicated consulting, custom engineering, testing, deployment and dependable long-term support.'],
];

$SERVICES_12 = [
    ['number' => '01', 'title' => 'Custom Software Development', 'summary' => 'Tailor-engineered software systems built around your exact operational workflows, domain logic and long-term scalability.'],
    ['number' => '02', 'title' => 'Website Development', 'summary' => 'High-velocity corporate platforms, interactive web experiences and custom portals engineered for speed, SEO and conversion.'],
    ['number' => '03', 'title' => 'Mobile Application Development', 'summary' => 'Intuitive, responsive Android and iOS mobile experiences designed for reliability, fluid touch interactions and offline resilience.'],
    ['number' => '04', 'title' => 'Enterprise Application Development', 'summary' => 'Mission-critical multi-tenant systems with role-based governance, audit trails and high-availability data architecture.'],
    ['number' => '05', 'title' => 'AI & Machine Learning', 'summary' => 'Practical intelligent systems, LLM workflows, predictive models and smart document pipelines integrated into real products.'],
    ['number' => '06', 'title' => 'Cloud Solutions', 'summary' => 'Resilient cloud architectures, containerized deployments and automated CI/CD pipelines across modern cloud environments.'],
    ['number' => '07', 'title' => 'API Development & Integration', 'summary' => 'Clean, versioned APIs and reliable third-party integrations connecting payment gateways, CRMs, ERPs and partner platforms.'],
    ['number' => '08', 'title' => 'UI/UX Design', 'summary' => 'Human-centered interface systems, interactive prototypes and cohesive design languages that make complex software effortless.'],
    ['number' => '09', 'title' => 'ERP & Business Automation', 'summary' => 'Centralized operations platforms automating approvals, inventory, billing, reporting and cross-team business processes.'],
    ['number' => '10', 'title' => 'Digital Transformation', 'summary' => 'End-to-end modernization converting legacy workflows and outdated applications into agile, cloud-ready digital ecosystems.'],
    ['number' => '11', 'title' => 'Data Analytics', 'summary' => 'Structured data pipelines, interactive telemetry dashboards and KPI reporting systems that turn raw data into clarity.'],
    ['number' => '12', 'title' => 'IT Consulting', 'summary' => 'Independent technical advisory covering system architecture, technology selection, security posture and product roadmaps.'],
];

$PRODUCT_SUITES = [
    'opssuite' => [
        'id' => 'opssuite',
        'badge' => 'Cloud & On-Premise',
        'category' => 'Business Applications',
        'title' => 'Operational Suites Built for Daily Business Velocity',
        'description' => 'Unified internal workspaces, CRM & client portals, smart scheduling engines and executive consoles engineered around lean daily execution.',
        'features' => ['Role-based team workspaces', 'Automated billing, PDF & report generation', 'Real-time audit & activity timelines'],
        'brand' => 'RVITians OpsSuite · Custom & Turnkey Deployment',
    ],
    'cloudpulse' => [
        'id' => 'cloudpulse',
        'badge' => 'Multi-Tenant Cloud',
        'category' => 'SaaS Products',
        'title' => 'Scalable Multi-Tenant Cloud Software Platforms',
        'description' => 'Subscription-ready cloud applications engineered with tenant data isolation, self-serve onboarding, usage metering and high-speed web UI.',
        'features' => ['Secure multi-tenant isolation', 'Subscription, seats & workspace billing', 'REST & Webhook extensible core'],
        'brand' => 'RVITians CloudPulse · Production Multi-Tenant Engine',
    ],
    'nexus-core' => [
        'id' => 'nexus-core',
        'badge' => 'Enterprise Governance',
        'category' => 'Enterprise Solutions',
        'title' => 'Mission-Critical Platforms for Large Organizations',
        'description' => 'Interconnected enterprise systems uniting cross-functional departments, multi-tier approvals, analytics warehouses and partner ecosystems.',
        'features' => ['Granular RBAC & SSO authentication', 'High-volume relational data engines', 'Cross-system ERP & API orchestration'],
        'brand' => 'RVITians Nexus Core · High-Availability Enterprise Suite',
    ],
    'flowengine' => [
        'id' => 'flowengine',
        'badge' => 'AI & Rule Automation',
        'category' => 'Automation Tools',
        'title' => 'Eliminate Repetitive Manual Bottlenecks at Scale',
        'description' => 'Event-driven workflow engines, scheduled data synchronizers, smart alert pipelines and AI document processors that save hundreds of hours.',
        'features' => ['Real-time webhook & event triggers', 'Automated validation, OCR & routing', 'Instant anomaly & retry alerts'],
        'brand' => 'RVITians FlowEngine · Intelligent Workflow Automation',
    ],
    'launchpad' => [
        'id' => 'launchpad',
        'badge' => 'Full Ecosystem',
        'category' => 'Custom Digital Platforms',
        'title' => 'End-to-End Marketplaces, Portals & Ecosystems',
        'description' => 'Bespoke digital platforms uniting web portals, Android/iOS companion apps and API backends into a seamless brand experience.',
        'features' => ['Multi-role customer & vendor portals', 'Real-time notifications & live chat', 'Elastic cloud-native scaling'],
        'brand' => 'RVITians LaunchPad · Bespoke Web & Mobile Ecosystem',
    ],
];

$TECH_STACK = [
    ['name' => 'Java', 'category' => 'Languages'],
    ['name' => 'Python', 'category' => 'Languages'],
    ['name' => 'JavaScript', 'category' => 'Languages'],
    ['name' => 'TypeScript', 'category' => 'Languages'],
    ['name' => 'PHP', 'category' => 'Languages'],
    ['name' => 'React', 'category' => 'Frameworks'],
    ['name' => 'Node.js', 'category' => 'Frameworks'],
    ['name' => 'Spring Boot', 'category' => 'Frameworks'],
    ['name' => 'MySQL', 'category' => 'Data & BaaS'],
    ['name' => 'PostgreSQL', 'category' => 'Data & BaaS'],
    ['name' => 'MongoDB', 'category' => 'Data & BaaS'],
    ['name' => 'Firebase', 'category' => 'Data & BaaS'],
    ['name' => 'Supabase', 'category' => 'Data & BaaS'],
    ['name' => 'AWS', 'category' => 'Cloud & Ops'],
    ['name' => 'Azure', 'category' => 'Cloud & Ops'],
    ['name' => 'Docker', 'category' => 'Cloud & Ops'],
    ['name' => 'GitHub', 'category' => 'Cloud & Ops'],
];

$PROCESS_STAGES = [
    ['step' => '01', 'title' => '01 – Discover', 'description' => 'Deep-dive into your business objectives, operational bottlenecks, user personas and technical constraints.'],
    ['step' => '02', 'title' => '02 – Strategize', 'description' => 'Define system architecture, data models, security posture, technology stack and milestone delivery roadmap.'],
    ['step' => '03', 'title' => '03 – Design', 'description' => 'Craft intuitive user flows, interactive prototypes and cohesive design systems validated for clarity and speed.'],
    ['step' => '04', 'title' => '04 – Develop', 'description' => 'Write clean, modular, peer-reviewed code in agile sprints with transparent progress and continuous integration.'],
    ['step' => '05', 'title' => '05 – Test', 'description' => 'Execute rigorous functional, responsive, performance and security verification across target devices and browsers.'],
    ['step' => '06', 'title' => '06 – Deploy', 'description' => 'Launch smoothly onto hardened cloud or web infrastructure with SSL, caching, backups and release monitoring.'],
    ['step' => '07', 'title' => '07 – Support', 'description' => 'Provide proactive maintenance, iterative feature enhancements, performance tuning and dependable technical support.'],
];

$REAL_PROJECTS = [
    [
        'slug' => 'medico-overseas',
        'classification' => 'Delivered Real Project',
        'typeLabel' => 'Real Production Project',
        'category' => 'Healthcare SaaS',
        'endpoint' => 'medico-overseas.portal/admissions-core',
        'highlights' => ['Encrypted Document Vault & Counselor Workflow', 'Eligibility & Country Routing Automation', 'Live Consultation Booking & Telemetry'],
        'title' => 'Medico Overseas — International Healthcare & Admissions SaaS',
        'short' => 'Medical consultation and cross-border university routing platform unifying counselor triage, eligibility verification, encrypted student dossiers and zero-downtime admissions portals.',
        'stack' => ['React', 'TypeScript', 'Node.js', 'PostgreSQL'],
        'image' => 'assets/images/project_healthcare_medico.jpg',
    ],
    [
        'slug' => 'automated-educational-timetable-platform',
        'classification' => 'Delivered Real Project',
        'typeLabel' => 'Real Production Project',
        'category' => 'Academic Constraint Engine',
        'endpoint' => 'scheduler.rvitians.cloud/constraint-solver',
        'highlights' => ['Conflict-Free Faculty & Room Allocation', 'Department-Level Substitution Rules', 'Instant PDF & Portal Schedule Export'],
        'title' => 'Automated Educational Timetable Platform',
        'short' => 'Algorithmic clash-free academic scheduling engine resolving faculty availability, lab capacities, elective overlaps and room assignments across departments in seconds.',
        'stack' => ['Python', 'Constraint Solver', 'React', 'PostgreSQL'],
        'image' => 'assets/images/project_edtech_campus.jpg',
    ],
    [
        'slug' => 'enterprise-learning-management-system',
        'classification' => 'Delivered Real Project',
        'typeLabel' => 'Real Production Project',
        'category' => 'EdTech & Skill Telemetry',
        'endpoint' => 'lms.rvitians.cloud/workspace',
        'highlights' => ['Cohort Skill Progression Dashboards', 'Hands-On Project & Code Evaluation Flows', 'Role-Scoped Mentor & Learner Tracking'],
        'title' => 'Enterprise Learning Management System (LMS)',
        'short' => 'Full-stack digital academy platform delivering cohort roadmaps, hands-on project milestones, code review rubrics and verifiable skill progress tracking.',
        'stack' => ['TypeScript', 'React', 'Supabase', 'Node.js'],
        'image' => 'assets/images/hero_saas_enterprise.jpg',
    ],
    [
        'slug' => 'smart-agriculture-farm-intelligence',
        'classification' => 'Delivered Real Project',
        'typeLabel' => 'Real Production Project',
        'category' => 'IoT & Agritech Advisory',
        'endpoint' => 'agritech.rvitians.cloud/telemetry',
        'highlights' => ['Soil Moisture & Weather Station Streams', 'Early Anomaly & Irrigation Threshold Alerts', 'Offline-First Mobile Field Advisor Sync'],
        'title' => 'Smart Agriculture & Farm Intelligence',
        'short' => 'Real-time environmental sensor dashboard and offline-ready field advisor visualizing soil moisture trends, irrigation thresholds and crop health advisories for regional growers.',
        'stack' => ['React Native', 'Python', 'IoT REST APIs', 'AWS'],
        'image' => 'assets/images/project_agritech_field.jpg',
    ],
    [
        'slug' => 'cyber-threat-detection-security-suite',
        'classification' => 'Delivered Real Project',
        'typeLabel' => 'Real Production Project',
        'category' => 'Security & Anomaly Suite',
        'endpoint' => 'secops.rvitians.cloud/anomaly-stream',
        'highlights' => ['Sliding-Window Request Burst Detection', 'Path Traversal & Header Policy Auditing', 'Structured Console Alerting & Forensics'],
        'title' => 'Cyber Threat Detection & Security Suite',
        'short' => 'Real-time HTTP and system log ingestion pipeline flagging brute-force bursts, suspicious traversal patterns and policy anomalies before incidents escalate.',
        'stack' => ['Node.js', 'Python', 'Docker', 'PostgreSQL'],
        'image' => 'assets/images/offerings_cloud_platform.jpg',
    ],
];

$EXAMPLE_PROJECTS = [
    [
        'slug' => 'nexusops-client-operations-portal',
        'classification' => 'Architectural Showcase Example',
        'typeLabel' => 'Production Web Suite',
        'category' => 'Web Applications',
        'endpoint' => 'portal.rvitians.cloud/dashboard',
        'highlights' => ['Real-Time Analytics', 'RBAC Multi-Role Portal', 'Encrypted Document Vault'],
        'title' => 'NexusOps – Unified Client & Operations Web Portal',
        'short' => 'Architectural blueprint for a full-stack operational web portal featuring role-based workspaces, real-time SLA milestone tracking, encrypted document vaults and executive analytics dashboards.',
        'stack' => ['React', 'TypeScript', 'PHP 8+', 'PostgreSQL'],
        'image' => 'assets/images/offerings_cloud_platform.jpg',
    ],
    [
        'slug' => 'pulsesync-field-operations-app',
        'classification' => 'Architectural Showcase Example',
        'typeLabel' => 'Android & iOS App',
        'category' => 'Mobile Applications',
        'endpoint' => 'pulsesync://mobile-dispatch/v2',
        'highlights' => ['Offline-First Sync', 'Offline SQLite Queue', 'GPS & Media Capture'],
        'title' => 'PulseSync – Field Operations & Service Mobile App',
        'short' => 'Architectural blueprint for a cross-platform Android and iOS mobile application with offline-first task synchronization, geo-tagged inspection checklists, digital signatures and instant push alerts.',
        'stack' => ['React Native', 'Node.js', 'Firebase', 'REST API'],
        'image' => 'assets/images/project_agritech_field.jpg',
    ],
    [
        'slug' => 'coreledger-multi-branch-erp',
        'classification' => 'Architectural Showcase Example',
        'typeLabel' => 'Enterprise ERP',
        'category' => 'Enterprise Software',
        'endpoint' => 'coreledger.enterprise/procurement',
        'highlights' => ['Multi-Branch Core', 'Multi-Tier Approvals', 'Live Inventory Ledger'],
        'title' => 'CoreLedger – Multi-Branch Resource & Procurement ERP',
        'short' => 'Architectural blueprint for an enterprise resource management platform uniting multi-branch inventory ledgers, automated purchase approvals, vendor portals and compliance-ready audit logging.',
        'stack' => ['Java', 'Spring Boot', 'PostgreSQL', 'Docker'],
        'image' => 'assets/images/hero_saas_enterprise.jpg',
    ],
    [
        'slug' => 'intelliflow-ai-document-engine',
        'classification' => 'Architectural Showcase Example',
        'typeLabel' => 'AI Automation',
        'category' => 'AI & Automation',
        'endpoint' => 'intelliflow.ai/pipeline-runner',
        'highlights' => ['Smart OCR + LLM', 'Automated Data Extraction', 'Confidence Scoring'],
        'title' => 'IntelliFlow – AI Document Extraction & Routing Engine',
        'short' => 'Architectural blueprint for an intelligent document processing pipeline combining OCR, LLM structured extraction, confidence validation rules and automated ERP/CRM webhook routing.',
        'stack' => ['Python', 'AI APIs', 'MongoDB', 'AWS'],
        'image' => 'assets/images/project_edtech_campus.jpg',
    ],
    [
        'slug' => 'teamgrid-multi-tenant-saas',
        'classification' => 'Architectural Showcase Example',
        'typeLabel' => 'Multi-Tenant SaaS',
        'category' => 'SaaS Products',
        'endpoint' => 'app.teamgrid.io/workspaces',
        'highlights' => ['Tenant Isolated', 'Instant Workspace Setup', 'Team Seat Governance'],
        'title' => 'TeamGrid – Multi-Tenant Collaboration & Analytics SaaS',
        'short' => 'Architectural blueprint for a cloud-native SaaS platform offering isolated organization workspaces, custom team roles, interactive sprint boards, usage telemetry and automated subscription billing.',
        'stack' => ['TypeScript', 'React', 'Supabase', 'Node.js'],
        'image' => 'assets/images/project_healthcare_medico.jpg',
    ],
    [
        'slug' => 'tradevelocity-b2b-ordering',
        'classification' => 'Architectural Showcase Example',
        'typeLabel' => 'B2B Commerce',
        'category' => 'Web Applications',
        'endpoint' => 'tradehub.portal/catalog-engine',
        'highlights' => ['Sub-Second Search', 'Tiered Distributor Pricing', 'Bulk Reorder Engine'],
        'title' => 'TradeVelocity – High-Speed B2B Digital Ordering Platform',
        'short' => 'Architectural blueprint for a custom B2B wholesale ordering platform with account-specific pricing tiers, instant SKU search, bulk CSV cart uploads, live stock sync and GST-ready invoicing.',
        'stack' => ['PHP 8+', 'JavaScript', 'MySQL', 'Docker'],
        'image' => 'assets/images/offerings_cloud_platform.jpg',
    ],
];

$PROJECTS = array_merge($REAL_PROJECTS, $EXAMPLE_PROJECTS);

$ADVANTAGES = [
    ['title' => 'User-Centric Engineering', 'description' => 'We design software around real human workflows, ensuring intuitive interfaces and practical adoption across teams.'],
    ['title' => 'Modern Technologies', 'description' => 'Clean codebases built using industry-standard languages, frameworks, relational databases and cloud services.'],
    ['title' => 'Scalable Architecture', 'description' => 'Modular software structure crafted so your platform grows smoothly as your users, data and demands expand.'],
    ['title' => 'Reliable Results', 'description' => 'Focused execution, honest engineering estimates and accountable delivery committed to long-term operational value.'],
    ['title' => 'Quality-Driven Development', 'description' => 'Structured code reviews, secure coding standards, responsive verification and thorough QA integrated into every sprint.'],
    ['title' => 'Flexible Engagement', 'description' => 'Adaptable engagement models suited for early-stage MVPs, growing digital teams or enterprise modernization projects.'],
    ['title' => 'Cost-Effective Solutions', 'description' => 'Lean, high-impact engineering focused on delivering genuine business value without bloated overhead or unnecessary complexity.'],
    ['title' => 'Long-Term Partnership', 'description' => 'Reliable support, iterative maintenance and continuous guidance extending well beyond initial production launch.'],
];

$CAREER_TRACKS = [
    ['title' => 'Full-Stack Software Engineer', 'model' => 'Hybrid & Remote'],
    ['title' => 'Frontend & Mobile Engineer', 'model' => 'Hybrid & Remote'],
    ['title' => 'Product & UI/UX Designer', 'model' => 'Hybrid & Remote'],
    ['title' => 'Cloud, Data & AI Engineer', 'model' => 'Hybrid & Remote'],
];

$SERVICE_OPTIONS = [
    'Custom Software Development',
    'Website Development',
    'Mobile Application Development',
    'Enterprise Application Development',
    'AI & Machine Learning',
    'Cloud Solutions',
    'API Development & Integration',
    'UI/UX Design',
    'ERP & Business Automation',
    'Digital Transformation',
    'Data Analytics',
    'IT Consulting',
    'Products & SaaS Solutions',
    'Careers & Talent Inquiry',
    'General Technology Inquiry',
];

$CONTACT_INFO = [
    'email' => 'ravilla.vamsikrishna@gmail.com',
    'phone' => '+91 99512 22238',
    'office' => 'Suite 402, Cyber Towers Tech Park, HITEC City, Hyderabad, Telangana 500081, India',
    'shortOffice' => 'HITEC City, Hyderabad, India',
];
