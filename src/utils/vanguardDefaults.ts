import type {
  VanguardHighlightItem,
  VanguardIconKey,
  VanguardSquadData,
} from '../types/rvitians.ts';

export const VANGUARD_ICON_KEYS: readonly VanguardIconKey[] = [
  'laptop',
  'server',
  'palette',
  'cogs',
  'code',
  'cpu',
  'sparkles',
  'shield',
] as const;

export const VANGUARD_HIGHLIGHT_ICONS: readonly VanguardHighlightItem['iconKey'][] = [
  'server',
  'award',
  'shield',
  'sparkles',
] as const;

/**
 * Allows only safe http/https URLs or relative in-app paths starting with a single '/'.
 * Explicitly blocks protocol-relative URLs ('//...'), javascript:, data:, vbscript:, etc.
 */
export function sanitizeVanguardLinkUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 320) return '';

  // Allow safe internal SPA paths like /portfolio, /chat, /about#vanguard-dev
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    if (/[\s<>'"]/.test(trimmed)) return '';
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function sanitizeVanguardAvatarUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 360) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !/[\s<>'"]/.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function buildDefaultVanguardSquad(timestamp = '2026-11-23T00:00:00.000Z'): VanguardSquadData {
  return {
    isVisible: true,
    eyebrow: 'Vanguard Engineering Fellowship',
    title: 'Vanguard RVIT Core Development Squad',
    subtitle:
      'Our hand-picked core engineering fellowship—mentored directly under executive leadership to architect, build, and steward real production platforms with warmth, precision, and lasting craft.',
    mentor: {
      badge: 'Founder & Executive Mentor',
      name: 'Shri R. Vamsi Krishna',
      role: 'Chairman, RV Institute of Technology Autonomous',
      statement:
        'Directly mentoring our core developers to architect and deliver live enterprise software for real organizations—uniting calm engineering standards, human-centered design, and zero-downtime craft.',
      pledge: '100% Active Executive Mentorship',
      avatarUrl: '',
      ctaLabel: 'Start a Project With Our Squad',
      ctaUrl: '/chat',
    },
    highlights: [
      {
        id: 'vg-hl-infra',
        iconKey: 'server',
        title: 'Production Enterprise Infrastructure',
        description:
          'Vanguard developers deploy on high-uptime production cloud environments, stewarding live client web traffic with calm reliability and zero-downtime standards.',
      },
      {
        id: 'vg-hl-stipend',
        iconKey: 'award',
        title: 'Monthly Performance Stipend',
        description:
          'To honor on-call engineering dedication and stewardship of complex production codebases, core developers receive recurring monthly stipends and executive recognition.',
      },
    ],
    members: [
      {
        id: 'vg-maha-lakshmi',
        name: 'Maha Lakshmi K.',
        role: 'Lead Full-Stack Architect',
        cohort: 'B.Tech CSE · 3rd Year',
        bio: 'Architect of the RVIT CMS & Student Portal. Crafts reliable PHP 8.2 platforms, clean MySQL database schemas, and modular backend APIs built to grow smoothly.',
        specialties: ['PHP 8.2', 'MySQL Architecture', 'Modular APIs'],
        builtTitle: 'RVIT CMS & LMS',
        builtUrl: '/portfolio',
        githubUrl: 'https://github.com/rvitians',
        linkedinUrl: 'https://www.linkedin.com/company/rvitians/',
        portfolioUrl: '/portfolio',
        avatarUrl: '',
        iconKey: 'laptop',
        displayOrder: 1,
        isFeatured: true,
        status: 'active',
        updatedAt: timestamp,
      },
      {
        id: 'vg-k-manoj',
        name: 'K. Manoj',
        role: 'Senior Systems Engineer',
        cohort: 'B.Tech CSE · 3rd Year',
        bio: 'Specializes in secure database query optimization, resilient REST APIs, and high-efficiency backend server engineering that stays dependable under real load.',
        specialties: ['Query Optimization', 'REST APIs', 'Server Performance'],
        builtTitle: 'Exam & Result Portal',
        builtUrl: '/portfolio',
        githubUrl: 'https://github.com/rvitians',
        linkedinUrl: 'https://www.linkedin.com/company/rvitians/',
        portfolioUrl: '/portfolio',
        avatarUrl: '',
        iconKey: 'server',
        displayOrder: 2,
        isFeatured: true,
        status: 'active',
        updatedAt: timestamp,
      },
      {
        id: 'vg-m-venkat-sai',
        name: 'M. Venkat Sai',
        role: 'UI/UX & Frontend Specialist',
        cohort: 'B.Tech CSE · 3rd Year',
        bio: 'Crafts welcoming CSS design systems, reusable web components, and smooth micro-interactive layouts that make every product feel natural and effortless.',
        specialties: ['Design Systems', 'Web Components', 'Micro-Interactions'],
        builtTitle: 'RVIT Design System v3',
        builtUrl: '/portfolio',
        githubUrl: 'https://github.com/rvitians',
        linkedinUrl: 'https://www.linkedin.com/company/rvitians/',
        portfolioUrl: '/portfolio',
        avatarUrl: '',
        iconKey: 'palette',
        displayOrder: 3,
        isFeatured: true,
        status: 'active',
        updatedAt: timestamp,
      },
      {
        id: 'vg-sai-kumar-m',
        name: 'Sai Kumar M.',
        role: 'Full-Stack & DevOps Engineer',
        cohort: 'B.Tech CSE · 3rd Year',
        bio: 'DevOps deployment lead overseeing SSL hardening, structured SEO architecture, and zero-downtime cloud launches for live client web applications.',
        specialties: ['DevOps & SSL', 'Structured SEO', 'Live Deployments'],
        builtTitle: 'Medical Overseas Web App',
        builtUrl: '/portfolio',
        githubUrl: 'https://github.com/rvitians',
        linkedinUrl: 'https://www.linkedin.com/company/rvitians/',
        portfolioUrl: '/portfolio',
        avatarUrl: '',
        iconKey: 'cogs',
        displayOrder: 4,
        isFeatured: true,
        status: 'active',
        updatedAt: timestamp,
      },
    ],
    updatedAt: timestamp,
  };
}
