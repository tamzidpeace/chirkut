import { Extension, InputRule } from '@tiptap/react';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { DOMSerializer, type Slice } from '@tiptap/pm/model';
import {
  isPlainCodeHtmlClipboard,
  isSafeUrl,
  looksLikeMarkdown,
  markdownToTipTapHtml,
  tipTapHtmlToMarkdown,
} from './markdown';

const MARKDOWN_LINK_INPUT_REGEX = /(?<!!)\[([^[\]]+)\]\(([^()\s]+)\)$/;
const MARKDOWN_IMAGE_INPUT_REGEX = /!\[([^[\]]*)\]\(([^()\s]+)\)$/;
const UPPERCASE_CHECKED_TASK_REGEX = /^\s*\[X\]\s$/;
const BULLET_TO_TASK_REGEX = /^\[([ xX]?)\]\s$/;

function serializeSliceToMarkdown(slice: Slice, schema: Parameters<typeof DOMSerializer.fromSchema>[0]): string {
  if (typeof document === 'undefined') {
    return slice.content.textBetween(0, slice.content.size, '\n\n');
  }
  const serializer = DOMSerializer.fromSchema(schema);
  const container = document.createElement('div');
  const fragment = serializer.serializeFragment(slice.content);
  container.appendChild(fragment);
  return tipTapHtmlToMarkdown(container.innerHTML);
}

/**
 * Adds full Notion-style Markdown UX to TipTap:
 * - Live `[label](url)` link & `![alt](url)` image input rules
 * - `- [ ] ` / `- [x] ` / `[X] ` seamless checklist conversion (including inside bullet lists)
 * - Smart Markdown paste (GFM headings, checklists, tables, code blocks, quotes, links, highlights)
 * - Clean GFM Markdown plain-text clipboard copy
 * - Cmd/Ctrl+Click to open links in browser
 */
export const NotionMarkdown = Extension.create({
  name: 'notionMarkdown',
  priority: 1000,

  addInputRules() {
    const editor = this.editor;

    return [
      // Inline Markdown link: [label](https://...)
      new InputRule({
        find: MARKDOWN_LINK_INPUT_REGEX,
        handler: ({ state, range, match }) => {
          const [, label, href] = match;
          if (!label || !href || !isSafeUrl(href)) return null;
          const linkMark = state.schema.marks.link;
          if (!linkMark) return null;

          const { tr } = state;
          tr.replaceWith(
            range.from,
            range.to,
            state.schema.text(label, [linkMark.create({ href })])
          );
          // Clear stored link mark so subsequent typing isn't trapped inside the link
          tr.removeStoredMark(linkMark);
        },
      }),

      // Inline Markdown image: ![alt](https://...)
      new InputRule({
        find: MARKDOWN_IMAGE_INPUT_REGEX,
        handler: ({ state, range, match }) => {
          const [, alt, src] = match;
          if (!src || !isSafeUrl(src, true)) return null;
          const imageNode = state.schema.nodes.image;
          if (!imageNode) return null;

          state.tr.replaceWith(
            range.from,
            range.to,
            imageNode.create({ src, alt: alt || '' })
          );
        },
      }),

      // Typing `- [ ] `, `- [] `, or `- [x] ` (after `- ` auto-converted into a bulletList) turns the bullet into a TaskItem
      new InputRule({
        find: BULLET_TO_TASK_REGEX,
        handler: ({ state, range, match }) => {
          const { $from } = state.selection;
          let inBulletItem = false;
          for (let d = $from.depth; d > 0; d--) {
            const name = $from.node(d).type.name;
            if (name === 'taskItem') return null;
            if (name === 'bulletList') {
              inBulletItem = true;
              break;
            }
          }
          if (!inBulletItem) return null;

          const checked = (match[1] ?? '').toLowerCase() === 'x';
          // Synchronously delete matched brackets so TipTap cancels the space insertion & blocks nested TaskItem wrapping
          state.tr.delete(range.from, range.to);

          queueMicrotask(() => {
            const chain = editor.chain().focus().toggleTaskList();
            if (checked) {
              chain.updateAttributes('taskItem', { checked: true });
            }
            chain.run();
          });
        },
      }),

      // Support uppercase `[X] ` at paragraph start (TipTap's built-in TaskItem only matches lowercase `[x] `)
      new InputRule({
        find: UPPERCASE_CHECKED_TASK_REGEX,
        handler: ({ state, range }) => {
          const { $from } = state.selection;
          if ($from.parent.type.name === 'codeBlock') return null;
          for (let d = $from.depth; d > 0; d--) {
            if ($from.node(d).type.name === 'taskItem') return null;
          }

          state.tr.delete(range.from, range.to);
          queueMicrotask(() => {
            editor
              .chain()
              .focus()
              .toggleTaskList()
              .updateAttributes('taskItem', { checked: true })
              .run();
          });
        },
      }),
    ];
  },

  addProseMirrorPlugins() {
    const editor = this.editor;

    return [
      new Plugin({
        key: new PluginKey('chirkutNotionMarkdown'),
        props: {
          handlePaste: (view, event) => {
            // Never transform Markdown when pasting inside a fenced code block
            if (editor.isActive('codeBlock')) {
              return false;
            }

            const clipboard = event.clipboardData;
            if (!clipboard) return false;

            const plain = clipboard.getData('text/plain');
            const html = clipboard.getData('text/html');

            if (!plain || !looksLikeMarkdown(plain)) {
              return false;
            }

            // Preserve native rich HTML paste from web pages / other rich editors
            if (html && !isPlainCodeHtmlClipboard(html)) {
              return false;
            }

            const convertedHtml = markdownToTipTapHtml(plain);
            if (!convertedHtml) return false;

            event.preventDefault();
            // Ensure focus stays on this view and insert parsed Markdown nodes
            if (!view.hasFocus()) {
              view.focus();
            }
            editor.commands.insertContent(convertedHtml, {
              parseOptions: { preserveWhitespace: false },
            });
            return true;
          },

          clipboardTextSerializer: (slice) => {
            return serializeSliceToMarkdown(slice, editor.schema);
          },

          handleClick: (_view, _pos, event) => {
            if (!(event.metaKey || event.ctrlKey)) return false;
            const target = event.target as HTMLElement | null;
            const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
            if (!anchor) return false;
            const href = anchor.getAttribute('href');
            if (!href || !isSafeUrl(href)) return false;

            event.preventDefault();
            window.open(href, '_blank', 'noopener,noreferrer');
            return true;
          },
        },
      }),
    ];
  },
});
