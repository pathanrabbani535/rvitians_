import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  ProjectRequestRecord,
  SocialLinkItem,
  VanguardHighlightItem,
  VanguardIconKey,
  VanguardMemberRecord,
  VanguardSquadData,
} from '../types/rvitians.ts';
import { isValidHttpUrl, sanitizeText } from '../utils/rvitiansLogic.ts';
import {
  DEFAULT_PORTFOLIO_TEAM_MAP,
  getDefaultTeamForProject,
} from '../utils/teamRoster.ts';
import {
  buildDefaultVanguardSquad,
  sanitizeVanguardAvatarUrl,
  sanitizeVanguardLinkUrl,
  VANGUARD_HIGHLIGHT_ICONS,
  VANGUARD_ICON_KEYS,
} from '../utils/vanguardDefaults.ts';
import {
  buildClientsDirectory,
  calculateMilestoneProgress,
  filterAndPaginateInquiries,
  isWithinRange,
  type CcActiveProject,
  type CcCareerRecord,
  type CcInquiryRecord,
  type CcMilestone,
  type CcNote,
  type CcNotification,
  type CcProjectFile,
  type CcProjectUpdate,
  type InquiryFilterParams,
  type OverviewRange,
} from '../utils/commandCenterLogic.ts';
import type { PersistenceHook } from './mongoPersistence.ts';
import type {
  ProjectRequestRepository,
  StoredCareerRecord,
  StoredInquiryRecord,
} from './rvitRepository.ts';

export interface CcRequestMeta {
  assignedTo: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  isArchived: boolean;
  notes: CcNote[];
  updatedAt: string;
}

export interface CcPosition {
  id: string;
  title: string;
  department: string;
  arrangement: string;
  location: string;
  summary: string;
  skills: string[];
  responsibilities: string[];
  status: 'open' | 'paused' | 'closed';
  applicantsCount?: number;
  maxApplications?: number;
  isFull?: boolean;
  updatedAt: string;
}

export interface CcPortfolioItem {
  id: string;
  slug: string;
  name: string;
  classification: string;
  categoryLabel: string;
  filterGroup: string;
  summary: string;
  problemContext: string;
  technicalImplementation: string;
  features: string[];
  stack: string[];
  teamMembers: string[];
  githubUrl: string;
  liveUrl: string;
  seoTitle: string;
  seoDescription: string;
  displayOrder: number;
  status: 'published' | 'draft' | 'unpublished' | 'archived';
  updatedAt: string;
}

export interface CcServiceItem {
  id: string;
  number: string;
  title: string;
  tagline: string;
  description: string;
  capabilities: string[];
  technologies: string[];
  ctaLabel: string;
  ctaRoute: string;
  isFeatured: boolean;
  status: 'published' | 'draft';
  updatedAt: string;
}

export interface CcFaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  displayOrder: number;
  isPublished: boolean;
  updatedAt: string;
}

export interface CcCompanyInfo {
  name: string;
  category: string;
  officialUrl: string;
  philosophy: string;
  primaryStatement: string;
  positioning: string;
  email: string;
  phone: string;
  office: string;
  location: string;
  businessHours: string;
  heroCtaLabel: string;
  announcementBanner: string;
  updatedAt: string;
}

export interface CcTalksyConfig {
  isEnabled: boolean;
  availabilityMode: 'online' | 'busy' | 'waitlist' | 'maintenance';
  statusMessage: string;
  acceptNewRequests: boolean;
  intakeMode: 'guided_scoping' | 'quick_brief' | 'enterprise_rfp';
  welcomePrompt: string;
  quickReplies: string[];
  dailyRequestLimit: number;
  escalationEmail: string;
  updatedAt: string;
}

export interface CcProductItem {
  id: string;
  name: string;
  category: string;
  tagline: string;
  availabilityNote: string;
  deploymentApproach: string;
  status: 'active' | 'beta' | 'roadmap';
  updatedAt: string;
}

export interface CcAdminUser {
  id: string;
  fullName: string;
  email: string;
  role: 'super_admin' | 'admin' | 'member' | 'operations_manager' | 'developer_lead' | 'recruiter';
  isMainSuperAdmin?: boolean;
  status: 'active' | 'suspended';
  lastLoginAt: string;
  createdAt: string;
}

export interface CcAuditLog {
  id: string;
  actor: string;
  role: string;
  action: string;
  entityType: string;
  entityRef: string;
  summary: string;
  ipAddress: string;
  createdAt: string;
}

export interface CcSystemSettings {
  siteTitle: string;
  maintenanceMode: boolean;
  emailNotifications: boolean;
  enableClientPortal: boolean;
  acceptNewRequests: boolean;
  defaultPageSize: number;
  backupRetentionDays: number;
  seasonalAtmosphere?: 'auto' | 'winter' | 'spring' | 'summer' | 'monsoon' | 'autumn' | 'off';
  lastBackupAt: string | null;
  updatedAt: string;
}

interface CcPersistedState {
  inquiryMeta: Record<
    string,
    {
      budget: string;
      status: CcInquiryRecord['status'];
      priority: CcInquiryRecord['priority'];
      isArchived: boolean;
      notes: CcNote[];
      updatedAt: string;
    }
  >;
  careerMeta: Record<
    string,
    {
      skills: string;
      experienceYears: string;
      githubUrl: string;
      linkedinUrl: string;
      status: CcCareerRecord['status'];
      interviewDate: string;
      isArchived: boolean;
      notes: CcNote[];
      updatedAt: string;
    }
  >;
  requestMeta: Record<string, CcRequestMeta>;
  activeProjects: CcActiveProject[];
  positions: CcPosition[];
  portfolio: CcPortfolioItem[];
  services: CcServiceItem[];
  faqs: CcFaqItem[];
  companyInfo: CcCompanyInfo;
  talksyConfig: CcTalksyConfig;
  products: CcProductItem[];
  adminUsers: CcAdminUser[];
  auditLogs: CcAuditLog[];
  readNotificationIds: string[];
  settings: CcSystemSettings;
  customPassphraseHash: string | null;
  vanguardSquad: VanguardSquadData;
}

const DEFAULT_COMPANY_EMAIL = 'ravilla.vamsikrishna@gmail.com';

function nowIso(): string {
  return new Date().toISOString();
}

