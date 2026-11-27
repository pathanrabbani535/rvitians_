import type {
  AcronymLetter,
  AdvantageItem,
  CareerRoleTrack,
  CoreCapability,
  FaqItem,
  PortfolioCaseStudy,
  ProcessStage,
  ProductDomain,
  ServiceDetail,
  SolutionDetail,
  TechCategory,
  TechItem,
} from '../types/rvitians';
import cloudPlatformImg from '../assets/images/offerings_cloud_platform_1794641963024.jpg';
import agritechFieldImg from '../assets/images/project_agritech_field_1794641964034.jpg';
import heroSaasImg from '../assets/images/hero_saas_enterprise_1794641962554.jpg';
import edtechCampusImg from '../assets/images/project_edtech_campus_1794641963217.jpg';
import healthcareMedicoImg from '../assets/images/project_healthcare_medico_1794641961720.jpg';
import { DEFAULT_PORTFOLIO_TEAM_MAP } from '../utils/teamRoster';

export const COMPANY_META = {
  name: 'RVITians',
  category: 'Software Engineering & Technology Partner',
  officialUrl: 'https://rvitians.com/',
  philosophy: 'Ideas Built With Care.',
  primaryStatement: 'Thoughtful Technology. Built Around People.',
  interpretation: 'Real Value, Innovation, Technology, Infrastructure, Applications, Networking & Services.',
  positioning:
    'We are a close-knit team of engineers and designers who love turning real-world ideas into calm, dependable software—built cleanly, explained plainly, and supported long after launch.',
  email: 'ravilla.vamsikrishna@gmail.com',
  phone: '+91 99512 22238',
  office: 'RVITians Studio · Chebrolu',
  location: 'Guntur, Andhra Pradesh, India',
  shortLocation: 'Guntur, Andhra Pradesh',
  fullAddress: 'Chebrolu, Guntur, Andhra Pradesh, India',
  businessHours: 'Monday–Saturday, 9:30 AM–6:30 PM IST',
};

export const RVITIANS_LETTERS: AcronymLetter[] = [
  {
    id: 'rv',
    letter: 'RV',
    word: 'Real Value',
    note: 'Measurable Outcomes',
    description: 'Measurable business outcomes and dependable ROI in every engagement.',
  },
  {
    id: 'i1',
    letter: 'I',
    word: 'Innovation',
    description: 'Forward-thinking engineering, AI workflows and modern digital craft.',
  },
  {
    id: 't',
    letter: 'T',
    word: 'Technology',
    description: 'Proven languages, cloud-native stacks and clean system design.',
  },
  {
    id: 'i2',
    letter: 'i',
    word: 'Infrastructure',
    description: 'Resilient cloud environments, containers, security and high uptime.',
  },
  {
    id: 'a',
    letter: 'a',
    word: 'Applications',
    description: 'High-velocity web, mobile, SaaS and enterprise software platforms.',
  },
  {
    id: 'n',
    letter: 'n',
    word: 'Networking',
    description: 'Seamless API ecosystems, connected systems and distributed data flow.',
  },
  {
    id: 's',
    letter: 's',
    word: 'Services',
    description: 'End-to-end consulting, custom development, deployment and support.',
  },
];

export const CORE_CAPABILITIES: CoreCapability[] = [
  {
    id: 'product-engineering',
    title: 'Product Engineering',
    summary: 'Structured software construction from architectural blueprinting through scalable production release.',
    points: ['Product architecture', 'MVP development', 'SaaS engineering', 'Full-stack development'],
  },
  {
    id: 'digital-innovation',
    title: 'Digital Innovation',
    summary: 'Cohesive digital experiences engineered for web, mobile, and modern cloud ecosystems.',
    points: ['Modern digital experiences', 'Web and mobile applications', 'Platform modernization', 'Emerging technologies'],
  },
  {
    id: 'intelligent-automation',
    title: 'Intelligent Automation',
    summary: 'Applied AI pipelines and deterministic rule engines that remove repetitive manual effort.',
    points: ['AI workflows', 'Process automation', 'Document intelligence', 'Predictive systems'],
  },
  {
    id: 'enterprise-solutions',
    title: 'Enterprise Solutions',
    summary: 'Multi-role operational platforms built around governance, security, and cross-system connectivity.',
    points: ['Enterprise applications', 'ERP and CRM', 'System integrations', 'Business operations'],
  },
  {
    id: 'technology-consulting',
    title: 'Technology Consulting',
    summary: 'Pragmatic technical advisory covering stack selection, cloud migration, and scalability.',
    points: ['Architecture consulting', 'Technology strategy', 'Cloud planning', 'Digital transformation'],
  },
];

export const ENGINEERING_PRINCIPLES: AdvantageItem[] = [
  {
    title: 'Built Around Real People',
    description:
      'We start every project by listening closely to the people who will actually use it—so the software feels natural from day one instead of needing a thick manual.',
  },
  {
    title: 'Room to Grow Smoothly',
    description:
      'Clean foundations, modular code, and thoughtful data models mean your software keeps pace as your team and customers grow.',
  },
  {
    title: 'Modern, Dependable Tools',
    description:
      'We choose proven, maintainable technologies that fit your problem—never chasing hype or locking you into brittle workarounds.',
  },
  {
    title: 'Pride in the Craft',
    description:
      'Careful peer reviews, thoughtful security habits, and thorough testing across phones and desktops are built right into how we work.',
  },
  {
    title: 'We Stay in Your Corner',
    description:
      'Clear updates, honest timelines, and steady post-launch care—because launching a product is the beginning of a partnership, not the goodbye.',
  },
  {
    title: 'Honest, Lean Delivery',
    description:
      'No bloated layers or unnecessary complexity—just focused engineering aimed squarely at what brings genuine value to your work.',
  },
];

export const WHY_CHOOSE_RVITIANS: AdvantageItem[] = ENGINEERING_PRINCIPLES;

