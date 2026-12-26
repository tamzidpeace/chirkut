import { useRef, useEffect, useState } from 'react';
import {
  Fingerprint,
  KeyRound,
  Lock,
  Moon,
  Pin,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  AppTheme,
  LockMode,
  NoteRecord,
} from '../types/note';
import {
  DICTIONARY,
  formatRelativeTime,
  toArabicDigits,
  toBengaliDigits,
} from '../lib/i18n';
import { NOTE_COLORS } from '../lib/theme';
import { htmlToPlainSnippet } from '../lib/htmlText';
import { isTauriRuntime } from '../lib/runtime';
import { DEFAULT_PLATFORM_INFO, type PlatformInfo } from '../lib/platform';

const LANGUAGE_OPTIONS: { id: AppLanguage; short: string }[] = [
  { id: 'en', short: 'EN' },
  { id: 'bn', short: 'বাং' },
  { id: 'ar', short: 'عربي' },
];

interface SidebarProps {
  notes: NoteRecord[];
  selectedNoteId: string | null;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectNote: (id: string) => void;
  onCreateNote: () => void;
  activeView: 'editor' | 'trash' | 'settings';
  trashedCount: number;
  onSelectView: (view: 'editor' | 'trash' | 'settings') => void;
  language: AppLanguage;
  onLanguageChange: (lang: AppLanguage) => void;
  theme: AppTheme;
  onThemeToggle: () => void;
  unlockedNoteIds: Set<string>;
  masterUnlocked: boolean;
  poppedOutIds: Set<string>;
  platformInfo?: PlatformInfo;
  desktopOpen: boolean;
  desktopWidth: number;
  onDesktopWidthChange: (width: number) => void;
  onDesktopWidthReset: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

function isNoteCurrentlyLocked(
  note: NoteRecord,
  unlockedNoteIds: Set<string>,
  masterUnlocked: boolean
): boolean {
  if (typeof note.isLocked === 'boolean') return note.isLocked;
  if (note.lockMode === 'none') return false;
  if (note.lockMode === 'master_password' && masterUnlocked) return false;
  return !unlockedNoteIds.has(note.id);
}

function LockBadgeIcon({ mode }: { mode: LockMode }) {
  if (mode === 'device_biometric') return <Fingerprint className="h-3 w-3" />;
  if (mode === 'master_password') return <ShieldCheck className="h-3 w-3" />;
  if (mode === 'note_password') return <KeyRound className="h-3 w-3" />;
  return null;
}

export function Sidebar({
  notes,
  selectedNoteId,
  searchQuery,
  onSearchChange,
  onSelectNote,
  onCreateNote,
  activeView,
  trashedCount,
  onSelectView,
  language,
  onLanguageChange,
  theme,
  onThemeToggle,
  unlockedNoteIds,
  masterUnlocked,
  poppedOutIds,
  platformInfo = DEFAULT_PLATFORM_INFO,
  desktopOpen,
  desktopWidth,
  onDesktopWidthChange,
  onDesktopWidthReset,
  mobileOpen,
  onMobileClose,
  searchInputRef,
}: SidebarProps) {
  const t = DICTIONARY[language];
  const isTauri = isTauriRuntime();
  const isMacTauri = isTauri && platformInfo.os === 'macos';
  const showShortcutHints = !platformInfo.isMobile;
  const modKeyLabel = platformInfo.os === 'macos' || !isTauri ? '⌘' : 'Ctrl+';
  const drawerRef = useRef<HTMLDivElement>(null);
  const [isResizing, setIsResizing] = useState(false);
  const resizeStateRef = useRef<{
    startX: number;
    startWidth: number;
    isRtl: boolean;
  } | null>(null);

  const handleResizePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    resizeStateRef.current = {
      startX: e.clientX,
      startWidth: desktopWidth,
      isRtl: document.documentElement.dir === 'rtl',
    };
    setIsResizing(true);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleResizePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = resizeStateRef.current;
    if (!drag) return;
    const delta = drag.isRtl
      ? drag.startX - e.clientX
      : e.clientX - drag.startX;
    onDesktopWidthChange(drag.startWidth + delta);
  };

