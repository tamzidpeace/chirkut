import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { listen } from '@tauri-apps/api/event';
import type { Update } from '@tauri-apps/plugin-updater';
import type {
  AppLanguage,
  AppSettings,
  EmptyTrashResult,
  NoteRecord,
  PopoutWindowState,
} from './types/note';
import {
  noteRepository,
  type NotePatch,
  type SetNoteLockInput,
} from './lib/repository';
import {
  DEFAULT_PLATFORM_INFO,
  platformAdapter,
  type PlatformInfo,
} from './lib/platform';
import { isTauriRuntime } from './lib/runtime';
import { languageDir } from './lib/i18n';
import {
  CURRENT_APP_VERSION,
  checkForAppUpdate,
  getCurrentAppVersion,
  installNativeUpdate,
  type AvailableUpdateInfo,
  type UpdateProgress,
  type UpdateStatus,
} from './lib/updater';
import { Sidebar } from './components/Sidebar';
import { EditorPane } from './components/EditorPane';
import { TrashView } from './components/TrashView';
import { SettingsPage } from './components/SettingsPage';
import { UpdateBanner } from './components/UpdateBanner';
import { PwaUpdateBanner } from './components/PwaUpdateBanner';
import { PopoutStickyWindow } from './components/PopoutStickyWindow';
import { NativeStickyWindow } from './components/NativeStickyWindow';
import { applyPwaUpdate, usePwaState } from './lib/pwa';

const DESKTOP_SIDEBAR_STORAGE_KEY = 'kagoz.desktopSidebarOpen';
const DESKTOP_SIDEBAR_WIDTH_STORAGE_KEY = 'kagoz.desktopSidebarWidth';
const DEFAULT_SIDEBAR_WIDTH = 276;
const MIN_SIDEBAR_WIDTH = 220;
const MAX_SIDEBAR_WIDTH = 480;

function clampSidebarWidth(width: number): number {
  const viewportCap =
    typeof window !== 'undefined'
      ? Math.max(MIN_SIDEBAR_WIDTH, window.innerWidth - 360)
      : MAX_SIDEBAR_WIDTH;
  const maxAllowed = Math.min(MAX_SIDEBAR_WIDTH, viewportCap);
  return Math.round(Math.min(maxAllowed, Math.max(MIN_SIDEBAR_WIDTH, width)));
}

function getStickyNoteIdFromQuery(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  return params.get('sticky');
}

