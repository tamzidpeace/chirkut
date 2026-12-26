import { useCallback, useEffect, useRef, useState } from 'react';
import { listen } from '@tauri-apps/api/event';
import type { Editor } from '@tiptap/react';
import { Maximize2, Pin, PinOff, X } from 'lucide-react';
import type {
  AppSettings,
  NoteColor,
  NoteRecord,
} from '../types/note';
import { DICTIONARY, languageDir } from '../lib/i18n';
import {
  FONT_FAMILIES,
  NOTE_COLORS,
  NOTE_COLOR_ORDER,
  getColorSurface,
} from '../lib/theme';
import { noteRepository, type NotePatch } from '../lib/repository';
import { platformAdapter } from '../lib/platform';
import { RichTextEditor } from './RichTextEditor';
import { LockCurtain } from './LockCurtain';

interface NativeStickyWindowProps {
  noteId: string;
}

export function NativeStickyWindow({ noteId }: NativeStickyWindowProps) {
  const [note, setNote] = useState<NoteRecord | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [alwaysOnTop, setAlwaysOnTop] = useState(true);
  const [editor, setEditor] = useState<Editor | null>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const saveTimerRef = useRef<number | null>(null);
  const pendingPatchRef = useRef<NotePatch | null>(null);

  const loadData = useCallback(async () => {
    const [fetchedNote, fetchedSettings] = await Promise.all([
      noteRepository.getNote(noteId),
      noteRepository.getSettings(),
    ]);
    if (!fetchedNote) {
      await platformAdapter.closeCurrentWindow();
      return;
    }
    setNote((prev) => {
      if (pendingPatchRef.current && prev) {
        return { ...fetchedNote, ...pendingPatchRef.current };
      }
      return fetchedNote;
    });
    setSettings(fetchedSettings);
  }, [noteId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!settings) return;
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
    document.documentElement.lang = settings.language;
    document.documentElement.dir = languageDir(settings.language);
  }, [settings]);

  useEffect(() => {
    let disposed = false;
    const cleanups: Array<() => void> = [];

    void listen<{ noteId: string; action: string }>(
      'kagoz:note-updated',
      (event) => {
        if (disposed || event.payload.noteId !== noteId) return;
        if (event.payload.action === 'deleted') {
          void platformAdapter.closeCurrentWindow();
          return;
        }
        void loadData();
      }
    ).then((unlisten) => {
      if (disposed) unlisten();
      else cleanups.push(unlisten);
    });

    void listen<AppSettings>('kagoz:settings-updated', (event) => {
      if (!disposed) setSettings(event.payload);
    }).then((unlisten) => {
      if (disposed) unlisten();
      else cleanups.push(unlisten);
    });

    return () => {
      disposed = true;
      cleanups.forEach((fn) => fn());
    };
  }, [noteId, loadData]);

  const flushPendingSave = useCallback(async () => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const patch = pendingPatchRef.current;
    if (!patch) return;
    pendingPatchRef.current = null;
    try {
      await noteRepository.updateNote(noteId, patch);
    } catch {
      // Keep editor responsive; next change will retry
    }
  }, [noteId]);

  useEffect(() => {
    return () => {
      void flushPendingSave();
    };
  }, [flushPendingSave]);

  const handleUpdate = useCallback(
    (patch: NotePatch, immediate = false) => {
      const now = new Date().toISOString();
      setNote((prev) => (prev ? { ...prev, ...patch, updatedAt: now } : prev));
      pendingPatchRef.current = { ...(pendingPatchRef.current ?? {}), ...patch };

      if (immediate) {
        void flushPendingSave();
        return;
      }

      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = window.setTimeout(() => {
        void flushPendingSave();
      }, 180);
    },
    [flushPendingSave]
  );

  if (!note || !settings) {
    return (
      <div className="h-screen w-screen bg-[#FCFBF8] dark:bg-[#1F1E1C]" />
    );
  }

  const language = settings.language;
  const theme = settings.theme;
  const t = DICTIONARY[language];
  const surface = getColorSurface(note.color, theme);
  const fontSpec = FONT_FAMILIES[note.fontFamily];
  const isLocked = Boolean(note.isLocked);

  const cycleNextColor = () => {
    const idx = NOTE_COLOR_ORDER.indexOf(note.color);
    const nextColor: NoteColor =
      NOTE_COLOR_ORDER[(idx + 1) % NOTE_COLOR_ORDER.length];
    handleUpdate({ color: nextColor }, true);
  };

  const toggleAlwaysOnTop = async () => {
    const next = !alwaysOnTop;
    setAlwaysOnTop(next);
    await platformAdapter.setCurrentWindowAlwaysOnTop(next);
  };

  return (
    <div
      style={{
        backgroundColor: surface.canvas,
        borderColor: surface.border,
      }}
      className="paper-grain flex h-screen w-screen flex-col overflow-hidden border text-stone-900 dark:text-stone-100"
    >
      {/* Native Drag Header */}
      <div
        style={{
          backgroundColor: surface.header,
          borderColor: surface.border,
        }}
        className="flex shrink-0 items-center justify-between border-b px-3 py-2 select-none"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <button
            type="button"
            onClick={cycleNextColor}
            title={t.paperColor}
            className="h-3 w-3 shrink-0 rounded-full ring-1 ring-black/15 transition hover:scale-110 dark:ring-white/25 cursor-pointer"
            style={{ backgroundColor: NOTE_COLORS[note.color].dot }}
          />
          <div
            data-tauri-drag-region
            className="flex min-w-0 flex-1 items-center gap-1.5 cursor-grab active:cursor-grabbing"
          >
            <span className="pointer-events-none truncate text-[11px] font-semibold tracking-wide text-stone-500 uppercase dark:text-stone-400">
              {t.floatingStickyTag}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => void toggleAlwaysOnTop()}
            title={t.alwaysOnTop}
            className={`rounded-md p-1 transition cursor-pointer ${
              alwaysOnTop
                ? 'text-amber-700 hover:bg-black/5 dark:text-amber-400 dark:hover:bg-white/10'
                : 'text-stone-400 hover:bg-black/5 hover:text-stone-800 dark:text-stone-500 dark:hover:bg-white/10 dark:hover:text-stone-100'
            }`}
          >
            {alwaysOnTop ? (
              <Pin className="h-3.5 w-3.5" />
            ) : (
              <PinOff className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => void platformAdapter.focusMainWindow(note.id)}
            title={t.bringToMain}
            className="rounded-md p-1 text-stone-500 transition hover:bg-black/5 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-stone-100 cursor-pointer"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={async () => {
              await flushPendingSave();
              await platformAdapter.closeCurrentWindow();
            }}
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
          onUnlockWithPassword={async (password) => {
            try {
              const unlocked = await noteRepository.unlockNote(note.id, password);
              if (unlocked) setNote(unlocked);
              return true;
            } catch {
              return false;
            }
          }}
          onUnlockWithBiometric={async () => {
            try {
              const unlocked = await noteRepository.unlockNote(note.id);
              if (unlocked) setNote(unlocked);
              return true;
            } catch {
              return false;
            }
          }}
        />
      ) : (
        <div className="kagoz-scroll flex flex-1 flex-col overflow-y-auto px-5 py-3">
          <input
            ref={titleInputRef}
            type="text"
            dir="auto"
            value={note.title}
            onChange={(e) => handleUpdate({ title: e.target.value })}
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
            noteId={`native-sticky-${note.id}`}
            content={note.content}
            fontFamily={note.fontFamily}
            fontSize={note.fontSize}
            language={language}
            placeholder={t.editorPlaceholder}
            compact
            onChange={(html) => handleUpdate({ content: html })}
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
    </div>
  );
}