  const handleResizePointerEnd = () => {
    if (!resizeStateRef.current) return;
    resizeStateRef.current = null;
    setIsResizing(false);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  };

  useEffect(() => {
    return () => {
      if (resizeStateRef.current) {
        resizeStateRef.current = null;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onMobileClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, onMobileClose]);

  const query = searchQuery.trim().toLowerCase();
  const filtered = notes.filter((note) => {
    if (!query) return true;
    const locked = isNoteCurrentlyLocked(note, unlockedNoteIds, masterUnlocked);
    const titleMatch = note.title.toLowerCase().includes(query);
    // Security: never search inside encrypted/locked note bodies while locked
    if (locked) return titleMatch;
    const bodyMatch = htmlToPlainSnippet(note.content, 500)
      .toLowerCase()
      .includes(query);
    return titleMatch || bodyMatch;
  });

  const pinnedNotes = filtered.filter((n) => n.isPinned);
  const regularNotes = filtered.filter((n) => !n.isPinned);

  const renderNoteItem = (note: NoteRecord) => {
    const active = activeView === 'editor' && note.id === selectedNoteId;
    const locked = isNoteCurrentlyLocked(note, unlockedNoteIds, masterUnlocked);
    const isPopped = poppedOutIds.has(note.id);
    const dotColor = NOTE_COLORS[note.color].dot;
    const snippet = locked
      ? t.lockedPreview
      : htmlToPlainSnippet(note.content, 64) || '…';

    return (
      <button
        key={note.id}
        type="button"
        onClick={() => {
          onSelectNote(note.id);
          onMobileClose();
        }}
        className={`group relative flex w-full flex-col gap-1 rounded-xl px-3 py-2.5 text-start transition cursor-pointer ${
          active
            ? 'bg-white shadow-xs ring-1 ring-stone-200/90 dark:bg-stone-800/90 dark:ring-stone-700/80'
            : 'hover:bg-stone-200/55 dark:hover:bg-stone-800/50'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10 dark:ring-white/15"
              style={{ backgroundColor: dotColor }}
            />
            <span dir="auto" className="truncate text-[13px] font-semibold text-stone-800 dark:text-stone-100">
              {note.title.trim() || t.untitledNote}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1 text-stone-400 dark:text-stone-500">
            {isPopped && (
              <span
                title={t.poppedOutBadge}
                className="h-1.5 w-1.5 rounded-full bg-amber-500"
              />
            )}
            {note.lockMode !== 'none' && (
              <span
                className={
                  locked
                    ? 'text-stone-500 dark:text-stone-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }
              >
                {locked ? (
                  <Lock className="h-3 w-3" />
                ) : (
                  <LockBadgeIcon mode={note.lockMode} />
                )}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 ps-[18px]">
          <span
            dir="auto"
            className={`truncate text-xs ${
              locked
                ? 'italic text-stone-400 dark:text-stone-500'
                : 'text-stone-500 dark:text-stone-400'
            }`}
          >
            {snippet}
          </span>
          <span className="shrink-0 text-[10.5px] text-stone-400 dark:text-stone-500">
            {formatRelativeTime(note.updatedAt, language)}
          </span>
        </div>
      </button>
    );
  };

  const compactFooter = desktopWidth < 252;

  const sidebarContent = (
    <div
      ref={drawerRef}
      className="flex h-full w-full min-w-0 flex-col border-e border-stone-200/80 bg-[#F4F2EE] dark:border-stone-800 dark:bg-[#191816]"
    >
      {/* Top Bar (with macOS traffic-light space reservation for Tauri overlay titlebar) */}
      <div
        data-tauri-drag-region={isTauri && !platformInfo.isMobile ? true : undefined}
        className={`flex items-center justify-between px-4 pb-2.5 ${
          isMacTauri
            ? 'pt-9'
            : platformInfo.isMobile
              ? 'pt-[max(1rem,env(safe-area-inset-top))]'
              : 'pt-4'
        }`}
      >
        <div
          data-tauri-drag-region={isTauri && !platformInfo.isMobile ? true : undefined}
          className="flex items-center gap-2.5"
        >
          {!isTauri && (
            <div className="hidden sm:flex items-center gap-1.5 opacity-60">
              <span className="h-2.5 w-2.5 rounded-full bg-stone-300 dark:bg-stone-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-stone-300 dark:bg-stone-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-stone-300 dark:bg-stone-700" />
            </div>
          )}
          <span className="text-[15px] font-bold tracking-tight text-stone-800 dark:text-stone-100">
            {t.appName}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onCreateNote}
            title={showShortcutHints ? `${t.newNote} (${modKeyLabel}N)` : t.newNote}
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-xs transition hover:bg-stone-800 active:scale-[0.98] dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t.newNote}</span>
          </button>
          <button
            type="button"
            onClick={onMobileClose}
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-200/70 md:hidden dark:text-stone-400 dark:hover:bg-stone-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="px-3 pb-2.5">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute start-2.5 h-3.5 w-3.5 text-stone-400" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-xl border border-stone-200/90 bg-white/80 py-1.5 pe-12 ps-8 text-xs text-stone-800 outline-none transition placeholder:text-stone-400 focus:border-stone-400 focus:bg-white dark:border-stone-800 dark:bg-stone-900/70 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-stone-600 dark:focus:bg-stone-900"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute end-2 rounded p-0.5 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            showShortcutHints && (
              <kbd dir="ltr" className="pointer-events-none absolute end-2 rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 font-mono text-[10px] text-stone-400 dark:border-stone-700 dark:bg-stone-800">
                {modKeyLabel}K
              </kbd>
            )
          )}
        </div>
      </div>

      {/* Note List */}
      <div className="kagoz-scroll flex-1 space-y-4 overflow-y-auto px-2.5 py-1">
        {filtered.length === 0 ? (
          <div className="px-3 py-10 text-center">
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {query ? t.noNotesMatch : t.noNotesYet}
            </p>
            {!query && (
              <button
                type="button"
                onClick={onCreateNote}
                className="mt-2.5 text-xs font-medium text-stone-800 underline underline-offset-2 dark:text-stone-200 cursor-pointer"
              >
                {t.createFirstNote}
              </button>
            )}
          </div>
        ) : (
          <>
            {pinnedNotes.length > 0 && (
              <div>
                <div className="mb-1 flex items-center gap-1.5 px-2.5 text-[10.5px] font-semibold tracking-wider text-stone-400 uppercase dark:text-stone-500">
                  <Pin className="h-2.5 w-2.5" />
                  <span>{t.pinnedSection}</span>
                </div>
                <div className="space-y-0.5">
                  {pinnedNotes.map(renderNoteItem)}
                </div>
              </div>
            )}

            {regularNotes.length > 0 && (
              <div>
                <div className="mb-1 px-2.5 text-[10.5px] font-semibold tracking-wider text-stone-400 uppercase dark:text-stone-500">
                  {t.notesSection}
                </div>
                <div className="space-y-0.5">
                  {regularNotes.map(renderNoteItem)}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Trash & Settings Navigation */}
      <div className="space-y-0.5 border-t border-stone-200/70 px-2.5 py-2 dark:border-stone-800/80">
        <button
          type="button"
          onClick={() => {
            onSelectView('trash');
            onMobileClose();
          }}
          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition cursor-pointer ${
            activeView === 'trash'
              ? 'bg-white text-stone-900 shadow-xs ring-1 ring-stone-200/90 dark:bg-stone-800/90 dark:text-stone-100 dark:ring-stone-700/80'
              : 'text-stone-600 hover:bg-stone-200/55 hover:text-stone-900 dark:text-stone-300 dark:hover:bg-stone-800/50 dark:hover:text-stone-100'
          }`}
        >
          <span className="flex items-center gap-2">
            <Trash2 className="h-3.5 w-3.5" />
            <span>{t.trash}</span>
          </span>
          {trashedCount > 0 && (
            <span className="rounded-full bg-stone-200/90 px-1.5 py-0.5 text-[10px] font-semibold text-stone-700 dark:bg-stone-700 dark:text-stone-200">
              {language === 'bn'
                ? toBengaliDigits(trashedCount)
                : language === 'ar'
                  ? toArabicDigits(trashedCount)
                  : trashedCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            onSelectView('settings');
            onMobileClose();
          }}
          title={showShortcutHints ? `${t.settings} (${modKeyLabel},)` : t.settings}
          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition cursor-pointer ${
            activeView === 'settings'
              ? 'bg-white text-stone-900 shadow-xs ring-1 ring-stone-200/90 dark:bg-stone-800/90 dark:text-stone-100 dark:ring-stone-700/80'
              : 'text-stone-600 hover:bg-stone-200/55 hover:text-stone-900 dark:text-stone-300 dark:hover:bg-stone-800/50 dark:hover:text-stone-100'
          }`}
        >
          <span className="flex items-center gap-2">
            <Settings className="h-3.5 w-3.5" />
            <span>{t.settings}</span>
          </span>
        </button>
      </div>

      {/* Footer: Theme + Language Switcher */}
      <div className="flex items-center justify-between gap-1.5 border-t border-stone-200/80 px-2.5 py-2.5 dark:border-stone-800">
        <div className="flex min-w-0 items-center gap-1">
          <button
            type="button"
            onClick={onThemeToggle}
            title={theme === 'light' ? t.darkMode : t.lightMode}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-stone-600 transition hover:bg-stone-200/70 dark:text-stone-300 dark:hover:bg-stone-800 cursor-pointer"
          >
            {theme === 'light' ? (
              <Moon className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Sun className="h-3.5 w-3.5 shrink-0" />
            )}
            {!compactFooter && (
              <span className="truncate">
                {theme === 'light' ? t.darkMode : t.lightMode}
              </span>
            )}
          </button>
        </div>

        {/* Language toggle: EN / বাং / عربي */}
        <div
          dir="ltr"
          className="inline-flex shrink-0 rounded-lg border border-stone-200/90 bg-white/70 p-0.5 dark:border-stone-700 dark:bg-stone-900"
        >
          {LANGUAGE_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              lang={option.id}
              onClick={() => onLanguageChange(option.id)}
              className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold transition cursor-pointer ${
                language === option.id
                  ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                  : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
              }`}
            >
              {option.short}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop collapsible & resizable sidebar */}
      <aside
        aria-hidden={!desktopOpen}
        style={{ width: desktopOpen ? `${desktopWidth}px` : '0px' }}
        className={`relative hidden md:flex shrink-0 overflow-hidden ${
          isResizing ? '' : 'transition-[width,opacity] duration-200 ease-out'
        } ${desktopOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
      >
        {sidebarContent}
        {desktopOpen && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label={t.resizeSidebar}
            aria-valuenow={desktopWidth}
            tabIndex={0}
            title={t.resizeSidebar}
            onPointerDown={handleResizePointerDown}
            onPointerMove={handleResizePointerMove}
            onPointerUp={handleResizePointerEnd}
            onPointerCancel={handleResizePointerEnd}
            onDoubleClick={onDesktopWidthReset}
            onKeyDown={(e) => {
              const rtl = document.documentElement.dir === 'rtl';
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                onDesktopWidthChange(desktopWidth + (rtl ? -16 : 16));
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                onDesktopWidthChange(desktopWidth + (rtl ? 16 : -16));
              } else if (e.key === 'Home') {
                e.preventDefault();
                onDesktopWidthReset();
              }
            }}
            className={`group absolute inset-y-0 end-0 z-20 w-2 cursor-col-resize select-none focus:outline-none`}
          >
            <div
              className={`mx-auto h-full w-[2px] transition-colors ${
                isResizing
                  ? 'bg-amber-600/80 dark:bg-amber-400/80'
                  : 'bg-transparent group-hover:bg-stone-400/60 group-focus-visible:bg-amber-600/80 dark:group-hover:bg-stone-500/70'
              }`}
            />
          </div>
        )}
      </aside>

      {/* Mobile slide-over drawer (Phase 2 mobile-ready layout) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
            onClick={onMobileClose}
          />
          <div className="relative z-10 flex h-full w-[276px] max-w-[85vw] shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
