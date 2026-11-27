export interface RvitServiceOption {
  id: string;
  title: string;
  shortDesc: string;
  platform: string;
  starterFeatures: string[];
}

export const RVIT_SERVICE_OPTIONS: RvitServiceOption[] = [
  {
    id: 'website-development',
    title: 'Website Development',
    shortDesc: 'Business websites, e-commerce stores, and online booking or ordering portals',
    platform: 'RVITians LaunchPad',
    starterFeatures: ['Responsive storefront', 'Online payments & checkout', 'Admin content dashboard', 'Booking & inquiry forms'],
  },
  {
    id: 'custom-software-development',
    title: 'Custom Software Development',
    shortDesc: 'Tailor-made web platforms, SaaS applications, and internal workflow tools',
    platform: 'RVITians CloudPulse',
    starterFeatures: ['Role-based access control', 'Custom workflow modules', 'Analytics & reporting dashboard', 'User authentication & accounts'],
  },
  {
    id: 'mobile-application-development',
    title: 'Mobile Application Development',
    shortDesc: 'Android & iOS apps for customers or field teams with offline sync & alerts',
    platform: 'RVITians LaunchPad',
    starterFeatures: ['Android & iOS mobile app', 'Push notifications', 'Offline-first sync', 'User accounts & profile'],
  },
  {
    id: 'erp-business-automation',
    title: 'ERP & Business Automation',
    shortDesc: 'Billing, GST invoicing, inventory, approvals, clinic/school & operations portals',
    platform: 'RVITians OpsSuite',
    starterFeatures: ['Inventory & stock tracking', 'Automated billing & invoicing', 'Role-based staff permissions', 'Daily reports & approvals'],
  },
  {
    id: 'enterprise-application-development',
    title: 'Enterprise Application Development',
    shortDesc: 'Multi-branch, multi-department systems with governance and audit trails',
    platform: 'RVITians OpsSuite',
    starterFeatures: ['Multi-branch management', 'Enterprise SSO authentication', 'Audit logs & compliance', 'Department dashboards'],
  },
  {
    id: 'ai-machine-learning',
    title: 'AI & Machine Learning',
    shortDesc: 'Document OCR, intelligent assistants, workflow automation & predictive models',
    platform: 'RVITians FlowEngine',
    starterFeatures: ['Document OCR & extraction', 'AI assistant / chatbot', 'Automated workflow routing', 'Smart insights & predictions'],
  },
  {
    id: 'cloud-solutions',
    title: 'Cloud Solutions',
    shortDesc: 'AWS / Azure infrastructure, cloud migration, DevOps & automated scaling',
    platform: 'RVITians CloudPulse',
    starterFeatures: ['AWS / Azure cloud setup', 'CI/CD deployment pipeline', 'Automated backups & monitoring', 'High-availability scaling'],
  },
  {
    id: 'api-development-integration',
    title: 'API Development & Integration',
    shortDesc: 'Connect payment gateways, CRMs, ERPs, WhatsApp & third-party platforms',
    platform: 'RVITians Nexus Core',
    starterFeatures: ['REST APIs & webhooks', 'Payment gateway integration', 'CRM / ERP data sync', 'Automated event notifications'],
  },
  {
    id: 'ui-ux-design',
    title: 'UI/UX Design',
    shortDesc: 'Wireframes, interactive Figma prototypes, product redesigns & design systems',
    platform: 'RVITians LaunchPad',
    starterFeatures: ['User flows & wireframes', 'Interactive Figma prototype', 'Complete UI redesign', 'Reusable design system'],
  },
  {
    id: 'digital-transformation',
    title: 'Digital Transformation',
    shortDesc: 'Modernize legacy software and paper/spreadsheet processes into cloud systems',
    platform: 'RVITians Nexus Core',
    starterFeatures: ['Legacy system migration', 'Paper-to-digital workflows', 'Unified staff portal', 'Data migration & cleanup'],
  },
  {
    id: 'data-analytics',
    title: 'Data Science, Data Analytics & Business Analytics',
    shortDesc: 'Executive KPI dashboards, automated reporting pipelines & sales forecasting',
    platform: 'RVITians CloudPulse',
    starterFeatures: ['Executive KPI dashboard', 'Automated report exports', 'Data pipeline integration', 'Trend & demand forecasting'],
  },
  {
    id: 'it-consulting',
    title: 'IT Consulting',
    shortDesc: 'Architecture reviews, technology roadmaps, security audits & product strategy',
    platform: 'RVITians Nexus Core',
    starterFeatures: ['Technical architecture audit', 'Product & tech roadmap', 'Stack selection guidance', 'Security & scale review'],
  },
];

export function findServiceOptionByTitle(title: string): RvitServiceOption | undefined {
  const lower = title.trim().toLowerCase();
  return RVIT_SERVICE_OPTIONS.find(
    (s) => s.title.toLowerCase() === lower || s.title.toLowerCase().includes(lower),
  );
}

export interface GuidedChoice {
  id: string;
  label: string;
  hint?: string;
  action: 'send' | 'wizard-start' | 'wizard-audience' | 'wizard-goal';
  value: string;
}

