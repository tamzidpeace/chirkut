import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import {
  CheckSquare,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Minus,
  Quote,
  Table2,
  type LucideIcon,
} from 'lucide-react';
import type { AppLanguage } from '../types/note';
import { DICTIONARY } from '../lib/i18n';

interface SlashCommandMenuProps {
  editor: Editor | null;
  containerRef: React.RefObject<HTMLDivElement | null>;
  language: AppLanguage;
}

interface SlashCommandItem {
  id: string;
  label: string;
  shortcut: string;
  keywords: string[];
  icon: LucideIcon;
  run: (editor: Editor) => void;
}

interface SlashMenuState {
  from: number;
  to: number;
  query: string;
  top: number;
  left: number;
}

export function SlashCommandMenu({
  editor,
  containerRef,
  language,
}: SlashCommandMenuProps) {
  const t = DICTIONARY[language];
  const [menu, setMenu] = useState<SlashMenuState | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const dismissedPosRef = useRef<number | null>(null);

  const items = useMemo<SlashCommandItem[]>(
    () => [
      {
        id: 'h1',
        label: t.fmtH1,
        shortcut: '#',
        keywords: ['h1', 'heading', 'heading1', 'title'],
        icon: Heading1,
        run: (ed) => ed.chain().focus().toggleHeading({ level: 1 }).run(),
      },
      {
        id: 'h2',
        label: t.fmtH2,
        shortcut: '##',
        keywords: ['h2', 'heading', 'heading2', 'subtitle'],
        icon: Heading2,
        run: (ed) => ed.chain().focus().toggleHeading({ level: 2 }).run(),
      },
      {
        id: 'h3',
        label: t.fmtH3,
        shortcut: '###',
        keywords: ['h3', 'heading', 'heading3'],
        icon: Heading3,
        run: (ed) => ed.chain().focus().toggleHeading({ level: 3 }).run(),
      },
      {
        id: 'todo',
        label: t.fmtTaskList,
        shortcut: '[]',
        keywords: ['todo', 'task', 'check', 'checklist', 'checkbox'],
        icon: CheckSquare,
        run: (ed) => ed.chain().focus().toggleTaskList().run(),
      },
      {
        id: 'bullet',
        label: t.fmtBulletList,
        shortcut: '-',
        keywords: ['bullet', 'list', 'ul'],
        icon: List,
        run: (ed) => ed.chain().focus().toggleBulletList().run(),
      },
      {
        id: 'ordered',
        label: t.fmtOrderedList,
        shortcut: '1.',
        keywords: ['numbered', 'ordered', 'list', 'ol', '1'],
        icon: ListOrdered,
        run: (ed) => ed.chain().focus().toggleOrderedList().run(),
      },
      {
        id: 'quote',
        label: t.fmtQuote,
        shortcut: '>',
        keywords: ['quote', 'blockquote', 'callout'],
        icon: Quote,
        run: (ed) => ed.chain().focus().toggleBlockquote().run(),
      },
      {
        id: 'code',
        label: t.fmtCodeBlock,
        shortcut: '```',
        keywords: ['code', 'codeblock', 'pre', 'snippet'],
        icon: Code2,
        run: (ed) => ed.chain().focus().toggleCodeBlock().run(),
      },
      {
        id: 'table',
        label: t.fmtTable,
        shortcut: '|',
        keywords: ['table', 'grid', 'columns', 'rows'],
        icon: Table2,
        run: (ed) =>
          ed
            .chain()
            .focus()
            .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
            .run(),
      },
      {
        id: 'divider',
        label: t.fmtDivider,
        shortcut: '---',
        keywords: ['divider', 'hr', 'line', 'rule', 'separator'],
        icon: Minus,
        run: (ed) => ed.chain().focus().setHorizontalRule().run(),
      },
    ],
    [t]
  );

  const filtered = useMemo(() => {
    if (!menu) return [];
    const q = menu.query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        it.label.toLowerCase().includes(q) ||
        it.keywords.some((kw) => kw.includes(q)) ||
        it.shortcut.includes(q)
    );
  }, [items, menu]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [menu?.query, menu?.from]);

  const executeItem = useCallback(
    (item: SlashCommandItem) => {
      if (!editor || !menu) return;
      editor
        .chain()
        .focus()
        .deleteRange({ from: menu.from, to: menu.to })
        .run();
      item.run(editor);
      setMenu(null);
      dismissedPosRef.current = null;
    },
    [editor, menu]
  );

  // Detect `/` trigger at start of line or after whitespace
  useEffect(() => {
    if (!editor) return;

    const updateMenu = () => {
      if (!containerRef.current) {
        setMenu(null);
        return;
      }

      const { state, view } = editor;
      const { selection } = state;
      if (!selection.empty || editor.isActive('codeBlock')) {
        setMenu(null);
        return;
      }

      const { $from } = selection;
      const textBefore = $from.parent.textBetween(
        0,
        $from.parentOffset,
        undefined,
        '\ufffc'
      );

      // Match `/` at start of block or preceded by whitespace, followed by <= 20 non-space chars
      const match = /(?:^|\s)\/([^\s/]{0,20})$/.exec(textBefore);
      if (!match) {
        dismissedPosRef.current = null;
        setMenu(null);
        return;
      }

      const slashOffsetInMatch = match[0].lastIndexOf('/');
      const from =
        selection.from - (match[0].length - slashOffsetInMatch);
      const to = selection.from;

      if (dismissedPosRef.current === from) {
        setMenu(null);
        return;
      }

      try {
        const coords = view.coordsAtPos(from);
        const containerRect = containerRef.current.getBoundingClientRect();
        const rawLeft = coords.left - containerRect.left;
        const maxLeft = Math.max(0, containerRect.width - 236);
        setMenu({
          from,
          to,
          query: match[1] ?? '',
          top: coords.bottom - containerRect.top + 6,
          left: Math.max(0, Math.min(rawLeft, maxLeft)),
        });
      } catch {
        setMenu(null);
      }
    };

    const onBlur = () => {
      // Small delay so button clicks inside menu can fire first
      window.setTimeout(() => {
        setMenu(null);
      }, 150);
    };

    editor.on('selectionUpdate', updateMenu);
    editor.on('update', updateMenu);
    editor.on('blur', onBlur);
    return () => {
      editor.off('selectionUpdate', updateMenu);
      editor.off('update', updateMenu);
      editor.off('blur', onBlur);
    };
  }, [containerRef, editor]);

  // Keyboard navigation while slash menu is visible
  useEffect(() => {
    if (!menu || !editor) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        dismissedPosRef.current = menu.from;
        setMenu(null);
        return;
      }

      if (filtered.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        setSelectedIndex((prev) => (prev + 1) % filtered.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        setSelectedIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
      } else if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        e.stopPropagation();
        const chosen = filtered[selectedIndex] ?? filtered[0];
        if (chosen) executeItem(chosen);
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [editor, executeItem, filtered, menu, selectedIndex]);

  if (!menu || filtered.length === 0) return null;

  return (
    <div
      style={{
        top: `${menu.top}px`,
        left: `${menu.left}px`,
      }}
      onMouseDown={(e) => e.preventDefault()}
      className="kagoz-scroll absolute z-30 max-h-64 w-56 overflow-y-auto rounded-2xl border border-stone-200/90 bg-white/95 p-1.5 shadow-xl shadow-stone-900/10 backdrop-blur-xl dark:border-stone-700 dark:bg-stone-900/95 dark:shadow-black/50"
    >
      <div className="px-2 py-1 text-[10px] font-semibold tracking-wider text-stone-400 uppercase dark:text-stone-500">
        {t.slashMenuTitle}
      </div>
      <div className="space-y-0.5">
        {filtered.map((item, idx) => {
          const Icon = item.icon;
          const active = idx === selectedIndex;
          return (
            <button
              key={item.id}
              type="button"
              onMouseEnter={() => setSelectedIndex(idx)}
              onClick={() => executeItem(item)}
              className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                active
                  ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                  : 'text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-800'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" />
                <span className="truncate">{item.label}</span>
              </span>
              <kbd
                dir="ltr"
                className={`shrink-0 rounded px-1 py-0.5 font-mono text-[10px] ${
                  active
                    ? 'bg-white/15 text-white/90 dark:bg-black/15 dark:text-stone-900/80'
                    : 'bg-stone-100 text-stone-400 dark:bg-stone-800 dark:text-stone-500'
                }`}
              >
                {item.shortcut}
              </kbd>
            </button>
          );
        })}
      </div>
    </div>
  );
}
