import { useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Fingerprint,
  Info,
  KeyRound,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type {
  AppLanguage,
  EmptyTrashResult,
  NoteRecord,
} from '../types/note';
import { DICTIONARY, formatTrashDaysLeft, isRtl } from '../lib/i18n';
import { NOTE_COLORS } from '../lib/theme';
import { htmlToPlainSnippet } from '../lib/htmlText';
import { isTauriRuntime } from '../lib/runtime';
import { DEFAULT_PLATFORM_INFO, type PlatformInfo } from '../lib/platform';
import { DeleteAuthModal } from './DeleteAuthModal';

interface TrashViewProps {
  trashedNotes: NoteRecord[];
  language: AppLanguage;
  platformInfo?: PlatformInfo;
  desktopSidebarOpen: boolean;
  onToggleDesktopSidebar: () => void;
  onOpenMobileSidebar: () => void;
  onRestoreNote: (id: string) => Promise<void>;
  onPermanentlyDeleteNote: (id: string, password?: string) => Promise<void>;
  onEmptyTrash: () => Promise<EmptyTrashResult>;
  onBackToNotes: () => void;
}

export function TrashView({
  trashedNotes,
  language,
  platformInfo = DEFAULT_PLATFORM_INFO,
  desktopSidebarOpen,
  onToggleDesktopSidebar,
  onOpenMobileSidebar,
  onRestoreNote,
  onPermanentlyDeleteNote,
  onEmptyTrash,
  onBackToNotes,
}: TrashViewProps) {
  const t = DICTIONARY[language];
  const isTauri = isTauriRuntime();
  const isMacTauri = isTauri && platformInfo.os === 'macos';
  const showShortcutHints = !platformInfo.isMobile;
  const modKeyLabel = platformInfo.os === 'macos' || !isTauri ? '⌘' : 'Ctrl+';
  const sidebarToggleLabel = desktopSidebarOpen ? t.hideSidebar : t.showSidebar;
  const sidebarToggleTitle = showShortcutHints
    ? `${sidebarToggleLabel} (${modKeyLabel}\\)`
    : sidebarToggleLabel;
  const reserveMacTrafficLights =
    isMacTauri && !desktopSidebarOpen && !isRtl(language);

  const [confirmingEmpty, setConfirmingEmpty] = useState(false);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(
    null
  );
  const [authTargetNote, setAuthTargetNote] = useState<NoteRecord | null>(null);
  const [skippedLockedBanner, setSkippedLockedBanner] = useState(false);

  const hasUnlockedTrashed = trashedNotes.some((n) => n.lockMode === 'none');

  const handleEmptyTrash = async () => {
    setConfirmingEmpty(false);
    const result = await onEmptyTrash();
    setSkippedLockedBanner(result.skippedLockedCount > 0);
  };

  return (
    <main className="paper-grain relative flex flex-1 flex-col overflow-hidden bg-[#FCFBF8] dark:bg-[#1F1E1C]">
      <header
        data-tauri-drag-region={isTauri && !platformInfo.isMobile ? true : undefined}
        className={`relative z-20 flex shrink-0 items-center justify-between border-b border-stone-200/70 dark:border-stone-800/80 ${
          reserveMacTrafficLights
            ? 'pe-4 ps-4 sm:pe-6 sm:ps-6 md:pl-20'
            : 'px-4 sm:px-6'
        } ${
          platformInfo.isMobile
            ? 'min-h-13 pt-[env(safe-area-inset-top)]'
            : 'h-13'
        }`}
      >
        <div
          data-tauri-drag-region={isTauri && !platformInfo.isMobile ? true : undefined}
          className="flex items-center gap-2"
        >
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            className="rounded-lg p-1.5 text-stone-600 hover:bg-black/5 md:hidden dark:text-stone-300 dark:hover:bg-white/10 cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleDesktopSidebar}
            title={sidebarToggleTitle}
            aria-label={sidebarToggleLabel}
            aria-expanded={desktopSidebarOpen}
            className="hidden md:inline-flex rounded-lg p-1.5 text-stone-500 transition hover:bg-black/5 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-stone-100 cursor-pointer"
          >
            {desktopSidebarOpen ? (
              <PanelLeftClose className="h-4 w-4 rtl:scale-x-[-1]" />
            ) : (
              <PanelLeftOpen className="h-4 w-4 rtl:scale-x-[-1]" />
            )}
          </button>

          <button
            type="button"
            onClick={onBackToNotes}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-stone-500 transition hover:bg-black/5 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-stone-100 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 rtl:scale-x-[-1]" />
            <span className="hidden sm:inline">{t.backToNotes}</span>
          </button>
        </div>

        {trashedNotes.length > 0 && hasUnlockedTrashed && (
          <div className="flex items-center gap-2">
            {confirmingEmpty ? (
              <div className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-2.5 py-1 shadow-xs dark:border-rose-900/60 dark:bg-stone-900">
                <span className="hidden sm:inline text-[11px] font-medium text-stone-600 dark:text-stone-300">
                  {t.emptyTrashConfirm}
                </span>
                <button
                  type="button"
                  onClick={() => void handleEmptyTrash()}
                  className="rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-rose-700 cursor-pointer"
                >
                  {t.confirm}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingEmpty(false)}
                  className="rounded-md px-1.5 py-0.5 text-[11px] font-medium text-stone-500 hover:text-stone-800 dark:text-stone-400 cursor-pointer"
                >
                  {t.cancel}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingEmpty(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200/80 bg-rose-50/70 px-2.5 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-950/60 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{t.emptyTrash}</span>
              </button>
            )}
          </div>
        )}
      </header>

      <div className="kagoz-scroll flex-1 overflow-y-auto px-6 py-8 sm:px-12 md:px-16">
        <div className="mx-auto max-w-[720px] space-y-6">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-200/80 text-stone-700 dark:bg-stone-800 dark:text-stone-200">
                <Trash2 className="h-4.5 w-4.5" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
                  {t.trashTitle}
                </h1>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {t.trashSubtitle}
                </p>
              </div>
            </div>
          </div>

          {skippedLockedBanner && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/90 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{t.emptyTrashSkippedLocked}</span>
            </div>
          )}

          {trashedNotes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-200 bg-white/60 px-6 py-14 text-center dark:border-stone-800 dark:bg-stone-900/40">
              <Trash2 className="mx-auto mb-3 h-8 w-8 text-stone-300 dark:text-stone-600" />
              <p className="text-sm font-medium text-stone-700 dark:text-stone-300">
                {t.trashEmpty}
              </p>
              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                {t.trashEmptyDesc}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {trashedNotes.map((note) => {
                const isProtected = note.lockMode !== 'none';
                const dotColor = NOTE_COLORS[note.color].dot;
                const snippet = isProtected
                  ? t.lockedPreview
                  : htmlToPlainSnippet(note.content, 110) || '…';
                const isConfirmingPermanent = confirmingDeleteId === note.id;

                return (
                  <div
                    key={note.id}
                    className="flex flex-col gap-3 rounded-2xl border border-stone-200/90 bg-white/85 p-4 shadow-xs transition dark:border-stone-800 dark:bg-stone-900/75 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10 dark:ring-white/15"
                          style={{ backgroundColor: dotColor }}
                        />
                        <h2
                          dir="auto"
                          className="truncate text-sm font-semibold text-stone-900 dark:text-stone-100"
                        >
                          {note.title.trim() || t.untitledNote}
                        </h2>
                        {isProtected && (
                          <span className="inline-flex items-center text-stone-500 dark:text-stone-400">
                            {note.lockMode === 'device_biometric' ? (
                              <Fingerprint className="h-3.5 w-3.5" />
                            ) : note.lockMode === 'master_password' ? (
                              <ShieldCheck className="h-3.5 w-3.5" />
                            ) : (
                              <KeyRound className="h-3.5 w-3.5" />
                            )}
                          </span>
                        )}
                      </div>

                      <p
                        dir="auto"
                        className={`truncate text-xs ${
                          isProtected
                            ? 'italic text-stone-400 dark:text-stone-500'
                            : 'text-stone-500 dark:text-stone-400'
                        }`}
                      >
                        {snippet}
                      </p>

                      <div className="flex items-center gap-1.5 text-[11px] text-stone-400 dark:text-stone-500">
                        <Clock className="h-3 w-3" />
                        <span>{formatTrashDaysLeft(note.deletedAt, language)}</span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void onRestoreNote(note.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>{t.restoreNote}</span>
                      </button>

                      {isConfirmingPermanent && !isProtected ? (
                        <div className="flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-2 py-1 dark:border-rose-900/60 dark:bg-stone-900">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmingDeleteId(null);
                              void onPermanentlyDeleteNote(note.id);
                            }}
                            className="rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-rose-700 cursor-pointer"
                          >
                            {t.confirm}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmingDeleteId(null)}
                            className="rounded-md px-1.5 py-0.5 text-[11px] font-medium text-stone-500 hover:text-stone-800 dark:text-stone-400 cursor-pointer"
                          >
                            {t.cancel}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (isProtected) {
                              setAuthTargetNote(note);
                            } else {
                              setConfirmingDeleteId(note.id);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200/80 px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-400 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{t.deleteForever}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {authTargetNote && (
        <DeleteAuthModal
          note={authTargetNote}
          mode="permanent"
          language={language}
          onClose={() => setAuthTargetNote(null)}
          onConfirm={(password) =>
            onPermanentlyDeleteNote(authTargetNote.id, password)
          }
        />
      )}
    </main>
  );
}
