/**
 * RVITians — Production Node.js + Express Server (MongoDB Atlas + JSON Cache)
 *
 * Serves both local Vite HMR development and Vercel serverless API routes (/api/*).
 */
import 'dotenv/config';
import dotenv from 'dotenv';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { MongoPersistence } from '../frontend/src/server/mongoPersistence.ts';
import { runScopingTurn } from '../frontend/src/server/rvitAiEngine.ts';
import { CommandCenterStore } from '../frontend/src/server/rvitCommandCenterStore.ts';
import { ProjectRequestRepository } from '../frontend/src/server/rvitRepository.ts';
import type { ChatTurnMessage, TriageAction } from '../frontend/src/types/rvitians.ts';
import { escapeCsvCell, type OverviewRange } from '../frontend/src/utils/commandCenterLogic.ts';
import { INITIAL_TEAM_GROUPS, RVIT_TEAM_ROSTER, type AttendanceRecord, type CrewAccessRole, type DailyProjectReport, type TeamGroupRecord, type TeamMemberRecord } from '../frontend/src/utils/teamRoster.ts';
import {
  escapeHtml,
  formatReferenceId,
  sanitizeText,
  SlidingWindowRateLimiter,
  validateCareerApplication,
  validateContactForm,
  VALID_ROUTES,
  type CareerApplicationInput,
  type ContactFormInput,
} from '../frontend/src/utils/rvitiansLogic.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const PORT = Number(process.env.PORT) || 3000;
const SEED_DIR = fs.existsSync(path.join(__dirname, 'storage'))
  ? path.join(__dirname, 'storage')
  : path.resolve(__dirname, '..', 'backend', 'storage');
const ROOT_DIR = path.resolve(SEED_DIR, '..', '..');
const STORAGE_DIR = process.env.VERCEL ? path.join('/tmp', 'rvitians-storage') : SEED_DIR;
const INQUIRIES_FILE = path.join(STORAGE_DIR, 'inquiries.json');
const CAREERS_FILE = path.join(STORAGE_DIR, 'careers.json');

const repository = new ProjectRequestRepository(STORAGE_DIR);
const ccStore = new CommandCenterStore(repository, STORAGE_DIR);
let mongoPersistence: MongoPersistence | null = null;
let mongoStatus: { connected: boolean; dbName?: string; error?: string } = { connected: false };

const chatRateLimiter = new SlidingWindowRateLimiter(60_000, 45);
const submitRateLimiter = new SlidingWindowRateLimiter(60_000, 30);
const loginRateLimiter = new SlidingWindowRateLimiter(60_000, 20);

interface AdminSession {
  tokenHash: string;
  mode: 'password' | 'preview';
  expiresAt: number;
  rollNumber?: string;
}

const adminSessions = new Map<string, AdminSession>();
const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const ADMIN_COOKIE_NAME = 'rvit_admin_session';
let getCrewAccessRole: ((rollNumber: string) => CrewAccessRole | undefined) | null = null;

