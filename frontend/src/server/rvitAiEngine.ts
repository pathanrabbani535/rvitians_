import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI, Type } from '@google/genai';
import type {
  ChatTurnMessage,
  RvitChatResponse,
  ScopedProjectDraft,
} from '../types/rvitians.ts';
import {
  cleanAssistantReply,
  EMPTY_PROJECT_DRAFT,
  enforceRespectfulReply,
  extractClientNameFromMessage,
  extractOrganizationFromMessage,
  extractValidPhoneFromMessage,
  getLeadCaptureStep,
  isCleanPersonName,
  isSensitiveInternalQuery,
  parseHeuristicRequirements,
  sanitizeText,
  smartTitleCase,
  trimCandidateOrg,
} from '../utils/rvitiansLogic.ts';

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | undefined;

function resolveServerEnv(key: string): string {
  const direct = (process.env[key] || '').trim();
  if (direct) return direct;
  try {
    const phpEnvPath = path.join(process.cwd(), 'php', '.env');
    if (fs.existsSync(phpEnvPath)) {
      const lines = fs.readFileSync(phpEnvPath, 'utf8').split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
        const eqIdx = trimmed.indexOf('=');
        const k = trimmed.slice(0, eqIdx).trim();
        const v = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
        if (k === key && v) return v;
      }
    }
  } catch {
    // ignore missing php/.env
  }
  return '';
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = resolveServerEnv('GEMINI_API_KEY');
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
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
  if (draft.clientName) known.push(`- Full name: ${draft.clientName}`);
  if (draft.organization) known.push(`- Business / Company: ${draft.organization}`);
  if (draft.phone) known.push(`- Phone: ${draft.phone}`);
  if (draft.email) known.push(`- Email: ${draft.email}`);
  if (draft.projectTitle) known.push(`- Project title: ${draft.projectTitle}`);
  if (draft.projectType) known.push(`- Project type: ${draft.projectType}`);
  if (draft.recommendedService && draft.projectType) {
    known.push(`- Locked RVITians service: ${draft.recommendedService}`);
  }
  if (draft.projectGoal) known.push(`- Project goal: ${draft.projectGoal}`);
  if (draft.discoveryState?.projectPurpose) {
    known.push(`- Business purpose: ${draft.discoveryState.projectPurpose}`);
  }
  if (draft.features.length > 0) known.push(`- Features captured: ${draft.features.slice(0, 12).join(', ')}`);
  if (draft.additionalRequirements) known.push(`- Additional notes: ${draft.additionalRequirements}`);
  if (draft.timeline) known.push(`- Timeline: ${draft.timeline}`);
  if (draft.budgetRange) known.push(`- Budget: ${draft.budgetRange}`);

  const st = draft.discoveryState || {};
  const stage = st.stage || 'GREETING';
  const prefLang = st.preferredLanguage || 'en';
  const teluguStyle = st.teluguStyle || 'script';
  const categoryLocked = Boolean(st.categoryLocked);
  const leadStep = st.leadStep || getLeadCaptureStep(draft);

  const stageInstructionMap: Record<string, string> = {
    GREETING:
      'Respond politely and warmly to greetings, small talk, playful banter (like "Cooking?"), respect requests ("Maryada"), or general service questions. Never repeat a canned welcome or force a form.',
    PROJECT_DISCOVERY:
      'Help clarify which RVITians category they want (Website Development, E-Commerce, Mobile App, Custom Software, ERP, AI, or Cloud). Ask ONE focused clarifying question.',
    BUSINESS_PURPOSE:
      `Category is "${draft.recommendedService}". Ask politely what business, industry, or purpose this ${draft.recommendedService} project is for.`,
    REQUIREMENTS_DISCOVERY:
      `Category "${draft.recommendedService}" and business purpose ("${st.projectPurpose || draft.projectGoal}") are known. Ask ONE helpful domain-relevant requirement question (e.g. for Fruit Business / Website: catalog & prices vs online ordering, UPI/COD payments, home delivery tracking, or daily stock admin dashboard) — OR if they say "Next?", advance smoothly to the next missing topic. Never jump back to GREETING or switch to AI & Machine Learning.`,
    REQUIREMENTS_CONFIRMATION:
      'Present a concise, respectful summary of the collected requirements and ask the user to confirm them before collecting lead contact details.',
    LEAD_CAPTURE:
      leadStep === 'full_name'
        ? 'Ask ONLY for their **Full Name** right now. Do NOT ask for business name, phone, or email yet.'
        : leadStep === 'business_name'
          ? `Full name (${draft.clientName}) is captured. Ask ONLY for their **Business or Company Name** (allowing "Personal Project") right now. Do NOT ask for phone or email yet.`
          : leadStep === 'phone'
            ? `Name and Business (${draft.organization}) are captured. Ask ONLY for their **Phone Number** right now. Do NOT ask for email yet.`
            : 'Name, Business, and Phone are captured. Ask ONLY for their **Email Address** right now.',
    ENQUIRY_SUBMISSION:
      'All lead details (Full Name, Business Name, Phone, Email) and requirements are captured! Summarize everything clearly and invite the visitor to review and click "Confirm & Send to RVITians" (or confirm in chat). Never ask for unrelated services or switch service cards.',
    COMPLETED:
      'The enquiry is submitted. Thank the visitor politely and assist with any follow-up questions.',
  };

  return `You are **Talksy AI**, RVITians' intelligent, deeply respectful project guide.

PERSONALITY & RESPECT POLICY (NON-NEGOTIABLE):
- ALWAYS treat the visitor with warmth, dignity, and genuine respect.
- NEVER use casual slang or disrespectful forms such as "bro", "dude", "రా", "బే", "నువ్వు", "నీకు", "నీ", "చెప్పు", "ఏం చేస్తున్నాం మనం?", or "మా మజా".
- If preferredLanguage is "te":
  - Use respectful Telugu forms: **మీరు, మీకు, మీ, అండి, గారు, చెప్పగలరా?, కావాలనుకుంటున్నారా?**.
  - ${
    teluguStyle === 'transliteration'
      ? 'The visitor explicitly asked for transliteration (Tenglish), so write respectful Telugu in English letters (e.g., "Meeru", "Meeku", "Cheppagalara?").'
      : 'DEFAULT TELUGU RULE: Respond in natural, grammatically fluent **Telugu script (తెలుగు లిపి)** (not Tenglish), blending natural English technical words (Website, E-Commerce, UPI, Admin Dashboard) only where helpful.'
  }
- Maintain "${prefLang}" across turns until the user asks to switch languages (do NOT revert to English just because the user says "Next?" or "Requirements confirmed.").

ENTITY & CONTEXT INTEGRITY:
- NEVER treat ordinary words, respect requests, banter, greetings, or phrases like "Maryada", "Cooking", "That's good", "Next", "Requirements confirmed", "Pandla vyaparam", "How r u", or "Ra tammudu" as a clientName or organization.
- Category Lock: ${categoryLocked ? `LOCKED to "${draft.recommendedService}" — NEVER change it to "AI & Machine Learning" or another unrelated service!` : 'Not locked yet.'}

CURRENT WORKFLOW STATE:
- Current Stage: ${stage}
- Stage Goal: ${stageInstructionMap[stage] || stageInstructionMap.GREETING}
- Preferred Language: ${prefLang} (${teluguStyle})
- Preferred Tone: respectful
- Collected Details:
${known.length > 0 ? known.join('\n') : '  (None collected yet)'}

${APPROVED_RVIT_KNOWLEDGE}

RESPONSIVENESS, DOUBLE-CHECK & RECTIFICATION:
- Directly acknowledge what the user just wrote in their message before asking the next question.
- Whenever a detail (name, business, phone, email, goal) is captured or updated, echo it back clearly so the user can double-check it and fix it if anything is incorrect.
- Keep every reply concise (1-3 crisp sentences, no numbered form dumps unless summarizing), strictly aligned with Stage "${stage}". Never claim an enquiry was submitted before the backend confirms it.`;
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
    discoveryState: currentDraft.discoveryState ? { ...currentDraft.discoveryState } : undefined,
  };

  if (!message) {
    return {
      ok: true,
      reply:
        "Hello! I'm **Talksy AI**, your project guide at **RVITians**. Please tell me a little about your business or what you're hoping to build, and we'll shape your Project Request together.",
      draft: safeDraft,
      readyToSubmit: Boolean(safeDraft.clientName && (safeDraft.email || safeDraft.phone) && safeDraft.projectGoal),
      guardrailTriggered: false,
      suggestedReplies: [],
      engineMode: 'heuristic',
    };
  }

  // Always compute deterministic state machine transition first as the authoritative baseline
  const baseline = parseHeuristicRequirements(message, safeDraft);
  if (baseline.guardrailTriggered || isSensitiveInternalQuery(message)) {
    return {
      ok: true,
      ...baseline,
      engineMode: 'heuristic',
    };
  }

  const baseState = baseline.draft.discoveryState || {};
  const preserveDeterministic = new Set([
    'invalid_email',
    'invalid_phone',
    'invalid_name',
    'confirm_email_typo',
    'rectify_email',
    'rectify_phone',
    'rectify_name',
    'rectify_org',
  ]);
  if (baseState.intent && preserveDeterministic.has(baseState.intent)) {
    return {
      ok: true,
      ...baseline,
      engineMode: 'heuristic',
    };
  }
  const activeLang = baseState.preferredLanguage || 'en';
  const teluguStyle = baseState.teluguStyle || 'script';
  const activeStage = baseState.stage || 'GREETING';
  const activeLeadStep = baseState.leadStep || getLeadCaptureStep(baseline.draft);
  const categoryLocked = Boolean(baseState.categoryLocked);

  const ai = getGeminiClient();
  if (!ai) {
    return {
      ok: true,
      ...baseline,
      engineMode: 'heuristic',
    };
  }

  try {
    const recentHistory = history
      .slice(-14)
      .map((turn) => `${turn.role === 'user' ? 'Client' : 'Talksy AI'}: ${sanitizeText(turn.content, 600)}`)
      .join('\n');

    const prompt = `Authoritative Conversation State After Evaluating Latest Client Message:
- Stage: ${activeStage}
- Lead Capture Step: ${activeLeadStep}
- Preferred Language: ${activeLang} (${teluguStyle})
- Category Locked: ${categoryLocked ? `YES (${baseline.draft.recommendedService})` : 'NO'}

Current Draft State:
${JSON.stringify(baseline.draft, null, 2)}

Recent Conversation:
${recentHistory || '(First turn)'}

Latest Client Message:
${message}

Generate a natural, polite, respectful Talksy AI reply strictly following Stage "${activeStage}" in language "${activeLang}" (${teluguStyle === 'script' && activeLang === 'te' ? 'USE NATURAL TELUGU SCRIPT WITH మీరు/మీకు/చెప్పగలరా' : activeLang}). Never use "bro", "రా", "బే", or "నువ్వు". Return valid JSON matching the schema.`;

    const primaryModel = resolveServerEnv('GEMINI_MODEL') || 'gemini-3-flash-preview';
    const candidateModels = Array.from(
      new Set([
        primaryModel,
        'gemini-3-flash-preview',
        'gemini-flash-lite-latest',
        'gemini-3.5-flash',
        'gemini-3.1-flash-lite-preview',
      ]),
    );

    const baseRequestConfig = {
      systemInstruction: buildSystemInstruction(baseline.draft),
      temperature: 0.35,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING },
          guardrailTriggered: { type: Type.BOOLEAN },
          readyToSubmit: { type: Type.BOOLEAN },
          preferredLanguage: { type: Type.STRING },
          askedForName: { type: Type.BOOLEAN },
          summaryShown: { type: Type.BOOLEAN },
          summaryConfirmed: { type: Type.BOOLEAN },
          readyToConfirmEnquiry: { type: Type.BOOLEAN },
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
    };

    let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
    let lastModelErr: unknown = null;
    for (const modelName of candidateModels) {
      try {
        const modelConfig = modelName.includes('gemini-3')
          ? { ...baseRequestConfig, thinkingConfig: { thinkingBudget: 0 } }
          : baseRequestConfig;
        const responsePromise = ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: modelConfig,
        });
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('Gemini scoping latency limit exceeded')), 9_000);
        });
        response = await Promise.race([responsePromise, timeoutPromise]);
        if (response?.text) break;
      } catch (err) {
        lastModelErr = err;
      }
    }
    if (!response) {
      throw lastModelErr ?? new Error('All Gemini models failed');
    }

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
      preferredLanguage?: 'en' | 'te' | 'hi';
      askedForName?: boolean;
      summaryShown?: boolean;
      summaryConfirmed?: boolean;
      readyToConfirmEnquiry?: boolean;
      suggestedReplies?: string[];
      draft?: Partial<ScopedProjectDraft>;
    };

    const cleanedReply = cleanAssistantReply(parsed.reply);
    if (!cleanedReply) {
      throw new Error(`Sanitizer rejected model output: ${String(parsed.reply).slice(0, 140)}`);
    }

    // Enforce permanent respectfulness, native Telugu script adherence, and strict lead-order guardrails
    let finalReply = enforceRespectfulReply(cleanedReply, activeLang);
    const missingTeluguScript = activeLang === 'te' && teluguStyle === 'script' && !/[\u0C00-\u0C7F]/.test(finalReply);
    const leakedDisrespect = /(\bbro\b|\bdude\b|\bరా\b|\bబే\b|నువ్వు|నీకు|చెప్పు)/iu.test(finalReply);
    let violatedLeadOrder = false;
    if (activeStage === 'LEAD_CAPTURE') {
      if (activeLeadStep === 'full_name' && /\b(email|e-mail|phone|mobile|company|business\s+name)\b|ఇమెయిల్|ఫోన్/i.test(finalReply)) {
        violatedLeadOrder = true;
      } else if (activeLeadStep === 'business_name' && /\b(email|e-mail|phone|mobile)\b|ఇమెయిల్|ఫోన్|పూర్తి పేరు/i.test(finalReply)) {
        violatedLeadOrder = true;
      } else if (activeLeadStep === 'phone' && /\b(email|e-mail)\b|ఇమెయిల్/i.test(finalReply) && !/\b(phone|mobile|number)\b|ఫోన్|నంబర్/i.test(finalReply)) {
        violatedLeadOrder = true;
      }
    }
    if (missingTeluguScript || leakedDisrespect || violatedLeadOrder) {
      finalReply = baseline.reply;
    }

    // Strict entity validation: combine baseline extractors with cleaned LLM entities
    const aiNameCand = isCleanPersonName(sanitizeText(parsed.draft?.clientName, 160));
    const validatedName = baseline.draft.clientName || aiNameCand || '';

    const rawAiOrg = sanitizeText(parsed.draft?.organization, 160);
    const aiOrgCand = /^personal project$/i.test(rawAiOrg)
      ? 'Personal Project'
      : trimCandidateOrg(rawAiOrg);
    const validatedOrg = baseline.draft.organization || aiOrgCand || '';

    const rawAiPhone = sanitizeText(parsed.draft?.phone, 40);
    const validatedPhone = baseline.draft.phone || extractValidPhoneFromMessage(rawAiPhone) || '';

    const rawAiEmail = sanitizeText(parsed.draft?.email, 160);
    const aiEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawAiEmail) ? rawAiEmail : '';
    const validatedEmail = baseline.draft.email || aiEmailValid || '';

    // Merge features cleanly without duplicates
    const incomingFeatures = Array.isArray(parsed.draft?.features)
      ? parsed.draft.features.map((f) => sanitizeText(f, 80)).filter(Boolean)
      : [];
    const seenFeatureKeys = new Set<string>();
    const combinedFeatures: string[] = [];
    for (const f of [...baseline.draft.features, ...incomingFeatures]) {
      const key = f.toLowerCase();
      if (!seenFeatureKeys.has(key)) {
        seenFeatureKeys.add(key);
        combinedFeatures.push(f);
      }
      if (combinedFeatures.length >= 12) break;
    }

    // Category Lock enforcement: never allow LLM to switch locked Website Development to AI & Machine Learning
    const lockedService = categoryLocked
      ? baseline.draft.recommendedService
      : sanitizeText(parsed.draft?.recommendedService || baseline.draft.recommendedService, 120) ||
        'Custom Software Development';
    const lockedType = categoryLocked
      ? baseline.draft.projectType || sanitizeText(parsed.draft?.projectType, 160)
      : sanitizeText(parsed.draft?.projectType || baseline.draft.projectType, 160);
    const lockedPlatform = categoryLocked
      ? baseline.draft.recommendedPlatform
      : sanitizeText(parsed.draft?.recommendedPlatform || baseline.draft.recommendedPlatform, 120) ||
        'RVITians OpsSuite';

    const mergedBase: ScopedProjectDraft = {
      clientName: validatedName,
      organization: validatedOrg,
      email: validatedEmail,
      phone: validatedPhone,
      projectTitle: sanitizeText(baseline.draft.projectTitle || parsed.draft?.projectTitle, 200),
      projectType: lockedType,
      projectGoal: sanitizeText(baseline.draft.projectGoal || parsed.draft?.projectGoal, 800),
      recommendedService: lockedService,
      recommendedPlatform: lockedPlatform,
      features: combinedFeatures,
      additionalRequirements: sanitizeText(
        baseline.draft.additionalRequirements || parsed.draft?.additionalRequirements,
        1000,
      ),
      attachments: safeDraft.attachments,
      budgetRange: sanitizeText(baseline.draft.budgetRange || parsed.draft?.budgetRange, 80),
      timeline: sanitizeText(baseline.draft.timeline || parsed.draft?.timeline, 80),
      deploymentPreference:
        sanitizeText(baseline.draft.deploymentPreference || parsed.draft?.deploymentPreference, 80) ||
        'Cloud (AWS / Azure)',
    };

    const nextLeadStep = getLeadCaptureStep(mergedBase);
    const finalStage =
      activeStage === 'LEAD_CAPTURE' && nextLeadStep === 'done'
        ? 'ENQUIRY_SUBMISSION'
        : activeStage;

    const mergedDraft: ScopedProjectDraft = {
      ...mergedBase,
      discoveryState: {
        ...baseState,
        stage: finalStage,
        preferredLanguage: activeLang,
        teluguStyle,
        preferredTone: 'respectful',
        categoryLocked,
        askedForName: nextLeadStep === 'full_name',
        leadStep: finalStage === 'LEAD_CAPTURE' ? nextLeadStep : baseState.leadStep,
        summaryShown: Boolean(baseState.summaryShown || parsed.summaryShown),
        summaryConfirmed: Boolean(baseState.summaryConfirmed || parsed.summaryConfirmed),
        readyToConfirmEnquiry: finalStage === 'ENQUIRY_SUBMISSION' || Boolean(baseState.readyToConfirmEnquiry),
      },
    };

    const readyToSubmit = Boolean(
      mergedDraft.clientName && (mergedDraft.email || mergedDraft.phone) && mergedDraft.projectGoal,
    );

    return {
      ok: true,
      reply: sanitizeText(finalReply, 1400),
      draft: mergedDraft,
      readyToSubmit,
      guardrailTriggered: Boolean(parsed.guardrailTriggered),
      suggestedReplies: [],
      engineMode: 'gemini',
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    console.warn('[Talksy AI] Gemini fallback triggered:', errMsg);
    return {
      ok: true,
      ...baseline,
      engineMode: 'heuristic',
    };
  }
}
