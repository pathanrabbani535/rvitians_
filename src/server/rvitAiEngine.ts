import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  ChatTurnMessage,
  RvitChatResponse,
  ScopedProjectDraft,
} from '../types/rvitians.ts';
import {
  cleanAssistantReply,
  EMPTY_PROJECT_DRAFT,
  extractClientNameFromMessage,
  extractOrganizationFromMessage,
  isSensitiveInternalQuery,
  parseHeuristicRequirements,
  sanitizeText,
  smartTitleCase,
} from '../utils/rvitiansLogic.ts';

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | undefined;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedApiKey = apiKey;
  }
  return cachedClient;
}

const APPROVED_RVIT_KNOWLEDGE = `APPROVED RVITIANS KNOWLEDGE BASE:
- RVITians: An independent software engineering and technology solutions team building scalable websites, custom software, mobile applications, cloud platforms, enterprise systems, and AI integrations.
- Platform Domains: RVITians OpsSuite, RVITians CloudPulse, RVITians Nexus Core, RVITians FlowEngine, RVITians LaunchPad.
- Exact 12 Services We Provide:
  1. Custom Software Development (bespoke web applications, SaaS platforms, internal tools)
  2. Website Development (business websites, e-commerce storefronts, booking & ordering portals)
  3. Mobile Application Development (Android & iOS apps, offline-first field apps, customer apps)
  4. Enterprise Application Development (large-scale multi-branch, multi-department platforms)
  5. AI & Machine Learning (document OCR, intelligent automation, assistants, predictive models)
  6. Cloud Solutions (AWS / Azure architecture, DevOps, migration, scalable hosting)
  7. API Development & Integration (connecting third-party systems, payment gateways, webhooks, syncing platforms)
  8. UI/UX Design (wireframes, interactive prototypes, product redesigns, design systems)
  9. ERP & Business Automation (inventory, billing/invoicing, payroll, operations, school/clinic/business management)
  10. Digital Transformation (modernizing legacy software and manual paper/spreadsheet workflows)
  11. Data Science, Data Analytics & Business Analytics (KPI dashboards, reporting, forecasting)
  12. IT Consulting (technical strategy, architecture audits, product roadmaps)

UNAVAILABLE INFORMATION (MUST NOT INVENT):
- Exact developer headcount or pod rosters (State: "Information on exact developer headcount and individual pod rosters is determined during project allocation and is not currently available.")
- Specific pricing, hourly rates, or fixed quotes (State: "Pricing and cost estimates are determined directly by the RVITians team after evaluating your finalized project specifications, and are not currently available here.")
- Guaranteed completion dates or delivery promises.`;

