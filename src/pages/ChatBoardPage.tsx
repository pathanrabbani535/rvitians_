import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { withBasePath } from '../utils/basePath';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Compass,
  Copy,
  FileCheck2,
  FileText,
  MessageSquare,
  Mic,
  Paperclip,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Square,
  Upload,
  X,
} from 'lucide-react';
import { TalksyAiPill } from '../components/TalksyAiPill';
import { EditRequestModal } from '../components/chat/EditRequestModal';
import { ProjectReceiptModal } from '../components/chat/ProjectReceiptModal';
import {
  findServiceOptionByTitle,
  getWizardGoalChoices,
  INITIAL_GUIDED_CHOICES,
  RVIT_SERVICE_OPTIONS,
  WIZARD_AUDIENCE_CHOICES,
  type GuidedChoice,
  type RvitServiceOption,
} from '../components/chat/serviceGuidanceCatalog';
import type {
  AppRoute,
  AttachmentMeta,
  ChatTurnMessage,
  ProjectRequestRecord,
  RvitChatResponse,
  ScopedProjectDraft,
} from '../types/rvitians';
import {
  EMPTY_PROJECT_DRAFT,
  validateProjectSubmission,
} from '../utils/rvitiansLogic';

interface ChatBoardPageProps {
  onNavigate: (
    route: AppRoute,
    options?: { focusId?: string; prefillService?: string; prefillDescription?: string },
  ) => void;
  onBack?: () => void;
}

interface InteractiveChatMessage extends ChatTurnMessage {
  choices?: GuidedChoice[];
  matchedServiceCard?: RvitServiceOption;
}

type InlineEditableField =
  | 'clientName'
  | 'organization'
  | 'email'
  | 'phone'
  | 'projectGoal'
  | 'timeline'
  | 'budgetRange';

const SESSION_TRACK_KEY = 'rvit_active_request_session';

function createInitialAssistantMessage(): InteractiveChatMessage {
  return {
    id: 'ai-welcome-initial',
    role: 'assistant',
    content:
      "Hi there! I'm **Talksy AI**, your project guide at **RVITians**. Tell me a little about your business or what you're hoping to build, and we'll shape your **Project Request** together on the left.\n\nPick a starting direction below — or just say hello in your own words.",
    timestamp: new Date().toISOString(),
    choices: INITIAL_GUIDED_CHOICES,
  };
}

const STATUS_STYLES: Record<string, string> = {
  submitted: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
  reviewing: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  questions_sent:
    'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
  accepted:
    'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  declined: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
};

