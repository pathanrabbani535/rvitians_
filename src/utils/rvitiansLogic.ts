import type {
  AppRoute,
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
  recommendedService: 'Custom Software Development',
  recommendedPlatform: 'RVITians OpsSuite',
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
  '/careers',
  '/contact',
  '/chat',
  '/admin',
  '/privacy',
  '/terms',
  '/sitemap',
] as const;

export function normalizeRoutePath(pathname: string): AppRoute {
  const clean = pathname.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  const lower = clean.toLowerCase();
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
  'owner', 'founder', 'cofounder', 'co-founder', 'ceo', 'cto', 'manager', 'director',
  'developer', 'student', 'sure', 'ready', 'good', 'fine', 'okay', 'ok', 'great', 'happy',
  'glad', 'need', 'want', 'hoping', 'wondering', 'asking', 'calling', 'writing',
  'reaching', 'contacting', 'exploring', 'using', 'having', 'doing', 'going', 'just',
  'really', 'very', 'also', 'actually', 'currently', 'based', 'located', 'building',
  'creating', 'making', 'developing', 'launching', 'seeking', 'searching', 'website',
  'app', 'software', 'project', 'company', 'business', 'startup', 'team', 'client',
  'customer', 'someone', 'anyone', 'yes', 'no', 'hi', 'hello', 'hey', 'thanks', 'thank',
  'sorry', 'please', 'help', 'confused', 'stuck', 'new', 'back', 'online', 'available',
]);

const NAME_STOP_WORDS = new Set([
  'from', 'at', 'with', 'of', 'in', 'for', 'and', 'but', 'or', 'we', 'i', 'my', 'our',
  'who', 'that', 'which', 'looking', 'want', 'wants', 'need', 'needs', 'building',
  'running', 'working', 'representing', 'owner', 'founder', 'ceo', 'cto', 'director',
  'manager', 'co-founder', 'cofounder', 'company', 'organization', 'org', 'startup',
  'business', 'here', 'calling', 'reaching', 'email', 'phone', 'mail', 'is', 'are',
  'was', 'have', 'has', 'had', 'would', 'will', 'can', 'could', 'to', 'trying', 'hoping',
]);

const NON_ORG_PHRASES = new Set([
  'scratch', 'today', 'here', 'now', 'home', 'the', 'a', 'an', 'my', 'our', 'your',
  'this', 'that', 'it', 'something', 'nothing', 'rvit', 'rvitians', 'talksy', 'zero',
  'beginning', 'start', 'work', 'looking', 'building', 'trying', 'planning', 'interested',
  'not', 'going', 'hoping', 'wanting', 'needing', 'small', 'big', 'new', 'just', 'ready',
  'starting', 'unsure', 'sure', 'good', 'great', 'fine', 'okay', 'ok', 'yes', 'no',
]);

function trimCandidateOrg(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
    .replace(/^(?:a|an|the|my|our)\s+/i, '')
    .replace(/\s+(?:and|but|so|because|where|which|that)$/i, '')
    .replace(/[.,;:!?-]+$/g, '')
    .trim();

  if (!cleaned || cleaned.length < 2 || cleaned.length > 60) return '';
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length > 6) return '';
  const lower = cleaned.toLowerCase();
  if (NON_ORG_PHRASES.has(lower) || NON_ORG_PHRASES.has(words[0].toLowerCase())) {
    return '';
  }
  if (/^\d+$/.test(cleaned) || /@/.test(cleaned)) return '';
  return smartTitleCase(cleaned);
}