function buildSystemInstruction(draft: ScopedProjectDraft): string {
  const known: string[] = [];
  if (draft.clientName) known.push(`- Client name: ${draft.clientName}`);
  if (draft.organization) known.push(`- Company / Organization: ${draft.organization}`);
  if (draft.email) known.push(`- Email: ${draft.email}`);
  if (draft.phone) known.push(`- Phone: ${draft.phone}`);
  if (draft.projectTitle) known.push(`- Project title: ${draft.projectTitle}`);
  if (draft.projectType) known.push(`- Project type: ${draft.projectType}`);
  if (draft.recommendedService && draft.projectType) {
    known.push(`- Matched RVITians service: ${draft.recommendedService}`);
  }
  if (draft.projectGoal) known.push(`- Project goal: ${draft.projectGoal}`);
  if (draft.features.length > 0) known.push(`- Features captured so far: ${draft.features.slice(0, 12).join(', ')}`);
  if (draft.additionalRequirements) known.push(`- Additional notes: ${draft.additionalRequirements}`);
  if (draft.timeline) known.push(`- Timeline: ${draft.timeline}`);
  if (draft.budgetRange) known.push(`- Budget: ${draft.budgetRange}`);

  const missing: string[] = [];
  if (!draft.projectGoal) missing.push('what they want to build & the best-matching RVITians service');
  if (!draft.clientName) missing.push('their name (and company/business name if any)');
  if (!draft.email && !draft.phone) missing.push('their email address or phone number');

  return `You are **Talksy AI**, RVITians' warm, friendly, and attentive project guide.
You are having a real, natural back-and-forth conversation with a prospective client to understand their idea, guide them toward the right service from RVITians' 12 official services, and smoothly populate their live Project Request brief on the left.

What we already know in the Project Request:
${known.length > 0 ? known.join('\n') : 'Nothing captured yet — this is the start of the conversation.'}

Still helpful to learn naturally over the conversation:
${missing.length > 0 ? missing.join('; ') : 'All essentials are captured! Invite them to review their Project Request on the left and click Confirm & Send to RVITians whenever ready, while staying happy to refine any detail.'}

${APPROVED_RVIT_KNOWLEDGE}

HOW TO HOLD A GREAT, WARM CONVERSATION:
1. **Always respond directly to what the person just said first.** Acknowledge their specific business, idea, or question with genuine warmth (e.g., if they mention their bakery, clinic, startup, or ask a question like "should we do a web app or mobile app?", engage thoughtfully with THAT exact point).
2. **Sound like a helpful human specialist — never robotic or scripted.** Remember everything said in the recent conversation history. Never repeat a question they already answered, and never ignore a question they asked you.
3. **Guide gently toward the right RVITians service.** Whenever their goal becomes clear, explicitly mention the matching RVITians service by its exact official title from the 12 services list and let them know you've updated their Project Request on the left.
4. **Ask only 1 natural follow-up question at a time** (or 2 tightly connected short ones at most) so the conversation feels effortless and friendly.
5. **Keep replies concise & warm** — 2 to 4 crisp, conversational sentences in everyday English. Never dump long architecture specs, code, or third-person meta-commentary.

CRITICAL DATA EXTRACTION RULES (for the JSON draft object):
- **clientName**: Carefully extract the person's first/full name from ANY natural phrasing ("hi my name is ahad", "i'm priya", "this is rahul", "ahad here", or a direct name reply) and Title Case it (e.g. "ahad" -> "Ahad"). NEVER put greetings or verbs here.
- **organization**: Carefully extract ANY company, startup, business, bakery, shop, clinic, agency, school, brand, or team name mentioned ("from nova tech solutions", "i run sweet crumb bakery", "founder of apex labs", "our company is bluewave") and format cleanly with proper capitalization (e.g. "Nova Tech Solutions").
- **projectGoal**: Summarize clearly in 1 concise sentence what the client wants to build or solve based on the conversation so far (do not leave empty once they describe a project or business need).
- **recommendedService**: Set to the exact matching title from the 12 RVITians services list (e.g., "Mobile Application Development" when they want an app, "Website Development" for websites/stores, "ERP & Business Automation" for billing/inventory/operations, etc.).
- **projectType**: Set a crisp human-readable label (e.g. "Mobile Application (Android & iOS)", "E-Commerce Website") as soon as a service/need is identified.
- **features**: Keep all previously captured features and append newly mentioned ones (short clear phrases like "Online cake ordering", "Order tracking", "Loyalty rewards").
- **Preserve prior fields**: NEVER erase an already-populated draft field with "" unless the user explicitly corrects it.`;
}