export const SERVICES_DETAILED: ServiceDetail[] = [
  {
    id: 'custom-software-development',
    number: '01',
    title: 'Custom Software Development',
    tagline: 'Tailor-engineered software systems built around your exact operational workflows, domain logic and long-term scalability.',
    description:
      'We design and build custom software applications when off-the-shelf tools force awkward workarounds—combining clean backend engineering, structured database design, and maintainable interfaces.',
    problemsAddressed: [
      'Fragmented spreadsheets and manual coordination slowing daily operations.',
      'Rigid third-party subscriptions that fail to match domain-specific approval or billing rules.',
      'Legacy internal tools lacking automated tests, auditability, or modular extensibility.',
    ],
    capabilities: [
      'Custom business applications',
      'Backend engineering',
      'Database architecture',
      'Modular systems',
      'Microservices',
      'Automated testing',
      'Maintenance',
    ],
    technologies: ['Java', 'Python', 'PHP', 'TypeScript', 'PostgreSQL'],
    deliverables: [
      'Domain data model & system architecture specification',
      'Modular backend & frontend application codebase',
      'Automated test suite & deployment runbooks',
      'Technical documentation & knowledge transfer',
    ],
    useCases: [
      'Custom inventory, billing, and employee management systems',
      'Multi-department internal operational workbenches',
      'Role-scoped compliance & inspection tracking portals',
    ],
    exampleHighlight: 'Example: Custom inventory, billing and employee management systems.',
    relatedServiceIds: ['enterprise-application-development', 'api-development-integration', 'ui-ux-design'],
  },
  {
    id: 'website-development',
    number: '02',
    title: 'Website Development',
    tagline: 'High-velocity corporate platforms, interactive web experiences and custom portals engineered for speed, SEO and conversion.',
    description:
      'We engineer fast, accessible, search-ready websites and interactive customer portals built for brand credibility, responsive clarity across devices, and clean content maintainability.',
    problemsAddressed: [
      'Slow or dated websites that weaken organizational trust and mobile usability.',
      'Unstructured markup hindering technical SEO indexing and accessibility.',
      'Disconnected web forms lacking reliable backend validation and routing.',
    ],
    capabilities: [
      'Corporate websites',
      'Business websites',
      'Dynamic websites',
      'Customer portals',
      'Custom CMS',
      'Responsive development',
      'Technical SEO',
      'Performance optimization',
      'Accessibility',
    ],
    technologies: ['HTML5', 'CSS3', 'JavaScript', 'React', 'PHP'],
    deliverables: [
      'Responsive multi-breakpoint UI across desktop, tablet, and mobile',
      'Technical SEO metadata, canonical URLs, Open Graph, and XML sitemaps',
      'Accessible semantic HTML & WCAG-aligned keyboard navigation',
      'Validated backend inquiry endpoints & CMS templates',
    ],
    useCases: [
      'Corporate & technology brand ecosystems',
      'Interactive customer & partner web portals',
      'Custom content-managed publication platforms',
    ],
    relatedServiceIds: ['ui-ux-design', 'custom-software-development', 'cloud-solutions'],
  },
  {
    id: 'mobile-application-development',
    number: '03',
    title: 'Mobile Application Development',
    tagline: 'Intuitive, responsive Android and iOS mobile experiences designed for reliability, fluid touch interactions and offline resilience.',
    description:
      'We build intuitive Android and iOS mobile apps engineered for responsive touch interactions, reliable offline queuing, secure authentication, and clean synchronization with backend APIs.',
    problemsAddressed: [
      'Field teams unable to capture inspections or service updates in low-connectivity zones.',
      'Inconsistent UX between Android and iOS customer companion applications.',
      'Unreliable push notification delivery and stale API state.',
    ],
    capabilities: [
      'Android apps',
      'iOS apps',
      'Cross-platform applications',
      'Authentication',
      'Push notifications',
      'Offline functionality',
      'API synchronization',
      'Mobile optimization',
    ],
    technologies: ['React Native', 'Firebase', 'Supabase', 'REST APIs', 'GraphQL APIs'],
    deliverables: [
      'Cross-platform Android & iOS mobile codebase',
      'Offline-first local persistence & conflict-safe sync queue',
      'Push notification, authentication, and deep-link setup',
      'Release packaging & API integration suite',
    ],
    useCases: [
      'Field service & geo-tagged inspection mobile apps',
      'Customer self-service & order tracking companions',
      'Internal workforce dispatch & signature capture tools',
    ],
    relatedServiceIds: ['api-development-integration', 'ui-ux-design', 'cloud-solutions'],
  },
  {
    id: 'enterprise-application-development',
    number: '04',
    title: 'Enterprise Application Development',
    tagline: 'Mission-critical multi-tenant systems with role-based governance, audit trails and high-availability data architecture.',
    description:
      'We architect robust enterprise software built for organizational complexity—enforcing role-based access control, immutable audit trails, compliance controls, and modern interoperability.',
    problemsAddressed: [
      'Siloed departmental systems with inconsistent permissions and data duplication.',
      'Lack of auditable approval logs across procurement, finance, or operations.',
      'Aging monolithic software difficult to secure or extend safely.',
    ],
    capabilities: [
      'Enterprise management systems',
      'Role-based access control',
      'Multi-department workflows',
      'Organizational management',
      'Audit logs',
      'Compliance-oriented controls',
      'Legacy modernization',
    ],
    technologies: ['Java', 'Spring Boot', 'Node.js', 'PostgreSQL', 'Docker'],
    deliverables: [
      'Multi-role RBAC & SSO authentication architecture',
      'Audit-logged transactional data layer & reporting views',
      'Containerized service deployments & integration contracts',
      'Phased legacy replacement & migration plan',
    ],
    useCases: [
      'Multi-branch procurement & resource control systems',
      'Enterprise partner & compliance workflow portals',
      'Centralized organizational operations hubs',
    ],
    relatedServiceIds: ['erp-business-automation', 'digital-transformation', 'it-consulting'],
  },
  {
    id: 'ai-machine-learning',
    number: '05',
    title: 'AI & Machine Learning',
    tagline: 'Practical intelligent systems, LLM workflows, predictive models and smart document pipelines integrated into real products.',
    description:
      'We build grounded AI systems—spanning intelligent document extraction, semantic search, RAG pipelines, predictive modeling, and human-verified automation—that solve tangible operational bottlenecks.',
    problemsAddressed: [
      'Manual document triage and data entry across invoices, PDFs, and compliance files.',
      'Keyword search failing to retrieve relevant answers across internal knowledge bases.',
      'Operational anomalies noticed too late without structured pattern detection.',
    ],
    capabilities: [
      'AI assistants',
      'Intelligent document processing',
      'Predictive analytics',
      'Classification',
      'Semantic search',
      'Anomaly detection',
      'RAG pipelines',
      'AI API integrations',
      'Decision-support systems',
    ],
    technologies: ['Python', 'Vector Databases', 'AI Model APIs', 'Cloud AI Services'],
    deliverables: [
      'Structured OCR + LLM extraction pipeline with validation rules',
      'Grounded RAG indexing & retrieval service with citation traceability',
      'Confidence scoring & human-in-the-loop review interface',
      'Evaluated API integration into existing ERP/CRM workflows',
    ],
    useCases: [
      'Automated invoice, purchase order, and KYC document parsing',
      'Internal engineering & operations semantic knowledge assistants',
      'Lead/ticket classification & operational anomaly alerts',
    ],
    relatedServiceIds: ['data-analytics', 'api-development-integration', 'custom-software-development'],
  },
  {
    id: 'cloud-solutions',
    number: '06',
    title: 'Cloud Solutions',
    tagline: 'Resilient cloud architectures, containerized deployments and automated CI/CD pipelines across modern cloud environments.',
    description:
      'We design, migrate, and harden cloud environments across AWS and Microsoft Azure—pairing Docker container workflows with automated CI/CD, observability, and practical cost discipline.',
    problemsAddressed: [
      'Manual server deployments prone to configuration drift and downtime.',
      'Unmonitored cloud spend and over-provisioned compute instances.',
      'Single-point-of-failure hosting lacking automated backups and security hardening.',
    ],
    capabilities: [
      'Cloud architecture',
      'Cloud migration',
      'Infrastructure configuration',
      'Docker',
      'CI/CD',
      'Automated deployment',
      'Security',
      'Cost optimization',
      'Monitoring',
    ],
    technologies: ['AWS', 'Microsoft Azure', 'Docker', 'GitHub Actions'],
    deliverables: [
      'Containerized runtime definitions & environment parity',
      'Automated GitHub Actions build, test, and deployment pipelines',
      'Network isolation, secret management, SSL & backup policies',
      'Infrastructure cost & health monitoring baselines',
    ],
    useCases: [
      'On-premise to AWS or Azure workload migrations',
      'Zero-downtime container deployment pipelines',
      'Hardened production environments for multi-tenant SaaS',
    ],
    relatedServiceIds: ['enterprise-application-development', 'digital-transformation', 'it-consulting'],
  },
  {
    id: 'api-development-integration',
    number: '07',
    title: 'API Development & Integration',
    tagline: 'Clean, versioned APIs and reliable third-party integrations connecting payment gateways, CRMs, ERPs and partner platforms.',
    description:
      'We engineer clean, versioned APIs and event-driven integration layers so your applications, payment processors, and enterprise backends exchange data accurately and securely.',
    problemsAddressed: [
      'Manual CSV exports and re-keying between CRM, billing, and ERP software.',
      'Unauthenticated or undocumented internal endpoints blocking mobile & partner apps.',
      'Silent webhook failures without retry queues or idempotency checks.',
    ],
    capabilities: [
      'REST APIs',
      'Event-driven architecture',
      'Payment integration',
      'Third-party APIs',
      'CRM and ERP connectivity',
      'Webhooks',
      'Authentication',
      'API documentation',
    ],
    technologies: ['Node.js', 'PHP', 'Spring Boot', 'TypeScript', 'PostgreSQL'],
    deliverables: [
      'Versioned REST / event API endpoints with schema validation',
      'Idempotent webhook receivers with dead-letter retry handling',
      'Interactive API documentation & integration test harness',
      'Payment gateway, CRM, and ERP synchronization connectors',
    ],
    useCases: [
      'Unified backend API layer powering web and mobile clients',
      'Automated ERP inventory & invoice syncing with storefronts',
      'Partner webhook event buses with cryptographic verification',
    ],
    relatedServiceIds: ['custom-software-development', 'mobile-application-development', 'cloud-solutions'],
  },
  {
    id: 'ui-ux-design',
    number: '08',
    title: 'UI/UX Design',
    tagline: 'Human-centered interface systems, interactive prototypes and cohesive design languages that make complex software effortless.',
    description:
      'We craft structured user journeys, interactive prototypes, and scalable design systems—turning complex business workflows into calm, accessible, high-contrast software interfaces.',
    problemsAddressed: [
      'Cluttered screens causing user errors, slow onboarding, and high support requests.',
      'Inconsistent UI components across web products and internal tools.',
      'Poor keyboard navigation, color contrast, or mobile viewport usability.',
    ],
    capabilities: [
      'User research',
      'User journeys',
      'Wireframes',
      'High-fidelity designs',
      'Prototypes',
      'Design systems',
      'Component libraries',
      'Responsive UI',
      'Accessibility audits',
    ],
    technologies: ['Design Systems', 'React Component Libraries', 'Tailwind CSS', 'WCAG Accessibility'],
    deliverables: [
      'User flow diagrams & low/high-fidelity interactive prototypes',
      'Light & dark mode tokenized component library',
      'Responsive breakpoint specifications across desktop and mobile',
      'Accessibility contrast & keyboard interaction audit report',
    ],
    useCases: [
      'Redesigned SaaS dashboards & multi-step operational workflows',
      'Unified brand & product design systems',
      'Mobile-first customer self-service portals',
    ],
    relatedServiceIds: ['website-development', 'custom-software-development', 'mobile-application-development'],
  },
  {
    id: 'erp-business-automation',
    number: '09',
    title: 'ERP & Business Automation',
    tagline: 'Centralized operations platforms automating approvals, inventory, billing, reporting and cross-team business processes.',
    description:
      'We build tailored ERP and operational automation platforms uniting inventory, procurement, billing, employee workflows, and executive dashboards inside one cohesive source of truth.',
    problemsAddressed: [
      'Delayed purchase approvals and lack of real-time visibility into multi-branch stock.',
      'Disjointed HR, attendance, billing, and financial reconciliation workflows.',
      'Time-consuming manual report assembly at month-end.',
    ],
    capabilities: [
      'Inventory',
      'Procurement',
      'Billing',
      'Employee management',
      'Approval workflows',
      'Business reporting',
      'Operational dashboards',
      'Workflow automation',
    ],
    technologies: ['Java', 'PHP', 'PostgreSQL', 'MySQL', 'React'],
    deliverables: [
      'Centralized inventory, procurement & invoicing modules',
      'Configurable multi-tier approval & notification engine',
      'Automated PDF invoicing & scheduled operational reports',
      'Role-scoped management dashboards',
    ],
    useCases: [
      'Multi-branch distribution & procurement control',
      'Automated GST-ready billing & vendor settlement portals',
      'Integrated employee attendance, leave, and task tracking',
    ],
    relatedServiceIds: ['enterprise-application-development', 'data-analytics', 'digital-transformation'],
  },
  {
    id: 'digital-transformation',
    number: '10',
    title: 'Digital Transformation',
    tagline: 'End-to-end modernization converting legacy workflows and outdated applications into agile, cloud-ready digital ecosystems.',
    description:
      'We guide organizations through phased digital transformation—replacing manual paper trails and brittle legacy systems with modern, secure, cloud-ready web and mobile workflows.',
    problemsAddressed: [
      'Critical organizational knowledge trapped in physical registers or aging desktop software.',
      'High operational risk during all-at-once system replacements.',
      'Disconnected customer touchpoints requiring phone calls for simple status updates.',
    ],
    capabilities: [
      'Legacy modernization',
      'Paperless workflows',
      'Digital customer services',
      'Cloud migration',
      'Process digitization',
      'Transformation roadmaps',
    ],
    technologies: ['Cloud Platforms', 'TypeScript', 'Java', 'Python', 'Relational Databases'],
    deliverables: [
      'Current-state process audit & phased modernization roadmap',
      'Validated data extraction, cleansing, and migration scripts',
      'Paperless digital portals for staff and external customers',
      'Changeover runbooks & team onboarding documentation',
    ],
    useCases: [
      'Phased legacy ERP or desktop software migration to cloud web apps',
      'Paperless field inspection & approval digitization',
      'Digital customer self-service onboarding & document portals',
    ],
    relatedServiceIds: ['it-consulting', 'cloud-solutions', 'enterprise-application-development'],
  },
  {
    id: 'data-analytics',
    number: '11',
    title: 'Data Science, Data Analytics & Business Analytics',
    tagline: 'Predictive data science models, enterprise data analytics pipelines and executive business analytics dashboards that turn raw data into strategic growth.',
    description:
      'We build predictive data science models, structured ETL pipelines, and clear business intelligence consoles—transforming scattered operational logs into trustworthy, governance-aligned insights.',
    problemsAddressed: [
      'Conflicting KPI numbers across sales, finance, and operations teams.',
      'Slow queries running directly against live transactional databases.',
      'Lack of automated weekly or monthly reporting pipelines.',
    ],
    capabilities: [
      'Data pipelines',
      'ETL',
      'Data warehousing',
      'KPI dashboards',
      'Business intelligence',
      'Automated reporting',
      'Data quality',
      'Data governance',
    ],
    technologies: ['Python', 'R', 'Pandas', 'Apache Spark', 'PostgreSQL', 'MongoDB'],
    deliverables: [
      'Automated ETL ingestion & data validation pipelines',
      'Indexed analytical warehouse schemas',
      'Interactive KPI & drill-down reporting dashboards',
      'Data quality checks & governance lineage rules',
    ],
    useCases: [
      'Unified executive revenue, fulfillment, and SLA dashboards',
      'Automated scheduled PDF/CSV management summaries',
      'Cross-system data consolidation from CRM, billing, and support',
    ],
    relatedServiceIds: ['ai-machine-learning', 'erp-business-automation', 'cloud-solutions'],
  },
  {
    id: 'it-consulting',
    number: '12',
    title: 'IT Consulting',
    tagline: 'Independent technical advisory covering system architecture, technology selection, security posture and product roadmaps.',
    description:
      'We provide senior engineering perspective to help founders and technology leaders select stacks, audit existing codebases, strengthen security posture, and scope realistic MVPs.',
    problemsAddressed: [
      'Unclear build-versus-buy trade-offs before committing capital.',
      'Accumulated technical debt slowing feature velocity and introducing regressions.',
      'Uncertainty around cloud sizing, database scalability, or security readiness.',
    ],
    capabilities: [
      'Architecture reviews',
      'Codebase reviews',
      'Security assessments',
      'Technology selection',
      'Cloud strategy',
      'Scalability planning',
      'MVP planning',
      'Product roadmaps',
      'Build-versus-buy recommendations',
    ],
    technologies: ['Architecture Blueprinting', 'Security Hardening', 'Cloud Economics', 'Full-Stack Audits'],
    deliverables: [
      'Written architecture & codebase health assessment report',
      'Prioritized remediation, security & scalability roadmap',
      'Stack selection & build-vs-buy recommendation brief',
      'Scoped MVP milestone & resource blueprint',
    ],
    useCases: [
      'Pre-build technical feasibility & MVP architecture planning',
      'Independent audit of inherited software platforms',
      'Cloud migration & cost-control strategy design',
    ],
    relatedServiceIds: ['digital-transformation', 'cloud-solutions', 'custom-software-development'],
  },
];

