export type CrewAccessRole = 'super_admin' | 'admin' | 'team_leader' | 'crm' | 'member';

export interface TeamGroupRecord {
  id: string;
  name: string;
  projectName: string;
  status?: 'available' | 'on_project';
  leaderRollNumber: string;
  memberRollNumbers: string[];
  createdAt?: string;
}

export interface DailyProjectReport {
  id: string;
  date: string;
  teamId: string;
  teamName: string;
  projectName: string;
  submittedByRoll: string;
  submittedByName: string;
  summary: string;
  blockers: string;
  progressPercent: number;
  submittedAt: string;
}

export interface AttendanceRecord {
  rollNumber: string;
  date: string;
  status: 'present' | 'absent';
  markedAt?: string;
}

export interface TeamMemberRecord {
  id: string;
  name: string;
  rollNumber: string;
  year?: '1st Year' | '2nd Year' | '3rd Year' | '4th Year' | '';
  branch?: 'CSE' | 'CSE - AIML' | 'CSE - DS' | '';
  role: string;
  accessRole?: CrewAccessRole;
  isCrm?: boolean;
  workMode?: 'team' | 'solo' | 'both';
  soloProjects?: string[];
  department: 'Engineering' | 'Cloud & DevOps' | 'AI & Data' | 'Design & Product' | 'Operations';
  email: string;
  phone: string;
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl?: string;
  bio?: string;
  location: string;
  skills: string[];
  currentProject: string;
  status: 'available' | 'in_sprint' | 'focus_mode' | 'on_leave';
}