function buildDefaultState(): CcPersistedState {
  const ts = nowIso();
  return {
    inquiryMeta: {},
    careerMeta: {},
    requestMeta: {},
    activeProjects: [
      {
        id: 'ap-nexus-01',
        projectCode: 'PRJ-2026-001',
        sourceRequestRef: '',
        title: 'NexusOps Multi-Role Enterprise Portal',
        clientName: 'Vikramaditya Rao',
        organization: 'Deccan Logistics Group',
        assignedTeam: 'Platform Core Pod',
        leadDeveloper: 'Vamsi Krishna',
        status: 'in_development',
        delayReason: '',
        progressPercent: 50,
        budget: '$18,000 – $25,000',
        startDate: ts.slice(0, 10),
        targetDate: '2026-12-30',
        isArchived: false,
        milestones: [
          {
            id: 'ms-1',
            title: 'Architecture Blueprint & RBAC Schema',
            status: 'completed',
            dueDate: '2026-11-25',
            notes: 'Signed off with client operations stakeholders.',
          },
          {
            id: 'ms-2',
            title: 'Core API & Document Vault Services',
            status: 'completed',
            dueDate: '2026-12-05',
            notes: 'REST endpoints and encryption checks verified.',
          },
          {
            id: 'ms-3',
            title: 'Executive Analytics & SLA Workspace UI',
            status: 'in_progress',
            dueDate: '2026-12-18',
            notes: 'Sprint 3 active delivery.',
          },
          {
            id: 'ms-4',
            title: 'Production Hardening & UAT Sign-off',
            status: 'pending',
            dueDate: '2026-12-30',
            notes: 'Scheduled final staging runbook.',
          },
        ],
        updates: [
          {
            id: 'upd-1',
            updateText: 'Core API and encrypted document storage endpoints deployed to staging.',
            updateType: 'milestone',
            authorName: 'Vamsi Krishna',
            isClientVisible: true,
            createdAt: ts,
          },
        ],
        files: [
          {
            id: 'fil-1',
            name: 'NexusOps-Architecture-v2.pdf',
            sizeLabel: '1.8 MB',
            uploadedBy: 'Vamsi Krishna',
            isConfidential: false,
            createdAt: ts,
          },
          {
            id: 'fil-2',
            name: 'Internal-VPC-Credentials-Spec.md',
            sizeLabel: '42 KB',
            uploadedBy: 'Security Ops',
            isConfidential: true,
            createdAt: ts,
          },
        ],
        updatedAt: ts,
      },
    ],
    positions: [
      {
        id: 'fullstack',
        title: 'Full-Stack Software Engineer',
        department: 'Engineering',
        arrangement: 'Full-time · Hybrid / Remote',
        location: 'Chebrolu / Hybrid / Remote',
        summary: 'Design and build end-to-end web platforms, resilient APIs, and normalized relational databases powering custom software and enterprise systems.',
        skills: ['PHP', 'Java', 'Python', 'TypeScript', 'Node.js', 'PostgreSQL'],
        responsibilities: ['Architect modular backend services and clean database schemas', 'Build accessible, high-contrast frontend workflows'],
        status: 'open',
        updatedAt: ts,
      },
      {
        id: 'data-scientist-analytics',
        title: 'Data Scientist & Analytics Specialist',
        department: 'Data & AI',
        arrangement: 'Full-time · Hybrid / Remote',
        location: 'Chebrolu / Hybrid / Remote',
        summary: 'Engineer predictive ML models, automated multi-source ETL pipelines, and executive business intelligence analytics systems.',
        skills: ['Python', 'R', 'Pandas', 'Apache Spark', 'PostgreSQL', 'BI Analytics'],
        responsibilities: ['Build automated ETL ingestion pipelines', 'Train and evaluate predictive forecasting models'],
        status: 'open',
        updatedAt: ts,
      },
      {
        id: 'frontend-mobile',
        title: 'Frontend & Mobile Engineer',
        department: 'Engineering',
        arrangement: 'Full-time · Hybrid / Remote',
        location: 'Chebrolu / Hybrid / Remote',
        summary: 'Craft responsive web interfaces and cross-platform Android/iOS mobile experiences prioritized for speed and accessibility.',
        skills: ['React', 'React Native', 'TypeScript', 'Tailwind CSS', 'REST APIs'],
        responsibilities: ['Translate product design systems into reusable React components', 'Implement offline-tolerant mobile flows'],
        status: 'open',
        updatedAt: ts,
      },
      {
        id: 'ui-ux-designer',
        title: 'Product & UI/UX Designer',
        department: 'Design',
        arrangement: 'Full-time · Hybrid / Remote',
        location: 'Chebrolu / Hybrid / Remote',
        summary: 'Turn complex domain requirements into intuitive user journeys, wireframes, interactive prototypes, and cohesive light/dark design systems.',
        skills: ['User research', 'Wireframing', 'Prototyping', 'Design systems', 'Accessibility'],
        responsibilities: ['Map user flows and information architecture', 'Produce clean UI component libraries'],
        status: 'open',
        updatedAt: ts,
      },
    ],
    portfolio: [
      {
        id: 'medico-overseas',
        slug: 'medico-overseas',
        name: 'Medico Overseas',
        classification: 'Featured Build',
        categoryLabel: 'Global Medical Assistance & Consultancy Platform',
        filterGroup: 'Global Healthcare',
        summary: 'RVITIANS helped to build and launch a consultancy for the students in contributing Global Medical Assistance Platform. The accessible Medico Overseas content specifically features country-based architectures, empowering aspiring medical students globally.',
        problemContext: 'Aspiring medical students exploring accredited universities abroad needed a transparent, structured pathway to compare countries, check admission eligibility, estimate tuition, and coordinate visa workflows without fragmented guidance.',
        technicalImplementation: 'Built by RVITians engineers with a custom country-based university architecture, structured eligibility & tuition estimation workflows, SEO-ready pages, and an automated 24/7 student consultation desk.',
        features: ['Country-Based University Architecture', '15+ Countries & 500+ Students Assisted', 'Admission Eligibility & Tuition Guidance', '24/7 Student Support & Visa Workflow'],
        stack: ['PHP', 'MySQL', 'JavaScript', 'Structured SEO', 'SSL Cloud'],
        teamMembers: [...DEFAULT_PORTFOLIO_TEAM_MAP['medico-overseas']],
        githubUrl: '',
        liveUrl: '',
        seoTitle: 'Medico Overseas — Global Medical Assistance Platform | RVITians',
        seoDescription: 'Country-based global medical consultancy platform empowering aspiring medical students across 15+ countries.',
        displayOrder: 1,
        status: 'published',
        updatedAt: ts,
      },
      {
        id: 'timetable-management',
        slug: 'timetable-management',
        name: 'Timetable Management System',
        classification: 'Featured Build',
        categoryLabel: 'Academic Smart Scheduling Platform',
        filterGroup: 'EdTech Platforms',
        summary: 'A web-based application that helps educational institutions create, manage, update, and explore class and faculty timetables efficiently. It organizes schedules for different years, sections, subjects, faculty, classrooms, and labs in one centralized platform—reducing manual work and avoiding scheduling conflicts.',
        problemContext: 'Universities and multi-department colleges struggled with manual spreadsheet drafting, double-booked faculty or lab rooms, and slow timetable updates across academic years and sections.',
        technicalImplementation: 'Engineered with an automated conflict-prevention scheduling engine that balances faculty availability, lab allocations, lecture hall capacities, and department/year matrix views serving 5,000+ daily students with zero scheduling clashes.',
        features: ['Automated Conflict Prevention Engine', 'Department, Year & Section Matrix Views', 'Faculty, Classroom & Lab Allocation', '90% Faster Drafting & Instant Updates'],
        stack: ['PHP', 'MySQL', 'JavaScript', 'REST APIs', 'Responsive UI'],
        teamMembers: [...DEFAULT_PORTFOLIO_TEAM_MAP['timetable-management']],
        githubUrl: '',
        liveUrl: '',
        seoTitle: 'Timetable Management System — Smart Academic Scheduling | RVITians',
        seoDescription: 'Centralized conflict-free academic timetable platform for years, sections, faculty, classrooms, and labs.',
        displayOrder: 2,
        status: 'published',
        updatedAt: ts,
      },
      {
        id: 'traya-yukti-lms',
        slug: 'traya-yukti-lms',
        name: 'Learning Management System (LMS)',
        classification: 'Featured Build',
        categoryLabel: 'Traya Yukti Core · EdTech & Career OS',
        filterGroup: 'EdTech Platforms',
        summary: 'An LMS software platform used to create, manage, deliver, and track learning and training activities online. It allows students to access educational content, interactive code labs, and AI tutoring while teachers and instructors manage courses, assignments, tests, certifications, and student progress.',
        problemContext: 'Institutions and technical bootcamps needed one cohesive cloud-native learning lifecycle uniting structured courses, browser-based coding practice, automated assessments, and verified certification tracking.',
        technicalImplementation: 'Architected around a 6-stage learning pipeline (Learn → Practice → Test → Track Progress → Complete → Get Certified) with embedded cloud code sandboxes (Python, JavaScript, Java), automated rubric grading, AI Tutor support, and progress analytics.',
        features: ['6-Stage Pipeline: Learn, Practice, Test & Certify', 'AI Tutor & Interactive Code Labs', 'Automated Grading & Rubric Feedback', 'Student Progress & Career OS Analytics'],
        stack: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Cloud Sandboxes'],
        teamMembers: [...DEFAULT_PORTFOLIO_TEAM_MAP['traya-yukti-lms']],
        githubUrl: '',
        liveUrl: '',
        seoTitle: 'Traya Yukti Core LMS — Cloud Learning & Career OS | RVITians',
        seoDescription: 'Full-lifecycle Learning Management System featuring interactive code labs, AI tutoring, and certification tracking.',
        displayOrder: 3,
        status: 'published',
        updatedAt: ts,
      },
      {
        id: 'annadhatta-sarathi',
        slug: 'annadhatta-sarathi',
        name: 'ANNADHATTA SARATHI',
        classification: 'Featured Build',
        categoryLabel: 'Digital Field Assistant & Smart Agriculture',
        filterGroup: 'AgriTech & AI',
        summary: 'ANNADHATTA SARATHI is a smart digital platform designed to support farmers by providing easy access to agricultural information, intelligent AI assistance, crop health guidance, and field-level decision support through a single welcoming platform.',
        problemContext: 'Farmers often have to piece together soil pH insights, local weather alerts, crop health advisories, and field yield guidance across disconnected sources.',
        technicalImplementation: 'Built as an accessible AgriTech web and mobile-friendly assistant uniting soil pH & weather telemetry, crop health diagnostics, AI-guided agricultural Q&A, and actionable field decision support.',
        features: ['Agri Insights & Soil pH Guidance', 'Crop Health & Field Yield Tracking', 'AI Agricultural Field Assistant', 'Weather-Aware Decision Support'],
        stack: ['Python', 'AI APIs', 'React', 'REST APIs', 'Cloud Services'],
        teamMembers: [...DEFAULT_PORTFOLIO_TEAM_MAP['annadhatta-sarathi']],
        githubUrl: '',
        liveUrl: '',
        seoTitle: 'ANNADHATTA SARATHI — Digital Field Assistant | RVITians',
        seoDescription: 'Smart agriculture digital field assistant uniting crop health guidance, soil insights, and AI farmer support.',
        displayOrder: 4,
        status: 'published',
        updatedAt: ts,
      },
      {
        id: 'meta-extractor',
        slug: 'meta-extractor',
        name: 'MetaExtractor & Correlation',
        classification: 'Featured Build',
        categoryLabel: 'Cybersecurity & Digital Forensics Suite',
        filterGroup: 'Cybersecurity & Forensics',
        summary: 'MetaExtractor & Correlation is a cybersecurity-focused web application that automatically extracts and analyses metadata from images, documents, PDFs, videos, and other digital files—revealing creation and modification timestamps, author details, software and device info, EXIF/GPS location data, and cryptographic hashes.',
        problemContext: 'Digital investigators and security analysts need a fast, tamper-safe workflow to inspect multi-format evidence files, verify SHA-256 hash integrity, and correlate hidden device, GPS, and author artifacts across files.',
        technicalImplementation: 'Engineered around a 5-stage forensic analysis pipeline (Extract Metadata → EXIF / GPS → Device Info → Hash Integrity → Correlation) automating SHA-256 verification and cross-file relationship mapping.',
        features: ['Multi-Format Metadata Extraction (PDF, Media, Docs)', 'EXIF / GPS & Device Fingerprint Analysis', 'SHA-256 Cryptographic Hash Integrity', 'Cross-File Forensic Correlation Pipeline'],
        stack: ['Python', 'TypeScript', 'React', 'EXIF Forensic Parsers', 'SHA-256'],
        teamMembers: [...DEFAULT_PORTFOLIO_TEAM_MAP['meta-extractor']],
        githubUrl: '',
        liveUrl: '',
        seoTitle: 'MetaExtractor & Correlation — Digital Forensics Suite | RVITians',
        seoDescription: 'Cybersecurity forensic web suite for automated multi-format metadata extraction, SHA-256 verification, and correlation.',
        displayOrder: 5,
        status: 'published',
        updatedAt: ts,
      },
    ],
    services: [
      { id: 'custom-software-development', number: '01', title: 'Custom Software Development', tagline: 'Software thoughtfully built around the way your team actually works.', description: 'We design and build custom applications that fit your daily workflows naturally—pairing clean backend architecture with interfaces people genuinely enjoy using.', capabilities: ['Custom business applications', 'Backend engineering', 'Database architecture'], technologies: ['Java', 'Python', 'PHP', 'TypeScript', 'PostgreSQL'], ctaLabel: 'Start a Conversation', ctaRoute: '/contact', isFeatured: true, status: 'published', updatedAt: ts },
      { id: 'website-development', number: '02', title: 'Website Development', tagline: 'Fast, welcoming websites and customer portals that make a strong first impression.', description: 'Accessible, search-ready websites and interactive portals crafted to tell your story clearly and perform beautifully on every screen.', capabilities: ['Corporate websites', 'Customer portals', 'Technical SEO'], technologies: ['HTML5', 'CSS3', 'JavaScript', 'React', 'PHP'], ctaLabel: 'Start a Conversation', ctaRoute: '/contact', isFeatured: true, status: 'published', updatedAt: ts },
      { id: 'mobile-application-development', number: '03', title: 'Mobile Application Development', tagline: 'Dependable Android and iOS apps that feel smooth in your hands—even offline.', description: 'Cross-platform mobile apps designed for real-world field and customer use, with offline sync, clear navigation, and reliable updates.', capabilities: ['Android apps', 'iOS apps', 'Offline sync'], technologies: ['React Native', 'Firebase', 'Supabase', 'REST APIs'], ctaLabel: 'Start a Conversation', ctaRoute: '/contact', isFeatured: true, status: 'published', updatedAt: ts },
      { id: 'enterprise-application-development', number: '04', title: 'Enterprise Application Development', tagline: 'Steady, well-governed platforms that grow right alongside your organization.', description: 'Multi-role enterprise software built with clear permissions, dependable audit trails, and room to evolve without painful rewrites.', capabilities: ['RBAC systems', 'Audit logs', 'Legacy modernization'], technologies: ['Java', 'Spring Boot', 'Node.js', 'PostgreSQL', 'Docker'], ctaLabel: 'Start a Conversation', ctaRoute: '/contact', isFeatured: true, status: 'published', updatedAt: ts },
      { id: 'ai-machine-learning', number: '05', title: 'AI & Machine Learning', tagline: 'Practical AI tools that take repetitive work off your team’s plate.', description: 'Grounded AI features—from smart document reading to helpful internal search—designed to assist people reliably rather than replace judgment.', capabilities: ['AI assistants', 'Document processing', 'RAG pipelines'], technologies: ['Python', 'Vector Databases', 'AI Model APIs'], ctaLabel: 'Start a Conversation', ctaRoute: '/contact', isFeatured: true, status: 'published', updatedAt: ts },
      { id: 'cloud-solutions', number: '06', title: 'Cloud Solutions', tagline: 'Calm, resilient cloud setups that keep your software fast and dependable.', description: 'Cloud architecture, smooth migrations, and automated releases across AWS and Azure—kept lean, monitored, and predictable.', capabilities: ['Cloud migration', 'Docker', 'CI/CD'], technologies: ['AWS', 'Microsoft Azure', 'Docker', 'GitHub Actions'], ctaLabel: 'Start a Conversation', ctaRoute: '/contact', isFeatured: true, status: 'published', updatedAt: ts },
      { id: 'api-development-integration', number: '07', title: 'API Development & Integration', tagline: 'Clean APIs that let your tools talk to each other without manual copy-paste.', description: 'Well-documented REST and event-driven integrations connecting payments, CRMs, ERPs, and partner apps reliably.', capabilities: ['REST APIs', 'CRM & ERP connectivity', 'Webhooks'], technologies: ['Node.js', 'PHP', 'Spring Boot', 'TypeScript'], ctaLabel: 'Start a Conversation', ctaRoute: '/contact', isFeatured: false, status: 'published', updatedAt: ts },
      { id: 'ui-ux-design', number: '08', title: 'UI/UX Design', tagline: 'Human-centered interfaces that turn complex work into something effortless.', description: 'Clear user journeys, interactive prototypes, and accessible light/dark design systems crafted with empathy for everyday users.', capabilities: ['Prototypes', 'Design systems', 'Accessibility audits'], technologies: ['Design Systems', 'React', 'Tailwind CSS'], ctaLabel: 'Start a Conversation', ctaRoute: '/contact', isFeatured: false, status: 'published', updatedAt: ts },
      { id: 'erp-business-automation', number: '09', title: 'ERP & Business Automation', tagline: 'One connected hub for inventory, approvals, billing, and everyday team ops.', description: 'Tailored ERP and workflow tools that replace scattered spreadsheets with clear, reliable day-to-day visibility.', capabilities: ['Inventory', 'Procurement', 'Billing automation'], technologies: ['Java', 'PHP', 'PostgreSQL', 'MySQL'], ctaLabel: 'Start a Conversation', ctaRoute: '/contact', isFeatured: false, status: 'published', updatedAt: ts },
      { id: 'digital-transformation', number: '10', title: 'Digital Transformation', tagline: 'Thoughtful modernization that brings older systems forward without disruption.', description: 'Step-by-step transition from paper trails and aging tools to clean, cloud-ready web and mobile workflows.', capabilities: ['Legacy modernization', 'Paperless workflows', 'Roadmaps'], technologies: ['Cloud Platforms', 'TypeScript', 'Java', 'Python'], ctaLabel: 'Start a Conversation', ctaRoute: '/contact', isFeatured: false, status: 'published', updatedAt: ts },
      { id: 'data-analytics', number: '11', title: 'Data Science, Data Analytics & Business Analytics', tagline: 'Turn everyday business data into clear, honest answers you can act on.', description: 'Automated data pipelines, tidy warehouses, and readable executive dashboards built so your team sees what matters at a glance.', capabilities: ['ETL pipelines', 'Data warehousing', 'KPI dashboards'], technologies: ['Python', 'R', 'Pandas', 'Apache Spark', 'PostgreSQL'], ctaLabel: 'Start a Conversation', ctaRoute: '/contact', isFeatured: false, status: 'published', updatedAt: ts },
      { id: 'it-consulting', number: '12', title: 'IT Consulting', tagline: 'Honest, practical guidance on architecture, security, and product roadmaps.', description: 'A trusted second opinion for stack choices, codebase reviews, cloud costs, and scoping your next release without overbuilding.', capabilities: ['Architecture reviews', 'Security assessments', 'MVP planning'], technologies: ['Architecture Blueprinting', 'Security Hardening'], ctaLabel: 'Start a Conversation', ctaRoute: '/contact', isFeatured: false, status: 'published', updatedAt: ts },
    ],
    faqs: [
      { id: 'faq-services', question: 'What services does RVITians offer?', answer: 'RVITians offers twelve end-to-end technology services spanning Custom Software, Web & Mobile Apps, Enterprise Systems, AI & ML, Cloud Solutions, API Integrations, UI/UX Design, ERP Automation, Digital Transformation, Data Analytics, and IT Consulting.', category: 'Engagement', displayOrder: 1, isPublished: true, updatedAt: ts },
      { id: 'faq-location', question: 'Where is RVITians located?', answer: 'We are based in Chebrolu, Guntur, Andhra Pradesh, India, and collaborate smoothly with teams across India and worldwide in hybrid or remote setups.', category: 'Engagement', displayOrder: 2, isPublished: true, updatedAt: ts },
      { id: 'faq-approach', question: 'How does RVITians approach a new software project?', answer: 'We follow a calm, collaborative 7-stage rhythm: Discover, Strategize, Design, Develop, Test, Deploy, and Support—keeping you in the loop at every milestone.', category: 'Engagement', displayOrder: 3, isPublished: true, updatedAt: ts },
      { id: 'faq-technologies', question: 'What technologies does RVITians work with?', answer: 'We work across Java, Python, R, Pandas, Apache Spark, JavaScript, TypeScript, PHP, React, Node.js, Spring Boot, MySQL, PostgreSQL, MongoDB, Firebase, Supabase, AWS, Azure, Docker, and GitHub.', category: 'Technology', displayOrder: 4, isPublished: true, updatedAt: ts },
      { id: 'faq-ai', question: 'Does RVITians build AI and machine-learning solutions?', answer: 'Yes. We craft practical AI helpers including document OCR & extraction, forecasting models, internal knowledge search, and workflow automation with human review.', category: 'Technology', displayOrder: 5, isPublished: true, updatedAt: ts },
      { id: 'faq-legacy', question: 'Can RVITians help modernize legacy software?', answer: 'Yes. We guide calm, phased modernizations—tidying databases, exposing clean APIs, and moving systems forward without disrupting your daily work.', category: 'Technology', displayOrder: 6, isPublished: true, updatedAt: ts },
    ],
    companyInfo: {
      name: 'RVITians',
      category: 'Software Engineering & Technology Solutions',
      officialUrl: 'https://rvitians.com/',
      philosophy: 'Engineering Ideas Into Impact.',
      primaryStatement: 'Building Technology. Creating Possibilities.',
      positioning: 'RVITians is a friendly, dedicated software studio building custom applications, thoughtful cloud platforms, and dependable digital tools for growing teams.',
      email: DEFAULT_COMPANY_EMAIL,
      phone: '+91 99512 22238',
      office: 'RVITians Studio',
      location: 'Chebrolu, Guntur, Andhra Pradesh, India',
      businessHours: 'Monday–Saturday, 9:30 AM–6:30 PM IST',
      heroCtaLabel: 'Start a Conversation',
      announcementBanner: 'Welcoming New Software, Web & AI Partnerships',
      updatedAt: ts,
    },
    talksyConfig: {
      isEnabled: true,
      availabilityMode: 'online',
      statusMessage: 'Talksy AI scoping architect is online and accepting structured project briefs.',
      acceptNewRequests: true,
      intakeMode: 'guided_scoping',
      welcomePrompt:
        'Describe your software idea, target users, or operational challenge—Talksy will structure a technical brief for RVITians engineering.',
      quickReplies: [
        'Custom Web & SaaS Platform',
        'AI Document & Workflow Automation',
        'Enterprise ERP Modernization',
        'Android & iOS Mobile App',
      ],
      dailyRequestLimit: 40,
      escalationEmail: DEFAULT_COMPANY_EMAIL,
      updatedAt: ts,
    },
    products: [
      { id: 'opssuite', name: 'RVITians OpsSuite', category: 'Business Applications', tagline: 'A centralized workspace for managing everyday business activities.', availabilityNote: 'Customizable Platform Domain — Engineered & tailored per client deployment.', deploymentApproach: 'Cloud and on-premise, depending on implementation.', status: 'active', updatedAt: ts },
      { id: 'cloudpulse', name: 'RVITians CloudPulse', category: 'SaaS Products', tagline: 'A platform architecture for subscription-based software.', availabilityNote: 'Platform Architecture Domain — Blueprint foundation for multi-tenant SaaS.', deploymentApproach: 'Containerized multi-region or single-region AWS / Azure.', status: 'active', updatedAt: ts },
      { id: 'nexus-core', name: 'RVITians Nexus Core', category: 'Enterprise Solutions', tagline: 'A connected enterprise application ecosystem.', availabilityNote: 'Enterprise Platform Domain — Designed for custom organizational integration.', deploymentApproach: 'Private VPC cloud deployment or dedicated enterprise cluster.', status: 'active', updatedAt: ts },
      { id: 'flowengine', name: 'RVITians FlowEngine', category: 'Automation Tools', tagline: 'Automate business workflows and repetitive tasks.', availabilityNote: 'Automation Platform Domain — Custom workflow and AI pipeline framework.', deploymentApproach: 'Containerized worker services on AWS, Azure, or private Docker.', status: 'active', updatedAt: ts },
      { id: 'launchpad', name: 'RVITians LaunchPad', category: 'Custom Digital Platforms', tagline: 'A complete digital ecosystem for businesses.', availabilityNote: 'Ecosystem Platform Domain — End-to-end custom digital platform foundation.', deploymentApproach: 'Cloud-native deployment with automated CI/CD.', status: 'active', updatedAt: ts },
    ],
    adminUsers: [
      {
        id: 'adm-1',
        fullName: 'Vamsi Krishna Ravilla',
        email: DEFAULT_COMPANY_EMAIL,
        role: 'super_admin',
        status: 'active',
        lastLoginAt: ts,
        createdAt: ts,
      },
      {
        id: 'adm-2',
        fullName: 'RVITians Operations Lead',
        email: 'ops@rvitians.com',
        role: 'operations_manager',
        status: 'active',
        lastLoginAt: ts,
        createdAt: ts,
      },
      {
        id: 'adm-3',
        fullName: 'RVITians Principal Architect',
        email: 'architect@rvitians.com',
        role: 'developer_lead',
        status: 'active',
        lastLoginAt: ts,
        createdAt: ts,
      },
    ],
    auditLogs: [
      {
        id: 'aud-init',
        actor: 'System',
        role: 'super_admin',
        action: 'COMMAND_CENTER_INIT',
        entityType: 'system',
        entityRef: 'CC-CORE',
        summary: 'RVITians Command Center store initialized cleanly.',
        ipAddress: '127.0.0.1',
        createdAt: ts,
      },
    ],
    readNotificationIds: [],
    settings: {
      siteTitle: 'RVITians — Software Engineering & Technology Solutions',
      maintenanceMode: false,
      emailNotifications: true,
      enableClientPortal: true,
      acceptNewRequests: true,
      defaultPageSize: 25,
      backupRetentionDays: 30,
      lastBackupAt: null,
      updatedAt: ts,
    },
    customPassphraseHash: null,
    vanguardSquad: buildDefaultVanguardSquad(ts),
  };
}