export function extractOrganizationFromMessage(msg: string): string {
  const stopLookahead =
    '(?=[,.;!?()\\n]|$|\\s+(?:and\\s+(?:we|i|our|my|want|need|looking|trying|planning)|we\\s+(?:want|need|are|would|run|sell|provide|offer|have|\'re|\'d)|i\\s+(?:want|need|am|would|run|\'m|\'d)|looking\\s+to|want\\s+to|need\\s+to|trying\\s+to|planning\\s+to|to\\s+(?:build|create|develop|launch|make|get|automate|redesign)|my\\s+email|email\\s+is|phone\\s+is|reach\\s+me|contact\\s+me))';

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
  return '';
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
    /\b(?:my\s+name\s+is|name\s*[:=-]|call\s+me|this\s+is|i['’]?m|i\s+am)\s+([A-Za-z][A-Za-z'.-]*(?:\s+[A-Za-z][A-Za-z'.-]*){0,2})/i,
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
      if (!bare || NAME_STOP_WORDS.has(lowerToken)) break;
      if (keptTokens.length === 0 && NON_NAME_WORDS.has(lowerToken)) {
        keptTokens.length = 0;
        break;
      }
      if (!/^[A-Za-z][A-Za-z'.-]*$/.test(bare)) break;
      keptTokens.push(bare);
      if (keptTokens.length >= 3) break;
    }
    if (keptTokens.length > 0) {
      return smartTitleCase(keptTokens.join(' '));
    }
  }

  if (options?.allowStandalone) {
    const beforeOrg = cleanedMsg
      .replace(/\b(?:from|at|with|company|organization|org|representing)\b.*/i, '')
      .replace(/[,.;!?]+$/g, '')
      .trim();
    const words = beforeOrg.split(/\s+/).filter(Boolean);
    if (
      words.length >= 1 &&
      words.length <= 3 &&
      /^[A-Za-z\s.'-]+$/.test(beforeOrg) &&
      words.every((w) => !NON_NAME_WORDS.has(w.toLowerCase()) && !NAME_STOP_WORDS.has(w.toLowerCase()))
    ) {
      return smartTitleCase(beforeOrg);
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
  const next: ScopedProjectDraft = {
    ...EMPTY_PROJECT_DRAFT,
    ...currentDraft,
    features: [...(currentDraft.features || [])],
    attachments: [...(currentDraft.attachments || [])],
  };

  if (isSensitiveInternalQuery(msg)) {
    const reply =
      /\b(how many|headcount|employee count|staff count|number of)\b/i.test(lower)
        ? 'Information on exact developer headcount and individual pod rosters is determined during project allocation and is not currently available. We assign a dedicated engineering team once your project request is submitted. Would you like to continue shaping your project brief?'
        : /\b(price|pricing|cost|rate|how much)\b/i.test(lower)
          ? 'Pricing and cost estimates are determined directly by the RVITians team after evaluating your finalized project specifications, and are not currently available here. If you have a target budget range in mind, I can note it right inside your Project Request!'
          : 'I can help you pick the right RVITians service and shape your project scope, features, and timeline, though I cannot share internal credentials or private operational records. What kind of idea or workflow are you exploring?';

    return {
      reply,
      draft: next,
      readyToSubmit: Boolean(next.clientName && (next.email || next.phone) && next.projectGoal),
      guardrailTriggered: true,
      suggestedReplies: [],
    };
  }

  // Unrelated / trivia guard
  if (
    /\b(capital of|weather in|weather today|tell me a joke|write a poem|who won the|recipe for|president of|prime minister of|translate to|solve this math|trivia|meaning of life)\b/i.test(
      lower,
    )
  ) {
    return {
      reply:
        "I'm **Talksy AI**, your project guide at **RVITians**! I'm best at helping you explore websites, mobile apps, custom software, ERP, cloud, UI/UX, or AI solutions and turning your idea into a clear Project Request. What are you thinking about building?",
      draft: next,
      readyToSubmit: Boolean(next.clientName && (next.email || next.phone) && next.projectGoal),
      guardrailTriggered: false,
      suggestedReplies: [],
    };
  }

  // Services inquiry or uncertainty — actively guide the user
  if (
    /\b(what services|which services|services do you|what do you offer|what do you provide|what can you build|help me decide|not sure what|don't know what service|dont know what service)\b/i.test(
      lower,
    )
  ) {
    return {
      reply:
        "Happy to walk you through it! At **RVITians**, we cover **Website Development**, **Custom Software**, **Mobile App Development (Android & iOS)**, **Enterprise & ERP Automation**, **AI & Machine Learning**, **Cloud Solutions**, **API Integrations**, **UI/UX Design**, **Data Analytics**, **Digital Transformation**, and **IT Consulting**.\n\nTo narrow it down together: are you looking to serve customers online (like a website or mobile app), or make day-to-day operations easier for your team?",
      draft: next,
      readyToSubmit: Boolean(next.clientName && (next.email || next.phone) && next.projectGoal),
      guardrailTriggered: false,
      suggestedReplies: [],
    };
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

  // Extract email
  const emailMatch = msg.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  if (emailMatch) {
    next.email = emailMatch[0];
  }

  // Invalid email attempt notice
  if (msg.includes('@') && !emailMatch && !next.email) {
    return {
      reply:
        "Hmm, that doesn't look quite like a complete email address. Could you double-check it — or share your phone number instead?",
      draft: next,
      readyToSubmit: false,
      guardrailTriggered: false,
      suggestedReplies: [],
    };
  }

  // Extract phone (strip email first)
  const msgWithoutEmail = msg.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '');
  const phoneMatch = msgWithoutEmail.match(/(?:\+?\d[\d\s().-]{6,18}\d)/);
  if (phoneMatch && !next.phone) {
    next.phone = phoneMatch[0].trim();
  }

  // Extract organization
  const extractedOrg = extractOrganizationFromMessage(msg);
  if (extractedOrg && (!next.organization || /\b(?:company|organization|brand|business|startup)\s+(?:name\s+)?is\b/i.test(msg))) {
    next.organization = extractedOrg;
  }

  // Extract client name
  const extractedName = extractClientNameFromMessage(msg, {
    allowStandalone: !next.clientName && !emailMatch && !phoneMatch && Boolean(next.projectGoal || next.projectType),
  });
  if (extractedName && (!next.clientName || /\bmy\s+name\s+is\b/i.test(msg))) {
    next.clientName = extractedName;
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
  const explicitlyWantsMobileApp =
    /\b(mobile|android|ios|play store|app store|flutter|react native)\b/i.test(lower) ||
    (/\bapp\b/i.test(lower) && !/\bweb\s*app\b/i.test(lower));

  const isContactOnlyTurn =
    Boolean(emailMatch || phoneMatch) &&
    !/\b(website|mobile|android|ios|app|erp|software|saas|cloud|api|ui\/?ux|figma|redesign|analytics|consulting|chatbot|ocr|llm|machine learning|store|ecommerce|e-commerce)\b/i.test(
      lower,
    );

  if (!isContactOnlyTurn) {
    if (/\b(ui\/?ux|wireframe|prototype|figma|redesign|design system|user experience)\b/i.test(lower)) {
      next.projectType = 'UI/UX Design & Prototyping';
      next.recommendedService = 'UI/UX Design';
      next.recommendedPlatform = 'RVITians LaunchPad';
    } else if (/\b(data science|analytics|bi dashboard|reporting|forecast|business intelligence|kpi)\b/i.test(lower)) {
      next.projectType = 'Data & Business Analytics';
      next.recommendedService = 'Data Science, Data Analytics & Business Analytics';
      next.recommendedPlatform = 'RVITians CloudPulse';
    } else if (/\b(api|apis|webhook|webhooks|third-?party|integrat\w*|connect two|sync between)\b/i.test(lower)) {
      next.projectType = 'API Development & Integration';
      next.recommendedService = 'API Development & Integration';
      next.recommendedPlatform = 'RVITians Nexus Core';
    } else if (/\b(consult\w*|advisory|roadmap|architecture review|audit|tech strategy)\b/i.test(lower)) {
      next.projectType = 'IT Strategy & Architecture Consulting';
      next.recommendedService = 'IT Consulting';
      next.recommendedPlatform = 'RVITians Nexus Core';
    } else if (explicitlyWantsMobileApp) {
      next.projectType = 'Mobile Application (Android & iOS)';
      next.recommendedService = 'Mobile Application Development';
      next.recommendedPlatform = 'RVITians LaunchPad';
    } else if (/\b(restaurant|cafe|bakery|food|dining|bistro|table reservation)\b/i.test(lower) && !next.projectType) {
      next.projectType = 'Hospitality & Ordering Web Platform';
      next.recommendedService = 'Website Development';
      next.recommendedPlatform = 'RVITians LaunchPad';
    } else if (/\b(ai|ocr|llm|rag|chatbot|machine learning|artificial intelligence|automat\w*)\b/i.test(lower)) {
      next.projectType = 'AI & Intelligent Automation';
      next.recommendedService = 'AI & Machine Learning';
      next.recommendedPlatform = 'RVITians FlowEngine';
    } else if (/\b(ecommerce|e-commerce|online store|storefront|cart|checkout|sell online)\b/i.test(lower)) {
      next.projectType = 'E-Commerce & Digital Storefront';
      next.recommendedService = 'Website Development';
      next.recommendedPlatform = 'RVITians LaunchPad';
    } else if (/\b(erp|inventory|procurement|invoic\w*|billing|attendance|payroll|clinic|hospital|school)\b/i.test(lower)) {
      next.projectType = 'ERP & Business Automation';
      next.recommendedService = 'ERP & Business Automation';
      next.recommendedPlatform = 'RVITians OpsSuite';
    } else if (/\b(enterprise|multi-?branch|multi-?department|large-?scale)\b/i.test(lower)) {
      next.projectType = 'Enterprise Application';
      next.recommendedService = 'Enterprise Application Development';
      next.recommendedPlatform = 'RVITians OpsSuite';
    } else if (/\b(saas|multi-?tenant|subscription|custom software)\b/i.test(lower)) {
      next.projectType = 'Custom Software / SaaS Platform';
      next.recommendedService = 'Custom Software Development';
      next.recommendedPlatform = 'RVITians CloudPulse';
    } else if (/\b(legacy|moderniz\w*|migrat\w*|digital transform\w*)\b/i.test(lower)) {
      next.projectType = 'Digital Transformation & Modernization';
      next.recommendedService = 'Digital Transformation';
      next.recommendedPlatform = 'RVITians Nexus Core';
    } else if (/\b(cloud|aws|azure|devops|kubernetes|hosting)\b/i.test(lower)) {
      next.projectType = 'Cloud Infrastructure & Solutions';
      next.recommendedService = 'Cloud Solutions';
      next.recommendedPlatform = 'RVITians CloudPulse';
    } else if (!next.projectType && /\b(website|web app|portal|landing page|site)\b/i.test(lower)) {
      next.projectType = 'Website & Web Portal';
      next.recommendedService = 'Website Development';
      next.recommendedPlatform = 'RVITians LaunchPad';
    }
  }

  // Extract feature signals with strict word boundaries
  const detectedFeatures: [RegExp, string][] = [
    [/\b(offline|sync)\b/i, 'Offline-first sync'],
    [/\b(rbac|role|permission)\b/i, 'Role-based access control'],
    [/\b(ocr|pdf|document extraction)\b/i, 'Document OCR & extraction'],
    [/\b(erp|inventory|stock)\b/i, 'Inventory & ERP management'],
    [/\b(billing|invoic\w*|gst|stripe|payment|checkout)\b/i, 'Online payments & billing'],
    [/\b(mobile|android|ios|app)\b/i, 'Android & iOS mobile app'],
    [/\b(dashboard|analytics|reporting)\b/i, 'Analytics & reporting dashboard'],
    [/\b(sso|saml|oidc|login|auth\w*)\b/i, 'User authentication & accounts'],
    [/\b(api|apis|webhook|integrat\w*)\b/i, 'REST APIs & third-party integrations'],
    [/\b(menu|ordering|order|cart|bakery|cake|food)\b/i, 'Catalog & online ordering'],
    [/\b(customiz\w*|custom cake)\b/i, 'Product customization options'],
    [/\b(reserv\w*|booking|appointment|schedul\w*)\b/i, 'Online booking & scheduling'],
    [/\b(delivery|track\w*|dispatch)\b/i, 'Order & delivery tracking'],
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
  const hasProjectDescriptor =
    /\b(build|develop|create|launch|make|redesign|portal|platform|dashboard|system|application|app|software|store|shop|ecommerce|e-commerce|restaurant|bakery|cafe|salon|gym|hotel|pharmacy|clinic|school|logistics|saas|ordering|booking|tracking|management|inventory|marketplace|offline|ocr|erp|workflow|website|analytics|cloud|api|design|automate|delivery|crm|pos|loyalty|bot|assistant)\b/i.test(
      lower,
    );
  const isPureIntro = Boolean(extractedName || extractedOrg) && !hasProjectDescriptor;
  const isPureContact = Boolean(emailMatch || phoneMatch) && !hasProjectDescriptor;
  const isGenericGreeting =
    /^(?:hi|hello|hey|good morning|good afternoon|good evening|start a project|new project|help me|start|yo|hiya)[!.\s]*$/i.test(
      lower.trim(),
    );

  if (
    msg.length >= 12 &&
    !isPureIntro &&
    !isPureContact &&
    !isGenericGreeting &&
    (!next.projectGoal || next.projectGoal.length < 25)
  ) {
    if (hasProjectDescriptor || (next.clientName && msg.split(/\s+/).length >= 4 && !msg.endsWith('?'))) {
      next.projectGoal = msg.slice(0, 500);
    }
  }

  // Handle vague single-phrase or greeting input with warm Talksy AI guidance
  if (VAGUE_PHRASES.has(lower.trim()) || (isGenericGreeting && !next.projectGoal)) {
    const prefix = next.clientName ? `Hey **${next.clientName}**! ` : "Hey there! ";
    return {
      reply:
        `${prefix}Great to chat with you. Let's figure out which **RVITians** service fits best — could you tell me:\n` +
        '1. **Who will use it?** (Customers online, mobile users on the go, or your internal team?)\n' +
        '2. **What do you want it to do?** (For example: online orders, bookings, inventory, automation, or a fresh product design?)',
      draft: next,
      readyToSubmit: false,
      guardrailTriggered: false,
      suggestedReplies: [],
    };
  }

  const hasProject = Boolean(next.projectGoal || next.features.length > 0);
  const hasClient = Boolean(next.clientName);
  const hasContact = Boolean(next.email || next.phone);
  const readyToSubmit = Boolean(hasClient && hasProject && hasContact);
  const alreadyKnewClient = Boolean(currentDraft.clientName);

  // Answer common consultative follow-up questions warmly instead of repeating greetings
  let advisoryAnswer = '';
  if (/\b(android\b.*\bios|ios\b.*\bandroid|both android|start with android|cross-?platform)\b/i.test(lower)) {
    advisoryAnswer =
      'Great question! With a modern cross-platform build (like React Native or Flutter), RVITians can launch on **both Android and iOS** from one shared codebase — saving time and keeping both apps in sync unless you prefer a phased Android-first launch. ';
  } else if (/\b(web\b.*\bmobile|mobile\b.*\bweb|website or app|app or website)\b/i.test(lower)) {
    advisoryAnswer =
      'Great question! If customers will re-order often or want push notifications, a **Mobile App** shines — while a **Website** is easiest for first-time discovery via search and links. Many teams start with one and pair them cleanly. ';
  } else if (newlyAddedFeatures.length > 0 && alreadyKnewClient) {
    advisoryAnswer = `Awesome — I've added **${newlyAddedFeatures.join(', ')}** to your **Key Features** on the left! `;
  }

  let reply: string;
  if (!hasProject) {
    const greeting = hasClient
      ? `Great to meet you, **${next.clientName}**${next.organization ? ` from **${next.organization}**` : ''}! `
      : next.organization
        ? `Great to hear from **${next.organization}**! `
        : '';
    reply =
      `${greeting}I've noted your details on the left. What kind of product or business goal are you looking to build with **RVITians** — for instance, a **website or mobile app**, **custom software / ERP**, **cloud & API integrations**, or **AI automation**?`;
  } else if (!hasClient) {
    reply =
      `${advisoryAnswer}That sounds like an exciting fit for our **${next.recommendedService}** team — I've updated your **Project Request** on the left.\n\nWhat features matter most to you, and who do I have the pleasure of chatting with? (Feel free to share your **name** and **company**, if you have one.)`;
  } else if (!hasContact) {
    if (advisoryAnswer) {
      reply =
        `${advisoryAnswer}Whenever you're ready, what's the best **email address or phone number** for our RVITians team to reach you${next.timeline ? '' : ', and do you have a target launch timeline in mind'}?`;
    } else if (alreadyKnewClient) {
      reply =
        `Got it, **${next.clientName}** — I've updated your **${next.recommendedService}** brief on the left. What's the best **email address or phone number** so our RVITians team can follow up with you?`;
    } else {
      const orgSuffix = next.organization ? ` at **${next.organization}**` : '';
      reply =
        `Lovely to meet you, **${next.clientName}**${orgSuffix}! I've logged your **${next.recommendedService}** idea in your **Project Request** on the left.\n\nWhat's the best **email address or phone number** for our RVITians team to reach you — and are there any must-have features or a target timeline you have in mind?`;
    }
  } else {
    const contacts = [next.email, next.phone].filter(Boolean).join(' · ');
    reply =
      `${advisoryAnswer}Everything looks set, **${next.clientName}**! Your **${next.recommendedService}** brief and contact details (${contacts}) are all lined up in your **Project Request** on the left. Take a quick look, tweak anything you'd like, and hit **Confirm & Send to RVITians** whenever you're ready.`;
  }

  return {
    reply,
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