function readJsonArray<T>(filePath: string): T[] {
  try {
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function appendJsonRecord<T>(filePath: string, record: T): void {
  if (!fs.existsSync(STORAGE_DIR)) {
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
  }
  const existing = readJsonArray<T>(filePath);
  existing.push(record);
  const tempPath = `${filePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(existing, null, 2), 'utf8');
  fs.renameSync(tempPath, filePath);

  if (mongoPersistence) {
    if (filePath === INQUIRIES_FILE) {
      void mongoPersistence.saveInquiries(existing).catch((err) => {
        console.error('[MongoDB] Failed to persist inquiry:', err);
      });
    } else if (filePath === CAREERS_FILE) {
      void mongoPersistence.saveCareers(existing).catch((err) => {
        console.error('[MongoDB] Failed to persist career:', err);
      });
    }
  }
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || '127.0.0.1';
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    out[key] = decodeURIComponent(val);
  }
  return out;
}

function hashSecret(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const aHash = crypto.createHash('sha256').update(a).digest();
  const bHash = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

function extractAdminToken(req: Request): string {
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[ADMIN_COOKIE_NAME] || '';
}

const revokedTokenHashes = new Set<string>();

function getSessionSigningKey(): Buffer {
  const seed =
    process.env.RVIT_SESSION_SECRET ||
    process.env.RVIT_ADMIN_PASSWORD ||
    process.env.MONGODB_URI ||
    'rvit-local-dev-session-key';
  return crypto.createHash('sha256').update(seed).digest();
}

function signStatelessToken(payload: Record<string, unknown>): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSigningKey()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyStatelessToken<T extends { exp?: number }>(token: string): T | null {
  if (!token || revokedTokenHashes.has(hashSecret(token))) return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const body = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!body || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', getSessionSigningKey()).update(body).digest('base64url');
  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig, 'utf8'), Buffer.from(expectedSig, 'utf8'))) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as T;
    if (typeof parsed.exp === 'number' && Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function verifyAdminSession(req: Request): AdminSession | null {
  const rawToken = extractAdminToken(req);
  if (!rawToken) return null;
  const tokenHash = hashSecret(rawToken);
  let session = adminSessions.get(tokenHash);
  if (!session) {
    const signed = verifyStatelessToken<{
      kind?: string;
      mode?: 'password' | 'preview';
      exp?: number;
      rollNumber?: string;
    }>(rawToken);
    if (signed && signed.kind === 'admin' && signed.mode && typeof signed.exp === 'number') {
      session = {
        tokenHash,
        mode: signed.mode,
        expiresAt: signed.exp,
        ...(signed.rollNumber ? { rollNumber: signed.rollNumber } : {}),
      };
    }
  }
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    adminSessions.delete(tokenHash);
    return null;
  }
  if (session.rollNumber) {
    const role = getCrewAccessRole?.(session.rollNumber);
    if (role !== 'admin' && role !== 'super_admin') {
      adminSessions.delete(tokenHash);
      return null;
    }
  }
  return session;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const session = verifyAdminSession(req);
  if (!session) {
    res.status(401).json({ ok: false, error: 'Authentication required for engineering console access.' });
    return;
  }
  next();
}

function applyRateLimit(limiter: SlidingWindowRateLimiter) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = getClientIp(req);
    const verdict = limiter.check(ip);
    if (!verdict.allowed) {
      res.setHeader('Retry-After', String(verdict.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: `Too many requests from this address. Please retry in ${verdict.retryAfterSec}s.`,
      });
      return;
    }
    next();
  };
}

function extractClientToken(req: Request): string {
  const headerToken = req.headers['x-rvit-token'];
  if (typeof headerToken === 'string' && headerToken.trim()) {
    return headerToken.trim();
  }
  const queryToken = req.query.token;
  if (typeof queryToken === 'string' && queryToken.trim()) {
    return queryToken.trim();
  }
  if (req.body && typeof req.body.sessionToken === 'string') {
    return req.body.sessionToken.trim();
  }
  return '';
}

function handleContactSubmission(req: Request, res: Response): void {
  const body = req.body ?? {};
  const payload: ContactFormInput = {
    fullName: sanitizeText(body.fullName, 160),
    email: sanitizeText(body.email, 160),
    phone: sanitizeText(body.phone, 40),
    companyName: sanitizeText(body.companyName, 160),
    serviceRequired: sanitizeText(body.serviceRequired, 160),
    projectDescription: sanitizeText(body.projectDescription, 4000),
    websiteHoneypot: sanitizeText(body.websiteHoneypot, 160),
  };

  const validation = validateContactForm(payload);
  if (!validation.valid) {
    res.status(422).json({ ok: false, errors: validation.errors });
    return;
  }

  const existing = readJsonArray<ContactFormInput>(INQUIRIES_FILE);
  const now = new Date();
  const referenceId = formatReferenceId(now, existing.length + 1, 'RVT');
  const record = {
    ...payload,
    budget: sanitizeText(body.budget, 100),
    websiteHoneypot: undefined,
    referenceId,
    submittedAt: now.toISOString(),
  };

  appendJsonRecord(INQUIRIES_FILE, record);
  res.status(201).json({
    ok: true,
    referenceId,
    submittedAt: record.submittedAt,
    message:
      'Thank you for connecting with RVITians. Our engineering team will review your requirements through technical triage and follow up shortly.',
  });
}

let appPromise: Promise<express.Express> | null = null;

function copySeedDirIfNeeded(targetDir: string, seedDir: string): void {
  if (targetDir === seedDir || !fs.existsSync(seedDir)) return;
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  const files = ['command-center.json', 'inquiries.json', 'careers.json', 'social-links.json'];
  for (const f of files) {
    const src = path.join(seedDir, f);
    const dst = path.join(targetDir, f);
    if (fs.existsSync(src) && !fs.existsSync(dst)) {
      fs.copyFileSync(src, dst);
    }
  }
}

export async function createApp(): Promise<express.Express> {
  const mongoUri = process.env.MONGODB_URI?.trim().replace(/^["']|["']$/g, '');
  if (mongoUri) {
    const dbName = (process.env.MONGODB_DB_NAME?.trim().replace(/^["']|["']$/g, '') || 'rvitians');
    try {
      const mongo = new MongoPersistence(mongoUri, dbName);
      await mongo.connect();
      await mongo.hydrateToStorageDir(STORAGE_DIR, SEED_DIR);
      repository.setPersistenceHook(mongo);
      ccStore.setPersistenceHook(mongo);
      mongoPersistence = mongo;
      mongoStatus = { connected: true, dbName };
      console.log(`[RVITians] MongoDB connected (${dbName})`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      mongoStatus = { connected: false, dbName, error: msg };
      console.error('[RVITians] MongoDB connection failed, falling back to local seed:', msg);
      copySeedDirIfNeeded(STORAGE_DIR, SEED_DIR);
    }
  } else {
    copySeedDirIfNeeded(STORAGE_DIR, SEED_DIR);
  }

  const app = express();
  app.disable('x-powered-by');

  // Security headers across all HTTP responses
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(self), geolocation=()');
    next();
  });

  // Block direct filesystem / storage / dotfile leakage before Vite or static serving
  app.use((req, res, next) => {
    const reqPath = (req.path || '/').toLowerCase();
    const isApi = reqPath.startsWith('/api/');
    const forbiddenPrefixes = ['/storage', '/submissions', '/php/storage', '/.env', '/.git', '/server.ts', '/package.json'];
    const hitsForbiddenPrefix = forbiddenPrefixes.some(
      (prefix) => reqPath === prefix || reqPath.startsWith(`${prefix}/`),
    );
    const isExposedJson = !isApi && reqPath.endsWith('.json') && reqPath !== '/manifest.json';
    if (hitsForbiddenPrefix || isExposedJson) {
      res.status(403).json({ ok: false, error: 'Direct access to internal resources is forbidden.' });
      return;
    }
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl.replace(/\/$/, '')}/sitemap.xml\n`,
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const publicRoutes = VALID_ROUTES.filter((r) => r !== '/admin');
    const urls = publicRoutes
      .map(
        (route) =>
          `  <url>\n    <loc>${escapeHtml(`${baseUrl}${route}`)}</loc>\n    <changefreq>${route === '/' ? 'weekly' : 'monthly'}</changefreq>\n  </url>`,
      )
      .join('\n');

    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    );
  });

  // --- Standard Contact & Careers Endpoints ---
  app.post('/api/contact', applyRateLimit(submitRateLimiter), handleContactSubmission);
  app.post('/api/rvit/contact', applyRateLimit(submitRateLimiter), handleContactSubmission);

  app.post('/api/careers', applyRateLimit(submitRateLimiter), (req, res) => {
    const body = req.body ?? {};
    const payload: CareerApplicationInput = {
      fullName: sanitizeText(body.fullName, 160),
      email: sanitizeText(body.email, 160),
      phone: sanitizeText(body.phone, 40),
      track: sanitizeText(body.track, 160),
      portfolioUrl: sanitizeText(body.portfolioUrl, 500),
      resumeSummary: sanitizeText(body.resumeSummary, 4000),
      websiteHoneypot: sanitizeText(body.websiteHoneypot, 160),
    };

    const validation = validateCareerApplication(payload);
    if (!validation.valid) {
      res.status(422).json({ ok: false, errors: validation.errors });
      return;
    }

    const existing = readJsonArray<CareerApplicationInput>(CAREERS_FILE);
    const now = new Date();
    const referenceId = formatReferenceId(now, existing.length + 1, 'RVC');
    const record = {
      ...payload,
      skills: sanitizeText(body.skills, 300),
      experienceYears: sanitizeText(body.experienceYears, 40),
      githubUrl: sanitizeText(body.githubUrl, 300),
      linkedinUrl: sanitizeText(body.linkedinUrl, 300),
      websiteHoneypot: undefined,
      referenceId,
      submittedAt: now.toISOString(),
    };

    appendJsonRecord(CAREERS_FILE, record);
    res.status(201).json({
      ok: true,
      referenceId,
      submittedAt: record.submittedAt,
      message:
        'Thank you for introducing yourself to RVITians. Our engineering leads will review your portfolio and experience summary.',
    });
  });

  // --- RVIT AI Project Scoping & Submission Endpoints ---
  app.post('/api/rvit/chat', applyRateLimit(chatRateLimiter), async (req, res) => {
    try {
      const body = req.body ?? {};
      const message = sanitizeText(body.message, 1500);
      const history: ChatTurnMessage[] = Array.isArray(body.history) ? body.history : [];
      const currentDraft = body.draft && typeof body.draft === 'object' ? body.draft : {};
      const result = await runScopingTurn(message, history, currentDraft);
      res.json(result);
    } catch {
      res.status(500).json({ ok: false, error: 'Unable to process scoping turn right now.' });
    }
  });

  app.post('/api/rvit/submit', applyRateLimit(submitRateLimiter), async (req, res) => {
    const body = req.body ?? {};
    const draft = body.draft && typeof body.draft === 'object' ? body.draft : body;
    const outcome = await repository.submitProjectRequest(draft);
    if (!outcome.ok) {
      res.status(outcome.statusCode).json({
        ok: false,
        error: outcome.error,
        errors: outcome.errors,
        existingReferenceId: outcome.existingReferenceId,
      });
      return;
    }

    res.status(201).json({
      ok: true,
      referenceId: outcome.record.referenceId,
      sessionToken: outcome.sessionToken,
      record: outcome.record,
      message: `Project request ${outcome.record.referenceId} logged with RVITians engineering intake. Save your tracking token to view live triage updates or reply directly to the engineering pod.`,
    });
  });

  // --- Client Status & Messaging Endpoints (Protected by cryptographic per-request token) ---
  app.get('/api/rvit/request/status', (req, res) => {
    const referenceId = sanitizeText(req.query.referenceId, 40).toUpperCase();
    const token = extractClientToken(req);
    const result = repository.getClientRequest(referenceId, token);
    if (!result.ok) {
      res.status(result.statusCode).json({ ok: false, error: result.error });
      return;
    }
    res.json({ ok: true, record: result.record });
  });

  app.get('/api/rvit/request/messages', (req, res) => {
    const referenceId = sanitizeText(req.query.referenceId, 40).toUpperCase();
    const token = extractClientToken(req);
    const result = repository.getClientRequest(referenceId, token);
    if (!result.ok) {
      res.status(result.statusCode).json({ ok: false, error: result.error });
      return;
    }
    res.json({ ok: true, status: result.record.status, messages: result.record.messages });
  });

  app.post('/api/rvit/request/message', applyRateLimit(submitRateLimiter), async (req, res) => {
    const body = req.body ?? {};
    const referenceId = sanitizeText(body.referenceId, 40).toUpperCase();
    const token = extractClientToken(req);
    const content = sanitizeText(body.content, 2000);

    const outcome = await repository.appendThreadMessage({
      referenceId,
      sender: 'client',
      authorName: sanitizeText(body.authorName, 100),
      content,
      sessionToken: token,
    });

    if (!outcome.ok) {
      res.status(outcome.statusCode).json({ ok: false, error: outcome.error });
      return;
    }
    res.status(201).json({ ok: true, record: outcome.record });
  });

  // --- Admin Console Authentication Endpoints (Fail-Closed Secondary Dev Server) ---
  app.get('/api/rvit/health', (_req, res) => {
    res.json({
      ok: true,
      vercel: Boolean(process.env.VERCEL),
      mongo: mongoStatus,
      auth: {
        hasEnvAdminPassword: Boolean((process.env.RVIT_ADMIN_PASSWORD || '').trim()),
        hasCrewDevPassword: Boolean((process.env.RVIT_CREW_DEV_PASSWORD || '').trim()),
        adminUsersCount: ccStore.listAdminUsers().length,
      },
    });
  });

  app.get('/api/rvit/admin/verify', (req, res) => {
    const previewAllowed =
      process.env.NODE_ENV !== 'production' && process.env.RVIT_ALLOW_PREVIEW_AUTH === 'true';
    const session = verifyAdminSession(req);
    res.json({
      ok: Boolean(session),
      authenticated: Boolean(session),
      requiresPassword: true,
      previewAvailable: previewAllowed,
      mode: session?.mode ?? null,
    });
  });

  app.post('/api/rvit/admin/login', applyRateLimit(loginRateLimiter), (req, res) => {
    const envPassword = (process.env.RVIT_ADMIN_PASSWORD || '').trim();
    const hasConfiguredAuth = Boolean(envPassword) || ccStore.hasCustomPassphrase();
    const previewAllowed =
      process.env.NODE_ENV !== 'production' && process.env.RVIT_ALLOW_PREVIEW_AUTH === 'true';

    const body = req.body ?? {};
    const identifier = String(body.identifier ?? body.email ?? '').trim().toLowerCase();
    const providedPassword = typeof body.password === 'string' ? body.password.trim() : '';
    const previewSession = Boolean(body.previewSession);
    const crewRollNumber = identifier.toUpperCase();
    const crewAccount = crewProfiles.get(crewRollNumber);
    const crewAccessRole = crewAccount?.accessRole;
    const crewPassword = crewPasswords.get(crewRollNumber) ?? (process.env.RVIT_CREW_DEV_PASSWORD || '').trim();
    const hasCrewAuth = Boolean(
      crewAccount &&
      (crewAccessRole === 'admin' || crewAccessRole === 'super_admin') &&
      crewPassword,
    );

    if (!hasConfiguredAuth && !hasCrewAuth && !previewAllowed) {
      res.status(503).json({
        ok: false,
        error: 'Admin authentication is not configured. Set RVIT_ADMIN_PASSWORD or configure the crew account password.',
      });
      return;
    }

    const adminAccount = identifier
      ? ccStore.listAdminUsers().find(
          (user) =>
            user.status === 'active' &&
            (user.id.toLowerCase() === identifier || user.email.toLowerCase() === identifier),
        )
      : null;
    const matchesCustom =
      Boolean(providedPassword) && ccStore.verifyCustomPassphrase(providedPassword);
    const matchesEnv =
      Boolean(providedPassword) && Boolean(envPassword) && timingSafeCompareStrings(providedPassword, envPassword);
    const matchesCrew =
      Boolean(providedPassword) &&
      Boolean(crewAccount && (crewAccessRole === 'admin' || crewAccessRole === 'super_admin')) &&
      Boolean(crewPassword) &&
      timingSafeCompareStrings(providedPassword, crewPassword);

    let mode: 'password' | 'preview' | null = null;
    let authenticatedRollNumber: string | undefined;
    if (adminAccount && (matchesCustom || matchesEnv)) {
      mode = 'password';
    } else if (matchesCrew && crewAccount) {
      mode = 'password';
      authenticatedRollNumber = crewRollNumber;
    } else if (previewAllowed && previewSession) {
      mode = 'preview';
    } else {
      void ccStore.recordAudit(
        'Unknown',
        'guest',
        'LOGIN_FAILED',
        'auth',
        'ADMIN',
        'Failed admin authentication attempt',
        getClientIp(req),
      );
      res.status(401).json({ ok: false, error: 'Invalid administrator ID/email or password.' });
      return;
    }

    const expiresAt = Date.now() + ADMIN_SESSION_TTL_MS;
    const rawToken = signStatelessToken({
      kind: 'admin',
      mode,
      exp: expiresAt,
      ...(authenticatedRollNumber ? { rollNumber: authenticatedRollNumber } : {}),
      jti: crypto.randomBytes(12).toString('hex'),
    });
    const tokenHash = hashSecret(rawToken);
    adminSessions.set(tokenHash, {
      tokenHash,
      mode,
      expiresAt,
      ...(authenticatedRollNumber ? { rollNumber: authenticatedRollNumber } : {}),
    });

    const auditActor = authenticatedRollNumber && crewAccount
      ? crewAccount.name
      : mode === 'password' && adminAccount
        ? adminAccount.fullName
        : 'Admin';
    const auditRole = authenticatedRollNumber && crewAccessRole
      ? crewAccessRole
      : mode === 'password' && adminAccount
        ? adminAccount.role
        : 'super_admin';
    void ccStore.recordAudit(auditActor, auditRole, 'LOGIN_SUCCESS', 'auth', 'ADMIN', `Authenticated via ${mode} mode`, getClientIp(req));

    res.setHeader(
      'Set-Cookie',
      `${ADMIN_COOKIE_NAME}=${encodeURIComponent(rawToken)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${Math.floor(ADMIN_SESSION_TTL_MS / 1000)}`,
    );
    res.json({ ok: true, authenticated: true, mode, token: rawToken });
  });

  app.post('/api/rvit/admin/logout', (req, res) => {
    const rawToken = extractAdminToken(req);
    if (rawToken) {
      const h = hashSecret(rawToken);
      adminSessions.delete(h);
      revokedTokenHashes.add(h);
    }
    res.setHeader(
      'Set-Cookie',
      `${ADMIN_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`,
    );
    res.json({ ok: true });
  });

  // --- Admin / Developer Triage Routes ---
  app.get('/api/rvit/developer/requests', requireAdmin, (_req, res) => {
    const requests = repository.listDeveloperRequests();
    res.json({ ok: true, requests });
  });

  app.get('/api/rvit/developer/requests/:id', requireAdmin, (req, res) => {
    const referenceId = sanitizeText(req.params.id, 40).toUpperCase();
    const record = repository.getDeveloperRequest(referenceId);
    if (!record) {
      res.status(404).json({ ok: false, error: 'Project request not found.' });
      return;
    }
    res.json({ ok: true, record });
  });

  app.get('/api/rvit/developer/requests/:id/brief', requireAdmin, (req, res) => {
    const referenceId = sanitizeText(req.params.id, 40).toUpperCase();
    const brief = repository.compileConceptualBrief(referenceId);
    if (!brief) {
      res.status(404).json({ ok: false, error: 'Project request not found.' });
      return;
    }
    res.json({ ok: true, brief });
  });

  app.post('/api/rvit/developer/requests/:id/action', requireAdmin, async (req, res) => {
    const referenceId = sanitizeText(req.params.id, 40).toUpperCase();
    const body = req.body ?? {};
    const actionRaw = sanitizeText(body.action, 40).toUpperCase();
    const validActions: TriageAction[] = ['ACCEPT', 'ASK_QUESTIONS', 'DECLINE'];
    if (!validActions.includes(actionRaw as TriageAction)) {
      res.status(422).json({ ok: false, error: 'Action must be ACCEPT, ASK_QUESTIONS, or DECLINE.' });
      return;
    }
    const outcome = await repository.applyTriageAction({
      referenceId,
      action: actionRaw as TriageAction,
      note: sanitizeText(body.note, 2000),
      developerName: sanitizeText(body.developerName, 100),
    });
    if (!outcome.ok) {
      res.status(outcome.statusCode).json({ ok: false, error: outcome.error });
      return;
    }
    res.json({ ok: true, record: outcome.record });
  });

  app.post('/api/rvit/developer/requests/:id/message', requireAdmin, async (req, res) => {
    const referenceId = sanitizeText(req.params.id, 40).toUpperCase();
    const body = req.body ?? {};
    const outcome = await repository.appendThreadMessage({
      referenceId,
      sender: 'developer',
      authorName: sanitizeText(body.authorName, 100) || 'RVITians Engineering Lead',
      content: sanitizeText(body.content, 2000),
    });
    if (!outcome.ok) {
      res.status(outcome.statusCode).json({ ok: false, error: outcome.error });
      return;
    }
    res.status(201).json({ ok: true, record: outcome.record });
  });

  app.get('/api/rvit/developer/inquiries', requireAdmin, (_req, res) => {
    res.json({
      ok: true,
      inquiries: repository.listInquiries(),
      careers: repository.listCareers(),
    });
  });

  app.get('/api/rvit/social-links', (_req, res) => {
    res.json({
      ok: true,
      links: repository.getSocialLinks(),
      seasonalAtmosphere: ccStore.getSettings().seasonalAtmosphere || 'auto',
    });
  });

  app.get('/api/rvit/developer/social-links', requireAdmin, (_req, res) => {
    res.json({
      ok: true,
      links: repository.getSocialLinks(),
    });
  });

  app.put('/api/rvit/developer/social-links', requireAdmin, async (req, res) => {
    const body = req.body ?? {};
    const outcome = await repository.saveSocialLinks(body.links ?? body);
    if (!outcome.ok) {
      res.status(outcome.statusCode).json({
        ok: false,
        error: outcome.error,
        errors: outcome.errors,
      });
      return;
    }
    void ccStore.recordAudit('Admin', 'super_admin', 'SOCIAL_LINKS_UPDATE', 'social', 'CHANNELS', `Updated ${outcome.links.filter((l) => l.enabled).length} active social links.`, getClientIp(req));
    res.json({
      ok: true,
      links: outcome.links,
    });
  });

  app.get('/api/rvit/talksy/status', (_req, res) => {
    res.json({ ok: true, talksy: ccStore.getTalksyConfig() });
  });

  // --- RVITians Command Center API (/api/rvit/cc/*) ---
  app.get('/api/rvit/cc/bootstrap', requireAdmin, (req, res) => {
    const session = verifyAdminSession(req);
    res.json({ ok: true, ...ccStore.getBootstrap(session?.mode || 'preview') });
  });

  app.get('/api/rvit/cc/overview', requireAdmin, (req, res) => {
    const rangeRaw = String(req.query.range || '30d');
    const range: OverviewRange = (['all', '7d', '30d', '90d'].includes(rangeRaw) ? rangeRaw : '30d') as OverviewRange;
    res.json({ ok: true, overview: ccStore.getOverview(range) });
  });

  app.get('/api/rvit/cc/search', requireAdmin, (req, res) => {
    const q = sanitizeText(req.query.q, 120);
    res.json({ ok: true, results: ccStore.globalSearch(q) });
  });

  app.post('/api/rvit/cc/notifications/read', requireAdmin, async (req, res) => {
    const body = req.body ?? {};
    const notifications = await ccStore.markNotificationsRead({
      id: typeof body.id === 'string' ? body.id : undefined,
      all: Boolean(body.all),
    });
    res.json({ ok: true, notifications, unreadCount: notifications.filter((n) => !n.isRead).length });
  });

  app.get('/api/rvit/cc/inquiries', requireAdmin, (req, res) => {
    const sortByRaw = String(req.query.sortBy || 'created_at');
    const sortBy = (['created_at', 'full_name', 'status', 'priority'].includes(sortByRaw)
      ? sortByRaw
      : 'created_at') as 'created_at' | 'full_name' | 'status' | 'priority';
    const result = ccStore.queryInquiries({
      q: typeof req.query.q === 'string' ? req.query.q : '',
      status: typeof req.query.status === 'string' ? req.query.status : 'all',
      priority: typeof req.query.priority === 'string' ? req.query.priority : 'all',
      service: typeof req.query.service === 'string' ? req.query.service : 'all',
      dateFrom: typeof req.query.dateFrom === 'string' ? req.query.dateFrom : '',
      dateTo: typeof req.query.dateTo === 'string' ? req.query.dateTo : '',
      sortBy,
      sortDir: String(req.query.sortDir).toUpperCase() === 'ASC' ? 'ASC' : 'DESC',
      page: Number(req.query.page || 1),
      perPage: Number(req.query.perPage || 25),
      archived: req.query.archived === '1' || req.query.archived === 'true',
    });
    res.json({ ok: true, ...result });
  });

  app.get('/api/rvit/cc/inquiries/export', requireAdmin, (req, res) => {
    const result = ccStore.queryInquiries({
      q: typeof req.query.q === 'string' ? req.query.q : '',
      status: typeof req.query.status === 'string' ? req.query.status : 'all',
      priority: typeof req.query.priority === 'string' ? req.query.priority : 'all',
      service: typeof req.query.service === 'string' ? req.query.service : 'all',
      archived: req.query.archived === '1' || req.query.archived === 'true',
      perPage: 100,
    });
    const header = ['Reference', 'Full Name', 'Email', 'Phone', 'Company', 'Service', 'Budget', 'Status', 'Priority', 'Submitted At'];
    const rows = result.items.map((item) =>
      [
        item.referenceId,
        item.fullName,
        item.email,
        item.phone,
        item.companyName,
        item.serviceRequired,
        item.budget,
        item.status,
        item.priority,
        item.submittedAt,
      ]
        .map(escapeCsvCell)
        .join(','),
    );
    const csv = [header.map(escapeCsvCell).join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="rvitians-inquiries.csv"');
    res.send(csv);
  });

  app.patch('/api/rvit/cc/inquiries/:ref', requireAdmin, async (req, res) => {
    const ref = sanitizeText(req.params.ref, 40).toUpperCase();
    const body = req.body ?? {};
    if (body.convertToRequest) {
      const converted = await ccStore.convertInquiryToRequest(ref);
      if (!converted.ok) {
        res.status(400).json({ ok: false, error: converted.error });
        return;
      }
      res.json({ ok: true, convertedRequest: converted.request });
      return;
    }
    const updated = await ccStore.updateInquiry(ref, {
      status: body.status,
      priority: body.priority,
      budget: body.budget,
      isArchived: body.isArchived,
      noteBody: body.noteBody,
      actor: body.actor,
    });
    if (!updated.ok) {
      res.status(404).json({ ok: false, error: updated.error });
      return;
    }
    res.json({ ok: true, record: updated.record });
  });

  app.delete('/api/rvit/cc/inquiries/:ref', requireAdmin, async (req, res) => {
    const ref = sanitizeText(req.params.ref, 40).toUpperCase();
    const hard = req.query.hard === '1' || req.query.hard === 'true';
    const deleted = await ccStore.deleteInquiry(ref, hard);
    if (!deleted) {
      res.status(404).json({ ok: false, error: 'Inquiry not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/rvit/cc/requests', requireAdmin, (req, res) => {
    const q = sanitizeText(req.query.q, 120).toLowerCase();
    const status = sanitizeText(req.query.status, 40).toLowerCase();
    const archived = req.query.archived === '1' || req.query.archived === 'true';
    const all = ccStore.listRequests().filter((r) => {
      if (Boolean(r.meta.isArchived) !== archived) return false;
      if (status && status !== 'all' && r.status !== status) return false;
      if (!q) return true;
      return (
        r.referenceId.toLowerCase().includes(q) ||
        r.draft.clientName.toLowerCase().includes(q) ||
        r.draft.organization.toLowerCase().includes(q) ||
        r.draft.recommendedService.toLowerCase().includes(q)
      );
    });
    res.json({ ok: true, requests: all });
  });

  app.get('/api/rvit/cc/requests/:ref', requireAdmin, (req, res) => {
    const ref = sanitizeText(req.params.ref, 40).toUpperCase();
    const found = ccStore.listRequests().find((r) => r.referenceId === ref);
    if (!found) {
      res.status(404).json({ ok: false, error: 'Project request not found.' });
      return;
    }
    const brief = repository.compileConceptualBrief(ref);
    res.json({ ok: true, record: found, brief });
  });

  app.patch('/api/rvit/cc/requests/:ref', requireAdmin, async (req, res) => {
    const ref = sanitizeText(req.params.ref, 40).toUpperCase();
    const body = req.body ?? {};
    const existing = ccStore.listRequests().find((r) => r.referenceId === ref);
    if (!existing) {
      res.status(404).json({ ok: false, error: 'Project request not found.' });
      return;
    }
    if (body.promoteToActive) {
      const project = await ccStore.createActiveProject({
        title: existing.draft.projectTitle || `${existing.draft.recommendedPlatform} Implementation`,
        clientName: existing.draft.clientName,
        organization: existing.draft.organization,
        sourceRequestRef: existing.referenceId,
        budget: existing.draft.budgetRange,
        leadDeveloper: existing.meta.assignedTo || 'Vamsi Krishna',
      });
      await repository.applyTriageAction({
        referenceId: ref,
        action: 'ACCEPT',
        note: `Promoted to Active Project ${project.projectCode}.`,
      });
      res.json({ ok: true, project });
      return;
    }
    const meta = await ccStore.updateRequestMeta(ref, {
      assignedTo: body.assignedTo,
      priority: body.priority,
      isArchived: body.isArchived,
      noteBody: body.noteBody,
      actor: body.actor,
    });
    res.json({ ok: true, meta });
  });

  app.get('/api/rvit/cc/projects', requireAdmin, (req, res) => {
    const includeArchived = req.query.archived === '1' || req.query.archived === 'true';
    res.json({ ok: true, projects: ccStore.listActiveProjects(includeArchived) });
  });

  app.post('/api/rvit/cc/projects', requireAdmin, async (req, res) => {
    const body = req.body ?? {};
    if (!body.title || !body.clientName) {
      res.status(422).json({ ok: false, error: 'Project title and client name are required.' });
      return;
    }
    const project = await ccStore.createActiveProject(body);
    res.status(201).json({ ok: true, project });
  });

  app.patch('/api/rvit/cc/projects/:id', requireAdmin, async (req, res) => {
    const id = sanitizeText(req.params.id, 60);
    const outcome = await ccStore.updateActiveProject(id, req.body ?? {});
    if (!outcome.ok) {
      res.status(404).json({ ok: false, error: outcome.error });
      return;
    }
    res.json({ ok: true, project: outcome.project });
  });

  app.get('/api/rvit/cc/clients', requireAdmin, (req, res) => {
    const q = sanitizeText(req.query.q, 120);
    res.json({ ok: true, clients: ccStore.getClientsDirectory(q) });
  });

  app.get('/api/rvit/cc/careers', requireAdmin, (req, res) => {
    const q = sanitizeText(req.query.q, 120).toLowerCase();
    const status = sanitizeText(req.query.status, 40).toLowerCase();
    const track = sanitizeText(req.query.track, 120).toLowerCase();
    const archived = req.query.archived === '1' || req.query.archived === 'true';
    const items = ccStore.listCareers().filter((c) => {
      if (Boolean(c.isArchived) !== archived) return false;
      if (status && status !== 'all' && c.status !== status) return false;
      if (track && track !== 'all' && c.track.toLowerCase() !== track) return false;
      if (!q) return true;
      return (
        c.referenceId.toLowerCase().includes(q) ||
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.track.toLowerCase().includes(q) ||
        c.skills.toLowerCase().includes(q)
      );
    });
    res.json({ ok: true, careers: items });
  });

  app.patch('/api/rvit/cc/careers/:ref', requireAdmin, async (req, res) => {
    const ref = sanitizeText(req.params.ref, 40).toUpperCase();
    const outcome = await ccStore.updateCareer(ref, req.body ?? {});
    if (!outcome.ok) {
      res.status(404).json({ ok: false, error: outcome.error });
      return;
    }
    res.json({ ok: true, record: outcome.record });
  });

  app.delete('/api/rvit/cc/careers/:ref', requireAdmin, async (req, res) => {
    const ref = sanitizeText(req.params.ref, 40).toUpperCase();
    const hard = req.query.hard === '1' || req.query.hard === 'true';
    const ok = await ccStore.deleteCareer(ref, hard);
    if (!ok) {
      res.status(404).json({ ok: false, error: 'Candidate not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/rvit/cc/positions', requireAdmin, (_req, res) => {
    res.json({ ok: true, positions: ccStore.listPositions() });
  });

  app.post('/api/rvit/cc/positions', requireAdmin, async (req, res) => {
    const body = req.body ?? {};
    if (!body.title) {
      res.status(422).json({ ok: false, error: 'Position title is required.' });
      return;
    }
    const position = await ccStore.upsertPosition(body);
    res.status(201).json({ ok: true, position });
  });

  app.patch('/api/rvit/cc/positions/:id', requireAdmin, async (req, res) => {
    const position = await ccStore.upsertPosition({ ...(req.body ?? {}), id: req.params.id });
    res.json({ ok: true, position });
  });

  app.delete('/api/rvit/cc/positions/:id', requireAdmin, async (req, res) => {
    const ok = await ccStore.deletePosition(req.params.id);
    res.status(ok ? 200 : 404).json({ ok });
  });

  app.get('/api/rvit/portfolio', (_req, res) => {
    res.json({ ok: true, portfolio: ccStore.listPublicPortfolio() });
  });

  app.get('/api/rvit/cc/portfolio', requireAdmin, (_req, res) => {
    res.json({ ok: true, portfolio: ccStore.listPortfolio() });
  });

  app.post('/api/rvit/cc/portfolio', requireAdmin, async (req, res) => {
    const body = req.body ?? {};
    if (!body.name) {
      res.status(422).json({ ok: false, error: 'Project name is required.' });
      return;
    }
    const item = await ccStore.upsertPortfolio(body);
    res.status(201).json({ ok: true, item });
  });

  app.patch('/api/rvit/cc/portfolio/:id', requireAdmin, async (req, res) => {
    const item = await ccStore.upsertPortfolio({ ...(req.body ?? {}), id: req.params.id });
    res.json({ ok: true, item });
  });

  app.delete('/api/rvit/cc/portfolio/:id', requireAdmin, async (req, res) => {
    const ok = await ccStore.deletePortfolio(req.params.id);
    res.status(ok ? 200 : 404).json({ ok });
  });

  // --- Vanguard Core Development Squad (Public Read + Admin Controlled CRUD) ---
  app.get('/api/rvit/vanguard', (_req, res) => {
    res.json({ ok: true, squad: ccStore.getPublicVanguardSquad() });
  });

  app.get('/api/rvit/cc/vanguard', requireAdmin, (_req, res) => {
    res.json({ ok: true, squad: ccStore.getAdminVanguardSquad() });
  });

  app.put('/api/rvit/cc/vanguard/config', requireAdmin, async (req, res) => {
    const squad = await ccStore.updateVanguardConfig(req.body ?? {});
    res.json({ ok: true, squad });
  });

  app.post('/api/rvit/cc/vanguard/members', requireAdmin, async (req, res) => {
    const body = req.body ?? {};
    if (!body.name || !String(body.name).trim()) {
      res.status(422).json({ ok: false, error: 'Developer name is required.' });
      return;
    }
    const member = await ccStore.upsertVanguardMember(body);
    res.status(201).json({ ok: true, member, squad: ccStore.getAdminVanguardSquad() });
  });

  app.patch('/api/rvit/cc/vanguard/members/:id', requireAdmin, async (req, res) => {
    const member = await ccStore.upsertVanguardMember({ ...(req.body ?? {}), id: req.params.id });
    res.json({ ok: true, member, squad: ccStore.getAdminVanguardSquad() });
  });

  app.delete('/api/rvit/cc/vanguard/members/:id', requireAdmin, async (req, res) => {
    const ok = await ccStore.deleteVanguardMember(req.params.id);
    res.status(ok ? 200 : 404).json({ ok, squad: ccStore.getAdminVanguardSquad() });
  });

  app.get('/api/rvit/cc/services', requireAdmin, (_req, res) => {
    res.json({ ok: true, services: ccStore.listServices() });
  });

  app.post('/api/rvit/cc/services', requireAdmin, async (req, res) => {
    const body = req.body ?? {};
    if (!body.title) {
      res.status(422).json({ ok: false, error: 'Service title is required.' });
      return;
    }
    const service = await ccStore.upsertService(body);
    res.status(201).json({ ok: true, service });
  });

  app.patch('/api/rvit/cc/services/:id', requireAdmin, async (req, res) => {
    const service = await ccStore.upsertService({ ...(req.body ?? {}), id: req.params.id });
    res.json({ ok: true, service });
  });

  app.delete('/api/rvit/cc/services/:id', requireAdmin, async (req, res) => {
    const ok = await ccStore.deleteService(req.params.id);
    res.status(ok ? 200 : 404).json({ ok });
  });

  app.get('/api/rvit/cc/faqs', requireAdmin, (_req, res) => {
    res.json({ ok: true, faqs: ccStore.listFaqs() });
  });

  app.post('/api/rvit/cc/faqs', requireAdmin, async (req, res) => {
    const body = req.body ?? {};
    if (!body.question) {
      res.status(422).json({ ok: false, error: 'FAQ question is required.' });
      return;
    }
    const faq = await ccStore.upsertFaq(body);
    res.status(201).json({ ok: true, faq });
  });

  app.patch('/api/rvit/cc/faqs/:id', requireAdmin, async (req, res) => {
    const faq = await ccStore.upsertFaq({ ...(req.body ?? {}), id: req.params.id });
    res.json({ ok: true, faq });
  });

  app.delete('/api/rvit/cc/faqs/:id', requireAdmin, async (req, res) => {
    const ok = await ccStore.deleteFaq(req.params.id);
    res.status(ok ? 200 : 404).json({ ok });
  });

  app.get('/api/rvit/cc/company', requireAdmin, (_req, res) => {
    res.json({ ok: true, companyInfo: ccStore.getCompanyInfo() });
  });

  app.put('/api/rvit/cc/company', requireAdmin, async (req, res) => {
    const companyInfo = await ccStore.updateCompanyInfo(req.body ?? {});
    res.json({ ok: true, companyInfo });
  });

  app.get('/api/rvit/cc/talksy', requireAdmin, (_req, res) => {
    res.json({ ok: true, talksyConfig: ccStore.getTalksyConfig() });
  });

  app.put('/api/rvit/cc/talksy', requireAdmin, async (req, res) => {
    const talksyConfig = await ccStore.updateTalksyConfig(req.body ?? {});
    res.json({ ok: true, talksyConfig });
  });

  app.get('/api/rvit/cc/products', requireAdmin, (_req, res) => {
    res.json({ ok: true, products: ccStore.listProducts() });
  });

  app.post('/api/rvit/cc/products', requireAdmin, async (req, res) => {
    const product = await ccStore.upsertProduct(req.body ?? {});
    res.status(201).json({ ok: true, product });
  });

  app.patch('/api/rvit/cc/products/:id', requireAdmin, async (req, res) => {
    const product = await ccStore.upsertProduct({ ...(req.body ?? {}), id: req.params.id });
    res.json({ ok: true, product });
  });

  app.get('/api/rvit/cc/users', requireAdmin, (_req, res) => {
    res.json({ ok: true, users: ccStore.listAdminUsers() });
  });

  app.post('/api/rvit/cc/users', requireAdmin, async (req, res) => {
    const body = req.body ?? {};
    if (!body.fullName || !body.email) {
      res.status(422).json({ ok: false, error: 'Full name and email are required.' });
      return;
    }
    const user = await ccStore.createAdminUser(body);
    res.status(201).json({ ok: true, user });
  });

  app.patch('/api/rvit/cc/users/:id', requireAdmin, async (req, res) => {
    const user = await ccStore.updateAdminUser(req.params.id, req.body ?? {});
    if (!user) {
      res.status(404).json({ ok: false, error: 'Admin user not found.' });
      return;
    }
    res.json({ ok: true, user });
  });

  app.post('/api/rvit/cc/password', requireAdmin, async (req, res) => {
    const body = req.body ?? {};
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword.trim() : '';
    const newPassphrase = String(body.newPassphrase || body.newPassword || '');
    const envPassword = (process.env.RVIT_ADMIN_PASSWORD || '').trim();
    const matchesCurrent =
      Boolean(currentPassword) &&
      (ccStore.verifyCustomPassphrase(currentPassword) ||
        (Boolean(envPassword) && timingSafeCompareStrings(currentPassword, envPassword)));

    if (!matchesCurrent) {
      res.status(401).json({ ok: false, error: 'Current passphrase is required and must be valid.' });
      return;
    }
    const outcome = await ccStore.changeAdminPassphrase(newPassphrase);
    if (!outcome.ok) {
      res.status(422).json({ ok: false, error: outcome.error });
      return;
    }
    const currentToken = extractAdminToken(req);
    const currentHash = currentToken ? hashSecret(currentToken) : '';
    for (const [k] of adminSessions) {
      if (k !== currentHash) adminSessions.delete(k);
    }
    res.json({ ok: true, message: 'Administrator passphrase rotated.' });
  });

  app.get('/api/rvit/cc/audit', requireAdmin, (req, res) => {
    const logs = ccStore.queryAuditLogs({
      actor: typeof req.query.actor === 'string' ? req.query.actor : '',
      action: typeof req.query.action === 'string' ? req.query.action : '',
      q: typeof req.query.q === 'string' ? req.query.q : '',
      dateFrom: typeof req.query.dateFrom === 'string' ? req.query.dateFrom : '',
      dateTo: typeof req.query.dateTo === 'string' ? req.query.dateTo : '',
    });
    res.json({ ok: true, logs });
  });

  app.get('/api/rvit/cc/settings', requireAdmin, (_req, res) => {
    res.json({ ok: true, settings: ccStore.getSettings() });
  });

  app.put('/api/rvit/cc/settings', requireAdmin, async (req, res) => {
    const settings = await ccStore.updateSettings(req.body ?? {});
    res.json({ ok: true, settings });
  });

  app.get('/api/rvit/cc/seasonal', requireAdmin, (_req, res) => {
    res.json({
      ok: true,
      seasonalAtmosphere: ccStore.getSettings().seasonalAtmosphere || 'auto',
    });
  });

  app.put('/api/rvit/cc/seasonal', requireAdmin, async (req, res) => {
    const body = req.body ?? {};
    const settings = await ccStore.updateSettings({
      seasonalAtmosphere: body.seasonalAtmosphere,
    });
    res.json({
      ok: true,
      seasonalAtmosphere: settings.seasonalAtmosphere || 'auto',
    });
  });

  app.get('/api/rvit/cc/backup/manifest', requireAdmin, (_req, res) => {
    res.json({ ok: true, ...ccStore.getBackupManifest() });
  });

  app.get('/api/rvit/cc/backup/export', requireAdmin, async (req, res) => {
    const format = req.query.format === 'sql' ? 'sql' : 'json';
    const dump = await ccStore.createBackupExport(format);
    res.setHeader('Content-Type', dump.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${dump.filename}"`);
    res.setHeader('X-Backup-SHA256', dump.sha256);
    res.send(dump.content);
  });

  app.post('/api/rvit/cc/backup/verify', requireAdmin, (req, res) => {
    const raw = typeof req.body?.rawJson === 'string' ? req.body.rawJson : '';
    const verdict = ccStore.verifyBackupPayload(raw);
    res.status(verdict.ok ? 200 : 400).json(verdict);
  });

  // --- RVITians Crew Workspace API (/api/rvit/crew/*) ---
  interface CrewTaskRecord {
    id: number;
    task_code: string;
    title: string;
    description: string;
    track: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    status: 'todo' | 'in_progress' | 'submitted_for_review' | 'approved' | 'completed';
    due_date: string;
    project_name: string;
    deliverable_url: string;
    deliverable_notes: string;
    comments: Array<{ id: string; author: string; body: string; created_at: string }>;
  }

  const crewSessions = new Map<string, { rollNumber: string; csrfToken: string }>();
  const crewPasswords = new Map<string, string>();
  const crewProfiles = new Map<string, TeamMemberRecord & { bio: string; portfolioUrl: string; availabilityStatus: string }>();
  for (const m of RVIT_TEAM_ROSTER) {
    crewProfiles.set(m.rollNumber.toUpperCase(), {
      ...m,
      accessRole: m.accessRole || 'member',
      workMode: m.workMode || 'team',
      bio: `${m.role} in ${m.department} at RVITians.`,
      portfolioUrl: '',
      availabilityStatus: m.status === 'in_sprint' ? 'busy' : m.status === 'focus_mode' ? 'partially_available' : m.status,
    });
  }

  const todayIsoDate = () => new Date().toISOString().slice(0, 10);
  const crewAttendanceStore = new Map<string, AttendanceRecord>();
  const crewReportsStore: DailyProjectReport[] = [];
  const crewTeamsStore: TeamGroupRecord[] = INITIAL_TEAM_GROUPS.map((t) => ({
    ...t,
    memberRollNumbers: [...t.memberRollNumbers],
  }));
  // Promote initial team leaders
  for (const t of crewTeamsStore) {
    const leader = crewProfiles.get(t.leaderRollNumber.toUpperCase());
    if (leader && leader.accessRole === 'member') {
      leader.accessRole = 'team_leader';
    }
  }
  getCrewAccessRole = (rollNumber) => crewProfiles.get(rollNumber.toUpperCase())?.accessRole;

  const crewTasksStore: CrewTaskRecord[] = [];

  const crewAnnouncementsStore: Array<{
    id: string;
    title: string;
    body: string;
    priority: string;
    author: string;
    created_at: string;
  }> = [];

  function parseCrewCookie(req: Request): string {
    const raw = req.headers.cookie || '';
    const match = raw.match(/(?:^|;\s*)rvit_crew_sid=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
  }

  function getCrewFromReq(req: Request) {
    const sid = parseCrewCookie(req);
    if (!sid) return null;
    const sess = crewSessions.get(sid);
    if (sess) {
      const profile = crewProfiles.get(sess.rollNumber);
      return profile ? { sid, ...sess, profile } : null;
    }
    const signed = verifyStatelessToken<{ kind?: string; rollNumber?: string; csrfToken?: string; exp?: number }>(sid);
    if (signed && signed.kind === 'crew' && signed.rollNumber && signed.csrfToken) {
      const profile = crewProfiles.get(signed.rollNumber);
      return profile ? { sid, rollNumber: signed.rollNumber, csrfToken: signed.csrfToken, profile } : null;
    }
    return null;
  }

  app.post('/api/rvit/crew/login', applyRateLimit(loginRateLimiter), (req, res) => {
    const identifier = String(req.body?.rollNumber ?? req.body?.identifier ?? req.body?.email ?? '').trim();
    const password = String(req.body?.password ?? '');
    const upper = identifier.toUpperCase();
    let matched = crewProfiles.get(upper);
    if (!matched) {
      const lower = identifier.toLowerCase();
      for (const p of crewProfiles.values()) {
        if (p.email.toLowerCase() === lower) {
          matched = p;
          break;
        }
      }
    }
    if (!matched) {
      res.status(401).json({ ok: false, error: 'Invalid roll number or password.' });
      return;
    }
    const devDefaultPw = (process.env.RVIT_CREW_DEV_PASSWORD || '').trim();
    const expectedPw = crewPasswords.get(matched.rollNumber.toUpperCase()) ?? devDefaultPw;
    if (!expectedPw) {
      res.status(503).json({
        ok: false,
        error: 'Crew dev authentication is not configured. Use PHP invitation onboarding in production or set RVIT_CREW_DEV_PASSWORD for local dev.',
      });
      return;
    }
    if (password !== expectedPw) {
      res.status(401).json({ ok: false, error: 'Invalid roll number or password.' });
      return;
    }
    const csrfToken = crypto.randomBytes(24).toString('hex');
    const rollUpper = matched.rollNumber.toUpperCase();
    const sid = signStatelessToken({
      kind: 'crew',
      rollNumber: rollUpper,
      csrfToken,
      exp: Date.now() + ADMIN_SESSION_TTL_MS,
    });
    crewSessions.set(sid, { rollNumber: rollUpper, csrfToken });
    res.setHeader('Set-Cookie', `rvit_crew_sid=${encodeURIComponent(sid)}; Path=/; HttpOnly; SameSite=Lax`);
    res.json({ ok: true, crew: matched, csrfToken });
  });

  app.get('/api/rvit/crew/session', (req, res) => {
    const ctx = getCrewFromReq(req);
    if (!ctx) {
      res.status(401).json({ ok: false, authenticated: false, error: 'Not signed in.' });
      return;
    }
    res.json({ ok: true, authenticated: true, crew: ctx.profile, csrfToken: ctx.csrfToken });
  });

  app.post('/api/rvit/crew/logout', (req, res) => {
    const sid = parseCrewCookie(req);
    if (sid) {
      crewSessions.delete(sid);
      revokedTokenHashes.add(hashSecret(sid));
    }
    res.setHeader('Set-Cookie', 'rvit_crew_sid=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax');
    res.json({ ok: true });
  });

  app.get('/api/rvit/crew/profile', (req, res) => {
    const ctx = getCrewFromReq(req);
    if (!ctx) {
      res.status(401).json({ ok: false, error: 'Crew authentication required.' });
      return;
    }
    res.json({ ok: true, profile: ctx.profile });
  });

  app.patch('/api/rvit/crew/profile', (req, res) => {
    const ctx = getCrewFromReq(req);
    if (!ctx) {
      res.status(401).json({ ok: false, error: 'Crew authentication required.' });
      return;
    }
    const patch = req.body ?? {};
    const next = {
      ...ctx.profile,
      name: typeof patch.name === 'string' && patch.name.trim() ? patch.name.trim() : ctx.profile.name,
      year: typeof patch.year === 'string' ? (patch.year as TeamMemberRecord['year']) : ctx.profile.year,
      branch: typeof patch.branch === 'string' ? (patch.branch as TeamMemberRecord['branch']) : ctx.profile.branch,
      role: typeof patch.role === 'string' ? patch.role.trim() : ctx.profile.role,
      email: typeof patch.email === 'string' ? patch.email.trim() : ctx.profile.email,
      phone: typeof patch.phone === 'string' ? patch.phone.trim() : ctx.profile.phone,
      location: typeof patch.location === 'string' ? patch.location.trim() : ctx.profile.location,
      githubUrl: typeof patch.githubUrl === 'string' ? patch.githubUrl.trim() : ctx.profile.githubUrl,
      linkedinUrl: typeof patch.linkedinUrl === 'string' ? patch.linkedinUrl.trim() : ctx.profile.linkedinUrl,
      portfolioUrl: typeof patch.portfolioUrl === 'string' ? patch.portfolioUrl.trim() : ctx.profile.portfolioUrl,
      bio: typeof patch.bio === 'string' ? patch.bio.trim() : ctx.profile.bio,
      availabilityStatus: typeof patch.availabilityStatus === 'string' ? patch.availabilityStatus : ctx.profile.availabilityStatus,
      skills: Array.isArray(patch.skills)
        ? patch.skills.map((s: unknown) => String(s).trim()).filter(Boolean)
        : typeof patch.skills === 'string'
          ? patch.skills.split(',').map((s: string) => s.trim()).filter(Boolean)
          : ctx.profile.skills,
    };
    crewProfiles.set(ctx.rollNumber, next);
    res.json({ ok: true, message: 'Profile updated.', profile: next });
  });

  app.get('/api/rvit/crew/dashboard', (req, res) => {
    const ctx = getCrewFromReq(req);
    if (!ctx) {
      res.status(401).json({ ok: false, error: 'Crew authentication required.' });
      return;
    }
    const activeProjects = ccStore.listActiveProjects().slice(0, 4).map((p) => ({
      id: p.id,
      project_code: p.projectCode,
      title: p.title,
      client_name: p.clientName,
      status: p.status,
      progress_percent: p.progressPercent,
      target_date: p.targetDate,
    }));
    const roster = Array.from(crewProfiles.values()).map((m) => ({
      id: m.id,
      employee_code: m.rollNumber,
      full_name: m.name,
      designation_title: m.role,
      department_name: m.department,
      availability_status: m.availabilityStatus,
      location: m.location,
      skills: m.skills,
      github_url: m.githubUrl,
      linkedin_url: m.linkedinUrl,
      current_project: m.currentProject,
    }));
    const today = todayIsoDate();
    const myAtt = crewAttendanceStore.get(`${today}:${ctx.rollNumber}`) || {
      rollNumber: ctx.rollNumber,
      date: today,
      status: 'absent' as const,
    };
    const myTeams = crewTeamsStore.filter(
      (t) => t.leaderRollNumber.toUpperCase() === ctx.rollNumber || t.memberRollNumbers.map((r) => r.toUpperCase()).includes(ctx.rollNumber),
    );
    const accessRole: CrewAccessRole = ctx.profile.accessRole || 'member';
    const canManageTeams = accessRole === 'super_admin' || accessRole === 'admin';
    const canViewAdminOps = canManageTeams || accessRole === 'team_leader';
    const myReports = crewReportsStore.filter((r) =>
      myTeams.some((t) => t.id === r.teamId) || r.submittedByRoll === ctx.rollNumber,
    );
    res.json({
      ok: true,
      tasks: crewTasksStore,
      projects: activeProjects.length > 0 ? activeProjects : [{
        id: 'prj-1',
        project_code: 'PRJ-01',
        title: ctx.profile.currentProject || 'RVITians Core Platform',
        client_name: 'RVITians Internal',
        status: 'in_development',
        progress_percent: 68,
        target_date: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
      }],
      announcements: crewAnnouncementsStore,
      roster,
      todayAttendance: myAtt,
      myTeams,
      allTeams: crewTeamsStore,
      dailyReports: myReports,
      accessRole,
      workMode: ctx.profile.workMode || 'team',
      canManageTeams,
      canViewAdminOps,
    });
  });

  app.patch('/api/rvit/crew/tasks/:id', (req, res) => {
    const ctx = getCrewFromReq(req);
    if (!ctx) {
      res.status(401).json({ ok: false, error: 'Crew authentication required.' });
      return;
    }
    const taskId = Number(req.params.id);
    const task = crewTasksStore.find((t) => t.id === taskId);
    if (!task) {
      res.status(404).json({ ok: false, error: 'Task not found.' });
      return;
    }
    const body = req.body ?? {};
    if (typeof body.comment === 'string' && body.comment.trim()) {
      const c = {
        id: `c-${Date.now()}`,
        author: ctx.profile.name,
        body: body.comment.trim(),
        created_at: new Date().toISOString(),
      };
      task.comments.push(c);
      res.json({ ok: true, task, comment: c });
      return;
    }
    if (typeof body.deliverableUrl === 'string' || typeof body.deliverableNotes === 'string') {
      task.deliverable_url = String(body.deliverableUrl ?? task.deliverable_url).trim();
      task.deliverable_notes = String(body.deliverableNotes ?? task.deliverable_notes).trim();
      task.status = 'submitted_for_review';
      res.json({ ok: true, task });
      return;
    }
    if (typeof body.status === 'string') {
      task.status = body.status as CrewTaskRecord['status'];
    }
    res.json({ ok: true, task });
  });

  app.post('/api/rvit/crew/password', (req, res) => {
    const ctx = getCrewFromReq(req);
    if (!ctx) {
      res.status(401).json({ ok: false, error: 'Crew authentication required.' });
      return;
    }
    const current = String(req.body?.currentPassword ?? '');
    const next = String(req.body?.newPassword ?? '');
    const devDefaultPw = (process.env.RVIT_CREW_DEV_PASSWORD || '').trim();
    const expected = crewPasswords.get(ctx.rollNumber) ?? devDefaultPw;
    if (!expected || current !== expected) {
      res.status(403).json({ ok: false, error: 'Current password is incorrect.' });
      return;
    }
    if (next.length < 8) {
      res.status(422).json({ ok: false, error: 'New password must be at least 8 characters.' });
      return;
    }
    crewPasswords.set(ctx.rollNumber, next);
    res.json({ ok: true, message: 'Password updated successfully.' });
  });

  app.post('/api/rvit/crew/attendance', (req, res) => {
    const ctx = getCrewFromReq(req);
    if (!ctx) {
      res.status(401).json({ ok: false, error: 'Crew authentication required.' });
      return;
    }
    const today = todayIsoDate();
    const key = `${today}:${ctx.rollNumber}`;
    const existing = crewAttendanceStore.get(key);
    const record: AttendanceRecord = existing || {
      rollNumber: ctx.rollNumber,
      date: today,
      status: 'present',
      markedAt: new Date().toISOString(),
    };
    crewAttendanceStore.set(key, record);
    res.json({ ok: true, attendance: record, message: 'Marked Present for today.' });
  });

  function buildTeamOpsPayload() {
    const today = todayIsoDate();
    const members = Array.from(crewProfiles.values()).map((m) => {
      const att = crewAttendanceStore.get(`${today}:${m.rollNumber.toUpperCase()}`) || {
        rollNumber: m.rollNumber,
        date: today,
        status: 'absent' as const,
      };
      return {
        ...m,
        accessRole: m.accessRole || 'member',
        workMode: m.workMode || 'team',
        attendance: att,
      };
    });
    const projects = ccStore.listActiveProjects().map((p) => ({
      id: p.id,
      projectCode: p.projectCode,
      title: p.title,
      clientName: p.clientName,
      status: p.status,
    }));
    return { todayDate: today, members, teams: crewTeamsStore, projects, dailyReports: crewReportsStore };
  }

  function requireCrewViewer(req: Request, res: Response) {
    const ctx = getCrewFromReq(req);
    if (!ctx) {
      res.status(401).json({ ok: false, error: 'Crew authentication required.' });
      return null;
    }
    const role = ctx.profile.accessRole || 'member';
    if (role !== 'super_admin' && role !== 'admin' && role !== 'team_leader') {
      res.status(403).json({ ok: false, error: 'Admin or Team Leader view access required.' });
      return null;
    }
    return ctx;
  }

  function requireCrewManager(req: Request, res: Response) {
    const ctx = getCrewFromReq(req);
    if (!ctx) {
      res.status(401).json({ ok: false, error: 'Crew authentication required.' });
      return null;
    }
    const role = ctx.profile.accessRole || 'member';
    if (role !== 'super_admin' && role !== 'admin') {
      res.status(403).json({ ok: false, error: 'Admin write access required (Team Leaders have view-only access).' });
      return null;
    }
    return ctx;
  }

  function applyRoleAndWorkModePatch(body: Record<string, unknown>, actorIsSuperAdmin: boolean) {
    const roll = String(body.rollNumber || '').trim().toUpperCase();
    const target = crewProfiles.get(roll);
    if (!target) return { ok: false as const, status: 404, error: 'Employee not found.' };
    if (typeof body.accessRole === 'string') {
      const nextRole = body.accessRole as CrewAccessRole;
      if (nextRole === 'admin' && !actorIsSuperAdmin) {
        return { ok: false as const, status: 403, error: 'Only Super Admin can assign Admin access.' };
      }
      if (target.accessRole === 'super_admin' && !actorIsSuperAdmin) {
        return { ok: false as const, status: 403, error: 'Cannot modify Super Admin role.' };
      }
      if (['admin', 'team_leader', 'member'].includes(nextRole)) {
        target.accessRole = nextRole;
      }
    }
    if (body.workMode === 'team' || body.workMode === 'solo') {
      target.workMode = body.workMode;
    }
    if (typeof body.currentProject === 'string' && body.currentProject.trim()) {
      target.currentProject = body.currentProject.trim();
    }
    crewProfiles.set(roll, target);
    return { ok: true as const, member: target };
  }

  function upsertTeamGroup(body: Record<string, unknown>) {
    const name = String(body.name || '').trim();
    const projectName = String(body.projectName || '').trim();
    const leaderRoll = String(body.leaderRollNumber || '').trim().toUpperCase();
    const memberRolls = Array.isArray(body.memberRollNumbers)
      ? Array.from(new Set(body.memberRollNumbers.map((r) => String(r).trim().toUpperCase()).filter(Boolean)))
      : [];
    if (!name || !leaderRoll) {
      return { ok: false as const, status: 422, error: 'Team name and team leader are required.' };
    }
    if (!memberRolls.includes(leaderRoll)) memberRolls.unshift(leaderRoll);
    const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : `team-${Date.now()}`;
    const existingIdx = crewTeamsStore.findIndex((t) => t.id === id);
    const record: TeamGroupRecord = {
      id,
      name,
      projectName,
      status: projectName ? 'on_project' : 'available',
      leaderRollNumber: leaderRoll,
      memberRollNumbers: memberRolls,
      createdAt: existingIdx >= 0 ? crewTeamsStore[existingIdx].createdAt : new Date().toISOString(),
    };
    if (existingIdx >= 0) crewTeamsStore[existingIdx] = record;
    else crewTeamsStore.unshift(record);

    const leader = crewProfiles.get(leaderRoll);
    if (leader && leader.accessRole === 'member') {
      leader.accessRole = 'team_leader';
      crewProfiles.set(leaderRoll, leader);
    }
    for (const r of memberRolls) {
      const m = crewProfiles.get(r);
      if (m) {
        m.workMode = 'team';
        if (projectName) m.currentProject = projectName;
        crewProfiles.set(r, m);
      }
    }
    return { ok: true as const, team: record };
  }

  function allocateTeamProject(body: Record<string, unknown>) {
    const teamId = String(body.teamId || '').trim();
    const projectName = String(body.projectName || '').trim();
    const team = crewTeamsStore.find((t) => t.id === teamId);
    if (!team) {
      return { ok: false as const, status: 404, error: 'Team not found.' };
    }
    team.projectName = projectName;
    team.status = projectName ? 'on_project' : 'available';
    for (const r of team.memberRollNumbers) {
      const m = crewProfiles.get(r.toUpperCase());
      if (m) {
        m.currentProject = projectName || 'Available — Bench';
        crewProfiles.set(r.toUpperCase(), m);
      }
    }
    return { ok: true as const, team };
  }

  app.post('/api/rvit/crew/project-report', (req, res) => {
    const ctx = getCrewFromReq(req);
    if (!ctx) {
      res.status(401).json({ ok: false, error: 'Crew authentication required.' });
      return;
    }
    const today = todayIsoDate();
    const teamId = String(req.body?.teamId || '').trim();
    const summary = String(req.body?.summary || '').trim();
    const blockers = String(req.body?.blockers || '').trim();
    const progressPercent = Math.max(0, Math.min(100, Number(req.body?.progressPercent ?? 0)));
    const team = crewTeamsStore.find((t) => t.id === teamId);
    const projectName = String(req.body?.projectName || team?.projectName || ctx.profile.currentProject || '').trim();
    if (!summary || !projectName) {
      res.status(422).json({ ok: false, error: 'Project name and daily report summary are required.' });
      return;
    }
    const report: DailyProjectReport = {
      id: `rep-${Date.now()}`,
      date: today,
      teamId: team?.id || `solo-${ctx.rollNumber}`,
      teamName: team?.name || `${ctx.profile.name} (Solo)`,
      projectName,
      submittedByRoll: ctx.rollNumber,
      submittedByName: ctx.profile.name,
      summary,
      blockers,
      progressPercent,
      submittedAt: new Date().toISOString(),
    };
    const existingIdx = crewReportsStore.findIndex((r) => r.date === today && r.teamId === report.teamId);
    if (existingIdx >= 0) crewReportsStore[existingIdx] = report;
    else crewReportsStore.unshift(report);
    res.json({ ok: true, report, message: 'Daily project report submitted.' });
  });

  app.get('/api/rvit/cc/team-ops', requireAdmin, (_req, res) => {
    res.json({ ok: true, ...buildTeamOpsPayload() });
  });
  app.get('/api/rvit/cc/tasks', requireAdmin, (_req, res) => {
    res.json({ ok: true, tasks: crewTasksStore });
  });
  app.post('/api/rvit/cc/tasks', requireAdmin, (req, res) => {
    const b = req.body ?? {};
    const title = String(b.title || '').trim();
    if (!title) {
      res.status(422).json({ ok: false, error: 'Task title is required.' });
      return;
    }
    const nextId = crewTasksStore.reduce((mx, t) => Math.max(mx, Number(t.id) || 0), 100) + 1;
    const task: CrewTaskRecord = {
      id: nextId,
      task_code: `TSK-${nextId}`,
      title,
      description: String(b.description || '').trim(),
      track: String(b.track || 'Engineering').trim(),
      priority: (['low', 'medium', 'high', 'urgent'].includes(String(b.priority)) ? String(b.priority) : 'medium') as CrewTaskRecord['priority'],
      status: 'todo',
      due_date: String(b.dueDate || b.due_date || new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10)),
      project_name: String(b.projectName || b.project_name || 'RVITians Core').trim(),
      deliverable_url: '',
      deliverable_notes: '',
      comments: [],
    };
    crewTasksStore.unshift(task);
    res.json({ ok: true, task, tasks: crewTasksStore });
  });
  const ccChannelMessagesStore: Array<{
    id: string;
    channelId: string;
    author: string;
    role: string;
    body: string;
    timestamp: string;
  }> = [];

  app.patch('/api/rvit/cc/tasks/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const task = crewTasksStore.find((t) => t.id === id);
    if (!task) {
      res.status(404).json({ ok: false, error: 'Task not found.' });
      return;
    }
    const b = req.body ?? {};
    const allowedStatuses = ['todo', 'in_progress', 'submitted_for_review', 'approved', 'completed'] as const;
    const rawStatus = b.status === 'in_review' ? 'submitted_for_review' : b.status === 'done' ? 'completed' : String(b.status || '');
    if (allowedStatuses.includes(rawStatus as (typeof allowedStatuses)[number])) {
      task.status = rawStatus as CrewTaskRecord['status'];
    }
    if (b.priority) task.priority = String(b.priority) as CrewTaskRecord['priority'];
    if (b.title) task.title = String(b.title).trim();
    if (typeof b.comment === 'string' && b.comment.trim()) {
      task.comments.push({
        id: `c-${Date.now()}`,
        author: 'Admin Command Center',
        body: b.comment.trim(),
        created_at: new Date().toISOString(),
      });
    }
    res.json({ ok: true, task, tasks: crewTasksStore });
  });
  app.get('/api/rvit/cc/channels', requireAdmin, (_req, res) => {
    res.json({ ok: true, messages: ccChannelMessagesStore });
  });
  app.post('/api/rvit/cc/channels', requireAdmin, (req, res) => {
    const b = req.body ?? {};
    const channelId = String(b.channelId || '').trim();
    const body = String(b.body || '').trim();
    if (!channelId || !body) {
      res.status(422).json({ ok: false, error: 'Channel and message body are required.' });
      return;
    }
    const message = {
      id: `msg-${Date.now()}`,
      channelId,
      author: String(b.author || 'Vamsi Krishna Ravilla'),
      role: String(b.role || 'Admin Command Center'),
      body,
      timestamp: new Date().toISOString(),
    };
    ccChannelMessagesStore.push(message);
    res.json({ ok: true, message, messages: ccChannelMessagesStore });
  });
  app.get('/api/rvit/cc/team-members', requireAdmin, (_req, res) => {
    res.json({ ok: true, members: Array.from(crewProfiles.values()) });
  });
  app.post('/api/rvit/cc/team-members', requireAdmin, (req, res) => {
    const b = req.body ?? {};
    const name = String(b.name || '').trim();
    const roll = String(b.rollNumber || `RVIT-EXT-${Date.now().toString().slice(-4)}`).trim().toUpperCase();
    if (!name) {
      res.status(422).json({ ok: false, error: 'Member name is required.' });
      return;
    }
    const rec = {
      id: String(b.id || `tm-${roll}`),
      name,
      rollNumber: roll,
      role: String(b.role || 'Engineer'),
      department: (b.department || 'Engineering') as TeamMemberRecord['department'],
      email: String(b.email || ''),
      phone: String(b.phone || ''),
      year: (String(b.year || '3rd Year') as TeamMemberRecord['year']),
      branch: (String(b.branch || 'CSE') as TeamMemberRecord['branch']),
      githubUrl: String(b.githubUrl || ''),
      linkedinUrl: String(b.linkedinUrl || ''),
      location: String(b.location || 'Guntur, AP'),
      skills: Array.isArray(b.skills) ? b.skills : [],
      status: (b.status || 'available') as TeamMemberRecord['status'],
      currentProject: String(b.currentProject || ''),
      accessRole: (b.accessRole || 'member') as TeamMemberRecord['accessRole'],
      workMode: (b.workMode || 'team') as TeamMemberRecord['workMode'],
      bio: String(b.bio || ''),
      portfolioUrl: String(b.portfolioUrl || ''),
      availabilityStatus: 'available' as const,
    };
    crewProfiles.set(roll, rec);
    res.json({ ok: true, member: rec, members: Array.from(crewProfiles.values()) });
  });
  app.patch('/api/rvit/cc/team-members/:roll', requireAdmin, (req, res) => {
    const roll = decodeURIComponent(req.params.roll).toUpperCase();
    const existing = crewProfiles.get(roll);
    if (!existing) {
      res.status(404).json({ ok: false, error: 'Team member not found.' });
      return;
    }
    const b = req.body ?? {};
    const updated = {
      ...existing,
      ...(typeof b.name === 'string' && b.name.trim() ? { name: b.name.trim() } : {}),
      ...(typeof b.role === 'string' && b.role.trim() ? { role: b.role.trim() } : {}),
      ...(typeof b.department === 'string' ? { department: b.department as TeamMemberRecord['department'] } : {}),
      ...(typeof b.email === 'string' ? { email: b.email.trim() } : {}),
      ...(typeof b.phone === 'string' ? { phone: b.phone.trim() } : {}),
      ...(typeof b.location === 'string' ? { location: b.location.trim() } : {}),
      ...(typeof b.status === 'string' ? { status: b.status as TeamMemberRecord['status'] } : {}),
      ...(Array.isArray(b.skills) ? { skills: b.skills } : {}),
    };
    crewProfiles.set(roll, updated);
    res.json({ ok: true, member: updated, members: Array.from(crewProfiles.values()) });
  });
  app.get('/api/rvit/cc/announcements', requireAdmin, (_req, res) => {
    res.json({ ok: true, announcements: crewAnnouncementsStore });
  });
  app.post('/api/rvit/cc/announcements', requireAdmin, (req, res) => {
    const b = req.body ?? {};
    const title = String(b.title || '').trim();
    const body = String(b.body || '').trim();
    if (!title || !body) {
      res.status(422).json({ ok: false, error: 'Announcement title and message body are required.' });
      return;
    }
    const item = {
      id: `ann-${Date.now()}`,
      title,
      body,
      priority: String(b.priority || 'normal'),
      author: String(b.author || 'Admin Command Center'),
      created_at: new Date().toISOString(),
    };
    crewAnnouncementsStore.unshift(item);
    res.json({ ok: true, announcement: item, announcements: crewAnnouncementsStore });
  });
  app.patch('/api/rvit/cc/team-ops/role', requireAdmin, (req, res) => {
    const out = applyRoleAndWorkModePatch(req.body ?? {}, true);
    if (!out.ok) { res.status(out.status).json(out); return; }
    res.json({ ok: true, member: out.member, ...buildTeamOpsPayload() });
  });
  app.post('/api/rvit/cc/team-ops/teams', requireAdmin, (req, res) => {
    const out = upsertTeamGroup(req.body ?? {});
    if (!out.ok) { res.status(out.status).json(out); return; }
    res.json({ ok: true, team: out.team, ...buildTeamOpsPayload() });
  });
  app.patch('/api/rvit/cc/team-ops/allocate', requireAdmin, (req, res) => {
    const out = allocateTeamProject(req.body ?? {});
    if (!out.ok) { res.status(out.status).json(out); return; }
    res.json({ ok: true, team: out.team, ...buildTeamOpsPayload() });
  });
  app.delete('/api/rvit/cc/team-ops/teams/:id', requireAdmin, (req, res) => {
    const idx = crewTeamsStore.findIndex((t) => t.id === req.params.id);
    if (idx >= 0) crewTeamsStore.splice(idx, 1);
    res.json({ ok: true, ...buildTeamOpsPayload() });
  });

  app.get('/api/rvit/crew/team-ops', (req, res) => {
    if (!requireCrewViewer(req, res)) return;
    res.json({ ok: true, ...buildTeamOpsPayload() });
  });
  app.patch('/api/rvit/crew/team-ops/role', (req, res) => {
    const ctx = requireCrewManager(req, res);
    if (!ctx) return;
    const out = applyRoleAndWorkModePatch(req.body ?? {}, ctx.profile.accessRole === 'super_admin');
    if (!out.ok) { res.status(out.status).json(out); return; }
    res.json({ ok: true, member: out.member, ...buildTeamOpsPayload() });
  });
  app.post('/api/rvit/crew/team-ops/teams', (req, res) => {
    if (!requireCrewManager(req, res)) return;
    const out = upsertTeamGroup(req.body ?? {});
    if (!out.ok) { res.status(out.status).json(out); return; }
    res.json({ ok: true, team: out.team, ...buildTeamOpsPayload() });
  });
  app.patch('/api/rvit/crew/team-ops/allocate', (req, res) => {
    if (!requireCrewManager(req, res)) return;
    const out = allocateTeamProject(req.body ?? {});
    if (!out.ok) { res.status(out.status).json(out); return; }
    res.json({ ok: true, team: out.team, ...buildTeamOpsPayload() });
  });
  app.delete('/api/rvit/crew/team-ops/teams/:id', (req, res) => {
    if (!requireCrewManager(req, res)) return;
    const idx = crewTeamsStore.findIndex((t) => t.id === req.params.id);
    if (idx >= 0) crewTeamsStore.splice(idx, 1);
    res.json({ ok: true, ...buildTeamOpsPayload() });
  });

  app.get('/api/rvit/crew/recruitment', (req, res) => {
    if (!requireCrewViewer(req, res)) return;
    res.json({
      ok: true,
      careers: ccStore.listCareers(),
      positions: ccStore.listPositions(),
    });
  });

  app.patch('/api/rvit/crew/careers/:ref', async (req, res) => {
    const ctx = requireCrewManager(req, res);
    if (!ctx) return;
    const updated = await ccStore.updateCareer(req.params.ref, req.body ?? {});
    if (!updated) {
      res.status(404).json({ ok: false, error: 'Career application not found.' });
      return;
    }
    res.json({ ok: true, career: updated });
  });

  if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (!process.env.VERCEL) {
    const distDir = path.join(ROOT_DIR, 'frontend', 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}

export function getApp(): Promise<express.Express> {
  if (!appPromise) {
    appPromise = createApp().catch((err) => {
      appPromise = null;
      throw err;
    });
  }
  return appPromise;
}

if (!process.env.VERCEL) {
  getApp()
    .then((app) => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`Server listening on http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}