export class CommandCenterStore {
  private readonly storageDir: string;
  private readonly stateFile: string;
  private readonly inquiriesFile: string;
  private readonly careersFile: string;
  private readonly repository: ProjectRequestRepository;
  private writeQueue: Promise<void> = Promise.resolve();
  private persistenceHook: PersistenceHook | null = null;
  private pendingSyncs: Promise<void>[] = [];

  constructor(repository: ProjectRequestRepository, storageDir = path.join(process.cwd(), 'storage')) {
    this.repository = repository;
    this.storageDir = path.resolve(storageDir);
    this.stateFile = path.join(this.storageDir, 'command-center.json');
    this.inquiriesFile = path.join(this.storageDir, 'inquiries.json');
    this.careersFile = path.join(this.storageDir, 'careers.json');
  }

  public setPersistenceHook(hook: PersistenceHook | null): void {
    this.persistenceHook = hook;
  }

  private ensureDir(): void {
    if (!fs.existsSync(this.storageDir)) {
      fs.mkdirSync(this.storageDir, { recursive: true });
    }
  }

  private enqueue<T>(fn: () => T | Promise<T>): Promise<T> {
    const next = this.writeQueue.then(async () => {
      const result = await fn();
      if (this.pendingSyncs.length > 0) {
        const batch = this.pendingSyncs.splice(0, this.pendingSyncs.length);
        await Promise.all(batch);
      }
      return result;
    });
    this.writeQueue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  private readState(): CcPersistedState {
    try {
      if (!fs.existsSync(this.stateFile)) {
        const defaults = buildDefaultState();
        this.writeStateAtomic(defaults);
        return defaults;
      }
      const raw = JSON.parse(fs.readFileSync(this.stateFile, 'utf8')) as Partial<CcPersistedState>;
      const defaults = buildDefaultState();
      return {
        ...defaults,
        ...raw,
        inquiryMeta: raw.inquiryMeta ?? defaults.inquiryMeta,
        careerMeta: raw.careerMeta ?? defaults.careerMeta,
        requestMeta: raw.requestMeta ?? defaults.requestMeta,
        activeProjects: Array.isArray(raw.activeProjects) ? raw.activeProjects : defaults.activeProjects,
        positions: Array.isArray(raw.positions) ? raw.positions : defaults.positions,
        portfolio: (() => {
          const legacySyntheticIds = new Set([
            'insightedge',
            'nexusops',
            'pulsesync',
            'coreledger',
            'intelliflow',
            'teamgrid',
            'tradevelocity',
          ]);
          const rawPortfolio = Array.isArray(raw.portfolio) ? raw.portfolio : [];
          const shouldMigrateLegacyPortfolio =
            rawPortfolio.length === 0 ||
            rawPortfolio.every((p) => legacySyntheticIds.has(String(p.id || '').toLowerCase()));

          if (shouldMigrateLegacyPortfolio) {
            return defaults.portfolio;
          }

          return rawPortfolio.map((p) => {
            const cleanStack = Array.isArray(p.stack)
              ? p.stack.map((s) => (s === 'PHP 8+' ? 'PHP' : s))
              : [];
            const cleanLiveUrl =
              typeof p.liveUrl === 'string' &&
              p.liveUrl.startsWith('https://rvitians.com/portfolio/')
                ? ''
                : typeof p.liveUrl === 'string' && isValidHttpUrl(p.liveUrl)
                  ? p.liveUrl.trim()
                  : '';
            const cleanGithubUrl =
              typeof p.githubUrl === 'string' &&
              p.githubUrl.trim() === 'https://github.com/rvitians'
                ? ''
                : typeof p.githubUrl === 'string' && isValidHttpUrl(p.githubUrl)
                  ? p.githubUrl.trim()
                  : '';
            const cleanTechImpl =
              typeof p.technicalImplementation === 'string'
                ? p.technicalImplementation.replace(/PHP 8\+/g, 'PHP')
                : '';
            return {
              ...p,
              technicalImplementation: cleanTechImpl,
              stack: cleanStack,
              liveUrl: cleanLiveUrl,
              githubUrl: cleanGithubUrl,
              teamMembers:
                Array.isArray(p.teamMembers) && p.teamMembers.length > 0
                  ? p.teamMembers
                  : getDefaultTeamForProject(p.slug || p.id),
            };
          });
        })(),
        services: Array.isArray(raw.services)
          ? raw.services.map((svc) => ({
              ...svc,
              technologies: Array.isArray(svc.technologies)
                ? svc.technologies.map((t) => (t === 'PHP 8+' ? 'PHP' : t))
                : [],
            }))
          : defaults.services,
        faqs: Array.isArray(raw.faqs)
          ? raw.faqs.map((f) => {
              if (
                f.id === 'faq-location' &&
                typeof f.answer === 'string' &&
                (f.answer.includes('Near Power Station') || f.answer.includes('522212'))
              ) {
                const defaultLocFaq = defaults.faqs.find((df) => df.id === 'faq-location');
                return defaultLocFaq ? { ...f, answer: defaultLocFaq.answer } : f;
              }
              return f;
            })
          : defaults.faqs,
        companyInfo: (() => {
          const merged = { ...defaults.companyInfo, ...(raw.companyInfo ?? {}) };
          if (
            typeof merged.location === 'string' &&
            (merged.location.includes('Near Power Station') || merged.location.includes('522212'))
          ) {
            merged.location = defaults.companyInfo.location;
          }
          return merged;
        })(),
        talksyConfig: { ...defaults.talksyConfig, ...(raw.talksyConfig ?? {}) },
        products: Array.isArray(raw.products) ? raw.products : defaults.products,
        adminUsers: Array.isArray(raw.adminUsers) ? raw.adminUsers : defaults.adminUsers,
        auditLogs: Array.isArray(raw.auditLogs) ? raw.auditLogs : defaults.auditLogs,
        readNotificationIds: Array.isArray(raw.readNotificationIds) ? raw.readNotificationIds : [],
        settings: { ...defaults.settings, ...(raw.settings ?? {}) },
        customPassphraseHash: raw.customPassphraseHash ?? null,
        vanguardSquad: (() => {
          const rawVg = raw.vanguardSquad;
          if (!rawVg || typeof rawVg !== 'object') {
            return defaults.vanguardSquad;
          }
          return {
            isVisible: rawVg.isVisible !== undefined ? Boolean(rawVg.isVisible) : defaults.vanguardSquad.isVisible,
            eyebrow: typeof rawVg.eyebrow === 'string' && rawVg.eyebrow.trim() ? rawVg.eyebrow : defaults.vanguardSquad.eyebrow,
            title: typeof rawVg.title === 'string' && rawVg.title.trim() ? rawVg.title : defaults.vanguardSquad.title,
            subtitle: typeof rawVg.subtitle === 'string' && rawVg.subtitle.trim() ? rawVg.subtitle : defaults.vanguardSquad.subtitle,
            mentor: { ...defaults.vanguardSquad.mentor, ...(rawVg.mentor ?? {}) },
            highlights:
              Array.isArray(rawVg.highlights) && rawVg.highlights.length > 0
                ? rawVg.highlights
                : defaults.vanguardSquad.highlights,
            members: Array.isArray(rawVg.members) ? rawVg.members : defaults.vanguardSquad.members,
            updatedAt: typeof rawVg.updatedAt === 'string' ? rawVg.updatedAt : defaults.vanguardSquad.updatedAt,
          };
        })(),
      };
    } catch {
      const defaults = buildDefaultState();
      this.writeStateAtomic(defaults);
      return defaults;
    }
  }

  private writeStateAtomic(state: CcPersistedState): void {
    this.ensureDir();
    const tempPath = `${this.stateFile}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tempPath, this.stateFile);
    if (this.persistenceHook?.saveCommandCenterState) {
      this.pendingSyncs.push(this.persistenceHook.saveCommandCenterState(state));
    }
  }

  private writeRawJsonArray(targetPath: string, data: unknown[]): void {
    this.ensureDir();
    const tempPath = `${targetPath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tempPath, targetPath);
    if (this.persistenceHook) {
      if (targetPath === this.inquiriesFile && this.persistenceHook.saveInquiries) {
        this.pendingSyncs.push(this.persistenceHook.saveInquiries(data));
      } else if (targetPath === this.careersFile && this.persistenceHook.saveCareers) {
        this.pendingSyncs.push(this.persistenceHook.saveCareers(data));
      }
    }
  }

  private readRawJsonArray<T>(filePath: string): T[] {
    try {
      if (!fs.existsSync(filePath)) return [];
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }

  public verifyCustomPassphrase(candidate: string): boolean {
    const state = this.readState();
    if (!state.customPassphraseHash || !candidate) return false;
    const hash = crypto.createHash('sha256').update(candidate).digest('hex');
    return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(state.customPassphraseHash));
  }

  public hasCustomPassphrase(): boolean {
    return Boolean(this.readState().customPassphraseHash);
  }

  private pushAudit(
    state: CcPersistedState,
    actor: string,
    role: string,
    action: string,
    entityType: string,
    entityRef: string,
    summary: string,
    ipAddress = '127.0.0.1',
  ): void {
    const entry: CcAuditLog = {
      id: crypto.randomUUID(),
      actor: sanitizeText(actor, 100) || 'Admin',
      role: sanitizeText(role, 40) || 'super_admin',
      action,
      entityType,
      entityRef,
      summary: sanitizeText(summary, 300),
      ipAddress,
      createdAt: nowIso(),
    };
    state.auditLogs = [entry, ...state.auditLogs].slice(0, 250);
  }

  public recordAudit(
    actor: string,
    role: string,
    action: string,
    entityType: string,
    entityRef: string,
    summary: string,
    ipAddress = '127.0.0.1',
  ): Promise<void> {
    return this.enqueue(() => {
      const state = this.readState();
      this.pushAudit(state, actor, role, action, entityType, entityRef, summary, ipAddress);
      this.writeStateAtomic(state);
    });
  }

  public listInquiries(state = this.readState()): CcInquiryRecord[] {
    const rawList = this.repository.listInquiries() as Array<StoredInquiryRecord & { budget?: string }>;
    return rawList.map((raw) => {
      const meta = state.inquiryMeta[raw.referenceId];
      return {
        id: raw.referenceId,
        referenceId: raw.referenceId,
        fullName: raw.fullName,
        email: raw.email,
        phone: raw.phone || '',
        companyName: raw.companyName || '',
        serviceRequired: raw.serviceRequired || 'Custom Software Development',
        budget: meta?.budget || raw.budget || '',
        projectDescription: raw.projectDescription || '',
        status: meta?.status || 'new',
        priority: meta?.priority || 'normal',
        isArchived: Boolean(meta?.isArchived),
        notes: meta?.notes || [],
        submittedAt: raw.submittedAt,
        updatedAt: meta?.updatedAt || raw.submittedAt,
      };
    });
  }

  public listCareers(state = this.readState()): CcCareerRecord[] {
    const rawList = this.repository.listCareers() as Array<
      StoredCareerRecord & { skills?: string; experienceYears?: string; githubUrl?: string; linkedinUrl?: string }
    >;
    return rawList.map((raw) => {
      const meta = state.careerMeta[raw.referenceId];
      return {
        id: raw.referenceId,
        referenceId: raw.referenceId,
        fullName: raw.fullName,
        email: raw.email,
        phone: raw.phone || '',
        track: raw.track || 'Full-Stack Software Engineer',
        skills: meta?.skills ?? raw.skills ?? '',
        experienceYears: meta?.experienceYears ?? raw.experienceYears ?? '',
        portfolioUrl: raw.portfolioUrl || '',
        githubUrl: meta?.githubUrl ?? raw.githubUrl ?? '',
        linkedinUrl: meta?.linkedinUrl ?? raw.linkedinUrl ?? '',
        resumeSummary: raw.resumeSummary || '',
        status: meta?.status || 'new',
        interviewDate: meta?.interviewDate || '',
        isArchived: Boolean(meta?.isArchived),
        notes: meta?.notes || [],
        submittedAt: raw.submittedAt,
        updatedAt: meta?.updatedAt || raw.submittedAt,
      };
    });
  }

  public listRequests(state = this.readState()): Array<
    ProjectRequestRecord & { meta: CcRequestMeta }
  > {
    const raw = this.repository.listDeveloperRequests();
    return raw.map((rec) => {
      const meta: CcRequestMeta = state.requestMeta[rec.referenceId] || {
        assignedTo: 'Vamsi Krishna',
        priority: 'normal',
        isArchived: false,
        notes: [],
        updatedAt: rec.updatedAt,
      };
      return { ...rec, meta };
    });
  }

  public buildNotifications(state = this.readState()): CcNotification[] {
    const readSet = new Set(state.readNotificationIds);
    const items: CcNotification[] = [];

    for (const inq of this.listInquiries(state)) {
      if (!inq.isArchived && inq.status === 'new') {
        const id = `notif-inq-${inq.referenceId}`;
        items.push({
          id,
          type: 'inquiry',
          title: `New Contact Inquiry · ${inq.referenceId}`,
          message: `${inq.fullName} requested ${inq.serviceRequired}`,
          entityRef: inq.referenceId,
          isRead: readSet.has(id),
          createdAt: inq.submittedAt,
        });
      }
    }

    for (const req of this.listRequests(state)) {
      if (!req.meta.isArchived && (req.status === 'submitted' || req.status === 'reviewing')) {
        const id = `notif-req-${req.referenceId}`;
        items.push({
          id,
          type: 'project_request',
          title: `Project Request Awaiting Triage · ${req.referenceId}`,
          message: `${req.draft.clientName} (${req.draft.recommendedPlatform})`,
          entityRef: req.referenceId,
          isRead: readSet.has(id),
          createdAt: req.updatedAt,
        });
      }
    }

    for (const car of this.listCareers(state)) {
      if (!car.isArchived && car.status === 'new') {
        const id = `notif-car-${car.referenceId}`;
        items.push({
          id,
          type: 'career',
          title: `New Candidate · ${car.referenceId}`,
          message: `${car.fullName} applied for ${car.track}`,
          entityRef: car.referenceId,
          isRead: readSet.has(id),
          createdAt: car.submittedAt,
        });
      }
    }

    for (const ap of state.activeProjects) {
      if (!ap.isArchived && ap.status === 'delayed') {
        const id = `notif-ap-${ap.id}`;
        items.push({
          id,
          type: 'active_project',
          title: `Active Project Delayed · ${ap.projectCode}`,
          message: ap.delayReason || ap.title,
          entityRef: ap.id,
          isRead: readSet.has(id),
          createdAt: ap.updatedAt,
        });
      }
    }

    return items.sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1)).slice(0, 30);
  }

  public getOverview(range: OverviewRange = '30d') {
    const state = this.readState();
    const inquiries = this.listInquiries(state);
    const requests = this.listRequests(state);
    const careers = this.listCareers(state);
    const socialLinks = this.repository.getSocialLinks();
    const notifications = this.buildNotifications(state);

    const activeInq = inquiries.filter((i) => !i.isArchived);
    const activeReq = requests.filter((r) => !r.meta.isArchived);
    const activeCar = careers.filter((c) => !c.isArchived);
    const activeProjects = state.activeProjects.filter((p) => !p.isArchived);

    const rangedInq = activeInq.filter((i) => isWithinRange(i.submittedAt, range));
    const rangedReq = activeReq.filter((r) => isWithinRange(r.createdAt, range));
    const rangedCar = activeCar.filter((c) => isWithinRange(c.submittedAt, range));

    // 14-day bar trend
    const trendDays: Array<{ date: string; label: string; count: number }> = [];
    const now = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86_400_000);
      const isoDay = d.toISOString().slice(0, 10);
      const count =
        activeInq.filter((x) => x.submittedAt.slice(0, 10) === isoDay).length +
        activeReq.filter((x) => x.createdAt.slice(0, 10) === isoDay).length +
        activeCar.filter((x) => x.submittedAt.slice(0, 10) === isoDay).length;
      trendDays.push({
        date: isoDay,
        label: d.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' }),
        count,
      });
    }

    const requestStatuses = ['submitted', 'reviewing', 'questions_sent', 'accepted', 'declined'] as const;
    const requestBreakdown = requestStatuses.map((st) => ({
      status: st,
      count: activeReq.filter((r) => r.status === st).length,
    }));

    const careerStatuses = [
      'new',
      'in_review',
      'shortlisted',
      'interview_scheduled',
      'interview_completed',
      'hired',
      'rejected',
    ] as const;
    const recruitmentBreakdown = careerStatuses.map((st) => ({
      status: st,
      count: activeCar.filter((c) => c.status === st).length,
    }));

    const pendingInquiries = activeInq.filter((i) => i.status === 'new').length;
    const pendingRequests = activeReq.filter((r) => r.status === 'submitted' || r.status === 'reviewing').length;
    const newCareers = activeCar.filter((c) => c.status === 'new').length;

    return {
      range,
      kpis: {
        totalInquiries: rangedInq.length,
        newInquiries: pendingInquiries,
        totalRequests: rangedReq.length,
        awaitingTriage: pendingRequests,
        activeProjects: activeProjects.length,
        inDevelopmentProjects: activeProjects.filter((p) => p.status === 'in_development').length,
        totalCareers: rangedCar.length,
        newCareers,
        publishedPortfolio: state.portfolio.filter((p) => p.status === 'published').length,
        openPositions: state.positions.filter((p) => p.status === 'open').length,
        unreadNotifications: notifications.filter((n) => !n.isRead).length,
        activeSocials: socialLinks.filter((s) => s.enabled).length,
      },
      actionQueue: [
        {
          id: 'aq-inq',
          title: 'Unreviewed Contact Inquiries',
          count: pendingInquiries,
          targetView: 'inquiries',
          severity: pendingInquiries > 0 ? 'amber' : 'green',
        },
        {
          id: 'aq-req',
          title: 'Talksy AI Project Briefs Awaiting Triage',
          count: pendingRequests,
          targetView: 'requests',
          severity: pendingRequests > 0 ? 'blue' : 'green',
        },
        {
          id: 'aq-car',
          title: 'New Career Applications',
          count: newCareers,
          targetView: 'careers',
          severity: newCareers > 0 ? 'indigo' : 'green',
        },
        {
          id: 'aq-del',
          title: 'Delayed Active Projects',
          count: activeProjects.filter((p) => p.status === 'delayed').length,
          targetView: 'active_projects',
          severity: activeProjects.some((p) => p.status === 'delayed') ? 'red' : 'green',
        },
      ],
      trendDays,
      requestBreakdown,
      recruitmentBreakdown,
      recentInquiries: activeInq.slice(0, 5),
      recentRequests: activeReq.slice(0, 5),
      recentAudit: state.auditLogs.slice(0, 6),
    };
  }

  public getBootstrap(mode: 'password' | 'preview' = 'preview') {
    const state = this.readState();
    const overview = this.getOverview('30d');
    const notifications = this.buildNotifications(state);
    const socialLinks = this.repository.getSocialLinks();
    return {
      overview,
      counts: overview.kpis,
      notifications,
      unreadCount: notifications.filter((n) => !n.isRead).length,
      currentUser: {
        id: state.adminUsers[0]?.id || 'adm-1',
        fullName: state.adminUsers[0]?.fullName || 'RVITians Lead Architect',
        email: state.adminUsers[0]?.email || DEFAULT_COMPANY_EMAIL,
        role: 'super_admin' as const,
        authMode: mode,
      },
      companyInfo: state.companyInfo,
      talksyConfig: state.talksyConfig,
      settings: state.settings,
      socialLinks,
    };
  }

  public globalSearch(query: string) {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const state = this.readState();
    const results: Array<{ type: string; id: string; title: string; subtitle: string; view: string }> = [];

    for (const inq of this.listInquiries(state)) {
      if (
        inq.referenceId.toLowerCase().includes(q) ||
        inq.fullName.toLowerCase().includes(q) ||
        inq.email.toLowerCase().includes(q) ||
        inq.companyName.toLowerCase().includes(q) ||
        inq.serviceRequired.toLowerCase().includes(q)
      ) {
        results.push({
          type: 'Inquiry',
          id: inq.referenceId,
          title: `${inq.referenceId} · ${inq.fullName}`,
          subtitle: `${inq.serviceRequired} · ${inq.status}`,
          view: 'inquiries',
        });
      }
    }

    for (const req of this.listRequests(state)) {
      if (
        req.referenceId.toLowerCase().includes(q) ||
        req.draft.clientName.toLowerCase().includes(q) ||
        req.draft.organization.toLowerCase().includes(q) ||
        req.draft.recommendedService.toLowerCase().includes(q)
      ) {
        results.push({
          type: 'Request',
          id: req.referenceId,
          title: `${req.referenceId} · ${req.draft.clientName}`,
          subtitle: `${req.draft.recommendedPlatform} · ${req.status}`,
          view: 'requests',
        });
      }
    }

    for (const ap of state.activeProjects) {
      if (
        ap.projectCode.toLowerCase().includes(q) ||
        ap.title.toLowerCase().includes(q) ||
        ap.clientName.toLowerCase().includes(q)
      ) {
        results.push({
          type: 'Project',
          id: ap.id,
          title: `${ap.projectCode} · ${ap.title}`,
          subtitle: `${ap.clientName} · ${ap.progressPercent}%`,
          view: 'active_projects',
        });
      }
    }

    for (const car of this.listCareers(state)) {
      if (
        car.referenceId.toLowerCase().includes(q) ||
        car.fullName.toLowerCase().includes(q) ||
        car.track.toLowerCase().includes(q)
      ) {
        results.push({
          type: 'Candidate',
          id: car.referenceId,
          title: `${car.referenceId} · ${car.fullName}`,
          subtitle: `${car.track} · ${car.status}`,
          view: 'careers',
        });
      }
    }

    for (const pf of state.portfolio) {
      if (pf.name.toLowerCase().includes(q) || pf.categoryLabel.toLowerCase().includes(q)) {
        results.push({
          type: 'Portfolio',
          id: pf.id,
          title: pf.name,
          subtitle: `${pf.filterGroup} · ${pf.status}`,
          view: 'portfolio',
        });
      }
    }

    for (const sv of state.services) {
      if (sv.title.toLowerCase().includes(q) || sv.tagline.toLowerCase().includes(q)) {
        results.push({
          type: 'Service',
          id: sv.id,
          title: sv.title,
          subtitle: `${sv.number} · ${sv.status}`,
          view: 'services',
        });
      }
    }

    return results.slice(0, 14);
  }

  public markNotificationsRead(params: { id?: string; all?: boolean }): Promise<CcNotification[]> {
    return this.enqueue(() => {
      const state = this.readState();
      if (params.all) {
        const allIds = this.buildNotifications(state).map((n) => n.id);
        state.readNotificationIds = Array.from(new Set([...state.readNotificationIds, ...allIds]));
      } else if (params.id) {
        state.readNotificationIds = Array.from(new Set([...state.readNotificationIds, params.id]));
      }
      this.writeStateAtomic(state);
      return this.buildNotifications(state);
    });
  }

  public queryInquiries(params: InquiryFilterParams) {
    const state = this.readState();
    const all = this.listInquiries(state);
    return filterAndPaginateInquiries(all, params);
  }

  public updateInquiry(
    referenceId: string,
    patch: {
      status?: CcInquiryRecord['status'];
      priority?: CcInquiryRecord['priority'];
      budget?: string;
      isArchived?: boolean;
      noteBody?: string;
      actor?: string;
    },
  ): Promise<{ ok: true; record: CcInquiryRecord } | { ok: false; error: string }> {
    return this.enqueue(() => {
      const state = this.readState();
      const all = this.listInquiries(state);
      const current = all.find((i) => i.referenceId === referenceId);
      if (!current) return { ok: false as const, error: 'Inquiry not found.' };

      const notes = [...current.notes];
      if (patch.noteBody && patch.noteBody.trim()) {
        notes.unshift({
          id: crypto.randomUUID(),
          authorName: sanitizeText(patch.actor, 80) || 'Admin',
          body: sanitizeText(patch.noteBody, 2000),
          createdAt: nowIso(),
        });
      }

      const nextUpdated = nowIso();
      state.inquiryMeta[referenceId] = {
        budget: patch.budget !== undefined ? sanitizeText(patch.budget, 100) : current.budget,
        status: patch.status || current.status,
        priority: patch.priority || current.priority,
        isArchived: patch.isArchived !== undefined ? Boolean(patch.isArchived) : current.isArchived,
        notes,
        updatedAt: nextUpdated,
      };

      this.pushAudit(
        state,
        patch.actor || 'Admin',
        'super_admin',
        'INQUIRY_UPDATE',
        'inquiry',
        referenceId,
        `Updated inquiry ${referenceId} (status=${state.inquiryMeta[referenceId].status}, priority=${state.inquiryMeta[referenceId].priority})`,
      );
      this.writeStateAtomic(state);

      return {
        ok: true as const,
        record: this.listInquiries(state).find((i) => i.referenceId === referenceId)!,
      };
    });
  }

  public async convertInquiryToRequest(
    referenceId: string,
    actor = 'Admin',
  ): Promise<{ ok: true; request: ProjectRequestRecord } | { ok: false; error: string }> {
    const state = this.readState();
    const inquiry = this.listInquiries(state).find((i) => i.referenceId === referenceId);
    if (!inquiry) return { ok: false, error: 'Inquiry not found.' };

    const outcome = await this.repository.submitProjectRequest({
      clientName: inquiry.fullName,
      organization: inquiry.companyName || 'Direct Inquiry Client',
      email: inquiry.email,
      phone: inquiry.phone || '0000000000',
      projectTitle: `${inquiry.serviceRequired} Engagement`,
      projectType: inquiry.serviceRequired,
      projectGoal:
        inquiry.projectDescription.length >= 20
          ? inquiry.projectDescription
          : `${inquiry.serviceRequired}: ${inquiry.projectDescription} (converted from ${referenceId})`,
      recommendedService: inquiry.serviceRequired,
      recommendedPlatform: 'RVITians OpsSuite',
      budgetRange: inquiry.budget || 'To be scoped',
      features: [inquiry.serviceRequired],
    });

    if (!outcome.ok) {
      return { ok: false, error: outcome.error };
    }

    await this.enqueue(() => {
      const nextState = this.readState();
      nextState.inquiryMeta[referenceId] = {
        budget: inquiry.budget,
        status: 'in_proposal',
        priority: inquiry.priority,
        isArchived: inquiry.isArchived,
        notes: [
          {
            id: crypto.randomUUID(),
            authorName: actor,
            body: `Converted to scoped Project Request ${outcome.record.referenceId}.`,
            createdAt: nowIso(),
          },
          ...inquiry.notes,
        ],
        updatedAt: nowIso(),
      };
      this.pushAudit(
        nextState,
        actor,
        'super_admin',
        'INQUIRY_CONVERT_REQUEST',
        'inquiry',
        referenceId,
        `Converted inquiry ${referenceId} to Project Request ${outcome.record.referenceId}.`,
      );
      this.writeStateAtomic(nextState);
    });

    return { ok: true, request: outcome.record };
  }

  public deleteInquiry(referenceId: string, hard = false, actor = 'Admin'): Promise<boolean> {
    return this.enqueue(() => {
      const state = this.readState();
      const exists = this.listInquiries(state).find((i) => i.referenceId === referenceId);
      if (!exists) return false;
      if (hard) {
        const raw = this.readRawJsonArray<StoredInquiryRecord>(this.inquiriesFile).filter(
          (i) => i.referenceId !== referenceId,
        );
        this.writeRawJsonArray(this.inquiriesFile, raw);
        delete state.inquiryMeta[referenceId];
        this.pushAudit(state, actor, 'super_admin', 'INQUIRY_DELETE', 'inquiry', referenceId, `Deleted inquiry ${referenceId}.`);
      } else {
        state.inquiryMeta[referenceId] = {
          budget: exists.budget,
          status: exists.status,
          priority: exists.priority,
          isArchived: true,
          notes: exists.notes,
          updatedAt: nowIso(),
        };
        this.pushAudit(state, actor, 'super_admin', 'INQUIRY_ARCHIVE', 'inquiry', referenceId, `Archived inquiry ${referenceId}.`);
      }
      this.writeStateAtomic(state);
      return true;
    });
  }

  public updateRequestMeta(
    referenceId: string,
    patch: {
      assignedTo?: string;
      priority?: CcRequestMeta['priority'];
      isArchived?: boolean;
      noteBody?: string;
      actor?: string;
    },
  ): Promise<CcRequestMeta> {
    return this.enqueue(() => {
      const state = this.readState();
      const cur: CcRequestMeta = state.requestMeta[referenceId] || {
        assignedTo: 'Vamsi Krishna',
        priority: 'normal',
        isArchived: false,
        notes: [],
        updatedAt: nowIso(),
      };
      const notes = [...cur.notes];
      if (patch.noteBody && patch.noteBody.trim()) {
        notes.unshift({
          id: crypto.randomUUID(),
          authorName: sanitizeText(patch.actor, 80) || 'Admin',
          body: sanitizeText(patch.noteBody, 2000),
          createdAt: nowIso(),
        });
      }
      const next: CcRequestMeta = {
        assignedTo: patch.assignedTo !== undefined ? sanitizeText(patch.assignedTo, 100) : cur.assignedTo,
        priority: patch.priority || cur.priority,
        isArchived: patch.isArchived !== undefined ? Boolean(patch.isArchived) : cur.isArchived,
        notes,
        updatedAt: nowIso(),
      };
      state.requestMeta[referenceId] = next;
      this.pushAudit(
        state,
        patch.actor || 'Admin',
        'super_admin',
        'REQUEST_META_UPDATE',
        'project_request',
        referenceId,
        `Updated request ${referenceId} metadata`,
      );
      this.writeStateAtomic(state);
      return next;
    });
  }

  public listActiveProjects(includeArchived = false): CcActiveProject[] {
    const state = this.readState();
    return state.activeProjects.filter((p) => (includeArchived ? true : !p.isArchived));
  }

  public createActiveProject(input: {
    title: string;
    clientName: string;
    organization?: string;
    sourceRequestRef?: string;
    assignedTeam?: string;
    leadDeveloper?: string;
    budget?: string;
    startDate?: string;
    targetDate?: string;
    actor?: string;
  }): Promise<CcActiveProject> {
    return this.enqueue(() => {
      const state = this.readState();
      const seq = String(state.activeProjects.length + 1).padStart(3, '0');
      const projectCode = `PRJ-${new Date().getFullYear()}-${seq}`;
      const ts = nowIso();
      const defaultMilestones: CcMilestone[] = [
        {
          id: crypto.randomUUID(),
          title: 'Discovery & Architecture Blueprint',
          status: 'in_progress',
          dueDate: input.targetDate || ts.slice(0, 10),
          notes: 'Initial technical discovery milestone.',
        },
        {
          id: crypto.randomUUID(),
          title: 'Core Engineering & Database Build',
          status: 'pending',
          dueDate: '',
          notes: '',
        },
        {
          id: crypto.randomUUID(),
          title: 'QA Verification & Production Launch',
          status: 'pending',
          dueDate: '',
          notes: '',
        },
      ];
      const project: CcActiveProject = {
        id: `ap-${crypto.randomBytes(4).toString('hex')}`,
        projectCode,
        sourceRequestRef: sanitizeText(input.sourceRequestRef, 40),
        title: sanitizeText(input.title, 180) || 'Custom Software Engagement',
        clientName: sanitizeText(input.clientName, 140) || 'Client',
        organization: sanitizeText(input.organization, 140),
        assignedTeam: sanitizeText(input.assignedTeam, 100) || 'Core Engineering Pod',
        leadDeveloper: sanitizeText(input.leadDeveloper, 100) || 'Vamsi Krishna',
        status: 'planning',
        delayReason: '',
        progressPercent: calculateMilestoneProgress(defaultMilestones),
        budget: sanitizeText(input.budget, 80) || 'Milestone Scoped',
        startDate: sanitizeText(input.startDate, 20) || ts.slice(0, 10),
        targetDate: sanitizeText(input.targetDate, 20) || '',
        isArchived: false,
        milestones: defaultMilestones,
        updates: [
          {
            id: crypto.randomUUID(),
            updateText: input.sourceRequestRef
              ? `Promoted from scoped brief ${input.sourceRequestRef} into Active Delivery.`
              : `Project ${projectCode} created in Command Center.`,
            updateType: 'general',
            authorName: sanitizeText(input.actor, 80) || 'Admin',
            isClientVisible: true,
            createdAt: ts,
          },
        ],
        files: [],
        updatedAt: ts,
      };
      state.activeProjects = [project, ...state.activeProjects];
      this.pushAudit(
        state,
        input.actor || 'Admin',
        'super_admin',
        'PROJECT_CREATE',
        'active_project',
        projectCode,
        `Created active project ${projectCode} (${project.title})`,
      );
      this.writeStateAtomic(state);
      return project;
    });
  }

  public updateActiveProject(
    id: string,
    patch: {
      title?: string;
      assignedTeam?: string;
      leadDeveloper?: string;
      status?: CcActiveProject['status'];
      delayReason?: string;
      budget?: string;
      targetDate?: string;
      isArchived?: boolean;
      toggleMilestoneId?: string;
      addMilestone?: { title: string; dueDate?: string; notes?: string };
      deleteMilestoneId?: string;
      addUpdate?: { updateText: string; updateType?: CcProjectUpdate['updateType']; isClientVisible?: boolean };
      addFile?: { name: string; sizeLabel?: string; isConfidential?: boolean };
      toggleFileConfidentialId?: string;
      actor?: string;
    },
  ): Promise<{ ok: true; project: CcActiveProject } | { ok: false; error: string }> {
    return this.enqueue(() => {
      const state = this.readState();
      const idx = state.activeProjects.findIndex((p) => p.id === id);
      if (idx === -1) return { ok: false as const, error: 'Active project not found.' };

      const cur = state.activeProjects[idx];
      let milestones = [...cur.milestones];
      let updates = [...cur.updates];
      let files = [...cur.files];
      const ts = nowIso();

      if (patch.toggleMilestoneId) {
        const order: Array<CcMilestone['status']> = ['pending', 'in_progress', 'completed'];
        milestones = milestones.map((m) => {
          if (m.id !== patch.toggleMilestoneId) return m;
          const nextIdx = (order.indexOf(m.status) + 1) % order.length;
          return { ...m, status: order[nextIdx] };
        });
      }
      if (patch.addMilestone && patch.addMilestone.title.trim()) {
        milestones.push({
          id: crypto.randomUUID(),
          title: sanitizeText(patch.addMilestone.title, 180),
          status: 'pending',
          dueDate: sanitizeText(patch.addMilestone.dueDate, 20),
          notes: sanitizeText(patch.addMilestone.notes, 400),
        });
      }
      if (patch.deleteMilestoneId) {
        milestones = milestones.filter((m) => m.id !== patch.deleteMilestoneId);
      }
      if (patch.addUpdate && patch.addUpdate.updateText.trim()) {
        const entry: CcProjectUpdate = {
          id: crypto.randomUUID(),
          updateText: sanitizeText(patch.addUpdate.updateText, 1200),
          updateType: patch.addUpdate.updateType || 'general',
          authorName: sanitizeText(patch.actor, 80) || 'Admin',
          isClientVisible: Boolean(patch.addUpdate.isClientVisible),
          createdAt: ts,
        };
        updates = [entry, ...updates];
      }
      if (patch.addFile && patch.addFile.name.trim()) {
        const f: CcProjectFile = {
          id: crypto.randomUUID(),
          name: sanitizeText(patch.addFile.name, 160),
          sizeLabel: sanitizeText(patch.addFile.sizeLabel, 40) || 'Document',
          uploadedBy: sanitizeText(patch.actor, 80) || 'Admin',
          isConfidential: Boolean(patch.addFile.isConfidential),
          createdAt: ts,
        };
        files = [f, ...files];
      }
      if (patch.toggleFileConfidentialId) {
        files = files.map((f) =>
          f.id === patch.toggleFileConfidentialId ? { ...f, isConfidential: !f.isConfidential } : f,
        );
      }

      const nextStatus = patch.status || cur.status;
      const updated: CcActiveProject = {
        ...cur,
        title: patch.title !== undefined ? sanitizeText(patch.title, 180) : cur.title,
        assignedTeam: patch.assignedTeam !== undefined ? sanitizeText(patch.assignedTeam, 100) : cur.assignedTeam,
        leadDeveloper: patch.leadDeveloper !== undefined ? sanitizeText(patch.leadDeveloper, 100) : cur.leadDeveloper,
        status: nextStatus,
        delayReason:
          patch.delayReason !== undefined
            ? sanitizeText(patch.delayReason, 400)
            : nextStatus !== 'delayed'
              ? ''
              : cur.delayReason,
        budget: patch.budget !== undefined ? sanitizeText(patch.budget, 80) : cur.budget,
        targetDate: patch.targetDate !== undefined ? sanitizeText(patch.targetDate, 20) : cur.targetDate,
        isArchived: patch.isArchived !== undefined ? Boolean(patch.isArchived) : cur.isArchived,
        milestones,
        updates,
        files,
        progressPercent: calculateMilestoneProgress(milestones),
        updatedAt: ts,
      };
      state.activeProjects[idx] = updated;
      this.pushAudit(
        state,
        patch.actor || 'Admin',
        'super_admin',
        'PROJECT_UPDATE',
        'active_project',
        updated.projectCode,
        `Updated project ${updated.projectCode} (${updated.status}, ${updated.progressPercent}%)`,
      );
      this.writeStateAtomic(state);
      return { ok: true as const, project: updated };
    });
  }

  public getClientsDirectory(query = '') {
    const state = this.readState();
    return buildClientsDirectory(
      this.listInquiries(state),
      this.listRequests(state),
      state.activeProjects,
      query,
    );
  }

  public updateCareer(
    referenceId: string,
    patch: {
      status?: CcCareerRecord['status'];
      interviewDate?: string;
      skills?: string;
      experienceYears?: string;
      isArchived?: boolean;
      noteBody?: string;
      actor?: string;
    },
  ): Promise<{ ok: true; record: CcCareerRecord } | { ok: false; error: string }> {
    return this.enqueue(() => {
      const state = this.readState();
      const cur = this.listCareers(state).find((c) => c.referenceId === referenceId);
      if (!cur) return { ok: false as const, error: 'Candidate application not found.' };

      const notes = [...cur.notes];
      if (patch.noteBody && patch.noteBody.trim()) {
        notes.unshift({
          id: crypto.randomUUID(),
          authorName: sanitizeText(patch.actor, 80) || 'Admin',
          body: sanitizeText(patch.noteBody, 2000),
          createdAt: nowIso(),
        });
      }

      state.careerMeta[referenceId] = {
        skills: patch.skills !== undefined ? sanitizeText(patch.skills, 300) : cur.skills,
        experienceYears:
          patch.experienceYears !== undefined ? sanitizeText(patch.experienceYears, 40) : cur.experienceYears,
        githubUrl: cur.githubUrl,
        linkedinUrl: cur.linkedinUrl,
        status: patch.status || cur.status,
        interviewDate: patch.interviewDate !== undefined ? sanitizeText(patch.interviewDate, 40) : cur.interviewDate,
        isArchived: patch.isArchived !== undefined ? Boolean(patch.isArchived) : cur.isArchived,
        notes,
        updatedAt: nowIso(),
      };
      this.pushAudit(
        state,
        patch.actor || 'Admin',
        'super_admin',
        'CAREER_UPDATE',
        'career',
        referenceId,
        `Updated candidate ${referenceId} (${state.careerMeta[referenceId].status})`,
      );
      this.writeStateAtomic(state);
      return { ok: true as const, record: this.listCareers(state).find((c) => c.referenceId === referenceId)! };
    });
  }

  public deleteCareer(referenceId: string, hard = false, actor = 'Admin'): Promise<boolean> {
    return this.enqueue(() => {
      const state = this.readState();
      const cur = this.listCareers(state).find((c) => c.referenceId === referenceId);
      if (!cur) return false;
      if (hard) {
        const raw = this.readRawJsonArray<StoredCareerRecord>(this.careersFile).filter(
          (c) => c.referenceId !== referenceId,
        );
        this.writeRawJsonArray(this.careersFile, raw);
        delete state.careerMeta[referenceId];
        this.pushAudit(state, actor, 'super_admin', 'CAREER_DELETE', 'career', referenceId, `Deleted candidate ${referenceId}.`);
      } else {
        state.careerMeta[referenceId] = {
          skills: cur.skills,
          experienceYears: cur.experienceYears,
          githubUrl: cur.githubUrl,
          linkedinUrl: cur.linkedinUrl,
          status: cur.status,
          interviewDate: cur.interviewDate,
          isArchived: true,
          notes: cur.notes,
          updatedAt: nowIso(),
        };
        this.pushAudit(state, actor, 'super_admin', 'CAREER_ARCHIVE', 'career', referenceId, `Archived candidate ${referenceId}.`);
      }
      this.writeStateAtomic(state);
      return true;
    });
  }

  // --- Positions CMS ---
  public listPositions(): CcPosition[] {
    return this.readState().positions;
  }

  public upsertPosition(input: Partial<CcPosition> & { title: string; actor?: string }): Promise<CcPosition> {
    return this.enqueue(() => {
      const state = this.readState();
      const ts = nowIso();
      if (input.id) {
        const idx = state.positions.findIndex((p) => p.id === input.id);
        if (idx !== -1) {
          const updated: CcPosition = {
            ...state.positions[idx],
            title: sanitizeText(input.title, 140),
            department: sanitizeText(input.department, 80) || state.positions[idx].department,
            arrangement: sanitizeText(input.arrangement, 100) || state.positions[idx].arrangement,
            location: sanitizeText(input.location, 100) || state.positions[idx].location,
            summary: sanitizeText(input.summary, 800) || state.positions[idx].summary,
            skills: Array.isArray(input.skills) ? input.skills.map((s) => sanitizeText(s, 60)).filter(Boolean) : state.positions[idx].skills,
            status: input.status || state.positions[idx].status,
            updatedAt: ts,
          };
          state.positions[idx] = updated;
          this.pushAudit(state, input.actor || 'Admin', 'super_admin', 'POSITION_UPDATE', 'position', updated.id, `Updated position ${updated.title}`);
          this.writeStateAtomic(state);
          return updated;
        }
      }
      const created: CcPosition = {
        id: `pos-${crypto.randomBytes(4).toString('hex')}`,
        title: sanitizeText(input.title, 140),
        department: sanitizeText(input.department, 80) || 'Engineering',
        arrangement: sanitizeText(input.arrangement, 100) || 'Full-time · Hybrid / Remote',
        location: sanitizeText(input.location, 100) || 'Chebrolu / Remote',
        summary: sanitizeText(input.summary, 800) || 'Engineering role at RVITians.',
        skills: Array.isArray(input.skills) ? input.skills.map((s) => sanitizeText(s, 60)).filter(Boolean) : [],
        responsibilities: Array.isArray(input.responsibilities) ? input.responsibilities : [],
        status: input.status || 'open',
        updatedAt: ts,
      };
      state.positions = [created, ...state.positions];
      this.pushAudit(state, input.actor || 'Admin', 'super_admin', 'POSITION_CREATE', 'position', created.id, `Opened position ${created.title}`);
      this.writeStateAtomic(state);
      return created;
    });
  }

  public deletePosition(id: string, actor = 'Admin'): Promise<boolean> {
    return this.enqueue(() => {
      const state = this.readState();
      const next = state.positions.filter((p) => p.id !== id);
      if (next.length === state.positions.length) return false;
      state.positions = next;
      this.pushAudit(state, actor, 'super_admin', 'POSITION_DELETE', 'position', id, `Removed position ${id}`);
      this.writeStateAtomic(state);
      return true;
    });
  }

  // --- Portfolio CMS ---
  public listPortfolio(): CcPortfolioItem[] {
    return this.readState().portfolio.sort((a, b) => a.displayOrder - b.displayOrder);
  }

  public listPublicPortfolio(): Array<{
    id: string;
    slug: string;
    name: string;
    classification: string;
    categoryLabel: string;
    filterGroup: string;
    summary: string;
    problemContext: string;
    technicalImplementation: string;
    features: string[];
    stack: string[];
    teamMembers: string[];
    liveUrl: string;
    githubUrl: string;
  }> {
    return this.readState()
      .portfolio
      .filter((p) => p.status === 'published')
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        classification: p.classification || 'Featured Build',
        categoryLabel: p.categoryLabel,
        filterGroup: p.filterGroup,
        summary: p.summary,
        problemContext: p.problemContext,
        technicalImplementation: p.technicalImplementation,
        features: Array.isArray(p.features) ? p.features : [],
        stack: Array.isArray(p.stack) ? p.stack : [],
        teamMembers: Array.isArray(p.teamMembers) ? p.teamMembers : [],
        liveUrl: p.liveUrl && isValidHttpUrl(p.liveUrl) ? p.liveUrl.trim() : '',
        githubUrl: p.githubUrl && isValidHttpUrl(p.githubUrl) ? p.githubUrl.trim() : '',
      }));
  }

  public upsertPortfolio(input: Partial<CcPortfolioItem> & { name: string; actor?: string }): Promise<CcPortfolioItem> {
    return this.enqueue(() => {
      const state = this.readState();
      const ts = nowIso();
      const cleanUrl = (raw?: string): string => {
        const trimmed = sanitizeText(raw, 300);
        return trimmed && isValidHttpUrl(trimmed) ? trimmed : '';
      };
      const slug = sanitizeText(input.slug || input.name, 80)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || `project-${Date.now()}`;
      if (input.id) {
        const idx = state.portfolio.findIndex((p) => p.id === input.id);
        if (idx !== -1) {
          const cur = state.portfolio[idx];
          const updated: CcPortfolioItem = {
            ...cur,
            slug,
            name: sanitizeText(input.name, 140),
            classification: sanitizeText(input.classification, 80) || cur.classification,
            categoryLabel: sanitizeText(input.categoryLabel, 140) || cur.categoryLabel,
            filterGroup: sanitizeText(input.filterGroup, 80) || cur.filterGroup,
            summary: sanitizeText(input.summary, 1000) || cur.summary,
            problemContext:
              input.problemContext !== undefined
                ? sanitizeText(input.problemContext, 1000)
                : cur.problemContext,
            technicalImplementation:
              input.technicalImplementation !== undefined
                ? sanitizeText(input.technicalImplementation, 1000)
                : cur.technicalImplementation,
            features: Array.isArray(input.features)
              ? input.features.map((f) => sanitizeText(f, 120)).filter(Boolean)
              : cur.features,
            stack: Array.isArray(input.stack) ? input.stack.map((s) => sanitizeText(s, 60)).filter(Boolean) : cur.stack,
            teamMembers: Array.isArray(input.teamMembers)
              ? input.teamMembers.map((m) => sanitizeText(m, 100)).filter(Boolean)
              : cur.teamMembers,
            githubUrl: input.githubUrl !== undefined ? cleanUrl(input.githubUrl) : cur.githubUrl,
            liveUrl: input.liveUrl !== undefined ? cleanUrl(input.liveUrl) : cur.liveUrl,
            seoTitle: sanitizeText(input.seoTitle, 160) || cur.seoTitle,
            seoDescription: sanitizeText(input.seoDescription, 240) || cur.seoDescription,
            displayOrder: Number(input.displayOrder || cur.displayOrder),
            status: input.status || cur.status,
            updatedAt: ts,
          };
          state.portfolio[idx] = updated;
          this.pushAudit(state, input.actor || 'Admin', 'super_admin', 'PORTFOLIO_UPDATE', 'portfolio', updated.slug, `Updated portfolio ${updated.name} (${updated.status})`);
          this.writeStateAtomic(state);
          return updated;
        }
      }
      const created: CcPortfolioItem = {
        id: `pf-${crypto.randomBytes(4).toString('hex')}`,
        slug,
        name: sanitizeText(input.name, 140),
        classification: sanitizeText(input.classification, 80) || 'Delivered Real Project',
        categoryLabel: sanitizeText(input.categoryLabel, 140) || 'Custom Software Project',
        filterGroup: sanitizeText(input.filterGroup, 80) || 'Web Applications',
        summary: sanitizeText(input.summary, 1000) || 'Thoughtfully crafted software built around real business goals.',
        problemContext: sanitizeText(input.problemContext, 1000) || '',
        technicalImplementation: sanitizeText(input.technicalImplementation, 1000) || '',
        features: Array.isArray(input.features)
          ? input.features.map((f) => sanitizeText(f, 120)).filter(Boolean)
          : [],
        stack: Array.isArray(input.stack) ? input.stack.map((s) => sanitizeText(s, 60)).filter(Boolean) : ['React', 'TypeScript'],
        teamMembers: Array.isArray(input.teamMembers) && input.teamMembers.length > 0
          ? input.teamMembers.map((m) => sanitizeText(m, 100)).filter(Boolean)
          : ['RVITians Engineering Pod'],
        githubUrl: cleanUrl(input.githubUrl),
        liveUrl: cleanUrl(input.liveUrl),
        seoTitle: sanitizeText(input.seoTitle, 160) || `${sanitizeText(input.name, 100)} | RVITians`,
        seoDescription: sanitizeText(input.seoDescription, 240) || sanitizeText(input.summary, 160),
        displayOrder: Number(input.displayOrder || state.portfolio.length + 1),
        status: input.status || 'published',
        updatedAt: ts,
      };
      state.portfolio = [...state.portfolio, created];
      this.pushAudit(state, input.actor || 'Admin', 'super_admin', 'PORTFOLIO_CREATE', 'portfolio', created.slug, `Created portfolio item ${created.name}`);
      this.writeStateAtomic(state);
      return created;
    });
  }

  public deletePortfolio(id: string, actor = 'Admin'): Promise<boolean> {
    return this.enqueue(() => {
      const state = this.readState();
      const next = state.portfolio.filter((p) => p.id !== id);
      if (next.length === state.portfolio.length) return false;
      state.portfolio = next;
      this.pushAudit(state, actor, 'super_admin', 'PORTFOLIO_DELETE', 'portfolio', id, `Deleted portfolio ${id}`);
      this.writeStateAtomic(state);
      return true;
    });
  }

  // --- Vanguard Core Development Squad CMS ---
  private sanitizeVanguardMember(member: VanguardMemberRecord): VanguardMemberRecord {
    return {
      ...member,
      builtUrl: sanitizeVanguardLinkUrl(member.builtUrl),
      githubUrl: sanitizeVanguardLinkUrl(member.githubUrl),
      linkedinUrl: sanitizeVanguardLinkUrl(member.linkedinUrl),
      portfolioUrl: sanitizeVanguardLinkUrl(member.portfolioUrl),
      avatarUrl: sanitizeVanguardAvatarUrl(member.avatarUrl),
      specialties: Array.isArray(member.specialties) ? member.specialties : [],
    };
  }

  public getPublicVanguardSquad(): VanguardSquadData {
    const vg = this.readState().vanguardSquad;
    return {
      isVisible: Boolean(vg.isVisible),
      eyebrow: vg.eyebrow,
      title: vg.title,
      subtitle: vg.subtitle,
      mentor: {
        ...vg.mentor,
        avatarUrl: sanitizeVanguardAvatarUrl(vg.mentor.avatarUrl),
        ctaUrl: sanitizeVanguardLinkUrl(vg.mentor.ctaUrl),
      },
      highlights: Array.isArray(vg.highlights) ? vg.highlights : [],
      members: (Array.isArray(vg.members) ? vg.members : [])
        .filter((m) => m.status === 'active')
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((m) => this.sanitizeVanguardMember(m)),
      updatedAt: vg.updatedAt,
    };
  }

  public getAdminVanguardSquad(): VanguardSquadData {
    const vg = this.readState().vanguardSquad;
    return {
      ...vg,
      members: [...(Array.isArray(vg.members) ? vg.members : [])]
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((m) => this.sanitizeVanguardMember(m)),
    };
  }

  public updateVanguardConfig(
    patch: Partial<Omit<VanguardSquadData, 'members'>>,
    actor = 'Admin',
  ): Promise<VanguardSquadData> {
    return this.enqueue(() => {
      const state = this.readState();
      const cur = state.vanguardSquad;
      const ts = nowIso();
      const nextMentor = patch.mentor
        ? {
            badge: sanitizeText(patch.mentor.badge, 80) || cur.mentor.badge,
            name: sanitizeText(patch.mentor.name, 120) || cur.mentor.name,
            role: sanitizeText(patch.mentor.role, 160) || cur.mentor.role,
            statement: sanitizeText(patch.mentor.statement, 600) || cur.mentor.statement,
            pledge: sanitizeText(patch.mentor.pledge, 120) || cur.mentor.pledge,
            avatarUrl:
              patch.mentor.avatarUrl !== undefined
                ? sanitizeVanguardAvatarUrl(patch.mentor.avatarUrl)
                : cur.mentor.avatarUrl,
            ctaLabel: sanitizeText(patch.mentor.ctaLabel, 80) || cur.mentor.ctaLabel,
            ctaUrl:
              patch.mentor.ctaUrl !== undefined
                ? sanitizeVanguardLinkUrl(patch.mentor.ctaUrl)
                : cur.mentor.ctaUrl,
          }
        : cur.mentor;

      const nextHighlights: VanguardHighlightItem[] = Array.isArray(patch.highlights)
        ? patch.highlights
            .slice(0, 4)
            .map((h, idx) => {
              const safeIcon = VANGUARD_HIGHLIGHT_ICONS.includes(h.iconKey) ? h.iconKey : 'sparkles';
              return {
                id: sanitizeText(h.id, 60) || `vg-hl-${idx + 1}`,
                iconKey: safeIcon,
                title: sanitizeText(h.title, 120) || `Highlight ${idx + 1}`,
                description: sanitizeText(h.description, 420) || '',
              };
            })
            .filter((h) => Boolean(h.title))
        : cur.highlights;

      state.vanguardSquad = {
        ...cur,
        isVisible: patch.isVisible !== undefined ? Boolean(patch.isVisible) : cur.isVisible,
        eyebrow: patch.eyebrow !== undefined ? sanitizeText(patch.eyebrow, 80) || cur.eyebrow : cur.eyebrow,
        title: patch.title !== undefined ? sanitizeText(patch.title, 140) || cur.title : cur.title,
        subtitle: patch.subtitle !== undefined ? sanitizeText(patch.subtitle, 500) || cur.subtitle : cur.subtitle,
        mentor: nextMentor,
        highlights: nextHighlights.length > 0 ? nextHighlights : cur.highlights,
        updatedAt: ts,
      };

      this.pushAudit(
        state,
        actor,
        'super_admin',
        'VANGUARD_CONFIG_UPDATE',
        'vanguard_squad',
        'VANGUARD-CONFIG',
        `Updated Vanguard Squad showcase settings (${state.vanguardSquad.isVisible ? 'visible' : 'hidden'}).`,
      );
      this.writeStateAtomic(state);
      return this.getAdminVanguardSquad();
    });
  }

  public upsertVanguardMember(
    input: Partial<VanguardMemberRecord> & { name: string; actor?: string },
  ): Promise<VanguardMemberRecord> {
    return this.enqueue(() => {
      const state = this.readState();
      const ts = nowIso();
      const safeIcon: VanguardIconKey =
        input.iconKey && VANGUARD_ICON_KEYS.includes(input.iconKey) ? input.iconKey : 'laptop';
      const safeSpecialties = Array.isArray(input.specialties)
        ? input.specialties
            .map((s) => sanitizeText(s, 50))
            .filter(Boolean)
            .slice(0, 6)
        : undefined;
      const safeStatus: 'active' | 'hidden' = input.status === 'hidden' ? 'hidden' : 'active';

      if (input.id) {
        const idx = state.vanguardSquad.members.findIndex((m) => m.id === input.id);
        if (idx !== -1) {
          const cur = state.vanguardSquad.members[idx];
          const updated: VanguardMemberRecord = {
            ...cur,
            name: sanitizeText(input.name, 100) || cur.name,
            role: input.role !== undefined ? sanitizeText(input.role, 120) || cur.role : cur.role,
            cohort: input.cohort !== undefined ? sanitizeText(input.cohort, 80) : cur.cohort,
            bio: input.bio !== undefined ? sanitizeText(input.bio, 500) : cur.bio,
            specialties: safeSpecialties ?? cur.specialties,
            builtTitle: input.builtTitle !== undefined ? sanitizeText(input.builtTitle, 120) : cur.builtTitle,
            builtUrl: input.builtUrl !== undefined ? sanitizeVanguardLinkUrl(input.builtUrl) : cur.builtUrl,
            githubUrl: input.githubUrl !== undefined ? sanitizeVanguardLinkUrl(input.githubUrl) : cur.githubUrl,
            linkedinUrl: input.linkedinUrl !== undefined ? sanitizeVanguardLinkUrl(input.linkedinUrl) : cur.linkedinUrl,
            portfolioUrl: input.portfolioUrl !== undefined ? sanitizeVanguardLinkUrl(input.portfolioUrl) : cur.portfolioUrl,
            avatarUrl: input.avatarUrl !== undefined ? sanitizeVanguardAvatarUrl(input.avatarUrl) : cur.avatarUrl,
            iconKey: input.iconKey ? safeIcon : cur.iconKey,
            displayOrder:
              input.displayOrder !== undefined && Number.isFinite(Number(input.displayOrder))
                ? Math.max(1, Math.min(999, Math.round(Number(input.displayOrder))))
                : cur.displayOrder,
            isFeatured: input.isFeatured !== undefined ? Boolean(input.isFeatured) : cur.isFeatured,
            status: input.status !== undefined ? safeStatus : cur.status,
            updatedAt: ts,
          };
          state.vanguardSquad.members[idx] = updated;
          state.vanguardSquad.updatedAt = ts;
          this.pushAudit(
            state,
            input.actor || 'Admin',
            'super_admin',
            'VANGUARD_MEMBER_UPDATE',
            'vanguard_member',
            updated.id,
            `Updated Vanguard builder ${updated.name} (${updated.status})`,
          );
          this.writeStateAtomic(state);
          return updated;
        }
      }

      const maxOrder = state.vanguardSquad.members.reduce((max, m) => Math.max(max, m.displayOrder), 0);
      const created: VanguardMemberRecord = {
        id: `vg-${crypto.randomBytes(4).toString('hex')}`,
        name: sanitizeText(input.name, 100),
        role: sanitizeText(input.role, 120) || 'Core Software Engineer',
        cohort: sanitizeText(input.cohort, 80) || 'B.Tech CSE',
        bio: sanitizeText(input.bio, 500) || 'Core RVITians builder crafting calm, reliable production software.',
        specialties: safeSpecialties && safeSpecialties.length > 0 ? safeSpecialties : ['Full-Stack Engineering'],
        builtTitle: sanitizeText(input.builtTitle, 120) || 'RVITians Production Platform',
        builtUrl: sanitizeVanguardLinkUrl(input.builtUrl),
        githubUrl: sanitizeVanguardLinkUrl(input.githubUrl),
        linkedinUrl: sanitizeVanguardLinkUrl(input.linkedinUrl),
        portfolioUrl: sanitizeVanguardLinkUrl(input.portfolioUrl),
        avatarUrl: sanitizeVanguardAvatarUrl(input.avatarUrl),
        iconKey: safeIcon,
        displayOrder:
          input.displayOrder !== undefined && Number.isFinite(Number(input.displayOrder))
            ? Math.max(1, Math.min(999, Math.round(Number(input.displayOrder))))
            : maxOrder + 1,
        isFeatured: input.isFeatured !== undefined ? Boolean(input.isFeatured) : true,
        status: safeStatus,
        updatedAt: ts,
      };
      state.vanguardSquad.members = [...state.vanguardSquad.members, created];
      state.vanguardSquad.updatedAt = ts;
      this.pushAudit(
        state,
        input.actor || 'Admin',
        'super_admin',
        'VANGUARD_MEMBER_CREATE',
        'vanguard_member',
        created.id,
        `Added Vanguard builder ${created.name} (${created.role})`,
      );
      this.writeStateAtomic(state);
      return created;
    });
  }

  public deleteVanguardMember(id: string, actor = 'Admin'): Promise<boolean> {
    return this.enqueue(() => {
      const state = this.readState();
      const target = state.vanguardSquad.members.find((m) => m.id === id);
      if (!target) return false;
      state.vanguardSquad.members = state.vanguardSquad.members.filter((m) => m.id !== id);
      state.vanguardSquad.updatedAt = nowIso();
      this.pushAudit(
        state,
        actor,
        'super_admin',
        'VANGUARD_MEMBER_DELETE',
        'vanguard_member',
        id,
        `Removed Vanguard builder ${target.name}`,
      );
      this.writeStateAtomic(state);
      return true;
    });
  }

  // --- Services CMS ---
  public listServices(): CcServiceItem[] {
    return this.readState().services;
  }

  public upsertService(input: Partial<CcServiceItem> & { title: string; actor?: string }): Promise<CcServiceItem> {
    return this.enqueue(() => {
      const state = this.readState();
      const ts = nowIso();
      if (input.id) {
        const idx = state.services.findIndex((s) => s.id === input.id);
        if (idx !== -1) {
          const cur = state.services[idx];
          const updated: CcServiceItem = {
            ...cur,
            number: sanitizeText(input.number, 8) || cur.number,
            title: sanitizeText(input.title, 140),
            tagline: sanitizeText(input.tagline, 300) || cur.tagline,
            description: sanitizeText(input.description, 1000) || cur.description,
            technologies: Array.isArray(input.technologies) ? input.technologies : cur.technologies,
            ctaLabel: sanitizeText(input.ctaLabel, 60) || cur.ctaLabel,
            ctaRoute: sanitizeText(input.ctaRoute, 80) || cur.ctaRoute,
            isFeatured: input.isFeatured !== undefined ? Boolean(input.isFeatured) : cur.isFeatured,
            status: input.status || cur.status,
            updatedAt: ts,
          };
          state.services[idx] = updated;
          this.pushAudit(state, input.actor || 'Admin', 'super_admin', 'SERVICE_UPDATE', 'service', updated.id, `Updated service ${updated.title}`);
          this.writeStateAtomic(state);
          return updated;
        }
      }
      const num = String(state.services.length + 1).padStart(2, '0');
      const created: CcServiceItem = {
        id: sanitizeText(input.title, 60).toLowerCase().replace(/[^a-z0-9]+/g, '-') || `svc-${Date.now()}`,
        number: num,
        title: sanitizeText(input.title, 140),
        tagline: sanitizeText(input.tagline, 300),
        description: sanitizeText(input.description, 1000),
        capabilities: Array.isArray(input.capabilities) ? input.capabilities : [],
        technologies: Array.isArray(input.technologies) ? input.technologies : ['TypeScript'],
        ctaLabel: sanitizeText(input.ctaLabel, 60) || 'Discuss Architecture',
        ctaRoute: sanitizeText(input.ctaRoute, 80) || '/contact',
        isFeatured: Boolean(input.isFeatured),
        status: input.status || 'published',
        updatedAt: ts,
      };
      state.services = [...state.services, created];
      this.pushAudit(state, input.actor || 'Admin', 'super_admin', 'SERVICE_CREATE', 'service', created.id, `Added service ${created.title}`);
      this.writeStateAtomic(state);
      return created;
    });
  }

  public deleteService(id: string, actor = 'Admin'): Promise<boolean> {
    return this.enqueue(() => {
      const state = this.readState();
      const next = state.services.filter((s) => s.id !== id);
      if (next.length === state.services.length) return false;
      state.services = next;
      this.pushAudit(state, actor, 'super_admin', 'SERVICE_DELETE', 'service', id, `Deleted service ${id}`);
      this.writeStateAtomic(state);
      return true;
    });
  }

  // --- FAQs CMS ---
  public listFaqs(): CcFaqItem[] {
    return this.readState().faqs.sort((a, b) => a.displayOrder - b.displayOrder);
  }

  public upsertFaq(input: Partial<CcFaqItem> & { question: string; actor?: string }): Promise<CcFaqItem> {
    return this.enqueue(() => {
      const state = this.readState();
      const ts = nowIso();
      if (input.id) {
        const idx = state.faqs.findIndex((f) => f.id === input.id);
        if (idx !== -1) {
          const cur = state.faqs[idx];
          const updated: CcFaqItem = {
            ...cur,
            question: sanitizeText(input.question, 300),
            answer: sanitizeText(input.answer, 2000) || cur.answer,
            category: sanitizeText(input.category, 60) || cur.category,
            displayOrder: Number(input.displayOrder || cur.displayOrder),
            isPublished: input.isPublished !== undefined ? Boolean(input.isPublished) : cur.isPublished,
            updatedAt: ts,
          };
          state.faqs[idx] = updated;
          this.pushAudit(state, input.actor || 'Admin', 'super_admin', 'FAQ_UPDATE', 'faq', updated.id, `Updated FAQ ${updated.question.slice(0, 48)}`);
          this.writeStateAtomic(state);
          return updated;
        }
      }
      const created: CcFaqItem = {
        id: `faq-${crypto.randomBytes(4).toString('hex')}`,
        question: sanitizeText(input.question, 300),
        answer: sanitizeText(input.answer, 2000),
        category: sanitizeText(input.category, 60) || 'General',
        displayOrder: Number(input.displayOrder || state.faqs.length + 1),
        isPublished: input.isPublished !== undefined ? Boolean(input.isPublished) : true,
        updatedAt: ts,
      };
      state.faqs = [...state.faqs, created];
      this.pushAudit(state, input.actor || 'Admin', 'super_admin', 'FAQ_CREATE', 'faq', created.id, `Added FAQ ${created.question.slice(0, 48)}`);
      this.writeStateAtomic(state);
      return created;
    });
  }

  public deleteFaq(id: string, actor = 'Admin'): Promise<boolean> {
    return this.enqueue(() => {
      const state = this.readState();
      const next = state.faqs.filter((f) => f.id !== id);
      if (next.length === state.faqs.length) return false;
      state.faqs = next;
      this.pushAudit(state, actor, 'super_admin', 'FAQ_DELETE', 'faq', id, `Deleted FAQ ${id}`);
      this.writeStateAtomic(state);
      return true;
    });
  }

  // --- Company Info ---
  public getCompanyInfo(): CcCompanyInfo {
    return this.readState().companyInfo;
  }

  public updateCompanyInfo(patch: Partial<CcCompanyInfo>, actor = 'Admin'): Promise<CcCompanyInfo> {
    return this.enqueue(() => {
      const state = this.readState();
      const cur = state.companyInfo;
      const updated: CcCompanyInfo = {
        ...cur,
        name: patch.name !== undefined ? sanitizeText(patch.name, 120) : cur.name,
        category: patch.category !== undefined ? sanitizeText(patch.category, 140) : cur.category,
        officialUrl: patch.officialUrl !== undefined ? sanitizeText(patch.officialUrl, 240) : cur.officialUrl,
        philosophy: patch.philosophy !== undefined ? sanitizeText(patch.philosophy, 240) : cur.philosophy,
        primaryStatement:
          patch.primaryStatement !== undefined ? sanitizeText(patch.primaryStatement, 240) : cur.primaryStatement,
        positioning: patch.positioning !== undefined ? sanitizeText(patch.positioning, 800) : cur.positioning,
        email: patch.email !== undefined ? sanitizeText(patch.email, 160) : cur.email,
        phone: patch.phone !== undefined ? sanitizeText(patch.phone, 40) : cur.phone,
        office: patch.office !== undefined ? sanitizeText(patch.office, 200) : cur.office,
        location: patch.location !== undefined ? sanitizeText(patch.location, 300) : cur.location,
        businessHours: patch.businessHours !== undefined ? sanitizeText(patch.businessHours, 160) : cur.businessHours,
        heroCtaLabel: patch.heroCtaLabel !== undefined ? sanitizeText(patch.heroCtaLabel, 60) : cur.heroCtaLabel,
        announcementBanner:
          patch.announcementBanner !== undefined ? sanitizeText(patch.announcementBanner, 240) : cur.announcementBanner,
        updatedAt: nowIso(),
      };
      state.companyInfo = updated;
      this.pushAudit(state, actor, 'super_admin', 'COMPANY_UPDATE', 'company', 'brand', 'Updated Company Information & Brand Identity');
      this.writeStateAtomic(state);
      return updated;
    });
  }

  // --- Talksy AI ---
  public getTalksyConfig(): CcTalksyConfig {
    return this.readState().talksyConfig;
  }

  public updateTalksyConfig(patch: Partial<CcTalksyConfig>, actor = 'Admin'): Promise<CcTalksyConfig> {
    return this.enqueue(() => {
      const state = this.readState();
      const cur = state.talksyConfig;
      const updated: CcTalksyConfig = {
        ...cur,
        isEnabled: patch.isEnabled !== undefined ? Boolean(patch.isEnabled) : cur.isEnabled,
        availabilityMode: patch.availabilityMode || cur.availabilityMode,
        statusMessage: patch.statusMessage !== undefined ? sanitizeText(patch.statusMessage, 400) : cur.statusMessage,
        acceptNewRequests:
          patch.acceptNewRequests !== undefined ? Boolean(patch.acceptNewRequests) : cur.acceptNewRequests,
        intakeMode: patch.intakeMode || cur.intakeMode,
        welcomePrompt: patch.welcomePrompt !== undefined ? sanitizeText(patch.welcomePrompt, 600) : cur.welcomePrompt,
        quickReplies: Array.isArray(patch.quickReplies)
          ? patch.quickReplies.map((q) => sanitizeText(q, 80)).filter(Boolean).slice(0, 8)
          : cur.quickReplies,
        dailyRequestLimit:
          patch.dailyRequestLimit !== undefined ? Math.max(1, Math.min(500, Number(patch.dailyRequestLimit))) : cur.dailyRequestLimit,
        escalationEmail: patch.escalationEmail !== undefined ? sanitizeText(patch.escalationEmail, 160) : cur.escalationEmail,
        updatedAt: nowIso(),
      };
      state.talksyConfig = updated;
      this.pushAudit(
        state,
        actor,
        'super_admin',
        'TALKSY_CONFIG_UPDATE',
        'talksy',
        'TALKSY-AI',
        `Talksy AI set to ${updated.availabilityMode} (enabled=${updated.isEnabled}, acceptNew=${updated.acceptNewRequests})`,
      );
      this.writeStateAtomic(state);
      return updated;
    });
  }

  // --- Other Products ---
  public listProducts(): CcProductItem[] {
    return this.readState().products;
  }

  public upsertProduct(input: Partial<CcProductItem> & { name: string; actor?: string }): Promise<CcProductItem> {
    return this.enqueue(() => {
      const state = this.readState();
      const ts = nowIso();
      if (input.id) {
        const idx = state.products.findIndex((p) => p.id === input.id);
        if (idx !== -1) {
          const cur = state.products[idx];
          const updated: CcProductItem = {
            ...cur,
            name: sanitizeText(input.name, 140),
            category: sanitizeText(input.category, 80) || cur.category,
            tagline: sanitizeText(input.tagline, 300) || cur.tagline,
            availabilityNote: sanitizeText(input.availabilityNote, 400) || cur.availabilityNote,
            deploymentApproach: sanitizeText(input.deploymentApproach, 300) || cur.deploymentApproach,
            status: input.status || cur.status,
            updatedAt: ts,
          };
          state.products[idx] = updated;
          this.pushAudit(state, input.actor || 'Admin', 'super_admin', 'PRODUCT_UPDATE', 'product', updated.id, `Updated product ${updated.name}`);
          this.writeStateAtomic(state);
          return updated;
        }
      }
      const created: CcProductItem = {
        id: sanitizeText(input.name, 40).toLowerCase().replace(/[^a-z0-9]+/g, '-') || `prod-${Date.now()}`,
        name: sanitizeText(input.name, 140),
        category: sanitizeText(input.category, 80) || 'SaaS Products',
        tagline: sanitizeText(input.tagline, 300),
        availabilityNote: sanitizeText(input.availabilityNote, 400),
        deploymentApproach: sanitizeText(input.deploymentApproach, 300) || 'Cloud / On-Premise',
        status: input.status || 'active',
        updatedAt: ts,
      };
      state.products = [...state.products, created];
      this.pushAudit(state, input.actor || 'Admin', 'super_admin', 'PRODUCT_CREATE', 'product', created.id, `Added product ${created.name}`);
      this.writeStateAtomic(state);
      return created;
    });
  }

  // --- Users, RBAC & Password ---
  public listAdminUsers(): CcAdminUser[] {
    return this.readState().adminUsers;
  }

  public createAdminUser(input: {
    fullName: string;
    email: string;
    role: CcAdminUser['role'];
    actor?: string;
  }): Promise<CcAdminUser> {
    return this.enqueue(() => {
      const state = this.readState();
      const ts = nowIso();
      const created: CcAdminUser = {
        id: `adm-${crypto.randomBytes(4).toString('hex')}`,
        fullName: sanitizeText(input.fullName, 120),
        email: sanitizeText(input.email, 160),
        role: input.role || 'operations_manager',
        status: 'active',
        lastLoginAt: 'Never',
        createdAt: ts,
      };
      state.adminUsers = [...state.adminUsers, created];
      this.pushAudit(state, input.actor || 'Admin', 'super_admin', 'ADMIN_USER_CREATE', 'admin_user', created.email, `Added ${created.fullName} (${created.role})`);
      this.writeStateAtomic(state);
      return created;
    });
  }

  public updateAdminUser(
    id: string,
    patch: { role?: CcAdminUser['role']; status?: CcAdminUser['status']; actor?: string },
  ): Promise<CcAdminUser | null> {
    return this.enqueue(() => {
      const state = this.readState();
      const idx = state.adminUsers.findIndex((u) => u.id === id);
      if (idx === -1) return null;
      const cur = state.adminUsers[idx];
      const updated: CcAdminUser = {
        ...cur,
        role: patch.role || cur.role,
        status: patch.status || cur.status,
      };
      state.adminUsers[idx] = updated;
      this.pushAudit(state, patch.actor || 'Admin', 'super_admin', 'ADMIN_USER_UPDATE', 'admin_user', updated.email, `Updated ${updated.fullName} -> ${updated.role} / ${updated.status}`);
      this.writeStateAtomic(state);
      return updated;
    });
  }

  public changeAdminPassphrase(
    newPassphrase: string,
    actor = 'Admin',
  ): Promise<{ ok: true } | { ok: false; error: string }> {
    return this.enqueue(() => {
      const clean = newPassphrase.trim();
      if (clean.length < 10) {
        return { ok: false as const, error: 'Passphrase must be at least 10 characters long.' };
      }
      const state = this.readState();
      state.customPassphraseHash = crypto.createHash('sha256').update(clean).digest('hex');
      this.pushAudit(state, actor, 'super_admin', 'PASSPHRASE_ROTATED', 'security', 'ADMIN-AUTH', 'Administrator passphrase updated securely.');
      this.writeStateAtomic(state);
      return { ok: true as const };
    });
  }

  // --- Audit & Settings ---
  public queryAuditLogs(params: { actor?: string; action?: string; q?: string; dateFrom?: string; dateTo?: string }) {
    const state = this.readState();
    const actor = (params.actor || '').trim().toLowerCase();
    const action = (params.action || '').trim().toLowerCase();
    const q = (params.q || '').trim().toLowerCase();
    const dateFrom = params.dateFrom ? Date.parse(`${params.dateFrom}T00:00:00Z`) : null;
    const dateTo = params.dateTo ? Date.parse(`${params.dateTo}T23:59:59Z`) : null;

    return state.auditLogs.filter((log) => {
      if (actor && !log.actor.toLowerCase().includes(actor)) return false;
      if (action && action !== 'all' && !log.action.toLowerCase().includes(action)) return false;
      const ts = Date.parse(log.createdAt);
      if (dateFrom && !Number.isNaN(ts) && ts < dateFrom) return false;
      if (dateTo && !Number.isNaN(ts) && ts > dateTo) return false;
      if (!q) return true;
      return (
        log.summary.toLowerCase().includes(q) ||
        log.entityRef.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q)
      );
    });
  }

  public getSettings(): CcSystemSettings {
    return this.readState().settings;
  }

  public updateSettings(patch: Partial<CcSystemSettings>, actor = 'Admin'): Promise<CcSystemSettings> {
    return this.enqueue(() => {
      const state = this.readState();
      const cur = state.settings;
      const updated: CcSystemSettings = {
        ...cur,
        siteTitle: patch.siteTitle !== undefined ? sanitizeText(patch.siteTitle, 160) : cur.siteTitle,
        maintenanceMode: patch.maintenanceMode !== undefined ? Boolean(patch.maintenanceMode) : cur.maintenanceMode,
        emailNotifications:
          patch.emailNotifications !== undefined ? Boolean(patch.emailNotifications) : cur.emailNotifications,
        enableClientPortal:
          patch.enableClientPortal !== undefined ? Boolean(patch.enableClientPortal) : cur.enableClientPortal,
        acceptNewRequests:
          patch.acceptNewRequests !== undefined ? Boolean(patch.acceptNewRequests) : cur.acceptNewRequests,
        defaultPageSize:
          patch.defaultPageSize !== undefined ? Math.max(5, Math.min(100, Number(patch.defaultPageSize))) : cur.defaultPageSize,
        backupRetentionDays:
          patch.backupRetentionDays !== undefined ? Math.max(7, Math.min(365, Number(patch.backupRetentionDays))) : cur.backupRetentionDays,
        seasonalAtmosphere:
          patch.seasonalAtmosphere !== undefined &&
          (['auto', 'winter', 'spring', 'summer', 'monsoon', 'autumn', 'off'] as const).includes(patch.seasonalAtmosphere)
            ? patch.seasonalAtmosphere
            : cur.seasonalAtmosphere || 'auto',
        updatedAt: nowIso(),
      };
      state.settings = updated;
      this.pushAudit(state, actor, 'super_admin', 'SETTINGS_UPDATE', 'settings', 'GLOBAL', 'Updated Command Center global settings.');
      this.writeStateAtomic(state);
      return updated;
    });
  }

  // --- Backups (.json with SHA-256 checksum & .sql MySQL-ready export) ---
  public getBackupManifest() {
    const state = this.readState();
    const inquiries = this.listInquiries(state);
    const requests = this.listRequests(state);
    const careers = this.listCareers(state);
    const socialLinks = this.repository.getSocialLinks();
    const tables = [
      { table: 'contact_inquiries', count: inquiries.length },
      { table: 'project_requests', count: requests.length },
      { table: 'active_projects', count: state.activeProjects.length },
      { table: 'career_applications', count: careers.length },
      { table: 'open_positions', count: state.positions.length },
      { table: 'portfolio_projects', count: state.portfolio.length },
      { table: 'vanguard_members', count: state.vanguardSquad.members.length },
      { table: 'services', count: state.services.length },
      { table: 'faqs', count: state.faqs.length },
      { table: 'social_links', count: socialLinks.length },
      { table: 'admin_users', count: state.adminUsers.length },
      { table: 'audit_logs', count: state.auditLogs.length },
    ];
    return {
      lastBackupAt: state.settings.lastBackupAt,
      totalRecords: tables.reduce((sum, t) => sum + t.count, 0),
      tables,
    };
  }

  public async createBackupExport(format: 'json' | 'sql', actor = 'Admin'): Promise<{
    filename: string;
    mimeType: string;
    content: string;
    sha256: string;
  }> {
    const state = this.readState();
    const inquiries = this.listInquiries(state);
    const requests = this.listRequests(state);
    const careers = this.listCareers(state);
    const socialLinks: SocialLinkItem[] = this.repository.getSocialLinks();
    const ts = nowIso();

    await this.enqueue(() => {
      const next = this.readState();
      next.settings.lastBackupAt = ts;
      this.pushAudit(next, actor, 'super_admin', 'BACKUP_EXPORT', 'backup', format.toUpperCase(), `Exported ${format.toUpperCase()} database backup.`);
      this.writeStateAtomic(next);
    });

    const stamp = ts.slice(0, 19).replace(/[:T]/g, '-');

    if (format === 'sql') {
      const sqlStr = (val: unknown) => `'${String(val ?? '').replace(/'/g, "''")}'`;
      const lines: string[] = [
        '-- RVITians Command Center Logical Backup (MySQL / MariaDB Compatible)',
        `-- Generated: ${ts}`,
        'SET NAMES utf8mb4;',
        '',
        '-- Contact Inquiries',
        ...inquiries.map(
          (i) =>
            `INSERT INTO contact_inquiries (reference_id, full_name, email, company_name, service_required, status, priority, created_at) VALUES (${sqlStr(i.referenceId)}, ${sqlStr(i.fullName)}, ${sqlStr(i.email)}, ${sqlStr(i.companyName)}, ${sqlStr(i.serviceRequired)}, ${sqlStr(i.status)}, ${sqlStr(i.priority)}, ${sqlStr(i.submittedAt)});`,
        ),
        '',
        '-- Project Requests',
        ...requests.map(
          (r) =>
            `INSERT INTO project_requests (reference_id, client_name, email, recommended_service, recommended_platform, status, created_at) VALUES (${sqlStr(r.referenceId)}, ${sqlStr(r.draft.clientName)}, ${sqlStr(r.draft.email)}, ${sqlStr(r.draft.recommendedService)}, ${sqlStr(r.draft.recommendedPlatform)}, ${sqlStr(r.status)}, ${sqlStr(r.createdAt)});`,
        ),
        '',
        '-- Career Applications',
        ...careers.map(
          (c) =>
            `INSERT INTO career_applications (reference_id, full_name, email, track, status, created_at) VALUES (${sqlStr(c.referenceId)}, ${sqlStr(c.fullName)}, ${sqlStr(c.email)}, ${sqlStr(c.track)}, ${sqlStr(c.status)}, ${sqlStr(c.submittedAt)});`,
        ),
        '',
        '-- Social Links',
        ...socialLinks.map(
          (s) =>
            `INSERT INTO social_links (platform_id, label, url, is_enabled) VALUES (${sqlStr(s.id)}, ${sqlStr(s.label)}, ${sqlStr(s.url)}, ${s.enabled ? 1 : 0});`,
        ),
      ];
      const content = `${lines.join('\n')}\n`;
      const sha256 = crypto.createHash('sha256').update(content).digest('hex');
      return {
        filename: `rvitians-backup-${stamp}.sql`,
        mimeType: 'application/sql; charset=utf-8',
        content,
        sha256,
      };
    }

    const dataPayload = {
      contact_inquiries: inquiries,
      project_requests: requests,
      active_projects: state.activeProjects,
      career_applications: careers,
      open_positions: state.positions,
      portfolio_projects: state.portfolio,
      services: state.services,
      faqs: state.faqs,
      company_info: state.companyInfo,
      talksy_config: state.talksyConfig,
      products: state.products,
      social_links: socialLinks,
      admin_users: state.adminUsers,
    };
    const sha256Checksum = crypto.createHash('sha256').update(JSON.stringify(dataPayload)).digest('hex');
    const envelope = {
      schemaVersion: '2.0',
      generatedAt: ts,
      sha256Checksum,
      data: dataPayload,
    };
    return {
      filename: `rvitians-backup-${stamp}.json`,
      mimeType: 'application/json; charset=utf-8',
      content: JSON.stringify(envelope, null, 2),
      sha256: sha256Checksum,
    };
  }

  public verifyBackupPayload(rawJson: string): {
    ok: boolean;
    checksumMatch: boolean;
    computedSha256: string;
    expectedSha256: string;
    tableCounts: Array<{ table: string; count: number }>;
    error?: string;
  } {
    try {
      const parsed = JSON.parse(rawJson) as {
        sha256Checksum?: string;
        data?: Record<string, unknown>;
      };
      if (!parsed || typeof parsed !== 'object' || !parsed.data || typeof parsed.data !== 'object') {
        return {
          ok: false,
          checksumMatch: false,
          computedSha256: '',
          expectedSha256: '',
          tableCounts: [],
          error: 'Backup JSON must contain a valid "data" payload object.',
        };
      }
      const computedSha256 = crypto
        .createHash('sha256')
        .update(JSON.stringify(parsed.data))
        .digest('hex');
      const expectedSha256 = String(parsed.sha256Checksum || '');
      const checksumMatch = Boolean(expectedSha256) && computedSha256 === expectedSha256;
      const tableCounts = Object.entries(parsed.data).map(([table, val]) => ({
        table,
        count: Array.isArray(val) ? val.length : 1,
      }));
      return {
        ok: true,
        checksumMatch,
        computedSha256,
        expectedSha256,
        tableCounts,
      };
    } catch {
      return {
        ok: false,
        checksumMatch: false,
        computedSha256: '',
        expectedSha256: '',
        tableCounts: [],
        error: 'Unable to parse backup JSON file.',
      };
    }
  }
}
