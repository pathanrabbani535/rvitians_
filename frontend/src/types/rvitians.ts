export type AppRoute =
  | '/'
  | '/about'
  | '/services'
  | '/solutions'
  | '/products'
  | '/portfolio'
  | '/buildx'
  | '/careers'
  | '/contact'
  | '/chat'
  | '/admin'
  | '/crew'
  | '/privacy'
  | '/terms'
  | '/sitemap';

export interface RouteSeoMeta {
  route: AppRoute;
  title: string;
  description: string;
  keywords: string;
  canonicalPath: string;
}

export interface AcronymLetter {
  id: string;
  letter: string;
  word: string;
  note?: string;
  description: string;
}

export interface CoreCapability {
  id: string;
  title: string;
  summary: string;
  points: string[];
}

export interface ServiceDetail {
  id: string;
  number: string;
  title: string;
  tagline: string;
  description: string;
  problemsAddressed: string[];
  capabilities: string[];
  technologies: string[];
  deliverables: string[];
  useCases: string[];
  exampleHighlight?: string;
  relatedServiceIds: string[];
}

export interface SolutionDetail {
  id: string;
  number: string;
  title: string;
  outcome: string;
  problemStatement: string;
  proposedSolution: string;
  architectureOverview: string;
  capabilities: string[];
  mainFeatures: string[];
  technologyStack: string[];
  expectedBenefits: string[];
}

export interface ProductDomain {
  id: string;
  name: string;
  category: string;
  availabilityNote: string;
  tagline: string;
  purpose: string;
  description: string;
  features: string[];
  architectureOverview: string;
  userRoles: string[];
  useCases: string[];
  integrations: string[];
  deploymentApproach: string;
  customizationPossibilities: string;
}

export type TechCategory =
  | 'Programming Languages'
  | 'Frameworks'
  | 'Data & AI'
  | 'Databases'
  | 'Backend Services'
  | 'Cloud & DevOps';

export interface TechItem {
  id: string;
  name: string;
  category: TechCategory;
  role: string;
}

export interface ProcessStage {
  step: string;
  title: string;
  summary: string;
  focus: string[];
  outcome: string;
}

export interface PortfolioCaseStudy {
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
  liveUrl?: string;
  githubUrl?: string;
  image: string;
  imageAlt: string;
}

export interface AdvantageItem {
  title: string;
  description: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface CareerRoleTrack {
  id: string;
  title: string;
  arrangement: string;
  summary: string;
  skills: string[];
  responsibilities: string[];
}

export type ProjectRequestStatus =
  | 'submitted'
  | 'reviewing'
  | 'accepted'
  | 'questions_sent'
  | 'declined';

export type TriageAction = 'ACCEPT' | 'ASK_QUESTIONS' | 'DECLINE';

export interface AttachmentMeta {
  name: string;
  sizeLabel: string;
}

export type ConversationStage =
  | 'GREETING'
  | 'PROJECT_DISCOVERY'
  | 'BUSINESS_PURPOSE'
  | 'REQUIREMENTS_DISCOVERY'
  | 'REQUIREMENTS_CONFIRMATION'
  | 'LEAD_CAPTURE'
  | 'ENQUIRY_SUBMISSION'
  | 'COMPLETED';

export type LeadCaptureStep = 'none' | 'full_name' | 'business_name' | 'phone' | 'email' | 'done';

export interface ScopedProjectDraft {
  clientName: string;
  organization: string;
  email: string;
  phone: string;
  projectTitle: string;
  projectType: string;
  projectGoal: string;
  recommendedService: string;
  recommendedPlatform: string;
  features: string[];
  additionalRequirements: string;
  attachments: AttachmentMeta[];
  budgetRange: string;
  timeline: string;
  deploymentPreference: string;
  discoveryState?: {
    stage?: ConversationStage;
    conversationMode?: 'greeting' | 'advisory' | 'project_scoping' | 'quotation' | 'support';
    intent?: string;
    lastTopic?: string;
    lastUserQuestion?: string;
    projectCategory?: string;
    categoryLocked?: boolean;
    projectPurpose?: string;
    preferredLanguage?: 'en' | 'te' | 'hi';
    teluguStyle?: 'script' | 'transliteration';
    preferredTone?: 'respectful' | 'formal';
    answeredTopics?: string[];
    confirmedRequirements?: string[];
    summaryShown?: boolean;
    summaryConfirmed?: boolean;
    askedForName?: boolean;
    leadStep?: LeadCaptureStep;
    pendingEmailFix?: string;
    readyToConfirmEnquiry?: boolean;
    submissionStatus?: 'idle' | 'pending' | 'submitted' | 'failed';
    targetUsers?: string;
    integrations?: string[];
  };
}

export interface ChatTurnMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface ProjectThreadMessage {
  id: string;
  sender: 'client' | 'developer' | 'system';
  authorName: string;
  content: string;
  createdAt: string;
}

export interface ConceptualBrief {
  referenceId: string;
  generatedAt: string;
  executiveSummaryHtml: string;
  recommendedStack: string[];
  deliveryPhases: string[];
  riskAssessments: string[];
  suggestedPlatform: string;
}

export interface ProjectRequestRecord {
  referenceId: string;
  status: ProjectRequestStatus;
  draft: ScopedProjectDraft;
  payloadHash: string;
  createdAt: string;
  updatedAt: string;
  source?: string;
  conversationSummary?: string;
  triageNote?: string;
  messages: ProjectThreadMessage[];
}

export interface RvitChatResponse {
  ok: boolean;
  reply: string;
  draft: ScopedProjectDraft;
  readyToSubmit: boolean;
  guardrailTriggered: boolean;
  suggestedReplies: string[];
  engineMode: 'gemini' | 'heuristic';
}

export type SocialPlatformId =
  | 'instagram'
  | 'facebook'
  | 'youtube'
  | 'github'
  | 'linkedin'
  | 'whatsapp';

export interface SocialLinkItem {
  id: SocialPlatformId;
  label: string;
  url: string;
  enabled: boolean;
}

export type VanguardIconKey =
  | 'laptop'
  | 'server'
  | 'palette'
  | 'cogs'
  | 'code'
  | 'cpu'
  | 'sparkles'
  | 'shield';

export interface VanguardMentorConfig {
  badge: string;
  name: string;
  role: string;
  statement: string;
  pledge: string;
  avatarUrl: string;
  ctaLabel: string;
  ctaUrl: string;
}

export interface VanguardHighlightItem {
  id: string;
  iconKey: 'server' | 'award' | 'shield' | 'sparkles';
  title: string;
  description: string;
}

export interface VanguardMemberRecord {
  id: string;
  name: string;
  role: string;
  cohort: string;
  bio: string;
  specialties: string[];
  builtTitle: string;
  builtUrl: string;
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
  avatarUrl: string;
  iconKey: VanguardIconKey;
  displayOrder: number;
  isFeatured: boolean;
  status: 'active' | 'hidden';
  updatedAt: string;
}

export interface VanguardSquadData {
  isVisible: boolean;
  eyebrow: string;
  title: string;
  subtitle: string;
  mentor: VanguardMentorConfig;
  highlights: VanguardHighlightItem[];
  members: VanguardMemberRecord[];
  updatedAt: string;
}


