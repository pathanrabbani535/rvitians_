import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { PersistenceHook } from './mongoPersistence.ts';
import type {
  ConceptualBrief,
  ProjectRequestRecord,
  ProjectRequestStatus,
  ProjectThreadMessage,
  ScopedProjectDraft,
  SocialLinkItem,
  TriageAction,
} from '../types/rvitians.ts';
import {
  DEFAULT_SOCIAL_LINKS,
  EMPTY_PROJECT_DRAFT,
  escapeHtml,
  formatRvitReferenceId,
  mapTriageActionToStatus,
  sanitizeSocialLinks,
  sanitizeText,
  validateProjectSubmission,
  validateSocialLinks,
} from '../utils/rvitiansLogic.ts';

interface StoredProjectRequestRecord extends ProjectRequestRecord {
  sessionTokenHash: string;
}

interface RequestIndexEntry {
  referenceId: string;
  clientName: string;
  organization: string;
  email: string;
  recommendedService: string;
  recommendedPlatform: string;
  status: ProjectRequestStatus;
  payloadHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredInquiryRecord {
  referenceId: string;
  fullName: string;
  email: string;
  phone: string;
  companyName: string;
  serviceRequired: string;
  projectDescription: string;
  submittedAt: string;
}

export interface StoredCareerRecord {
  referenceId: string;
  fullName: string;
  email: string;
  phone: string;
  track: string;
  portfolioUrl: string;
  resumeSummary: string;
  submittedAt: string;
}

const REFERENCE_ID_REGEX = /^RVIT-\d{4}-\d{5}$/;

export function computePayloadHash(draft: ScopedProjectDraft): string {
  const canonical = JSON.stringify({
    email: draft.email.trim().toLowerCase(),
    organization: draft.organization.trim().toLowerCase(),
    projectGoal: draft.projectGoal.trim().toLowerCase(),
    recommendedService: draft.recommendedService.trim().toLowerCase(),
    recommendedPlatform: draft.recommendedPlatform.trim().toLowerCase(),
    features: [...draft.features].map((f) => f.trim().toLowerCase()).sort(),
  });
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function timingSafeHexEqual(aHex: string, bHex: string): boolean {
  if (!aHex || !bHex || aHex.length !== bHex.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(aHex, 'hex'), Buffer.from(bHex, 'hex'));
  } catch {
    return false;
  }
}

export function sanitizeDraft(raw: Partial<ScopedProjectDraft>): ScopedProjectDraft {
  const attachments = Array.isArray(raw.attachments)
    ? raw.attachments
        .filter((a) => a && typeof a.name === 'string')
        .map((a) => ({
          name: sanitizeText(a.name, 140),
          sizeLabel: sanitizeText(a.sizeLabel, 40) || 'Document',
        }))
        .filter((a) => a.name.length > 0)
        .slice(0, 10)
    : [];

  return {
    ...EMPTY_PROJECT_DRAFT,
    clientName: sanitizeText(raw.clientName, 160),
    organization: sanitizeText(raw.organization, 160),
    email: sanitizeText(raw.email, 160),
    phone: sanitizeText(raw.phone, 40),
    projectTitle: sanitizeText(raw.projectTitle, 200),
    projectType: sanitizeText(raw.projectType, 160),
    projectGoal: sanitizeText(raw.projectGoal, 4000),
    recommendedService:
      sanitizeText(raw.recommendedService, 160) || 'Custom Software Development',
    recommendedPlatform: sanitizeText(raw.recommendedPlatform, 160) || 'RVITians OpsSuite',
    features: Array.isArray(raw.features)
      ? raw.features.map((f) => sanitizeText(f, 100)).filter(Boolean).slice(0, 15)
      : [],
    additionalRequirements: sanitizeText(raw.additionalRequirements, 1000),
    attachments,
    budgetRange: sanitizeText(raw.budgetRange, 100),
    timeline: sanitizeText(raw.timeline, 100),
    deploymentPreference:
      sanitizeText(raw.deploymentPreference, 120) || 'Cloud (AWS / Azure)',
  };
}

export class ProjectRequestRepository {
  private readonly storageDir: string;
  private readonly requestsDir: string;
  private readonly indexFile: string;
  private readonly socialLinksFile: string;
  private writeQueue: Promise<void> = Promise.resolve();
  private persistenceHook: PersistenceHook | null = null;
  private pendingSyncs: Promise<void>[] = [];

