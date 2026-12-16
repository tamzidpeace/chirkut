import { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { isTauriRuntime } from './runtime';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface PwaState {
  canInstall: boolean;
  isStandalone: boolean;
  isIosSafari: boolean;
  needRefresh: boolean;
  offlineReady: boolean;
}

let initialized = false;
let deferredPrompt: BeforeInstallPromptEvent | null = null;
let updateSwFn: ((reloadPage?: boolean) => Promise<void>) | null = null;

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const matchStandalone = window.matchMedia?.(
    '(display-mode: standalone)'
  ).matches;
  const iosStandalone = (window.navigator as { standalone?: boolean })
    .standalone;
  return Boolean(matchStandalone || iosStandalone);
}

function detectIosSafari(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);
  return isIos && isSafari;
}

let state: PwaState = {
  canInstall: false,
  isStandalone: detectStandalone(),
  isIosSafari: detectIosSafari(),
  needRefresh: false,
  offlineReady: false,
};

const listeners = new Set<(next: PwaState) => void>();

function setState(patch: Partial<PwaState>): void {
  state = { ...state, ...patch };
  for (const listener of listeners) {
    listener(state);
  }
}

export function initPwaRuntime(): void {
  if (initialized || typeof window === 'undefined' || isTauriRuntime()) {
    return;
  }
  initialized = true;

  setState({
    isStandalone: detectStandalone(),
    isIosSafari: detectIosSafari(),
  });

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    setState({ canInstall: true });
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    setState({ canInstall: false, isStandalone: true });
  });

  const media = window.matchMedia?.('(display-mode: standalone)');
  media?.addEventListener?.('change', (e) => {
    if (e.matches) {
      setState({ isStandalone: true, canInstall: false });
    }
  });

  if (import.meta.env.MODE === 'pwa' && 'serviceWorker' in navigator) {
    updateSwFn = registerSW({
      immediate: true,
      onNeedRefresh() {
        setState({ needRefresh: true });
      },
      onOfflineReady() {
        setState({ offlineReady: true });
      },
    });
  }
}

export async function promptPwaInstall(): Promise<
  'accepted' | 'dismissed' | 'unavailable'
> {
  if (!deferredPrompt) return 'unavailable';
  const promptEvent = deferredPrompt;
  await promptEvent.prompt();
  const choice = await promptEvent.userChoice;
  if (choice.outcome === 'accepted') {
    deferredPrompt = null;
    setState({ canInstall: false });
  }
  return choice.outcome;
}

export async function applyPwaUpdate(): Promise<void> {
  if (updateSwFn) {
    await updateSwFn(true);
  } else if (typeof window !== 'undefined') {
    window.location.reload();
  }
}

export function usePwaState(): PwaState {
  const [snapshot, setSnapshot] = useState<PwaState>(state);

  useEffect(() => {
    initPwaRuntime();
    setSnapshot(state);
    const handler = (next: PwaState) => setSnapshot(next);
    listeners.add(handler);
    return () => {
      listeners.delete(handler);
    };
  }, []);

  return snapshot;
}