export const SOLUTIONS_DETAILED: SolutionDetail[] = [
  {
    id: 'legacy-modernization',
    number: '01',
    title: 'Legacy-to-Modern Application Transformation',
    outcome: 'Modern, maintainable and scalable software.',
    problemStatement:
      'Growing organizations frequently rely on aging monolithic systems or desktop software that cannot expose secure APIs, support mobile access, or scale cleanly without downtime.',
    proposedSolution:
      'We execute a phased strangulation and rebuilding strategy—preserving business continuity while migrating schemas, business rules, and interfaces onto modern cloud-ready stacks.',
    architectureOverview:
      'Incremental API facade layer routing verified workloads from legacy databases to normalized cloud services, containerized compute, and a modular React/TypeScript frontend.',
    capabilities: [
      'Legacy application modernization',
      'System rebuilding',
      'Database migration',
      'Cloud migration',
      'Architecture improvements',
      'Performance optimization',
      'Phased transformation',
    ],
    mainFeatures: [
      'Zero-disruption phased module cutover plan',
      'Automated schema mapping and data integrity validation',
      'Modern role-based access control and encrypted endpoints',
      'Maintainable codebase with clear separation of concerns',
    ],
    technologyStack: ['Java / Spring Boot', 'TypeScript', 'PostgreSQL', 'Docker', 'AWS / Azure'],
    expectedBenefits: [
      'Eliminate single-vendor or obsolete runtime constraints',
      'Accelerate new feature delivery with clean modular services',
      'Establish stronger security controls and automated cloud backups',
    ],
  },
  {
    id: 'unified-operations',
    number: '02',
    title: 'Unified Operations & Workflow Digitization',
    outcome: 'Connected business operations with reduced manual work.',
    problemStatement:
      'Disjointed spreadsheets, email approval chains, and isolated sales/inventory/finance tools create blind spots, duplicate data entry, and slow fulfillment cycles.',
    proposedSolution:
      'We engineer a single operational hub integrating sales pipelines, inventory ledgers, procurement approvals, fulfillment tracking, and finance reporting.',
    architectureOverview:
      'Centralized transactional PostgreSQL/MySQL core with rule-driven state machines, event webhooks, role-scoped departmental views, and automated PDF/report workers.',
    capabilities: [
      'Sales management',
      'Operations',
      'Finance workflows',
      'Inventory',
      'Fulfillment',
      'Automated approvals',
      'Real-time reporting',
      'Department integrations',
    ],
    mainFeatures: [
      'Configurable multi-tier approval workflows with full audit trails',
      'Synchronized stock, order fulfillment, and invoicing ledgers',
      'Real-time operational dashboards scoped by department role',
      'REST webhooks bridging existing accounting or CRM tools',
    ],
    technologyStack: ['React', 'PHP / Node.js', 'PostgreSQL', 'MySQL', 'REST APIs'],
    expectedBenefits: [
      'Significantly reduce manual spreadsheet reconciliation',
      'Gain instant cross-department visibility into bottlenecks',
      'Enforce consistent approval governance and billing accuracy',
    ],
  },
  {
    id: 'digital-portals-mobile',
    number: '03',
    title: 'Customer-Facing Digital Portals & Mobile Apps',
    outcome: 'Better customer experiences and digital accessibility.',
    problemStatement:
      'Relying on manual phone calls, email attachments, and fragmented updates creates friction for customers, vendors, and mobile field teams.',
    proposedSolution:
      'We unify web portals and companion Android/iOS mobile applications backed by authenticated self-service APIs and instant push/email notifications.',
    architectureOverview:
      'Shared REST/GraphQL API gateway serving responsive React web portals and React Native mobile apps with token authentication, role isolation, and real-time notification channels.',
    capabilities: [
      'Customer portals',
      'Vendor portals',
      'Web applications',
      'Mobile applications',
      'Authentication',
      'Notifications',
      'Self-service functionality',
      'Secure information access',
    ],
    mainFeatures: [
      'Self-service account, order, ticket, and document access',
      'Dedicated vendor submission and status tracking portals',
      'Cross-platform Android & iOS companion experience',
      'Role-verified authentication and automated status alerts',
    ],
    technologyStack: ['React', 'React Native', 'TypeScript', 'Node.js', 'Firebase / Supabase'],
    expectedBenefits: [
      'Lower inbound support load via structured self-service portals',
      'Faster turnaround across customer and vendor interactions',
      'Consistent, accessible digital brand presence across devices',
    ],
  },
  {
    id: 'intelligent-data-ai',
    number: '04',
    title: 'Intelligent Data & AI-Assisted Pipelines',
    outcome: 'Faster information processing and intelligent operations.',
    problemStatement:
      'Teams spend hours manually reading unstructured PDFs, invoices, and operational logs before keying data into downstream business systems.',
    proposedSolution:
      'We construct deterministic-plus-AI data pipelines combining OCR, structured LLM extraction, confidence verification gates, knowledge indexing, and database synchronization.',
    architectureOverview:
      'Asynchronous Python worker pipeline orchestrating OCR parsing, schema-constrained LLM extraction, confidence threshold routing, vector search indexing, and validated ERP/database writes.',
    capabilities: [
      'Document processing',
      'OCR',
      'AI information extraction',
      'Knowledge bases',
      'Automated insights',
      'AI workflows',
      'Database integration',
    ],
    mainFeatures: [
      'Automated OCR & structured JSON field extraction',
      'Confidence scoring with human review queues for edge cases',
      'Indexed internal knowledge bases with grounded citations',
      'Direct integration into relational and NoSQL operational stores',
    ],
    technologyStack: ['Python', 'AI Model APIs', 'MongoDB', 'PostgreSQL', 'AWS'],
    expectedBenefits: [
      'Compress document review and intake cycles dramatically',
      'Preserve auditability via confidence scoring and human checks',
      'Turn scattered unstructured files into searchable operational data',
    ],
  },
];

