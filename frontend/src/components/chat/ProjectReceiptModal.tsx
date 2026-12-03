import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Copy,
  FileDown,
  Files,
  Minus,
  Plus,
  Printer,
  Sparkles,
  X,
} from 'lucide-react';
import type { ProjectRequestRecord } from '../../types/rvitians';
import { escapeHtml } from '../../utils/rvitiansLogic';

interface ProjectReceiptModalProps {
  open: boolean;
  record: ProjectRequestRecord | null;
  sessionToken: string;
  onClose: () => void;
  onTrackOnline: () => void;
}

export function buildPrintableReceiptHtml(record: ProjectRequestRecord, sessionToken: string, copies: number): string {
  const { draft, referenceId, createdAt } = record;
  const formattedDate = new Date(createdAt).toLocaleString();
  const reqRows =
    draft.features.length > 0
      ? draft.features
          .map(
            (feat, idx) =>
              `<tr><td>${idx + 1}</td><td>${escapeHtml(feat)}</td><td style="text-align:right"><span class="pill">Included</span></td></tr>`,
          )
          .join('')
      : `<tr><td>1</td><td>Project specifications captured in primary objective</td><td style="text-align:right"><span class="pill">Required</span></td></tr>`;

  const attachmentsStr =
    draft.attachments && draft.attachments.length > 0
      ? draft.attachments.map((a) => `${escapeHtml(a.name)} (${escapeHtml(a.sizeLabel)})`).join(', ')
      : 'None';

  const sheetMarkup = `
    <article class="sheet">
      <header class="doc-header">
        <div>
          <div class="brand-row"><span class="badge">Talksy AI</span> <strong>RVITIANS</strong></div>
          <p class="sub">College Engineering Platform &bull; Enterprise SaaS Solutions</p>
          <p class="sub">Dedicated Engineering Pods &bull; Agile Delivery &bull; Intake Desk</p>
        </div>
        <div class="meta-col">
          <div class="official-pill">OFFICIAL INTAKE RECEIPT</div>
          <h1>PROJECT REQUEST RECEIPT</h1>
          <div>Request No: <strong class="mono">${escapeHtml(referenceId)}</strong></div>
        </div>
      </header>
      <div class="divider"></div>
      <section class="two-col">
        <div class="panel">
          <div class="panel-hdr">CLIENT DETAILS</div>
          <table>
            <tr><td class="k">Client Name:</td><td>${escapeHtml(draft.clientName || 'Not provided')}</td></tr>
            <tr><td class="k">Email:</td><td>${escapeHtml(draft.email || 'Not provided')}</td></tr>
            <tr><td class="k">Phone:</td><td>${escapeHtml(draft.phone || 'Not provided')}</td></tr>
            <tr><td class="k">Organization:</td><td>${escapeHtml(draft.organization || 'Not provided')}</td></tr>
          </table>
        </div>
        <div class="panel">
          <div class="panel-hdr">REQUEST DETAILS</div>
          <table>
            <tr><td class="k">Request ID:</td><td><strong class="mono">${escapeHtml(referenceId)}</strong></td></tr>
            <tr><td class="k">Date &amp; Time:</td><td>${escapeHtml(formattedDate)}</td></tr>
            <tr><td class="k">Intake Status:</td><td><span class="status">SUBMITTED</span></td></tr>
            <tr><td class="k">Channel:</td><td>Talksy AI Assistant &bull; Web Intake</td></tr>
          </table>
        </div>
      </section>
      <section class="sec">
        <div class="sec-hdr">PROJECT DETAILS</div>
        <table>
          <tr><td class="k">Project Title:</td><td>${escapeHtml(draft.projectTitle || draft.recommendedPlatform)}</td></tr>
          <tr><td class="k">Project Type:</td><td>${escapeHtml(draft.projectType || draft.recommendedService)}</td></tr>
          <tr><td class="k">Project Goal:</td><td>${escapeHtml(draft.projectGoal)}</td></tr>
          <tr><td class="k">Platform &amp; Deploy:</td><td>${escapeHtml(draft.recommendedPlatform)} &bull; ${escapeHtml(draft.deploymentPreference)}</td></tr>
          <tr><td class="k">Launch Timeline:</td><td>${escapeHtml(draft.timeline || 'Determined during engineering pod scoping')}</td></tr>
          <tr><td class="k">Budget Horizon:</td><td>${escapeHtml(draft.budgetRange || 'Scoped by milestone phase')}</td></tr>
        </table>
      </section>
      <section class="sec">
        <div class="sec-hdr">REQUIREMENTS SPECIFICATIONS</div>
        <table>
          <thead><tr><th style="width:10%">SL</th><th style="width:68%">REQUIREMENT</th><th style="width:22%;text-align:right">DETAILS</th></tr></thead>
          <tbody>${reqRows}</tbody>
        </table>
      </section>
      <section class="sec">
        <div class="sec-hdr">ADDITIONAL INFORMATION</div>
        <table>
          <tr><td class="k">Additional Notes:</td><td>${escapeHtml(draft.additionalRequirements || 'None specified')}</td></tr>
          <tr><td class="k">Attachments:</td><td>${attachmentsStr}</td></tr>
          <tr><td class="k">Tracking Token:</td><td class="mono">${escapeHtml(sessionToken)}</td></tr>
        </table>
      </section>
      <footer class="doc-footer">
        <p><strong>Thank you for contacting the RVITian developer team.</strong> Our team will get in contact with you within a few minutes. Please retain Tracking ID <strong class="mono">${escapeHtml(referenceId)}</strong> and your tracking token to track your live project status anytime.</p>
        <div class="sigs">
          <div><div class="line"></div><span>CLIENT ACKNOWLEDGMENT</span></div>
          <div><div class="line verified">RVIT INTAKE &bull; VERIFIED</div><span>RVIT Engineering Platform Pod Lead</span></div>
        </div>
      </footer>
    </article>`;

  const sheets = Array.from({ length: Math.max(1, Math.min(10, copies)) }, () => sheetMarkup).join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>RVIT Project Request Receipt - ${escapeHtml(referenceId)}</title>
<style>
  body { font-family: system-ui, -apple-system, Segoe UI, sans-serif; color: #0f172a; margin: 24px; background: #f8fafc; }
  .sheet { max-width: 820px; margin: 0 auto 24px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 10px; padding: 28px; page-break-after: always; }
  .sheet:last-child { page-break-after: auto; }
  .doc-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
  .brand-row { display: flex; align-items: center; gap: 8px; font-size: 18px; }
  .badge { background: #0f172a; color: #ffffff; font-size: 11px; font-weight: 700; padding: 3px 9px; border-radius: 999px; }
  .sub { margin: 4px 0 0; font-size: 12px; color: #475569; }
  .meta-col { text-align: right; }
  .official-pill { font-size: 10px; font-weight: 700; letter-spacing: 0.08em; color: #1d4ed8; }
  .meta-col h1 { margin: 4px 0; font-size: 17px; }
  .divider { height: 2px; background: #0f172a; margin: 16px 0; }
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
  .panel, .sec { border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 14px; overflow: hidden; }
  .panel-hdr, .sec-hdr { background: #f1f5f9; padding: 7px 12px; font-size: 11px; font-weight: 700; letter-spacing: 0.06em; color: #334155; }
  table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
  td, th { padding: 7px 12px; border-top: 1px solid #f1f5f9; text-align: left; vertical-align: top; }
  th { font-size: 11px; color: #475569; background: #f8fafc; }
  .k { width: 140px; color: #475569; font-weight: 600; }
  .mono { font-family: ui-monospace, monospace; }
  .status, .pill { display: inline-block; padding: 2px 8px; border-radius: 6px; font-size: 11px; font-weight: 700; background: #dcfce7; color: #166534; }
  .doc-footer { margin-top: 18px; font-size: 12px; color: #334155; }
  .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 36px; margin-top: 28px; text-align: center; font-size: 11px; font-weight: 600; color: #475569; }
  .line { border-bottom: 1px solid #94a3b8; height: 24px; margin-bottom: 6px; }
  .verified { color: #1d4ed8; font-weight: 700; font-size: 11px; }
  @media print { body { margin: 0; background: #ffffff; } .sheet { border: none; margin: 0; } }
</style>
</head>
<body>${sheets}</body>
</html>`;
}

/** Triggers an immediate browser download of the official HTML receipt. */
export function downloadReceiptHtml(record: ProjectRequestRecord, sessionToken: string, copies = 1): void {
  const htmlContent = buildPrintableReceiptHtml(record, sessionToken, copies);
  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `RVIT-Receipt-${record.referenceId}.html`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ProjectReceiptModal({
  open,
  record,
  sessionToken,
  onClose,
  onTrackOnline,
}: ProjectReceiptModalProps) {
  const [copies, setCopies] = useState(1);
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    const onAfterPrint = () => {
      document.body.classList.remove('printing-receipt');
    };
    window.addEventListener('afterprint', onAfterPrint);
    return () => {
      window.removeEventListener('afterprint', onAfterPrint);
      document.body.classList.remove('printing-receipt');
    };
  }, []);

  if (!open || !record) return null;

  const { draft, referenceId, createdAt } = record;
  const copyIndices = Array.from({ length: copies }, (_, i) => i + 1);

  async function copyRequestId() {
    try {
      await navigator.clipboard.writeText(referenceId);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 2000);
    } catch {
      setCopiedId(false);
    }
  }

  function handlePrint() {
    document.body.classList.add('printing-receipt');
    window.print();
    window.setTimeout(() => document.body.classList.remove('printing-receipt'), 1500);
  }

  function handleDownloadHtml() {
    if (!record) return;
    downloadReceiptHtml(record, sessionToken, copies);
  }

  return (
    <div
      className="rvit-receipt-modal-shell fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm overflow-y-auto p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receiptDocHeading"
    >
      <div className="max-w-4xl mx-auto space-y-4">
        {/* Top Action Bar */}
        <div className="no-print sticky top-2 z-20 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg">
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                SUBMITTED
              </span>
              <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
                Tracking ID: <strong className="font-mono text-blue-700 dark:text-sky-300">{referenceId}</strong>
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Use this Tracking ID to track your live project status anytime. Our team will get in contact with you within a few minutes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1 text-xs">
              <Files className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              <span className="font-semibold text-slate-600 dark:text-slate-300">Copies:</span>
              <button
                type="button"
                aria-label="Decrease receipt copies"
                onClick={() => setCopies((c) => Math.max(1, c - 1))}
                className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <Minus className="w-3 h-3" aria-hidden="true" />
              </button>
              <span className="font-mono font-bold w-4 text-center tabular-nums text-slate-900 dark:text-white" data-testid="receipt-copies-count">
                {copies}
              </span>
              <button
                type="button"
                aria-label="Increase receipt copies"
                onClick={() => setCopies((c) => Math.min(10, c + 1))}
                className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <Plus className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold transition-colors"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Print Receipt</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadHtml}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-600 text-blue-700 dark:text-blue-400 text-xs font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download (.HTML)</span>
            </button>

            <button
              type="button"
              onClick={() => void copyRequestId()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {copiedId ? (
                <>
                  <ClipboardCheck className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Copied ID</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy ID</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onTrackOnline}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold hover:bg-slate-800"
            >
              <span>Track Live Status</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt modal"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Printable Document Sheets */}
        <div className="rvit-print-sheets space-y-6">
          {copyIndices.map((copyNum) => (
            <article
              key={copyNum}
              className="rvit-receipt-sheet rounded-2xl border border-slate-200 bg-white text-slate-900 p-6 sm:p-9 shadow-xl space-y-5"
            >
              <header className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b-2 border-slate-900">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 text-white text-xs font-bold px-2.5 py-0.5">
                      <Sparkles className="w-3 h-3 text-sky-400" aria-hidden="true" />
                      <span>Talksy AI</span>
                    </span>
                    <span className="font-display font-extrabold text-lg tracking-tight text-slate-900">
                      RVITIANS
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    College Engineering Platform &bull; Enterprise SaaS Solutions
                  </p>
                  <p className="text-xs text-slate-500">
                    Dedicated Engineering Pods &bull; Agile Delivery &bull; Intake Desk
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-blue-700">
                    OFFICIAL INTAKE RECEIPT {copies > 1 ? `(COPY ${copyNum} OF ${copies})` : ''}
                  </p>
                  <h2 id={copyNum === 1 ? 'receiptDocHeading' : undefined} className="text-lg font-extrabold text-slate-900 mt-0.5">
                    PROJECT REQUEST RECEIPT
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Request No:{' '}
                    <strong className="font-mono text-slate-900 tabular-nums">{referenceId}</strong>
                  </p>
                </div>
              </header>

              {/* Client Details & Request Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="bg-slate-100 px-3.5 py-2 text-[11px] font-bold tracking-wider uppercase text-slate-700">
                    CLIENT DETAILS
                  </div>
                  <dl className="divide-y divide-slate-100 text-xs">
                    <div className="px-3.5 py-2 flex justify-between gap-3">
                      <dt className="font-semibold text-slate-500">Client Name:</dt>
                      <dd className="font-semibold text-slate-900 text-right">{draft.clientName || 'Not provided'}</dd>
                    </div>
                    <div className="px-3.5 py-2 flex justify-between gap-3">
                      <dt className="font-semibold text-slate-500">Email:</dt>
                      <dd className="text-slate-800 text-right break-all">{draft.email || 'Not provided'}</dd>
                    </div>
                    <div className="px-3.5 py-2 flex justify-between gap-3">
                      <dt className="font-semibold text-slate-500">Phone:</dt>
                      <dd className="text-slate-800 text-right tabular-nums">{draft.phone || 'Not provided'}</dd>
                    </div>
                    <div className="px-3.5 py-2 flex justify-between gap-3">
                      <dt className="font-semibold text-slate-500">Organization:</dt>
                      <dd className="text-slate-800 text-right">{draft.organization || 'Not provided'}</dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="bg-slate-100 px-3.5 py-2 text-[11px] font-bold tracking-wider uppercase text-slate-700">
                    REQUEST DETAILS
                  </div>
                  <dl className="divide-y divide-slate-100 text-xs">
                    <div className="px-3.5 py-2 flex justify-between gap-3">
                      <dt className="font-semibold text-slate-500">Request ID:</dt>
                      <dd className="font-mono font-bold text-slate-900 tabular-nums">{referenceId}</dd>
                    </div>
                    <div className="px-3.5 py-2 flex justify-between gap-3">
                      <dt className="font-semibold text-slate-500">Date &amp; Time:</dt>
                      <dd className="text-slate-800 text-right tabular-nums">
                        {new Date(createdAt).toLocaleString()}
                      </dd>
                    </div>
                    <div className="px-3.5 py-2 flex justify-between gap-3 items-center">
                      <dt className="font-semibold text-slate-500">Intake Status:</dt>
                      <dd>
                        <span className="inline-block rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          SUBMITTED
                        </span>
                      </dd>
                    </div>
                    <div className="px-3.5 py-2 flex justify-between gap-3">
                      <dt className="font-semibold text-slate-500">Channel:</dt>
                      <dd className="text-slate-800 text-right">Talksy AI Assistant &bull; Web Intake</dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* Project Details */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="bg-slate-100 px-3.5 py-2 text-[11px] font-bold tracking-wider uppercase text-slate-700">
                  PROJECT DETAILS
                </div>
                <dl className="divide-y divide-slate-100 text-xs">
                  <div className="px-3.5 py-2 grid grid-cols-[140px_1fr] gap-3">
                    <dt className="font-semibold text-slate-500">Project Title:</dt>
                    <dd className="font-semibold text-slate-900">{draft.projectTitle || draft.recommendedPlatform}</dd>
                  </div>
                  <div className="px-3.5 py-2 grid grid-cols-[140px_1fr] gap-3">
                    <dt className="font-semibold text-slate-500">Project Type:</dt>
                    <dd className="text-slate-800">{draft.projectType || draft.recommendedService}</dd>
                  </div>
                  <div className="px-3.5 py-2 grid grid-cols-[140px_1fr] gap-3">
                    <dt className="font-semibold text-slate-500">Project Goal:</dt>
                    <dd className="text-slate-800 leading-relaxed">{draft.projectGoal}</dd>
                  </div>
                  <div className="px-3.5 py-2 grid grid-cols-[140px_1fr] gap-3">
                    <dt className="font-semibold text-slate-500">Platform &amp; Deploy:</dt>
                    <dd className="text-slate-800">
                      {draft.recommendedPlatform} &bull; {draft.deploymentPreference}
                    </dd>
                  </div>
                  <div className="px-3.5 py-2 grid grid-cols-[140px_1fr] gap-3">
                    <dt className="font-semibold text-slate-500">Launch Timeline:</dt>
                    <dd className="text-slate-800">{draft.timeline || 'Determined during engineering pod scoping'}</dd>
                  </div>
                </dl>
              </div>

              {/* Requirements Table */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="bg-slate-100 px-3.5 py-2 text-[11px] font-bold tracking-wider uppercase text-slate-700">
                  REQUIREMENTS SPECIFICATIONS
                </div>
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3.5 text-left w-12">SL</th>
                      <th className="py-2 px-3.5 text-left">REQUIREMENT</th>
                      <th className="py-2 px-3.5 text-right w-28">DETAILS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {draft.features.length > 0 ? (
                      draft.features.map((feat, idx) => (
                        <tr key={feat}>
                          <td className="py-2 px-3.5 font-mono text-slate-500">{idx + 1}</td>
                          <td className="py-2 px-3.5 text-slate-900">{feat}</td>
                          <td className="py-2 px-3.5 text-right">
                            <span className="inline-block rounded bg-blue-50 text-blue-800 px-2 py-0.5 font-semibold text-[10px]">
                              Included
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="py-2 px-3.5 font-mono text-slate-500">1</td>
                        <td className="py-2 px-3.5 text-slate-900">
                          Project specifications captured in scope goal
                        </td>
                        <td className="py-2 px-3.5 text-right">
                          <span className="inline-block rounded bg-blue-50 text-blue-800 px-2 py-0.5 font-semibold text-[10px]">
                            Required
                          </span>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Additional Notes & Tracking Token */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="bg-slate-100 px-3.5 py-2 text-[11px] font-bold tracking-wider uppercase text-slate-700">
                  ADDITIONAL INFORMATION &amp; TRACKING CREDENTIALS
                </div>
                <dl className="divide-y divide-slate-100 text-xs">
                  <div className="px-3.5 py-2 grid grid-cols-[140px_1fr] gap-3">
                    <dt className="font-semibold text-slate-500">Additional Notes:</dt>
                    <dd className="text-slate-800">{draft.additionalRequirements || 'None specified'}</dd>
                  </div>
                  <div className="px-3.5 py-2 grid grid-cols-[140px_1fr] gap-3">
                    <dt className="font-semibold text-slate-500">Attachments:</dt>
                    <dd className="text-slate-800">
                      {draft.attachments.length > 0
                        ? draft.attachments.map((a) => `${a.name} (${a.sizeLabel})`).join(', ')
                        : 'None'}
                    </dd>
                  </div>
                  <div className="px-3.5 py-2 grid grid-cols-[140px_1fr] gap-3">
                    <dt className="font-semibold text-slate-500">Tracking Token:</dt>
                    <dd className="font-mono text-slate-900 break-all">{sessionToken}</dd>
                  </div>
                </dl>
              </div>

              {/* Status Highlight Callout */}
              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold text-slate-600">Request Status: </span>
                  <strong className="text-xs font-extrabold text-emerald-700">SUBMITTED</strong>
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    OFFICIAL REQUEST IDENTIFIER
                  </div>
                  <div className="font-mono text-base font-extrabold text-blue-800 tabular-nums">
                    {referenceId}
                  </div>
                </div>
              </div>

              {/* Signatures Footer */}
              <footer className="pt-3 border-t border-slate-200 space-y-5 text-xs text-slate-600">
                <div>
                  <p className="font-bold text-slate-900">
                    Thank you for contacting the RVITian developer team.
                  </p>
                  <p className="mt-1">
                    Your project request has been logged into the RVITian project allocation queue. Keep Request ID{' '}
                    <strong className="font-mono text-slate-900">{referenceId}</strong> for live status tracking and follow-up messages.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-8 pt-4 text-center text-[11px] font-semibold text-slate-500">
                  <div>
                    <div className="h-6 border-b border-slate-300 mb-1.5" />
                    <span>CLIENT ACKNOWLEDGMENT</span>
                  </div>
                  <div>
                    <div className="h-6 border-b border-slate-300 mb-1.5 flex items-end justify-center pb-1">
                      <span className="font-mono text-[10px] font-bold text-blue-700">
                        RVIT INTAKE &bull; VERIFIED
                      </span>
                    </div>
                    <span>RVIT Engineering Platform Pod Lead</span>
                  </div>
                </div>
              </footer>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
