import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { runScopingTurn } from './src/server/rvitAiEngine.ts';
import { CommandCenterStore } from './src/server/rvitCommandCenterStore.ts';
import { ProjectRequestRepository } from './src/server/rvitRepository.ts';
import type { ChatTurnMessage, TriageAction } from './src/types/rvitians.ts';
import { escapeCsvCell, type OverviewRange } from './src/utils/commandCenterLogic.ts';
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
} from './src/utils/rvitiansLogic.ts';

const PORT = 3000;
const ROOT_DIR = process.cwd();
const STORAGE_DIR = path.join(ROOT_DIR, 'storage');
const INQUIRIES_FILE = path.join(STORAGE_DIR, 'inquiries.json');
const CAREERS_FILE = path.join(STORAGE_DIR, 'careers.json');

const repository = new ProjectRequestRepository(STORAGE_DIR);
const ccStore = new CommandCenterStore(repository, STORAGE_DIR);

const chatRateLimiter = new SlidingWindowRateLimiter(60_000, 45);
const submitRateLimiter = new SlidingWindowRateLimiter(60_000, 30);
const loginRateLimiter = new SlidingWindowRateLimiter(60_000, 20);

interface AdminSession {
  tokenHash: string;
  mode: 'password' | 'preview';
  expiresAt: number;
}

const adminSessions = new Map<string, AdminSession>();
const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const ADMIN_COOKIE_NAME = 'rvit_admin_session';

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

function verifyAdminSession(req: Request): AdminSession | null {
  const rawToken = extractAdminToken(req);
  if (!rawToken) return null;
  const tokenHash = hashSecret(rawToken);
  const session = adminSessions.get(tokenHash);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    adminSessions.delete(tokenHash);
    return null;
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

async function startServer() {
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

  const DEFAULT_ADMIN_PASSPHRASE = 'RVITians@Admin2026';

  // --- Admin Console Authentication Endpoints ---
  app.get('/api/rvit/admin/verify', (req, res) => {
    const previewAllowed = process.env.NODE_ENV !== 'production';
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
    const body = req.body ?? {};
    const providedPassword = typeof body.password === 'string' ? body.password.trim() : '';
    const previewSession = Boolean(body.previewSession);

    const matchesDefault =
      !ccStore.hasCustomPassphrase() &&
      Boolean(providedPassword) &&
      timingSafeCompareStrings(providedPassword, DEFAULT_ADMIN_PASSPHRASE);
    const matchesCustom =
      Boolean(providedPassword) && ccStore.verifyCustomPassphrase(providedPassword);
    const matchesEnv =
      Boolean(providedPassword) && Boolean(envPassword) && timingSafeCompareStrings(providedPassword, envPassword);

    let mode: 'password' | 'preview' | null = null;
    if (matchesDefault || matchesCustom || matchesEnv) {
      mode = 'password';
    } else if (process.env.NODE_ENV !== 'production' && previewSession) {
      mode = 'preview';
    } else {
      void ccStore.recordAudit('Unknown', 'guest', 'LOGIN_FAILED', 'auth', 'ADMIN', 'Failed admin passphrase attempt', getClientIp(req));
      res.status(401).json({ ok: false, error: 'Invalid administrator credentials.' });
      return;
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashSecret(rawToken);
    adminSessions.set(tokenHash, {
      tokenHash,
      mode,
      expiresAt: Date.now() + ADMIN_SESSION_TTL_MS,
    });

    void ccStore.recordAudit('Admin', 'super_admin', 'LOGIN_SUCCESS', 'auth', 'ADMIN', `Authenticated via ${mode} mode`, getClientIp(req));

    res.setHeader(
      'Set-Cookie',
      `${ADMIN_COOKIE_NAME}=${encodeURIComponent(rawToken)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${Math.floor(ADMIN_SESSION_TTL_MS / 1000)}`,
    );
    res.json({ ok: true, authenticated: true, mode, token: rawToken });
  });

  app.post('/api/rvit/admin/logout', (req, res) => {
    const rawToken = extractAdminToken(req);
    if (rawToken) {
      adminSessions.delete(hashSecret(rawToken));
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
    const outcome = await ccStore.changeAdminPassphrase(String(body.newPassphrase || ''));
    if (!outcome.ok) {
      res.status(422).json({ ok: false, error: outcome.error });
      return;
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

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