export const RVIT_TEAM_ROSTER: TeamMemberRecord[] = [
  {
    id: 'tm-vg-1',
    name: 'Maha Lakshmi K.',
    rollNumber: 'RVIT-VG-001',
    year: '4th Year',
    branch: 'CSE',
    role: 'Lead Full-Stack Architect',
    department: 'Engineering',
    email: 'mahalakshmi@rvitians.com',
    phone: '',
    githubUrl: 'https://github.com/rvitians',
    linkedinUrl: 'https://www.linkedin.com/company/rvitians/',
    location: 'Guntur, AP',
    skills: ['PHP 8.2', 'MySQL Architecture', 'Modular APIs'],
    currentProject: 'Unassigned',
    status: 'available',
  },
  {
    id: 'tm-vg-2',
    name: 'K. Manoj',
    rollNumber: 'RVIT-VG-002',
    year: '4th Year',
    branch: 'CSE',
    role: 'Senior Systems Engineer',
    department: 'Engineering',
    email: 'manoj.k@rvitians.com',
    phone: '',
    githubUrl: 'https://github.com/rvitians',
    linkedinUrl: 'https://www.linkedin.com/company/rvitians/',
    location: 'Guntur, AP',
    skills: ['REST APIs', 'Query Tuning', 'Security Hardening'],
    currentProject: 'Unassigned',
    status: 'available',
  },
  {
    id: 'tm-vg-3',
    name: 'M. Venkat Sai',
    rollNumber: 'RVIT-VG-003',
    year: '4th Year',
    branch: 'CSE',
    role: 'UI/UX & Frontend Specialist',
    department: 'Design & Product',
    email: 'venkatsai@rvitians.com',
    phone: '',
    githubUrl: 'https://github.com/rvitians',
    linkedinUrl: 'https://www.linkedin.com/company/rvitians/',
    location: 'Guntur, AP',
    skills: ['Design Systems', 'Web Components', 'Micro-Interactions'],
    currentProject: 'Unassigned',
    status: 'available',
  },
  {
    id: 'tm-vg-4',
    name: 'Sai Kumar M.',
    rollNumber: 'RVIT-VG-004',
    year: '4th Year',
    branch: 'CSE',
    role: 'Full-Stack & DevOps Engineer',
    department: 'Cloud & DevOps',
    email: 'saikumar@rvitians.com',
    phone: '',
    githubUrl: 'https://github.com/rvitians',
    linkedinUrl: 'https://www.linkedin.com/company/rvitians/',
    location: 'Guntur, AP',
    skills: ['Apache SSL', 'Structured SEO', 'Live Deployments'],
    currentProject: 'Unassigned',
    status: 'available',
  },
  {
    id: 'tm-24HU1A05C6',
    name: 'K. Hari Chandra Sekhar',
    rollNumber: '24HU1A05C6',
    year: '3rd Year',
    branch: 'CSE',
    role: 'Tech Admin',
    accessRole: 'admin',
    workMode: 'team',
    department: 'Engineering',
    email: '',
    phone: '',
    githubUrl: '',
    linkedinUrl: '',
    location: 'Guntur, AP',
    skills: ['System Administration', 'Full-Stack Engineering', 'Team Operations'],
    currentProject: 'Unassigned',
    status: 'available',
  },
  {
    id: 'tm-24HU1A05D2',
    name: 'M. Sai Vardhan',
    rollNumber: '24HU1A05D2',
    year: '3rd Year',
    branch: 'CSE',
    role: 'Tech Admin',
    accessRole: 'admin',
    workMode: 'team',
    department: 'Engineering',
    email: '',
    phone: '',
    githubUrl: '',
    linkedinUrl: '',
    location: 'Guntur, AP',
    skills: ['System Administration', 'Backend Architecture', 'Team Operations'],
    currentProject: 'Unassigned',
    status: 'available',
  },
  {
    id: 'tm-24HU1A05D9',
    name: 'Muhammad Ayyoob Sheik',
    rollNumber: '24HU1A05D9',
    year: '3rd Year',
    branch: 'CSE',
    role: 'HR & Operations Admin',
    accessRole: 'admin',
    workMode: 'team',
    department: 'Operations',
    email: '',
    phone: '',
    githubUrl: '',
    linkedinUrl: '',
    location: 'Guntur, AP',
    skills: ['HR Operations', 'Attendance & People Ops', 'Recruitment'],
    currentProject: 'Unassigned',
    status: 'available',
  },
  {
    id: 'tm-24HU1A4220',
    name: 'Kavya Gunataka',
    rollNumber: '24HU1A4220',
    year: '3rd Year',
    branch: 'CSE - AIML',
    role: 'Team Member',
    department: 'AI & Data',
    email: '',
    phone: '',
    githubUrl: '',
    linkedinUrl: '',
    location: 'Guntur, AP',
    skills: [],
    currentProject: 'Unassigned',
    status: 'available',
  },
  {
    id: 'tm-24HU1A42E1',
    name: 'KOMALSAI PODA',
    rollNumber: '24HU1A42E1',
    year: '3rd Year',
    branch: 'CSE - AIML',
    role: 'Team Leader · Fantastic Four',
    accessRole: 'team_leader',
    workMode: 'team',
    department: 'AI & Data',
    email: '',
    phone: '',
    githubUrl: '',
    linkedinUrl: '',
    location: 'Guntur, AP',
    skills: [],
    currentProject: 'Unassigned',
    status: 'available',
  },
  {
    id: 'tm-25HU1A05B3',
    name: 'DANIEL',
    rollNumber: '25HU1A05B3',
    year: '3rd Year',
    branch: 'CSE',
    role: 'Team Member',
    department: 'Engineering',
    email: '',
    phone: '',
    githubUrl: '',
    linkedinUrl: '',
    location: 'Guntur, AP',
    skills: [],
    currentProject: 'Unassigned',
    status: 'available',
  },
  {
    id: 'tm-24HU1A42A4',
    name: 'Raviteja Javvadi',
    rollNumber: '24HU1A42A4',
    year: '3rd Year',
    branch: 'CSE - AIML',
    role: 'Team Member',
    department: 'AI & Data',
    email: '',
    phone: '',
    githubUrl: '',
    linkedinUrl: '',
    location: 'Guntur, AP',
    skills: [],
    currentProject: 'Unassigned',
    status: 'available',
  },
  {
    id: 'tm-24HU1A42D8',
    name: 'Pendyala Sanjay',
    rollNumber: '24HU1A42D8',
    year: '3rd Year',
    branch: 'CSE - AIML',
    role: 'Team Member',
    department: 'AI & Data',
    email: '',
    phone: '',
    githubUrl: '',
    linkedinUrl: '',
    location: 'Guntur, AP',
    skills: [],
    currentProject: 'Unassigned',
    status: 'available',
  },
  {
    id: 'tm-24HU1A05I6',
    name: 'Syed Ahad',
    rollNumber: '24HU1A05I6',
    year: '3rd Year',
    branch: 'CSE',
    role: 'Team Member',
    department: 'Engineering',
    email: '',
    phone: '',
    githubUrl: '',
    linkedinUrl: '',
    location: 'Guntur, AP',
    skills: [],
    currentProject: 'Unassigned',
    status: 'available',
  },
  {
    id: 'tm-24HU1A4273',
    name: 'Vurlaganti Nagamani',
    rollNumber: '24HU1A4273',
    year: '3rd Year',
    branch: 'CSE - AIML',
    role: 'Team Member',
    department: 'AI & Data',
    email: '',
    phone: '',
    githubUrl: '',
    linkedinUrl: '',
    location: 'Guntur, AP',
    skills: [],
    currentProject: 'Unassigned',
    status: 'available',
  },
  {
    id: 'tm-24HU1A44A7',
    name: 'SK Jafurulla',
    rollNumber: '24HU1A44A7',
    year: '3rd Year',
    branch: 'CSE - DS',
    role: 'Team Member',
    department: 'AI & Data',
    email: '',
    phone: '',
    githubUrl: '',
    linkedinUrl: '',
    location: 'Guntur, AP',
    skills: [],
    currentProject: 'Unassigned',
    status: 'available',
  },
  {
    id: 'tm-24HU1A05F2',
    name: 'Pathan Rabbani',
    rollNumber: '24HU1A05F2',
    year: '3rd Year',
    branch: 'CSE',
    role: 'Team Leader · R-Nova',
    accessRole: 'team_leader',
    workMode: 'team',
    department: 'Engineering',
    email: '',
    phone: '',
    githubUrl: '',
    linkedinUrl: '',
    location: 'Guntur, AP',
    skills: [],
    currentProject: 'Unassigned',
    status: 'available',
  },
  {
    id: 'tm-24HU1A42F8',
    name: 'Shaik Muhammad Asad',
    rollNumber: '24HU1A42F8',
    year: '3rd Year',
    branch: 'CSE - AIML',
    role: 'Team Member · Fantastic Four',
    accessRole: 'member',
    workMode: 'team',
    department: 'AI & Data',
    email: '',
    phone: '',
    githubUrl: '',
    linkedinUrl: '',
    location: 'Guntur, AP',
    skills: [],
    currentProject: 'Unassigned',
    status: 'available',
  },
];