export const PRODUCT_DOMAINS: ProductDomain[] = [
  {
    id: 'opssuite',
    name: 'RVITians OpsSuite',
    category: 'Business Applications',
    availabilityNote: 'Customizable Platform Domain — Engineered & tailored per client deployment (not an off-the-shelf retail SaaS subscription).',
    tagline: 'A centralized workspace for managing everyday business activities.',
    purpose:
      'Provide organizations with a unified internal workspace replacing disconnected spreadsheets across operations, client management, scheduling, billing, and audit tracking.',
    description:
      'RVITians OpsSuite is our customizable business application foundation. It combines role-scoped workspaces, CRM/client portals, scheduling, automated PDF billing, and immutable audit timelines deployed in the cloud or on-premise.',
    features: [
      'Role-based employee workspaces',
      'CRM and client portals',
      'Scheduling',
      'Billing automation',
      'PDF reports',
      'Activity tracking',
      'Audit timelines',
    ],
    architectureOverview:
      'Modular MVC/API service core with normalized relational storage, role-permission middleware, asynchronous PDF/report worker, and responsive web UI.',
    userRoles: ['Executive Admin', 'Operations Manager', 'Finance & Billing Lead', 'Team Member', 'External Client'],
    useCases: [
      'Service firms coordinating client deliverables and milestone invoicing',
      'Operations teams centralizing daily scheduling and internal task handoffs',
      'Organizations requiring on-premise hosting for strict data residency',
    ],
    integrations: ['Email/SMTP relays', 'Payment gateways', 'Accounting exports', 'REST APIs & webhooks'],
    deploymentApproach: 'Cloud and on-premise, depending on implementation.',
    customizationPossibilities:
      'Custom database fields, bespoke approval chains, branded PDF invoice templates, and custom SSO/directory connectors.',
  },
  {
    id: 'cloudpulse',
    name: 'RVITians CloudPulse',
    category: 'SaaS Products',
    availabilityNote: 'Platform Architecture Domain — Blueprint foundation for building custom multi-tenant SaaS products.',
    tagline: 'A platform architecture for subscription-based software.',
    purpose:
      'Accelerate the engineering of commercial multi-tenant SaaS applications with built-in tenant data isolation, onboarding, subscription seats, metering, and APIs.',
    description:
      'RVITians CloudPulse captures our core architectural patterns for subscription SaaS platforms—ensuring tenant isolation, clean workspace provisioning, seat licensing, and extensible webhook ecosystems from day one.',
    features: [
      'Multi-tenant architecture',
      'Organization-specific data isolation',
      'Self-service onboarding',
      'Subscription billing',
      'Seat management',
      'Usage metering',
      'REST APIs',
      'Webhooks',
    ],
    architectureOverview:
      'Tenant-aware API gateway enforcing row/schema isolation, metering event collectors, subscription state machine, and React workspace shell.',
    userRoles: ['Platform Super-Admin', 'Tenant Organization Owner', 'Workspace Admin', 'Standard Seat User', 'API Consumer'],
    useCases: [
      'Founders launching B2B subscription software products',
      'Enterprises packaging internal software tools for external partners',
      'Vertical SaaS platforms requiring per-workspace seat & usage billing',
    ],
    integrations: ['Stripe / Razorpay billing webhooks', 'OAuth 2.0 / OIDC', 'Transactional email providers', 'External BI tools'],
    deploymentApproach: 'Containerized multi-region or single-region AWS / Azure cloud infrastructure.',
    customizationPossibilities:
      'Tailored pricing tiers, custom usage metering dimensions, white-label organization domains, and bespoke domain modules.',
  },
  {
    id: 'nexus-core',
    name: 'RVITians Nexus Core',
    category: 'Enterprise Solutions',
    availabilityNote: 'Enterprise Platform Domain — Designed for custom organizational implementation and integration.',
    tagline: 'A connected enterprise application ecosystem.',
    purpose:
      'Unite complex enterprise departments, approval hierarchies, analytics warehouses, and external ERPs inside a governance-first application backbone.',
    description:
      'RVITians Nexus Core models our enterprise engineering architecture: centralized SSO, strict role governance, high-throughput relational databases, multi-stage approvals, and orchestrated API bridges.',
    features: [
      'Role-based access',
      'SSO',
      'Enterprise databases',
      'Approval workflows',
      'ERP integrations',
      'Analytics warehouses',
      'API orchestration',
    ],
    architectureOverview:
      'Spring Boot / modular service layer with SAML/OIDC SSO integration, PostgreSQL transactional clusters, event bus, and analytical read replicas.',
    userRoles: ['CIO / Enterprise Architect', 'Department Head', 'Compliance Auditor', 'Procurement Specialist', 'Partner Vendor'],
    useCases: [
      'Multi-branch organizations unifying disparate regional databases',
      'Large enterprises needing centralized policy and approval governance',
      'Legacy ERP ecosystems requiring a modern orchestration layer',
    ],
    integrations: ['Enterprise Identity Providers (SAML/OIDC)', 'SAP / Tally / Legacy ERPs', 'Data Warehouses', 'Audit SIEM streams'],
    deploymentApproach: 'Private VPC cloud deployment or dedicated enterprise cluster.',
    customizationPossibilities:
      'Custom organizational hierarchies, regulatory audit log retention rules, bespoke ERP connectors, and high-availability clustering.',
  },
  {
    id: 'flowengine',
    name: 'RVITians FlowEngine',
    category: 'Automation Tools',
    availabilityNote: 'Automation Platform Domain — Custom workflow and AI pipeline engineering framework.',
    tagline: 'Automate business workflows and repetitive tasks.',
    purpose:
      'Eliminate manual bottlenecks using event-driven triggers, scheduled synchronizers, OCR document routing, validation rules, and resilient retry queues.',
    description:
      'RVITians FlowEngine brings deterministic reliability and applied AI together—monitoring webhooks, parsing incoming documents, validating schemas, detecting anomalies, and retrying failed downstream syncs automatically.',
    features: [
      'Event triggers',
      'Scheduled synchronization',
      'Webhook automation',
      'OCR',
      'Automated validation',
      'Document routing',
      'Anomaly detection',
      'Retry mechanisms',
    ],
    architectureOverview:
      'Python/Node asynchronous task queues backed by dead-letter queues, rule evaluation workers, OCR/LLM extractors, and structured observability logs.',
    userRoles: ['Automation Engineer', 'Operations Reviewer', 'Finance Validator', 'System Integrator'],
    useCases: [
      'Automated intake and verification of vendor invoices and KYC PDFs',
      'Scheduled inventory and order sync across e-commerce and ERP tools',
      'Alerting workflows triggered by operational anomalies',
    ],
    integrations: ['CRM & ERP webhooks', 'Cloud object storage', 'AI / OCR model APIs', 'Slack / Email notification channels'],
    deploymentApproach: 'Containerized worker services on AWS, Azure, or private Docker hosts.',
    customizationPossibilities:
      'Custom extraction schemas, confidence thresholds, bespoke routing predicates, and domain-specific human review queues.',
  },
  {
    id: 'launchpad',
    name: 'RVITians LaunchPad',
    category: 'Custom Digital Platforms',
    availabilityNote: 'Ecosystem Platform Domain — End-to-end custom digital platform engineering foundation.',
    tagline: 'A complete digital ecosystem for businesses.',
    purpose:
      'Deliver cohesive multi-sided digital platforms combining customer portals, vendor portals, web apps, mobile apps, real-time messaging, and scalable API backends.',
    description:
      'RVITians LaunchPad represents our full-ecosystem build capability—connecting web and Android/iOS surfaces to unified APIs, real-time notifications, and cloud-native scaling tailored to your business model.',
    features: [
      'Customer portals',
      'Vendor portals',
      'Web applications',
      'Android and iOS applications',
      'API backends',
      'Live chat',
      'Real-time notifications',
      'Cloud-native scaling',
    ],
    architectureOverview:
      'Unified API & WebSocket backend powering React web portals and React Native Android/iOS mobile clients with scalable cloud storage and push infrastructure.',
    userRoles: ['Platform Operator', 'Customer', 'Vendor / Service Partner', 'Support Moderator'],
    useCases: [
      'B2B/B2C service marketplaces connecting providers and buyers',
      'Multi-sided distribution ecosystems with mobile ordering & tracking',
      'Omnichannel customer engagement & support platforms',
    ],
    integrations: ['Payment gateways', 'Push notification services (FCM/APNs)', 'Maps & geolocation APIs', 'ERP/Inventory backends'],
    deploymentApproach: 'Cloud-native deployment with automated CI/CD across web, API, and mobile builds.',
    customizationPossibilities:
      'Complete custom UI/UX branding, multi-role onboarding rules, real-time messaging channels, and custom commission/billing logic.',
  },
];