  constructor(storageDir = path.join(process.cwd(), 'storage')) {
    this.storageDir = path.resolve(storageDir);
    this.requestsDir = path.join(this.storageDir, 'requests');
    this.indexFile = path.join(this.requestsDir, 'index.json');
    this.socialLinksFile = path.join(this.storageDir, 'social-links.json');
  }

  public setPersistenceHook(hook: PersistenceHook | null): void {
    this.persistenceHook = hook;
  }

  private ensureDirs(): void {
    if (!fs.existsSync(this.storageDir)) {
      fs.mkdirSync(this.storageDir, { recursive: true });
    }
    if (!fs.existsSync(this.requestsDir)) {
      fs.mkdirSync(this.requestsDir, { recursive: true });
    }
  }

  private resolveRequestFile(referenceId: string): string {
    if (!REFERENCE_ID_REGEX.test(referenceId)) {
      throw new Error('Invalid reference ID format.');
    }
    const resolved = path.resolve(this.requestsDir, `${referenceId}.json`);
    if (!resolved.startsWith(`${this.requestsDir}${path.sep}`)) {
      throw new Error('Unsafe path access rejected.');
    }
    return resolved;
  }

  private writeAtomicJson(targetPath: string, data: unknown): void {
    this.ensureDirs();
    const tempPath = `${targetPath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tempPath, targetPath);

    if (this.persistenceHook) {
      if (targetPath === this.indexFile && this.persistenceHook.saveRequestsIndex) {
        this.pendingSyncs.push(this.persistenceHook.saveRequestsIndex(data as unknown[]));
      } else if (targetPath === this.socialLinksFile && this.persistenceHook.saveSocialLinks) {
        this.pendingSyncs.push(this.persistenceHook.saveSocialLinks(data as unknown[]));
      } else if (
        targetPath.startsWith(`${this.requestsDir}${path.sep}`) &&
        this.persistenceHook.saveProjectRequest
      ) {
        this.pendingSyncs.push(this.persistenceHook.saveProjectRequest(data as Record<string, unknown>));
      }
    }
  }

  private readIndexSync(): RequestIndexEntry[] {
    try {
      if (!fs.existsSync(this.indexFile)) return [];
      const parsed = JSON.parse(fs.readFileSync(this.indexFile, 'utf8'));
      return Array.isArray(parsed) ? (parsed as RequestIndexEntry[]) : [];
    } catch {
      return [];
    }
  }

  private readStoredRecordSync(referenceId: string): StoredProjectRequestRecord | null {
    try {
      const filePath = this.resolveRequestFile(referenceId);
      if (!fs.existsSync(filePath)) return null;
      return JSON.parse(fs.readFileSync(filePath, 'utf8')) as StoredProjectRequestRecord;
    } catch {
      return null;
    }
  }

  private enqueue<T>(fn: () => T | Promise<T>): Promise<T> {
    const next = this.writeQueue.then(async () => {
      const result = await fn();
      if (this.pendingSyncs.length > 0) {
        const batch = this.pendingSyncs.splice(0, this.pendingSyncs.length);
        await Promise.all(batch);
      }
      return result;
    });
    this.writeQueue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  public stripSecrets(record: StoredProjectRequestRecord): ProjectRequestRecord {
    const { sessionTokenHash: _hidden, ...publicRecord } = record;
    return publicRecord;
  }

  public submitProjectRequest(
    rawDraft: Partial<ScopedProjectDraft>,
    now = new Date(),
  ): Promise<
    | { ok: true; record: ProjectRequestRecord; sessionToken: string }
    | { ok: false; statusCode: number; error: string; errors?: Record<string, string>; existingReferenceId?: string }
  > {
    return this.enqueue(() => {
      const draft = sanitizeDraft(rawDraft);
      const validation = validateProjectSubmission(draft);
      if (!validation.valid) {
        return {
          ok: false as const,
          statusCode: 422,
          error: 'Please resolve highlighted requirement fields.',
          errors: validation.errors,
        };
      }

      const payloadHash = computePayloadHash(draft);
      const index = this.readIndexSync();
      const duplicate = index.find((entry) => entry.payloadHash === payloadHash);
      if (duplicate) {
        return {
          ok: false as const,
          statusCode: 409,
          error: `An identical project brief has already been queued (${duplicate.referenceId}).`,
          existingReferenceId: duplicate.referenceId,
        };
      }

      const referenceId = formatRvitReferenceId(now, index.length + 1);
      const sessionToken = crypto.randomBytes(24).toString('hex');
      const timestamp = now.toISOString();

      const initialMessage: ProjectThreadMessage = {
        id: crypto.randomUUID(),
        sender: 'system',
        authorName: 'RVITians Intake Pod',
        content: `Project brief ${referenceId} logged under ${draft.recommendedPlatform} (${draft.recommendedService}). An engineering lead will perform technical triage shortly.`,
        createdAt: timestamp,
      };

      const summaryParts = [
        `Service: ${draft.recommendedService}`,
        `Purpose: ${draft.projectGoal}`,
        draft.features.length > 0 ? `Features: ${draft.features.join(', ')}` : '',
        draft.timeline ? `Timeline: ${draft.timeline}` : '',
      ].filter(Boolean);

      const stored: StoredProjectRequestRecord = {
        referenceId,
        status: 'submitted',
        source: 'Talksy AI',
        conversationSummary: summaryParts.join(' | '),
        draft,
        payloadHash,
        sessionTokenHash: hashToken(sessionToken),
        createdAt: timestamp,
        updatedAt: timestamp,
        messages: [initialMessage],
      };

      const indexEntry: RequestIndexEntry = {
        referenceId,
        clientName: draft.clientName,
        organization: draft.organization,
        email: draft.email,
        recommendedService: draft.recommendedService,
        recommendedPlatform: draft.recommendedPlatform,
        status: stored.status,
        payloadHash,
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      this.writeAtomicJson(this.resolveRequestFile(referenceId), stored);
      this.writeAtomicJson(this.indexFile, [indexEntry, ...index]);

      return {
        ok: true as const,
        record: this.stripSecrets(stored),
        sessionToken,
      };
    });
  }

  public getClientRequest(
    referenceId: string,
    sessionToken: string,
  ): { ok: true; record: ProjectRequestRecord } | { ok: false; statusCode: number; error: string } {
    if (!REFERENCE_ID_REGEX.test(referenceId) || !sessionToken.trim()) {
      return { ok: false, statusCode: 401, error: 'Valid reference ID and tracking token required.' };
    }
    const stored = this.readStoredRecordSync(referenceId);
    if (!stored) {
      return { ok: false, statusCode: 404, error: 'Project request not found.' };
    }
    const providedHash = hashToken(sessionToken.trim());
    if (!timingSafeHexEqual(providedHash, stored.sessionTokenHash)) {
      return { ok: false, statusCode: 403, error: 'Invalid tracking token for this project request.' };
    }
    return { ok: true, record: this.stripSecrets(stored) };
  }

  public appendThreadMessage(params: {
    referenceId: string;
    sender: 'client' | 'developer';
    authorName?: string;
    content: string;
    sessionToken?: string;
  }): Promise<{ ok: true; record: ProjectRequestRecord } | { ok: false; statusCode: number; error: string }> {
    return this.enqueue(() => {
      const cleanContent = sanitizeText(params.content, 2000);
      if (!cleanContent || cleanContent.length < 2) {
        return { ok: false as const, statusCode: 422, error: 'Message content cannot be empty.' };
      }

      if (!REFERENCE_ID_REGEX.test(params.referenceId)) {
        return { ok: false as const, statusCode: 400, error: 'Invalid reference ID.' };
      }

      const stored = this.readStoredRecordSync(params.referenceId);
      if (!stored) {
        return { ok: false as const, statusCode: 404, error: 'Project request not found.' };
      }

      if (params.sender === 'client') {
        const token = (params.sessionToken || '').trim();
        if (!token || !timingSafeHexEqual(hashToken(token), stored.sessionTokenHash)) {
          return { ok: false as const, statusCode: 403, error: 'Invalid tracking token.' };
        }
      }

      const nowIso = new Date().toISOString();
      const message: ProjectThreadMessage = {
        id: crypto.randomUUID(),
        sender: params.sender,
        authorName:
          sanitizeText(params.authorName, 100) ||
          (params.sender === 'client' ? stored.draft.clientName : 'RVITians Engineering Lead'),
        content: cleanContent,
        createdAt: nowIso,
      };

      stored.messages.push(message);
      stored.updatedAt = nowIso;
      if (params.sender === 'client' && stored.status === 'questions_sent') {
        stored.status = 'reviewing';
      }

      this.writeAtomicJson(this.resolveRequestFile(params.referenceId), stored);
      const index = this.readIndexSync().map((entry) =>
        entry.referenceId === params.referenceId
          ? { ...entry, status: stored.status, updatedAt: nowIso }
          : entry,
      );
      this.writeAtomicJson(this.indexFile, index);

      return { ok: true as const, record: this.stripSecrets(stored) };
    });
  }

  public applyTriageAction(params: {
    referenceId: string;
    action: TriageAction;
    note?: string;
    developerName?: string;
  }): Promise<{ ok: true; record: ProjectRequestRecord } | { ok: false; statusCode: number; error: string }> {
    return this.enqueue(() => {
      if (!REFERENCE_ID_REGEX.test(params.referenceId)) {
        return { ok: false as const, statusCode: 400, error: 'Invalid reference ID.' };
      }
      const stored = this.readStoredRecordSync(params.referenceId);
      if (!stored) {
        return { ok: false as const, statusCode: 404, error: 'Project request not found.' };
      }

      const nextStatus = mapTriageActionToStatus(params.action);
      const cleanNote = sanitizeText(params.note, 2000);
      const nowIso = new Date().toISOString();

      stored.status = nextStatus;
      stored.updatedAt = nowIso;
      if (cleanNote) {
        stored.triageNote = cleanNote;
        stored.messages.push({
          id: crypto.randomUUID(),
          sender: 'developer',
          authorName: sanitizeText(params.developerName, 100) || 'RVITians Lead Architect',
          content: cleanNote,
          createdAt: nowIso,
        });
      }

      this.writeAtomicJson(this.resolveRequestFile(params.referenceId), stored);
      const index = this.readIndexSync().map((entry) =>
        entry.referenceId === params.referenceId
          ? { ...entry, status: nextStatus, updatedAt: nowIso }
          : entry,
      );
      this.writeAtomicJson(this.indexFile, index);

      return { ok: true as const, record: this.stripSecrets(stored) };
    });
  }

  public listDeveloperRequests(): ProjectRequestRecord[] {
    const index = this.readIndexSync();
    const records: ProjectRequestRecord[] = [];
    for (const entry of index) {
      const stored = this.readStoredRecordSync(entry.referenceId);
      if (stored) {
        records.push(this.stripSecrets(stored));
      }
    }
    return records;
  }

  public getDeveloperRequest(referenceId: string): ProjectRequestRecord | null {
    if (!REFERENCE_ID_REGEX.test(referenceId)) return null;
    const stored = this.readStoredRecordSync(referenceId);
    return stored ? this.stripSecrets(stored) : null;
  }

  public compileConceptualBrief(referenceId: string): ConceptualBrief | null {
    const record = this.getDeveloperRequest(referenceId);
    if (!record) return null;

    const { draft } = record;
    const safeClient = escapeHtml(draft.clientName);
    const safeOrg = escapeHtml(draft.organization || 'Independent Organization');
    const safeService = escapeHtml(draft.recommendedService);
    const safePlatform = escapeHtml(draft.recommendedPlatform);
    const safeGoal = escapeHtml(draft.projectGoal);
    const safeTimeline = escapeHtml(draft.timeline || 'To be finalized in discovery');
    const safeBudget = escapeHtml(draft.budgetRange || 'Scoped by milestone phase');
    const safeDeployment = escapeHtml(draft.deploymentPreference || 'Cloud (AWS / Azure)');
    const safeFeaturesHtml =
      draft.features.length > 0
        ? draft.features.map((f) => `<li>${escapeHtml(f)}</li>`).join('')
        : '<li>Core domain modules to be mapped in Discovery Sprint</li>';

    const executiveSummaryHtml = `
      <p><strong>Client:</strong> ${safeClient} (${safeOrg})</p>
      <p><strong>Primary Service:</strong> ${safeService} &middot; <strong>Platform Base:</strong> ${safePlatform}</p>
      <p><strong>Deployment Target:</strong> ${safeDeployment} &middot; <strong>Timeline:</strong> ${safeTimeline} &middot; <strong>Budget:</strong> ${safeBudget}</p>
      <p><strong>Objective:</strong> ${safeGoal}</p>
      <ul>${safeFeaturesHtml}</ul>
    `.trim();

    const recommendedStack = ['TypeScript', 'React', 'PostgreSQL', 'Node.js / Express'];
    if (/mobile|android|ios/i.test(draft.recommendedService + ' ' + draft.features.join(' '))) {
      recommendedStack.push('React Native');
    }
    if (/ai|ocr|flowengine|ml/i.test(draft.recommendedService + ' ' + draft.recommendedPlatform + ' ' + draft.features.join(' '))) {
      recommendedStack.push('Gemini Structured Extraction API', 'Python Workers');
    }
    if (/cloud|aws|azure|docker/i.test(draft.deploymentPreference)) {
      recommendedStack.push('Docker', 'AWS / Azure Managed VPC');
    }

    const deliveryPhases = [
      'Phase 1 — Discovery, domain modeling & interactive UI/UX wireframes',
      `Phase 2 — ${draft.recommendedPlatform} core APIs, RBAC & database schema`,
      'Phase 3 — Feature sprint modules, third-party integrations & QA automation',
      `Phase 4 — ${draft.deploymentPreference} hardening, UAT sign-off & production launch`,
    ];

    const riskAssessments = [
      draft.timeline
        ? `Schedule verification required against requested window (${draft.timeline})`
        : 'Confirm target go-live window during initial discovery call',
      draft.features.some((f) => /offline/i.test(f))
        ? 'Offline conflict-resolution and deterministic sync queue validation needed'
        : 'Standard API idempotency and audit-trail enforcement recommended',
      'Third-party ERP/SSO credentials and sandbox endpoints should be provisioned in Phase 1',
    ];

    return {
      referenceId: record.referenceId,
      generatedAt: new Date().toISOString(),
      executiveSummaryHtml,
      recommendedStack,
      deliveryPhases,
      riskAssessments,
      suggestedPlatform: draft.recommendedPlatform,
    };
  }

  public listInquiries(): StoredInquiryRecord[] {
    return this.readJsonArraySafe<StoredInquiryRecord>(path.join(this.storageDir, 'inquiries.json'));
  }

  public listCareers(): StoredCareerRecord[] {
    return this.readJsonArraySafe<StoredCareerRecord>(path.join(this.storageDir, 'careers.json'));
  }

  public getSocialLinks(): SocialLinkItem[] {
    try {
      const resolved = path.resolve(this.socialLinksFile);
      if (!resolved.startsWith(`${this.storageDir}${path.sep}`)) {
        return DEFAULT_SOCIAL_LINKS.map((item) => ({ ...item }));
      }
      if (!fs.existsSync(resolved)) {
        return DEFAULT_SOCIAL_LINKS.map((item) => ({ ...item }));
      }
      const parsed = JSON.parse(fs.readFileSync(resolved, 'utf8'));
      return sanitizeSocialLinks(parsed);
    } catch {
      return DEFAULT_SOCIAL_LINKS.map((item) => ({ ...item }));
    }
  }

  public saveSocialLinks(
    rawLinks: unknown,
  ): Promise<
    | { ok: true; links: SocialLinkItem[] }
    | { ok: false; statusCode: number; error: string; errors?: Record<string, string> }
  > {
    return this.enqueue(() => {
      const sanitized = sanitizeSocialLinks(rawLinks);
      const validation = validateSocialLinks(sanitized);
      if (!validation.valid) {
        return {
          ok: false as const,
          statusCode: 422,
          error: 'Please check the highlighted social channel URLs.',
          errors: validation.errors,
        };
      }
      this.writeAtomicJson(this.socialLinksFile, sanitized);
      return {
        ok: true as const,
        links: sanitized,
      };
    });
  }

  private readJsonArraySafe<T>(filePath: string): T[] {
    try {
      const resolved = path.resolve(filePath);
      if (!resolved.startsWith(`${this.storageDir}${path.sep}`)) return [];
      if (!fs.existsSync(resolved)) return [];
      const parsed = JSON.parse(fs.readFileSync(resolved, 'utf8'));
      return Array.isArray(parsed) ? (parsed as T[]).slice().reverse() : [];
    } catch {
      return [];
    }
  }
}
