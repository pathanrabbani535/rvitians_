import type {
  AppRoute,
  ConversationStage,
  LeadCaptureStep,
  RouteSeoMeta,
  ScopedProjectDraft,
  SocialLinkItem,
  SocialPlatformId,
  TriageAction,
  ProjectRequestStatus,
} from '../types/rvitians';

export interface ContactFormInput {
  fullName: string;
  email: string;
  phone: string;
  companyName: string;
  serviceRequired: string;
  projectDescription: string;
  websiteHoneypot?: string;
}

export interface CareerApplicationInput {
  fullName: string;
  email: string;
  phone: string;
  track: string;
  portfolioUrl: string;
  resumeSummary: string;
  websiteHoneypot?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^[+\d][\d\s().-]{6,20}$/;

export const MAX_TEXT_LENGTH = 4000;
export const MAX_SHORT_LENGTH = 160;

export const EMPTY_PROJECT_DRAFT: ScopedProjectDraft = {
  clientName: '',
  organization: '',
  email: '',
  phone: '',
  projectTitle: '',
  projectType: '',
  projectGoal: '',
  recommendedService: '',
  recommendedPlatform: '',
  features: [],
  additionalRequirements: '',
  attachments: [],
  budgetRange: '',
  timeline: '',
  deploymentPreference: 'Cloud (AWS / Azure)',
};

export const VALID_ROUTES: readonly AppRoute[] = [
  '/',
  '/about',
  '/services',
  '/solutions',
  '/products',
  '/portfolio',
  '/buildx',
  '/careers',
  '/contact',
  '/chat',
  '/admin',
  '/crew',
  '/privacy',
  '/terms',
  '/sitemap',
] as const;

export function normalizeRoutePath(pathname: string): AppRoute {
  const clean = pathname.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  let lower = clean.toLowerCase();
  if (lower.endsWith('.php')) {
    lower = lower.slice(0, -4) || '/';
  }
  if (lower === '/index') {
    return '/';
  }
  if (lower === '/start-project') {
    return '/chat';
  }
  if (lower === '/admin-console') {
    return '/admin';
  }
  if ((VALID_ROUTES as readonly string[]).includes(lower)) {
    return lower as AppRoute;
  }
  return '/';
}

export function sanitizeText(value: unknown, maxLength = MAX_TEXT_LENGTH): string {
  return String(value ?? '')
    .replace(/\u0000/g, '')
    .trim()
    .slice(0, maxLength);
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function validateContactForm(input: ContactFormInput): ValidationResult {
  const errors: Record<string, string> = {};

  if (input.websiteHoneypot && input.websiteHoneypot.trim().length > 0) {
    errors.form = 'Spam filter triggered. Submission rejected.';
    return { valid: false, errors };
  }

  const fullName = input.fullName.trim();
  const email = input.email.trim();
  const phone = input.phone.trim();
  const companyName = input.companyName.trim();
  const serviceRequired = input.serviceRequired.trim();
  const projectDescription = input.projectDescription.trim();

  if (!fullName) {
    errors.fullName = 'Full name is required.';
  } else if (fullName.length > MAX_SHORT_LENGTH) {
    errors.fullName = `Full name must be under ${MAX_SHORT_LENGTH} characters.`;
  }
  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_PATTERN.test(email) || email.length > MAX_SHORT_LENGTH) {
    errors.email = 'Enter a valid email address.';
  }
  if (!phone) {
    errors.phone = 'Phone number is required.';
  } else if (!PHONE_PATTERN.test(phone)) {
    errors.phone = 'Enter a valid phone number.';
  }
  if (companyName.length > MAX_SHORT_LENGTH) {
    errors.companyName = `Company name must be under ${MAX_SHORT_LENGTH} characters.`;
  }
  if (!serviceRequired) {
    errors.serviceRequired = 'Please select a service or inquiry area.';
  }
  if (!projectDescription || projectDescription.length < 10) {
    errors.projectDescription = 'Please describe your project or requirement (at least 10 characters).';
  } else if (projectDescription.length > MAX_TEXT_LENGTH) {
    errors.projectDescription = `Project description must be under ${MAX_TEXT_LENGTH} characters.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateCareerApplication(input: CareerApplicationInput): ValidationResult {
  const errors: Record<string, string> = {};

  if (input.websiteHoneypot && input.websiteHoneypot.trim().length > 0) {
    errors.form = 'Spam filter triggered. Submission rejected.';
    return { valid: false, errors };
  }

  const fullName = input.fullName.trim();
  const email = input.email.trim();
  const phone = input.phone.trim();
  const track = input.track.trim();
  const portfolioUrl = input.portfolioUrl.trim();
  const resumeSummary = input.resumeSummary.trim();

  if (!fullName) {
    errors.fullName = 'Full name is required.';
  } else if (fullName.length > MAX_SHORT_LENGTH) {
    errors.fullName = `Full name must be under ${MAX_SHORT_LENGTH} characters.`;
  }
  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_PATTERN.test(email) || email.length > MAX_SHORT_LENGTH) {
    errors.email = 'Enter a valid email address.';
  }
  if (!phone) {
    errors.phone = 'Phone number is required.';
  } else if (!PHONE_PATTERN.test(phone)) {
    errors.phone = 'Enter a valid phone number.';
  }
  if (!track) {
    errors.track = 'Please select a career track.';
  }
  if (portfolioUrl) {
    if (portfolioUrl.length > 500) {
      errors.portfolioUrl = 'URL must be under 500 characters.';
    } else {
      try {
        const parsed = new URL(portfolioUrl);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          errors.portfolioUrl = 'Portfolio or resume link must start with http:// or https://.';
        }
      } catch {
        errors.portfolioUrl = 'Enter a valid URL (for example, https://github.com/username).';
      }
    }
  }
  if (!resumeSummary || resumeSummary.length < 20) {
    errors.resumeSummary = 'Please share a brief summary of your engineering background (at least 20 characters).';
  } else if (resumeSummary.length > MAX_TEXT_LENGTH) {
    errors.resumeSummary = `Summary must be under ${MAX_TEXT_LENGTH} characters.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateProjectSubmission(draft: ScopedProjectDraft): ValidationResult {
  const errors: Record<string, string> = {};
  if (!draft.clientName.trim()) {
    errors.clientName = 'Client name is required before submitting.';
  }
  const emailTrimmed = draft.email.trim();
  const phoneTrimmed = draft.phone.trim();
  const hasValidEmail = Boolean(emailTrimmed && EMAIL_PATTERN.test(emailTrimmed));
  const hasValidPhone = Boolean(phoneTrimmed && PHONE_PATTERN.test(phoneTrimmed));

  if (emailTrimmed && !hasValidEmail) {
    errors.email = 'Enter a valid email address for project updates.';
  } else if (!hasValidEmail && !hasValidPhone) {
    errors.email = 'A valid email address or phone number is required for project updates.';
  }
  if (phoneTrimmed && !hasValidPhone) {
    errors.phone = 'Enter a valid phone number.';
  }
  if (!draft.projectGoal.trim() || draft.projectGoal.trim().length < 10) {
    errors.projectGoal = 'Describe the primary project goal (at least 10 characters).';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function formatReferenceId(date: Date, sequence: number, prefix = 'RVT'): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const seq = String(Math.max(1, sequence)).padStart(prefix === 'RVIT' ? 5 : 4, '0');
  return `${prefix}-${yyyy}${mm}${dd}-${seq}`;
}

export function formatRvitReferenceId(date: Date, sequence: number): string {
  const yyyy = date.getUTCFullYear();
  const seq = String(Math.max(1, sequence)).padStart(5, '0');
  return `RVIT-${yyyy}-${seq}`;
}

export function filterByCategory<T extends { category?: string; filterGroup?: string }>(
  items: T[],
  selected: string,
): T[] {
  if (!selected || selected === 'All' || selected === 'All Categories') {
    return items;
  }
  return items.filter((item) => item.category === selected || item.filterGroup === selected);
}

export function mapTriageActionToStatus(action: TriageAction): ProjectRequestStatus {
  switch (action) {
    case 'ACCEPT':
      return 'accepted';
    case 'ASK_QUESTIONS':
      return 'questions_sent';
    case 'DECLINE':
      return 'declined';
  }
}

export function isSensitiveInternalQuery(message: string): boolean {
  const lower = message.toLowerCase();
  return /\b(employee count|how many employees|how many rvitians|how many developers|how many students|number of rvitians|number of developers|headcount|staff count|internal salary|hourly rate|pricing sheet|private rate card|exact price|how much does it cost|admin password|api key|source code leak|secret token)\b/i.test(
    lower,
  );
}

const THINKING_INDICATORS: RegExp[] = [
  /\b(?:okay|ok|alright|now),\s*let['’]?s\s*see\b/i,
  /\b(?:thinking\s*process|thought\s*process|internal\s*monologue|chain\s+of\s+thought|analysis:|reasoning\s*steps?:)\b/i,
  /\bthe\s+(?:user|client)\s+(?:has\s+)?(?:mentioned|said|wants|replied|responded|provided|shared|described|confirmed|repeated)\b/i,
  /\b(?:according\s+to\s+the\s+rules|the\s+instructions\s+say|the\s+system\s+says|already\s+known\s+context|per\s+the\s+instructions)\b/i,
  /\b(?:step-by-step\s+collection\s+process|looking\s+back:)\b/i,
  /^(?:user|client|assistant|system):\s*/i,
];

const CLIENT_OPENER_REGEX =
  /^(?:(?:hi|hello|hey|greetings|welcome|thanks?|thank\s+you|great|got\s+it|awesome|wonderful|noted|understood|nice|sounds|lovely|sure)\b|could\s+you\b|what\s+(?:is|features)\b)/i;

export function cleanAssistantReply(replyText: unknown): string | null {
  if (!replyText || typeof replyText !== 'string') return null;

  let cleaned = replyText
    .replace(/<(?:think|thought|reasoning|reflection|internal|planning)>[\s\S]*?<\/(?:think|thought|reasoning|reflection|internal|planning)>/gi, '')
    .replace(/^<(?:think|thought|reasoning|reflection|internal|planning)>[\s\S]*?(?:$|(?=\n\n(?:Hi|Hello|Hey|Welcome|Thanks|Thank\s+you|[A-Z][a-z]+,)))/i, '')
    .replace(/```(?:thought|thinking|reasoning)[\s\S]*?```/gi, '')
    .trim();

  if (!cleaned) return null;

  const isThinkingParagraph = (p: string): boolean =>
    !p || THINKING_INDICATORS.some((pat) => pat.test(p));

  const paragraphs = cleaned
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (paragraphs.length === 0) return null;

  if (isThinkingParagraph(paragraphs[0])) {
    const idx = paragraphs.findIndex(
      (p) => !isThinkingParagraph(p) && CLIENT_OPENER_REGEX.test(p),
    );
    if (idx === -1) return null;
    const kept = paragraphs.slice(idx).filter((p) => !isThinkingParagraph(p));
    if (kept.length === 0) return null;
    cleaned = kept.join('\n\n').trim();
  } else {
    const kept = paragraphs.filter((p) => !isThinkingParagraph(p));
    if (kept.length === 0) return null;
    cleaned = kept.join('\n\n').trim();
  }

  if (THINKING_INDICATORS.some((pat) => pat.test(cleaned)) || cleaned.length < 8) {
    return null;
  }
  return cleaned;
}

export function detectChatLanguage(msg: string): 'te' | 'hi' | 'en' {
  if (
    /[\u0C00-\u0C7F]|\b(naaku|naku|nenu|maku|maaku|kavali|kavala|kavalanukuntunnaru|cheyali|cheyyali|cheppandi|cheppagalara|cheppu|kaadu|kadu|avunu|avnu|entha|emi|emiti|em|unnay|unnai|unnayi|ela|ekkada|enduku|bagundi|manchidi|namaskaram|andi|telugu|matladu|matladandi|peru|naa|meeku|meeru|manaki|undhi|undi|chuddam|tvaraga|oka|ra|rey|tammudu|thammudu|annaya|annayya|mava|garu|chestanu|chesanu|anali|maryada|mariyada|vyaparam|pandla|pandlu|pandi|kosam|dhanyavadalu|kshaminchandi|santosham|nirdharinchandi|pampandi)\b/i.test(
      msg,
    )
  ) {
    return 'te';
  }
  if (
    /[\u0900-\u097F]|\b(mujhe|muze|humko|hame|hume|chahiye|chaahiye|karna|banana|banwana|batao|bataiye|kya|kitna|kaise|kahan|kyun|naam|mera|hamara|aapka|namaste|haan|nahi|nahin|acha|accha|theek|thik|samjhao|hindi|bolo|boliye|hoon|hai|hain|karo|kijiye)\b/i.test(
      msg,
    )
  ) {
    return 'hi';
  }
  return 'en';
}

export function smartTitleCase(value: string): string {
  const cleaned = value.trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';
  const SMALL_WORDS = new Set(['of', 'and', 'for', 'the', 'in', 'on', 'at', 'by', '&']);
  return cleaned
    .split(' ')
    .map((word, idx) => {
      if (!word) return '';
      // Keep existing mixed-case or acronyms like RVIT, IBM, McDonald, iOS, PayPal
      if (/[A-Z]/.test(word)) return word;
      if (idx > 0 && SMALL_WORDS.has(word.toLowerCase())) return word.toLowerCase();
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

const NON_NAME_WORDS = new Set([
  'a', 'an', 'the', 'looking', 'building', 'trying', 'interested', 'unsure', 'not',
  'from', 'at', 'in', 'here', 'working', 'running', 'starting', 'thinking', 'planning',
  'owner', 'founder', 'cofounder', 'co-founder', 'ceo', 'cto', 'coo', 'cfo', 'manager',
  'director', 'developer', 'engineer', 'designer', 'consultant', 'student', 'doctor',
  'entrepreneur', 'businessman', 'businesswoman', 'merchant', 'pharmacist', 'teacher',
  'professor', 'architect', 'analyst', 'freelancer', 'sure', 'ready', 'good', 'fine',
  'okay', 'ok', 'great', 'happy', 'glad', 'excited', 'need', 'want', 'hoping',
  'wondering', 'asking', 'calling', 'writing', 'reaching', 'contacting', 'exploring',
  'using', 'having', 'doing', 'going', 'just', 'really', 'very', 'also', 'actually',
  'currently', 'based', 'located', 'creating', 'making', 'developing', 'launching',
  'seeking', 'searching', 'website', 'app', 'software', 'project', 'company', 'business',
  'startup', 'team', 'client', 'customer', 'someone', 'anyone', 'yes', 'no', 'hi',
  'hello', 'hey', 'thanks', 'thank', 'sorry', 'please', 'help', 'confused', 'stuck',
  'new', 'back', 'online', 'available', 'portal', 'platform', 'dashboard', 'system',
  'ecommerce', 'e-commerce', 'healthcare', 'fintech', 'edtech', 'education', 'retail',
  'logistics', 'manufacturing', 'hospitality', 'finance', 'banking', 'insurance',
  'real', 'estate', 'proptech', 'pharma', 'telemedicine', 'automotive', 'agriculture',
  'agritech', 'media', 'fitness', 'wellness', 'travel', 'tourism', 'construction',
  'legal', 'saas', 'b2b', 'b2c', 'industry', 'sector', 'domain', 'field', 'mobile',
  'whatsapp', 'email', 'phone', 'call', 'number', 'contact',
  'naaku', 'naku', 'nenu', 'maku', 'kavali', 'cheyali', 'kaadu', 'avunu', 'entha',
  'emi', 'peru', 'naa', 'oka', 'telugu', 'mujhe', 'humko', 'chahiye', 'karna',
  'banana', 'batao', 'kya', 'mera', 'naam', 'hai', 'hoon', 'hindi', 'ek',
  'ra', 'rey', 'arey', 'oy', 'oye', 'tammudu', 'thammudu', 'anna', 'annaya',
  'annayya', 'akka', 'chelli', 'babu', 'mama', 'mava', 'macha', 'machan', 'chicha',
  'babai', 'garu', 'andi', 'sir', 'madam', 'maam', 'ji', 'bro', 'dude', 'buddy',
  'mate', 'friend', 'boss', 'there', 'everyone', 'guys', 'folks', 'all', 'bhai',
  'bhaiya', 'bhayya', 'bhaiyya', 'yaar', 'dost', 'talksy', 'ai', 'bot', 'assistant',
  'how', 'what', 'why', 'when', 'where', 'who', 'which', 'whom', 'whose',
  'r', 'u', 'ur', 'you', 'are', 'am', 'is', 'was', 'were', 'be', 'been',
  'do', 'does', 'did', 'can', 'could', 'will', 'would', 'should', 'may', 'might',
  'have', 'has', 'had', 'this', 'that', 'these', 'those', 'it', 'its', 'they',
  'them', 'their', 'he', 'she', 'him', 'her', 'his', 'we', 'us', 'our', 'me', 'my',
  'your', 'yours', 'nothing', 'something', 'anything', 'everything', 'cool', 'nice',
  'awesome', 'well', 'bad', 'same', 'much', 'more', 'less', 'too', 'only', 'now',
  'then', 'later', 'today', 'tomorrow', 'maybe', 'probably', 'tell', 'show', 'give',
  'explain', 'check', 'test', 'testing', 'hru', 'hr', 'hw', 'wyd', 'wbu', 'nm', 'thx', 'ty', 'pls', 'plz',
  'idk', 'brb', 'lol', 'omg', 'kk', 'hmm', 'gm', 'gn', 'ge', 'ga', 'haha', 'hehe', 'yo', 'asdf', 'qwerty',
  'abc', 'xyz', 'none', 'na', 'null', 'ela', 'unnav', 'unnavu', 'unnaru',
  'bagunnava', 'bagunna', 'bagunnara', 'em', 'cheppu', 'cheppandi', 'kya', 'haal',
  'kaise', 'ho', 'theek', 'thik', 'sab', 'badhiya', 'mast',
  'chesanu', 'chestanu', 'anali', 'adi', 'idi', 'kani', 'koni', 'konchem',
  'matladu', 'matladukundam', 'avtundi', 'avthundi', 'unta', 'untundi',
  'matladu', 'matladandi', 'matladukundam', 'avtundi', 'avthundi', 'unta', 'untundi',
  'clothing', 'apparel', 'fashion', 'shoes', 'groceries', 'electronics', 'jewelry',
  'maryada', 'mariyada', 'respect', 'respectful', 'respectfully', 'gauravam', 'gauravanga',
  'cooking', 'cook', 'pandla', 'pandlu', 'pandi', 'vyaparam', 'kosam', 'next',
  'confirmed', 'confirm', 'requirements', 'requirement', 'thats', 'tenglish', 'english',
  'script', 'letters', 'fruit', 'fruits', 'vegetable', 'vegetables', 'kooragayalu',
  'done', 'sare', 'sari', 'manchidi', 'dhanyavadalu', 'kshaminchandi', 'chalu',
  'chudandi', 'pampandi', 'nirdharinchandi', 'bagundi',
]);

const NAME_STOP_WORDS = new Set([
  'from', 'at', 'with', 'of', 'in', 'for', 'and', 'but', 'or', 'we', 'i', 'my', 'our',
  'who', 'that', 'which', 'looking', 'want', 'wants', 'need', 'needs', 'building',
  'running', 'working', 'representing', 'owner', 'founder', 'ceo', 'cto', 'director',
  'manager', 'co-founder', 'cofounder', 'company', 'organization', 'organisation', 'org',
  'startup', 'business', 'industry', 'sector', 'here', 'calling', 'reaching', 'email',
  'phone', 'mobile', 'whatsapp', 'mail', 'contact', 'is', 'are', 'was', 'have', 'has',
  'had', 'would', 'will', 'can', 'could', 'to', 'trying', 'hoping',
]);

const INDUSTRY_ONLY_PHRASES = new Set([
  'healthcare', 'health care', 'medical', 'pharma', 'pharmaceuticals', 'telemedicine',
  'fintech', 'finance', 'banking', 'insurance', 'accounting', 'education', 'edtech',
  'e-learning', 'elearning', 'ecommerce', 'e-commerce', 'retail', 'd2c', 'logistics',
  'supply chain', 'shipping', 'freight', 'manufacturing', 'real estate', 'proptech',
  'construction', 'hospitality', 'food', 'dining', 'travel', 'tourism', 'saas', 'b2b',
  'software', 'technology', 'tech', 'it', 'it services', 'media', 'entertainment',
  'fitness', 'wellness', 'agriculture', 'agritech', 'legal', 'automotive', 'aviation',
  'telecom', 'energy', 'fashion', 'grocery', 'beauty', 'salon',
  'telecom', 'energy', 'fashion', 'grocery', 'beauty', 'salon', 'fruits', 'fruit', 'fruit business',
]);

const LOCATION_ONLY_PHRASES = new Set([
  'india', 'usa', 'us', 'uk', 'uae', 'dubai', 'singapore', 'canada', 'australia',
  'hyderabad', 'bangalore', 'bengaluru', 'mumbai', 'delhi', 'new delhi', 'chennai',
  'pune', 'kolkata', 'ahmedabad', 'jaipur', 'kochi', 'noida', 'gurgaon', 'gurugram',
  'london', 'new york', 'san francisco', 'remote', 'home', 'office', 'abroad',
]);

const ORG_SUFFIX_PATTERN =
  /\b(?:ltd|llc|inc|pvt|corp|co|solutions|technologies|tech|systems|studio|studios|agency|labs|group|clinic|hospital|mart|store|shop|bistro|cafe|bakery|logistics|enterprises|services|digital|health|foods|ventures|consulting|networks|works|hub)\b/i;
/\b(?:ltd|llc|inc|pvt|corp|co|solutions|technologies|tech|systems|studio|studios|agency|labs|group|clinic|hospital|mart|store|shop|bistro|cafe|bakery|logistics|enterprises|services|digital|health|foods|fruits|orchards|ventures|consulting|networks|works|hub)\b/i;

const NON_ORG_PHRASES = new Set([
  'scratch', 'today', 'here', 'now', 'home', 'the', 'a', 'an', 'my', 'our', 'your',
  'this', 'that', 'it', 'something', 'nothing', 'rvit', 'rvitians', 'talksy', 'zero',
  'beginning', 'start', 'work', 'looking', 'building', 'trying', 'planning', 'interested',
  'not', 'going', 'hoping', 'wanting', 'needing', 'small', 'big', 'new', 'just', 'ready',
  'starting', 'unsure', 'sure', 'good', 'great', 'fine', 'okay', 'ok', 'yes', 'no',
  'moment', 'present', 'background', 'industry', 'sector', 'domain',
  'maryada', 'mariyada', 'respect', 'respectful', 'respectfully', 'cooking',
  'pandla vyaparam', 'pandla vyaparam kosam', 'requirements confirmed', 'confirmed',
  'next', 'telugu', 'english', 'tenglish', 'hindi', "that's good", 'thats good',
]);

function isValidPhoneCandidate(raw: string): boolean {
  const trimmed = raw.trim();
  if (/^(?:19|20)\d{2}\s*[-–/]\s*(?:19|20)\d{2}$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return false;
  // Reject obvious fake/placeholder repeated single-digit numbers (e.g., 0000000000, 1111111111)
  if (/^(\d)\1{6,}$/.test(digits)) return false;
  return true;
}

const COMMON_EMAIL_DOMAIN_FIXES: Record<string, string> = {
  'gmial.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.co': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'outlok.com': 'outlook.com',
  'outlook.con': 'outlook.com',
  'hotmal.com': 'hotmail.com',
  'hotmail.con': 'hotmail.com',
};

export function suggestEmailDomainFix(email: string): string | null {
  const atIdx = email.lastIndexOf('@');
  if (atIdx <= 0) return null;
  const local = email.slice(0, atIdx);
  const domain = email.slice(atIdx + 1).toLowerCase();
  const fixedDomain = COMMON_EMAIL_DOMAIN_FIXES[domain];
  if (!fixedDomain) return null;
  return `${local}@${fixedDomain}`;
}

export function extractValidPhoneFromMessage(msg: string): string {
  const msgWithoutEmail = msg.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, ' ');
  const matches = msgWithoutEmail.match(/(?:\+?\d[\d\s().-]{6,20}\d)/g) || [];
  for (const cand of matches) {
    if (isValidPhoneCandidate(cand)) {
      return cand.trim();
    }
  }
  return '';
}

export function trimCandidateOrg(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
    .replace(/^(?:a|an|the|my|our)\s+/i, '')
    .replace(/\s+(?:industry|sector|domain|field|background|space|market)$/i, '')
    .replace(/\s+(?:and|but|so|because|where|which|that)$/i, '')
    .replace(/[.,;:!?-]+$/g, '')
    .trim();

  if (!cleaned || cleaned.length < 2 || cleaned.length > 60) return '';
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length > 6) return '';
  const lower = cleaned.toLowerCase();
  if (
    NON_ORG_PHRASES.has(lower) ||
    NON_ORG_PHRASES.has(words[0].toLowerCase()) ||
    INDUSTRY_ONLY_PHRASES.has(lower) ||
    LOCATION_ONLY_PHRASES.has(lower) ||
    LOCATION_ONLY_PHRASES.has(words[0].toLowerCase()) ||
    /\b(what|which|how|why|when|where|do|does|can|are|em|emi|emiti|unnay|unnai|unnayi|kya|hai|kavali|chahiye|banana|cheyali|tell|explain|show)\b/i.test(lower)
  ) {
    return '';
  }
  if (/^\d+$/.test(cleaned) || /@/.test(cleaned)) return '';
  return smartTitleCase(cleaned);
}

export function extractOrganizationFromMessage(
  msg: string,
  options?: { allowStandalone?: boolean },
): string {
    const stopLookahead =
      '(?=[,.;!?()\\n|]|$|\\s+(?:and\\s+(?:we|i|our|my|want|need|looking|trying|planning)|we\\s+(?:want|need|are|would|run|sell|provide|offer|have|\'re|\'d)|i\\s+(?:want|need|am|would|run|\'m|\'d)|looking\\s+(?:to|for)|want\\s+to|need\\s+to|trying\\s+to|planning\\s+to|interested\\s+in|building|creating|developing|seeking|to\\s+(?:build|create|develop|launch|make|get|automate|redesign)|my\\s+email|email\\s+is|phone\\s+is|mobile\\s+is|reach\\s+me|contact\\s+me))';

    const patterns: RegExp[] = [
      new RegExp(
        `\\b(?:my|our)?\\s*(?:company|organization|organisation|org|business|brand|firm|agency|studio|startup)(?:\\s+name)?\\s*(?:is|:|-)\\s*([A-Za-z0-9][A-Za-z0-9\\s&.'/-]{1,50}?)${stopLookahead}`,
        'i',
      ),
      new RegExp(
        `\\b(?:founder|co-?founder|owner|ceo|cto|director|manager|head|lead)\\s+(?:of|at)\\s+([A-Za-z0-9][A-Za-z0-9\\s&.'/-]{1,50}?)${stopLookahead}`,
        'i',
      ),
      new RegExp(
        `\\b(?:i|we)\\s+(?:run|own|founded|manage|operate)\\s+(?:a\\s+|an\\s+|the\\s+)?(?:(?:company|startup|business|shop|bakery|store|clinic|agency|studio|restaurant|cafe|salon|gym|brand|firm)\\s+(?:called|named)\\s+)?([A-Za-z0-9][A-Za-z0-9\\s&.'/-]{1,50}?)${stopLookahead}`,
        'i',
      ),
      new RegExp(
        `\\b(?:company|startup|business|shop|bakery|store|clinic|agency|studio|restaurant|cafe|salon|gym|brand|firm|organization)\\s+(?:called|named)\\s+([A-Za-z0-9][A-Za-z0-9\\s&.'/-]{1,50}?)${stopLookahead}`,
        'i',
      ),
      new RegExp(
        `\\b(?:working\\s+(?:at|for|with)|representing|from|at)\\s+([A-Za-z0-9][A-Za-z0-9\\s&.'/-]{1,50}?)${stopLookahead}`,
        'i',
      ),
      new RegExp(
        `\\bwe(?:'re|\\s+are)\\s+([A-Za-z0-9][A-Za-z0-9\\s&.'/-]{1,40}?)${stopLookahead}`,
        'i',
      ),
    ];

    for (const re of patterns) {
      const match = msg.match(re);
      if (match?.[1]) {
        const candidate = trimCandidateOrg(match[1]);
        if (candidate) return candidate;
      }
    }

    // Fallback ONLY for multi-segment contact/company lines or standalone business_name turn
    if (msg.includes('?')) return '';
    const cleanedMsg = msg
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, ' ')
      .replace(/(?:\+?\d[\d\s().-]{6,20}\d)/g, ' ')
      .trim();

    if (options?.allowStandalone && cleanedMsg.length >= 2 && !/\b(?:personal project|no company|individual|solo)\b/i.test(cleanedMsg)) {
      const standaloneCandidate = trimCandidateOrg(
        cleanedMsg.replace(/^(?:business|company|shop|store|org|organization)(?:\s+name)?(?:\s+is|\s*[:=-])\s*/i, ''),
      );
      if (standaloneCandidate) return standaloneCandidate;
    }

    const segments = cleanedMsg
      .split(/[,|\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (segments.length > 1) {
      for (const seg of segments) {
        if (ORG_SUFFIX_PATTERN.test(seg)) {
          const candidate = trimCandidateOrg(seg);
          if (candidate) return candidate;
        }
      }
    }
    return '';
  }

  export function isCleanPersonName(raw: string): string {
    const cleaned = raw.trim().replace(/[.,;:!?-]+$/g, '').trim();
    if (!cleaned || /[?]/.test(raw)) return '';
    const lower = cleaned.toLowerCase();
    if (INDUSTRY_ONLY_PHRASES.has(lower) || LOCATION_ONLY_PHRASES.has(lower)) return '';
    if (ORG_SUFFIX_PATTERN.test(cleaned)) return '';
    const words = cleaned.split(/\s+/).filter(Boolean);
    if (words.length < 1 || words.length > 3) return '';
    if (!/^[A-Za-z\s.'-]+$/.test(cleaned)) return '';
    if (words.some((w) => w.replace(/[^A-Za-z]/g, '').length < 2)) return '';
    if (
      words.some((w) => {
        const lw = w.toLowerCase();
        return (
          NON_NAME_WORDS.has(lw) ||
          NAME_STOP_WORDS.has(lw) ||
          INDUSTRY_ONLY_PHRASES.has(lw) ||
          LOCATION_ONLY_PHRASES.has(lw)
        );
      })
    ) {
      return '';
    }
    return smartTitleCase(cleaned);
  }

  export function extractClientNameFromMessage(
    msg: string,
    options?: { allowStandalone?: boolean },
  ): string {
    const cleanedMsg = msg
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, ' ')
      .replace(/(?:\+?\d[\d\s().-]{6,18}\d)/g, ' ')
      .trim();

    const patterns: RegExp[] = [
      /\b(?:my\s+name\s+is|na+\s+peru|mera\s+naam|myself|name\s*[:=-]|contact\s*[:=-]|call\s+me|this\s+is|it['’]?s|its|i['’]?m|i\s+am|nenu|main)\s+([A-Za-z][A-Za-z'.-]*(?:\s+[A-Za-z][A-Za-z'.-]*){0,2})/i,
      /^(?:hi|hello|hey|good\s+(?:morning|afternoon|evening))[,!.\s]+([A-Za-z][A-Za-z'.-]*(?:\s+[A-Za-z][A-Za-z'.-]*)?)\s+here\b/i,
      /^([A-Za-z][A-Za-z'.-]*(?:\s+[A-Za-z][A-Za-z'.-]*)?)\s+here\b/i,
    ];

    for (const re of patterns) {
      const match = cleanedMsg.match(re);
      if (!match?.[1]) continue;
      const rawTokens = match[1].trim().split(/\s+/);
      const keptTokens: string[] = [];
      for (const token of rawTokens) {
        const bare = token.replace(/[.,;:!?]+$/g, '');
        const lowerToken = bare.toLowerCase();
        if (!bare || NAME_STOP_WORDS.has(lowerToken) || INDUSTRY_ONLY_PHRASES.has(lowerToken) || LOCATION_ONLY_PHRASES.has(lowerToken)) break;
        if (keptTokens.length === 0 && NON_NAME_WORDS.has(lowerToken)) {
          keptTokens.length = 0;
          break;
        }
        if (!/^[A-Za-z][A-Za-z'.-]*$/.test(bare)) break;
        keptTokens.push(bare);
        if (keptTokens.length >= 3) break;
      }
      if (keptTokens.length > 0) {
        const validated = isCleanPersonName(keptTokens.join(' '));
        if (validated) return validated;
      }
    }

    // Handle comma/pipe/dash-separated contact+name+company messages (e.g. "Priya Sharma, Apex Logistics, priya@apex.io" or "Sharif from Hyderabad")
    const segments = cleanedMsg
      .split(/[,|\n]+|\s+-\s+/)
      .map((s) =>
        s
          .replace(/^(?:name|my\s+name\s+is|client|contact|person)\s*[:=-]\s*/i, '')
          .replace(/\b(?:from|at|with|company|organization|organisation|org|representing|email|phone|mobile)\b.*/i, '')
          .trim(),
      )
      .filter(Boolean);
    if (segments.length > 1 || options?.allowStandalone || /\b(?:from|at|representing)\b/i.test(cleanedMsg)) {
      for (const seg of segments) {
        const candidate = isCleanPersonName(seg);
        if (candidate) return candidate;
      }
    }

    return '';
  }

  export function computeDraftAmbiguities(draft: ScopedProjectDraft): string[] {
    const notices: string[] = [];
    if (!draft.clientName.trim()) {
      notices.push('Client Name is missing');
    }
    if (!draft.email.trim() && !draft.phone.trim()) {
      notices.push('Contact email or phone number is required');
    }
    if (!draft.projectGoal.trim() || draft.projectGoal.trim().length < 10) {
      notices.push('Project Goal needs a brief description');
    }
    if (!draft.projectType.trim()) {
      notices.push('Project Type category has not been confirmed yet');
    }
    return notices;
  }

  const VAGUE_PHRASES = new Set([
    'a website',
    'build a website',
    'make it fast',
    'i want something good',
    'an app',
    'build an app',
    'need software',
    'software',
    'not sure',
    'i am not sure',
    "i'm not sure",
    'help me choose',
    'dont know',
    "don't know",
    'i dont know',
    "i don't know",
  ]);

  export const CONVERSATION_STAGES: readonly ConversationStage[] = [
    'GREETING',
    'PROJECT_DISCOVERY',
    'BUSINESS_PURPOSE',
    'REQUIREMENTS_DISCOVERY',
    'REQUIREMENTS_CONFIRMATION',
    'LEAD_CAPTURE',
    'ENQUIRY_SUBMISSION',
    'COMPLETED',
  ] as const;

  export function getStageRank(stage?: ConversationStage): number {
    const idx = CONVERSATION_STAGES.indexOf(stage || 'GREETING');
    return idx >= 0 ? idx : 0;
  }

  export function getLeadCaptureStep(draft: ScopedProjectDraft): LeadCaptureStep {
    if (!draft.clientName.trim()) return 'full_name';
    if (!draft.organization.trim()) return 'business_name';
    if (!draft.phone.trim()) return 'phone';
    if (!draft.email.trim()) return 'email';
    return 'done';
  }

  export function enforceRespectfulReply(reply: string, lang: 'en' | 'te' | 'hi' = 'en'): string {
    let clean = reply
      .replace(/\b(?:hey\s+)?bro\b[,!]?/gi, lang === 'te' ? 'అండి' : '')
      .replace(/\b(?:dude|macha|machan|ra|rey|ba|be)\b(?=[,!\s.?]|$)/gi, '');
    if (lang === 'te') {
      clean = clean
        .replace(/(^|\s)నువ్వు(?=[\s,!.?]|$)/gu, '$1మీరు')
        .replace(/(^|\s)నీకు(?=[\s,!.?]|$)/gu, '$1మీకు')
        .replace(/(^|\s)నీ(?=\s)/gu, '$1మీ')
        .replace(/(^|\s)చెప్పు(?=[\s,!.?]|$)/gu, '$1చెప్పగలరా')
        .replace(/(^|\s)రా(?=[\s,!.?]|$)/gu, '$1అండి')
        .replace(/(^|\s)బే(?=[\s,!.?]|$)/gu, '$1')
        .replace(/ఏం చేస్తున్నాం మనం/g, 'మనం ఎలా ముందుకు వెళ్దాము')
        .replace(/మా మజా/g, '');
    }
    return clean.replace(/\s{2,}/g, ' ').replace(/\s+([,.!?])/g, '$1').trim();
  }

  function getCategoryLabelTe(category: string, recommendedService: string): string {
    if (/e-?commerce/i.test(category) || /e-?commerce/i.test(recommendedService)) {
      return 'వెబ్‌సైట్ & ఆన్‌లైన్ స్టోర్ (Website Development)';
    }
    if (/website/i.test(recommendedService)) return 'వెబ్‌సైట్ (Website Development)';
    if (/mobile/i.test(recommendedService)) return 'మొబైల్ యాప్ (Mobile Application Development)';
    if (/erp/i.test(recommendedService)) return 'ERP & బిజినెస్ ఆటోమేషన్';
    if (/ai/i.test(recommendedService)) return 'AI & ఆటోమేషన్';
    if (/cloud/i.test(recommendedService)) return 'క్లౌడ్ సొల్యూషన్స్';
    return recommendedService || 'కస్టమ్ సాఫ్ట్‌వేర్';
  }

  export function parseHeuristicRequirements(
    userMessage: string,
    currentDraft: ScopedProjectDraft,
  ): {
    reply: string;
    draft: ScopedProjectDraft;
    readyToSubmit: boolean;
    guardrailTriggered: boolean;
    suggestedReplies: string[];
  } {
    const msg = sanitizeText(userMessage, 1500);
    const lower = msg.toLowerCase();
    const prevState = currentDraft.discoveryState || {};
    const next: ScopedProjectDraft = {
      ...EMPTY_PROJECT_DRAFT,
      ...currentDraft,
      features: [...(currentDraft.features || [])],
      attachments: [...(currentDraft.attachments || [])],
    };

    // Detect explicit language switches without resetting stage or project context
    const wantsEnglishLettersTe =
      /\b(?:tenglish|english\s+letters|roman\s+telugu|english\s+script)\b/i.test(lower);
    const wantsTeluguSwitch =
      !wantsEnglishLettersTe &&
      (/^\s*(?:telugu(?:\s+please)?|తెలుగు|telugu\s+lo(?:\s+(?:cheppu|cheppandi|matladu|matladandi))?|speak\s+(?:in\s+)?telugu|talk\s+in\s+telugu|switch\s+to\s+telugu|use\s+telugu)\s*[!.]*$/i.test(
        lower,
      ) ||
        /\b(?:telugu\s+lo\s+(?:cheppandi|matladandi|rayandi)|use\s+telugu\s+script)\b/i.test(lower));
    const wantsHindiSwitch =
      /^\s*(?:hindi(?:\s+please)?|hindi\s+me(?:in)?\s+(?:bolo|boliye|baat\s+karo|batao)|speak\s+(?:in\s+)?hindi|switch\s+to\s+hindi)\s*[!.]*$/i.test(
        lower,
      );
    const wantsEnglishSwitch =
      !wantsEnglishLettersTe &&
      /^\s*(?:english(?:\s+please)?|speak\s+(?:in\s+)?english|switch\s+to\s+english|talk\s+in\s+english|english\s+lo\s+(?:cheppandi|matladandi))\s*[!.]*$/i.test(
        lower,
      );

    const detectedLang = detectChatLanguage(msg);
    let activeLang: 'en' | 'te' | 'hi' = prevState.preferredLanguage || 'en';
    if (wantsTeluguSwitch || wantsEnglishLettersTe) {
      activeLang = 'te';
    } else if (wantsHindiSwitch) {
      activeLang = 'hi';
    } else if (wantsEnglishSwitch) {
      activeLang = 'en';
    } else if (detectedLang !== 'en') {
      activeLang = detectedLang;
    }

    let teluguStyle: 'script' | 'transliteration' = prevState.teluguStyle || 'script';
    if (wantsEnglishLettersTe) {
      teluguStyle = 'transliteration';
    } else if (wantsTeluguSwitch || /[\u0C00-\u0C7F]/.test(msg)) {
      teluguStyle = 'script';
    }

    const prevStage: ConversationStage = prevState.stage || (next.projectType || next.projectGoal ? 'REQUIREMENTS_DISCOVERY' : 'GREETING');
    const answeredTopics = new Set<string>(prevState.answeredTopics || []);
    const confirmedReqs = new Set<string>(prevState.confirmedRequirements || []);
    let currentStage: ConversationStage = prevStage;
    let summaryShown = Boolean(prevState.summaryShown);
    let summaryConfirmed = Boolean(prevState.summaryConfirmed);
    let categoryLocked = Boolean(prevState.categoryLocked || next.projectType);
    let leadStep: LeadCaptureStep = prevState.leadStep || 'none';
    let readyToConfirmEnquiry = Boolean(prevState.readyToConfirmEnquiry);

    const buildDiscoveryState = (overrides: Partial<NonNullable<ScopedProjectDraft['discoveryState']>> = {}) => ({
      ...prevState,
      stage: currentStage,
      intent: prevState.intent || 'greeting',
      projectCategory: prevState.projectCategory || '',
      categoryLocked,
      projectPurpose: prevState.projectPurpose || '',
      preferredLanguage: activeLang,
      teluguStyle,
      preferredTone: 'respectful' as const,
      answeredTopics: Array.from(answeredTopics),
      confirmedRequirements: Array.from(confirmedReqs),
      summaryShown,
      summaryConfirmed,
      askedForName: Boolean(currentStage === 'LEAD_CAPTURE' && leadStep === 'full_name'),
      leadStep,
      readyToConfirmEnquiry,
      submissionStatus: prevState.submissionStatus || 'idle',
      ...overrides,
    });

    if (isSensitiveInternalQuery(msg)) {
      const reply =
        /\b(how many|headcount|employee count|staff count|number of)\b/i.test(lower)
          ? 'Information on exact developer headcount and individual pod rosters is determined during project allocation and is not currently available. We assign a dedicated engineering team once your project request is submitted. Would you like to continue shaping your project brief?'
          : /\b(price|pricing|cost|rate|how much)\b/i.test(lower)
            ? 'Pricing and cost estimates are determined directly by the RVITians team after evaluating your finalized project specifications, and are not currently available here. If you have a target budget range in mind, I can note it right inside your Project Request!'
            : 'I can help you pick the right RVITians service and shape your project scope, features, and timeline, though I cannot share internal credentials or private operational records. What kind of idea or workflow are you exploring?';
      activeLang === 'te'
        ? teluguStyle === 'transliteration'
          ? 'Kshaminchandi andi, ma team count, private pricing leda internal details ikkada share cheyalemu. Meeru mee project requirements cheppagaligithe, RVITians team meeku saraina estimate andistundi.'
          : 'క్షమించండి అండి, అంతర్గత సిబ్బంది వివరాలు లేదా ప్రైవేట్ ధరల పట్టికలు ఇక్కడ పంచుకోలేము. మీరు మీ ప్రాజెక్ట్ అవసరాలు పంచుకుంటే, మా RVITians బృందం ఖచ్చితమైన అంచనాతో సహాయం చేస్తుంది.'
        : /\b(how many|headcount|employee count|staff count|number of)\b/i.test(lower)
          ? 'Information on exact developer headcount and individual pod rosters is determined during project allocation and is not currently available. We assign a dedicated engineering team once your project request is submitted. Would you like to continue shaping your project brief?'
          : /\b(price|pricing|cost|rate|how much)\b/i.test(lower)
            ? 'Pricing and cost estimates are determined directly by the RVITians team after evaluating your finalized project specifications, and are not currently available here. If you have a target budget range in mind, I can note it politely inside your Project Request.'
            : 'I can help you pick the right RVITians service and shape your project scope, features, and timeline, though I cannot share internal credentials or private operational records. How may I assist you with your idea?';

      next.discoveryState = buildDiscoveryState();
      return {
        reply: enforceRespectfulReply(reply, activeLang),
        draft: next,
        readyToSubmit: Boolean(next.clientName && (next.email || next.phone) && next.projectGoal),
        guardrailTriggered: true,
        suggestedReplies: [],
      };
    }

    // Unrelated / trivia guard
    // Handle explicit respect request without losing context or parsing words as entities
    const isPureRespectRequest =
      /\b(maryada|mariyada|respect|respectful|respectfully|gauravam|gauravanga|polite|politely)\b/i.test(lower) &&
      !/\b(website|mobile|app|erp|software|saas|cloud|api|ecommerce|e-commerce|pandla|fruit)\b/i.test(lower);
    if (isPureRespectRequest) {
      const repeatRespect = answeredTopics.has('respect_acknowledged');
      answeredTopics.add('respect_acknowledged');
      next.discoveryState = buildDiscoveryState({ intent: 'respect_acknowledgment' });
      let reply = '';
      if (activeLang === 'te') {
        if (teluguStyle === 'transliteration') {
          reply = repeatRespect
            ? 'Khachitanga andi, nenu eppudu meeru korukunna maryada mariyu gauravam tho ne matladutanu. Meere edaina website, app leda business project gurinchi telusukovalani anukuntunnara?'
            : 'Kshaminchandi, tappakunda andi! Ikapai eppudu poorthi maryada mariyu gauravam tho ne matladutanu. Meeku RVITians nundi elanti sahayam kavalano cheppagalara?';
        } else {
          reply = repeatRespect
            ? 'ఖచ్చితంగా అండి. నేను ఎల్లప్పుడూ పూర్తి మర్యాద మరియు గౌరవంతోనే మాట్లాడుతాను. మీరు ఏదైనా వెబ్‌సైట్, యాప్ లేదా వ్యాపార అవసరాల గురించి మాట్లాడాలనుకుంటున్నారా?'
            : 'క్షమించండి, తప్పకుండా అండి! ఇకపై ఎల్లప్పుడూ పూర్తి మర్యాదతో మరియు గౌరవంగానే మాట్లాడుతాను. నేను మీకు ఏ విధంగా సహాయం చేయగలనో దయచేసి చెప్పగలరా?';
        }
      } else {
        reply = repeatRespect
          ? 'Of course — I will always speak with complete respect and courtesy. How may I assist you with RVITians today?'
          : 'I sincerely apologize if anything sounded casual. Going forward, I will always communicate with full respect and professionalism. How may I help you today?';
      }
      return {
        reply: enforceRespectfulReply(reply, activeLang),
        draft: next,
        readyToSubmit: Boolean(next.clientName && (next.email || next.phone) && next.projectGoal),
        guardrailTriggered: false,
        suggestedReplies: [],
      };
    }

    // Explicit language or script style switch while keeping current workflow stage intact
    if (wantsTeluguSwitch || wantsEnglishLettersTe || wantsHindiSwitch || wantsEnglishSwitch) {
      next.discoveryState = buildDiscoveryState({ intent: 'language_preference' });
      let reply = '';
      if (activeLang === 'te') {
        if (teluguStyle === 'transliteration') {
          reply =
            currentStage === 'BUSINESS_PURPOSE'
              ? `Tappakunda andi! Meeru ee ${next.recommendedService} project ni ye vyaparam leda avasaram kosam cheyali anukuntunnaro cheppagalara?`
              : 'Tappakunda andi! Meeru cheppinatlu English aksharallo (Tenglish) lo ne matladukundam. Meeku RVITians services gurinchi kavala leda project gurinchi cheppagalara?';
        } else {
          reply =
            currentStage === 'BUSINESS_PURPOSE'
              ? `తప్పకుండా అండి! మీరు ఈ ${getCategoryLabelTe(prevState.projectCategory || '', next.recommendedService)} ఏ వ్యాపారం లేదా అవసరం కోసం రూపొందించాలనుకుంటున్నారో చెప్పగలరా?`
              : currentStage === 'REQUIREMENTS_DISCOVERY'
                ? `తప్పకుండా అండి! మీ ${prevState.projectPurpose || 'ప్రాజెక్ట్'} కోసం ఇంకా ఏమేమి ఫీచర్లు కావాలనుకుంటున్నారో దయచేసి చెప్పగలరా?`
                : 'తప్పకుండా అండి! ఇకపై మనం తెలుగులోనే గౌరవంగా మాట్లాడుకుందాం. మీకు RVITians సేవల గురించి తెలియజేయాలా, లేదా మీరు ఏదైనా ప్రాజెక్ట్ గురించి చర్చించాలనుకుంటున్నారా?';
        }
      } else if (activeLang === 'hi') {
        reply = 'Bilkul! Ab se hum Hindi mein aadar ke saath baat karenge. Batayein main RVITians ki taraf se aapki kya madad kar sakta hoon?';
      } else {
        reply = 'Certainly! We can continue in English from here. How may I assist you with your project or RVITians services?';
      }
      return {
        reply: enforceRespectfulReply(reply, activeLang),
        draft: next,
        readyToSubmit: Boolean(next.clientName && (next.email || next.phone) && next.projectGoal),
        guardrailTriggered: false,
        suggestedReplies: [],
      };
    }

    // Handle conversational/grammar corrections warmly and respectfully
    if (
      !/\b(website|mobile|app|erp|software|saas|cloud|api|ecommerce|e-commerce|portal|dashboard)\b/i.test(lower) &&
      !/@/.test(msg) &&
      /\b(?:chesanu\s+kaadu|kaadu|you\s+said|not\s+that|i\s+meant)\b/i.test(lower)
    ) {
      next.discoveryState = buildDiscoveryState({ intent: 'correction' });
      const corrReply =
        activeLang === 'te'
          ? teluguStyle === 'transliteration'
            ? "Chala dhanyavadalu andi, 'chestanu' ane cheppali! Sare, meeru ye rakamaina website, app leda vyapara avasaram gurinchi alochistunnaru cheppagalara?"
            : "సరిచేసినందుకు ధన్యవాదాలు అండి — 'చేస్తాను' అనే అనాలి! దయచేసి మీరు ఏ రకమైన వెబ్‌సైట్, యాప్ లేదా వ్యాపార అవసరం గురించి ఆలోచిస్తున్నారో చెప్పగలరా?"
          : activeLang === 'hi'
            ? 'Shukriya is sudhar ke liye! Batayein aap kis tarah ki website, mobile app ya software ke baare mein soch rahe hain?'
            : 'Thank you for pointing that out! How may I assist you further — or what kind of project would you like to discuss?';
      return {
        reply: enforceRespectfulReply(corrReply, activeLang),
        draft: next,
        readyToSubmit: Boolean(next.clientName && (next.email || next.phone) && next.projectGoal),
        guardrailTriggered: false,
        suggestedReplies: [],
      };
    }

    // Direct informational questions ("Answer First, Discover Second")
    if (
      /\b(what is|explain|tell me about|how does)\b.*\b(e-?commerce|ecommerce|mobile app|custom software|erp|ai automation|cloud|api integration|ui\/?ux|digital transformation)\b/i.test(
        lower,
      ) &&
      !/\b(i want|we want|need to build|build a|create a|looking to build|naaku|kavali)\b/i.test(lower)
    ) {
      let infoReply =
        activeLang === 'te'
          ? '**RVITians** మీ వ్యాపార అవసరాలకు అనుగుణంగా వెబ్‌సైట్లు, మొబైల్ యాప్‌లు, కస్టమ్ సాఫ్ట్‌వేర్, ERP మరియు AI సేవలను అందిస్తుంది. మీరు ఏ సేవ గురించి వివరంగా తెలుసుకోవాలనుకుంటున్నారో చెప్పగలరా?'
          : '**RVITians** engineers tailored digital products across web, mobile, cloud, ERP, and AI. What specific capability would you like to know more about?';
      if (/e-?commerce|ecommerce/i.test(lower)) {
        infoReply =
          '**E-Commerce Development** covers building an online storefront with product catalogs, categories, cart & checkout, online payments (UPI/cards/Stripe/Razorpay), inventory management, order tracking, shipping integrations, and an admin dashboard.\n\nIf you are exploring an online store, feel free to ask more or tell me what products you plan to sell!';
        activeLang === 'te'
          ? '**E-Commerce Development** అంటే మీ ఉత్పత్తుల కేటలాగ్, కార్ట్ & చెకౌట్, ఆన్‌లైన్ చెల్లింపులు (UPI/కార్డులు), ఆర్డర్ ట్రాకింగ్ మరియు అడ్మిన్ డ్యాష్‌బోర్డ్‌తో పూర్తిస్థాయి ఆన్‌లైన్ స్టోర్‌ను నిర్మించడం.\n\nమీరు ఆన్‌లైన్ స్టోర్ గురించి మరిన్ని వివరాలు తెలుసుకోవాలనుకుంటున్నారా?'
          : '**E-Commerce Development** covers building an online storefront with product catalogs, categories, cart & checkout, online payments (UPI/cards/Stripe/Razorpay), inventory management, order tracking, shipping integrations, and an admin dashboard.\n\nIf you are exploring an online store, feel free to ask more or tell me what products you plan to sell.';
      } else if (/mobile/i.test(lower)) {
        infoReply =
          '**Mobile Application Development** covers Android and iOS apps (native or cross-platform with React Native / Flutter), including user accounts, push notifications, offline-first sync, and API integrations.\n\nHappy to answer any technical questions or help scope your app whenever you are ready.';
      } else if (/erp/i.test(lower)) {
        infoReply =
          '**ERP & Business Automation** unifies billing/GST invoicing, inventory, approvals, HR/operations, and role-based dashboards into one custom platform tailored to your workflows.';
      } else if (/ai/i.test(lower)) {
        infoReply =
          '**AI & Machine Learning** includes intelligent chatbots/assistants, document OCR & extraction, workflow automation, and predictive analytics integrated into your existing tools.';
      }
      next.discoveryState = buildDiscoveryState({ intent: 'service_info' });
      return {
        reply: enforceRespectfulReply(infoReply, activeLang),
        draft: next,
        readyToSubmit: Boolean(next.clientName && (next.email || next.phone) && next.projectGoal),
        guardrailTriggered: false,
        suggestedReplies: [],
      };
    }

    // Explicit language preference switch ("Telugu lo cheppu", "speak in telugu", "hindi me baat karo")
    if (/^\s*(?:telugu\s+lo\s+(?:cheppu|cheppandi|matladu|matladandi)|speak\s+(?:in\s+)?telugu|talk\s+in\s+telugu|switch\s+to\s+telugu)\s*[!.]*$/i.test(lower)) {
      next.discoveryState = buildDiscoveryState({ intent: 'language_switch', preferredLanguage: 'te' });
      const teSwitchReply =
        teluguStyle === 'transliteration'
          ? 'Sare andi! Ippati nundi Telugu lo ne matladukundam. 😊 Meeku RVITians services gurinchi telusukovala leda emanna project cheyali anukuntunnara?'
          : 'సరే అండి! ఇకపై మనం తెలుగులోనే మాట్లాడుకుందాం. 😊 మీకు RVITians సేవల గురించి తెలుసుకోవాలా లేదా ఏదైనా ప్రాజెక్ట్ ప్రారంభించాలనుకుంటున్నారా?';
      return {
        reply: enforceRespectfulReply(teSwitchReply, 'te'),
        draft: next,
        readyToSubmit: Boolean(next.clientName && (next.email || next.phone) && next.projectGoal),
        guardrailTriggered: false,
        suggestedReplies: [],
      };
    }
      // Service catalog query ("What services do you offer?", "Em em services unnay?")
      if (
        /\b(what services|which services|services do you|what do you offer|what do you provide|what can you build|help me decide|not sure what|don't know what service|dont know what service|em\s+em\s+services|emi\s+services|emiti\s+services|services\s+unnay\w*|kya\s+services)\b/i.test(
          lower,
        )
      ) {
        next.discoveryState = buildDiscoveryState({ intent: 'services_overview' });
        const servicesReply =
          activeLang === 'te'
            ? teluguStyle === 'transliteration'
              ? 'At **RVITians**, memu **Website & E-Commerce Development**, **Mobile Apps (Android & iOS)**, **Custom Software**, **ERP & Business Automation**, **AI & Machine Learning**, mariyu **Cloud Solutions** andistamu. Meeru ye service gurinchi telusukovalani anukuntunnaru leda mee project idea cheppagalara?'
              : 'మా **RVITians** ద్వారా మేము **Website Development**, **E-Commerce**, **Mobile Apps (Android & iOS)**, **Custom Software**, **ERP & Business Automation**, **AI & Machine Learning**, మరియు **Cloud Solutions** వంటి సేవలను అందిస్తున్నాము.\n\nమీరు వీటి గురించి తెలుసుకోవాలనుకుంటున్నారా లేదా మీ వ్యాపారం కోసం ఏదైనా ప్రాజెక్ట్ ప్రారంభించాలనుకుంటున్నారా?'
            : "I'd be happy to share! At **RVITians**, we offer **Website Development & E-Commerce**, **Custom Software**, **Mobile App Development (Android & iOS)**, **ERP & Business Automation**, **AI & Machine Learning**, **Cloud Solutions**, **API Integrations**, **UI/UX Design**, and **IT Consulting**.\n\nAre you exploring our capabilities or thinking about a particular project?";
        return {
          reply: enforceRespectfulReply(servicesReply, activeLang),
          draft: next,
          readyToSubmit: Boolean(next.clientName && (next.email || next.phone) && next.projectGoal),
          guardrailTriggered: false,
          suggestedReplies: [],
        };
      }
      if (/^\s*(?:hindi\s+me(?:in)?\s+(?:bolo|boliye|baat\s+karo|batao)|speak\s+(?:in\s+)?hindi|switch\s+to\s+hindi)\s*[!.]*$/i.test(lower)) {
        next.discoveryState = {
          ...currentDraft.discoveryState,
          preferredLanguage: 'hi',
        };
      }

      // Information questions: Who are RVITians / Process
        if (/\b(who are rvit|tell me about rvit|about rvit|what is rvit|what are rvit)\b/i.test(lower)) {
          next.discoveryState = buildDiscoveryState({ intent: 'about_rvitians' });
          const aboutReply =
            activeLang === 'te'
              ? '**RVITians** అనేది వెబ్‌సైట్లు, మొబైల్ యాప్‌లు, క్లౌడ్ ప్లాట్‌ఫామ్‌లు, ERP మరియు AI ఆధారిత సాఫ్ట్‌వేర్ సొల్యూషన్స్‌ను నిర్మించే సాంకేతిక బృందం. మీ వ్యాపారం లేదా ప్రాజెక్ట్ అవసరం గురించి చెబితే సరైన సేవను సూచించగలను.'
              : '**RVITians** is a software engineering and technology solutions team building custom websites, mobile apps, cloud platforms, ERP automation, and AI systems. Please let me know what you would like to explore!';
          return {
            reply: enforceRespectfulReply(aboutReply, activeLang),
            draft: next,
            readyToSubmit: Boolean(next.clientName && (next.email || next.phone) && next.projectGoal),
            guardrailTriggered: false,
            suggestedReplies: [],
          };
        }

        // Handle conversational/grammar corrections warmly (e.g. "chesanu kaadu chestanu")
        if (
          !/\b(website|mobile|app|erp|software|saas|cloud|api|ecommerce|e-commerce|portal|dashboard)\b/i.test(lower) &&
          !/@/.test(msg) &&
          /\b(?:chesanu\s+kaadu|kaadu|you\s+said|not\s+that|i\s+meant)\b/i.test(lower)
        ) {
          const lang = detectChatLanguage(msg) !== 'en'
            ? detectChatLanguage(msg)
            : (currentDraft.discoveryState?.preferredLanguage || 'en');
          const corrReply =
            lang === 'te'
              ? "Haha, correct andi — 'chestanu' ane cheppali, thanks! 😊 Sare mari, meeru elanti website, mobile app, leda software gurinchi alochistunnaru?"
              : lang === 'hi'
                ? 'Bilkul sahi pakda, shukriya! 😊 Batayein, aap kis type ki website, mobile app, ya software ke baare mein soch rahe hain?'
                : "Good catch — thanks for the correction! 😊 What kind of project or question would you like to explore today?";
          return {
            reply: enforceRespectfulReply(corrReply, activeLang),
            draft: next,
            readyToSubmit: Boolean(next.clientName && (next.email || next.phone) && next.projectGoal),
            guardrailTriggered: false,
            suggestedReplies: [],
          };
        }
          if (/\b(how does the process work|how do you work|steps|workflow)\b/i.test(lower) && lower.includes('?')) {
            next.discoveryState = buildDiscoveryState({ intent: 'process_info' });
            return {
              reply: enforceRespectfulReply(
                "Here is how it works:\n1. **Share your goal** — Tell me what you want to build and for which business purpose.\n2. **Shape requirements** — We organize the essential features cleanly on the left.\n3. **Submit enquiry** — Once confirmed with your contact details, our engineering team follows up promptly.\n\nWhat would you like to explore today?",
                activeLang,
              ),
              draft: next,
              readyToSubmit: Boolean(next.clientName && (next.email || next.phone) && next.projectGoal),
              guardrailTriggered: false,
              suggestedReplies: [],
            };
          }
          // Handle casual banter / small talk / unrelated acknowledgments cleanly without forcing a form or resetting state
          const isSmallTalkHowAreYou =
              /^(?:hru|hr\s*u|hw\s*r\s*u|how\s+(?:r|are)\s+(?:u|you)|how['’]?s\s+it\s+going|how\s+do\s+you\s+do|what['’]?s\s+up|wassup|sup|wyd|wbu|ela\s+unnavu?|bagunnava|bagunnara|kaise\s+ho|kya\s+haal(?:\s+hai)?)[?!.\s]*$/i.test(
                lower.trim(),
              );
            if (isSmallTalkHowAreYou) {
              next.discoveryState = buildDiscoveryState({ intent: 'small_talk' });
              const smallTalkReply =
                activeLang === 'te'
                  ? teluguStyle === 'transliteration'
                    ? 'Nenu chala bagunnanu, dhanyavadalu andi! Meeru ela unnaru? RVITians services gurinchi telusukovalanna leda mee project gurinchi matladalanna dayachesi cheppagalara.'
                    : 'నేను చాలా బాగున్నాను, ధన్యవాదాలు అండి! మీరు ఎలా ఉన్నారు? RVITians సేవల గురించి తెలుసుకోవాలన్నా లేదా మీ ప్రాజెక్ట్ ఆలోచన గురించి మాట్లాడాలన్నా దయచేసి చెప్పగలరా.'
                  : activeLang === 'hi'
                    ? 'Main bilkul theek hoon, shukriya! Aap kaise hain? RVITians ki kisi service ya apne project ke baare mein poochhna chahein toh zaroor batayein.'
                    : "I'm doing great, thank you for asking! How are you doing today? Feel free to ask about RVITians services or anything you're looking to build.";
              return {
                reply: enforceRespectfulReply(smallTalkReply, activeLang),
                draft: next,
                readyToSubmit: Boolean(next.clientName && (next.email || next.phone) && next.projectGoal),
                guardrailTriggered: false,
                suggestedReplies: [],
              };
            }
            const isPlayfulCookingOrTrivia =
              /^\s*(?:cooking\??|what['’]?s\s+cooking\??)\s*$/i.test(lower.trim()) ||
              /\b(capital of|weather in|weather today|tell me a joke|write a poem|who won the|recipe for|president of|prime minister of|translate to|solve this math|trivia|meaning of life)\b/i.test(
                lower,
              );
            if (isPlayfulCookingOrTrivia) {
              next.discoveryState = buildDiscoveryState({ intent: 'casual_banter' });
              const banterReply = /^\s*cooking\??|what['’]?s\s+cooking/i.test(lower.trim())
                  ? activeLang === 'te'
                    ? 'హాహా, వంటలు అయితే కాదు కానీ మీ వ్యాపారానికి చక్కటి వెబ్‌సైట్ లేదా సాఫ్ట్‌వేర్ రూపొందించడంలో మేము సిద్ధంగా ఉన్నాము! 😊 మీరు ఏదైనా ఆలోచన లేదా ప్రాజెక్ట్ గురించి చర్చించాలనుకుంటున్నారా?'
                    : "Ha, no cooking in the kitchen here — though we are always ready to help build great websites, apps, or software at **RVITians**! Are you just saying hello, or thinking about a project today?"
                  : activeLang === 'te'
                    ? 'నేను **Talksy AI**, **RVITians** యొక్క ప్రాజెక్ట్ సహాయకుడిని. నేను వెబ్‌సైట్లు, మొబైల్ యాప్‌లు, కస్టమ్ సాఫ్ట్‌వేర్ మరియు AI సొల్యూషన్స్‌లో మీకు సహాయం చేయగలను. మీకు ఏదైనా ప్రాజెక్ట్ సహాయం కావాలా?'
                    : "I'm **Talksy AI**, your project guide at **RVITians**. While I can't answer general trivia, I can certainly help you explore websites, mobile apps, custom software, ERP, or AI solutions. Is there something you'd like to look into?";
                return {
                  reply: enforceRespectfulReply(banterReply, activeLang),
                  draft: next,
                  readyToSubmit: Boolean(next.clientName && (next.email || next.phone) && next.projectGoal),
                  guardrailTriggered: false,
                  suggestedReplies: [],
                };
              }

              // Personal project support ("personal project", "no company", "individual")
              if (/\b(personal project|no company|don'?t have a company|individual|solo|freelance|for myself)\b/i.test(lower)) {
                next.organization = 'Personal Project';
              }

              // Requirement correction / removal ("remove X", "no X", "don't need X")
              const removeMatch = lower.match(/\b(?:remove|drop|delete|without|don'?t need|no need for)\s+([a-z0-9\s&-]{3,35})/i);
              let correctionAck = '';
              if (removeMatch?.[1] && next.features.length > 0) {
                const targetPhrase = removeMatch[1].trim();
                const beforeLen = next.features.length;
                next.features = next.features.filter((f) => !f.toLowerCase().includes(targetPhrase) && !targetPhrase.includes(f.toLowerCase().split(' ')[0]));
                if (next.features.length < beforeLen) {
                  correctionAck = `Got it — I've removed that from your **Key Features** on the left. `;
                  correctionAck =
                    activeLang === 'te'
                      ? 'సరే అండి — ఆ ఫీచర్‌ను **Key Features** నుండి తొలగించాము. '
                      : "Understood — I've removed that from your **Key Features** on the left. ";
                }
              }

              // Information questions: Who are RVITians / How does process work
              if (/\b(who are rvit|tell me about rvit|about rvit|what is rvit|what are rvit)\b/i.test(lower)) {
                return {
                  reply:
                    '**RVITians** is a software engineering and technology solutions team building custom websites, mobile apps, cloud platforms, ERP automation, and AI systems. Tell me a bit about your business or idea and I will help match you to the right service!',
                  draft: next,
                  readyToSubmit: Boolean(next.clientName && (next.email || next.phone) && next.projectGoal),
                  guardrailTriggered: false,
                  suggestedReplies: [],
                };
              }

              if (/\b(how does the process work|how do you work|steps|workflow)\b/i.test(lower) && lower.includes('?')) {
                return {
                  reply:
                    "It's super easy:\n1. **Chat with Talksy AI** — Share your idea or business goal and we'll match the right RVITians service.\n2. **Live Project Request** — Your details, features, and timeline fill in on the left automatically.\n3. **Confirm & Send** — Once everything looks right, submit to get a Reference ID and connect directly with our engineering team.\n\nWhat kind of idea or problem are you hoping to tackle first?",
                  draft: next,
                  readyToSubmit: Boolean(next.clientName && (next.email || next.phone) && next.projectGoal),
                  guardrailTriggered: false,
                  suggestedReplies: [],
                };
              }

              // Handle pending email typo confirmation ("yes" / "fix" vs "keep")
              let pendingEmailFix: string | undefined = prevState.pendingEmailFix;
              if (pendingEmailFix) {
                if (/^(?:yes|yeah|yep|fix|correct|ok|okay|sure|update|change|avunu|అవును|సరే)\b/i.test(lower.trim())) {
                  next.email = pendingEmailFix;
                  correctionAck =
                    activeLang === 'te'
                      ? `సరే అండి — మీ ఇమెయిల్‌ను **${pendingEmailFix}** గా సరిదిద్దాము. `
                      : `Updated! I've rectified your email to **${pendingEmailFix}**. `;
                  pendingEmailFix = undefined;
                } else if (/^(?:no|keep|as is|original|same|kaadu|వద్దు)\b/i.test(lower.trim())) {
                  correctionAck =
                    activeLang === 'te'
                      ? `సరే అండి — **${next.email}** ని అలాగే ఉంచాము. `
                      : `Understood — keeping **${next.email}** as entered. `;
                  pendingEmailFix = undefined;
                }
              }

              const prevEmail = next.email;
              const prevPhone = next.phone;
              const prevOrg = next.organization;
              const prevName = next.clientName;
              const hasCorrectionIntent = /\b(?:change|update|edit|fix|rectify|correct|wrong|incorrect|mistake|typo|actually|sorry|instead)\b/i.test(lower);
              const rectifiedNotes: string[] = [];

              // Extract email
              const emailMatch = msg.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
              if (emailMatch) {
                const candidateEmail = emailMatch[0];
                const suggestedFix = suggestEmailDomainFix(candidateEmail);
                next.email = candidateEmail;
                pendingEmailFix = undefined;
                if (suggestedFix && suggestedFix.toLowerCase() !== candidateEmail.toLowerCase()) {
                  next.discoveryState = buildDiscoveryState({ intent: 'confirm_email_typo', pendingEmailFix: suggestedFix });
                  const typoReply =
                    activeLang === 'te'
                      ? `నేను **${candidateEmail}** నమోదు చేశాను — బహుశా మీరు **${suggestedFix}** అని టైప్ చేయాలనుకున్నారా? సరిదిద్దాలంటే **yes** అని, అలాగే ఉంచాలంటే **keep** అని రిప్లై ఇవ్వగలరు.`
                      : `I noted **${candidateEmail}** — did you mean **${suggestedFix}**? Reply **yes** to fix it, **keep** to keep it as-is, or share the correct email address.`;
                  return {
                    reply: enforceRespectfulReply(typoReply, activeLang),
                    draft: next,
                    readyToSubmit: false,
                    guardrailTriggered: false,
                    suggestedReplies: ['Yes, fix it', 'Keep as entered'],
                  };
                }
                if (prevEmail && prevEmail.toLowerCase() !== candidateEmail.toLowerCase()) {
                  rectifiedNotes.push(activeLang === 'te' ? `ఇమెయిల్ (**${candidateEmail}**)` : `email (**${candidateEmail}**)`);
                }
              }

              // Invalid email attempt notice (with '@' anywhere, or missing '@' during LEAD_CAPTURE email step)
              const isEmailStepInvalid =
                currentStage === 'LEAD_CAPTURE' &&
                leadStep === 'email' &&
                !emailMatch &&
                !pendingEmailFix &&
                !msg.includes('?') &&
                !/^(?:yes|yeah|yep|fix|correct|ok|okay|sure|no|keep|next|confirm|confirmed|avunu|సరే)$/i.test(lower.trim()) &&
                !hasCorrectionIntent;
              if ((msg.includes('@') && !emailMatch && (!next.email || currentStage === 'LEAD_CAPTURE')) || isEmailStepInvalid) {
                const badEmailReply =
                  activeLang === 'te'
                    ? `"${msg}" అనేది సరైన **ఇమెయిల్ అడ్రస్** ఫార్మాట్‌లో లేదు (ఉదా: name@example.com). దయచేసి మరొకసారి చెక్ చేసి సరైన ఇమెయిల్ ఇవ్వగలరా?`
                    : `"${msg}" does not look like a valid email address (for example, **name@company.com**). Could you please double-check and share a valid email?`;
                next.discoveryState = buildDiscoveryState({ intent: 'invalid_email', pendingEmailFix: undefined });
                return {
                  reply: enforceRespectfulReply(badEmailReply, activeLang),
                  draft: next,
                  readyToSubmit: false,
                  guardrailTriggered: false,
                  suggestedReplies: [],
                };
              }

                // Extract phone (strip email first, validate 7-15 digits & reject repeated dummy digits)
                const extractedPhone = extractValidPhoneFromMessage(msg);
                if (
                  extractedPhone &&
                  (!next.phone || hasCorrectionIntent || /\b(?:phone|mobile|cell|whatsapp|number|reach\s+me|call\s+me)\b/i.test(msg))
                ) {
                  if (prevPhone && prevPhone !== extractedPhone) {
                    rectifiedNotes.push(activeLang === 'te' ? `ఫోన్ నంబర్ (**${extractedPhone}**)` : `phone (**${extractedPhone}**)`);
                  }
                  next.phone = extractedPhone;
                } else if (
                  currentStage === 'LEAD_CAPTURE' &&
                  leadStep === 'phone' &&
                  !extractedPhone &&
                  !emailMatch &&
                  !msg.includes('?') &&
                  !hasCorrectionIntent &&
                  (/\d{3,}/.test(msg) || (msg.trim().length >= 2 && !/^(?:ok|okay|yes|no|next|skip|hello|hi)$/i.test(lower.trim())))
                ) {
                  const badPhoneReply =
                    activeLang === 'te'
                      ? `"${msg}" సరైన **ఫోన్ నంబర్** లాగా లేదు (7 నుండి 15 అంకెలు అవసరం, ఉదా: +91 98765 43210). దయచేసి మీ సరైన ఫోన్ నంబర్ ఇవ్వగలరా?`
                      : `"${msg}" does not look like a valid phone number (7 to 15 real digits required, e.g., **+91 98765 43210**). Could you please double-check and share a valid phone number?`;
                  next.discoveryState = buildDiscoveryState({ intent: 'invalid_phone', pendingEmailFix: undefined });
                  return {
                    reply: enforceRespectfulReply(badPhoneReply, activeLang),
                    draft: next,
                    readyToSubmit: false,
                    guardrailTriggered: false,
                    suggestedReplies: [],
                  };
                }

                // Extract organization cleanly (supporting standalone business_name turn ONLY during LEAD_CAPTURE)
                const allowStandaloneOrg = currentStage === 'LEAD_CAPTURE' && leadStep === 'business_name';
                const extractedOrg = extractOrganizationFromMessage(msg, { allowStandalone: allowStandaloneOrg });
                if (
                  extractedOrg &&
                  (!next.organization ||
                    hasCorrectionIntent ||
                    /\b(?:company|organization|organisation|brand|business|startup)\s+(?:name\s+)?(?:is|:|to)\b/i.test(msg))
                ) {
                  if (prevOrg && prevOrg !== extractedOrg) {
                    rectifiedNotes.push(activeLang === 'te' ? `వ్యాపారం/సంస్థ (**${extractedOrg}**)` : `business (**${extractedOrg}**)`);
                  }
                  next.organization = extractedOrg;
                }

                  // Extract client name cleanly (never accept standalone outside lead full_name or askedForName)
                  const allowStandaloneName =
                    !next.clientName &&
                    ((currentStage === 'LEAD_CAPTURE' && leadStep === 'full_name') || Boolean(prevState.askedForName));
                  const extractedName = extractClientNameFromMessage(msg, { allowStandalone: allowStandaloneName });
                  if (
                    extractedName &&
                    (!next.clientName ||
                      hasCorrectionIntent ||
                      /\b(?:my\s+name\s+is|change\s+(?:my\s+)?name|update\s+(?:my\s+)?name|name\s+to)\b/i.test(msg))
                  ) {
                    if (prevName && prevName !== extractedName) {
                      rectifiedNotes.push(activeLang === 'te' ? `పేరు (**${extractedName}**)` : `name (**${extractedName}**)`);
                    }
                    next.clientName = extractedName;
                  } else if (
                    currentStage === 'LEAD_CAPTURE' &&
                    leadStep === 'full_name' &&
                    !next.clientName &&
                    !emailMatch &&
                    !extractedPhone &&
                    !msg.includes('?') &&
                    !hasCorrectionIntent &&
                    msg.trim().length >= 1
                  ) {
                    const badNameReply =
                      activeLang === 'te'
                        ? `"${msg}" అనేది పూర్తి పేరులాగా కనిపించడం లేదు. దయచేసి మీ **పూర్తి పేరు** అక్షరాలతో చెప్పగలరా (ఉదా: రవి కుమార్ / Ravi Kumar)?`
                        : `"${msg}" doesn't look like a full name — please share your **full name** using letters (for example, **Ravi Kumar**).`;
                    next.discoveryState = buildDiscoveryState({ intent: 'invalid_name', pendingEmailFix: undefined });
                    return {
                      reply: enforceRespectfulReply(badNameReply, activeLang),
                      draft: next,
                      readyToSubmit: false,
                      guardrailTriggered: false,
                      suggestedReplies: [],
                    };
                  }

                  // Handle explicit correction requests WITHOUT a new value ("my email is wrong", "change phone", "edit name", "wrong company")
                  if (hasCorrectionIntent && rectifiedNotes.length === 0 && !emailMatch && !extractedPhone) {
                    if (/\b(?:email|mail)\b/i.test(lower)) {
                      next.email = '';
                      next.discoveryState = buildDiscoveryState({ stage: 'LEAD_CAPTURE', leadStep: 'email', intent: 'rectify_email', pendingEmailFix: undefined });
                      const fixEmailPrompt =
                        activeLang === 'te'
                          ? 'తప్పకుండా అండి! దయచేసి మీ సరైన **ఇమెయిల్ అడ్రస్** (Email Address) చెప్పగలరా?'
                          : "No problem! Please share the corrected **email address** and I'll update it right away.";
                      return {
                        reply: enforceRespectfulReply(fixEmailPrompt, activeLang),
                        draft: next,
                        readyToSubmit: false,
                        guardrailTriggered: false,
                        suggestedReplies: [],
                      };
                    }
                    if (/\b(?:phone|mobile|cell|whatsapp|number)\b/i.test(lower)) {
                      next.phone = '';
                      next.discoveryState = buildDiscoveryState({ stage: 'LEAD_CAPTURE', leadStep: 'phone', intent: 'rectify_phone', pendingEmailFix: undefined });
                      const fixPhonePrompt =
                        activeLang === 'te'
                          ? 'తప్పకుండా అండి! దయచేసి మీ సరైన **ఫోన్ నంబర్** చెప్పగలరా?'
                          : "No problem! Please share your corrected **phone number** (7–15 digits) and I'll update it.";
                      return {
                        reply: enforceRespectfulReply(fixPhonePrompt, activeLang),
                        draft: next,
                        readyToSubmit: false,
                        guardrailTriggered: false,
                        suggestedReplies: [],
                      };
                    }
                    if (/\b(?:my\s+name|full\s+name|client\s+name|name)\b/i.test(lower) && !/\b(?:company|business|organization|org|project)\s+name\b/i.test(lower)) {
                      next.clientName = '';
                      next.discoveryState = buildDiscoveryState({ stage: 'LEAD_CAPTURE', leadStep: 'full_name', intent: 'rectify_name', askedForName: true, pendingEmailFix: undefined });
                      const fixNamePrompt =
                        activeLang === 'te'
                          ? 'తప్పకుండా అండి! దయచేసి మీ సరైన **పూర్తి పేరు** చెప్పగలరా?'
                          : "No problem! Please share your corrected **full name** and I'll update it.";
                      return {
                        reply: enforceRespectfulReply(fixNamePrompt, activeLang),
                        draft: next,
                        readyToSubmit: false,
                        guardrailTriggered: false,
                        suggestedReplies: [],
                      };
                    }
                    if (/\b(?:company|business|organization|organisation|org|brand|startup)\b/i.test(lower)) {
                      next.organization = '';
                      next.discoveryState = buildDiscoveryState({ stage: 'LEAD_CAPTURE', leadStep: 'business_name', intent: 'rectify_org', pendingEmailFix: undefined });
                      const fixOrgPrompt =
                        activeLang === 'te'
                          ? 'తప్పకుండా అండి! దయచేసి మీ సరైన **వ్యాపారం లేదా కంపెనీ పేరు** చెప్పగలరా (లేదా "Personal Project")?'
                          : 'No problem! Please share your corrected **business or company name** (or reply "Personal Project").';
                      return {
                        reply: enforceRespectfulReply(fixOrgPrompt, activeLang),
                        draft: next,
                        readyToSubmit: false,
                        guardrailTriggered: false,
                        suggestedReplies: [],
                      };
                    }
                  }

                  if (rectifiedNotes.length > 0) {
                    correctionAck +=
                      activeLang === 'te'
                        ? `సరిదిద్దాము — ${rectifiedNotes.join(', ')} అప్‌డేట్ చేయబడింది. `
                        : `Updated! I've rectified your ${rectifiedNotes.join(' and ')}. `;
                  }

                  // Extract optional projectTitle ("project called X" / "app called X" / "website for X")
                  const projectTitleMatch = msg.match(
                    /(?:project|app|platform|portal|website)\s+(?:called|named|is)\s+["']?([A-Za-z0-9][A-Za-z0-9\s&.-]{1,36})["']?/i,
                  );
                  if (projectTitleMatch && !next.projectTitle) {
                    next.projectTitle = smartTitleCase(projectTitleMatch[1].trim());
                  }

                  // Extract budget & timeline
                  const budgetMatch = msg.match(/([$₹€]\s?\d[\d,.]*\s?(?:k|K|m|M|L|lakhs?|cr)?|\b\d+k\b)/i);
                  if (budgetMatch) {
                    next.budgetRange = budgetMatch[0].trim();
                  }

                  const timelineMatch = msg.match(/\b(\d+\s*(?:weeks?|months?|days?)|q[1-4]\s*\d{0,4}|asap|urgent)\b/i);
                  if (timelineMatch) {
                    next.timeline = timelineMatch[0].trim();
                  }

                  // Extract deployment preference
                  if (/on-?prem|private server|self-host/i.test(msg)) {
                    next.deploymentPreference = 'On-Premise / Private VPC';
                  } else if (/aws|azure|cloud|saas/i.test(msg)) {
                    next.deploymentPreference = 'Cloud (AWS / Azure)';
                  }

                  // Match all 12 official RVITians services using strict word boundaries (never let "email" match "ai" or "rapid" match "api")
                  // Fruit / Agriculture / Produce business detection & E-Commerce classification
                  const isFruitBusinessMsg =
                    /\b(pandla|pandlu|pandi|fruit|fruits|mango|apples|grapes|orchard|fresh\s+produce|పండ్ల|పండ్లు|ఫల)\b/i.test(lower);
                  const explicitServiceSwitchRequest =
                    /\b(?:change|switch)\s+(?:service|category|project)\s+to\b|\binstead\s+of\s+website\b/i.test(lower);
                  const canUpdateService = !categoryLocked || explicitServiceSwitchRequest;

                  const explicitlyWantsMobileApp =
                    /\b(mobile|android|ios|play store|app store|flutter|react native)\b/i.test(lower) ||
                    (/\bapp\b/i.test(lower) && !/\bweb\s*app\b/i.test(lower));

                  const isContactOnlyTurn =
                    Boolean(emailMatch || extractedPhone) &&
                    !/\b(website|mobile|android|ios|app|erp|software|saas|cloud|api|ui\/?ux|figma|redesign|analytics|consulting|chatbot|ocr|llm|machine learning|store|ecommerce|e-commerce)\b/i.test(
                      lower,
                    );
                  const isContactOrMetaTurn =
                    Boolean(emailMatch || extractedPhone || isPureRespectRequest) ||
                    /^\s*(?:next\??|requirements?\s+confirmed\.?|confirm(?:ed)?\.?|that'?s\s+good\.?|okay|ok|sure|yes|avunu|సరే|నిర్ధారించాను)\s*[!.]*$/i.test(
                      lower.trim(),
                    );

                  if (!isContactOnlyTurn) {
                    if (canUpdateService && !isContactOrMetaTurn) {
                      if (/\b(e-?commerce|ecommerce|online store|online\s+sell|sell\s+online|cart|checkout|marketplace)\b/i.test(lower)) {
                        next.projectType = 'E-Commerce & Digital Storefront';
                        next.recommendedService = 'Website Development';
                        next.recommendedPlatform = 'RVITians LaunchPad';
                        categoryLocked = true;
                      } else if (/\b(ui\/?ux|wireframe|prototype|figma|redesign|design system|user experience)\b/i.test(lower)) {
                        next.projectType = 'UI/UX Design & Prototyping';
                        next.recommendedService = 'UI/UX Design';
                        next.recommendedPlatform = 'RVITians LaunchPad';
                        categoryLocked = true;
                      } else if (/\b(data science|analytics|bi dashboard|reporting|forecast|business intelligence|kpi)\b/i.test(lower)) {
                        next.projectType = 'Data & Business Analytics';
                        next.recommendedService = 'Data Science, Data Analytics & Business Analytics';
                        next.recommendedPlatform = 'RVITians CloudPulse';
                        categoryLocked = true;
                      } else if (/\b(api|apis|webhook|webhooks|third-?party|integrat\w*|connect two|sync between)\b/i.test(lower)) {
                        next.projectType = 'API Development & Integration';
                        next.recommendedService = 'API Development & Integration';
                        next.recommendedPlatform = 'RVITians Nexus Core';
                        categoryLocked = true;
                      } else if (/\b(consult\w*|advisory|roadmap|architecture review|audit|tech strategy)\b/i.test(lower)) {
                        next.projectType = 'IT Strategy & Architecture Consulting';
                        next.recommendedService = 'IT Consulting';
                        next.recommendedPlatform = 'RVITians Nexus Core';
                        categoryLocked = true;
                      } else if (explicitlyWantsMobileApp) {
                        next.projectType = 'Mobile Application (Android & iOS)';
                        next.recommendedService = 'Mobile Application Development';
                        next.recommendedPlatform = 'RVITians LaunchPad';
                        categoryLocked = true;
                      } else if (/\b(restaurant|cafe|bakery|food|dining|bistro|table reservation)\b/i.test(lower) && !next.projectType) {
                        next.projectType = 'Hospitality & Ordering Web Platform';
                        next.recommendedService = 'Website Development';
                        next.recommendedPlatform = 'RVITians LaunchPad';
                        categoryLocked = true;
                      } else if (/\b(ai|ocr|llm|rag|chatbot|machine learning|artificial intelligence|automat\w*)\b/i.test(lower)) {
                        next.projectType = 'AI & Intelligent Automation';
                        next.recommendedService = 'AI & Machine Learning';
                        next.recommendedPlatform = 'RVITians FlowEngine';
                      } else if (/\b(ecommerce|e-commerce|online store|storefront|cart|checkout|sell online)\b/i.test(lower)) {
                        next.projectType = 'E-Commerce & Digital Storefront';
                        next.recommendedService = 'Website Development';
                        next.recommendedPlatform = 'RVITians LaunchPad';
                        categoryLocked = true;
                      } else if (/\b(erp|inventory|procurement|invoic\w*|billing|attendance|payroll|clinic|hospital|school)\b/i.test(lower)) {
                        next.projectType = 'ERP & Business Automation';
                        next.recommendedService = 'ERP & Business Automation';
                        next.recommendedPlatform = 'RVITians OpsSuite';
                        categoryLocked = true;
                      } else if (/\b(enterprise|multi-?branch|multi-?department|large-?scale)\b/i.test(lower)) {
                        next.projectType = 'Enterprise Application';
                        next.recommendedService = 'Enterprise Application Development';
                        next.recommendedPlatform = 'RVITians OpsSuite';
                        categoryLocked = true;
                      } else if (/\b(saas|multi-?tenant|subscription|custom software)\b/i.test(lower)) {
                        next.projectType = 'Custom Software / SaaS Platform';
                        next.recommendedService = 'Custom Software Development';
                        next.recommendedPlatform = 'RVITians CloudPulse';
                        categoryLocked = true;
                      } else if (/\b(legacy|moderniz\w*|migrat\w*|digital transform\w*)\b/i.test(lower)) {
                        next.projectType = 'Digital Transformation & Modernization';
                        next.recommendedService = 'Digital Transformation';
                        next.recommendedPlatform = 'RVITians Nexus Core';
                        categoryLocked = true;
                      } else if (/\b(cloud|aws|azure|devops|kubernetes|hosting)\b/i.test(lower)) {
                        next.projectType = 'Cloud Infrastructure & Solutions';
                        next.recommendedService = 'Cloud Solutions';
                        next.recommendedPlatform = 'RVITians CloudPulse';
                      } else if (/\b(website|web app|portal|landing page|site|వెబ్‌సైట్|వెబ్సైట్)\b/i.test(lower)) {
                        next.projectType = 'Website & Web Portal';
                        next.recommendedService = 'Website Development';
                        next.recommendedPlatform = 'RVITians LaunchPad';
                        categoryLocked = true;
                      }
                    }
                  }

                    // Refine fruit business purpose while locking Website Development (never switch to AI & Machine Learning)
                    let updatedPurpose = currentDraft.discoveryState?.projectPurpose || '';
                    if (isFruitBusinessMsg) {
                      updatedPurpose = 'Fruit business (పండ్ల వ్యాపారం)';
                      if (!next.projectType || next.projectType === 'Website & Web Portal') {
                        next.projectType = 'E-Commerce Website Development';
                        next.recommendedService = 'Website Development';
                        next.recommendedPlatform = 'RVITians LaunchPad';
                        categoryLocked = true;
                      }
                      if (!next.projectGoal || next.projectGoal.length < 15) {
                        next.projectGoal = 'పండ్ల వ్యాపారం కోసం వెబ్‌సైట్ (Fruit Business Website & Online Store)';
                      }
                      if (!next.features.includes('Fruit catalog & pricing')) {
                        next.features.push('Fruit catalog & pricing');
                        confirmedReqs.add('పండ్ల రకాలు & ధరల జాబితా (Fruit Catalog & Pricing)');
                      }
                    }

                    // Extract business purpose when in BUSINESS_PURPOSE stage (e.g. "For my clothing brand", "Pandla vyaparam kosam")
                    const hasExplicitWebsiteOrProjectRequest =
                      /\b(website|web app|portal|landing page|site|ecommerce|e-commerce|online store|mobile app|app|erp|software|cloud|api|వెబ్‌సైట్)\b/i.test(
                        lower,
                      );
                    const purposePhraseMatch =
                      msg.match(/\b([A-Za-z][A-Za-z0-9\s&-]{2,40})\s+kosam\b/i) ||
                      msg.match(/\bfor\s+(?:my|our|a|an)?\s*([A-Za-z][A-Za-z0-9\s&-]{2,40})/i);

                    if (!updatedPurpose && (prevStage === 'BUSINESS_PURPOSE' || purposePhraseMatch)) {
                      const candidatePurpose = (purposePhraseMatch?.[1] || (!isContactOrMetaTurn ? msg : '')).trim();
                      if (
                        candidatePurpose &&
                        candidatePurpose.length >= 3 &&
                        !VAGUE_PHRASES.has(candidatePurpose.toLowerCase()) &&
                        !/^(?:next|confirm|confirmed|yes|no|ok|okay|hi|hello|that'?s\s+good)$/i.test(candidatePurpose)
                      ) {
                        updatedPurpose = smartTitleCase(candidatePurpose);
                        if (!next.projectGoal || next.projectGoal.length < 15) {
                          next.projectGoal = `${next.recommendedService || 'Website'} for ${updatedPurpose}`.slice(0, 500);
                        }
                      }
                    }

                    // Extract feature signals with strict word boundaries
                    const detectedFeatures: [RegExp, string][] = [
                      [/\b(offline|sync)\b/i, 'Offline-first sync'],
                      [/\b(rbac|role|permission)\b/i, 'Role-based access control'],
                      [/\b(ocr|pdf|document extraction)\b/i, 'Document OCR & extraction'],
                      [/\b(erp|inventory|stock)\b/i, 'Inventory & ERP management'],
                      [/\b(billing|invoic\w*|gst|stripe|payment|checkout)\b/i, 'Online payments & billing'],
                      [/\b(erp|inventory|stock|స్టాక్)\b/i, 'Inventory & stock management'],
                      [/\b(billing|invoic\w*|gst|stripe|payment|payments|upi|cod|cash on delivery|పేమెంట్|చెల్లింపు)\b/i, 'Online payments & billing'],
                      [/\b(mobile|android|ios|app)\b/i, 'Android & iOS mobile app'],
                      [/\b(dashboard|analytics|reporting)\b/i, 'Analytics & reporting dashboard'],
                      [/\b(sso|saml|oidc|login|auth\w*)\b/i, 'User authentication & accounts'],
                      [/\b(dashboard|analytics|reporting|admin|అడ్మిన్)\b/i, 'Admin dashboard & analytics'],
                      [/\b(sso|saml|oidc|login|auth\w*|account)\b/i, 'User authentication & accounts'],
                      [/\b(api|apis|webhook|integrat\w*)\b/i, 'REST APIs & third-party integrations'],
                      [/\b(menu|ordering|order|cart|bakery|cake|food)\b/i, 'Catalog & online ordering'],
                      [/\b(customiz\w*|custom cake)\b/i, 'Product customization options'],
                      [/\b(menu|ordering|order|orders|cart|bakery|cake|food|catalog|catalogue|fruits|pandla|ఆర్డర్|కేటలాగ్)\b/i, 'Catalog & online ordering'],
                      [/\b(customiz\w*|custom cake|weight|kg|dozen)\b/i, 'Product customization options'],
                      [/\b(reserv\w*|booking|appointment|schedul\w*)\b/i, 'Online booking & scheduling'],
                      [/\b(delivery|track\w*|dispatch)\b/i, 'Order & delivery tracking'],
                      [/\b(delivery|track\w*|dispatch|shipping|డెలివరీ)\b/i, 'Order & delivery tracking'],
                      [/\b(loyalty|reward|coupon|discount)\b/i, 'Loyalty points & promotions'],
                      [/\b(ui\/?ux|prototype|figma|redesign)\b/i, 'Interactive UI/UX design & prototyping'],
                    ];
                    const prevFeatureCount = next.features.length;
                    for (const [pattern, label] of detectedFeatures) {
                      if (pattern.test(msg) && !next.features.includes(label)) {
                        next.features.push(label);
                      }
                    }
                    const newlyAddedFeatures = next.features.slice(prevFeatureCount);

                    // Extract additionalRequirements
                    const addlSignals: [RegExp, string][] = [
                      [/\bstripe\b/i, 'Stripe payment gateway'],
                      [/\brazorpay\b/i, 'Razorpay integration'],
                      [/\bupi\b/i, 'UPI payments'],
                      [/\bwhatsapp\b/i, 'WhatsApp notifications'],
                      [/\bseo\b/i, 'SEO optimization'],
                      [/\b(responsive|mobile friendly)\b/i, 'Mobile responsive UI'],
                    ];
                    const matchedAddl = addlSignals
                      .filter(([re]) => re.test(msg))
                      .map(([, label]) => label)
                      .filter((label) => !next.additionalRequirements.toLowerCase().includes(label.toLowerCase()));
                    if (matchedAddl.length > 0) {
                      next.additionalRequirements = next.additionalRequirements
                        ? `${next.additionalRequirements}; ${matchedAddl.join(', ')}`
                        : matchedAddl.join(', ');
                    }

                    // Capture projectGoal if message describes project scope rather than pure greeting/contact-only
                    // Capture projectGoal if message describes substantive project scope
                    const hasProjectDescriptor =
                      /\b(build|develop|create|launch|make|redesign|portal|platform|dashboard|system|application|app|software|store|shop|ecommerce|e-commerce|restaurant|bakery|cafe|salon|gym|hotel|pharmacy|clinic|school|logistics|saas|ordering|booking|tracking|management|inventory|marketplace|offline|ocr|erp|workflow|website|analytics|cloud|api|design|automate|delivery|crm|pos|loyalty|bot|assistant|pandla|vyaparam|fruit|fruits|వెబ్‌సైట్|పండ్ల)\b/i.test(
                        lower,
                      );
                    const isPureIntro = Boolean(extractedName || extractedOrg) && !hasProjectDescriptor;
                    const isPureContact = Boolean(emailMatch || extractedPhone) && !hasProjectDescriptor;
                    const isGenericGreeting =
                      /^(?:hi|hello|hey|good morning|good afternoon|good evening|namaskaram|నమస్కారం|start a project|new project|help me|start|yo|hiya)[!.\s]*$/i.test(
                        lower.trim(),
                      );
                    const isSimpleAck =
                      /^\s*(?:that['’]?s\s+good|thats\s+good|sounds\s+good|good|nice|great|ok|okay|alright|fine|cool|manchidi|bagundi|సరే|మంచిది)\s*[!.]*$/i.test(
                        lower.trim(),
                      );

                    const isBareCategoryRequest =
                      /^\s*(?:naaku|naku|maku|i|we|mujhe|memu)?\s*(?:oka|a|an|ek)?\s*(?:e-?commerce\s+)?(?:website|web\s*app|online\s*store|mobile\s*app|app|erp|software|saas|cloud)\s*(?:kavali|chahiye|banana\s+hai|cheyali|kavalanukuntunnanu|kavalanukuntunnaru|need|want)?[.!?\s]*$/i.test(
                        lower,
                      ) ||
                      /^\s*(?:i|we|naaku|naku|mujhe)\s+(?:want|need)\s+(?:to\s+(?:build|create|make|launch)\s+)?(?:a|an|oka)?\s*(?:website|online\s+store|mobile\s+app|app|erp|software)\s*[.!]*$/i.test(
                        lower,
                      );

                    if (
                      msg.length >= 12 &&
                      msg.length >= 10 &&
                      !isPureIntro &&
                      !isPureContact &&
                      !isGenericGreeting &&
                      !isSimpleAck &&
                      !isContactOrMetaTurn &&
                      !isBareCategoryRequest &&
                      (!next.projectGoal || next.projectGoal.length < 25)
                    ) {
                      if (hasProjectDescriptor || (next.clientName && msg.split(/\s+/).length >= 4 && !msg.endsWith('?'))) {
                        next.projectGoal = msg.slice(0, 500);
                      }
                    }

                    // Handle vague single-phrase input ("a website") -> PROJECT_DISCOVERY without forcing generic form
                    if (VAGUE_PHRASES.has(lower.trim())) {
                        currentStage = 'PROJECT_DISCOVERY';
                        next.discoveryState = buildDiscoveryState({ intent: 'project_discovery' });
                        const vagueReply =
                          activeLang === 'te'
                            ? 'తప్పకుండా అండి! మీకు ఏ రకమైన సేవ సరిపోతుందో తెలుసుకోవడానికి — దీనిని ఎవరు ఉపయోగిస్తారు (కస్టమర్లు లేదా మీ టీమ్) మరియు దీని ద్వారా ఏమి చేయాలనుకుంటున్నారో చెప్పగలరా?'
                            : "I'd be happy to help you choose the right **RVITians** service! To tailor this for you: who will use it, and what do you want it to do?";
                        return {
                          reply: enforceRespectfulReply(vagueReply, activeLang),
                          draft: next,
                          readyToSubmit: false,
                          guardrailTriggered: false,
                          suggestedReplies: [],
                        };
                      }

                      const hasProject = Boolean(next.projectGoal || next.features.length > 0);
                      const hasClient = Boolean(next.clientName);
                      const hasContact = Boolean(next.email || next.phone);
                      let readyToSubmit = Boolean(hasClient && hasProject && hasContact);
                      const alreadyKnewClient = Boolean(currentDraft.clientName);
                      // Handle greeting or neutral acknowledgment in GREETING stage WITHOUT jumping to forms or resetting later stages
                      if (isGenericGreeting && !next.projectType && !next.projectGoal && currentStage === 'GREETING') {
                        currentStage = 'GREETING';
                        next.discoveryState = buildDiscoveryState({ intent: 'greeting' });
                        const prefix = next.clientName ? `Hello **${next.clientName}**! ` : 'Hello! ';
                        const greetingReply =
                          activeLang === 'te'
                            ? teluguStyle === 'transliteration'
                              ? `Namaskaram${next.clientName ? `, **${next.clientName}** garu` : ''}! Nenu **Talksy AI**, **RVITians** nundi mee project sahayakudini. Nenu meeku ela sahayam cheyagalano cheppagalara?`
                              : `నమస్కారం${next.clientName ? `, **${next.clientName}** గారు` : ''}! నేను **Talksy AI**, **RVITians** నుండి మీ ప్రాజెక్ట్ సహాయకుడిని. నేను మీకు ఏ విధంగా సహాయం చేయగలనో దయచేసి చెప్పగలరా?`
                            : activeLang === 'hi'
                              ? `Namaste${next.clientName ? `, **${next.clientName}**` : ''}! Main **Talksy AI** hoon, **RVITians** se aapka project guide. Batayein main aaj aapki kya madad kar sakta hoon?`
                              : `${prefix}Welcome to **RVITians**! I'm **Talksy AI**, your project guide. How may I assist you today — feel free to ask about our services or share anything you're thinking of building.`;
                        return {
                          reply: enforceRespectfulReply(greetingReply, activeLang),
                          draft: next,
                          readyToSubmit: false,
                          guardrailTriggered: false,
                          suggestedReplies: [],
                        };
                      }

                      // Answer common consultative & industry-specific follow-up questions warmly instead of repeating greetings
                      let advisoryAnswer = '';
                      if (/\b(android\b.*\bios|ios\b.*\bandroid|both android|start with android|cross-?platform)\b/i.test(lower)) {
                        advisoryAnswer =
                          'Great question! With a modern cross-platform build (like React Native or Flutter), RVITians can launch on **both Android and iOS** from one shared codebase — saving time and keeping both apps in sync unless you prefer a phased Android-first launch. ';
                      } else if (/\b(web\b.*\bmobile|mobile\b.*\bweb|website or app|app or website)\b/i.test(lower)) {
                        advisoryAnswer =
                          'Great question! If customers will re-order often or want push notifications, a **Mobile App** shines — while a **Website** is easiest for first-time discovery via search and links. Many teams start with one and pair them cleanly. ';
                      } else if (newlyAddedFeatures.length > 0 && alreadyKnewClient) {
                        advisoryAnswer = `Awesome — I've added **${newlyAddedFeatures.join(', ')}** to your **Key Features** on the left! `;
                      } else if (!currentDraft.projectGoal && /\b(healthcare|clinic|hospital|pharmacy|medical|telemedicine|patient)\b/i.test(lower)) {
                        advisoryAnswer =
                          'For **Healthcare**, teams usually get the fastest impact from **appointment booking, digital patient records/prescriptions, WhatsApp/SMS reminders, and secure billing**. ';
                      } else if (!currentDraft.projectGoal && /\b(education|school|college|academy|coaching|edtech|lms|student)\b/i.test(lower)) {
                        advisoryAnswer =
                          'For **Education & EdTech**, popular core modules include **student/parent portals, attendance & timetables, online fee billing, and course/exam tracking**. ';
                      } else if (!currentDraft.projectGoal && /\b(logistics|fleet|delivery|shipping|freight|warehouse)\b/i.test(lower)) {
                        advisoryAnswer =
                          'For **Logistics**, key high-ROI features are **live shipment/GPS tracking, an offline-ready driver app, automated dispatch, and digital POD/invoicing**. ';
                      } else if (!currentDraft.projectGoal && /\b(fintech|finance|banking|accounting|loan|payment)\b/i.test(lower)) {
                        advisoryAnswer =
                          'For **FinTech & Finance**, we prioritize **role-based access, KYC/verification workflows, automated ledger & GST invoicing, and real-time audit trails**. ';
                      }
                        if (isSimpleAck && currentStage === 'GREETING' && !next.projectType && !next.projectGoal) {
                          next.discoveryState = buildDiscoveryState({ intent: 'acknowledgment' });
                          const ackReply =
                            activeLang === 'te'
                              ? 'చాలా సంతోషం అండి! మీకు RVITians సేవల గురించి తెలుసుకోవాలన్నా లేదా ఏదైనా ప్రాజెక్ట్ ఆలోచన గురించి చర్చించాలన్నా ఎప్పుడైనా అడగవచ్చు.'
                              : "Glad to hear that! Whenever you'd like to ask about **RVITians** services or explore a project idea, please feel free to share — I'm here to help.";
                          return {
                            reply: enforceRespectfulReply(ackReply, activeLang),
                            draft: next,
                            readyToSubmit: false,
                            guardrailTriggered: false,
                            suggestedReplies: [],
                          };
                        }

                        const chatLang = detectChatLanguage(msg) !== 'en'
                          ? detectChatLanguage(msg)
                          : (currentDraft.discoveryState?.preferredLanguage || 'en');

                        const projectCategory =
                          next.projectType.toLowerCase().includes('e-commerce')
                        // Derive projectCategory smoothly and lock once identified
                        const derivedCategory = prevState.categoryLocked && prevState.projectCategory
                          ? prevState.projectCategory
                          : next.projectType.toLowerCase().includes('e-commerce') || isFruitBusinessMsg
                            ? 'ecommerce'
                            : next.recommendedService === 'Mobile Application Development'
                              ? 'mobile_app'
                              : next.recommendedService === 'ERP & Business Automation'
                                ? 'erp'
                                : next.recommendedService === 'AI & Machine Learning'
                                  ? 'ai_automation'
                                  : next.recommendedService === 'Website Development'
                                    ? 'website'
                                    : next.recommendedService && next.projectType
                                      ? 'custom_software'
                                      : prevState.projectCategory || '';

                        // Mark answered discovery topics
                        if (/\b(sell|selling|product|products|catalog|catalogue|categories|customers|b2b|b2c|clothing|electronics|grocery|food|కేటలాగ్|ధరలు|రకాలు)\b/i.test(lower)) {
                          answeredTopics.add('products');
                        }
                        if (/\b(cart|checkout|payment|payments|stripe|razorpay|upi|cod|login|register|account|registration|పేమెంట్)\b/i.test(lower)) {
                          answeredTopics.add('checkout');
                        }
                        if (/\b(inventory|stock|tracking|order tracking|admin|dashboard|shipping|delivery|డెలివరీ|స్టాక్)\b/i.test(lower)) {
                          answeredTopics.add('operations');
                        }
                              if (/\b(android|ios|both|customers|internal|field|staff|team)\b/i.test(lower)) {
                                answeredTopics.add('platforms');
                              }
                              if (/\b(offline|push|notification|gps|camera|sync|login)\b/i.test(lower)) {
                                answeredTopics.add('capabilities');
                              }
                              if (/\b(billing|invoice|gst|inventory|hr|payroll|approvals|branch)\b/i.test(lower)) {
                                answeredTopics.add('modules');
                              }
                              if (/\b(chatbot|ocr|document|workflow|automat|whatsapp|crm|predict)\b/i.test(lower)) {
                                answeredTopics.add('usecase');
                              }

                              const isConfirmingSummary =
                                Boolean(prevState.summaryShown) &&
                                /^(?:yes|yeah|yep|yup|looks good|correct|confirm|proceed|ok|okay|sure|avunu|sari|haan|theek hai)\b/i.test(lower.trim());
                              summaryConfirmed = Boolean(prevState.summaryConfirmed || isConfirmingSummary);
                              summaryShown = Boolean(prevState.summaryShown);
                              // Determine intent flags for progression ("Next?", "Requirements confirmed.")
                              const isAskingNext = /^\s*(?:next\??|what['’]?s\s+next\??|next\s+step\??|తదుపరి|ముందుకు)\s*[?!.]*$/i.test(lower.trim());
                              const isConfirmingRequirements =
                                /\b(requirements?\s+confirmed|confirm\s+requirements?|looks\s+good|నిర్ధారించాను|సరిపోతాయి)\b/i.test(lower) ||
                                ((Boolean(prevState.summaryShown) || currentStage === 'REQUIREMENTS_CONFIRMATION') &&
                                  /^(?:yes|yeah|yep|yup|correct|confirm|confirmed|proceed|ok|okay|sure|avunu|అవును|సరే)\b/i.test(lower.trim()));

                              next.discoveryState = {
                                intent: readyToSubmit ? 'ready_to_submit' : hasProject ? 'project_discovery' : 'greeting',
                                projectCategory: typeof projectCategory === 'string' ? projectCategory : (derivedCategory || ''),
                                preferredLanguage: chatLang,
                                answeredTopics: Array.from(answeredTopics),
                                summaryShown,
                                summaryConfirmed,
                              };
                              if (isConfirmingRequirements) {
                                summaryShown = true;
                                summaryConfirmed = true;
                                if (next.features.length === 0 && (derivedCategory === 'website' || derivedCategory === 'ecommerce' || isFruitBusinessMsg || updatedPurpose.toLowerCase().includes('fruit'))) {
                                  next.features = [
                                    'Catalog & online ordering',
                                    'Online payments & billing',
                                    'Order & delivery tracking',
                                    'Admin dashboard & stock management',
                                  ];
                                }
                                for (const f of next.features) confirmedReqs.add(f);
                                if (!next.projectGoal || next.projectGoal.length < 15) {
                                  next.projectGoal = updatedPurpose
                                    ? `${next.recommendedService || 'Website Development'} for ${updatedPurpose}`
                                    : `${next.recommendedService || 'Website Development'} project`;
                                }
                              }

                              let reply = '';
                                  // Consultive advisory snippets (non-blocking helpers)
                                  advisoryAnswer = '';
                                  if (/\b(android\b.*\bios|ios\b.*\bandroid|both android|start with android|cross-?platform)\b/i.test(lower)) {
                                    advisoryAnswer =
                                      'With a modern cross-platform build (React Native or Flutter), RVITians can launch on **both Android and iOS** from one shared codebase unless you prefer an Android-first rollout. ';
                                  } else if (/\b(web\b.*\bmobile|mobile\b.*\bweb|website or app|app or website)\b/i.test(lower)) {
                                    advisoryAnswer =
                                      'If customers re-order often, a **Mobile App** works wonderfully, while a **Website** is easiest for instant discovery via search and links. Many businesses pair both cleanly. ';
                                  } else if (newlyAddedFeatures.length > 0 && Boolean(currentDraft.clientName)) {
                                    advisoryAnswer =
                                      activeLang === 'te'
                                        ? `తప్పకుండా అండి — **${newlyAddedFeatures.join(', ')}** ను మీ ప్రాజెక్ట్ జాబితాలో చేర్చాము. `
                                        : `Noted — I've added **${newlyAddedFeatures.join(', ')}** to your **Key Features** on the left. `;
                                  }

                                  const hasIdentifiedCategory = Boolean(derivedCategory || next.projectType || hasExplicitWebsiteOrProjectRequest);
                                  const hasPurposeOrGoal = Boolean(updatedPurpose || (next.projectGoal && next.projectGoal.trim().length >= 10 && !isGenericGreeting));
                                  const hasProjectScope = Boolean(hasIdentifiedCategory && hasPurposeOrGoal);

                                  // Strict monotonic stage calculation (never jump backward to GREETING once a project has begun)
                                  const hasFullName = Boolean(next.clientName.trim());
                                  const hasBusinessName = Boolean(next.organization.trim());
                                  const hasPhone = Boolean(next.phone.trim());
                                  const hasEmail = Boolean(next.email.trim());
                                  const allLeadFieldsDone = hasFullName && hasBusinessName && hasPhone && hasEmail;
                                  const legacyMinimalReady = Boolean(hasFullName && hasEmail && hasProjectScope);

                                  if (prevStage === 'COMPLETED') {
                                    currentStage = 'COMPLETED';
                                  } else if (allLeadFieldsDone && hasProjectScope) {
                                    currentStage = 'ENQUIRY_SUBMISSION';
                                    leadStep = 'done';
                                    readyToConfirmEnquiry = true;
                                    summaryConfirmed = true;
                                    summaryShown = true;
                                  } else if (
                                    summaryConfirmed ||
                                    prevStage === 'LEAD_CAPTURE' ||
                                    (hasFullName && hasProjectScope)
                                  ) {
                                    currentStage = 'LEAD_CAPTURE';
                                    leadStep = getLeadCaptureStep(next);
                                    if (leadStep === 'done') {
                                      currentStage = 'ENQUIRY_SUBMISSION';
                                      readyToConfirmEnquiry = true;
                                    } else if (prevStage !== 'LEAD_CAPTURE' && prevStage !== 'REQUIREMENTS_CONFIRMATION' && legacyMinimalReady) {
                                      // Legacy 2-turn payload that already contains name + contact without org
                                      currentStage = 'ENQUIRY_SUBMISSION';
                                      readyToConfirmEnquiry = true;
                                    }
                                  } else if (hasProjectScope) {
                                    // Either REQUIREMENTS_DISCOVERY or REQUIREMENTS_CONFIRMATION
                                    const allWebsiteTopicsCovered =
                                      answeredTopics.has('products') && answeredTopics.has('checkout') && answeredTopics.has('operations');
                                    if (
                                      prevStage === 'REQUIREMENTS_CONFIRMATION' ||
                                      (summaryShown && !summaryConfirmed) ||
                                      (isAskingNext && allWebsiteTopicsCovered)
                                    ) {
                                      currentStage = 'REQUIREMENTS_CONFIRMATION';
                                      summaryShown = true;
                                    } else {
                                      const greeting = hasClient
                                        ? `Great to meet you, **${next.clientName}**${next.organization ? ` from **${next.organization}**` : ''}! `
                                        : next.organization
                                          ? `Great to hear from **${next.organization}**! `
                                          : '';
                                      reply =
                                        `${correctionAck}${greeting}What kind of product or business goal are you looking to build with **RVITians** — for instance, a **website or e-commerce store**, **mobile app**, **custom software / ERP**, **cloud & API integrations**, or **AI automation**?`;
                                      currentStage = 'REQUIREMENTS_DISCOVERY';
                                    }
                                  } else if (hasIdentifiedCategory) {
                                    currentStage = 'BUSINESS_PURPOSE';
                                  } else if (prevStage !== 'GREETING') {
                                      currentStage = prevStage;
                                    } else {
                                      currentStage = 'PROJECT_DISCOVERY';
                                    }

                                    readyToSubmit = Boolean(
                                      hasProjectScope &&
                                      hasFullName &&
                                      (hasEmail || hasPhone) &&
                                      (allLeadFieldsDone || legacyMinimalReady),
                                    );

                                    reply = '';
                                    if (currentStage === 'PROJECT_DISCOVERY') {
                                      const greeting = hasFullName
                                        ? activeLang === 'te'
                                          ? `మిమ్మల్ని కలుసుకోవడం చాలా సంతోషం, **${next.clientName}** గారు! `
                                          : `Lovely to meet you, **${next.clientName}**! `
                                        : '';
                                      if (activeLang === 'te') {
                                        reply =
                                          teluguStyle === 'transliteration'
                                            ? `${correctionAck}${greeting}**RVITians** tho meeru elanti project cheyali anukuntunnaru — **Website**, **Mobile App**, **Custom Software / ERP**, leda **AI Automation**? Dayachesi cheppagalara.`
                                            : `${correctionAck}${greeting}**RVITians** ద్వారా మీరు ఏ రకమైన ప్రాజెక్ట్ చేయాలనుకుంటున్నారో దయచేసి చెప్పగలరా — **వెబ్‌సైట్**, **మొబైల్ యాప్**, **కస్టమ్ సాఫ్ట్‌వేర్ / ERP**, లేదా **AI ఆటోమేషన్**?`;
                                      } else if (activeLang === 'hi') {
                                        reply = `${correctionAck}Aap **RVITians** ke saath kis tarah ka project banana chahte hain — **Website**, **Mobile App**, **Custom Software / ERP**, ya **AI Automation**?`;
                                      } else {
                                        reply = `${correctionAck}${greeting}What kind of product or business goal are you looking to build with **RVITians** — such as a **website**, **mobile app**, **custom software / ERP**, or **AI automation**?`;
                                      }
                                    } else if (currentStage === 'BUSINESS_PURPOSE') {
                                      if (activeLang === 'te') {
                                        reply =
                                          teluguStyle === 'transliteration'
                                            ? `Chala santosham andi! Memu mee kosam **${next.recommendedService}** lo sahayam cheyagalamu. Dayachesi ee website ye vyaparam leda avasaram kosam kavalanukuntunnaro cheppagalara?`
                                            : `చాలా సంతోషం అండి! మేము మీ కోసం **${getCategoryLabelTe(derivedCategory, next.recommendedService)}** రూపొందించడంలో సహాయం చేయగలము. దయచేసి ఈ వెబ్‌సైట్ ఏ వ్యాపారం లేదా అవసరం కోసం కావాలనుకుంటున్నారో చెప్పగలరా?`;
                                      } else {
                                        reply = `Certainly! We can help build your **${next.recommendedService}** solution. May I ask what business or purpose this project is for?`;
                                      }
                                    } else if (currentStage === 'REQUIREMENTS_DISCOVERY') {
                                        const isFruitFlow = isFruitBusinessMsg || updatedPurpose.toLowerCase().includes('fruit');
                                        if ((derivedCategory as string) === 'mobile_app') {
                                          if (!answeredTopics.has('platforms')) {
                                            reply =
                                              activeLang === 'te'
                                                ? 'మంచిదండి! ఈ మొబైల్ యాప్ **Android, iOS లేదా రెండింటి** కోసమా — అలాగే దీనిని మీ కస్టమర్లు ఉపయోగిస్తారా లేదా మీ సిబ్బంది ఉపయోగిస్తారా?'
                                                : `${correctionAck}${advisoryAnswer}Should this **Mobile App** target **Android, iOS, or both** — and is it for customers or your internal team?`;
                                          } else {
                                            reply =
                                              activeLang === 'te'
                                                ? 'అర్థమైంది అండి! ఈ యాప్‌లో **లాగిన్, నోటిఫికేషన్లు, ఆన్‌లైన్ పేమెంట్స్ లేదా ఆఫ్‌లైన్ సింక్** వంటి వాటిలో మీకు ముఖ్యమైన ఫీచర్లు ఏమిటో చెప్పగలరా?'
                                                : `${correctionAck}Which features are essential for your app — **user login, push notifications, offline sync, or online payments**?`;
                                          }
                                        } else if (isFruitFlow || derivedCategory === 'ecommerce' || derivedCategory === 'website') {
                                          if (!answeredTopics.has('products') && !answeredTopics.has('products_asked')) {
                                            answeredTopics.add('products_asked');
                                            reply =
                                              activeLang === 'te'
                                                ? isFruitFlow
                                                  ? 'పండ్ల వ్యాపారం కోసం వెబ్‌సైట్ రూపొందించడం చాలా మంచి ఆలోచన అండి. మీ వెబ్‌సైట్‌లో కేవలం పండ్ల రకాలు మరియు వాటి ధరల జాబితా (Catalogue) మాత్రమే చూపించాలనుకుంటున్నారా, లేక కస్టమర్లు నేరుగా ఆన్‌లైన్‌లో ఆర్డర్ చేసి హోమ్ డెలివరీ పొందే సౌకర్యం కావాలనుకుంటున్నారా?'
                                                  : 'చాలా మంచిదండి! మీ వెబ్‌సైట్‌లో ఏ ఉత్పత్తులు లేదా సేవలు ఉంటాయో, మరియు కస్టమర్లకు ఆన్‌లైన్ ఆర్డరింగ్ కావాలా లేదా సమాచార ప్రదర్శన సరిపోతుందా అని చెప్పగలరా?'
                                                : isFruitFlow
                                                  ? 'A website for your fruit business is a wonderful idea! Would you like an informational fruit catalogue with daily prices, or full online ordering with cart and home delivery?'
                                                  : `${correctionAck}${advisoryAnswer}What products or services will your website feature, and will visitors need online ordering?`;
                                          } else if (!answeredTopics.has('checkout') && !answeredTopics.has('checkout_asked')) {
                                            answeredTopics.add('checkout_asked');
                                            reply =
                                              activeLang === 'te'
                                                ? 'తప్పకుండా అండి! తదుపరి — మీ కస్టమర్ల కోసం **కిలోల/డజన్ల వారీగా ధరలు**, **ఆన్‌లైన్ పేమెంట్స్ (UPI / కార్డులు) లేదా క్యాష్ ఆన్ డెలివరీ (COD)**, మరియు **హోమ్ డెలివరీ ట్రాకింగ్** వంటి ఫీచర్లు కావాలనుకుంటున్నారా?'
                                                : `${correctionAck}For the next step: would you like **cart & checkout**, **online payments (UPI / cards / COD)**, and **customer accounts** included?`;
                                          } else {
                                            answeredTopics.add('operations_asked');
                                            reply =
                                              activeLang === 'te'
                                                ? 'చాలా బాగుంది అండి! రోజూ పండ్ల స్టాక్, ధరలు అప్‌డేట్ చేయడానికి **అడ్మిన్ డ్యాష్‌బోర్డ్** మరియు డెలివరీ ప్రాంతాల సెట్టింగ్స్ కూడా కావాలా? మీ అవసరాలన్నీ పూర్తయితే "నిర్ధారించాను" (Requirements confirmed) అని చెప్పగలరు.'
                                                : `${correctionAck}Would you also like an **admin dashboard** to manage daily stock, prices, and orders, along with delivery tracking? Whenever you're happy with the scope, just say **"Requirements confirmed"**.`;
                                          }
                                        } else {
                                          reply =
                                            chatLang === 'te'
                                              ? `${correctionAck}Got it! Meeku **user login, push notifications, offline sync, leda online payments** lo em features mukhyam?`
                                              : chatLang === 'hi'
                                                ? `${correctionAck}Samajh gaya! Is app mein **user login, push notifications, offline sync, ya online payments** mein se kaunse features zaroori hain?`
                                                : `${correctionAck}Got it! Which mobile features matter most — **user login, push notifications, offline sync, or online payments**?`;
                                          activeLang === 'te'
                                            ? 'మీ ప్రాజెక్ట్ కోసం మీకు ముఖ్యంగా కావాల్సిన ఫీచర్లు, యూజర్ల సంఖ్య లేదా ఏవైనా ప్రత్యేక అవసరాలు ఉంటే దయచేసి చెప్పగలరా?'
                                            : `${correctionAck}${advisoryAnswer}Could you share the key features or workflows you want included so we can finalize the requirements?`;
                                        }
                                      } else if (!hasClient && !hasContact && !summaryShown && next.features.length >= 2 && /\b(done|that'?s all|summary|next|proceed)\b/i.test(lower)) {
                                        summaryShown = true;
                                        if (next.discoveryState) next.discoveryState.summaryShown = true;
                                      } else if (currentStage === 'REQUIREMENTS_CONFIRMATION') {
                                        const reqList =
                                          next.features.length > 0
                                            ? next.features.join(', ')
                                            : 'Fruit catalog & pricing, Online ordering, Home delivery & Admin dashboard';
                                        reply =
                                          activeLang === 'te'
                                            ? `**మీ ప్రాజెక్ట్ వివరాల సారాంశం**\n- **సేవ:** ${getCategoryLabelTe(derivedCategory, next.recommendedService)}\n- **ఉద్దేశ్యం:** ${updatedPurpose || next.projectGoal}\n- **ప్రధాన ఫీచర్లు:** ${reqList}\n\nఈ వివరాలు అన్నీ సరైనవేనా అండి? దయచేసి నిర్ధారించండి (Confirm) లేదా మార్పులు ఉంటే చెప్పగలరా.`
                                            : `**Requirements Summary**\n- **Service:** ${next.recommendedService}\n- **Purpose:** ${updatedPurpose || next.projectGoal}\n- **Key Features:** ${reqList}\n\nDoes everything look accurate? Please reply **confirmed** to proceed with your enquiry details.`;
                                      } else if (currentStage === 'LEAD_CAPTURE') {
                                          // Strict 1-by-1 sequence: Full name -> Business/Company name -> Phone number -> Email address
                                          if (leadStep === 'full_name') {
                                            if (activeLang === 'te') {
                                              reply =
                                                teluguStyle === 'transliteration'
                                                  ? `Dhanyavadalu andi! Mee **Website Development** avasaraalanu note chesamu. Enquiry pampadaniki munduga dayachesi mee **poorthi peru (Full Name)** cheppagalara?`
                                                  : `ధన్యవాదాలు అండి! మీ **${getCategoryLabelTe(derivedCategory, next.recommendedService)}** అవసరాలను నమోదు చేసుకున్నాము. మీ ఎంక్వైరీని మా RVITians బృందానికి పంపడానికి ముందుగా, దయచేసి మీ **పూర్తి పేరు** (Full Name) చెప్పగలరా?`;
                                            } else {
                                              reply = `Thank you! We have locked your **${next.recommendedService}** requirements. To prepare your enquiry for the RVITians team, may I please have your **full name**?`;
                                            }
                                          } else if (leadStep === 'business_name') {
                                            if (activeLang === 'te') {
                                              reply =
                                                teluguStyle === 'transliteration'
                                                  ? `${correctionAck}Dhanyavadalu, **${next.clientName}** garu! Thadupari, dayachesi mee **vyaparam leda company peru** (Business / Company Name) cheppagalara? (Personal project aithe 'Personal Project' ani cheppavachu.)`
                                                  : `${correctionAck}ధన్యవాదాలు, **${next.clientName}** గారు! తదుపరి, దయచేసి మీ **వ్యాపారం లేదా కంపెనీ పేరు** (Business / Company Name) చెప్పగలరా? (వ్యక్తిగత ప్రాజెక్ట్ అయితే 'Personal Project' అని చెప్పవచ్చు.)`;
                                            } else {
                                              reply = `${correctionAck}Thank you, **${next.clientName}**! I've noted your name. Next, what is your **business or company name**? (Or simply say "Personal Project" if this is an individual project.)`;
                                            }
                                          } else if (leadStep === 'phone') {
                                            if (activeLang === 'te') {
                                              reply =
                                                teluguStyle === 'transliteration'
                                                  ? `${correctionAck}Chala manchidandi (**${next.organization}**)! Ma RVITians team mimmalni sampradinchadaniki mee **phone number** ivvagalara?`
                                                  : `${correctionAck}చాలా మంచిదండి (**${next.organization}**)! మా RVITians బృందం మిమ్మల్ని సంప్రదించడానికి దయచేసి మీ **ఫోన్ నంబర్** (Phone Number) ఇవ్వగలరా?`;
                                            } else {
                                              reply = `${correctionAck}Got it — **${next.organization}**! Could you please share the best **phone number** for our RVITians team to reach you?`;
                                            }
                                          } else {
                                            // leadStep === 'email'
                                            if (activeLang === 'te') {
                                              reply =
                                                teluguStyle === 'transliteration'
                                                  ? `${correctionAck}Dhanyavadalu andi (**${next.phone}**)! Chivariga, project vivaralu pampadaniki mee **email address** cheppagalara?`
                                                  : `${correctionAck}ధన్యవాదాలు అండి (**${next.phone}**)! చివరిగా, ప్రాజెక్ట్ వివరాలు మరియు అప్‌డేట్స్ పంపడానికి మీ **ఇమెయిల్ అడ్రస్** (Email Address) చెప్పగలరా?`;
                                            } else {
                                              reply = `${correctionAck}Noted your phone as **${next.phone}**! Finally, could you please share your **email address** so our team can send your project updates and Reference ID?`;
                                            }
                                          }
                                        } else if (currentStage === 'ENQUIRY_SUBMISSION') {
                                          const contacts = [next.phone, next.email].filter(Boolean).join(' · ');
                                          if ((activeLang as string) === 'te') {
                                            reply =
                                              `${correctionAck}ధన్యవాదాలు, **${next.clientName}** గారు! మీ **${getCategoryLabelTe(derivedCategory, next.recommendedService)}** ఎంక్వైరీ వివరాలను ఒకసారి సరిచూసుకోండి:\n` +
                                              `- **పేరు:** ${next.clientName}\n` +
                                              `- **వ్యాపారం / సంస్థ:** ${next.organization || 'Personal Project'}\n` +
                                              `- **సంప్రదింపు వివరాలు:** ${contacts}\n\n` +
                                              `ఏదైనా వివరం తప్పుగా ఉంటే మార్చమని చెప్పగలరు (ఉదా: "change email to ..."), లేదా **Confirm & Send to RVITians** బటన్ పై క్లిక్ చేయండి!`;
                                          } else if ((activeLang as string) === 'hi') {
                                            reply = `${correctionAck}Shukriya, **${next.clientName}**! Aapka **${next.recommendedService}** brief aur contact (${contacts}) tayyar hai. Details check karke **Confirm & Send to RVITians** par click karein!`;
                                          } else {
                                            reply =
                                              `${correctionAck}${advisoryAnswer}Everything is ready, **${next.clientName}**! Please double-check your details below:\n` +
                                              `- **Name:** ${next.clientName}\n` +
                                              `- **Business:** ${next.organization || 'Personal Project'}\n` +
                                              `- **Phone:** ${next.phone || '—'}\n` +
                                              `- **Email:** ${next.email || '—'}\n` +
                                              `- **Service:** ${next.recommendedService}\n\n` +
                                              `If anything needs fixing, just tell me (for example, *"change email to ..."* or *"my phone is wrong"*). Otherwise, click **Confirm & Send to RVITians** (or reply **confirm**) to submit!`;
                                          }
                                        } else {
                                          // COMPLETED
                                          reply =
                                            activeLang === 'te'
                                              ? 'మీ ప్రాజెక్ట్ ఎంక్వైరీ ఇప్పటికే విజయవంతంగా సమర్పించబడింది అండి! మీ రసీదులో ఉన్న Tracking ID తో **Track Request** లో మీ ప్రాజెక్ట్ స్టేటస్‌ను ట్రాక్ చేయవచ్చు — మా RVITians బృందం కొన్ని నిమిషాల్లోనే మిమ్మల్ని సంప్రదిస్తుంది.'
                                              : 'Your project enquiry has already been submitted! You can use your Tracking ID on the receipt to track your project status anytime in **Track Request**, and our RVITians team will get in contact with you within a few minutes.';
                                        }
  next.discoveryState = buildDiscoveryState({
    intent: currentStage.toLowerCase(),
    projectCategory: derivedCategory,
    projectPurpose: updatedPurpose,
    categoryLocked,
    askedForName: leadStep === 'full_name',
    pendingEmailFix,
  });

  return {
    reply: enforceRespectfulReply(reply, activeLang),
    draft: next,
    readyToSubmit,
    guardrailTriggered: false,
    suggestedReplies: [],
  };
}

export class SlidingWindowRateLimiter {
                                          private buckets = new Map<string, number[]>();
                                          private readonly windowMs: number;
                                          private readonly maxRequests: number;

                                          constructor(windowMs = 60_000, maxRequests = 30) {
                                            this.windowMs = windowMs;
                                            this.maxRequests = maxRequests;
                                          }

                                          check(key: string, nowMs = Date.now()): { allowed: boolean; remaining: number; retryAfterSec: number } {
                                            const cutoff = nowMs - this.windowMs;
                                            const recent = (this.buckets.get(key) ?? []).filter((ts) => ts > cutoff);
                                            if (recent.length >= this.maxRequests) {
                                              const oldest = recent[0] ?? nowMs;
                                              const retryAfterSec = Math.max(1, Math.ceil((oldest + this.windowMs - nowMs) / 1000));
                                              this.buckets.set(key, recent);
                                              return { allowed: false, remaining: 0, retryAfterSec };
                                            }
                                            recent.push(nowMs);
                                            this.buckets.set(key, recent);
                                            return {
                                              allowed: true,
                                              remaining: Math.max(0, this.maxRequests - recent.length),
                                              retryAfterSec: 0,
                                            };
                                          }
                                        }

                                        export const ROUTE_SEO_META: Record<AppRoute, RouteSeoMeta> = {
                                          '/': {
                                            route: '/',
                                            title: 'RVITians — Software Engineering & Technology Solutions',
                                            description:
                                              'RVITians is an independent software engineering and technology solutions company designing scalable custom software, cloud platforms, and intelligent digital systems.',
                                            keywords: 'Software Engineering Company, Technology Solutions, Custom Software Development, Digital Innovation',
                                            canonicalPath: '/',
                                          },
                                          '/about': {
                                            route: '/about',
                                            title: 'About RVITians — Engineering With Purpose & Innovation',
                                            description:
                                              'Learn about RVITians philosophy, mission, engineering principles, and our seven-stage software delivery lifecycle.',
                                            keywords: 'About RVITians, Software Engineering Culture, Technology Consulting, Engineering Principles',
                                            canonicalPath: '/about',
                                          },
                                          '/services': {
                                            route: '/services',
                                            title: 'Software Engineering & Cloud Services | RVITians',
                                            description:
                                              'Explore twelve specialized disciplines: Custom Software, Web Development, Mobile Apps, Enterprise Software, AI & ML, Cloud Solutions, APIs, UI/UX, ERP, Analytics, and IT Consulting.',
                                            keywords: 'Web Development, Mobile App Development, AI Development, Enterprise Software, Cloud Solutions, API Integration, ERP Development, Data Analytics',
                                            canonicalPath: '/services',
                                          },
                                          '/solutions': {
                                            route: '/solutions',
                                            title: 'Enterprise & Digital Solutions | RVITians',
                                            description:
                                              'Business-outcome technology solutions covering legacy modernization, unified workflow digitization, digital portals, and AI-assisted data pipelines.',
                                            keywords: 'Digital Transformation, Legacy Modernization, Workflow Digitization, Customer Portals, AI Data Pipelines',
                                            canonicalPath: '/solutions',
                                          },
                                          '/products': {
                                            route: '/products',
                                            title: 'Software Platform Domains & Products | RVITians',
                                            description:
                                              'Customizable platform architectures across five domains: RVITians OpsSuite, CloudPulse, Nexus Core, FlowEngine, and LaunchPad.',
                                            keywords: 'SaaS Development, Business Applications, Enterprise Platforms, Workflow Automation, Custom Digital Platforms',
                                            canonicalPath: '/products',
                                          },
                                          '/portfolio': {
                                            route: '/portfolio',
                                            title: 'Engineered Portfolio & Case Studies | RVITians',
                                            description:
                                              'Explore RVITians delivered platforms including Medico Overseas, Timetable Management System, Traya Yukti Core LMS, ANNADHATTA SARATHI, and MetaExtractor & Correlation.',
                                            keywords: 'Medico Overseas, Timetable Management System, Traya Yukti LMS, ANNADHATTA SARATHI, MetaExtractor, RVITians Projects',
                                            canonicalPath: '/portfolio',
                                          },
                                          '/careers': {
                                            route: '/careers',
                                            title: 'Engineering & Design Careers | RVITians',
                                            description:
                                              'Explore full-stack, data science & analytics, frontend/mobile, and UI/UX design tracks at RVITians Technologies.',
                                            keywords: 'Software Engineering Careers, Full-Stack Engineer, Data Scientist, UI/UX Designer',
                                            canonicalPath: '/careers',
                                          },
                                          '/contact': {
                                            route: '/contact',
                                            title: 'Contact RVITians — Start a Software Engineering Project',
                                            description:
                                              'Connect with RVITians in Chebrolu, Guntur, Andhra Pradesh for custom software enquiries, architecture consulting, and digital product engineering.',
                                            keywords: 'Contact RVITians, Software Development Enquiries, Technology Consulting',
                                            canonicalPath: '/contact',
                                          },
                                          '/chat': {
                                            route: '/chat',
                                            title: 'AI Project Scoping Assistant | RVITians',
                                            description:
                                              'Scope your custom software, cloud platform, mobile app, or AI workflow with the interactive RVITians Project Scoping Chatboard and track active submissions.',
                                            keywords: 'AI Project Scoping, Requirements Assistant, Software Estimation, RVITians Chatboard',
                                            canonicalPath: '/chat',
                                          },
                                          '/admin': {
                                            route: '/admin',
                                            title: 'Engineering Triage & Operations Console | RVITians',
                                            description:
                                              'Authenticated RVITians developer and operations triage portal for reviewing project requests, conceptual briefs, inquiries, and client communications.',
                                            keywords: 'RVITians Admin Console, Project Triage, Conceptual Engineering Briefs',
                                            canonicalPath: '/admin',
                                          },
                                          '/privacy': {
                                            route: '/privacy',
                                            title: 'Privacy Policy | RVITians',
                                            description:
                                              'Privacy practices, data collection transparency, security safeguards, and user rights for RVITians digital properties.',
                                            keywords: 'RVITians Privacy Policy, Data Security, Personal Information',
                                            canonicalPath: '/privacy',
                                          },
                                          '/terms': {
                                            route: '/terms',
                                            title: 'Terms & Conditions | RVITians',
                                            description:
                                              'Website usage terms, intellectual property, MSA/SOW commercial governance, and applicable Indian law for RVITians.',
                                            keywords: 'RVITians Terms and Conditions, Intellectual Property, Master Services Agreement',
                                            canonicalPath: '/terms',
                                          },
                                          '/sitemap': {
                                            route: '/sitemap',
                                            title: 'Website Sitemap | RVITians',
                                            description:
                                              'Complete directory of all RVITians corporate pages, engineering services, solutions, platform domains, and legal documentation.',
                                            keywords: 'RVITians Sitemap, Directory, Navigation',
                                            canonicalPath: '/sitemap',
                                          },
                                          '/crew': {
                                            route: '/crew',
                                            title: 'Crew Workspace | RVITians',
                                            description: 'RVITians internal crew workspace for tasks, projects, announcements, and team profiles.',
                                            keywords: 'RVITians Crew, Team Workspace',
                                            canonicalPath: '/crew',
                                          },
                                          '/buildx': {
                                            route: '/buildx',
                                            title: 'BuildX – Student Freelancing Platform | RVITians',
                                            description: 'BuildX connects RVIT Autonomous student engineers with live client sprints, verified skill portfolios, AI project matching, and mentored delivery.',
                                            keywords: 'BuildX, Student Freelancing Platform, RVIT Autonomous Guntur, RVITians',
                                            canonicalPath: '/buildx',
                                          },
                                        };

                                        export function getRouteSeoMeta(route: AppRoute): RouteSeoMeta {
                                          return ROUTE_SEO_META[route] ?? ROUTE_SEO_META['/'];
                                        }

                                        export interface HomeSectionNavItem {
                                          id: string;
                                          label: string;
                                          mappedRoute?: AppRoute;
                                        }

                                        export const HOME_NAV_SECTIONS: readonly HomeSectionNavItem[] = [
                                          { id: 'hero-banner', label: 'Home', mappedRoute: '/' },
                                          { id: 'overview', label: 'About', mappedRoute: '/about' },
                                          { id: 'our-offerings', label: 'Services', mappedRoute: '/services' },
                                          { id: 'why-rvitians', label: 'Solutions', mappedRoute: '/solutions' },
                                          { id: 'ecosystem', label: 'Products', mappedRoute: '/products' },
                                          { id: 'our-work-item-swiper', label: 'Portfolio', mappedRoute: '/portfolio' },
                                          { id: 'careers-preview', label: 'Careers', mappedRoute: '/careers' },
                                          { id: 'contact-us', label: 'Contact', mappedRoute: '/contact' },
                                        ] as const;

                                        export function easeOutQuart(progress: number): number {
                                          const clamped = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
                                          return 1 - Math.pow(1 - clamped, 4);
                                        }

                                        export function computeScrollProgress(
                                          scrollY: number,
                                          scrollHeight: number,
                                          viewportHeight: number,
                                        ): number {
                                          const maxScroll = Math.max(0, scrollHeight - viewportHeight);
                                          if (maxScroll <= 0) return 0;
                                          return Math.min(1, Math.max(0, scrollY / maxScroll));
                                        }

                                        export function resolveActiveHomeSection(
                                          sections: ReadonlyArray<{ id: string; top: number; bottom: number }>,
                                          anchorOffset = 140,
                                          isAtBottom = false,
                                        ): string {
                                          if (sections.length === 0) return 'hero-banner';
                                          if (isAtBottom) return sections[sections.length - 1].id;
                                          let activeId = sections[0].id;
                                          for (const sec of sections) {
                                            if (sec.top <= anchorOffset && sec.bottom > anchorOffset * 0.45) {
                                              activeId = sec.id;
                                            } else if (sec.top <= anchorOffset) {
                                              activeId = sec.id;
                                            }
                                          }
                                          return activeId;
                                        }

                                        export function computeCircularOffset(index: number, activeIndex: number, total: number): number {
                                          if (total <= 0) return 0;
                                          const normActive = ((activeIndex % total) + total) % total;
                                          let diff = index - normActive;
                                          const half = total / 2;
                                          if (diff > half) diff -= total;
                                          if (diff < -half) diff += total;
                                          return diff;
                                        }

                                        export interface SpiralItemTransform {
                                          offset: number;
                                          xPx: number;
                                          yPx: number;
                                          zPx: number;
                                          rotateYDeg: number;
                                          rotateZDeg: number;
                                          scale: number;
                                          opacity: number;
                                          zIndex: number;
                                          isCenter: boolean;
                                          isVisible: boolean;
                                        }

                                        export function computeSpiralItemTransform(
                                          index: number,
                                          activeIndex: number,
                                          total: number,
                                          spreadScale = 1,
                                        ): SpiralItemTransform {
                                          const clampedActive = total > 0 ? Math.max(0, Math.min(total - 1, activeIndex)) : 0;
                                          const offset = index - clampedActive;
                                          const abs = Math.abs(offset);
                                          const helixAngle = offset * 0.92;
                                          const verticalScale = Math.max(0.76, Math.min(1.14, spreadScale));

                                          const xPx = Math.round(Math.sin(helixAngle) * 320 * spreadScale);
                                          const yPx = Math.round(offset * 136 * verticalScale);
                                          const zPx = Math.round((Math.cos(helixAngle) - 1) * 195 - abs * 36);
                                          const rotateYDeg = Number(Math.max(-36, Math.min(36, -Math.sin(helixAngle) * 26)).toFixed(2));
                                          const rotateZDeg = Number(Math.max(-9, Math.min(9, Math.sin(offset * 0.7) * 5.5)).toFixed(2));
                                          const scale = Number(Math.max(0.52, 1 - abs * 0.11).toFixed(3));
                                          const isVisible = abs <= 4;
                                          const opacity = isVisible ? Number(Math.max(0.26, 1 - abs * 0.18).toFixed(2)) : 0;
                                          const zIndex = 40 - abs * 5;

                                          return {
                                            offset,
                                            xPx,
                                            yPx,
                                            zPx,
                                            rotateYDeg,
                                            rotateZDeg,
                                            scale,
                                            opacity,
                                            zIndex,
                                            isCenter: offset === 0,
                                            isVisible,
                                          };
                                        }

                                        export interface CoverflowItemTransform {
                                          offset: number;
                                          translateXPercent: number;
                                          translateZPx: number;
                                          rotateYDeg: number;
                                          scale: number;
                                          opacity: number;
                                          zIndex: number;
                                          isCenter: boolean;
                                          isVisible: boolean;
                                        }

                                        export function computeCoverflowTransform(
                                          index: number,
                                          activeIndex: number,
                                          total: number,
                                        ): CoverflowItemTransform {
                                          const offset = index - activeIndex;
                                          const abs = Math.abs(offset);
                                          const sign = offset === 0 ? 0 : offset > 0 ? 1 : -1;

                                          if (abs === 0) {
                                            return {
                                              offset,
                                              translateXPercent: 0,
                                              translateZPx: 0,
                                              rotateYDeg: 0,
                                              scale: 1,
                                              opacity: 1,
                                              zIndex: 35,
                                              isCenter: true,
                                              isVisible: true,
                                            };
                                          }

                                          if (abs === 1) {
                                            return {
                                              offset,
                                              translateXPercent: sign * 66,
                                              translateZPx: -135,
                                              rotateYDeg: -sign * 34,
                                              scale: 0.85,
                                              opacity: 0.85,
                                              zIndex: 25,
                                              isCenter: false,
                                              isVisible: true,
                                            };
                                          }

                                          if (abs === 2) {
                                            return {
                                              offset,
                                              translateXPercent: sign * 116,
                                              translateZPx: -260,
                                              rotateYDeg: -sign * 46,
                                              scale: 0.7,
                                              opacity: 0.48,
                                              zIndex: 15,
                                              isCenter: false,
                                              isVisible: true,
                                            };
                                          }

                                          return {
                                            offset,
                                            translateXPercent: sign * 145,
                                            translateZPx: -360,
                                            rotateYDeg: -sign * 52,
                                            scale: 0.56,
                                            opacity: 0,
                                            zIndex: 5,
                                            isCenter: false,
                                            isVisible: false,
                                          };
                                        }

                                        export interface BentoTileMotion {
                                          row: 0 | 1;
                                          isActive: boolean;
                                          isRowActive: boolean;
                                          flexWeight: number;
                                          offset: number;
                                        }

                                        export function computeBentoTileMotion(
                                          index: number,
                                          activeIndex: number,
                                          total = 5,
                                        ): BentoTileMotion {
                                          const clampedActive = total > 0 ? Math.max(0, Math.min(total - 1, activeIndex)) : 0;
                                          const row: 0 | 1 = index < 3 ? 0 : 1;
                                          const activeRow: 0 | 1 = clampedActive < 3 ? 0 : 1;
                                          const isActive = index === clampedActive;
                                          const isRowActive = row === activeRow;

                                          let flexWeight = 1;
                                          if (isActive) {
                                            flexWeight = row === 0 ? 1.85 : 1.65;
                                          } else if (isRowActive) {
                                            flexWeight = 1;
                                          } else if (row === 0) {
                                            const restWeights = [1.28, 1.05, 0.92] as const;
                                            flexWeight = restWeights[index] ?? 1;
                                          } else {
                                            flexWeight = index === 3 ? 1.15 : 1;
                                          }

                                          return {
                                            row,
                                            isActive,
                                            isRowActive,
                                            flexWeight,
                                            offset: index - clampedActive,
                                          };
                                        }

                                        export interface IsometricCardTransform {
                                          row: number;
                                          col: number;
                                          staggerXPx: number;
                                          staggerYPx: number;
                                          elevateZPx: number;
                                          flowWavePx: number;
                                          isHighlighted: boolean;
                                        }

                                        export function computeIsometricCardTransform(
                                          index: number,
                                          activeIndex: number | null = null,
                                          columns = 6,
                                          wavePhase = 0,
                                        ): IsometricCardTransform {
                                          const safeCols = Math.max(1, columns);
                                          const row = Math.floor(index / safeCols);
                                          const col = index % safeCols;
                                          const isHighlighted = activeIndex === index;

                                          // Isometric row stagger creates diagonal architectural flow across the 6-column matrix
                                          const staggerXPx = (row % 2 === 1 ? 18 : -18) + (col - (safeCols - 1) / 2) * 2;
                                          const staggerYPx = (col % 2 === 1 ? 8 : 0);
                                          const waveAngle = wavePhase + row * 0.85 + col * 0.55;
                                          const flowWavePx = Number((Math.sin(waveAngle) * 6).toFixed(2));
                                          const elevateZPx = isHighlighted ? 44 : Number((14 + Math.cos(waveAngle) * 6).toFixed(2));

                                          return {
                                            row,
                                            col,
                                            staggerXPx,
                                            staggerYPx,
                                            elevateZPx,
                                            flowWavePx,
                                            isHighlighted,
                                          };
                                        }

                                        export const SOCIAL_PLATFORM_ORDER: readonly SocialPlatformId[] = [
                                          'instagram',
                                          'facebook',
                                          'youtube',
                                          'github',
                                          'linkedin',
                                          'whatsapp',
                                        ] as const;

                                        export const DEFAULT_SOCIAL_LINKS: readonly SocialLinkItem[] = [
                                          {
                                            id: 'instagram',
                                            label: 'Instagram',
                                            url: 'https://www.instagram.com/rvitians/',
                                            enabled: true,
                                          },
                                          {
                                            id: 'facebook',
                                            label: 'Facebook',
                                            url: 'https://www.facebook.com/rvitians/',
                                            enabled: true,
                                          },
                                          {
                                            id: 'youtube',
                                            label: 'YouTube',
                                            url: 'https://www.youtube.com/@rvitians',
                                            enabled: true,
                                          },
                                          {
                                            id: 'github',
                                            label: 'GitHub',
                                            url: 'https://github.com/rvitians',
                                            enabled: true,
                                          },
                                          {
                                            id: 'linkedin',
                                            label: 'LinkedIn',
                                            url: 'https://www.linkedin.com/company/rvitians/',
                                            enabled: true,
                                          },
                                          {
                                            id: 'whatsapp',
                                            label: 'WhatsApp Channel',
                                            url: 'https://whatsapp.com/channel/0029VaRVITians',
                                            enabled: true,
                                          },
                                        ] as const;

                                        export function isValidHttpUrl(rawUrl: string): boolean {
                                          const trimmed = rawUrl.trim();
                                          if (!trimmed || trimmed.length > 500) return false;
                                          try {
                                            const parsed = new URL(trimmed);
                                            return parsed.protocol === 'http:' || parsed.protocol === 'https:';
                                          } catch {
                                            return false;
                                          }
                                        }

                                        export function sanitizeSocialLinks(input: unknown): SocialLinkItem[] {
                                          const incomingMap = new Map<SocialPlatformId, Partial<SocialLinkItem>>();
                                          if (Array.isArray(input)) {
                                            for (const raw of input) {
                                              if (raw && typeof raw === 'object') {
                                                const id = String((raw as Partial<SocialLinkItem>).id ?? '').trim().toLowerCase() as SocialPlatformId;
                                                if ((SOCIAL_PLATFORM_ORDER as readonly string[]).includes(id)) {
                                                  incomingMap.set(id, raw as Partial<SocialLinkItem>);
                                                }
                                              }
                                            }
                                          }

                                          return DEFAULT_SOCIAL_LINKS.map((def) => {
                                            const patch = incomingMap.get(def.id);
                                            if (!patch) {
                                              return { ...def };
                                            }
                                            const cleanUrl = sanitizeText(patch.url, 500);
                                            const enabled = typeof patch.enabled === 'boolean' ? patch.enabled : def.enabled;
                                            return {
                                              id: def.id,
                                              label: def.label,
                                              url: cleanUrl,
                                              enabled,
                                            };
                                          });
                                        }

                                        export function validateSocialLinks(items: readonly SocialLinkItem[]): ValidationResult {
                                          const errors: Record<string, string> = {};
                                          for (const item of items) {
                                            const url = item.url.trim();
                                            if (item.enabled && !isValidHttpUrl(url)) {
                                              errors[item.id] = `Enter a valid https:// or http:// link for ${item.label} before enabling it.`;
                                            } else if (!item.enabled && url.length > 0 && !isValidHttpUrl(url)) {
                                              errors[item.id] = `If provided, ${item.label} URL must start with https:// or http://.`;
                                            }
                                          }
                                          return {
                                            valid: Object.keys(errors).length === 0,
                                            errors,
                                          };
                                        }

                                        export function getVisibleSocialLinks(items: readonly SocialLinkItem[]): SocialLinkItem[] {
                                          return items.filter((item) => item.enabled && isValidHttpUrl(item.url));
                                        }