export const TECH_CATEGORIES: readonly ('All' | TechCategory)[] = [
  'All',
  'Programming Languages',
  'Frameworks',
  'Data & AI',
  'Databases',
  'Backend Services',
  'Cloud & DevOps',
] as const;

export const TECH_ECOSYSTEM: TechItem[] = [
  { id: 'java', name: 'Java', category: 'Programming Languages', role: 'Languages' },
  { id: 'python', name: 'Python', category: 'Data & AI', role: 'Data & AI' },
  { id: 'r', name: 'R', category: 'Data & AI', role: 'Data Science' },
  { id: 'pandas', name: 'Pandas', category: 'Data & AI', role: 'Data Analytics' },
  { id: 'spark', name: 'Apache Spark', category: 'Data & AI', role: 'Big Data & BI' },
  { id: 'javascript', name: 'JavaScript', category: 'Programming Languages', role: 'Languages' },
  { id: 'typescript', name: 'TypeScript', category: 'Programming Languages', role: 'Languages' },
  { id: 'php', name: 'PHP', category: 'Programming Languages', role: 'Languages' },
  { id: 'react', name: 'React', category: 'Frameworks', role: 'Frameworks' },
  { id: 'nodejs', name: 'Node.js', category: 'Frameworks', role: 'Frameworks' },
  { id: 'springboot', name: 'Spring Boot', category: 'Frameworks', role: 'Frameworks' },
  { id: 'mysql', name: 'MySQL', category: 'Databases', role: 'Data & BaaS' },
  { id: 'postgresql', name: 'PostgreSQL', category: 'Databases', role: 'Data & Analytics' },
  { id: 'mongodb', name: 'MongoDB', category: 'Databases', role: 'Data & BaaS' },
  { id: 'firebase', name: 'Firebase', category: 'Backend Services', role: 'Data & BaaS' },
  { id: 'supabase', name: 'Supabase', category: 'Backend Services', role: 'Data & BaaS' },
  { id: 'aws', name: 'AWS', category: 'Cloud & DevOps', role: 'Cloud & Ops' },
  { id: 'azure', name: 'Azure', category: 'Cloud & DevOps', role: 'Cloud & Ops' },
  { id: 'docker', name: 'Docker', category: 'Cloud & DevOps', role: 'Cloud & Ops' },
  { id: 'github', name: 'GitHub', category: 'Cloud & DevOps', role: 'Cloud & Ops' },
];

export const LIFECYCLE_STAGES: ProcessStage[] = [
  {
    step: '01',
    title: 'Listen & Discover',
    summary: 'We sit down with you to understand your goals, daily friction points, and what success truly looks like for your team.',
    focus: ['Friendly discovery conversations', 'Workflow & pain-point mapping', 'Clear scope & realistic goals'],
    outcome: 'Shared clarity on what we are building',
  },
  {
    step: '02',
    title: 'Plan Together',
    summary: 'We shape the architecture, data structure, and milestones in plain language—so there are zero surprises down the road.',
    focus: ['Right-sized stack selection', 'Clean data & API planning', 'Step-by-step milestone roadmap'],
    outcome: 'A clear, agreed blueprint',
  },
  {
    step: '03',
    title: 'Design With Empathy',
    summary: 'We craft clean, welcoming screens and interactive flows you can click through before heavy engineering begins.',
    focus: ['Calm, intuitive user flows', 'Interactive clickable prototypes', 'Accessibility & mobile polish'],
    outcome: 'A design your team feels excited about',
  },
  {
    step: '04',
    title: 'Build in the Open',
    summary: 'We write clean, peer-reviewed code in steady sprints and share real progress early so you are always in the loop.',
    focus: ['Clean, maintainable code', 'Thoughtful security & privacy', 'Regular working previews'],
    outcome: 'Real software taking shape week by week',
  },
  {
    step: '05',
    title: 'Test Thoroughly',
    summary: 'We put every flow through its paces on phones, tablets, and desktops so launch day feels calm and confident.',
    focus: ['End-to-end feature checks', 'Desktop & mobile responsiveness', 'Security & edge-case testing'],
    outcome: 'A reliable, launch-ready release',
  },
  {
    step: '06',
    title: 'Launch Smoothly',
    summary: 'We handle hosting, HTTPS, backups, and handover carefully so your team can start using the product right away.',
    focus: ['Smooth release setup', 'SSL, backups & monitoring', 'Friendly team walkthrough'],
    outcome: 'Your product live in the real world',
  },
  {
    step: '07',
    title: 'Stay & Support',
    summary: 'We stick around after launch for updates, improvements, and quick help whenever your business evolves.',
    focus: ['Proactive health checks', 'Thoughtful new features', 'Responsive human support'],
    outcome: 'A long-term engineering partner',
  },
];

