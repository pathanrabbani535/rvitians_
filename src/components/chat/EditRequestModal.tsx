import { useState } from 'react';
import { AlertCircle, ArrowLeft, Check, Paperclip, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { ScopedProjectDraft } from '../../types/rvitians';
import { computeDraftAmbiguities } from '../../utils/rvitiansLogic';
import { PRODUCT_DOMAINS, SERVICES_DETAILED } from '../../data/siteData';

export const PROJECT_TYPE_OPTIONS = [
  'Restaurant & Hospitality Web Portal',
  'Enterprise SaaS Architecture',
  'E-Commerce & Digital Storefront',
  'Cloud Modernization & Infrastructure',
  'AI & Intelligent Automation Solution',
  'Mobile Application (iOS / Android)',
  'Custom Web Application',
] as const;

interface EditRequestModalProps {
  open: boolean;
  draft: ScopedProjectDraft;
  onClose: () => void;
  onSave: (updated: ScopedProjectDraft) => void;
  onReturnToChat: (updated: ScopedProjectDraft) => void;
  onTriggerFileAttach: () => void;
}

export function EditRequestModal({
  open,
  draft,
  onClose,
  onSave,
  onReturnToChat,
  onTriggerFileAttach,
}: EditRequestModalProps) {
  const [localDraft, setLocalDraft] = useState<ScopedProjectDraft>(draft);
  const [newReq, setNewReq] = useState('');

  if (!open) return null;

  const ambiguities = computeDraftAmbiguities(localDraft);

  function addRequirement() {
    const clean = newReq.trim();
    if (!clean) return;
    if (!localDraft.features.some((f) => f.toLowerCase() === clean.toLowerCase())) {
      setLocalDraft((prev) => ({ ...prev, features: [...prev.features, clean] }));
    }
    setNewReq('');
  }

  function removeRequirement(item: string) {
    setLocalDraft((prev) => ({
      ...prev,
      features: prev.features.filter((f) => f !== item),
    }));
  }

  function removeAttachment(name: string) {
    setLocalDraft((prev) => ({
      ...prev,
      attachments: prev.attachments.filter((a) => a.name !== name),
    }));
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editModalTitle"
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1120] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 bg-slate-50 dark:bg-slate-900/70">
          <h2 id="editModalTitle" className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Pencil className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span>Edit &amp; Review Project Request</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit request modal"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {ambiguities.length > 0 && (
            <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-bold">Quality Review Notice:</p>
                <p className="mt-0.5">{ambiguities.join(' · ')}</p>
              </div>
            </div>
          )}

          {/* Client Contact Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="editClientName" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Client Name <span className="text-red-500">*</span>
              </label>
              <input
                id="editClientName"
                type="text"
                value={localDraft.clientName}
                onChange={(e) => setLocalDraft({ ...localDraft, clientName: e.target.value })}
                placeholder="e.g. Rahul Kumar"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="editEmail" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Email Address
              </label>
              <input
                id="editEmail"
                type="email"
                value={localDraft.email}
                onChange={(e) => setLocalDraft({ ...localDraft, email: e.target.value })}
                placeholder="e.g. rahul@example.com"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="editPhone" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Phone Number
              </label>
              <input
                id="editPhone"
                type="tel"
                value={localDraft.phone}
                onChange={(e) => setLocalDraft({ ...localDraft, phone: e.target.value })}
                placeholder="e.g. +91 98480 12345"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="editOrganization" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Organization / Brand
              </label>
              <input
                id="editOrganization"
                type="text"
                value={localDraft.organization}
                onChange={(e) => setLocalDraft({ ...localDraft, organization: e.target.value })}
                placeholder="e.g. Bella Italia Bistro"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <p className="sm:col-span-2 text-[11px] text-slate-500 dark:text-slate-400">
              At least one contact method (Email or Phone) is required for team follow-up.
            </p>
          </div>

          {/* Project Title & Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="editProject" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Project Name <span className="text-[11px] font-normal text-slate-400">(Optional)</span>
              </label>
              <input
                id="editProject"
                type="text"
                value={localDraft.projectTitle}
                onChange={(e) => setLocalDraft({ ...localDraft, projectTitle: e.target.value })}
                placeholder="e.g. Bella Italia Ordering Platform"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="editProjectType" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Project Type
              </label>
              <select
                id="editProjectType"
                value={localDraft.projectType}
                onChange={(e) => setLocalDraft({ ...localDraft, projectType: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">-- Select or Confirm Project Category --</option>
                {PROJECT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Service & Platform */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="editService" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Recommended Service
              </label>
              <select
                id="editService"
                value={localDraft.recommendedService}
                onChange={(e) => setLocalDraft({ ...localDraft, recommendedService: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {SERVICES_DETAILED.map((s) => (
                  <option key={s.id} value={s.title}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="editPlatform" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Platform Base
              </label>
              <select
                id="editPlatform"
                value={localDraft.recommendedPlatform}
                onChange={(e) => setLocalDraft({ ...localDraft, recommendedPlatform: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {PRODUCT_DOMAINS.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Project Goal */}
          <div>
            <label htmlFor="editGoal" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Project Goal <span className="text-red-500">*</span>
            </label>
            <textarea
              id="editGoal"
              rows={3}
              value={localDraft.projectGoal}
              onChange={(e) => setLocalDraft({ ...localDraft, projectGoal: e.target.value })}
              placeholder="Describe what you want to build and the core problem it solves..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {/* Discrete Requirements */}
          <div className="space-y-2">
            <label htmlFor="newReqInput" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Requirements Specifications
            </label>
            {localDraft.features.length > 0 && (
              <ul className="space-y-1.5">
                {localDraft.features.map((feat) => (
                  <li
                    key={feat}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200"
                  >
                    <span>{feat}</span>
                    <button
                      type="button"
                      onClick={() => removeRequirement(feat)}
                      aria-label={`Remove requirement ${feat}`}
                      className="text-slate-400 hover:text-red-600 dark:hover:text-red-400 p-0.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex gap-2">
              <input
                id="newReqInput"
                type="text"
                value={newReq}
                onChange={(e) => setNewReq(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addRequirement();
                  }
                }}
                placeholder="Add a requirement (e.g. Table reservation with email alerts)"
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="button"
                onClick={addRequirement}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-blue-600 text-blue-700 dark:text-blue-400 text-xs font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/50"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>
            </div>
          </div>

          {/* Additional Requirements */}
          <div>
            <label htmlFor="editAdditional" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Additional Requirements <span className="text-[11px] font-normal text-slate-400">(Optional)</span>
            </label>
            <textarea
              id="editAdditional"
              rows={2}
              value={localDraft.additionalRequirements}
              onChange={(e) => setLocalDraft({ ...localDraft, additionalRequirements: e.target.value })}
              placeholder="e.g., Stripe payment integration, WhatsApp reservation alerts, mobile responsive UI..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {/* Attachments */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Attachments <span className="text-[11px] font-normal text-slate-400">(Optional)</span>
            </span>
            {draft.attachments.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {draft.attachments.map((att) => (
                  <span
                    key={att.name}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-200"
                  >
                    <Paperclip className="w-3 h-3 text-blue-600" aria-hidden="true" />
                    <span>{att.name}</span>
                    <span className="text-slate-400">({att.sizeLabel})</span>
                    <button
                      type="button"
                      onClick={() => removeAttachment(att.name)}
                      aria-label={`Remove attachment ${att.name}`}
                      className="text-slate-400 hover:text-red-500"
                    >
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={onTriggerFileAttach}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Upload Document / Specification</span>
            </button>
          </div>

          {/* Timeline, Budget & Deployment */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="editTimeline" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Launch Timeline
              </label>
              <input
                id="editTimeline"
                type="text"
                value={localDraft.timeline}
                onChange={(e) => setLocalDraft({ ...localDraft, timeline: e.target.value })}
                placeholder="e.g. 6 weeks"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="editBudget" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Budget Horizon
              </label>
              <input
                id="editBudget"
                type="text"
                value={localDraft.budgetRange}
                onChange={(e) => setLocalDraft({ ...localDraft, budgetRange: e.target.value })}
                placeholder="e.g. $10,000"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="editDeploy" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Deployment
              </label>
              <select
                id="editDeploy"
                value={localDraft.deploymentPreference}
                onChange={(e) => setLocalDraft({ ...localDraft, deploymentPreference: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="Cloud (AWS / Azure)">Cloud (AWS / Azure)</option>
                <option value="On-Premise / Private VPC">On-Premise / Private VPC</option>
                <option value="Hybrid Cloud + Edge">Hybrid Cloud + Edge</option>
              </select>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onReturnToChat({ ...localDraft, attachments: draft.attachments })}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Return to Conversation &amp; Continue Answering</span>
          </button>

          <button
            type="button"
            onClick={() => onSave({ ...localDraft, attachments: draft.attachments })}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold transition-colors"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>Save Changes</span>
          </button>
        </div>
      </div>
    </div>
  );
}