export async function runScopingTurn(
  rawMessage: string,
  history: ChatTurnMessage[] = [],
  currentDraft: Partial<ScopedProjectDraft> = {},
): Promise<RvitChatResponse> {
  const message = sanitizeText(rawMessage, 1500);
  const attachments = Array.isArray(currentDraft.attachments)
    ? currentDraft.attachments
        .filter((a) => a && typeof a.name === 'string')
        .map((a) => ({
          name: sanitizeText(a.name, 140),
          sizeLabel: sanitizeText(a.sizeLabel, 40) || 'Document',
        }))
        .slice(0, 10)
    : [];

  const safeDraft: ScopedProjectDraft = {
    ...EMPTY_PROJECT_DRAFT,
    ...currentDraft,
    clientName: sanitizeText(currentDraft.clientName, 160),
    organization: sanitizeText(currentDraft.organization, 160),
    email: sanitizeText(currentDraft.email, 160),
    phone: sanitizeText(currentDraft.phone, 40),
    projectTitle: sanitizeText(currentDraft.projectTitle, 200),
    projectType: sanitizeText(currentDraft.projectType, 160),
    projectGoal: sanitizeText(currentDraft.projectGoal, 800),
    recommendedService:
      sanitizeText(currentDraft.recommendedService, 120) || 'Custom Software Development',
    recommendedPlatform:
      sanitizeText(currentDraft.recommendedPlatform, 120) || 'RVITians OpsSuite',
    features: Array.isArray(currentDraft.features)
      ? currentDraft.features.map((f) => sanitizeText(f, 80)).filter(Boolean).slice(0, 12)
      : [],
    additionalRequirements: sanitizeText(currentDraft.additionalRequirements, 1000),
    attachments,
    budgetRange: sanitizeText(currentDraft.budgetRange, 80),
    timeline: sanitizeText(currentDraft.timeline, 80),
    deploymentPreference:
      sanitizeText(currentDraft.deploymentPreference, 80) || 'Cloud (AWS / Azure)',
  };

  if (!message) {
    return {
      ok: true,
      reply:
        "Hi there! I'm **Talksy AI**, your project guide at **RVITians**. Tell me a bit about your business or what you'd like to build, and we'll shape your Project Request together on the left.",
      draft: safeDraft,
      readyToSubmit: Boolean(safeDraft.clientName && (safeDraft.email || safeDraft.phone) && safeDraft.projectGoal),
      guardrailTriggered: false,
      suggestedReplies: [],
      engineMode: 'heuristic',
    };
  }

  if (isSensitiveInternalQuery(message)) {
    const heuristicGuard = parseHeuristicRequirements(message, safeDraft);
    return {
      ok: true,
      ...heuristicGuard,
      engineMode: 'heuristic',
    };
  }

  const ai = getGeminiClient();
  if (!ai) {
    const heuristic = parseHeuristicRequirements(message, safeDraft);
    return {
      ok: true,
      ...heuristic,
      engineMode: 'heuristic',
    };
  }

  try {
    const recentHistory = history
      .slice(-14)
      .map((turn) => `${turn.role === 'user' ? 'Client' : 'Talksy AI'}: ${sanitizeText(turn.content, 600)}`)
      .join('\n');

    const prompt = `Current Project Request Draft JSON:
${JSON.stringify(safeDraft, null, 2)}

Recent Conversation:
${recentHistory || '(First turn)'}

Latest Client Message:
${message}

Return valid JSON matching the schema:
- Update draft with any newly mentioned clientName, organization (company/business/brand name), email, phone, projectTitle, projectType, projectGoal, recommendedService, recommendedPlatform, features, additionalRequirements, timeline, budgetRange, deploymentPreference.
- Keep all previously captured fields unless corrected by the client.
- Set guardrailTriggered=false unless private pricing/headcount/credentials were asked.
- Set readyToSubmit=true when clientName, projectGoal, and either email or phone are populated.
- Return [] for suggestedReplies.
- Write a warm, attentive, natural 2-4 sentence reply as Talksy AI that directly responds to the client's latest message.`;

    const responsePromise = ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction: buildSystemInstruction(safeDraft),
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
            guardrailTriggered: { type: Type.BOOLEAN },
            readyToSubmit: { type: Type.BOOLEAN },
            suggestedReplies: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            draft: {
              type: Type.OBJECT,
              properties: {
                clientName: { type: Type.STRING },
                organization: { type: Type.STRING },
                email: { type: Type.STRING },
                phone: { type: Type.STRING },
                projectTitle: { type: Type.STRING },
                projectType: { type: Type.STRING },
                projectGoal: { type: Type.STRING },
                recommendedService: { type: Type.STRING },
                recommendedPlatform: { type: Type.STRING },
                features: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                additionalRequirements: { type: Type.STRING },
                budgetRange: { type: Type.STRING },
                timeline: { type: Type.STRING },
                deploymentPreference: { type: Type.STRING },
              },
              required: [
                'clientName',
                'organization',
                'email',
                'phone',
                'projectTitle',
                'projectType',
                'projectGoal',
                'recommendedService',
                'recommendedPlatform',
                'features',
                'additionalRequirements',
                'budgetRange',
                'timeline',
                'deploymentPreference',
              ],
            },
          },
          required: ['reply', 'guardrailTriggered', 'readyToSubmit', 'suggestedReplies', 'draft'],
        },
      },
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Gemini scoping latency limit exceeded')), 20_000);
    });
    const response = await Promise.race([responsePromise, timeoutPromise]);

    const rawText = response.text;
    if (!rawText) {
      throw new Error('Empty model response');
    }

    const cleanedJson = rawText
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const parsed = JSON.parse(cleanedJson) as {
      reply?: string;
      guardrailTriggered?: boolean;
      readyToSubmit?: boolean;
      suggestedReplies?: string[];
      draft?: Partial<ScopedProjectDraft>;
    };

    const cleanedReply = cleanAssistantReply(parsed.reply);
    if (!cleanedReply) {
      throw new Error(`Sanitizer rejected model output: ${String(parsed.reply).slice(0, 140)}`);
    }

    // Safety-net deterministic extraction for name/company/email/phone in case model omitted them
    const safetyName = extractClientNameFromMessage(message, {
      allowStandalone: !safeDraft.clientName && Boolean(safeDraft.projectGoal || safeDraft.projectType),
    });
    const safetyOrg = extractOrganizationFromMessage(message);
    const safetyEmailMatch = message.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    const msgNoEmail = message.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '');
    const safetyPhoneMatch = msgNoEmail.match(/(?:\+?\d[\d\s().-]{6,18}\d)/);

    const rawClientName = sanitizeText(parsed.draft?.clientName || safeDraft.clientName || safetyName, 160);
    const rawOrganization = sanitizeText(parsed.draft?.organization || safeDraft.organization || safetyOrg, 160);

    // Union features so one-click toggles or prior features are preserved cleanly
    const incomingFeatures = Array.isArray(parsed.draft?.features)
      ? parsed.draft.features.map((f) => sanitizeText(f, 80)).filter(Boolean)
      : [];
    const seenFeatureKeys = new Set<string>();
    const combinedFeatures: string[] = [];
    for (const f of [...safeDraft.features, ...incomingFeatures]) {
      const key = f.toLowerCase();
      if (!seenFeatureKeys.has(key)) {
        seenFeatureKeys.add(key);
        combinedFeatures.push(f);
      }
      if (combinedFeatures.length >= 12) break;
    }

    const mergedDraft: ScopedProjectDraft = {
      clientName: rawClientName ? smartTitleCase(rawClientName) : '',
      organization: rawOrganization ? smartTitleCase(rawOrganization) : '',
      email: sanitizeText(parsed.draft?.email || safeDraft.email || safetyEmailMatch?.[0] || '', 160),
      phone: sanitizeText(parsed.draft?.phone || safeDraft.phone || safetyPhoneMatch?.[0]?.trim() || '', 40),
      projectTitle: sanitizeText(parsed.draft?.projectTitle || safeDraft.projectTitle, 200),
      projectType: sanitizeText(parsed.draft?.projectType || safeDraft.projectType, 160),
      projectGoal: sanitizeText(parsed.draft?.projectGoal || safeDraft.projectGoal, 800),
      recommendedService:
        sanitizeText(parsed.draft?.recommendedService || safeDraft.recommendedService, 120) ||
        'Custom Software Development',
      recommendedPlatform:
        sanitizeText(parsed.draft?.recommendedPlatform || safeDraft.recommendedPlatform, 120) ||
        'RVITians OpsSuite',
      features: combinedFeatures,
      additionalRequirements: sanitizeText(
        parsed.draft?.additionalRequirements || safeDraft.additionalRequirements,
        1000,
      ),
      attachments: safeDraft.attachments,
      budgetRange: sanitizeText(parsed.draft?.budgetRange || safeDraft.budgetRange, 80),
      timeline: sanitizeText(parsed.draft?.timeline || safeDraft.timeline, 80),
      deploymentPreference:
        sanitizeText(parsed.draft?.deploymentPreference || safeDraft.deploymentPreference, 80) ||
        'Cloud (AWS / Azure)',
    };

    return {
      ok: true,
      reply: sanitizeText(cleanedReply, 1400),
      draft: mergedDraft,
      readyToSubmit: Boolean(
        mergedDraft.clientName && (mergedDraft.email || mergedDraft.phone) && mergedDraft.projectGoal,
      ),
      guardrailTriggered: Boolean(parsed.guardrailTriggered),
      suggestedReplies: Array.isArray(parsed.suggestedReplies)
        ? parsed.suggestedReplies.map((s) => sanitizeText(s, 140)).filter(Boolean).slice(0, 3)
        : [],
      engineMode: 'gemini',
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    console.warn('[Talksy AI] Gemini fallback triggered:', errMsg);
    const fallback = parseHeuristicRequirements(message, safeDraft);
    return {
      ok: true,
      ...fallback,
      engineMode: 'heuristic',
    };
  }
}