export const PORTFOLIO_FILTER_GROUPS = [
  'All',
  'Global Healthcare',
  'EdTech Platforms',
  'AgriTech & AI',
  'Cybersecurity & Forensics',
] as const;

export function resolvePortfolioImage(slugOrId: string, filterGroup?: string): { image: string; imageAlt: string } {
  const key = (slugOrId || '').toLowerCase();
  if (key.includes('medico')) {
    return {
      image: '/assets/portfolio/medico-overseas.jpg',
      imageAlt: 'Medico Overseas — Global Medical Assistance and Consultancy Platform',
    };
  }
  if (key.includes('timetable') || key.includes('scheduling')) {
    return {
      image: '/assets/portfolio/timetable-management.jpg',
      imageAlt: 'Timetable Management System — Academic Smart Scheduling Platform',
    };
  }
  if (key.includes('traya') || key.includes('lms') || key.includes('learning')) {
    return {
      image: '/assets/portfolio/traya-yukti-lms.jpg',
      imageAlt: 'Learning Management System (LMS) — Traya Yukti Core platform',
    };
  }
  if (key.includes('annadhatta') || key.includes('sarathi') || key.includes('smart-agriculture') || filterGroup === 'AgriTech & AI') {
    return {
      image: '/assets/portfolio/annadhatta-sarathi.jpg',
      imageAlt: 'ANNADHATTA SARATHI — Digital Field Assistant for smart agriculture',
    };
  }
  if (key.includes('meta') || key.includes('forensic') || key.includes('cyber-threat') || filterGroup === 'Cybersecurity & Forensics') {
    return {
      image: '/assets/portfolio/meta-extractor.jpg',
      imageAlt: 'MetaExtractor and Correlation — Digital Forensics and Metadata Suite',
    };
  }
  if (filterGroup === 'Global Healthcare') {
    return {
      image: '/assets/portfolio/medico-overseas.jpg',
      imageAlt: 'Medico Overseas — Global Medical Assistance and Consultancy Platform',
    };
  }
  if (filterGroup === 'EdTech Platforms') {
    return {
      image: '/assets/portfolio/traya-yukti-lms.jpg',
      imageAlt: 'Learning Management System (LMS) — Traya Yukti Core platform',
    };
  }
  return { image: cloudPlatformImg, imageAlt: 'RVITians custom software platform architecture' };
}

export function getPortfolioMediaFrame(
  slugOrId: string,
  variant: 'card' | 'coverflow' | 'modal' = 'card',
): { containerClass: string; imgClass: string } {
  const key = (slugOrId || '').toLowerCase();
  if (key.includes('medico')) {
    return {
      containerClass: 'bg-white',
      imgClass:
        variant === 'coverflow'
          ? 'w-full h-full object-contain pt-3 px-6 pb-9'
          : 'w-full h-full object-contain p-4',
    };
  }
  if (key.includes('timetable')) {
    return {
      containerClass: 'bg-white',
      imgClass:
        variant === 'coverflow'
          ? 'w-full h-full object-contain pt-2 px-6 pb-9'
          : 'w-full h-full object-contain p-2.5',
    };
  }
  if (key.includes('annadhatta') || key.includes('sarathi') || key.includes('smart-agriculture')) {
    return {
      containerClass: 'bg-white',
      imgClass:
        variant === 'coverflow'
          ? 'w-full h-full object-contain pt-4 px-5 pb-10'
          : 'w-full h-full object-contain p-4',
    };
  }
  if (key.includes('meta') || key.includes('forensic') || key.includes('cyber-threat')) {
    return {
      containerClass: 'bg-[#08101E]',
      imgClass:
        variant === 'coverflow'
          ? 'w-full h-full object-contain pt-4 px-4 pb-10'
          : 'w-full h-full object-contain p-4',
    };
  }
  return {
    containerClass: 'bg-slate-950',
    imgClass: 'w-full h-full object-cover object-center',
  };
}

export function getPortfolioOverlayFrame(
  slugOrId: string,
  variant: 'coverflow' | 'card' = 'coverflow',
): {
  cardBg: string;
  imgWrap: string;
  imgClass: string;
  isDarkSurface: boolean;
  footerScrim: string;
} {
  const key = (slugOrId || '').toLowerCase();
  if (key.includes('medico')) {
    return {
      cardBg: 'bg-[radial-gradient(circle_at_center,#ffffff_62%,#f0f6ff_100%)]',
      isDarkSurface: false,
      imgWrap:
        variant === 'coverflow'
          ? 'inset-x-0 top-0 bottom-[78px] overflow-hidden px-10 py-3 flex items-center justify-center'
          : 'inset-x-0 top-0 bottom-[74px] overflow-hidden px-8 py-3 flex items-center justify-center',
      imgClass: 'w-full h-full object-contain scale-[1.48]',
      footerScrim: 'border-t border-slate-200/80 bg-white/95',
    };
  }
  if (key.includes('timetable')) {
    return {
      cardBg: 'bg-[radial-gradient(circle_at_center,#ffffff_62%,#eef5ff_100%)]',
      isDarkSurface: false,
      imgWrap:
        variant === 'coverflow'
          ? 'inset-x-0 top-0 bottom-[78px] overflow-hidden px-8 py-3 flex items-center justify-center'
          : 'inset-x-0 top-0 bottom-[74px] overflow-hidden px-6 py-3 flex items-center justify-center',
      imgClass: 'w-full h-full object-contain',
      footerScrim: 'border-t border-slate-200/80 bg-white/95',
    };
  }
  if (key.includes('annadhatta') || key.includes('sarathi') || key.includes('smart-agriculture')) {
    return {
      cardBg: 'bg-[radial-gradient(circle_at_center,#ffffff_62%,#f0fdf4_100%)]',
      isDarkSurface: false,
      imgWrap:
        variant === 'coverflow'
          ? 'inset-x-0 top-0 bottom-[78px] overflow-hidden px-9 py-4 flex items-center justify-center'
          : 'inset-x-0 top-0 bottom-[74px] overflow-hidden px-7 py-4 flex items-center justify-center',
      imgClass: 'w-full h-full object-contain',
      footerScrim: 'border-t border-slate-200/80 bg-white/95',
    };
  }
  if (key.includes('meta') || key.includes('forensic') || key.includes('cyber-threat')) {
    return {
      cardBg: 'bg-[radial-gradient(ellipse_at_center,#102348_0%,#060C18_78%)]',
      isDarkSurface: true,
      imgWrap:
        variant === 'coverflow'
          ? 'inset-x-0 top-0 bottom-[78px] overflow-hidden px-5 py-4 flex items-center justify-center'
          : 'inset-x-0 top-0 bottom-[74px] overflow-hidden px-4 py-4 flex items-center justify-center',
      imgClass: 'w-full h-full object-contain rounded-xl',
      footerScrim: 'border-t border-sky-400/20 bg-[#070E1C]/95',
    };
  }
  return {
    cardBg: 'bg-[#060C18]',
    isDarkSurface: true,
    imgWrap: 'inset-0 overflow-hidden',
    imgClass: 'w-full h-full object-cover object-top',
    footerScrim: 'bg-gradient-to-t from-[#040916]/95 via-[#040916]/78 to-transparent pt-8',
  };
}

