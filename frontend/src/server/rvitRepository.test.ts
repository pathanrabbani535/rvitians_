import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EMPTY_PROJECT_DRAFT } from '../utils/rvitiansLogic.ts';
import { ProjectRequestRepository } from './rvitRepository.ts';

function createTempRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rvit-repo-test-'));
  return {
    dir,
    repo: new ProjectRequestRepository(dir),
    cleanup: () => fs.rmSync(dir, { recursive: true, force: true }),
  };
}

test('ProjectRequestRepository submits request, suppresses duplicate hash, and enforces timing-safe client token access', async () => {
  const { repo, cleanup } = createTempRepo();
  try {
    const draft = {
      ...EMPTY_PROJECT_DRAFT,
      clientName: 'Priya Sharma',
      organization: 'Apex <Logistics>',
      email: 'priya@apexlogistics.io',
      phone: '+91 98480 12345',
      projectGoal: 'Build <script>alert(1)</script> offline mobile field inspection and ERP billing automation.',
      recommendedService: 'Mobile Application Development',
      recommendedPlatform: 'RVITians LaunchPad',
      features: ['Offline-first sync', 'Document OCR & extraction'],
      timeline: '12 weeks',
    };

    const first = await repo.submitProjectRequest(draft, new Date('2026-11-14T00:00:00Z'));
    assert.equal(first.ok, true);
    if (!first.ok) return;

    assert.equal(first.record.referenceId, 'RVIT-2026-00001');
    assert.equal('sessionTokenHash' in first.record, false);
    assert.ok(first.sessionToken.length >= 32);

    // Duplicate payload rejected with 409
    const duplicate = await repo.submitProjectRequest(draft, new Date('2026-11-14T01:00:00Z'));
    assert.equal(duplicate.ok, false);
    if (duplicate.ok) return;
    assert.equal(duplicate.statusCode, 409);
    assert.equal(duplicate.existingReferenceId, 'RVIT-2026-00001');

    // Wrong token rejected
    const forbidden = repo.getClientRequest('RVIT-2026-00001', 'wrong-token');
    assert.equal(forbidden.ok, false);
    if (!forbidden.ok) assert.equal(forbidden.statusCode, 403);

    // Valid token succeeds
    const valid = repo.getClientRequest('RVIT-2026-00001', first.sessionToken);
    assert.equal(valid.ok, true);

    // Conceptual brief escapes HTML safely
    const brief = repo.compileConceptualBrief('RVIT-2026-00001');
    assert.ok(brief);
    assert.equal(brief.executiveSummaryHtml.includes('<script>'), false);
    assert.equal(brief.executiveSummaryHtml.includes('&lt;script&gt;'), true);
    assert.equal(brief.executiveSummaryHtml.includes('Apex &lt;Logistics&gt;'), true);
  } finally {
    cleanup();
  }
});

test('ProjectRequestRepository manages triage transitions and bidirectional messaging', async () => {
  const { repo, cleanup } = createTempRepo();
  try {
    const created = await repo.submitProjectRequest({
      ...EMPTY_PROJECT_DRAFT,
      clientName: 'Vikram Menon',
      email: 'vikram@fincore.example',
      projectGoal: 'Modernize multi-branch procurement ledger on AWS with SSO.',
    });
    assert.equal(created.ok, true);
    if (!created.ok) return;

    const refId = created.record.referenceId;

    const asked = await repo.applyTriageAction({
      referenceId: refId,
      action: 'ASK_QUESTIONS',
      note: 'Please confirm your SAML IdP provider.',
      developerName: 'Lead Architect',
    });
    assert.equal(asked.ok, true);
    if (!asked.ok) return;
    assert.equal(asked.record.status, 'questions_sent');
    assert.equal(asked.record.messages.length, 2);

    const clientReply = await repo.appendThreadMessage({
      referenceId: refId,
      sender: 'client',
      content: 'We use Okta SAML 2.0 across 4 branches.',
      sessionToken: created.sessionToken,
    });
    assert.equal(clientReply.ok, true);
    if (!clientReply.ok) return;
    assert.equal(clientReply.record.status, 'reviewing');
    assert.equal(clientReply.record.messages.length, 3);

    const accepted = await repo.applyTriageAction({
      referenceId: refId,
      action: 'ACCEPT',
      note: 'Discovery sprint scheduled.',
    });
    assert.equal(accepted.ok, true);
    if (!accepted.ok) return;
    assert.equal(accepted.record.status, 'accepted');
    assert.equal(repo.listDeveloperRequests().length, 1);
  } finally {
    cleanup();
  }
});

test('ProjectRequestRepository persists customized social links and rejects invalid URLs', async () => {
  const { repo, cleanup } = createTempRepo();
  try {
    const initial = repo.getSocialLinks();
    assert.equal(initial.length, 6);
    assert.equal(initial.every((s) => s.enabled), true);

    const badSave = await repo.saveSocialLinks(
      initial.map((item) => (item.id === 'github' ? { ...item, url: 'not-a-url', enabled: true } : item)),
    );
    assert.equal(badSave.ok, false);
    if (!badSave.ok) {
      assert.equal(badSave.statusCode, 422);
      assert.ok(badSave.errors?.github);
    }

    const updatedInput = initial.map((item) => {
      if (item.id === 'youtube') return { ...item, enabled: false };
      if (item.id === 'linkedin') return { ...item, url: 'https://linkedin.com/company/rvitians-tech' };
      return item;
    });

    const saved = await repo.saveSocialLinks(updatedInput);
    assert.equal(saved.ok, true);

    const reloaded = repo.getSocialLinks();
    assert.equal(reloaded.find((s) => s.id === 'youtube')?.enabled, false);
    assert.equal(
      reloaded.find((s) => s.id === 'linkedin')?.url,
      'https://linkedin.com/company/rvitians-tech',
    );
  } finally {
    cleanup();
  }
});

test('ProjectRequestRepository stores Talksy AI source & summary and returns structured failure on invalid input', async () => {
  const { repo, cleanup } = createTempRepo();
  try {
    const failed = await repo.submitProjectRequest({
      clientName: '',
      email: 'invalid-email',
      projectGoal: 'short',
    });
    assert.equal(failed.ok, false);
    if (!failed.ok) {
      assert.equal(failed.statusCode, 422);
      assert.ok(failed.errors?.clientName);
    }

    const ok = await repo.submitProjectRequest({
      clientName: 'Karthik Reddy',
      organization: 'Personal Project',
      email: 'karthik@example.com',
      projectType: 'E-Commerce & Digital Storefront',
      recommendedService: 'Website Development',
      projectGoal: 'Online clothing store with cart, payments, inventory, and order tracking.',
      features: ['Online payments & billing', 'Inventory & ERP management'],
    });
    assert.equal(ok.ok, true);
    if (ok.ok) {
      assert.equal(ok.record.source, 'Talksy AI');
      assert.match(ok.record.conversationSummary || '', /Online clothing store/);
      const adminList = repo.listDeveloperRequests();
      assert.equal(adminList.some((r) => r.referenceId === ok.record.referenceId && r.source === 'Talksy AI'), true);
    }
  } finally {
    cleanup();
  }
});

