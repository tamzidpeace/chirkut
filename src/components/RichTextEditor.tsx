import { useEffect, useRef } from 'react';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Placeholder from '@tiptap/extension-placeholder';
import type { NoteFontFamily, NoteFontSize } from '../types/note';
import { FONT_FAMILIES, FONT_SIZES } from '../lib/theme';

interface RichTextEditorProps {
  noteId: string;
  content: string;
  fontFamily: NoteFontFamily;
  fontSize: NoteFontSize;
  placeholder: string;
  onChange: (html: string) => void;
  onEditorReady?: (editor: Editor | null) => void;
  compact?: boolean;
}

export function RichTextEditor({
  noteId,
  content,
  fontFamily,
  fontSize,
  placeholder,
  onChange,
  onEditorReady,
  compact = false,
}: RichTextEditorProps) {
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const isInternalUpdateRef = useRef(false);

  const editor = useEditor(
    {
      extensions: [
        StarterKit.configure({
          heading: { levels: [1, 2, 3] },
        }),
        Underline,
        Link.configure({
          openOnClick: false,
          autolink: true,
        }),
        TaskList,
        TaskItem.configure({
          nested: true,
        }),
        Placeholder.configure({
          placeholder,
        }),
      ],
      content,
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

  // Keep placeholder text reactive when toggling EN/BN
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
      dir="auto"
      className="kagoz-editor flex-1 text-stone-800 dark:text-stone-100"
      style={{
        fontFamily: fontSpec.cssFamily,
        fontSize: `${computedFontPx}px`,
        lineHeight: sizeSpec.lineHeight,
      }}
    >
      <EditorContent editor={editor} className="h-full" />
    </div>
  );
}