export const PORTFOLIO_CASE_STUDIES: PortfolioCaseStudy[] = [
  {
    id: 'medico-overseas',
    slug: 'medico-overseas',
    name: 'Medico Overseas',
    classification: 'Featured Build',
    categoryLabel: 'Global Medical Assistance & Consultancy Platform',
    filterGroup: 'Global Healthcare',
    summary:
      'RVITIANS helped to build and launch a consultancy for the students in contributing Global Medical Assistance Platform. The accessible Medico Overseas content specifically features country-based architectures, empowering aspiring medical students globally.',
    problemContext:
      'Aspiring medical students exploring accredited universities abroad needed a transparent, structured pathway to compare countries, check admission eligibility, estimate tuition, and coordinate visa workflows without fragmented guidance.',
    technicalImplementation:
      'Built by RVITians engineers with a custom country-based university architecture, structured eligibility & tuition estimation workflows, SEO-ready pages, and an automated 24/7 student consultation desk.',
    features: [
      'Country-Based University Architecture',
      '15+ Countries & 500+ Students Assisted',
      'Admission Eligibility & Tuition Guidance',
      '24/7 Student Support & Visa Workflow',
    ],
    stack: ['PHP', 'MySQL', 'JavaScript', 'Structured SEO', 'SSL Cloud'],
    teamMembers: [...DEFAULT_PORTFOLIO_TEAM_MAP['medico-overseas']],
    image: '/assets/portfolio/medico-overseas.jpg',
    imageAlt: 'Medico Overseas — Global Medical Assistance and Consultancy Platform',
  },
  {
    id: 'timetable-management',
    slug: 'timetable-management',
    name: 'Timetable Management System',
    classification: 'Featured Build',
    categoryLabel: 'Academic Smart Scheduling Platform',
    filterGroup: 'EdTech Platforms',
    summary:
      'A web-based application that helps educational institutions create, manage, update, and explore class and faculty timetables efficiently. It organizes schedules for different years, sections, subjects, faculty, classrooms, and labs in one centralized platform—reducing manual work and avoiding scheduling conflicts.',
    problemContext:
      'Universities and multi-department colleges struggled with manual spreadsheet drafting, double-booked faculty or lab rooms, and slow timetable updates across academic years and sections.',
    technicalImplementation:
      'Engineered with an automated conflict-prevention scheduling engine that balances faculty availability, lab allocations, lecture hall capacities, and department/year matrix views serving 5,000+ daily students with zero scheduling clashes.',
    features: [
      'Automated Conflict Prevention Engine',
      'Department, Year & Section Matrix Views',
      'Faculty, Classroom & Lab Allocation',
      '90% Faster Drafting & Instant Updates',
    ],
    stack: ['PHP', 'MySQL', 'JavaScript', 'REST APIs', 'Responsive UI'],
    teamMembers: [...DEFAULT_PORTFOLIO_TEAM_MAP['timetable-management']],
    image: '/assets/portfolio/timetable-management.jpg',
    imageAlt: 'Timetable Management System — Academic Smart Scheduling Platform',
  },
  {
    id: 'traya-yukti-lms',
    slug: 'traya-yukti-lms',
    name: 'Learning Management System (LMS)',
    classification: 'Featured Build',
    categoryLabel: 'Traya Yukti Core · EdTech & Career OS',
    filterGroup: 'EdTech Platforms',
    summary:
      'An LMS software platform used to create, manage, deliver, and track learning and training activities online. It allows students to access educational content, interactive code labs, and AI tutoring while teachers and instructors manage courses, assignments, tests, certifications, and student progress.',
    problemContext:
      'Institutions and technical bootcamps needed one cohesive cloud-native learning lifecycle uniting structured courses, browser-based coding practice, automated assessments, and verified certification tracking.',
    technicalImplementation:
      'Architected around a 6-stage learning pipeline (Learn → Practice → Test → Track Progress → Complete → Get Certified) with embedded cloud code sandboxes (Python, JavaScript, Java), automated rubric grading, AI Tutor support, and progress analytics.',
    features: [
      '6-Stage Pipeline: Learn, Practice, Test & Certify',
      'AI Tutor & Interactive Code Labs',
      'Automated Grading & Rubric Feedback',
      'Student Progress & Career OS Analytics',
    ],
    stack: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Cloud Sandboxes'],
    teamMembers: [...DEFAULT_PORTFOLIO_TEAM_MAP['traya-yukti-lms']],
    image: '/assets/portfolio/traya-yukti-lms.jpg',
    imageAlt: 'Learning Management System (LMS) — Traya Yukti Core platform',
  },
  {
    id: 'annadhatta-sarathi',
    slug: 'annadhatta-sarathi',
    name: 'ANNADHATTA SARATHI',
    classification: 'Featured Build',
    categoryLabel: 'Digital Field Assistant & Smart Agriculture',
    filterGroup: 'AgriTech & AI',
    summary:
      'ANNADHATTA SARATHI is a smart digital platform designed to support farmers by providing easy access to agricultural information, intelligent AI assistance, crop health guidance, and field-level decision support through a single welcoming platform.',
    problemContext:
      'Farmers often have to piece together soil pH insights, local weather alerts, crop health advisories, and field yield guidance across disconnected sources.',
    technicalImplementation:
      'Built as an accessible AgriTech web and mobile-friendly assistant uniting soil pH & weather telemetry, crop health diagnostics, AI-guided agricultural Q&A, and actionable field decision support.',
    features: [
      'Agri Insights & Soil pH Guidance',
      'Crop Health & Field Yield Tracking',
      'AI Agricultural Field Assistant',
      'Weather-Aware Decision Support',
    ],
    stack: ['Python', 'AI APIs', 'React', 'REST APIs', 'Cloud Services'],
    teamMembers: [...DEFAULT_PORTFOLIO_TEAM_MAP['annadhatta-sarathi']],
    image: '/assets/portfolio/annadhatta-sarathi.jpg',
    imageAlt: 'ANNADHATTA SARATHI — Digital Field Assistant for smart agriculture',
  },
  {
    id: 'meta-extractor',
    slug: 'meta-extractor',
    name: 'MetaExtractor & Correlation',
    classification: 'Featured Build',
    categoryLabel: 'Cybersecurity & Digital Forensics Suite',
    filterGroup: 'Cybersecurity & Forensics',
    summary:
      'MetaExtractor & Correlation is a cybersecurity-focused web application that automatically extracts and analyses metadata from images, documents, PDFs, videos, and other digital files—revealing creation and modification timestamps, author details, software and device info, EXIF/GPS location data, and cryptographic hashes.',
    problemContext:
      'Digital investigators and security analysts need a fast, tamper-safe workflow to inspect multi-format evidence files, verify SHA-256 hash integrity, and correlate hidden device, GPS, and author artifacts across files.',
    technicalImplementation:
      'Engineered around a 5-stage forensic analysis pipeline (Extract Metadata → EXIF / GPS → Device Info → Hash Integrity → Correlation) automating SHA-256 verification and cross-file relationship mapping.',
    features: [
      'Multi-Format Metadata Extraction (PDF, Media, Docs)',
      'EXIF / GPS & Device Fingerprint Analysis',
      'SHA-256 Cryptographic Hash Integrity',
      'Cross-File Forensic Correlation Pipeline',
    ],
    stack: ['Python', 'TypeScript', 'React', 'EXIF Forensic Parsers', 'SHA-256'],
    teamMembers: [...DEFAULT_PORTFOLIO_TEAM_MAP['meta-extractor']],
    image: '/assets/portfolio/meta-extractor.jpg',
    imageAlt: 'MetaExtractor and Correlation — Digital Forensics and Metadata Suite',
  },
];

export const CAREER_TRACKS: CareerRoleTrack[] = [
  {
    id: 'fullstack',
    title: 'Full-Stack Software Engineer',
    arrangement: 'Full-time · Hybrid / Remote',
    summary:
      'Design and build end-to-end web platforms, resilient APIs, and normalized relational databases powering custom software and enterprise systems.',
    skills: ['PHP', 'Java', 'Python', 'TypeScript', 'Node.js', 'Backend architecture', 'Database development'],
    responsibilities: [
      'Architect modular backend services and clean database schemas',
      'Build accessible, high-contrast frontend workflows aligned with system requirements',
      'Write unit/integration checks and participate in peer code reviews',
      'Collaborate directly on deployment, security validation, and post-launch optimization',
    ],
  },
  {
    id: 'data-scientist-analytics',
    title: 'Data Scientist & Analytics Specialist',
    arrangement: 'Full-time · Hybrid / Remote',
    summary:
      'Engineer predictive ML models, automated multi-source ETL pipelines, and executive business intelligence analytics systems with Python, R, Pandas, and Apache Spark.',
    skills: ['Python', 'R', 'Pandas', 'Apache Spark', 'PostgreSQL', 'Predictive ML', 'BI Analytics'],
    responsibilities: [
      'Build automated ETL ingestion pipelines and validated analytical data warehouses',
      'Train and evaluate predictive forecasting and anomaly detection models',
      'Develop executive KPI dashboards and automated business intelligence reporting',
      'Collaborate with cloud and backend engineers on model deployment and data quality',
    ],
  },
  {
    id: 'frontend-mobile',
    title: 'Frontend & Mobile Engineer',
    arrangement: 'Full-time · Hybrid / Remote',
    summary:
      'Craft responsive web interfaces and cross-platform Android/iOS mobile experiences prioritized for speed, accessibility, and fluid usability.',
    skills: ['React', 'React Native', 'HTML', 'CSS', 'JavaScript', 'Responsive development', 'Mobile application development'],
    responsibilities: [
      'Translate product design systems into clean, reusable React and React Native components',
      'Implement offline-tolerant mobile data flows and reliable API synchronization',
      'Ensure cross-browser responsiveness and keyboard/screen-reader accessibility',
      'Optimize bundle performance, rendering efficiency, and mobile touch interactions',
    ],
  },
  {
    id: 'ui-ux-designer',
    title: 'Product & UI/UX Designer',
    arrangement: 'Full-time · Hybrid / Remote',
    summary:
      'Turn complex domain requirements into intuitive user journeys, wireframes, interactive prototypes, and cohesive light/dark design systems.',
    skills: ['User research', 'Wireframing', 'Prototyping', 'Design systems', 'User journeys', 'Interface design'],
    responsibilities: [
      'Map user flows and information architecture for multi-role software products',
      'Produce wireframes, interactive prototypes, and clean UI component libraries',
      'Partner closely with engineers to preserve visual precision and accessibility in production',
      'Refine interfaces through usability reviews and heuristic audits',
    ],
  },
];

