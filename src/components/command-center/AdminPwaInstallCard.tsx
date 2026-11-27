import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Info, Smartphone } from 'lucide-react';
import { CcStatusBadge } from './ccClient';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface AdminPwaInstallCardProps {
  deferredPrompt: BeforeInstallPromptEvent | null;
  onPromptConsumed: () => void;
  onNotify?: (message: string, kind?: 'success' | 'error' | 'info') => void;
}

function detectPlatformGuidance(): { supported: boolean; label: string; instructions: string } {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      supported: false,
      label: 'Unavailable',
      instructions: 'App installation is only available in a supported browser window.',
    };
  }

  const secure = window.isSecureContext;
  const hasSw = 'serviceWorker' in navigator;
  if (!secure || !hasSw) {
    return {
      supported: false,
      label: 'Not Supported',
      instructions:
        'PWA installation requires HTTPS (or localhost) and a browser with Service Worker support.',
    };
  }

  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isFirefox = /Firefox\//i.test(ua);
  const isSafari = /Safari\//i.test(ua) && !/Chrome|Chromium|Edg/i.test(ua);

  if (isIos) {
    return {
      supported: true,
      label: 'Manual Install',
      instructions: 'In Safari on iOS/iPadOS, tap the Share button and choose "Add to Home Screen".',
    };
  }
  if (isFirefox) {
    return {
      supported: false,
      label: 'Not Supported',
      instructions:
        'Desktop Firefox does not support native PWA installation. Use Chrome or Edge for desktop app installation.',
    };
  }
  if (isSafari) {
    return {
      supported: true,
      label: 'Manual Install',
      instructions: 'In Safari on macOS, open File → "Add to Dock..." to install the Admin Command Center.',
    };
  }

  return {
    supported: true,
    label: 'Manual Install',
    instructions:
      'Open your browser menu (or click the install icon in the address bar) and choose "Install RVITians Command Center".',
  };
}

export function AdminPwaInstallCard({
  deferredPrompt,
  onPromptConsumed,
  onNotify,
}: AdminPwaInstallCardProps) {
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    );
  });
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(display-mode: standalone)');
    const onDisplayChange = () => {
      if (mq.matches) setIsInstalled(true);
    };
    const onAppInstalled = () => {
      setIsInstalled(true);
      onPromptConsumed();
      onNotify?.('RVITians Admin App installed.', 'success');
    };
    mq.addEventListener?.('change', onDisplayChange);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      mq.removeEventListener?.('change', onDisplayChange);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, [onPromptConsumed, onNotify]);

  async function handleInstallClick() {
    if (!deferredPrompt || installing) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
        onNotify?.('RVITians Admin App installation accepted.', 'success');
      } else {
        onNotify?.('Admin App installation dismissed.', 'info');
      }
      onPromptConsumed();
    } catch {
      onNotify?.('Unable to launch browser install prompt.', 'error');
    } finally {
      setInstalling(false);
    }
  }

  const guidance = detectPlatformGuidance();
  const statusBadge = isInstalled
    ? 'Installed'
    : deferredPrompt
      ? 'Ready to Install'
      : guidance.label;

  return (
    <section className="cc-panel" style={{ marginTop: 18 }} aria-label="Install RVITians Admin App">
      <div className="cc-panel-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Smartphone className="w-4 h-4" aria-hidden="true" />
          <h2 className="cc-panel-title">Install RVITians Admin App</h2>
        </div>
        <CcStatusBadge
          status={isInstalled ? 'active' : deferredPrompt ? 'in_review' : 'draft'}
          label={statusBadge}
        />
      </div>
      <div className="cc-panel-body" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
        <div style={{ flex: '1 1 280px' }}>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 500 }}>
            Install the Admin Command Center on your device for a convenient app-like experience.
          </p>
          {isInstalled ? (
            <p className="cc-meta-line" style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" aria-hidden="true" />
              <span>Running in installed app mode or already installed on this device.</span>
            </p>
          ) : deferredPrompt ? (
            <p className="cc-meta-line" style={{ marginTop: 6 }}>
              Your browser supports direct one-click installation for authenticated administrators.
            </p>
          ) : (
            <p className="cc-meta-line" style={{ marginTop: 6, display: 'flex', alignItems: 'flex-start', gap: 6 }}>
              <Info className="w-3.5 h-3.5 shrink-0" style={{ marginTop: 2 }} aria-hidden="true" />
              <span>{guidance.instructions}</span>
            </p>
          )}
        </div>

        {!isInstalled && deferredPrompt && (
          <button
            type="button"
            className="cc-btn cc-btn-primary"
            onClick={() => void handleInstallClick()}
            disabled={installing}
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{installing ? 'Installing...' : 'Install Admin App'}</span>
          </button>
        )}
      </div>
    </section>
  );
}

