export interface TeamMemberRecord {
  id: string;
  name: string;
  role: string;
  department: 'Engineering' | 'Cloud & DevOps' | 'AI & Data' | 'Design & Product' | 'Operations';
  email: string;
  location: string;
  skills: string[];
  currentProject: string;
  status: 'available' | 'in_sprint' | 'focus_mode' | 'on_leave';
}

export const RVIT_TEAM_ROSTER: TeamMemberRecord[] = [
  {
    id: 'tm-1',
    name: 'Vamsi Krishna Ravilla',
    role: 'Founder & Lead Architect',
    department: 'Engineering',
    email: 'ravilla.vamsikrishna@gmail.com',
    location: 'Guntur, AP',
    skills: ['System Architecture', 'TypeScript', 'Cloud Infrastructure'],
    currentProject: 'Traya Yukti Core (LMS)',
    status: 'in_sprint',
  },
  {
    id: 'tm-2',
    name: 'Ananya Reddy',
    role: 'Senior Full-Stack Engineer',
    department: 'Engineering',
    email: 'ananya.reddy@rvitians.com',
    location: 'Hyderabad, TS',
    skills: ['React', 'Node.js', 'PostgreSQL'],
    currentProject: 'Medico Overseas',
    status: 'in_sprint',
  },
  {
    id: 'tm-3',
    name: 'Karthikeya Sharma',
    role: 'Cloud & DevOps Lead',
    department: 'Cloud & DevOps',
    email: 'karthikeya.s@rvitians.com',
    location: 'Bengaluru, KA',
    skills: ['Kubernetes', 'Terraform', 'AWS / GCP'],
    currentProject: 'MetaExtractor & Correlation',
    status: 'available',
  },
  {
    id: 'tm-4',
    name: 'Meghana Rao',
    role: 'AI Systems Engineer',
    department: 'AI & Data',
    email: 'meghana.rao@rvitians.com',
    location: 'Guntur, AP',
    skills: ['LLM Workflows', 'Python', 'RAG Pipelines'],
    currentProject: 'ANNADHATTA SARATHI',
    status: 'focus_mode',
  },
  {
    id: 'tm-5',
    name: 'Pranav Kulkarni',
    role: 'Product Designer',
    department: 'Design & Product',
    email: 'pranav.k@rvitians.com',
    location: 'Pune, MH',
    skills: ['Design Systems', 'Figma', 'Interactive Prototyping'],
    currentProject: 'Timetable Management System',
    status: 'available',
  },
  {
    id: 'tm-6',
    name: 'Divya Sri',
    role: 'Talent & Operations Coordinator',
    department: 'Operations',
    email: 'divya.sri@rvitians.com',
    location: 'Guntur, AP',
    skills: ['Technical Recruiting', 'Client Onboarding', 'Sprint Ops'],
    currentProject: 'Medico Overseas',
    status: 'in_sprint',
  },
];

export const DEFAULT_PORTFOLIO_TEAM_MAP: Record<string, string[]> = {
  'medico-overseas': ['Sai Kumar M.', 'Maha Lakshmi K.', 'Vamsi Krishna Ravilla'],
  'timetable-management': ['K. Manoj', 'Maha Lakshmi K.', 'M. Venkat Sai'],
  'traya-yukti-lms': ['Maha Lakshmi K.', 'M. Venkat Sai', 'Vamsi Krishna Ravilla'],
  'annadhatta-sarathi': ['Meghana Rao', 'Sai Kumar M.', 'M. Venkat Sai'],
  'meta-extractor': ['K. Manoj', 'Sai Kumar M.', 'Vamsi Krishna Ravilla'],
};

const VANGUARD_ROLE_MAP: Record<string, string> = {
  'maha lakshmi k.': 'UI/UX & Frontend Architect',
  'k. manoj': 'Core Systems & Security Engineer',
  'm. venkat sai': 'Full-Stack & Cloud Engineer',
  'sai kumar m.': 'Product & Platform Engineer',
  'shri r. vamsi krishna': 'Mentor & Chief Architect',
};

export function getDefaultTeamForProject(slug: string): string[] {
  const key = (slug || '').trim().toLowerCase();
  return DEFAULT_PORTFOLIO_TEAM_MAP[key]
    ? [...DEFAULT_PORTFOLIO_TEAM_MAP[key]]
    : ['Vamsi Krishna Ravilla'];
}

export function getTeamRoleByName(name: string): string {
  const normalized = name.trim().toLowerCase();
  if (VANGUARD_ROLE_MAP[normalized]) return VANGUARD_ROLE_MAP[normalized];
  const found = RVIT_TEAM_ROSTER.find((m) => m.name.toLowerCase() === normalized);
  return found ? found.role : 'RVITians Engineering Team';
}