export const CONTACT_SERVICE_DROPDOWN = [
  'Custom Software Development',
  'Website Development',
  'Mobile Application Development',
  'Enterprise Application Development',
  'AI & Machine Learning',
  'Cloud Solutions',
  'API Development',
  'UI/UX Design',
  'ERP & Automation',
  'Digital Transformation',
  'Data Science, Data Analytics & Business Analytics',
  'IT Consulting',
  'Other',
] as const;

export const PRIVACY_SECTIONS = [
  {
    title: '1. Information Collected',
    body: 'RVITians collects information only when you voluntarily provide it through our project inquiry or career submission forms, alongside minimal technical metadata necessary to operate and secure the website.',
  },
  {
    title: '2. Personal & Contact Form Information',
    body: 'When you submit an inquiry or talent application, we collect your name, email address, phone number, optional organization name, selected service or track, optional portfolio/resume URL, and project or background notes.',
  },
  {
    title: '3. Technical Metadata',
    body: 'Standard server request handling may process transient technical metadata such as submission timestamps, browser request headers, and theme preferences stored locally in your browser (light/dark mode).',
  },
  {
    title: '4. Purpose of Data Collection & Processing',
    body: 'Submitted details are processed strictly to perform technical triage, respond to project or consulting enquiries, evaluate career introductions, and plan potential engineering discovery discussions.',
  },
  {
    title: '5. Data Security & Retention',
    body: 'Inquiries are validated server-side with spam protection and stored in restricted backend storage. We retain inquiry records only as long as reasonably required for business communication, compliance, or engagement setup.',
  },
  {
    title: '6. Third-Party Services & Non-Sale Commitment',
    body: 'RVITians does not sell, rent, or trade personal information to advertisers or data brokers. Infrastructure hosting providers process data strictly on our behalf to serve the website reliably.',
  },
  {
    title: '7. Your Rights & Contact',
    body: 'You may request access, correction, or deletion of personal details submitted through this website by contacting ravilla.vamsikrishna@gmail.com or calling +91 99512 22238.',
  },
];

export const TERMS_SECTIONS = [
  {
    title: '1. Acceptance of Terms',
    body: 'By accessing or using https://rvitians.com/, you agree to be bound by these Terms & Conditions and our Privacy Policy. If you do not agree, please discontinue use of the website.',
  },
  {
    title: '2. Website Usage & Content',
    body: 'This website is provided for informational and business communication purposes regarding RVITians software engineering services, solutions, and platform capabilities. You agree not to misuse forms, automate spam, or attempt unauthorized access to backend systems.',
  },
  {
    title: '3. Intellectual Property',
    body: 'All brand identity elements, copy, diagrams, design systems, and original technical materials presented on this website belong to RVITians unless otherwise noted and may not be reproduced commercially without prior written consent.',
  },
  {
    title: '4. Product & Service Descriptions',
    body: 'Descriptions of customizable platform domains (such as OpsSuite, CloudPulse, Nexus Core, FlowEngine, and LaunchPad) and portfolio showcase examples illustrate architectural capabilities and engineering patterns rather than binding public SaaS SLA offers.',
  },
  {
    title: '5. Commercial Agreements (MSAs & SOWs)',
    body: 'All actual software development, product customization, licensing, consulting, and support engagements are governed exclusively by separate written Master Services Agreements (MSAs) and Statements of Work (SOWs) executed between RVITians and the client.',
  },
  {
    title: '6. Confidentiality & External Links',
    body: 'Information shared prior to an NDA should avoid proprietary trade secrets where unnecessary; mutual confidentiality obligations are formalized in engagement contracts. External links referenced for convenience are outside RVITians control.',
  },
  {
    title: '7. Limitation of Liability',
    body: 'To the maximum extent permitted by law, RVITians provides website materials on an "as-is" informational basis and shall not be liable for indirect or consequential damages arising from website browsing.',
  },
  {
    title: '8. Applicable Law & Dispute Resolution',
    body: 'These terms are governed by the laws of India, with courts in Andhra Pradesh holding jurisdiction subject to applicable dispute resolution provisions in formal client agreements. Legal counsel should confirm final formal wording prior to commercial execution.',
  },
];

export interface HomeStoryCase {
  id: string;
  name: string;
  title: string;
  domain: string;
  summary: string;
  architectureNote: string;
  highlights: string[];
  stack: string[];
  image: string;
  imageAlt: string;
}

export const HOME_STORIES_SHOWCASE: HomeStoryCase[] = PORTFOLIO_CASE_STUDIES.map((proj) => ({
  id: proj.id,
  name: proj.name,
  title: `${proj.name} – ${proj.categoryLabel}`,
  domain: proj.filterGroup,
  summary: proj.summary,
  architectureNote: proj.technicalImplementation,
  highlights: proj.features,
  stack: proj.stack,
  image: proj.image,
  imageAlt: proj.imageAlt,
}));

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-services',
    question: 'What can RVITians help us build?',
    answer:
      'We build custom web apps, mobile apps for Android and iOS, business automation & ERP tools, AI-assisted document workflows, data analytics dashboards, cloud setups, and clean UI/UX—all tailored around how your team actually works.',
  },
  {
    id: 'faq-location',
    question: 'Where is the RVITians team based?',
    answer:
      'We are based in Guntur, Andhra Pradesh, India, and collaborate smoothly with founders and teams everywhere through hybrid and remote workflows.',
  },
  {
    id: 'faq-approach',
    question: 'What is it like to start a project with you?',
    answer:
      'It starts with a friendly, zero-pressure conversation. From there we walk through seven clear steps—Listen & Discover, Plan Together, Design With Empathy, Build in the Open, Test Thoroughly, Launch Smoothly, and Stay & Support—so you always know where things stand.',
  },
  {
    id: 'faq-technologies',
    question: 'What technologies do you work with?',
    answer:
      'We use proven, modern tools including React, TypeScript, Node.js, Python, Java, Spring Boot, PHP, PostgreSQL, MySQL, MongoDB, Firebase, Supabase, AWS, Azure, and Docker—always picking what fits your goals best.',
  },
  {
    id: 'faq-ai',
    question: 'Can you add practical AI features to our workflows?',
    answer:
      'Yes! We focus on genuinely useful AI—like reading invoices and PDFs automatically, answering questions from your internal docs, or flagging unusual patterns—always keeping your team in control.',
  },
  {
    id: 'faq-legacy',
    question: 'Can you help us modernize an older system without breaking daily work?',
    answer:
      'Absolutely. We take a careful, step-by-step approach so your team never gets disrupted while we upgrade older tools and databases into faster, cleaner cloud software.',
  },
  {
    id: 'faq-contact',
    question: 'How do we reach out to talk through an idea?',
    answer:
      'Drop us a note in the contact form, email ravilla.vamsikrishna@gmail.com, call or WhatsApp +91 99512 22238, or chat through your idea on our scoping board—we love hearing what you are thinking of building.',
  },
  {
    id: 'faq-difference',
    question: 'What makes working with RVITians feel different?',
    answer:
      'You talk directly with the people designing and writing your software. We care deeply about clarity, craft, honest timelines, and staying helpful long after launch day.',
  },
];