export const INITIAL_TEAM_GROUPS: TeamGroupRecord[] = [
  {
    id: 'team-r-nova',
    name: 'R-Nova',
    projectName: '',
    status: 'available',
    leaderRollNumber: '24HU1A05F2',
    memberRollNumbers: ['24HU1A05F2', '24HU1A05I6', '24HU1A44A7', '24HU1A4220'],
    createdAt: '2026-11-28T00:00:00.000Z',
  },
  {
    id: 'team-fantastic-four',
    name: 'Fantastic Four',
    projectName: '',
    status: 'available',
    leaderRollNumber: '24HU1A42E1',
    memberRollNumbers: ['24HU1A42E1', '24HU1A42F8', '25HU1A05B3', '24HU1A4273'],
    createdAt: '2026-11-28T00:00:00.000Z',
  },
  {
    id: 'team-vanguard-core',
    name: 'Vanguard Core Squad',
    projectName: '',
    status: 'available',
    leaderRollNumber: 'RVIT-VG-001',
    memberRollNumbers: ['RVIT-VG-001', 'RVIT-VG-002', 'RVIT-VG-003', 'RVIT-VG-004'],
    createdAt: '2026-11-28T00:00:00.000Z',
  },
];

export const DEFAULT_PORTFOLIO_TEAM_MAP: Record<string, string[]> = {
  'medico-overseas': ['Pathan Rabbani'],
  'timetable-management': ['K. Manoj', 'Maha Lakshmi K.', 'M. Venkat Sai'],
  'automated-educational-timetable-platform': ['K. Manoj', 'Maha Lakshmi K.', 'M. Venkat Sai'],
  'traya-yukti-lms': ['Vanguard Core Squad'],
  'enterprise-learning-management-system': ['Vanguard Core Squad'],
  'annadhatta-sarathi': ['R-Nova'],
  'smart-agriculture-farm-intelligence': ['R-Nova'],
  'meta-extractor': ['K. Hari Chandra Sekhar', 'M. Sai Vardhan', 'K. Manoj', 'Sai Kumar M.'],
  'cyber-threat-detection-security-suite': ['K. Hari Chandra Sekhar', 'M. Sai Vardhan', 'K. Manoj', 'Sai Kumar M.'],
  'nexusops-client-operations-portal': ['Fantastic Four'],
  'tradevelocity-b2b-ordering': ['Muhammad Ayyoob Sheik', 'Raviteja Javvadi', 'Pendyala Sanjay'],
};