const STATUS_LABELS: Record<string, string> = {
  submitted: 'Submitted for Triage',
  reviewing: 'In Engineering Review',
  questions_sent: 'Clarification Requested',
  accepted: 'Accepted for Discovery',
  declined: 'Closed / Out of Scope',
};

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function renderBoldSegments(line: string) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedChatText({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        return <p key={i}>{renderBoldSegments(trimmed)}</p>;
      })}
    </div>
  );
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ChatBoardPage({ onNavigate, onBack }: ChatBoardPageProps) {
  const [activeTab, setActiveTab] = useState<'scope' | 'track'>('scope');
  const [mobilePane, setMobilePane] = useState<'chat' | 'builder'>('chat');
  const [draft, setDraft] = useState<ScopedProjectDraft>(EMPTY_PROJECT_DRAFT);
  const [newFeature, setNewFeature] = useState('');
  const [messages, setMessages] = useState<InteractiveChatMessage[]>(() => [createInitialAssistantMessage()]);
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [guardrailNotice, setGuardrailNotice] = useState<string | null>(null);
  const [talksyStatusNotice, setTalksyStatusNotice] = useState<string | null>(null);

  // Interactive Inline Brief State
  const [editingField, setEditingField] = useState<InlineEditableField | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [servicePickerOpen, setServicePickerOpen] = useState(false);
  const [syncedSections, setSyncedSections] = useState<{
    client?: boolean;
    scope?: boolean;
    requirements?: boolean;
  }>({});
  const [syncBadgeVisible, setSyncBadgeVisible] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const [submitErrors, setSubmitErrors] = useState<Record<string, string>>({});
  const [submitGlobalError, setSubmitGlobalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedRecord, setConfirmedRecord] = useState<ProjectRequestRecord | null>(null);

  // Modals
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  function copyMessage(id: string, text: string) {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedMsgId(id);
        window.setTimeout(() => setCopiedMsgId(null), 2000);
      })
      .catch(() => {});
  }

  // Attachments, Composer & Voice Input
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const syncTimerRef = useRef<number | null>(null);
  const [voiceActive, setVoiceActive] = useState(false);
  const [voicePreview, setVoicePreview] = useState('');
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  // Request Tracker State
  const [trackRefId, setTrackRefId] = useState('');
  const [trackToken, setTrackToken] = useState('');
  const [trackedRecord, setTrackedRecord] = useState<ProjectRequestRecord | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackLoading, setTrackLoading] = useState(false);
  const [followUpText, setFollowUpText] = useState('');
  const [followUpBusy, setFollowUpBusy] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(withBasePath('/api/rvit/talksy/status'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.ok) return;
        if (data.availabilityMode === 'maintenance' || data.isEnabled === false) {
          setTalksyStatusNotice(
            data.statusMessage || 'Talksy AI is currently in maintenance mode. Please use the Contact form.',
          );
        } else if (data.configured === false) {
          setTalksyStatusNotice(
            'External LLM provider is not configured (set GEMINI_API_KEY or OPENROUTER_API_KEY in php/.env). Guided structured project scoping remains active.',
          );
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(SESSION_TRACK_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved) as { referenceId?: string; sessionToken?: string };
      if (parsed.referenceId && parsed.sessionToken) {
        setTrackRefId(parsed.referenceId);
        setTrackToken(parsed.sessionToken);
        void fetchTrackedStatus(parsed.referenceId, parsed.sessionToken);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const isDraftCompleteForScroll = Boolean(
    draft.clientName.trim() && (draft.email.trim() || draft.phone.trim()) && draft.projectGoal.trim().length >= 8,
  );

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, chatBusy, isDraftCompleteForScroll, confirmedRecord]);

  useEffect(() => {
    const el = composerRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [chatInput]);

  useEffect(() => {
    return () => {
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
      }
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore cleanup
      }
    };
  }, []);

  function triggerBriefSyncFlash(sections: { client?: boolean; scope?: boolean; requirements?: boolean }) {
    if (!sections.client && !sections.scope && !sections.requirements) return;
    setSyncedSections(sections);
    setSyncBadgeVisible(true);
    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
    }
    syncTimerRef.current = window.setTimeout(() => {
      setSyncedSections({});
      setSyncBadgeVisible(false);
    }, 1800);
  }

  function startInlineEdit(field: InlineEditableField) {
    setServicePickerOpen(false);
    setEditingField(field);
    setEditingValue(draft[field] || '');
  }

  function commitInlineEdit() {
    if (!editingField) return;
    const field = editingField;
    const cleaned = editingValue.trim();
    setDraft((prev) => ({ ...prev, [field]: cleaned }));
    setSubmitErrors((prev) => {
      if (!prev[field]) return prev;
      const copy = { ...prev };
      delete copy[field];
      return copy;
    });
    setEditingField(null);
    setEditingValue('');
  }

  function cancelInlineEdit() {
    setEditingField(null);
    setEditingValue('');
  }

  function handleSelectServiceDirectly(option: RvitServiceOption) {
    setDraft((prev) => ({
      ...prev,
      recommendedService: option.title,
      projectType: option.title,
      recommendedPlatform: option.platform,
    }));
    setServicePickerOpen(false);
    triggerBriefSyncFlash({ scope: true });
  }

  function toggleFeatureInDraft(featureLabel: string) {
    setDraft((prev) => {
      const exists = prev.features.includes(featureLabel);
      return {
        ...prev,
        features: exists
          ? prev.features.filter((f) => f !== featureLabel)
          : [...prev.features, featureLabel],
      };
    });
    triggerBriefSyncFlash({ requirements: true });
  }

  function handleGuidedChoiceClick(choice: GuidedChoice) {
    if (chatBusy) return;

    if (choice.action === 'wizard-start') {
      const now = Date.now();
      setMessages((prev) => [
        ...prev,
        {
          id: `user-${now}`,
          role: 'user',
          content: "I'm not sure which RVITians service fits best — can you guide me?",
          timestamp: new Date(now).toISOString(),
        },
        {
          id: `ai-wiz-aud-${now + 1}`,
          role: 'assistant',
          content:
            "Of course — let's figure it out in 2 quick questions.\n\n**Question 1 of 2:** Who will mainly use what we build?",
          timestamp: new Date(now + 1).toISOString(),
          choices: WIZARD_AUDIENCE_CHOICES,
        },
      ]);
      return;
    }

    if (choice.action === 'wizard-audience') {
      const now = Date.now();
      const goalChoices = getWizardGoalChoices(choice.value);
      setMessages((prev) => [
        ...prev,
        {
          id: `user-${now}`,
          role: 'user',
          content: choice.label,
          timestamp: new Date(now).toISOString(),
        },
        {
          id: `ai-wiz-goal-${now + 1}`,
          role: 'assistant',
          content:
            "Got it! **Question 2 of 2:** Which of these is closest to what you want to achieve?",
          timestamp: new Date(now + 1).toISOString(),
          choices: goalChoices,
        },
      ]);
      return;
    }

    if (choice.action === 'wizard-goal') {
      const now = Date.now();
      const matched = findServiceOptionByTitle(choice.value) ?? RVIT_SERVICE_OPTIONS[0];
      setDraft((prev) => ({
        ...prev,
        recommendedService: matched.title,
        projectType: matched.title,
        recommendedPlatform: matched.platform,
        projectGoal: prev.projectGoal || choice.label,
      }));
      triggerBriefSyncFlash({ scope: true });
      setMessages((prev) => [
        ...prev,
        {
          id: `user-${now}`,
          role: 'user',
          content: choice.label,
          timestamp: new Date(now).toISOString(),
        },
        {
          id: `ai-wiz-match-${now + 1}`,
          role: 'assistant',
          content:
            `Based on your answers, our **${matched.title}** service is the best match — I've updated your **Project Request** on the left.\n\nYou can tap any common features below to add them immediately, or tell me a bit more about your idea along with your **Name** and **Email / Phone**.`,
          timestamp: new Date(now + 1).toISOString(),
          matchedServiceCard: matched,
        },
      ]);
      composerRef.current?.focus();
      return;
    }

    void sendChatMessage(choice.value);
  }

  function handleChatDragOver(e: DragEvent<HTMLElement>) {
    e.preventDefault();
    if (!isDraggingFile) setIsDraggingFile(true);
  }

  function handleChatDragLeave(e: DragEvent<HTMLElement>) {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setIsDraggingFile(false);
  }

  function handleChatDrop(e: DragEvent<HTMLElement>) {
    e.preventDefault();
    setIsDraggingFile(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesSelected(e.dataTransfer.files);
      triggerBriefSyncFlash({ requirements: true });
    }
  }

  async function fetchTrackedStatus(referenceId: string, sessionToken: string) {
    if (!referenceId.trim() || !sessionToken.trim()) return;
    setTrackLoading(true);
    setTrackError(null);
    try {
      const params = new URLSearchParams({ referenceId: referenceId.trim().toUpperCase() });
      const res = await fetch(withBasePath(`/api/rvit/request/status?${params.toString()}`), {
        headers: { 'x-rvit-token': sessionToken.trim() },
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setTrackError(data.error || 'Unable to verify project request status.');
        setTrackedRecord(null);
        return;
      }
      setTrackedRecord(data.record);
      try {
        window.sessionStorage.setItem(
          SESSION_TRACK_KEY,
          JSON.stringify({ referenceId: data.record.referenceId, sessionToken: sessionToken.trim() }),
        );
      } catch {
        // ignore storage errors
      }
    } catch {
      setTrackError('Network error while checking request status.');
    } finally {
      setTrackLoading(false);
    }
  }

  async function sendChatMessage(rawText: string) {
    const clean = rawText.trim();
    if (!clean || chatBusy) return;

    const prevDraftSnapshot = draft;
    const hadServiceBefore = Boolean(prevDraftSnapshot.projectType || prevDraftSnapshot.projectGoal);

    const userTurn: InteractiveChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: clean,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userTurn];
    setMessages(nextHistory);
    setChatInput('');
    setChatBusy(true);
    setGuardrailNotice(null);
    setVoiceNotice(null);

    try {
      const res = await fetch(withBasePath('/api/rvit/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          history: nextHistory.slice(-12).map(({ id, role, content, timestamp }) => ({
            id,
            role,
            content,
            timestamp,
          })),
          draft,
        }),
      });
      const data = (await res.json()) as RvitChatResponse & { error?: string };
      if (!res.ok || !data.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            content:
              data.error ||
              'I ran into a temporary issue processing that message. You can also click any field on the left to update your Project Request directly.',
            timestamp: new Date().toISOString(),
          },
        ]);
        return;
      }

      const nextDraft: ScopedProjectDraft = {
        ...data.draft,
        attachments: prevDraftSnapshot.attachments,
      };
      setDraft(nextDraft);

      // Flash sections that changed in the Project Request sidebar
      const clientChanged =
        nextDraft.clientName !== prevDraftSnapshot.clientName ||
        nextDraft.organization !== prevDraftSnapshot.organization ||
        nextDraft.email !== prevDraftSnapshot.email ||
        nextDraft.phone !== prevDraftSnapshot.phone;
      const scopeChanged =
        nextDraft.recommendedService !== prevDraftSnapshot.recommendedService ||
        nextDraft.projectType !== prevDraftSnapshot.projectType ||
        nextDraft.projectGoal !== prevDraftSnapshot.projectGoal;
      const reqChanged = nextDraft.features.length !== prevDraftSnapshot.features.length;
      triggerBriefSyncFlash({
        client: clientChanged,
        scope: scopeChanged,
        requirements: reqChanged,
      });

      if (data.guardrailTriggered) {
        setGuardrailNotice(
          'RVITians policy active: headcount, private rate cards, and internal credentials cannot be shared here.',
        );
      }

      // Attach interactive Matched Service Card the first time a service is identified (or if service changed)
      const hasServiceNow = Boolean(nextDraft.projectType || nextDraft.projectGoal);
      const serviceNewlyMatched =
        hasServiceNow &&
        (!hadServiceBefore || nextDraft.recommendedService !== prevDraftSnapshot.recommendedService);
      const matchedOption = serviceNewlyMatched
        ? findServiceOptionByTitle(nextDraft.recommendedService)
        : undefined;

      // If user still hasn't narrowed a service and sounds unsure, offer interactive Step 1 audience choices
      const stillUnsure =
        !hasServiceNow &&
        /\b(not sure|don't know|dont know|help|services|which service|hi|hello|hey|guide)\b/i.test(clean);

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          timestamp: new Date().toISOString(),
          matchedServiceCard: matchedOption,
          choices: stillUnsure ? WIZARD_AUDIENCE_CHOICES : undefined,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: 'Connection interrupted momentarily. Your Project Request details on the left remain saved.',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setChatBusy(false);
    }
  }

  function handleResetConsultation() {
    setDraft(EMPTY_PROJECT_DRAFT);
    setMessages([createInitialAssistantMessage()]);
    setEditingField(null);
    setServicePickerOpen(false);
    setSyncedSections({});
    setSyncBadgeVisible(false);
    setSubmitErrors({});
    setSubmitGlobalError(null);
    setGuardrailNotice(null);
    setConfirmedRecord(null);
    setVoiceNotice(null);
    setActiveTab('scope');
    composerRef.current?.focus();
  }

  function handleFilesSelected(files: FileList | null) {
    if (!files || files.length === 0) return;
    const added: AttachmentMeta[] = Array.from(files).map((f) => ({
      name: f.name,
      sizeLabel: formatFileSize(f.size),
    }));
    setDraft((prev) => {
      const existingNames = new Set(prev.attachments.map((a) => a.name));
      const uniqueNew = added.filter((a) => !existingNames.has(a.name));
      return {
        ...prev,
        attachments: [...prev.attachments, ...uniqueNew].slice(0, 10),
      };
    });
  }

  function handleRemoveAttachment(name: string) {
    setDraft((prev) => ({
      ...prev,
      attachments: prev.attachments.filter((a) => a.name !== name),
    }));
  }

  function handleAddFeature() {
    const clean = newFeature.trim();
    if (!clean || draft.features.includes(clean)) {
      setNewFeature('');
      return;
    }
    setDraft((prev) => ({ ...prev, features: [...prev.features, clean] }));
    setNewFeature('');
  }

  function handleRemoveFeature(item: string) {
    setDraft((prev) => ({ ...prev, features: prev.features.filter((f) => f !== item) }));
  }

  function toggleVoiceInput() {
    if (voiceActive) {
      recognitionRef.current?.stop();
      setVoiceActive(false);
      if (voicePreview.trim()) {
        setChatInput((prev) => (prev ? `${prev} ${voicePreview.trim()}` : voicePreview.trim()));
      }
      setVoicePreview('');
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setVoiceNotice('Voice dictation is not supported in this browser — type your message directly below.');
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i += 1) {
          transcript += event.results[i][0]?.transcript ?? '';
        }
        setVoicePreview(transcript);
      };
      recognition.onerror = () => {
        setVoiceActive(false);
        setVoiceNotice('Microphone unavailable or permission declined — please type your project details below.');
      };
      recognition.onend = () => {
        setVoiceActive(false);
      };
      recognitionRef.current = recognition;
      setVoicePreview('');
      setVoiceNotice(null);
      setVoiceActive(true);
      recognition.start();
    } catch {
      setVoiceActive(false);
      setVoiceNotice('Voice dictation unavailable — please type your project details below.');
    }
  }

  async function submitProjectRequest(currentDraft = draft) {
    setSubmitGlobalError(null);
    const check = validateProjectSubmission(currentDraft);
    if (!check.valid) {
      setSubmitErrors(check.errors);
      setEditModalOpen(true);
      return;
    }

    setSubmitErrors({});
    setSubmitting(true);
    try {
      const res = await fetch(withBasePath('/api/rvit/submit'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft: currentDraft }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (data.errors) setSubmitErrors(data.errors);
        setSubmitGlobalError(data.error || 'Unable to log project request.');
        return;
      }

      setTrackRefId(data.referenceId);
      setTrackToken(data.sessionToken);
      setTrackedRecord(data.record);
      setConfirmedRecord(data.record);
      setReceiptModalOpen(true);
      try {
        window.sessionStorage.setItem(
          SESSION_TRACK_KEY,
          JSON.stringify({ referenceId: data.referenceId, sessionToken: data.sessionToken }),
        );
      } catch {
        // ignore storage failures
      }
    } catch {
      setSubmitGlobalError('Network error submitting project request.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSendFollowUp(e: FormEvent) {
    e.preventDefault();
    if (!trackedRecord || !followUpText.trim() || followUpBusy) return;
    setFollowUpBusy(true);
    setTrackError(null);
    try {
      const res = await fetch(withBasePath('/api/rvit/request/message'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-rvit-token': trackToken.trim(),
        },
        body: JSON.stringify({
          referenceId: trackedRecord.referenceId,
          content: followUpText.trim(),
          authorName: trackedRecord.draft.clientName,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setTrackError(data.error || 'Unable to post follow-up message.');
        return;
      }
      setTrackedRecord(data.record);
      setFollowUpText('');
    } catch {
      setTrackError('Network error posting follow-up message.');
    } finally {
      setFollowUpBusy(false);
    }
  }

  async function copyCredentials() {
    if (!trackRefId || !trackToken) return;
    try {
      await navigator.clipboard.writeText(`Reference ID: ${trackRefId}\nTracking Token: ${trackToken}`);
      setCopiedToken(true);
      window.setTimeout(() => setCopiedToken(false), 2500);
    } catch {
      setCopiedToken(false);
    }
  }

  const serviceMatched = Boolean(draft.projectType || draft.projectGoal || draft.features.length > 0);
  const stepServiceDone = serviceMatched;
  const stepGoalDone = draft.projectGoal.trim().length >= 8;
  const stepNameDone = Boolean(draft.clientName.trim());
  const stepContactDone = Boolean(draft.email.trim() || draft.phone.trim());
  const readinessSteps = [
    { key: 'service', label: 'Service', done: stepServiceDone, onClick: () => setServicePickerOpen(true) },
    { key: 'goal', label: 'Goal', done: stepGoalDone, onClick: () => startInlineEdit('projectGoal') },
    { key: 'name', label: 'Name', done: stepNameDone, onClick: () => startInlineEdit('clientName') },
    { key: 'contact', label: 'Contact', done: stepContactDone, onClick: () => startInlineEdit('email') },
  ];
  const completedStepsCount = readinessSteps.filter((s) => s.done).length;
  const isBriefReadyToSubmit = Boolean(stepNameDone && stepContactDone && stepGoalDone);
  const activeServiceOption = serviceMatched
    ? findServiceOptionByTitle(draft.recommendedService)
    : undefined;

  const builderStatus = confirmedRecord
    ? 'Confirmed'
    : isBriefReadyToSubmit
      ? 'Ready'
      : serviceMatched || stepNameDone || stepContactDone
        ? 'In Progress'
        : 'Draft';

  const statusBadgeClass =
    builderStatus === 'Confirmed'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700'
      : builderStatus === 'Ready'
        ? 'bg-blue-50 text-blue-800 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-700'
        : builderStatus === 'In Progress'
          ? 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700'
          : 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';

  const firstName = draft.clientName.trim().split(/\s+/)[0] || '';
  const briefSubtitle = confirmedRecord
    ? 'Sent! Our engineering team has your brief.'
    : isBriefReadyToSubmit
      ? `Looking great${firstName ? `, ${firstName}` : ''} — ready to share with our team!`
      : firstName
        ? `Shaping ${firstName}'s brief together — tap any field to tweak`
        : "Let's shape your idea together — updates live as we chat";

  return (
    <div className="bg-white dark:bg-[#050918] h-full flex flex-col overflow-hidden">
      {/* Full-Width Top Bar with Back Button */}
      <section className="no-print shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070B14] py-2.5 px-4">
        <div className="w-full flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => (onBack ? onBack() : onNavigate('/'))}
              aria-label="Back to website"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>

            <span className="hidden sm:block h-5 w-px bg-slate-200 dark:bg-slate-800 shrink-0" aria-hidden="true" />

            <TalksyAiPill size="sm" label="Talksy AI" className="shrink-0" />

            <div className="min-w-0 hidden md:block">
              <h1 className="text-sm sm:text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                Project Guide by RVITians
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Guided service discovery &amp; live project brief
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetConsultation}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="New Consultation"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">New Chat</span>
            </button>

            <div
              className="flex items-center gap-1 p-0.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900"
              role="tablist"
              aria-label="Scoping Chatboard Modes"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'scope'}
                onClick={() => setActiveTab('scope')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'scope'
                    ? 'bg-slate-900 dark:bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                <span>Scope Project</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'track'}
                onClick={() => setActiveTab('track')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'track'
                    ? 'bg-slate-900 dark:bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <MessageSquare className="w-3 h-3" aria-hidden="true" />
                <span>Track Request</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {activeTab === 'scope' ? (
        <div className="no-print flex-1 min-h-0 flex flex-col overflow-hidden w-full">
          {/* Mobile View Toggle */}
          <div
            className="lg:hidden shrink-0 grid grid-cols-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080E1C]"
            role="tablist"
            aria-label="Mobile Chatboard Panes"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mobilePane === 'chat'}
              onClick={() => setMobilePane('chat')}
              className={`py-2.5 px-3 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                mobilePane === 'chat'
                  ? 'border-blue-700 text-blue-700 dark:text-blue-400 bg-white dark:bg-[#0B1120]'
                  : 'border-transparent text-slate-600 dark:text-slate-300'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Talksy AI</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobilePane === 'builder'}
              onClick={() => setMobilePane('builder')}
              className={`py-2.5 px-3 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                mobilePane === 'builder'
                  ? 'border-blue-700 text-blue-700 dark:text-blue-400 bg-white dark:bg-[#0B1120]'
                  : 'border-transparent text-slate-600 dark:text-slate-300'
              }`}
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Project Request ({completedStepsCount}/4)</span>
            </button>
          </div>

          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[380px_1fr] xl:grid-cols-[400px_1fr] items-stretch overflow-hidden">
            {/* LEFT PANE: Firm Interactive PROJECT REQUEST Brief with Warm Human Copy */}
            <aside
              aria-label="Project Request Builder"
              className={`${
                mobilePane === 'builder' ? 'flex' : 'hidden lg:flex'
              } flex-col h-full min-h-0 bg-white dark:bg-[#0B1120] lg:border-r border-slate-200 dark:border-slate-800 overflow-hidden`}
            >
              {/* Firm Header + Interactive 4-Step Progress Bar */}
              <div className="shrink-0 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080E1C] space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-xs font-extrabold uppercase tracking-[0.09em] text-slate-900 dark:text-white">
                        Project Request
                      </h2>
                      {syncBadgeVisible && (
                        <span className="text-[10px] font-semibold text-blue-700 dark:text-sky-400">
                          &middot; Updated live
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
                      {briefSubtitle}
                    </p>
                  </div>
                  <span
                    className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider shrink-0 ${statusBadgeClass}`}
                    data-testid="request-status-badge"
                  >
                    {builderStatus}
                  </span>
                </div>

                {/* Interactive 4-Step Readiness Tracker */}
                <div className="space-y-1.5">
                  <div className="grid grid-cols-4 gap-1.5">
                    {readinessSteps.map((step) => (
                      <button
                        key={step.key}
                        type="button"
                        onClick={step.onClick}
                        title={step.done ? `${step.label} looks good — tap to tweak` : `Tap to add ${step.label}`}
                        className="group text-left focus:outline-none"
                      >
                        <div
                          className={`h-1.5 rounded-full transition-colors ${
                            step.done
                              ? isBriefReadyToSubmit
                                ? 'bg-emerald-600 dark:bg-emerald-500'
                                : 'bg-blue-600 dark:bg-blue-500'
                              : 'bg-slate-200 dark:bg-slate-800 group-hover:bg-slate-300 dark:group-hover:bg-slate-700'
                          }`}
                        />
                        <span
                          className={`mt-1 flex items-center gap-1 text-[10px] font-semibold transition-colors ${
                            step.done
                              ? 'text-slate-800 dark:text-slate-200'
                              : 'text-slate-400 dark:text-slate-500 group-hover:text-blue-700 dark:group-hover:text-blue-400'
                          }`}
                        >
                          {step.done && (
                            <Check
                              className={`w-2.5 h-2.5 shrink-0 ${
                                isBriefReadyToSubmit
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-blue-600 dark:text-blue-400'
                              }`}
                            />
                          )}
                          <span className="truncate">{step.label}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Scrollable Firm Specification Sections with Warm, Inviting Copy */}
              <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800">
                {/* 01. About You (Click-to-Edit Inline) */}
                <div className={`px-5 py-3.5 space-y-2.5 ${syncedSections.client ? 'brief-sync-flash' : ''}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                      About You
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditModalOpen(true)}
                      className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      Edit all
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {(
                      [
                        { field: 'clientName', label: 'Your Name', placeholder: 'What should we call you?', testId: 'brief-client-name', emptyText: 'Tap to share name' },
                        { field: 'organization', label: 'Company / Brand', placeholder: 'Your business or team...', testId: 'brief-organization', emptyText: 'Optional' },
                        { field: 'email', label: 'Email', placeholder: 'you@company.com', testId: 'brief-email', emptyText: 'Where to reach you' },
                        { field: 'phone', label: 'Phone', placeholder: '+91 ...', testId: 'brief-phone', emptyText: 'Optional' },
                      ] as const
                    ).map((item) => {
                      const isEditing = editingField === item.field;
                      const value = draft[item.field];
                      return (
                        <div key={item.field} className="min-w-0">
                          <span className="text-slate-500 dark:text-slate-500 block text-[10px] font-medium uppercase tracking-wide">
                            {item.label}
                          </span>
                          {isEditing ? (
                            <input
                              type={item.field === 'email' ? 'email' : 'text'}
                              autoFocus
                              value={editingValue}
                              onChange={(e) => setEditingValue(e.target.value)}
                              onBlur={commitInlineEdit}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  commitInlineEdit();
                                } else if (e.key === 'Escape') {
                                  cancelInlineEdit();
                                }
                              }}
                              placeholder={item.placeholder}
                              className="mt-0.5 w-full rounded-md border border-blue-500 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => startInlineEdit(item.field)}
                              className="group mt-0.5 w-full flex items-center justify-between gap-1 rounded-md px-1.5 py-1 -mx-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
                            >
                              <span
                                className={`block truncate ${
                                  value
                                    ? 'font-semibold text-slate-900 dark:text-white'
                                    : 'text-slate-400 dark:text-slate-500'
                                } ${item.field === 'phone' ? 'tabular-nums' : ''}`}
                                data-testid={item.testId}
                              >
                                {value || item.emptyText}
                              </span>
                              <Pencil
                                className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                                aria-hidden="true"
                              />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 02. Your Project Vision (Interactive Service Picker + Inline Goal Edit) */}
                <div className={`px-5 py-3.5 space-y-2.5 ${syncedSections.scope ? 'brief-sync-flash' : ''}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                      Your Project Vision
                    </span>
                    <button
                      type="button"
                      onClick={() => setServicePickerOpen((v) => !v)}
                      className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      {servicePickerOpen ? 'Close' : serviceMatched ? 'Change' : 'Browse 12'}
                    </button>
                  </div>

                  <div className="space-y-2 text-xs">
                    {draft.projectTitle && (
                      <div>
                        <span className="text-slate-500 dark:text-slate-500 text-[10px] font-medium uppercase tracking-wide block">
                          Project Name
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white mt-0.5 block">
                          {draft.projectTitle}
                        </span>
                      </div>
                    )}

                    {/* Interactive Service Selector */}
                    <div>
                      <span className="text-slate-500 dark:text-slate-500 text-[10px] font-medium uppercase tracking-wide block">
                        Best-Fit RVITians Service
                      </span>
                      <button
                        type="button"
                        onClick={() => setServicePickerOpen((v) => !v)}
                        aria-expanded={servicePickerOpen}
                        className="mt-1 w-full flex items-center justify-between gap-2 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 hover:border-blue-400 dark:hover:border-blue-600 px-2.5 py-2 text-left transition-colors"
                      >
                        <span
                          className={`truncate ${
                            serviceMatched
                              ? 'font-bold text-blue-700 dark:text-blue-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                          data-testid="brief-project-type"
                        >
                          {serviceMatched ? draft.recommendedService : "We'll match the best fit — or pick one"}
                        </span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
                            servicePickerOpen ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      {servicePickerOpen && (
                        <div className="mt-1.5 max-h-52 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1528] divide-y divide-slate-100 dark:divide-slate-800 shadow-md">
                          {RVIT_SERVICE_OPTIONS.map((opt) => {
                            const selected = serviceMatched && draft.recommendedService === opt.title;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => handleSelectServiceDirectly(opt)}
                                className={`w-full text-left px-3 py-2 transition-colors ${
                                  selected
                                    ? 'bg-blue-50 dark:bg-blue-950/60'
                                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className={`text-xs font-semibold ${
                                      selected
                                        ? 'text-blue-700 dark:text-blue-300'
                                        : 'text-slate-900 dark:text-white'
                                    }`}
                                  >
                                    {opt.title}
                                  </span>
                                  {selected && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                                  {opt.shortDesc}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Inline Editable Project Goal */}
                    <div>
                      <span className="text-slate-500 dark:text-slate-500 text-[10px] font-medium uppercase tracking-wide block">
                        What You&apos;re Building
                      </span>
                      {editingField === 'projectGoal' ? (
                        <textarea
                          autoFocus
                          rows={3}
                          value={editingValue}
                          onChange={(e) => setEditingValue(e.target.value)}
                          onBlur={commitInlineEdit}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              commitInlineEdit();
                            } else if (e.key === 'Escape') {
                              cancelInlineEdit();
                            }
                          }}
                          placeholder="Tell us in your own words what you'd love to build..."
                          className="mt-1 w-full rounded-md border border-blue-500 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/30 resize-none"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => startInlineEdit('projectGoal')}
                          className="group mt-0.5 w-full rounded-md px-1.5 py-1 -mx-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors flex items-start justify-between gap-2"
                        >
                          <p
                            className={`leading-relaxed ${
                              draft.projectGoal
                                ? 'text-slate-800 dark:text-slate-200 font-medium'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                            data-testid="brief-project-goal"
                          >
                            {draft.projectGoal ||
                              "Share what you're imagining with Talksy AI — or tap here to put it in your own words."}
                          </p>
                          <Pencil
                            className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* 03. Key Features List */}
                <div className={`px-5 py-3.5 space-y-2.5 ${syncedSections.requirements ? 'brief-sync-flash' : ''}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                      Key Features
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {draft.features.length}
                    </span>
                  </div>

                  {draft.features.length > 0 ? (
                    <ul className="space-y-1.5">
                      {draft.features.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-center justify-between gap-2 rounded-md bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200"
                        >
                          <span className="flex items-center gap-1.5 min-w-0">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                            <span className="truncate">{feat}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveFeature(feat)}
                            aria-label={`Remove ${feat}`}
                            className="text-slate-400 hover:text-red-500 shrink-0"
                          >
                            <X className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      Anything you mention in chat will show up here — or jot a must-have below.
                    </p>
                  )}

                  <div className="flex gap-1.5 pt-0.5">
                    <input
                      type="text"
                      value={newFeature}
                      onChange={(e) => setNewFeature(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddFeature();
                        }
                      }}
                      aria-label="Add a feature you'd like"
                      placeholder="Add a feature you'd love..."
                      className="flex-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <button
                      type="button"
                      onClick={handleAddFeature}
                      aria-label="Add requirement item"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>

                {/* 04. Timeline, Budget & Files (Compact Inline Row) */}
                {(draft.additionalRequirements ||
                  draft.attachments.length > 0 ||
                  draft.timeline ||
                  draft.budgetRange ||
                  serviceMatched) && (
                  <div className="px-5 py-3.5 space-y-2 text-xs">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                      Timeline, Budget &amp; Files
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { field: 'timeline', label: 'Target Timeline', placeholder: 'e.g. 6 weeks', emptyText: 'Whenever works' },
                          { field: 'budgetRange', label: 'Budget Idea', placeholder: 'e.g. ₹2L / $5k', emptyText: 'Optional' },
                        ] as const
                      ).map((item) => {
                        const isEditing = editingField === item.field;
                        const val = draft[item.field];
                        return (
                          <div key={item.field} className="min-w-0">
                            <span className="text-slate-500 dark:text-slate-500 block text-[10px] font-medium uppercase tracking-wide">
                              {item.label}
                            </span>
                            {isEditing ? (
                              <input
                                type="text"
                                autoFocus
                                value={editingValue}
                                onChange={(e) => setEditingValue(e.target.value)}
                                onBlur={commitInlineEdit}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    commitInlineEdit();
                                  } else if (e.key === 'Escape') {
                                    cancelInlineEdit();
                                  }
                                }}
                                placeholder={item.placeholder}
                                className="mt-0.5 w-full rounded-md border border-blue-500 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-900 dark:text-white focus:outline-none"
                              />
                            ) : (
                              <button
                                type="button"
                                onClick={() => startInlineEdit(item.field)}
                                className="group mt-0.5 w-full flex items-center justify-between gap-1 rounded-md px-1.5 py-1 -mx-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
                              >
                                <span
                                  className={`truncate tabular-nums ${
                                    val
                                      ? 'font-semibold text-slate-900 dark:text-white'
                                      : 'text-slate-400 dark:text-slate-500'
                                  }`}
                                >
                                  {val || item.emptyText}
                                </span>
                                <Pencil
                                  className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                                  aria-hidden="true"
                                />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {draft.additionalRequirements && (
                      <p className="text-slate-700 dark:text-slate-300">
                        <strong className="text-slate-900 dark:text-white">Notes:</strong>{' '}
                        {draft.additionalRequirements}
                      </p>
                    )}

                    {draft.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {draft.attachments.map((att) => (
                          <span
                            key={att.name}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-1 text-[11px] text-slate-700 dark:text-slate-200"
                          >
                            <Paperclip className="w-3 h-3 text-blue-600 shrink-0" aria-hidden="true" />
                            <span className="truncate max-w-[140px]">{att.name}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveAttachment(att.name)}
                              aria-label={`Remove ${att.name}`}
                              className="text-slate-400 hover:text-red-500 shrink-0"
                            >
                              <X className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {submitGlobalError && (
                  <div className="px-5 py-3 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
                    {submitGlobalError}
                  </div>
                )}

                {Object.keys(submitErrors).length > 0 && (
                  <div className="px-5 py-3 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300 space-y-1">
                    {Object.values(submitErrors).map((err) => (
                      <p key={err}>{err}</p>
                    ))}
                  </div>
                )}
              </div>

              {/* Firm Anchored Action Footer */}
              <div className="shrink-0 px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080E1C] space-y-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditModalOpen(true)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold uppercase tracking-wide text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit Request</span>
                  </button>

                  {confirmedRecord && (
                    <button
                      type="button"
                      onClick={() => setReceiptModalOpen(true)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-400 text-xs font-bold hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors"
                    >
                      <Receipt className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Receipt</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void submitProjectRequest(draft)}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold uppercase tracking-wider disabled:opacity-60 transition-colors shadow-xs"
                >
                  <FileCheck2 className="w-4 h-4" aria-hidden="true" />
                  <span>{submitting ? 'Sending to RVITians...' : 'Confirm & Send to RVITians'}</span>
                </button>
              </div>
            </aside>

            {/* RIGHT PANE: Interactive Full-Bleed Conversation Stream & Composer */}
            <section
              aria-label="Talksy AI Chat"
              onDragOver={handleChatDragOver}
              onDragLeave={handleChatDragLeave}
              onDrop={handleChatDrop}
              className={`${
                mobilePane === 'chat' ? 'flex' : 'hidden lg:flex'
              } relative flex-col h-full min-h-0 bg-slate-50/50 dark:bg-[#050918] overflow-hidden`}
            >
              {/* Drag-and-Drop Overlay */}
              {isDraggingFile && (
                <div className="absolute inset-0 z-20 bg-blue-600/10 dark:bg-blue-950/75 backdrop-blur-[2px] flex items-center justify-center p-6 pointer-events-none">
                  <div className="rounded-2xl border-2 border-dashed border-blue-600 dark:border-sky-400 bg-white/95 dark:bg-[#0B1120]/95 px-8 py-6 text-center space-y-2 shadow-lg">
                    <Upload className="w-7 h-7 text-blue-600 dark:text-sky-400 mx-auto" aria-hidden="true" />
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      Drop files to attach to your Project Request
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      PDFs, specs, wireframes, or screenshots
                    </p>
                  </div>
                </div>
              )}

              {guardrailNotice && (
                <div className="shrink-0 px-5 py-2 border-b border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200">
                  <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{guardrailNotice}</span>
                </div>
              )}

              {/* Message Stream */}
              <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-8 py-6" role="log" aria-live="polite">
                <div className="max-w-3xl mx-auto space-y-5">
                  {messages.map((turn, idx) => {
                    const isLatestTurn = idx === messages.length - 1 && !chatBusy;
                    const showChoices =
                      turn.role === 'assistant' && isLatestTurn && turn.choices && turn.choices.length > 0;
                    const serviceCard = turn.matchedServiceCard;

                    return (
                      <div
                        key={turn.id}
                        className={`chat-msg-enter flex flex-col ${
                          turn.role === 'user' ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1.5 px-0.5">
                          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            {turn.role === 'user' ? 'You' : 'Talksy AI'}
                          </span>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 tabular-nums">
                            {new Date(turn.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>

                        <div
                          className={`relative max-w-[90%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed ${
                            turn.role === 'user'
                              ? 'bg-blue-700 text-white rounded-br-sm shadow-xs'
                              : 'bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-bl-sm shadow-2xs'
                          }`}
                        >
                          <FormattedChatText content={turn.content} />

                          {/* Inline Matched RVITians Service Interactive Card */}
                          {serviceCard && (
                            <div className="mt-3.5 pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="space-y-0.5">
                                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-sky-400">
                                    <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    <span>Recommended RVITians Service</span>
                                  </div>
                                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                                    {serviceCard.title}
                                  </p>
                                  <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {serviceCard.shortDesc}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMobilePane('builder');
                                    setServicePickerOpen(true);
                                  }}
                                  className="text-[11px] font-semibold text-blue-700 dark:text-sky-400 hover:underline shrink-0"
                                >
                                  Switch service
                                </button>
                              </div>

                              {/* One-Click Feature Toggles synced directly to Project Request */}
                              <div className="space-y-1.5">
                                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                  Tap features to add to your Project Request:
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {serviceCard.starterFeatures.map((feat) => {
                                    const active = draft.features.includes(feat);
                                    return (
                                      <button
                                        key={feat}
                                        type="button"
                                        onClick={() => toggleFeatureInDraft(feat)}
                                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                                          active
                                            ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-400 hover:text-blue-700 dark:hover:text-sky-300'
                                        }`}
                                      >
                                        {active ? (
                                          <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                                        ) : (
                                          <Plus className="w-3 h-3 shrink-0" aria-hidden="true" />
                                        )}
                                        <span>{feat}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          )}

                          {turn.role === 'assistant' && turn.id !== 'ai-welcome-initial' && (
                            <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => copyMessage(turn.id, turn.content)}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-blue-600 dark:hover:text-sky-400 transition-colors"
                              >
                                {copiedMsgId === turn.id ? (
                                  <>
                                    <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                                    <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Interactive Guided Choice Options attached directly to the AI's latest question */}
                        {showChoices && (
                          <div className="mt-3 w-full max-w-[90%] grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {turn.choices!.map((choice) => {
                              const isGuideMe = choice.action === 'wizard-start';
                              return (
                                <button
                                  key={choice.id}
                                  type="button"
                                  onClick={() => handleGuidedChoiceClick(choice)}
                                  className={`group text-left rounded-xl border px-3.5 py-2.5 transition-all flex items-center justify-between gap-3 ${
                                    isGuideMe
                                      ? 'sm:col-span-2 border-blue-200 dark:border-blue-800/80 bg-blue-50/70 dark:bg-blue-950/30 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/50'
                                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] hover:border-blue-500 dark:hover:border-sky-500 hover:shadow-xs'
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <p
                                      className={`text-xs font-bold leading-snug ${
                                        isGuideMe
                                          ? 'text-blue-800 dark:text-sky-300'
                                          : 'text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-sky-300'
                                      }`}
                                    >
                                      {choice.label}
                                    </p>
                                    {choice.hint && (
                                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                                        {choice.hint}
                                      </p>
                                    )}
                                  </div>
                                  <ArrowRight
                                    className={`w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                                      isGuideMe
                                        ? 'text-blue-700 dark:text-sky-400'
                                        : 'text-slate-400 group-hover:text-blue-600 dark:group-hover:text-sky-400'
                                    }`}
                                    aria-hidden="true"
                                  />
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Inline Ready-to-Submit Interactive Card */}
                  {isBriefReadyToSubmit && !confirmedRecord && !chatBusy && (
                    <div className="chat-msg-enter rounded-xl border border-blue-200 dark:border-blue-800/80 bg-blue-50/80 dark:bg-blue-950/30 p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5 text-xs">
                        <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
                          <span>
                            Your {activeServiceOption?.title || draft.recommendedService} brief is ready!
                          </span>
                        </p>
                        <p className="text-slate-600 dark:text-slate-300">
                          Review your Project Request on the left or submit directly to our engineering team.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditModalOpen(true)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                        >
                          Review Brief
                        </button>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void submitProjectRequest(draft)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold transition-colors disabled:opacity-60"
                        >
                          <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{submitting ? 'Sending...' : 'Confirm & Send'}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {confirmedRecord && (
                    <div className="chat-msg-enter rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5 text-xs">
                        <p className="font-bold text-emerald-900 dark:text-emerald-200">
                          Project Request Logged: <span className="font-mono">{confirmedRecord.referenceId}</span>
                        </p>
                        <p className="text-emerald-700 dark:text-emerald-300">
                          Your official intake receipt and live status tracker are ready.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setReceiptModalOpen(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                        >
                          <Receipt className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Open Receipt</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('track')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-700 text-emerald-800 dark:text-emerald-200 text-xs font-semibold"
                        >
                          <span>Track Status</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {chatBusy && (
                    <div className="chat-msg-enter flex flex-col items-start">
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5 px-0.5">
                        Talksy AI
                      </span>
                      <div className="rounded-2xl rounded-bl-sm px-4 py-3 bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2.5">
                        <span className="inline-flex items-center gap-1" aria-hidden="true">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-bounce [animation-delay:-0.25s]" />
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-bounce [animation-delay:-0.12s]" />
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-bounce" />
                        </span>
                        <span>Talksy AI is thinking &amp; updating your Project Request...</span>
                      </div>
                    </div>
                  )}

                  <div ref={chatEndRef} />
                </div>
              </div>

              {/* Hidden File Input */}
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg"
                onChange={(e) => {
                  handleFilesSelected(e.target.files);
                  triggerBriefSyncFlash({ requirements: true });
                  e.target.value = '';
                }}
                className="hidden"
                aria-hidden="true"
              />

              {/* Voice Input HUD & Notice */}
              {voiceActive && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mx-5 sm:mx-8 mb-2 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 px-3.5 py-2 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-blue-800 dark:text-blue-200">
                      Listening... Speak naturally
                    </p>
                    <p className="text-blue-600 dark:text-blue-300 truncate">
                      {voicePreview || 'Speak into your microphone now...'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={toggleVoiceInput}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-700 text-white font-semibold shrink-0"
                  >
                    <Square className="w-3 h-3" aria-hidden="true" />
                    <span>Done</span>
                  </button>
                </div>
              )}

              {talksyStatusNotice && (
                <div
                  role="status"
                  className="mx-5 sm:mx-8 mb-2 rounded-lg border border-amber-200 dark:border-amber-800/70 bg-amber-50/90 dark:bg-amber-950/40 px-3.5 py-2 flex items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-200"
                >
                  <span>{talksyStatusNotice}</span>
                  <button
                    type="button"
                    onClick={() => setTalksyStatusNotice(null)}
                    className="text-[11px] font-semibold underline shrink-0"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {voiceNotice && (
                <div className="mx-5 sm:mx-8 mb-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                  <span>{voiceNotice}</span>
                  <button
                    type="button"
                    onClick={() => setVoiceNotice(null)}
                    aria-label="Dismiss notice"
                    className="text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              {/* Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendChatMessage(chatInput);
                }}
                className="shrink-0 px-5 sm:px-8 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120]"
              >
                <div className="max-w-3xl mx-auto space-y-2">
                  {/* Live Attached Files Preview Bar */}
                  {draft.attachments.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {draft.attachments.map((att) => (
                        <span
                          key={att.name}
                          className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 dark:border-blue-800/80 bg-blue-50/70 dark:bg-blue-950/40 px-2 py-1 text-[11px] font-medium text-blue-800 dark:text-sky-300"
                        >
                          <Paperclip className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span className="truncate max-w-[180px]">{att.name}</span>
                          <span className="text-[10px] text-blue-600/70 dark:text-sky-400/70">
                            ({att.sizeLabel})
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveAttachment(att.name)}
                            aria-label={`Remove ${att.name}`}
                            className="text-blue-600/70 hover:text-red-500"
                          >
                            <X className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-end gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      aria-label="Attach Document or Specification"
                      title="Attach or drop files"
                      className="p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                    >
                      <Paperclip className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <label htmlFor="chat-scoping-input" className="sr-only">
                      Message Talksy AI
                    </label>
                    <textarea
                      ref={composerRef}
                      id="chat-scoping-input"
                      rows={1}
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          void sendChatMessage(chatInput);
                        }
                      }}
                      placeholder="Message Talksy AI about your idea, business, or goals..."
                      className="flex-1 resize-none rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm leading-snug focus:outline-none focus:ring-2 focus:ring-blue-600 max-h-[120px] overflow-y-auto"
                    />

                    <button
                      type="button"
                      onClick={toggleVoiceInput}
                      aria-label="Voice Input"
                      title="Voice Input"
                      className={`p-2.5 rounded-lg border transition-colors shrink-0 ${
                        voiceActive
                          ? 'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-600'
                          : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Mic className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <button
                      type="submit"
                      disabled={chatBusy || !chatInput.trim()}
                      aria-label="Send message"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-50 transition-colors shrink-0"
                    >
                      <ArrowUp className="w-4 h-4" aria-hidden="true" />
                      <span className="hidden sm:inline">Send</span>
                    </button>
                  </div>

                  <div className="hidden sm:flex items-center justify-between px-0.5 text-[11px] text-slate-400">
                    <span>Talksy AI &middot; Drag &amp; drop files anytime</span>
                    <span>Enter to send &middot; Shift + Enter for new line</span>
                  </div>
                </div>
              </form>
            </section>
          </div>
        </div>
      ) : (
        /* TRACK ACTIVE REQUEST TAB */
        <div className="no-print flex-1 min-h-0 overflow-y-auto">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void fetchTrackedStatus(trackRefId, trackToken);
            }}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 grid grid-cols-1 md:grid-cols-[1fr_1.4fr_auto] gap-4 items-end"
          >
            <div>
              <label htmlFor="track-ref" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Reference ID
              </label>
              <input
                id="track-ref"
                type="text"
                value={trackRefId}
                onChange={(e) => setTrackRefId(e.target.value)}
                placeholder="RVIT-2026-00001"
                className="w-full font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="track-token" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Client Tracking Token
              </label>
              <input
                id="track-token"
                type="text"
                value={trackToken}
                onChange={(e) => setTrackToken(e.target.value)}
                placeholder="Paste your tracking token issued at submission"
                className="w-full font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={trackLoading}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                <RefreshCw className={`w-4 h-4 ${trackLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>Refresh Status</span>
              </button>
              {trackRefId && trackToken && (
                <button
                  type="button"
                  onClick={() => void copyCredentials()}
                  aria-label="Copy Reference ID and Token"
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  {copiedToken ? (
                    <>
                      <ClipboardCheck className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" aria-hidden="true" />
                      <span>Copy Key</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </form>

          {trackError && (
            <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {trackError}
            </div>
          )}

          {trackedRecord ? (
            <div className="grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-6 items-start">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <p className="font-mono text-xs text-slate-500 dark:text-slate-400">Reference ID</p>
                    <h2 className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                      {trackedRecord.referenceId}
                    </h2>
                  </div>
                  <span
                    className={`rounded-lg border px-3 py-1 text-xs font-semibold ${
                      STATUS_STYLES[trackedRecord.status] || STATUS_STYLES.submitted
                    }`}
                  >
                    {STATUS_LABELS[trackedRecord.status] || trackedRecord.status}
                  </span>
                </div>

                <dl className="space-y-3 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Client &amp; Organization</dt>
                    <dd className="font-semibold text-slate-900 dark:text-white">
                      {trackedRecord.draft.clientName}
                      {trackedRecord.draft.organization ? ` · ${trackedRecord.draft.organization}` : ''}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Project Type &amp; Platform</dt>
                    <dd className="font-semibold text-slate-900 dark:text-white">
                      {trackedRecord.draft.projectType || trackedRecord.draft.recommendedService} &middot;{' '}
                      {trackedRecord.draft.recommendedPlatform}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Project Objective</dt>
                    <dd className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      {trackedRecord.draft.projectGoal}
                    </dd>
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div>
                      <dt className="text-xs text-slate-500 dark:text-slate-400">Timeline</dt>
                      <dd className="font-medium text-slate-900 dark:text-white tabular-nums">
                        {trackedRecord.draft.timeline || 'Discovery phase'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500 dark:text-slate-400">Deployment</dt>
                      <dd className="font-medium text-slate-900 dark:text-white">
                        {trackedRecord.draft.deploymentPreference}
                      </dd>
                    </div>
                  </div>
                </dl>

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span className="tabular-nums">
                    Updated {new Date(trackedRecord.updatedAt).toLocaleString()}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmedRecord(trackedRecord);
                        setReceiptModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      <Receipt className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Open Printable Receipt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('/admin')}
                      className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      <span>Engineering Console</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Engineering Pod Messages
                    </h3>
                  </div>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {trackedRecord.messages.length} entries
                  </span>
                </div>

                <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                  {trackedRecord.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-xl border p-3.5 text-sm space-y-1 ${
                        msg.sender === 'developer'
                          ? 'border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30'
                          : msg.sender === 'client'
                            ? 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070B14]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {msg.authorName}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {new Date(msg.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{msg.content}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSendFollowUp} className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <label htmlFor="client-followup" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Send Follow-up Note to RVITians Engineering Pod
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="client-followup"
                      type="text"
                      value={followUpText}
                      onChange={(e) => setFollowUpText(e.target.value)}
                      placeholder="Clarify integrations, compliance constraints, or schedule..."
                      className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <button
                      type="submit"
                      disabled={followUpBusy || !followUpText.trim()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-50 transition-colors"
                    >
                      <Send className="w-4 h-4" aria-hidden="true" />
                      <span>Reply</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-10 text-center space-y-3">
              <p className="text-base font-semibold text-slate-900 dark:text-white">
                No active project loaded yet
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-lg mx-auto">
                Enter your <span className="font-mono">RVIT-YYYY-XXXXX</span> reference ID and tracking token above, or switch to &ldquo;Scope New Project&rdquo; to build and submit a new project brief.
              </p>
            </div>
          )}
        </section>
        </div>
      )}

      {/* Interactive Edit & Review Modal */}
      <EditRequestModal
        key={editModalOpen ? 'open' : 'closed'}
        open={editModalOpen}
        draft={draft}
        onClose={() => setEditModalOpen(false)}
        onSave={(updated) => {
          setDraft(updated);
          setSubmitErrors({});
          setEditModalOpen(false);
        }}
        onReturnToChat={(updated) => {
          setDraft(updated);
          setEditModalOpen(false);
          setMobilePane('chat');
        }}
        onTriggerFileAttach={() => fileInputRef.current?.click()}
      />

      {/* Official RVIT Project Request Printable Receipt Modal */}
      <ProjectReceiptModal
        open={receiptModalOpen}
        record={confirmedRecord}
        sessionToken={trackToken}
        onClose={() => setReceiptModalOpen(false)}
        onTrackOnline={() => {
          setReceiptModalOpen(false);
          setActiveTab('track');
        }}
      />
    </div>
  );
}
