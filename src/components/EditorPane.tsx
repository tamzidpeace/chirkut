import { useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import {
  ArrowDown,
  ArrowUp,
  Bold,
  Check,
  CheckSquare,
  Code2,
  Copy,
  ExternalLink,
  Highlighter,
  Italic,
  Link2,
  List,
  ListOrdered,
  Lock,
  LockOpen,
  Menu,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  Quote,
  Strikethrough,
  Table2,
  Trash2,
  Type,
  Underline,
} from 'lucide-react';
import type {
  AppLanguage,
  AppTheme,
  NoteRecord,
} from '../types/note';
import { DICTIONARY, formatRelativeTime, isRtl } from '../lib/i18n';
import { tipTapHtmlToMarkdown } from '../lib/markdown';
import { moveCurrentTableRow } from '../lib/blockReorderExtension';
import {
  FONT_FAMILIES,
  FONT_FAMILY_ORDER,
  FONT_SIZES,
  FONT_SIZE_ORDER,
  NOTE_COLORS,
  NOTE_COLOR_ORDER,
  getColorSurface,
} from '../lib/theme';
import type { NotePatch, SetNoteLockInput } from '../lib/repository';
import { isTauriRuntime } from '../lib/runtime';
import { DEFAULT_PLATFORM_INFO, type PlatformInfo } from '../lib/platform';
import { RichTextEditor } from './RichTextEditor';
import { LockCurtain } from './LockCurtain';
import { LockSettingsModal } from './LockSettingsModal';
import { DeleteAuthModal } from './DeleteAuthModal';

interface EditorPaneProps {
  note: NoteRecord | null;
  language: AppLanguage;
  theme: AppTheme;
  platformInfo?: PlatformInfo;
  isLocked: boolean;
  isPoppedOut: boolean;
  desktopSidebarOpen: boolean;
  onToggleDesktopSidebar: () => void;
  onOpenMobileSidebar: () => void;
  onUpdateNote: (patch: NotePatch) => void;
  onDeleteNote: (id: string, password?: string) => Promise<void>;
  onTogglePopout: (noteId: string) => void;
  onUnlockWithPassword: (password: string) => Promise<boolean>;
  onUnlockWithBiometric: () => Promise<boolean>;
  onLockNow: () => void;
  onSaveLockSettings: (input: SetNoteLockInput) => Promise<void>;
  onCreateNote: () => void;
}

export function EditorPane({
  note,
  language,
  theme,
  platformInfo = DEFAULT_PLATFORM_INFO,
  isLocked,
  isPoppedOut,
  desktopSidebarOpen,
  onToggleDesktopSidebar,
  onOpenMobileSidebar,
  onUpdateNote,
  onDeleteNote,
  onTogglePopout,
  onUnlockWithPassword,
  onUnlockWithBiometric,
  onLockNow,
  onSaveLockSettings,
  onCreateNote,
}: EditorPaneProps) {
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
  const [editor, setEditor] = useState<Editor | null>(null);
  const [, setEditorTick] = useState(0);
  const [openPopover, setOpenPopover] = useState<'color' | 'font' | null>(null);
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [showDeleteAuthModal, setShowDeleteAuthModal] = useState(false);
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  // Close popovers & delete confirm when switching notes
  useEffect(() => {
    setOpenPopover(null);
    setConfirmingDelete(false);
    setShowDeleteAuthModal(false);
    setCopiedMarkdown(false);
  }, [note?.id]);

  // Trigger re-render when TipTap selection/formatting state changes so floating pill reflects active marks
  useEffect(() => {
    if (!editor) return;
    const bump = () => setEditorTick((v) => v + 1);
    editor.on('selectionUpdate', bump);
    editor.on('transaction', bump);
    return () => {
      editor.off('selectionUpdate', bump);
      editor.off('transaction', bump);
    };
  }, [editor]);

  // Click outside to close popovers
  useEffect(() => {
    if (!openPopover) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        setOpenPopover(null);
      }
    };
    window.addEventListener('pointerdown', handlePointerDown);
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, [openPopover]);

  if (!note) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center bg-[#FCFBF8] p-8 text-center dark:bg-[#1F1E1C]">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="mb-4 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-600 md:hidden dark:border-stone-700 dark:text-stone-300"
        >
          {t.notesSection}
        </button>
        {!desktopSidebarOpen && (
          <button
            type="button"
            onClick={onToggleDesktopSidebar}
            title={sidebarToggleTitle}
            className="mb-4 hidden md:inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-600 transition hover:bg-black/5 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-white/10 cursor-pointer"
          >
            <PanelLeftOpen className="h-3.5 w-3.5 rtl:scale-x-[-1]" />
            <span>{t.showSidebar}</span>
          </button>
        )}
        <p className="text-sm text-stone-500 dark:text-stone-400">
          {t.noNotesYet}
        </p>
        <button
          type="button"
          onClick={onCreateNote}
          className="mt-3 rounded-xl bg-stone-900 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 cursor-pointer"
        >
          {t.createFirstNote}
        </button>
      </main>
    );
  }

  const surface = getColorSurface(note.color, theme);
  const fontSpec = FONT_FAMILIES[note.fontFamily];

  const handleSetLink = () => {
    if (!editor) return;
    const previousUrl = editor.getAttributes('link').href as string | undefined;
    const nextUrl = window.prompt(t.linkPrompt, previousUrl ?? 'https://');
    if (nextUrl === null) return;
    if (nextUrl.trim() === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor
      .chain()
      .focus()
      .extendMarkRange('link')
      .setLink({ href: nextUrl.trim() })
      .run();
  };

  const handleCopyMarkdown = async () => {
    const bodyMd = tipTapHtmlToMarkdown(editor ? editor.getHTML() : note.content);
    const titlePart = note.title.trim() ? `# ${note.title.trim()}\n\n` : '';
    const fullMd = `${titlePart}${bodyMd}`.trim();
    try {
      await navigator.clipboard.writeText(fullMd);
      setCopiedMarkdown(true);
      window.setTimeout(() => setCopiedMarkdown(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleTitleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (
      (e.key === 'Enter' || e.key === 'ArrowDown') &&
      !e.shiftKey &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey
    ) {
      e.preventDefault();
      editor?.commands.focus('start');
    }
  };

  const focusTitleFromEditor = () => {
    const input = titleInputRef.current;
    if (!input) return;
    input.focus();
    const len = input.value.length;
    input.setSelectionRange(len, len);
  };

  return (
    <main
      style={{ backgroundColor: surface.canvas }}
      className="paper-grain relative flex flex-1 flex-col overflow-hidden transition-colors duration-200"
    >
      {/* Whisper-quiet top bar (Obvious-inspired) */}
      <header
        data-tauri-drag-region={isTauri && !platformInfo.isMobile ? true : undefined}
        className={`relative z-20 flex shrink-0 items-center justify-between ${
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
          className="flex flex-1 items-center gap-2"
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

          <span className="hidden sm:inline-block text-xs text-stone-500/80 dark:text-stone-400/80">
            {t.editedPrefix} {formatRelativeTime(note.updatedAt, language)}
          </span>
        </div>

        {/* Action controls + Popovers */}
        <div ref={popoverRef} className="relative flex items-center gap-1">
          {/* Pin toggle */}
          <button
            type="button"
            onClick={() => onUpdateNote({ isPinned: !note.isPinned })}
            title={note.isPinned ? t.unpinNote : t.pinNote}
            className={`rounded-lg p-2 transition cursor-pointer ${
              note.isPinned
                ? 'bg-black/8 text-amber-700 dark:bg-white/12 dark:text-amber-400'
                : 'text-stone-500 hover:bg-black/5 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-stone-100'
            }`}
          >
            <Pin className="h-4 w-4" />
          </button>

          {/* Paper color swatch popover trigger */}
          <button
            type="button"
            onClick={() =>
              setOpenPopover((p) => (p === 'color' ? null : 'color'))
            }
            title={t.paperColor}
            className={`flex items-center gap-1.5 rounded-lg p-2 transition cursor-pointer ${
              openPopover === 'color'
                ? 'bg-black/8 text-stone-900 dark:bg-white/12 dark:text-stone-100'
                : 'text-stone-500 hover:bg-black/5 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-stone-100'
            }`}
          >
            <span
              className="h-3.5 w-3.5 rounded-full ring-1 ring-black/20 dark:ring-white/25"
              style={{ backgroundColor: NOTE_COLORS[note.color].dot }}
            />
            <Palette className="h-3.5 w-3.5 hidden sm:block" />
          </button>

          {/* Typography popover trigger */}
          <button
            type="button"
            onClick={() =>
              setOpenPopover((p) => (p === 'font' ? null : 'font'))
            }
            title={t.typography}
            className={`rounded-lg p-2 transition cursor-pointer ${
              openPopover === 'font'
                ? 'bg-black/8 text-stone-900 dark:bg-white/12 dark:text-stone-100'
                : 'text-stone-500 hover:bg-black/5 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-stone-100'
            }`}
          >
            <Type className="h-4 w-4" />
          </button>

          {/* Quick lock button (when note has a lock configured & is currently open) */}
          {note.lockMode !== 'none' && !isLocked && (
            <button
              type="button"
              onClick={onLockNow}
              title={t.lockNow}
              className="rounded-lg p-2 text-emerald-700 transition hover:bg-emerald-500/10 dark:text-emerald-400 cursor-pointer"
            >
              <LockOpen className="h-4 w-4" />
            </button>
          )}

          {/* Lock & security settings */}
          <button
            type="button"
            onClick={() => setShowSecurityModal(true)}
            title={t.lockSettings}
            className={`rounded-lg p-2 transition cursor-pointer ${
              note.lockMode !== 'none'
                ? 'text-stone-700 hover:bg-black/5 dark:text-stone-200 dark:hover:bg-white/10'
                : 'text-stone-500 hover:bg-black/5 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-stone-100'
            }`}
          >
            <Lock className="h-4 w-4" />
          </button>

          {/* Pop-out floating sticky toggle (desktop multi-window only) */}
          {platformInfo.supportsMultiWindow && (
            <button
              type="button"
              onClick={() => onTogglePopout(note.id)}
              title={isPoppedOut ? t.poppedOutActive : t.popOut}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                isPoppedOut
                  ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                  : 'text-stone-600 hover:bg-black/5 hover:text-stone-900 dark:text-stone-300 dark:hover:bg-white/10 dark:hover:text-stone-100'
              }`}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.floatingStickyTag}</span>
            </button>
          )}

          {/* Delete with inline confirm or password/biometric auth for protected notes */}
          {confirmingDelete ? (
            <div className="ms-1 flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-2 py-1 shadow-sm dark:border-rose-900/60 dark:bg-stone-900">
              <button
                type="button"
                onClick={() => void onDeleteNote(note.id)}
                className="rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-rose-700 cursor-pointer"
              >
                {t.confirm}
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="rounded-md px-1.5 py-0.5 text-[11px] font-medium text-stone-500 hover:text-stone-800 dark:text-stone-400 cursor-pointer"
              >
                {t.cancel}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (note.lockMode !== 'none') {
                  setShowDeleteAuthModal(true);
                } else {
                  setConfirmingDelete(true);
                }
              }}
              title={t.moveToTrash}
              className="rounded-lg p-2 text-stone-400 transition hover:bg-rose-500/10 hover:text-rose-600 dark:text-stone-500 dark:hover:text-rose-400 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}

          {/* Evernote-inspired circular pastel color swatch popover */}
          {openPopover === 'color' && (
            <div className="absolute top-11 end-16 z-30 rounded-2xl border border-stone-200/90 bg-white/95 p-3 shadow-xl backdrop-blur-xl dark:border-stone-700 dark:bg-stone-900/95">
              <div className="mb-2 text-[11px] font-semibold tracking-wide text-stone-400 uppercase">
                {t.paperColor}
              </div>
              <div className="flex items-center gap-2">
                {NOTE_COLOR_ORDER.map((colorId) => {
                  const item = NOTE_COLORS[colorId];
                  const active = note.color === colorId;
                  return (
                    <button
                      key={colorId}
                      type="button"
                      title={item.label[language]}
                      onClick={() => {
                        onUpdateNote({ color: colorId });
                        setOpenPopover(null);
                      }}
                      style={{ backgroundColor: item.dot }}
                      className={`flex h-7 w-7 items-center justify-center rounded-full ring-1 ring-black/15 transition hover:scale-110 cursor-pointer ${
                        active
                          ? 'ring-2 ring-stone-900 ring-offset-2 dark:ring-white dark:ring-offset-stone-900'
                          : ''
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5 text-stone-900" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Typography & Fabric-inspired S M L XL segmented size popover */}
          {openPopover === 'font' && (
            <div className="absolute top-11 end-4 z-30 w-64 rounded-2xl border border-stone-200/90 bg-white/95 p-3.5 shadow-xl backdrop-blur-xl dark:border-stone-700 dark:bg-stone-900/95">
              <div className="mb-2 text-[11px] font-semibold tracking-wide text-stone-400 uppercase">
                {t.fontLabel}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {FONT_FAMILY_ORDER.map((fId) => {
                  const f = FONT_FAMILIES[fId];
                  const active = note.fontFamily === fId;
                  return (
                    <button
                      key={fId}
                      type="button"
                      onClick={() => onUpdateNote({ fontFamily: fId })}
                      style={{ fontFamily: f.cssFamily }}
                      className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-start text-xs transition cursor-pointer ${
                        active
                          ? 'border-stone-900 bg-stone-900 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900'
                          : 'border-stone-200 text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800'
                      }`}
                    >
                      <span className="font-medium">{f.label[language]}</span>
                      <span className="text-[11px] opacity-75">{f.sample}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3.5 mb-2 text-[11px] font-semibold tracking-wide text-stone-400 uppercase">
                {t.sizeLabel}
              </div>
              <div className="grid grid-cols-4 gap-1 rounded-xl bg-stone-100 p-1 dark:bg-stone-800">
                {FONT_SIZE_ORDER.map((sId) => {
                  const s = FONT_SIZES[sId];
                  const active = note.fontSize === sId;
                  return (
                    <button
                      key={sId}
                      type="button"
                      onClick={() => onUpdateNote({ fontSize: sId })}
                      className={`rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-stone-100'
                          : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
                      }`}
                    >
                      {s.badge}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Content or Lock Curtain */}
      {isLocked ? (
        <LockCurtain
          note={note}
          language={language}
          onUnlockWithPassword={onUnlockWithPassword}
          onUnlockWithBiometric={onUnlockWithBiometric}
        />
      ) : (
        <>
          <div className="kagoz-scroll flex-1 overflow-y-auto px-6 pt-4 pb-28 sm:px-12 md:px-16">
            <div className="mx-auto flex min-h-full max-w-[700px] flex-col">
              <input
                ref={titleInputRef}
                type="text"
                dir="auto"
                value={note.title}
                onChange={(e) => onUpdateNote({ title: e.target.value })}
                onKeyDown={handleTitleKeyDown}
                placeholder={t.titlePlaceholder}
                style={{ fontFamily: fontSpec.cssFamily }}
                className="mb-4 w-full bg-transparent text-2xl font-bold tracking-tight text-stone-900 outline-none placeholder:text-stone-400/70 sm:text-3xl dark:text-stone-100 dark:placeholder:text-stone-500/60"
              />

              <RichTextEditor
                noteId={note.id}
                content={note.content}
                fontFamily={note.fontFamily}
                fontSize={note.fontSize}
                language={language}
                placeholder={t.editorPlaceholder}
                onChange={(html) => onUpdateNote({ content: html })}
                onEditorReady={setEditor}
                onFocusTitle={focusTitleFromEditor}
              />
            </div>
          </div>

          {/* Obvious-inspired bottom floating formatting pill (+ contextual Table bar) */}
          {editor && (
            <div className="pointer-events-none absolute inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 flex flex-col items-center justify-center gap-1.5 px-4">
              {editor.isActive('table') && (
                <div className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-stone-200/90 bg-white/95 px-2 py-1 text-[11px] font-medium text-stone-600 shadow-md backdrop-blur-xl dark:border-stone-700/80 dark:bg-stone-900/95 dark:text-stone-300">
                  <button
                    type="button"
                    onClick={() => editor.chain().focus().addRowAfter().run()}
                    className="rounded-md px-2 py-0.5 transition hover:bg-stone-100 hover:text-stone-900 dark:hover:bg-stone-800 dark:hover:text-stone-100 cursor-pointer"
                  >
                    + {t.tableAddRow}
                  </button>
                  <button
                    type="button"
                    onClick={() => editor.chain().focus().addColumnAfter().run()}
                    className="rounded-md px-2 py-0.5 transition hover:bg-stone-100 hover:text-stone-900 dark:hover:bg-stone-800 dark:hover:text-stone-100 cursor-pointer"
                  >
                    + {t.tableAddCol}
                  </button>
                  <div className="mx-0.5 h-3.5 w-px bg-stone-200 dark:bg-stone-700" />
                  <button
                    type="button"
                    title={t.tableMoveRowUp}
                    onClick={() => moveCurrentTableRow(editor, 'up')}
                    className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 transition hover:bg-stone-100 hover:text-stone-900 dark:hover:bg-stone-800 dark:hover:text-stone-100 cursor-pointer"
                  >
                    <ArrowUp className="h-3 w-3" />
                    <span>{t.tableAddRow}</span>
                  </button>
                  <button
                    type="button"
                    title={t.tableMoveRowDown}
                    onClick={() => moveCurrentTableRow(editor, 'down')}
                    className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 transition hover:bg-stone-100 hover:text-stone-900 dark:hover:bg-stone-800 dark:hover:text-stone-100 cursor-pointer"
                  >
                    <ArrowDown className="h-3 w-3" />
                    <span>{t.tableAddRow}</span>
                  </button>
                  <div className="mx-0.5 h-3.5 w-px bg-stone-200 dark:bg-stone-700" />
                  <button
                    type="button"
                    onClick={() => editor.chain().focus().deleteRow().run()}
                    className="rounded-md px-2 py-0.5 transition hover:bg-stone-100 hover:text-stone-900 dark:hover:bg-stone-800 dark:hover:text-stone-100 cursor-pointer"
                  >
                    - {t.tableDelRow}
                  </button>
                  <button
                    type="button"
                    onClick={() => editor.chain().focus().deleteColumn().run()}
                    className="rounded-md px-2 py-0.5 transition hover:bg-stone-100 hover:text-stone-900 dark:hover:bg-stone-800 dark:hover:text-stone-100 cursor-pointer"
                  >
                    - {t.tableDelCol}
                  </button>
                  <button
                    type="button"
                    onClick={() => editor.chain().focus().deleteTable().run()}
                    className="rounded-md px-2 py-0.5 text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50 cursor-pointer"
                  >
                    {t.tableDel}
                  </button>
                </div>
              )}

              <div className="pointer-events-auto flex max-w-full items-center gap-0.5 overflow-x-auto rounded-2xl border border-stone-200/90 bg-white/92 px-2 py-1.5 shadow-lg shadow-stone-900/8 backdrop-blur-xl dark:border-stone-700/80 dark:bg-stone-900/92 dark:shadow-black/40">
                {([1, 2, 3] as const).map((level) => {
                  const active = editor.isActive('heading', { level });
                  const label =
                    level === 1 ? t.fmtH1 : level === 2 ? t.fmtH2 : t.fmtH3;
                  return (
                    <button
                      key={level}
                      type="button"
                      title={label}
                      onClick={() =>
                        editor.chain().focus().toggleHeading({ level }).run()
                      }
                      className={`rounded-lg px-2 py-1 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                          : 'text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100'
                      }`}
                    >
                      H{level}
                    </button>
                  );
                })}

                <div className="mx-1 h-4 w-px bg-stone-200 dark:bg-stone-700" />

                {[
                  {
                    icon: Bold,
                    title: t.fmtBold,
                    active: editor.isActive('bold'),
                    action: () => editor.chain().focus().toggleBold().run(),
                  },
                  {
                    icon: Italic,
                    title: t.fmtItalic,
                    active: editor.isActive('italic'),
                    action: () => editor.chain().focus().toggleItalic().run(),
                  },
                  {
                    icon: Underline,
                    title: t.fmtUnderline,
                    active: editor.isActive('underline'),
                    action: () => editor.chain().focus().toggleUnderline().run(),
                  },
                  {
                    icon: Strikethrough,
                    title: t.fmtStrike,
                    active: editor.isActive('strike'),
                    action: () => editor.chain().focus().toggleStrike().run(),
                  },
                  {
                    icon: Highlighter,
                    title: t.fmtHighlight,
                    active: editor.isActive('highlight'),
                    action: () => editor.chain().focus().toggleHighlight().run(),
                  },
                ].map((btn) => {
                  const Icon = btn.icon;
                  return (
                    <button
                      key={btn.title}
                      type="button"
                      title={btn.title}
                      onClick={btn.action}
                      className={`rounded-lg p-1.5 transition cursor-pointer ${
                        btn.active
                          ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                          : 'text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  );
                })}

                <div className="mx-1 h-4 w-px bg-stone-200 dark:bg-stone-700" />

                {[
                  {
                    icon: List,
                    title: t.fmtBulletList,
                    active: editor.isActive('bulletList'),
                    action: () =>
                      editor.chain().focus().toggleBulletList().run(),
                  },
                  {
                    icon: ListOrdered,
                    title: t.fmtOrderedList,
                    active: editor.isActive('orderedList'),
                    action: () =>
                      editor.chain().focus().toggleOrderedList().run(),
                  },
                  {
                    icon: CheckSquare,
                    title: t.fmtTaskList,
                    active: editor.isActive('taskList'),
                    action: () =>
                      editor.chain().focus().toggleTaskList().run(),
                  },
                  {
                    icon: Quote,
                    title: t.fmtQuote,
                    active: editor.isActive('blockquote'),
                    action: () =>
                      editor.chain().focus().toggleBlockquote().run(),
                  },
                  {
                    icon: Code2,
                    title: t.fmtCodeBlock,
                    active: editor.isActive('codeBlock'),
                    action: () =>
                      editor.chain().focus().toggleCodeBlock().run(),
                  },
                  {
                    icon: Table2,
                    title: t.fmtTable,
                    active: editor.isActive('table'),
                    action: () =>
                      editor
                        .chain()
                        .focus()
                        .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                        .run(),
                  },
                  {
                    icon: Link2,
                    title: t.fmtLink,
                    active: editor.isActive('link'),
                    action: handleSetLink,
                  },
                ].map((btn) => {
                  const Icon = btn.icon;
                  return (
                    <button
                      key={btn.title}
                      type="button"
                      title={btn.title}
                      onClick={btn.action}
                      className={`rounded-lg p-1.5 transition cursor-pointer ${
                        btn.active
                          ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                          : 'text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  );
                })}

                <div className="mx-1 h-4 w-px bg-stone-200 dark:bg-stone-700" />

                <button
                  type="button"
                  title={copiedMarkdown ? t.copiedMarkdown : t.copyMarkdown}
                  onClick={() => void handleCopyMarkdown()}
                  className={`rounded-lg p-1.5 transition cursor-pointer ${
                    copiedMarkdown
                      ? 'bg-emerald-600 text-white dark:bg-emerald-500'
                      : 'text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100'
                  }`}
                >
                  {copiedMarkdown ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Evernote-inspired understated bottom-right status */}
          <div className="pointer-events-none absolute end-5 bottom-4 hidden lg:block text-[11px] text-stone-400/80 dark:text-stone-500/80">
            {t.allChangesSaved}
          </div>
        </>
      )}

      {showSecurityModal && (
        <LockSettingsModal
          note={note}
          language={language}
          supportsBiometric={platformInfo.supportsBiometric}
          onClose={() => setShowSecurityModal(false)}
          onSave={onSaveLockSettings}
        />
      )}

      {showDeleteAuthModal && (
        <DeleteAuthModal
          note={note}
          mode="trash"
          language={language}
          onClose={() => setShowDeleteAuthModal(false)}
          onConfirm={(password) => onDeleteNote(note.id, password)}
        />
      )}
    </main>
  );
}
