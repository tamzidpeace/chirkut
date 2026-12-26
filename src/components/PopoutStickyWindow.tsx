import { useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { GripHorizontal, Maximize2, Pin, X } from 'lucide-react';
import type {
  AppLanguage,
  AppTheme,
  NoteColor,
  NoteRecord,
  PopoutWindowState,
} from '../types/note';
import { DICTIONARY } from '../lib/i18n';
import {
  FONT_FAMILIES,
  NOTE_COLORS,
  NOTE_COLOR_ORDER,
  getColorSurface,
} from '../lib/theme';
import type { NotePatch } from '../lib/repository';
import { RichTextEditor } from './RichTextEditor';
import { LockCurtain } from './LockCurtain';

interface PopoutStickyWindowProps {
  note: NoteRecord;
  windowState: PopoutWindowState;
  language: AppLanguage;
  theme: AppTheme;
  isLocked: boolean;
  onFocusWindow: () => void;
  onMoveResize: (patch: Partial<PopoutWindowState>) => void;
  onClose: () => void;
  onBringToMain: () => void;
  onUpdateNote: (patch: NotePatch) => void;
  onUnlockWithPassword: (password: string) => Promise<boolean>;
  onUnlockWithBiometric: () => Promise<boolean>;
}

export function PopoutStickyWindow({
  note,
  windowState,
  language,
  theme,
  isLocked,
  onFocusWindow,
  onMoveResize,
  onClose,
  onBringToMain,
  onUpdateNote,
  onUnlockWithPassword,
  onUnlockWithBiometric,
}: PopoutStickyWindowProps) {
  const t = DICTIONARY[language];
  const surface = getColorSurface(note.color, theme);
  const fontSpec = FONT_FAMILIES[note.fontFamily];
  const [dragging, setDragging] = useState(false);
  const [editor, setEditor] = useState<Editor | null>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  const dragOriginRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const resizeOriginRef = useRef<{
    startX: number;
    startY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    onFocusWindow();
    setDragging(true);
    dragOriginRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: windowState.x,
      origY: windowState.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleHeaderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragOriginRef.current) return;
    const dx = e.clientX - dragOriginRef.current.startX;
    const dy = e.clientY - dragOriginRef.current.startY;
    const nextX = Math.max(12, Math.min(window.innerWidth - 180, dragOriginRef.current.origX + dx));
    const nextY = Math.max(12, Math.min(window.innerHeight - 100, dragOriginRef.current.origY + dy));
    onMoveResize({ x: nextX, y: nextY });
  };

  const handleHeaderPointerUp = () => {
    dragOriginRef.current = null;
    setDragging(false);
  };

  const handleResizePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    onFocusWindow();
    resizeOriginRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origW: windowState.width,
      origH: windowState.height,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleResizePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeOriginRef.current) return;
    const dx = e.clientX - resizeOriginRef.current.startX;
    const dy = e.clientY - resizeOriginRef.current.startY;
    onMoveResize({
      width: Math.max(280, Math.min(640, resizeOriginRef.current.origW + dx)),
      height: Math.max(260, Math.min(680, resizeOriginRef.current.origH + dy)),
    });
  };

  const handleResizePointerUp = () => {
    resizeOriginRef.current = null;
  };

  const cycleNextColor = () => {
    const idx = NOTE_COLOR_ORDER.indexOf(note.color);
    const nextColor: NoteColor =
      NOTE_COLOR_ORDER[(idx + 1) % NOTE_COLOR_ORDER.length];
    onUpdateNote({ color: nextColor });
  };

  return (
    <div
      onPointerDown={onFocusWindow}
      style={{
        left: windowState.x,
        top: windowState.y,
        width: windowState.width,
        height: windowState.height,
        zIndex: windowState.zIndex,
        backgroundColor: surface.canvas,
        borderColor: surface.border,
      }}
      className="paper-grain fixed flex flex-col overflow-hidden rounded-2xl border shadow-2xl shadow-stone-900/20 ring-1 ring-black/5 transition-shadow dark:shadow-black/60 dark:ring-white/10"
    >
      {/* Draggable Sticky Header */}
      <div
        onPointerDown={handleHeaderPointerDown}
        onPointerMove={handleHeaderPointerMove}
        onPointerUp={handleHeaderPointerUp}
        style={{
          backgroundColor: surface.header,
          borderColor: surface.border,
        }}
        className={`flex items-center justify-between border-b px-3 py-2 select-none ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={cycleNextColor}
            title={t.paperColor}
            className="h-3 w-3 shrink-0 rounded-full ring-1 ring-black/15 transition hover:scale-110 dark:ring-white/25 cursor-pointer"
            style={{ backgroundColor: NOTE_COLORS[note.color].dot }}
          />
          <GripHorizontal className="h-3.5 w-3.5 shrink-0 text-stone-400/80" />
          <span className="truncate text-[11px] font-semibold tracking-wide text-stone-500 uppercase dark:text-stone-400">
            {t.floatingStickyTag}
          </span>
          {note.isPinned && (
            <Pin className="h-3 w-3 shrink-0 text-amber-600 dark:text-amber-400" />
          )}
        </div>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={onBringToMain}
            title={t.bringToMain}
            className="rounded-md p-1 text-stone-500 transition hover:bg-black/5 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-stone-100 cursor-pointer"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title={t.closePopout}
            className="rounded-md p-1 text-stone-500 transition hover:bg-black/5 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-stone-100 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Body */}
      {isLocked ? (
        <LockCurtain
          note={note}
          language={language}
          compact
          onUnlockWithPassword={onUnlockWithPassword}
          onUnlockWithBiometric={onUnlockWithBiometric}
        />
      ) : (
        <div className="kagoz-scroll flex flex-1 flex-col overflow-y-auto px-5 py-3">
          <input
            ref={titleInputRef}
            type="text"
            dir="auto"
            value={note.title}
            onChange={(e) => onUpdateNote({ title: e.target.value })}
            onKeyDown={(e) => {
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
            }}
            placeholder={t.titlePlaceholder}
            style={{ fontFamily: fontSpec.cssFamily }}
            className="mb-2 w-full bg-transparent text-base font-bold text-stone-900 outline-none placeholder:text-stone-400 dark:text-stone-100 dark:placeholder:text-stone-500"
          />
          <RichTextEditor
            noteId={`popout-${note.id}`}
            content={note.content}
            fontFamily={note.fontFamily}
            fontSize={note.fontSize}
            language={language}
            placeholder={t.editorPlaceholder}
            compact
            onChange={(html) => onUpdateNote({ content: html })}
            onEditorReady={setEditor}
            onFocusTitle={() => {
              const input = titleInputRef.current;
              if (!input) return;
              input.focus();
              input.setSelectionRange(input.value.length, input.value.length);
            }}
          />
        </div>
      )}

      {/* Resize grip */}
      <div
        onPointerDown={handleResizePointerDown}
        onPointerMove={handleResizePointerMove}
        onPointerUp={handleResizePointerUp}
        className="absolute right-0 bottom-0 h-4 w-4 cursor-nwse-resize"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 12 12"
          className="h-3 w-3 translate-x-0.5 translate-y-0.5 text-stone-400/70"
        >
          <path
            d="M10 2L2 10M10 6L6 10"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
}