function MainApp() {
  const isTauri = isTauriRuntime();
  const [notes, setNotes] = useState<NoteRecord[]>([]);
  const [trashedNotes, setTrashedNotes] = useState<NoteRecord[]>([]);
  const [activeView, setActiveView] = useState<'editor' | 'trash' | 'settings'>(
    'editor'
  );
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [platformInfo, setPlatformInfo] = useState<PlatformInfo>(
    DEFAULT_PLATFORM_INFO
  );
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [unlockedNoteIds, setUnlockedNoteIds] = useState<Set<string>>(
    () => new Set()
  );
  const [masterUnlocked, setMasterUnlocked] = useState(false);
  const [popouts, setPopouts] = useState<PopoutWindowState[]>([]);
  const [nativeStickyIds, setNativeStickyIds] = useState<Set<string>>(
    () => new Set()
  );
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(DESKTOP_SIDEBAR_STORAGE_KEY) !== 'false';
    } catch {
      return true;
    }
  });
  const [desktopSidebarWidth, setDesktopSidebarWidth] = useState<number>(() => {
    try {
      const raw = window.localStorage.getItem(DESKTOP_SIDEBAR_WIDTH_STORAGE_KEY);
      const parsed = raw ? Number(raw) : NaN;
      if (Number.isFinite(parsed) && parsed > 0) {
        return clampSidebarWidth(parsed);
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_SIDEBAR_WIDTH;
  });
  const [appVersion, setAppVersion] = useState<string>(CURRENT_APP_VERSION);
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus>('idle');
  const [availableUpdate, setAvailableUpdate] =
    useState<AvailableUpdateInfo | null>(null);
  const [updateProgress, setUpdateProgress] = useState<UpdateProgress>({
    downloadedBytes: 0,
    totalBytes: null,
    percent: null,
  });
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [updateDismissed, setUpdateDismissed] = useState(false);
  const nativeUpdateRef = useRef<Update | null>(null);
  const initialUpdateCheckRanRef = useRef(false);
  const pwaState = usePwaState();
  const [pwaBannerDismissed, setPwaBannerDismissed] = useState(false);

  const nextZIndexRef = useRef(40);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const saveTimersRef = useRef<Map<string, number>>(new Map());
  const pendingPatchesRef = useRef<Map<string, NotePatch>>(new Map());

  const loadInitialData = useCallback(async () => {
    const [loadedNotes, loadedTrashed, loadedSettings, loadedPlatform] =
      await Promise.all([
        noteRepository.listNotes(),
        noteRepository.listTrashedNotes(),
        noteRepository.getSettings(),
        platformAdapter.getPlatformInfo(),
      ]);
    const openStickies =
      isTauri && loadedPlatform.supportsMultiWindow
        ? await platformAdapter.listOpenStickyWindows()
        : ([] as string[]);
    setNotes(loadedNotes);
    setTrashedNotes(loadedTrashed);
    setSettings(loadedSettings);
    setPlatformInfo(loadedPlatform);
    if (isTauri && loadedPlatform.supportsMultiWindow) {
      setNativeStickyIds(new Set(openStickies));
    }

    const lastExists = loadedNotes.some(
      (n) => n.id === loadedSettings.lastSelectedNoteId
    );
    setSelectedNoteId(
      lastExists
        ? loadedSettings.lastSelectedNoteId
        : (loadedNotes[0]?.id ?? null)
    );
  }, [isTauri]);

  useEffect(() => {
    void loadInitialData();
    void getCurrentAppVersion().then(setAppVersion);
  }, [loadInitialData]);

  const runUpdateCheck = useCallback(
    async (silent: boolean, targetPlatform: PlatformInfo) => {
      if (!silent) {
        setUpdateStatus('checking');
        setUpdateError(null);
      }

      const result = await checkForAppUpdate(targetPlatform);
      if (result.status === 'available') {
        if (nativeUpdateRef.current && nativeUpdateRef.current !== result.nativeUpdate) {
          void nativeUpdateRef.current.close().catch(() => {});
        }
        nativeUpdateRef.current = result.nativeUpdate ?? null;
        setAvailableUpdate(result.info);
        setUpdateStatus('available');
        setUpdateDismissed(false);
        setUpdateError(null);
      } else if (result.status === 'up-to-date') {
        if (!silent) {
          setAvailableUpdate(null);
          setUpdateStatus('up-to-date');
        }
      } else {
        if (!silent) {
          setUpdateError(result.message);
          setUpdateStatus('error');
        }
      }
    },
    []
  );

  // Silent background check once after initial data loads (native Tauri only)
  const isInitialLoaded = settings !== null;
  useEffect(() => {
    if (!isTauri || !isInitialLoaded || initialUpdateCheckRanRef.current) return;
    initialUpdateCheckRanRef.current = true;
    const timer = window.setTimeout(() => {
      void runUpdateCheck(true, platformInfo);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [isTauri, isInitialLoaded, platformInfo, runUpdateCheck]);

  const handleCheckForUpdates = useCallback(async () => {
    await runUpdateCheck(false, platformInfo);
  }, [platformInfo, runUpdateCheck]);

  const handleInstallUpdate = useCallback(async () => {
    const updateObj = nativeUpdateRef.current;
    if (!updateObj) return;

    setUpdateStatus('downloading');
    setUpdateError(null);
    setUpdateProgress({ downloadedBytes: 0, totalBytes: null, percent: null });

    try {
      await installNativeUpdate(updateObj, (progress) => {
        setUpdateProgress(progress);
        if (progress.percent === 100) {
          setUpdateStatus('ready');
        }
      });
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : 'Update failed');
      setUpdateStatus('error');
    }
  }, []);

  // Subscribe to cross-window Tauri events when running inside native shell
  useEffect(() => {
    if (!isTauri) return;
    let disposed = false;
    const unlisteners: Array<() => void> = [];

    const refreshAllNotes = async () => {
      const [fresh, freshTrashed] = await Promise.all([
        noteRepository.listNotes(),
        noteRepository.listTrashedNotes(),
      ]);
      if (disposed) return;
      setNotes((prev) =>
        fresh.map((incoming) => {
          const pending = pendingPatchesRef.current.get(incoming.id);
          if (!pending) return incoming;
          const local = prev.find((n) => n.id === incoming.id);
          return local ? { ...incoming, ...pending, updatedAt: local.updatedAt } : incoming;
        })
      );
      setTrashedNotes(freshTrashed);
    };

    void listen<{ noteId: string; action: string }>(
      'kagoz:note-updated',
      () => {
        if (!disposed) void refreshAllNotes();
      }
    ).then((fn) => {
      if (disposed) fn();
      else unlisteners.push(fn);
    });

    void listen<AppSettings>('kagoz:settings-updated', (event) => {
      if (!disposed) setSettings(event.payload);
    }).then((fn) => {
      if (disposed) fn();
      else unlisteners.push(fn);
    });

    void listen<string[]>('kagoz:stickies-changed', (event) => {
      if (!disposed) setNativeStickyIds(new Set(event.payload));
    }).then((fn) => {
      if (disposed) fn();
      else unlisteners.push(fn);
    });

    void listen<string>('kagoz:select-note', (event) => {
      if (!disposed) {
        setActiveView('editor');
        setSelectedNoteId(event.payload);
        void noteRepository.updateSettings({
          lastSelectedNoteId: event.payload,
        });
      }
    }).then((fn) => {
      if (disposed) fn();
      else unlisteners.push(fn);
    });

    return () => {
      disposed = true;
      unlisteners.forEach((fn) => fn());
    };
  }, [isTauri]);

  // Sync Tailwind dark class and document lang attribute
  useEffect(() => {
    if (!settings) return;
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
    document.documentElement.lang = settings.language;
    document.documentElement.dir = languageDir(settings.language);
  }, [settings]);

  const flushNotePatch = useCallback(async (id: string) => {
    const existingTimer = saveTimersRef.current.get(id);
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer);
      saveTimersRef.current.delete(id);
    }
    const patch = pendingPatchesRef.current.get(id);
    if (!patch) return;
    pendingPatchesRef.current.delete(id);
    try {
      await noteRepository.updateNote(id, patch);
    } catch {
      // Keep UI responsive; subsequent edit retries persistence
    }
  }, []);

  useEffect(() => {
    return () => {
      for (const id of Array.from(pendingPatchesRef.current.keys())) {
        void flushNotePatch(id);
      }
    };
  }, [flushNotePatch]);

  const handleSelectNote = useCallback(async (id: string) => {
    setActiveView('editor');
    setSelectedNoteId(id);
    await noteRepository.updateSettings({ lastSelectedNoteId: id });
  }, []);

  const handleCreateNote = useCallback(async () => {
    const created = await noteRepository.createNote();
    const updatedList = await noteRepository.listNotes();
    setNotes(updatedList);
    setActiveView('editor');
    setSelectedNoteId(created.id);
    await noteRepository.updateSettings({ lastSelectedNoteId: created.id });
  }, []);

  const handleToggleDesktopSidebar = useCallback(() => {
    setDesktopSidebarOpen((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(DESKTOP_SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const handleDesktopSidebarWidthChange = useCallback((nextWidth: number) => {
    const clamped = clampSidebarWidth(nextWidth);
    setDesktopSidebarWidth(clamped);
    try {
      window.localStorage.setItem(
        DESKTOP_SIDEBAR_WIDTH_STORAGE_KEY,
        String(clamped)
      );
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleResetDesktopSidebarWidth = useCallback(() => {
    handleDesktopSidebarWidthChange(DEFAULT_SIDEBAR_WIDTH);
  }, [handleDesktopSidebarWidthChange]);

  // Keep sidebar width clamped when the desktop window is resized narrower
  useEffect(() => {
    const onResize = () => {
      setDesktopSidebarWidth((prev) => clampSidebarWidth(prev));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Global keyboard shortcuts: Cmd+K (search), Cmd+N (new note), Cmd+\ (toggle sidebar), Cmd+, (settings)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (window.innerWidth < 768) {
          setMobileSidebarOpen(true);
        } else if (!desktopSidebarOpen) {
          setDesktopSidebarOpen(true);
          try {
            window.localStorage.setItem(DESKTOP_SIDEBAR_STORAGE_KEY, 'true');
          } catch {
            // Ignore storage errors
          }
        }
        window.requestAnimationFrame(() => {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        });
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        void handleCreateNote();
      } else if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
        e.preventDefault();
        handleToggleDesktopSidebar();
      } else if ((e.metaKey || e.ctrlKey) && e.key === ',') {
        e.preventDefault();
        setActiveView((prev) => (prev === 'settings' ? 'editor' : 'settings'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [desktopSidebarOpen, handleCreateNote, handleToggleDesktopSidebar]);

  const handleUpdateNote = useCallback(
    (id: string, patch: NotePatch) => {
      const now = new Date().toISOString();
      setNotes((prev) =>
        prev.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: now } : n))
      );

      const merged: NotePatch = {
        ...(pendingPatchesRef.current.get(id) ?? {}),
        ...patch,
      };
      pendingPatchesRef.current.set(id, merged);

      const hasOnlyMetadata =
        patch.title === undefined && patch.content === undefined;

      if (!isTauri || hasOnlyMetadata) {
        void flushNotePatch(id);
        return;
      }

      const prevTimer = saveTimersRef.current.get(id);
      if (prevTimer !== undefined) {
        window.clearTimeout(prevTimer);
      }
      const nextTimer = window.setTimeout(() => {
        void flushNotePatch(id);
      }, 180);
      saveTimersRef.current.set(id, nextTimer);
    },
    [flushNotePatch, isTauri]
  );

  const handleDeleteNote = useCallback(
    async (id: string, password?: string) => {
      await flushNotePatch(id);
      await noteRepository.deleteNote(id, password);
      const [remaining, trashed] = await Promise.all([
        noteRepository.listNotes(),
        noteRepository.listTrashedNotes(),
      ]);
      setNotes(remaining);
      setTrashedNotes(trashed);
      setPopouts((prev) => prev.filter((p) => p.noteId !== id));
      setUnlockedNoteIds((prev) => {
        if (!prev.has(id)) return prev;
        const next = new Set(prev);
        next.delete(id);
        return next;
      });

      if (selectedNoteId === id) {
        const nextId = remaining[0]?.id ?? null;
        setSelectedNoteId(nextId);
        await noteRepository.updateSettings({ lastSelectedNoteId: nextId });
      }
    },
    [flushNotePatch, selectedNoteId]
  );

  const handleRestoreNote = useCallback(async (id: string) => {
    const restored = await noteRepository.restoreNote(id);
    const [remaining, trashed] = await Promise.all([
      noteRepository.listNotes(),
      noteRepository.listTrashedNotes(),
    ]);
    setNotes(remaining);
    setTrashedNotes(trashed);
    setSelectedNoteId(restored.id);
    setActiveView('editor');
    await noteRepository.updateSettings({ lastSelectedNoteId: restored.id });
  }, []);

  const handlePermanentlyDeleteNote = useCallback(
    async (id: string, password?: string) => {
      await noteRepository.permanentlyDeleteNote(id, password);
      const trashed = await noteRepository.listTrashedNotes();
      setTrashedNotes(trashed);
      setUnlockedNoteIds((prev) => {
        if (!prev.has(id)) return prev;
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    },
    []
  );

  const handleEmptyTrash = useCallback(async (): Promise<EmptyTrashResult> => {
    const result = await noteRepository.emptyTrash();
    const trashed = await noteRepository.listTrashedNotes();
    setTrashedNotes(trashed);
    return result;
  }, []);

  const handleLockAllNotes = useCallback(async () => {
    for (const id of Array.from(pendingPatchesRef.current.keys())) {
      await flushNotePatch(id);
    }
    if (isTauri) {
      await noteRepository.lockAllNotes();
      const [fresh, freshTrashed] = await Promise.all([
        noteRepository.listNotes(),
        noteRepository.listTrashedNotes(),
      ]);
      setNotes(fresh);
      setTrashedNotes(freshTrashed);
      return;
    }
    setMasterUnlocked(false);
    setUnlockedNoteIds(new Set());
  }, [flushNotePatch, isTauri]);

  const handleUpdateSettings = useCallback(
    async (patch: Partial<AppSettings>) => {
      const updated = await noteRepository.updateSettings(patch);
      setSettings(updated);
    },
    []
  );

  const handleTogglePopout = useCallback(
    async (noteId: string) => {
      if (isTauri) {
        await flushNotePatch(noteId);
        if (nativeStickyIds.has(noteId)) {
          await platformAdapter.closeStickyWindow(noteId);
        } else {
          await platformAdapter.openStickyWindow(noteId);
        }
        return;
      }

      setPopouts((prev) => {
        const exists = prev.some((p) => p.noteId === noteId);
        if (exists) {
          return prev.filter((p) => p.noteId !== noteId);
        }
        const offset = (prev.length % 4) * 28;
        nextZIndexRef.current += 1;
        return [
          ...prev,
          {
            noteId,
            x: Math.max(24, window.innerWidth - 390 - offset),
            y: 72 + offset,
            width: 340,
            height: 380,
            zIndex: nextZIndexRef.current,
          },
        ];
      });
    },
    [flushNotePatch, isTauri, nativeStickyIds]
  );

  const focusPopout = useCallback((noteId: string) => {
    nextZIndexRef.current += 1;
    const nextZ = nextZIndexRef.current;
    setPopouts((prev) =>
      prev.map((p) => (p.noteId === noteId ? { ...p, zIndex: nextZ } : p))
    );
  }, []);

  const isNoteLocked = useCallback(
    (note: NoteRecord): boolean => {
      if (typeof note.isLocked === 'boolean') return note.isLocked;
      if (note.lockMode === 'none') return false;
      if (note.lockMode === 'master_password' && masterUnlocked) return false;
      return !unlockedNoteIds.has(note.id);
    },
    [masterUnlocked, unlockedNoteIds]
  );

  const handleUnlockWithPassword = useCallback(
    async (note: NoteRecord, password: string): Promise<boolean> => {
      if (isTauri) {
        try {
          await noteRepository.unlockNote(note.id, password);
          const fresh = await noteRepository.listNotes();
          setNotes(fresh);
          return true;
        } catch {
          return false;
        }
      }

      const ok =
        note.lockMode === 'master_password'
          ? await noteRepository.verifyMasterPassword(password)
          : await noteRepository.verifyNotePassword(note.id, password);
      if (ok) {
        if (note.lockMode === 'master_password') {
          setMasterUnlocked(true);
        } else {
          setUnlockedNoteIds((prev) => {
            const next = new Set(prev);
            next.add(note.id);
            return next;
          });
        }
      }
      return ok;
    },
    [isTauri]
  );

  const handleUnlockWithBiometric = useCallback(
    async (note: NoteRecord): Promise<boolean> => {
      if (isTauri) {
        try {
          await noteRepository.unlockNote(note.id);
          const fresh = await noteRepository.listNotes();
          setNotes(fresh);
          return true;
        } catch {
          return false;
        }
      }

      const ok = await platformAdapter.authenticateBiometric(
        note.title || 'Chirkut'
      );
      if (ok) {
        setUnlockedNoteIds((prev) => {
          const next = new Set(prev);
          next.add(note.id);
          return next;
        });
      }
      return ok;
    },
    [isTauri]
  );

  const handleLockNow = useCallback(
    async (note: NoteRecord) => {
      await flushNotePatch(note.id);
      if (isTauri) {
        await noteRepository.lockNote(note.id);
        const fresh = await noteRepository.listNotes();
        setNotes(fresh);
        return;
      }

      if (note.lockMode === 'master_password') {
        setMasterUnlocked(false);
      } else {
        setUnlockedNoteIds((prev) => {
          const next = new Set(prev);
          next.delete(note.id);
          return next;
        });
      }
    },
    [flushNotePatch, isTauri]
  );

  const handleSaveLockSettings = useCallback(
    async (noteId: string, input: SetNoteLockInput) => {
      await flushNotePatch(noteId);
      const updated = await noteRepository.setNoteLock(noteId, input);
      setNotes((prev) => prev.map((n) => (n.id === noteId ? updated : n)));
      if (!isTauri) {
        if (input.lockMode === 'none') {
          setUnlockedNoteIds((prev) => {
            const next = new Set(prev);
            next.delete(noteId);
            return next;
          });
        } else if (input.lockMode === 'master_password') {
          setMasterUnlocked(true);
        } else {
          setUnlockedNoteIds((prev) => {
            const next = new Set(prev);
            next.add(noteId);
            return next;
          });
        }
      }
    },
    [flushNotePatch, isTauri]
  );

  const handleLanguageChange = useCallback(async (language: AppLanguage) => {
    const updated = await noteRepository.updateSettings({ language });
    setSettings(updated);
  }, []);

  const handleThemeToggle = useCallback(async () => {
    if (!settings) return;
    const nextTheme = settings.theme === 'light' ? 'dark' : 'light';
    const updated = await noteRepository.updateSettings({ theme: nextTheme });
    setSettings(updated);
  }, [settings]);

  const handleBackupImported = useCallback(async () => {
    const [freshNotes, freshTrashed] = await Promise.all([
      noteRepository.listNotes(),
      noteRepository.listTrashedNotes(),
    ]);
    setNotes(freshNotes);
    setTrashedNotes(freshTrashed);
    setSelectedNoteId((prev) => prev ?? (freshNotes[0]?.id ?? null));
  }, []);

  const sortedNotes = useMemo(() => {
    return [...notes].sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [notes]);

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) ?? null,
    [notes, selectedNoteId]
  );

  const poppedOutIds = useMemo(() => {
    if (isTauri) return nativeStickyIds;
    return new Set(popouts.map((p) => p.noteId));
  }, [isTauri, nativeStickyIds, popouts]);

  if (!settings) return null;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-stone-100 text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      <Sidebar
        notes={sortedNotes}
        selectedNoteId={selectedNoteId}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSelectNote={handleSelectNote}
        onCreateNote={handleCreateNote}
        activeView={activeView}
        trashedCount={trashedNotes.length}
        onSelectView={setActiveView}
        language={settings.language}
        onLanguageChange={handleLanguageChange}
        theme={settings.theme}
        onThemeToggle={handleThemeToggle}
        unlockedNoteIds={unlockedNoteIds}
        masterUnlocked={masterUnlocked}
        poppedOutIds={poppedOutIds}
        platformInfo={platformInfo}
        desktopOpen={desktopSidebarOpen}
        desktopWidth={desktopSidebarWidth}
        onDesktopWidthChange={handleDesktopSidebarWidthChange}
        onDesktopWidthReset={handleResetDesktopSidebarWidth}
        mobileOpen={mobileSidebarOpen}
        onMobileClose={() => setMobileSidebarOpen(false)}
        searchInputRef={searchInputRef}
      />

      {activeView === 'trash' ? (
        <TrashView
          trashedNotes={trashedNotes}
          language={settings.language}
          platformInfo={platformInfo}
          desktopSidebarOpen={desktopSidebarOpen}
          onToggleDesktopSidebar={handleToggleDesktopSidebar}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onRestoreNote={handleRestoreNote}
          onPermanentlyDeleteNote={handlePermanentlyDeleteNote}
          onEmptyTrash={handleEmptyTrash}
          onBackToNotes={() => setActiveView('editor')}
        />
      ) : activeView === 'settings' ? (
        <SettingsPage
          settings={settings}
          platformInfo={platformInfo}
          trashedCount={trashedNotes.length}
          desktopSidebarOpen={desktopSidebarOpen}
          onToggleDesktopSidebar={handleToggleDesktopSidebar}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onUpdateSettings={handleUpdateSettings}
          onLockAllNotes={handleLockAllNotes}
          onOpenTrash={() => setActiveView('trash')}
          onBackupImported={handleBackupImported}
          onBackToNotes={() => setActiveView('editor')}
          appVersion={appVersion}
          updateStatus={updateStatus}
          availableUpdate={availableUpdate}
          updateProgress={updateProgress}
          updateError={updateError}
          onCheckForUpdates={handleCheckForUpdates}
          onInstallUpdate={handleInstallUpdate}
        />
      ) : (
        <EditorPane
          note={selectedNote}
          language={settings.language}
          theme={settings.theme}
          platformInfo={platformInfo}
          isLocked={selectedNote ? isNoteLocked(selectedNote) : false}
          isPoppedOut={
            selectedNote ? poppedOutIds.has(selectedNote.id) : false
          }
          desktopSidebarOpen={desktopSidebarOpen}
          onToggleDesktopSidebar={handleToggleDesktopSidebar}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onUpdateNote={(patch) => {
            if (selectedNote) handleUpdateNote(selectedNote.id, patch);
          }}
          onDeleteNote={handleDeleteNote}
          onTogglePopout={(noteId) => void handleTogglePopout(noteId)}
          onUnlockWithPassword={(pw) =>
            selectedNote
              ? handleUnlockWithPassword(selectedNote, pw)
              : Promise.resolve(false)
          }
          onUnlockWithBiometric={() =>
            selectedNote
              ? handleUnlockWithBiometric(selectedNote)
              : Promise.resolve(false)
          }
          onLockNow={() => {
            if (selectedNote) void handleLockNow(selectedNote);
          }}
          onSaveLockSettings={async (input) => {
            if (selectedNote) await handleSaveLockSettings(selectedNote.id, input);
          }}
          onCreateNote={handleCreateNote}
        />
      )}

      {/* Browser Prototype Floating Pop-Out Sticky Windows */}
      {!isTauri &&
        popouts.map((win) => {
          const popNote = notes.find((n) => n.id === win.noteId);
          if (!popNote) return null;
          return (
            <PopoutStickyWindow
              key={win.noteId}
              note={popNote}
              windowState={win}
              language={settings.language}
              theme={settings.theme}
              isLocked={isNoteLocked(popNote)}
              onFocusWindow={() => focusPopout(win.noteId)}
              onMoveResize={(patch) =>
                setPopouts((prev) =>
                  prev.map((p) =>
                    p.noteId === win.noteId ? { ...p, ...patch } : p
                  )
                )
              }
              onClose={() =>
                setPopouts((prev) =>
                  prev.filter((p) => p.noteId !== win.noteId)
                )
              }
              onBringToMain={() => {
                void handleSelectNote(win.noteId);
                focusPopout(win.noteId);
              }}
              onUpdateNote={(patch) => handleUpdateNote(popNote.id, patch)}
              onUnlockWithPassword={(pw) =>
                handleUnlockWithPassword(popNote, pw)
              }
              onUnlockWithBiometric={() =>
                handleUnlockWithBiometric(popNote)
              }
            />
          );
        })}
      <UpdateBanner
        language={settings.language}
        status={updateStatus}
        availableUpdate={availableUpdate}
        progress={updateProgress}
        dismissed={updateDismissed}
        onInstallUpdate={() => void handleInstallUpdate()}
        onDismiss={() => setUpdateDismissed(true)}
      />
      {!isTauri && (
        <PwaUpdateBanner
          language={settings.language}
          visible={pwaState.needRefresh && !pwaBannerDismissed}
          onReload={() => void applyPwaUpdate()}
          onDismiss={() => setPwaBannerDismissed(true)}
        />
      )}
    </div>
  );
}

export function App() {
  const stickyNoteId = useMemo(() => getStickyNoteIdFromQuery(), []);
  if (stickyNoteId) {
    return <NativeStickyWindow noteId={stickyNoteId} />;
  }
  return <MainApp />;
}

export default App;
