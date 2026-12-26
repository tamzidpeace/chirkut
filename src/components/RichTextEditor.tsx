import { useEffect, useRef } from 'react';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Placeholder from '@tiptap/extension-placeholder';
import Highlight from '@tiptap/extension-highlight';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableHeader from '@tiptap/extension-table-header';
import TableCell from '@tiptap/extension-table-cell';
import Image from '@tiptap/extension-image';
import type { AppLanguage, NoteFontFamily, NoteFontSize } from '../types/note';
import { FONT_FAMILIES, FONT_SIZES } from '../lib/theme';
import { NotionMarkdown } from '../lib/markdownExtension';
import { BlockReorder } from '../lib/blockReorderExtension';
import { BlockHandleOverlay } from './BlockHandleOverlay';
import { SlashCommandMenu } from './SlashCommandMenu';

interface RichTextEditorProps {
  noteId: string;
  content: string;
  fontFamily: NoteFontFamily;
  fontSize: NoteFontSize;
  language: AppLanguage;
  placeholder: string;
  onChange: (html: string) => void;
  onEditorReady?: (editor: Editor | null) => void;
  onFocusTitle?: () => void;
  compact?: boolean;
}

export function RichTextEditor({
  noteId,
  content,
  fontFamily,
  fontSize,
  language,
  placeholder,
  onChange,
  onEditorReady,
  onFocusTitle,
  compact = false,
}: RichTextEditorProps) {
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const onFocusTitleRef = useRef(onFocusTitle);
  onFocusTitleRef.current = onFocusTitle;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const isInternalUpdateRef = useRef(false);

  const editor = useEditor(
    {
      extensions: [
        StarterKit.configure({
          heading: { levels: [1, 2, 3, 4] },
          codeBlock: {
            HTMLAttributes: {
              spellcheck: 'false',
            },
          },
        }),
        Underline,
        Highlight,
        Link.configure({
          openOnClick: false,
          autolink: true,
        }),
        Image.configure({
          allowBase64: true,
        }),
        TaskList,
        TaskItem.configure({
          nested: true,
        }),
        Table.configure({
          resizable: false,
        }),
        TableRow,
        TableHeader,
        TableCell,
        Placeholder.configure({
          placeholder,
        }),
        NotionMarkdown,
        BlockReorder,
      ],
      content,
      editorProps: {
        handleKeyDown: (view, event) => {
          if (
            event.key === 'ArrowUp' &&
            !event.shiftKey &&
            !event.altKey &&
            !event.metaKey &&
            !event.ctrlKey &&
            onFocusTitleRef.current
          ) {
            const { selection } = view.state;
            if (selection.empty) {
              const { $from } = selection;
              if (
                $from.depth >= 1 &&
                $from.index(0) === 0 &&
                view.endOfTextblock('up')
              ) {
                event.preventDefault();
                onFocusTitleRef.current();
                return true;
              }
            }
          }
          return false;
        },
      },
      onUpdate: ({ editor: instance }) => {
        isInternalUpdateRef.current = true;
        onChangeRef.current(instance.getHTML());
      },
    },
    [noteId]
  );

  useEffect(() => {
    onEditorReady?.(editor);
    return () => onEditorReady?.(null);
  }, [editor, onEditorReady]);

  // Keep placeholder text reactive when toggling EN/BN/AR
  useEffect(() => {
    if (!editor) return;
    const ext = editor.extensionManager.extensions.find(
      (e) => e.name === 'placeholder'
    );
    if (ext) {
      ext.options.placeholder = placeholder;
      editor.view.dispatch(editor.state.tr);
    }
  }, [editor, placeholder]);

  // Bidirectional live sync between main editor and pop-out sticky windows
  useEffect(() => {
    if (!editor) return;
    if (isInternalUpdateRef.current) {
      isInternalUpdateRef.current = false;
      return;
    }
    if (editor.getHTML() !== content) {
      editor.commands.setContent(content, false);
    }
  }, [editor, content]);

  const fontSpec = FONT_FAMILIES[fontFamily];
  const sizeSpec = FONT_SIZES[fontSize];
  const computedFontPx = compact ? Math.max(13, sizeSpec.px - 1) : sizeSpec.px;

  return (
    <div
      ref={containerRef}
      dir="auto"
      className="kagoz-editor relative flex-1 text-stone-800 dark:text-stone-100"
      style={{
        fontFamily: fontSpec.cssFamily,
        fontSize: `${computedFontPx}px`,
        lineHeight: sizeSpec.lineHeight,
      }}
    >
      <EditorContent editor={editor} className="h-full" />
      <BlockHandleOverlay
        editor={editor}
        containerRef={containerRef}
        language={language}
        compact={compact}
      />
      {!compact && (
        <SlashCommandMenu
          editor={editor}
          containerRef={containerRef}
          language={language}
        />
      )}
    </div>
  );
}