export const INITIAL_GUIDED_CHOICES: GuidedChoice[] = [
  {
    id: 'path-web',
    label: 'Website or Online Store',
    hint: 'Business site, e-commerce, or bookings',
    action: 'send',
    value: 'I want to build a website or online platform for my customers',
  },
  {
    id: 'path-mobile',
    label: 'Mobile App (Android & iOS)',
    hint: 'Customer app or field-team app',
    action: 'send',
    value: 'I want to build a mobile app for Android and iOS',
  },
  {
    id: 'path-erp',
    label: 'Business & ERP Automation',
    hint: 'Billing, inventory, clinic, school, or internal ops',
    action: 'send',
    value: 'I need software to manage our internal billing, operations, and daily workflows',
  },
  {
    id: 'path-ai-cloud',
    label: 'AI, Cloud, APIs or Analytics',
    hint: 'Automation, integrations, cloud, or KPI dashboards',
    action: 'send',
    value: 'I am interested in AI automation, cloud infrastructure, API integrations, or data analytics',
  },
  {
    id: 'path-unsure',
    label: "Not sure which service fits — guide me",
    hint: 'Answer 2 quick questions and I will match the right RVITians service',
    action: 'wizard-start',
    value: 'not-sure',
  },
];

export const WIZARD_AUDIENCE_CHOICES: GuidedChoice[] = [
  {
    id: 'aud-customers',
    label: 'My customers / public users',
    hint: 'People browsing, buying, or booking with us',
    action: 'wizard-audience',
    value: 'customers',
  },
  {
    id: 'aud-team',
    label: 'My internal team / staff',
    hint: 'Managing operations, billing, data, or workflows',
    action: 'wizard-audience',
    value: 'team',
  },
  {
    id: 'aud-both',
    label: 'Both customers & my team',
    hint: 'Customer experience connected to a staff admin portal',
    action: 'wizard-audience',
    value: 'both',
  },
];

export function getWizardGoalChoices(audience: string): GuidedChoice[] {
  if (audience === 'customers') {
    return [
      {
        id: 'goal-site',
        label: 'Sell products, showcase services, or take bookings online',
        hint: 'Matches Website Development',
        action: 'wizard-goal',
        value: 'Website Development',
      },
      {
        id: 'goal-mobile',
        label: 'Put an app on customers’ phones (Android & iOS)',
        hint: 'Matches Mobile Application Development',
        action: 'wizard-goal',
        value: 'Mobile Application Development',
      },
      {
        id: 'goal-uiux',
        label: 'Redesign or prototype a better user experience first',
        hint: 'Matches UI/UX Design',
        action: 'wizard-goal',
        value: 'UI/UX Design',
      },
      {
        id: 'goal-saas',
        label: 'Launch a custom SaaS or subscription web product',
        hint: 'Matches Custom Software Development',
        action: 'wizard-goal',
        value: 'Custom Software Development',
      },
    ];
  }
  if (audience === 'team') {
    return [
      {
        id: 'goal-erp',
        label: 'Manage billing, inventory, staff, or daily operations',
        hint: 'Matches ERP & Business Automation',
        action: 'wizard-goal',
        value: 'ERP & Business Automation',
      },
      {
        id: 'goal-ai',
        label: 'Automate documents, data entry, or repetitive work with AI',
        hint: 'Matches AI & Machine Learning',
        action: 'wizard-goal',
        value: 'AI & Machine Learning',
      },
      {
        id: 'goal-analytics',
        label: 'Track KPIs, reports, and business performance dashboards',
        hint: 'Matches Data Science, Data Analytics & Business Analytics',
        action: 'wizard-goal',
        value: 'Data Science, Data Analytics & Business Analytics',
      },
      {
        id: 'goal-modernize',
        label: 'Move off paper, spreadsheets, or legacy systems to the cloud',
        hint: 'Matches Digital Transformation',
        action: 'wizard-goal',
        value: 'Digital Transformation',
      },
      {
        id: 'goal-consulting',
        label: 'Get expert technical advice & architecture roadmap first',
        hint: 'Matches IT Consulting',
        action: 'wizard-goal',
        value: 'IT Consulting',
      },
    ];
  }
  return [
    {
      id: 'goal-both-custom',
      label: 'Custom web platform with customer portal + staff admin',
      hint: 'Matches Custom Software Development',
      action: 'wizard-goal',
      value: 'Custom Software Development',
    },
    {
      id: 'goal-both-mobile',
      label: 'Mobile app for users + cloud dashboard for staff',
      hint: 'Matches Mobile Application Development',
      action: 'wizard-goal',
      value: 'Mobile Application Development',
    },
    {
      id: 'goal-both-enterprise',
      label: 'Multi-branch enterprise system across teams & clients',
      hint: 'Matches Enterprise Application Development',
      action: 'wizard-goal',
      value: 'Enterprise Application Development',
    },
    {
      id: 'goal-both-api',
      label: 'Connect our existing apps, payments, CRM & ERP together',
      hint: 'Matches API Development & Integration',
      action: 'wizard-goal',
      value: 'API Development & Integration',
    },
    {
      id: 'goal-both-cloud',
      label: 'Scale & host our platform reliably on AWS or Azure',
      hint: 'Matches Cloud Solutions',
      action: 'wizard-goal',
      value: 'Cloud Solutions',
    },
  ];
}