const VANGUARD_ROLE_MAP: Record<string, string> = {
  'maha lakshmi k.': 'UI/UX & Frontend Architect',
  'k. manoj': 'Core Systems & Security Engineer',
  'm. venkat sai': 'Full-Stack & Cloud Engineer',
  'sai kumar m.': 'Product & Platform Engineer',
  'shri r. vamsi krishna': 'Mentor & Chief Architect',
  'r-nova': 'RVITians Delivery Team · 4 Members',
  'fantastic four': 'RVITians Delivery Team · 4 Members',
  'vanguard core squad': 'RVITians Core Squad · 4 Members',
};

export function getDefaultTeamForProject(slug: string): string[] {
  const key = (slug || '').trim().toLowerCase();
  return DEFAULT_PORTFOLIO_TEAM_MAP[key]
    ? [...DEFAULT_PORTFOLIO_TEAM_MAP[key]]
    : ['RVITians Engineering Pod'];
}

export function getTeamRoleByName(name: string): string {
  const normalized = name.trim().toLowerCase();
  if (VANGUARD_ROLE_MAP[normalized]) return VANGUARD_ROLE_MAP[normalized];
  const found = RVIT_TEAM_ROSTER.find((m) => m.name.toLowerCase() === normalized);
  return found ? found.role : 'RVITians Engineering Team';
}

export function classifyPortfolioBuilders(
  teamMembers: string[] | undefined,
  teamGroups: TeamGroupRecord[] = INITIAL_TEAM_GROUPS,
): {
  mode: 'team' | 'individual';
  teams: TeamGroupRecord[];
  individuals: string[];
  label: string;
} {
  const raw = Array.isArray(teamMembers)
    ? teamMembers.map((m) => m.trim()).filter(Boolean)
    : [];
  const teamsByName = new Map(teamGroups.map((t) => [t.name.trim().toLowerCase(), t]));
  const matchedTeams: TeamGroupRecord[] = [];
  const individuals: string[] = [];

  for (const entry of raw) {
    const teamMatch = teamsByName.get(entry.toLowerCase());
    if (teamMatch) {
      matchedTeams.push(teamMatch);
    } else {
      individuals.push(entry);
    }
  }

  const mode: 'team' | 'individual' = matchedTeams.length > 0 ? 'team' : 'individual';
  const label =
    matchedTeams.length > 0 && individuals.length === 0
      ? `Team: ${matchedTeams.map((t) => t.name).join(', ')}`
      : raw.length > 0
        ? `Built by ${raw.join(', ')}`
        : 'Built by RVITians Engineering Pod';

  return { mode, teams: matchedTeams, individuals, label };
}
