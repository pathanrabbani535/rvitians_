import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { withBasePath } from '../utils/basePath';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BellRing,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Cloud,
  Compass,
  Copy,
  ExternalLink,
  FileCheck2,
  FileText,
  LayoutGrid,
  Lightbulb,
  Lock,
  MessageSquare,
  Mic,
  Moon,
  Paperclip,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  RotateCcw,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Square,
  Sun,
  Upload,
  User,
  X,
} from 'lucide-react';
import talksyWelcomeBotImg from '../assets/talksy-welcome-bot.jpg';
import { TalksyAiPill } from '../components/TalksyAiPill';
import { EditRequestModal } from '../components/chat/EditRequestModal';
import { downloadReceiptHtml, ProjectReceiptModal } from '../components/chat/ProjectReceiptModal';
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
  parseHeuristicRequirements,
  validateProjectSubmission,
} from '../utils/rvitiansLogic';

interface ChatBoardPageProps {
  onNavigate: (
    route: AppRoute,
    options?: { focusId?: string; prefillService?: string; prefillDescription?: string },
  ) => void;
  onBack?: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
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
      "Hi! I'm **Talksy AI**, your project guide at **RVITians**. What are you hoping to build today?\n\nPick a starting direction below — or just say hello in your own words.",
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

export function ChatBoardPage({ onNavigate, onBack, theme, onToggleTheme }: ChatBoardPageProps) {
  const [localTheme, setLocalTheme] = useState<'light' | 'dark'>(() => {
    if (theme) return theme;
    try {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    } catch {
      return 'dark';
    }
  });
  const activeTheme = theme ?? localTheme;
  function handleToggleChatTheme() {
    if (onToggleTheme) {
      onToggleTheme();
      return;
    }
    const nextTheme = activeTheme === 'dark' ? 'light' : 'dark';
    setLocalTheme(nextTheme);
    try {
      document.documentElement.classList.toggle('dark', nextTheme === 'dark');
      window.localStorage.setItem('rvitians_theme', nextTheme);
    } catch {
      // ignore
    }
  }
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
  const [copiedTrackingId, setCopiedTrackingId] = useState(false);

  async function copyTrackingId(refId: string) {
    try {
      await navigator.clipboard.writeText(refId);
      setCopiedTrackingId(true);
      window.setTimeout(() => setCopiedTrackingId(false), 2200);
    } catch {
      setCopiedTrackingId(false);
    }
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
    if (messages.length > 1 || chatBusy || isDraftCompleteForScroll || confirmedRecord) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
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
    const optimistic = parseHeuristicRequirements(clean, prevDraftSnapshot);

    const userTurn: InteractiveChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: clean,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userTurn];
    setMessages(nextHistory);
    setDraft({
      ...optimistic.draft,
      attachments: prevDraftSnapshot.attachments,
    });
    setChatInput('');
    setChatBusy(true);
    setGuardrailNotice(
      optimistic.guardrailTriggered
        ? 'RVITians policy active: headcount, private rate cards, and internal credentials cannot be shared here.'
        : null,
    );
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
          draft: prevDraftSnapshot,
        }),
      });
      if (!res.headers.get('content-type')?.includes('application/json')) {
        throw new Error('Non-JSON response');
      }
      const data = (await res.json()) as RvitChatResponse & { error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Chat request failed');
      }

      const nextDraft: ScopedProjectDraft = {
        ...data.draft,
        attachments: prevDraftSnapshot.attachments,
      };
      setDraft(nextDraft);
      const nextStage = nextDraft.discoveryState?.stage || 'GREETING';
      const nextInLeadFlow =
        nextStage === 'LEAD_CAPTURE' ||
        nextStage === 'ENQUIRY_SUBMISSION' ||
        nextStage === 'COMPLETED';
      if (nextInLeadFlow) {
        setServicePickerOpen(false);
      }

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

      // Attach interactive Matched Service Card only during active project_scoping / quotation (never in advisory/greeting/lead capture)
      const nextMode = nextDraft.discoveryState?.conversationMode || (nextStage === 'GREETING' ? 'greeting' : 'project_scoping');
      const isAdvisoryOrGreeting = nextMode === 'advisory' || nextMode === 'greeting' || nextMode === 'support';
      const hasServiceNow = Boolean(nextDraft.projectType || nextDraft.projectGoal);
      const serviceNewlyMatched =
        !isAdvisoryOrGreeting &&
        !nextInLeadFlow &&
        hasServiceNow &&
        (!hadServiceBefore || nextDraft.recommendedService !== prevDraftSnapshot.recommendedService);
      const matchedOption = serviceNewlyMatched
        ? findServiceOptionByTitle(nextDraft.recommendedService)
        : undefined;

      // Offer interactive Step 1 audience choices only when explicitly unsure in scoping mode (never in advisory mode)
      const stillUnsure =
        !isAdvisoryOrGreeting &&
        !hasServiceNow &&
        /\b(not sure|don't know|dont know|help me|services|which service|guide me)\b/i.test(clean);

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

      // If all required enquiry fields are collected and visitor explicitly confirms submission or retry in chat
      const wantsAutoSubmit =
        !confirmedRecord &&
        Boolean(nextDraft.clientName && nextDraft.projectGoal && (nextDraft.email || nextDraft.phone)) &&
        (/^\s*(?:retry|try again|submit now|send enquiry|confirm\s*&?\s*send|avunu\s+pampandi|పంపండి)\s*[!.]*$/i.test(clean) ||
          (Boolean(prevDraftSnapshot.discoveryState?.readyToConfirmEnquiry || prevDraftSnapshot.discoveryState?.stage === 'ENQUIRY_SUBMISSION') &&
            /^(?:yes|yeah|yep|sure|confirm|confirmed|send it|submit|go ahead|ok|okay|avunu|cheyandi|pampandi|అవును|నిర్ధారించాను)\b/i.test(clean)));
      if (wantsAutoSubmit) {
        void submitProjectRequest(nextDraft, { fromChat: true });
      }
    } catch {
      const optStage = optimistic.draft.discoveryState?.stage || 'GREETING';
      const optInLeadFlow =
        optStage === 'LEAD_CAPTURE' ||
        optStage === 'ENQUIRY_SUBMISSION' ||
        optStage === 'COMPLETED';
      const fallbackOption =
        !optInLeadFlow &&
        Boolean(optimistic.draft.projectType || optimistic.draft.projectGoal) &&
        (!hadServiceBefore || optimistic.draft.recommendedService !== prevDraftSnapshot.recommendedService)
          ? findServiceOptionByTitle(optimistic.draft.recommendedService)
          : undefined;
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          content: optimistic.reply,
          timestamp: new Date().toISOString(),
          matchedServiceCard: fallbackOption,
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

  async function submitProjectRequest(currentDraft = draft, options?: { fromChat?: boolean }) {
    setSubmitGlobalError(null);
    const check = validateProjectSubmission(currentDraft);
    if (!check.valid) {
      setSubmitErrors(check.errors);
      if (options?.fromChat) {
        const missingFields = Object.values(check.errors).join(' ');
        setMessages((prev) => [
          ...prev,
          {
            id: `ai-val-${Date.now()}`,
            role: 'assistant',
            content: `Before I submit your enquiry to RVITians, could you complete this detail? ${missingFields}`,
            timestamp: new Date().toISOString(),
          },
        ]);
      } else {
        setEditModalOpen(true);
      }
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
      if (!res.headers.get('content-type')?.includes('application/json')) {
        throw new Error('Enquiry API is unavailable in static preview mode.');
      }
      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (data.errors) setSubmitErrors(data.errors);
        const errMsg = data.error || 'Unable to log project request right now.';
        setSubmitGlobalError(errMsg);
        setDraft((prev) => ({
          ...prev,
          discoveryState: { ...prev.discoveryState, submissionStatus: 'failed' },
        }));
        const isTeErr = currentDraft.discoveryState?.preferredLanguage === 'te';
        setMessages((prev) => [
          ...prev,
          {
            id: `ai-submit-err-${Date.now()}`,
            role: 'assistant',
            content: isTeErr
              ? `క్షమించండి అండి, మీ ఎంక్వైరీని ఇప్పుడే పంపలేకపోయాము (${errMsg}). దయచేసి వివరాలను పరిశీలించి **Retry Submission** పై క్లిక్ చేయండి.`
              : `I couldn't submit your enquiry yet (${errMsg}). You can fix the detail or click **Retry Submission** below when ready.`,
            timestamp: new Date().toISOString(),
          },
        ]);
        return;
      }

      setTrackRefId(data.referenceId);
      setTrackToken(data.sessionToken || '');
      setTrackedRecord(data.record);
      setConfirmedRecord(data.record);
      setServicePickerOpen(false);
      setDraft((prev) => ({
        ...prev,
        discoveryState: {
          ...prev.discoveryState,
          stage: 'COMPLETED',
          submissionStatus: 'submitted',
        },
      }));
      setReceiptModalOpen(true);
      try {
        downloadReceiptHtml(data.record, data.sessionToken || '', 1);
      } catch {
        // ignore download block in headless/restricted environments
      }
      const isTe = currentDraft.discoveryState?.preferredLanguage === 'te';
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-submit-ok-${Date.now()}`,
          role: 'assistant',
          content: isTe
            ? `మీ ప్రాజెక్ట్ ఎంక్వైరీ విజయవంతంగా సమర్పించబడింది అండి! మీ అధికారిక Tracking ID **${data.referenceId}** — దీనితో మీరు **Track Request** లో మీ ప్రాజెక్ట్ స్టేటస్‌ను ఎప్పుడైనా ట్రాక్ చేయవచ్చు. మీ రసీదు ఆటోమేటిక్‌గా డౌన్‌లోడ్ చేయబడింది మరియు స్క్రీన్‌పై చూపబడింది. **మా RVITians బృందం కొన్ని నిమిషాల్లోనే మిమ్మల్ని సంప్రదిస్తుంది!**`
            : `Your project enquiry is confirmed! Your Tracking ID is **${data.referenceId}** — use this ID anytime in **Track Request** to track your live project status.\n\nYour official receipt has been downloaded automatically and is displayed on screen. **Our RVITians team will get in contact with you within a few minutes!**`,
          timestamp: new Date().toISOString(),
        },
      ]);
      try {
        window.sessionStorage.setItem(
          SESSION_TRACK_KEY,
          JSON.stringify({ referenceId: data.referenceId, sessionToken: data.sessionToken || '' }),
        );
      } catch {
        // ignore storage failures
      }
    } catch {
      const netErr = 'Unable to reach the RVITians enquiry server right now.';
      setSubmitGlobalError(netErr);
      setDraft((prev) => ({
        ...prev,
        discoveryState: { ...prev.discoveryState, submissionStatus: 'failed' },
      }));
      const isTeNet = currentDraft.discoveryState?.preferredLanguage === 'te';
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-submit-net-${Date.now()}`,
          role: 'assistant',
          content: isTeNet
            ? 'క్షమించండి అండి, సర్వర్‌ను సంప్రదించడంలో ఇబ్బంది ఎదురైంది. దయచేసి **Retry Submission** పై క్లిక్ చేయండి — మీ వివరాలు ఎడమవైపు భద్రంగా ఉన్నాయి.'
            : `${netErr} Please check your connection and click **Retry Submission** (or type **retry**) — your details are still safely kept on the left.`,
          timestamp: new Date().toISOString(),
        },
      ]);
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

  const activeStage = draft.discoveryState?.stage || 'GREETING';
  const isInLeadFlow =
    Boolean(confirmedRecord) ||
    activeStage === 'LEAD_CAPTURE' ||
    activeStage === 'ENQUIRY_SUBMISSION' ||
    activeStage === 'COMPLETED';
  const serviceMatched = Boolean(draft.projectType || draft.projectGoal || draft.features.length > 0);
  const stepServiceDone = serviceMatched;
  const stepGoalDone = draft.projectGoal.trim().length >= 8;
  const stepNameDone = Boolean(draft.clientName.trim());
  const stepContactDone = Boolean(draft.email.trim() && draft.phone.trim());
  const readinessSteps = [
    {
      key: 'service',
      label: 'Service',
      done: stepServiceDone,
      onClick: () => {
        if (!isInLeadFlow) setServicePickerOpen(true);
      },
    },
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
    <div className="bg-[radial-gradient(ellipse_at_top_left,_#DBEAFE_0%,_#EEF2FF_42%,_#E0F2FE_78%,_#F0F9FF_100%)] dark:bg-none dark:bg-gradient-to-br dark:from-[#040814] dark:via-[#060D1E] dark:to-[#08132B] h-full flex flex-col overflow-hidden transition-colors duration-300">
      {/* Full-Width Top Bar */}
      <section className="no-print shrink-0 border-b border-blue-200/80 dark:border-slate-800/90 bg-white/90 dark:bg-[#070D1D]/90 backdrop-blur-md py-2.5 px-4 sm:px-6 shadow-[0_2px_16px_-6px_rgba(37,99,235,0.12)] dark:shadow-none">
        <div className="max-w-[1600px] mx-auto w-full flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="inline-flex items-center gap-2 shrink-0 pr-1"
              aria-label="RVITians Home"
            >
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-sky-400 text-white font-display text-xs font-extrabold tracking-tight shadow-[0_4px_14px_rgba(37,99,235,0.35)]">
                RV
              </span>
              <span className="font-display text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white hidden sm:inline">
                RVITians
              </span>
            </a>

            <button
              type="button"
              onClick={() => (onBack ? onBack() : onNavigate('/'))}
              aria-label="Back to website"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-2xs transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>

            <TalksyAiPill size="sm" label="Talksy AI" className="shrink-0" />

            <span className="hidden md:block h-5 w-px bg-slate-200 dark:bg-slate-800 shrink-0" aria-hidden="true" />

            <div className="min-w-0 hidden md:block">
              <h1 className="text-sm sm:text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                Project Guide by RVITians
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Build smarter. Grow faster.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleChatTheme}
              aria-label={activeTheme === 'dark' ? 'Switch to Bright Mode' : 'Switch to Dark Mode'}
              title={activeTheme === 'dark' ? 'Switch to Bright Mode' : 'Switch to Dark Mode'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-blue-200 dark:border-slate-700 bg-blue-50/80 dark:bg-slate-900 text-xs font-semibold text-blue-800 dark:text-slate-200 hover:bg-blue-100 dark:hover:bg-slate-800 shadow-2xs transition-colors"
            >
              {activeTheme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  <span className="hidden sm:inline">Bright</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-indigo-600" aria-hidden="true" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleResetConsultation}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-2xs transition-colors"
              title="New Consultation"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">New Chat</span>
            </button>

            <div
              className="flex items-center gap-1.5"
              role="tablist"
              aria-label="Scoping Chatboard Modes"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'scope'}
                onClick={() => setActiveTab('scope')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'scope'
                    ? 'bg-[#0B1733] dark:bg-blue-600 text-white shadow-sm'
                    : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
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
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'track'
                    ? 'bg-[#0B1733] dark:bg-blue-600 text-white shadow-sm'
                    : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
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

          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[355px_1fr] xl:grid-cols-[375px_1fr] gap-0 w-full items-stretch overflow-hidden">
            {/* LEFT PANE: Adaptive Bright / Midnight-Navy Project Request Card */}
            <aside
              aria-label="Project Request Builder"
              className={`${
                mobilePane === 'builder' ? 'flex' : 'hidden lg:flex'
              } flex-col h-full min-h-0 bg-gradient-to-b from-white via-[#F5F8FF] to-[#EEF4FF] dark:from-[#0D1E42] dark:via-[#0B1836] dark:to-[#081229] text-slate-900 dark:text-white lg:border-r border-blue-200/80 dark:border-[#1E3566]/80 overflow-hidden transition-colors duration-300`}
            >
              {/* Sidebar Header + Interactive 4-Step Progress Bar */}
              <div className="shrink-0 px-4 py-2.5 border-b border-blue-200/80 dark:border-[#1A2F5E]/80 bg-white/90 dark:bg-[#0E2046]/70 space-y-2">
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-sky-500 text-white flex items-center justify-center shrink-0 shadow-[0_4px_14px_rgba(37,99,235,0.28)]"
                    >
                      <FileText className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="text-[13px] font-bold tracking-tight text-slate-900 dark:text-white">
                          Project Request
                        </h2>
                        {syncBadgeVisible && (
                          <span className="text-[10px] font-semibold text-blue-600 dark:text-sky-300">
                            &middot; Updated live
                          </span>
                        )}
                      </div>
                      <p className="text-[10.5px] text-slate-500 dark:text-sky-200/75 leading-tight truncate">
                        {briefSubtitle}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wider shrink-0 ${
                      builderStatus === 'Confirmed'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-400/40'
                        : builderStatus === 'Ready'
                          ? 'bg-sky-50 text-sky-700 border-sky-300 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-400/40'
                          : 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-[#12244A] dark:text-amber-300 dark:border-amber-400/35'
                    }`}
                    data-testid="request-status-badge"
                  >
                    <span
                      aria-hidden="true"
                      className={`w-1.5 h-1.5 rounded-full ${
                        builderStatus === 'Confirmed'
                          ? 'bg-emerald-500 dark:bg-emerald-400'
                          : builderStatus === 'Ready'
                            ? 'bg-sky-500 dark:bg-sky-400'
                            : 'bg-amber-500 dark:bg-amber-400'
                      }`}
                    />
                    {builderStatus}
                  </span>
                </div>

                {/* Interactive 4-Step Readiness Tracker */}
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
                        className={`h-1 rounded-full transition-colors ${
                          step.done
                            ? isBriefReadyToSubmit
                              ? 'bg-emerald-500 dark:bg-emerald-400'
                              : 'bg-blue-600 dark:bg-sky-400'
                            : 'bg-slate-200 group-hover:bg-blue-200 dark:bg-[#192D5A] dark:group-hover:bg-[#24407A]'
                        }`}
                      />
                      <span
                        className={`mt-1 flex items-center gap-1 text-[10px] font-semibold transition-colors ${
                          step.done
                            ? 'text-slate-900 dark:text-white'
                            : 'text-slate-500 group-hover:text-blue-600 dark:text-slate-400 dark:group-hover:text-sky-300'
                        }`}
                      >
                        {step.done && (
                          <Check
                            className={`w-2.5 h-2.5 shrink-0 ${
                              isBriefReadyToSubmit ? 'text-emerald-600 dark:text-emerald-400' : 'text-blue-600 dark:text-sky-400'
                            }`}
                          />
                        )}
                        <span className="truncate">{step.label}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Compact Specification Sections (Fit Without Scroll) */}
              <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-blue-100/90 dark:divide-[#1A2F5E]/80">
                {/* 01. About You (Click-to-Edit Inline) */}
                <div className={`px-4 py-2.5 space-y-1.5 ${syncedSections.client ? 'brief-sync-flash' : ''}`}>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-900 dark:text-white">
                      <User className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                      <span>About You</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditModalOpen(true)}
                      className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-blue-600 hover:text-blue-700 dark:text-sky-300 dark:hover:text-sky-200 hover:underline"
                    >
                      <span>Edit all</span>
                      <Pencil className="w-2.5 h-2.5" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-x-2.5 gap-y-1.5 text-[11px]">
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
                          <span className="text-slate-500 dark:text-slate-400 block text-[10px] font-medium leading-tight">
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
                              className="mt-0.5 w-full rounded-md border border-blue-400 dark:border-sky-400 bg-white dark:bg-[#102249] px-1.5 py-0.5 text-[11px] font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500/40 dark:focus:ring-sky-400/50"
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => startInlineEdit(item.field)}
                              className="group w-full flex items-center justify-between gap-1 rounded-md px-1 py-0.5 -mx-1 text-left hover:bg-blue-50 dark:hover:bg-white/5 transition-colors"
                            >
                              <span
                                className={`block truncate ${
                                  value ? 'font-semibold text-slate-900 dark:text-white' : 'text-slate-400'
                                } ${item.field === 'phone' ? 'tabular-nums' : ''}`}
                                data-testid={item.testId}
                              >
                                {value || item.emptyText}
                              </span>
                              <Pencil
                                className="w-2.5 h-2.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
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
                <div className={`px-4 py-2.5 space-y-1.5 ${syncedSections.scope ? 'brief-sync-flash' : ''}`}>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-900 dark:text-white">
                      <Lightbulb className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 shrink-0" aria-hidden="true" />
                      <span>Your Project Vision</span>
                    </span>
                    {!isInLeadFlow ? (
                      <button
                        type="button"
                        onClick={() => setServicePickerOpen((v) => !v)}
                        className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-blue-600 hover:text-blue-700 dark:text-sky-300 dark:hover:text-sky-200 hover:underline"
                      >
                        <span>{servicePickerOpen ? 'Close' : serviceMatched ? 'Change' : 'Browse'}</span>
                        {!servicePickerOpen && <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                        <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                        <span>Locked</span>
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5 text-[11px]">
                    {draft.projectTitle && (
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 text-[10px] font-medium block leading-tight">
                          Project Name
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white block truncate">
                          {draft.projectTitle}
                        </span>
                      </div>
                    )}

                    {/* Interactive Service Selector */}
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 text-[10px] font-medium block leading-tight">
                        Best-Fit RVITians Service
                      </span>
                      <button
                        type="button"
                        disabled={isInLeadFlow}
                        onClick={() => {
                          if (!isInLeadFlow) setServicePickerOpen((v) => !v);
                        }}
                        aria-expanded={servicePickerOpen && !isInLeadFlow}
                        className={`mt-1 w-full flex items-center justify-between gap-2 rounded-lg border border-blue-200 dark:border-[#243E75] bg-white dark:bg-[#102249]/95 px-2.5 py-1.5 text-left transition-colors ${
                          isInLeadFlow ? 'opacity-90 cursor-default' : 'hover:border-blue-400 dark:hover:border-sky-400/70'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <Sparkles className="w-3 h-3 text-blue-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                          <span
                            className={`truncate ${
                              serviceMatched ? 'font-bold text-blue-700 dark:text-sky-300' : 'text-slate-500 dark:text-slate-300'
                            }`}
                            data-testid="brief-project-type"
                          >
                            {serviceMatched ? draft.recommendedService : "We'll match the best fit — or pick one"}
                          </span>
                        </span>
                        {!isInLeadFlow && (
                          <ChevronDown
                            className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
                              servicePickerOpen ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                          />
                        )}
                      </button>

                      {servicePickerOpen && !isInLeadFlow && (
                        <div className="mt-1 max-h-44 overflow-y-auto rounded-lg border border-blue-200 dark:border-[#243E75] bg-white dark:bg-[#0B1836] divide-y divide-blue-100 dark:divide-[#1A2F5E] shadow-xl">
                          {RVIT_SERVICE_OPTIONS.map((opt) => {
                            const selected = serviceMatched && draft.recommendedService === opt.title;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => handleSelectServiceDirectly(opt)}
                                className={`w-full text-left px-2.5 py-1.5 transition-colors ${
                                  selected ? 'bg-blue-50 dark:bg-blue-600/25' : 'hover:bg-slate-50 dark:hover:bg-white/5'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className={`text-[11px] font-semibold ${
                                      selected ? 'text-blue-700 dark:text-sky-300' : 'text-slate-900 dark:text-white'
                                    }`}
                                  >
                                    {opt.title}
                                  </span>
                                  {selected && <Check className="w-3 h-3 text-blue-600 dark:text-sky-400 shrink-0" />}
                                </div>
                                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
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
                      <span className="text-slate-500 dark:text-slate-400 text-[10px] font-medium block leading-tight">
                        What You&apos;re Building
                      </span>
                      {editingField === 'projectGoal' ? (
                        <textarea
                          autoFocus
                          rows={2}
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
                          className="mt-1 w-full rounded-lg border border-blue-400 dark:border-sky-400 bg-white dark:bg-[#102249] px-2 py-1.5 text-[11px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500/40 dark:focus:ring-sky-400/50 resize-none"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => startInlineEdit('projectGoal')}
                          className="group mt-1 w-full rounded-lg border border-blue-200/80 dark:border-[#1E3566]/70 bg-white/90 dark:bg-[#0F2044]/60 hover:border-blue-400 dark:hover:border-sky-400/50 px-2.5 py-1.5 text-left transition-colors flex items-start justify-between gap-2"
                        >
                          <p
                            className={`leading-snug line-clamp-2 ${
                              draft.projectGoal ? 'text-slate-900 dark:text-white font-medium' : 'text-slate-400 dark:text-slate-300/80'
                            }`}
                            data-testid="brief-project-goal"
                          >
                            {draft.projectGoal ||
                              "Share what you're imagining with Talksy AI — or tap here to tell in your own words."}
                          </p>
                          <Pencil
                            className="w-3 h-3 text-blue-500/75 dark:text-sky-400/75 group-hover:text-blue-600 dark:group-hover:text-sky-300 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* 03. Key Features List */}
                <div className={`px-4 py-2.5 space-y-1.5 ${syncedSections.requirements ? 'brief-sync-flash' : ''}`}>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-900 dark:text-white">
                      <LayoutGrid className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                      <span>Key Features</span>
                    </span>
                    <span className="font-mono text-[10.5px] font-semibold text-blue-600 dark:text-sky-300/80 tabular-nums">
                      {draft.features.length}
                    </span>
                  </div>

                  {draft.features.length > 0 ? (
                    <ul className="space-y-1">
                      {draft.features.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-center justify-between gap-2 rounded-lg bg-white dark:bg-[#102249]/90 border border-blue-200/80 dark:border-[#243E75] px-2 py-1 text-[11px] text-slate-800 dark:text-slate-100"
                        >
                          <span className="flex items-center gap-1.5 min-w-0">
                            <CheckCircle2 className="w-3 h-3 text-emerald-500 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                            <span className="truncate">{feat}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveFeature(feat)}
                            aria-label={`Remove ${feat}`}
                            className="text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 shrink-0"
                          >
                            <X className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[11px] text-slate-500 dark:text-slate-300/80 leading-snug">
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
                      placeholder="Add a feature you'd like..."
                      className="flex-1 rounded-lg border border-blue-200 dark:border-[#243E75] bg-white dark:bg-[#102249] text-slate-900 dark:text-white placeholder:text-slate-400 px-2.5 py-1.5 text-[11px] focus:outline-none focus:ring-1 focus:ring-blue-500/40 dark:focus:ring-sky-400/50"
                    />
                    <button
                      type="button"
                      onClick={handleAddFeature}
                      aria-label="Add requirement item"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-sky-500 hover:brightness-110 text-[11px] font-bold text-white shadow-sm transition-all shrink-0"
                    >
                      <Plus className="w-3 h-3" aria-hidden="true" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>

                {/* 04. Timeline, Budget & Files */}
                {(draft.additionalRequirements ||
                  draft.attachments.length > 0 ||
                  draft.timeline ||
                  draft.budgetRange ||
                  serviceMatched) && (
                  <div className="px-4 py-2.5 space-y-1.5 text-[11px]">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300 block">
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
                            <span className="text-slate-500 dark:text-slate-400 block text-[10px] font-medium leading-tight">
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
                                className="mt-0.5 w-full rounded-md border border-blue-400 dark:border-sky-400 bg-white dark:bg-[#102249] px-1.5 py-0.5 text-[11px] text-slate-900 dark:text-white focus:outline-none"
                              />
                            ) : (
                              <button
                                type="button"
                                onClick={() => startInlineEdit(item.field)}
                                className="group w-full flex items-center justify-between gap-1 rounded-md px-1 py-0.5 -mx-1 text-left hover:bg-blue-50 dark:hover:bg-white/5 transition-colors"
                              >
                                <span
                                  className={`truncate tabular-nums ${
                                    val ? 'font-semibold text-slate-900 dark:text-white' : 'text-slate-400'
                                  }`}
                                >
                                  {val || item.emptyText}
                                </span>
                                <Pencil
                                  className="w-2.5 h-2.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                                  aria-hidden="true"
                                />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {draft.additionalRequirements && (
                      <p className="text-slate-600 dark:text-slate-300 leading-snug">
                        <strong className="text-slate-900 dark:text-white">Notes:</strong>{' '}
                        {draft.additionalRequirements}
                      </p>
                    )}

                    {draft.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {draft.attachments.map((att) => (
                          <span
                            key={att.name}
                            className="inline-flex items-center gap-1 rounded-md border border-blue-200 dark:border-[#243E75] bg-white dark:bg-[#102249] px-1.5 py-0.5 text-[10px] text-slate-700 dark:text-slate-200"
                          >
                            <Paperclip className="w-2.5 h-2.5 text-blue-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                            <span className="truncate max-w-[120px]">{att.name}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveAttachment(att.name)}
                              aria-label={`Remove ${att.name}`}
                              className="text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 shrink-0"
                            >
                              <X className="w-2.5 h-2.5" aria-hidden="true" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {submitGlobalError && (
                  <div className="px-4 py-2 bg-rose-50 dark:bg-rose-950/60 text-[11px] text-rose-700 dark:text-rose-200">
                    {submitGlobalError}
                  </div>
                )}

                {Object.keys(submitErrors).length > 0 && (
                  <div className="px-4 py-2 bg-rose-50 dark:bg-rose-950/60 text-[11px] text-rose-700 dark:text-rose-200 space-y-0.5">
                    {Object.values(submitErrors).map((err) => (
                      <p key={err}>{err}</p>
                    ))}
                  </div>
                )}
              </div>

              {/* Anchored Action Footer */}
              <div className="shrink-0 px-4 py-2.5 border-t border-blue-200/80 dark:border-[#1A2F5E]/80 bg-white/95 dark:bg-[#09142C]/95 space-y-1.5">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditModalOpen(true)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg border border-blue-200 dark:border-[#2A457E] bg-blue-50/80 dark:bg-[#0F2147] hover:bg-blue-100 dark:hover:bg-[#162C5C] text-[11px] font-semibold text-blue-900 dark:text-white transition-colors"
                  >
                    <Pencil className="w-3 h-3" aria-hidden="true" />
                    <span>Edit Request</span>
                  </button>

                  {confirmedRecord && (
                    <button
                      type="button"
                      onClick={() => setReceiptModalOpen(true)}
                      className="inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg border border-emerald-400/70 dark:border-emerald-500/60 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors"
                    >
                      <Receipt className="w-3 h-3" aria-hidden="true" />
                      <span>Receipt</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void submitProjectRequest(draft)}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-gradient-to-r from-blue-600 via-blue-500 to-sky-500 hover:brightness-110 text-white text-xs font-bold tracking-wide disabled:opacity-60 transition-all shadow-[0_8px_22px_-8px_rgba(37,99,235,0.55)] dark:shadow-[0_8px_22px_-8px_rgba(37,99,235,0.7)]"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{submitting ? 'Sending to RVITians...' : 'Confirm & Send to RVITians'}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </aside>

            {/* RIGHT PANE: Interactive Full-Bleed Conversation Stream & Floating Composer */}
            <section
              aria-label="Talksy AI Chat"
              onDragOver={handleChatDragOver}
              onDragLeave={handleChatDragLeave}
              onDrop={handleChatDrop}
              className={`${
                mobilePane === 'chat' ? 'flex' : 'hidden lg:flex'
              } relative flex-col h-full min-h-0 overflow-hidden`}
            >
              {/* Drag-and-Drop Overlay */}
              {isDraggingFile && (
                <div className="absolute inset-0 z-20 rounded-2xl bg-blue-600/10 dark:bg-blue-950/75 backdrop-blur-[2px] flex items-center justify-center p-6 pointer-events-none">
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
                <div className="shrink-0 mb-2 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 px-4 py-2.5 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200">
                  <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{guardrailNotice}</span>
                </div>
              )}

              {/* Message Stream */}
              <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-3" role="log" aria-live="polite">
                <div className="max-w-4xl mx-auto space-y-3">
                  {messages.map((turn, idx) => {
                    const isLatestTurn = idx === messages.length - 1 && !chatBusy;
                    const showChoices =
                      turn.role === 'assistant' && isLatestTurn && turn.choices && turn.choices.length > 0;
                    const serviceCard = turn.matchedServiceCard;
                    const isWelcomeCard = turn.id === 'ai-welcome-initial' && turn.role === 'assistant';

                    return (
                      <div
                        key={turn.id}
                        className={`chat-msg-enter flex flex-col ${
                          turn.role === 'user' ? 'items-end' : 'items-start'
                        }`}
                      >
                        {isWelcomeCard ? (
                          <div className="relative w-full overflow-hidden rounded-2xl border border-blue-200/80 dark:border-sky-500/25 bg-gradient-to-r from-white via-[#F3F8FF] to-[#D6E7FF] dark:from-[#0C1732] dark:via-[#101F42] dark:to-[#152B58] shadow-[0_14px_34px_-20px_rgba(37,99,235,0.24)] p-4 sm:p-5">
                            {/* Right-edge 3D Talksy AI Mascot Illustration */}
                            <div
                              aria-hidden="true"
                              className="hidden sm:block absolute inset-y-0 right-0 w-[210px] md:w-[260px] pointer-events-none select-none overflow-hidden"
                            >
                              <img
                                src={talksyWelcomeBotImg}
                                alt=""
                                className="talksy-bot-float h-full w-full object-cover object-center [mask-image:linear-gradient(to_right,transparent_0%,black_32%,black_100%)] dark:opacity-85"
                              />
                              <div className="hidden dark:block absolute inset-0 bg-gradient-to-r from-[#101F42] via-[#101F42]/35 to-transparent" />
                            </div>

                            <div className="relative z-10 max-w-xl space-y-2.5">
                              <div className="flex items-center gap-2">
                                <TalksyAiPill size="sm" label="Talksy AI" />
                                <span className="inline-flex items-center gap-1 rounded-full bg-white/85 dark:bg-[#0A142B]/80 border border-blue-200/70 dark:border-sky-500/25 px-2.5 py-0.5 text-[10.5px] font-medium text-slate-600 dark:text-slate-300">
                                  <MessageSquare className="w-3 h-3 text-blue-600 dark:text-sky-400" aria-hidden="true" />
                                  <span>Guided Scoping</span>
                                </span>
                              </div>

                              <h2 className="font-display text-base sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-snug">
                                Hi there! I&apos;m Talksy AI, your project guide at RVITians.
                              </h2>

                              <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-lg">
                                Tell me a little about your business or what you&apos;re hoping to build, and we&apos;ll shape your <strong className="text-slate-900 dark:text-white">Project Request</strong> together on the left.
                              </p>

                              <div className="inline-flex items-center gap-2 rounded-full bg-white/95 dark:bg-[#0A142B]/85 border border-blue-100 dark:border-sky-500/25 px-3 py-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200 shadow-2xs">
                                <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
                                <span>Pick a starting direction below — or just say hello in your own words.</span>
                                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                              </div>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2 mb-1 px-0.5">
                              <span className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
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
                              className={`relative max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                                turn.role === 'user'
                                  ? 'bg-gradient-to-r from-blue-600 to-sky-500 text-white rounded-br-sm shadow-sm'
                                  : 'bg-white/95 dark:bg-[#0B1120] border border-blue-100 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-bl-sm shadow-xs'
                              }`}
                            >
                              <FormattedChatText content={turn.content} />

                              {/* Inline Matched RVITians Service Interactive Card (hidden once lead capture begins) */}
                              {serviceCard && !isInLeadFlow && (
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
                                    {!isInLeadFlow && (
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
                                    )}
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
                            </div>
                          </>
                        )}

                        {/* Interactive Guided Choice Cards */}
                        {showChoices && (
                          <div className={`mt-2.5 w-full ${isWelcomeCard ? '' : 'max-w-[85%]'} grid grid-cols-1 sm:grid-cols-2 gap-2.5`}>
                            {turn.choices!.map((choice) => {
                              const isGuideMe = choice.action === 'wizard-start';
                              const choiceBadge =
                                choice.id === 'path-web'
                                  ? { Icon: ShoppingCart, box: 'bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-sky-400' }
                                  : choice.id === 'path-mobile'
                                    ? { Icon: Smartphone, box: 'bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400' }
                                    : choice.id === 'path-erp'
                                      ? { Icon: Settings, box: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400' }
                                      : choice.id === 'path-ai-cloud'
                                        ? { Icon: Cloud, box: 'bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-400' }
                                        : null;

                              return (
                                <button
                                  key={choice.id}
                                  type="button"
                                  onClick={() => handleGuidedChoiceClick(choice)}
                                  className={`group text-left rounded-xl border px-3.5 py-2.5 transition-all flex items-center justify-between gap-2.5 ${
                                    isGuideMe
                                      ? 'sm:col-span-2 border-blue-200/90 dark:border-sky-500/30 bg-gradient-to-r from-[#EEF5FF] to-[#DFECFF] dark:from-[#0E1E40] dark:to-[#132954] hover:border-blue-400 shadow-xs'
                                      : 'border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-[#0B1120] hover:border-blue-400 dark:hover:border-sky-500 shadow-[0_6px_18px_-14px_rgba(15,23,42,0.12)] hover:shadow-sm'
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    {isGuideMe ? (
                                      <span className="w-8 h-8 rounded-lg bg-white dark:bg-[#162C5C] border border-blue-200 dark:border-sky-500/30 text-blue-600 dark:text-sky-400 flex items-center justify-center shrink-0 shadow-2xs">
                                        <Sparkles className="w-4 h-4" aria-hidden="true" />
                                      </span>
                                    ) : choiceBadge ? (
                                      <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${choiceBadge.box}`}>
                                        <choiceBadge.Icon className="w-4 h-4" aria-hidden="true" />
                                      </span>
                                    ) : null}

                                    <div className="min-w-0">
                                      <p
                                        className={`text-xs font-bold leading-snug ${
                                          isGuideMe
                                            ? 'text-slate-900 dark:text-white'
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
                                  </div>

                                  {isGuideMe ? (
                                    <span className="w-7 h-7 rounded-full bg-gradient-to-r from-blue-600 to-sky-500 text-white flex items-center justify-center shrink-0 shadow-sm group-hover:translate-x-0.5 transition-transform">
                                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                                    </span>
                                  ) : (
                                    <ArrowRight
                                      className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-sky-400 transition-transform group-hover:translate-x-0.5"
                                      aria-hidden="true"
                                    />
                                  )}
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
                    <div className="chat-msg-enter rounded-2xl border border-blue-200 dark:border-blue-800/80 bg-blue-50/90 dark:bg-blue-950/35 p-4 flex flex-wrap items-center justify-between gap-3">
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
                          className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                        >
                          Review Brief
                        </button>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void submitProjectRequest(draft)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 hover:brightness-110 text-white text-xs font-bold transition-all disabled:opacity-60"
                        >
                          <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{submitting ? 'Sending...' : 'Confirm & Send'}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {submitGlobalError && !confirmedRecord && !chatBusy && (
                    <div className="chat-msg-enter rounded-2xl border border-rose-200 dark:border-rose-800/80 bg-rose-50/90 dark:bg-rose-950/35 p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5 text-xs">
                        <p className="font-bold text-rose-900 dark:text-rose-200">
                          Enquiry could not be submitted
                        </p>
                        <p className="text-rose-700 dark:text-rose-300">
                          {submitGlobalError}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void submitProjectRequest(draft, { fromChat: true })}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold transition-colors disabled:opacity-60"
                      >
                        <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{submitting ? 'Retrying...' : 'Retry Submission'}</span>
                      </button>
                    </div>
                  )}

                  {confirmedRecord && (
                    <div className="chat-msg-enter rounded-2xl border border-emerald-300/90 dark:border-emerald-700/80 bg-gradient-to-br from-emerald-50 via-white to-sky-50 dark:from-emerald-950/50 dark:via-[#0B162C] dark:to-sky-950/40 p-4 sm:p-5 shadow-[0_12px_32px_-12px_rgba(16,185,129,0.28)] space-y-3.5">
                      {/* Live Team Contacting Banner */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-600/15 dark:bg-emerald-500/20 border border-emerald-500/40 px-3 py-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                          <span className="relative flex h-2 w-2" aria-hidden="true">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                          </span>
                          <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>RVITians Team Notified — Contacting You Within a Few Minutes</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Est. reply: ~2–5 mins</span>
                        </span>
                      </div>

                      {/* Tracking ID + Reminder */}
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200/80 dark:border-emerald-800/70 bg-white/80 dark:bg-[#070E1D]/80 px-3.5 py-2.5">
                        <div className="space-y-0.5 text-xs">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                              Your Tracking ID:
                            </span>
                            <span className="font-mono text-sm font-extrabold text-blue-700 dark:text-sky-300 select-all">
                              {confirmedRecord.referenceId}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300">
                            Save this ID — use it anytime in <strong>Track Request</strong> to check your live project status.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void copyTrackingId(confirmedRecord.referenceId)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 dark:border-sky-800 bg-blue-50 dark:bg-sky-950/60 text-blue-700 dark:text-sky-300 text-xs font-bold hover:bg-blue-100 dark:hover:bg-sky-900/60 transition-colors"
                        >
                          {copiedTrackingId ? (
                            <>
                              <ClipboardCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                              <span className="text-emerald-700 dark:text-emerald-300">Copied ID!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Copy Tracking ID</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Interactive 3-Step Live Progress Strip */}
                      <div className="grid grid-cols-3 gap-2 text-[11px]">
                        <div className="rounded-lg bg-emerald-600/10 dark:bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1.5 font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">1. Receipt Downloaded</span>
                        </div>
                        <div className="rounded-lg bg-blue-600/10 dark:bg-blue-500/15 border border-blue-500/30 px-2.5 py-1.5 font-semibold text-blue-800 dark:text-sky-300 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 shrink-0 animate-pulse" aria-hidden="true" />
                          <span className="truncate">2. Pod Reviewing Now</span>
                        </div>
                        <div className="rounded-lg bg-indigo-600/10 dark:bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-1.5 font-semibold text-indigo-800 dark:text-indigo-300 flex items-center gap-1.5">
                          <BellRing className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">3. Contact in Mins</span>
                        </div>
                      </div>

                      {/* Quick Actions */}
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => setActiveTab('track')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-110 text-white text-xs font-bold shadow-sm transition-all"
                        >
                          <span>Track Live Status</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setReceiptModalOpen(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors"
                        >
                          <Receipt className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>View Receipt</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadReceiptHtml(confirmedRecord, trackToken || '', 1)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-700/70 dark:border-emerald-600 text-emerald-800 dark:text-emerald-200 text-xs font-semibold hover:bg-emerald-100/60 dark:hover:bg-emerald-900/40 transition-colors"
                        >
                          <span>Download Receipt</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {chatBusy && (
                    <div className="chat-msg-enter flex flex-col items-start">
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5 px-0.5">
                        Talksy AI
                      </span>
                      <div className="rounded-2xl rounded-bl-sm px-4 py-3 bg-white dark:bg-[#0B1120] border border-blue-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2.5 shadow-xs">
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
                  className="max-w-4xl w-full mx-auto mb-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 px-3.5 py-2 flex items-center justify-between gap-3 text-xs"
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
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-700 text-white font-semibold shrink-0"
                  >
                    <Square className="w-3 h-3" aria-hidden="true" />
                    <span>Done</span>
                  </button>
                </div>
              )}

              {talksyStatusNotice && (
                <div
                  role="status"
                  className="max-w-4xl w-full mx-auto mb-2.5 rounded-xl border border-amber-200/90 dark:border-amber-800/70 bg-amber-50/95 dark:bg-amber-950/40 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200 shadow-2xs"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                    <span>{talksyStatusNotice}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setTalksyStatusNotice(null)}
                    className="px-2.5 py-1 rounded-lg bg-amber-100/90 dark:bg-amber-900/50 hover:bg-amber-200/80 text-[11px] font-semibold text-amber-900 dark:text-amber-100 shrink-0 transition-colors"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {voiceNotice && (
                <div className="max-w-4xl w-full mx-auto mb-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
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

              {/* Floating Pill Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendChatMessage(chatInput);
                }}
                className="shrink-0 px-4 sm:px-6 pb-2.5 pt-1"
              >
                <div className="max-w-4xl mx-auto space-y-1.5">
                  {/* Live Attached Files Preview Bar */}
                  {draft.attachments.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {draft.attachments.map((att) => (
                        <span
                          key={att.name}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 dark:border-blue-800/80 bg-white/90 dark:bg-blue-950/40 px-2.5 py-1 text-[11px] font-medium text-blue-800 dark:text-sky-300"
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

                  <div className="rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#0D1730] shadow-[0_10px_28px_-14px_rgba(15,23,42,0.14)] p-1 sm:p-1.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      aria-label="Attach Document or Specification"
                      title="Attach or drop files"
                      className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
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
                      className="flex-1 resize-none bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 px-2 py-1.5 text-[13px] leading-snug focus:outline-none max-h-[120px] overflow-y-auto"
                    />

                    <button
                      type="button"
                      onClick={toggleVoiceInput}
                      aria-label="Voice Input"
                      title="Voice Input"
                      className={`p-2 rounded-xl transition-colors shrink-0 ${
                        voiceActive
                          ? 'bg-red-50 dark:bg-red-950/40 text-red-600 border border-red-300'
                          : 'text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Mic className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <button
                      type="submit"
                      disabled={chatBusy || !chatInput.trim()}
                      aria-label="Send message"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 hover:brightness-110 text-white text-xs font-semibold disabled:opacity-50 transition-all shadow-sm shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Send</span>
                    </button>
                  </div>

                  <div className="hidden sm:flex items-center justify-between px-1 text-[10.5px] text-slate-500 dark:text-slate-400">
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
