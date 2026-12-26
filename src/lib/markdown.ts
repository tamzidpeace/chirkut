import { Marked, type Tokens, type TokenizerAndRendererExtension } from 'marked';

const SAFE_LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);

export function isSafeUrl(rawUrl: string, allowDataImage = false): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (allowDataImage && /^data:image\/(png|jpe?g|gif|webp|avif);base64,/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed, 'https://chirkut.local');
    if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
      return !trimmed.startsWith('//');
    }
    return SAFE_LINK_PROTOCOLS.has(parsed.protocol.toLowerCase());
  } catch {
    return false;
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(text: string): string {
  return escapeHtml(text);
}

/**
 * Heuristic detector for Markdown syntax in plain clipboard text.
 * Avoids converting plain prose while reliably detecting Notion/GFM Markdown.
 */
export function looksLikeMarkdown(text: string): boolean {
  const normalized = text.replace(/\r\n?/g, '\n');
  if (!normalized.trim()) return false;

  // Block-level Markdown patterns
  if (/^#{1,6}\s+\S/m.test(normalized)) return true;
  if (/^\s*[-*+]\s+\[[ xX]\]\s*/m.test(normalized)) return true;
  if (/^\s*[-*+]\s+\S/m.test(normalized)) return true;
  if (/^\s*\d+\.\s+\S/m.test(normalized)) return true;
  if (/^\s*>\s+\S/m.test(normalized)) return true;
  if (/^\s*```/m.test(normalized)) return true;
  if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/m.test(normalized)) return true;
  if (/^\s*\|.+\|\s*\n\s*\|[\s:|-]+\|\s*$/m.test(normalized)) return true;

  // Inline Markdown patterns
  if (/!\[[^\]]*\]\([^)\s]+\)/.test(normalized)) return true;
  if (/\[[^\]]+\]\((?:https?:\/\/|mailto:|tel:)[^)\s]+\)/i.test(normalized)) return true;
  if (/\*\*[^*\n]+\*\*/.test(normalized)) return true;
  if (/(^|[\s([{"'])__[^_\n]+__(?=[\s)\]}",.!?;:]|$)/m.test(normalized)) return true;
  if (/~~[^~\n]+~~/.test(normalized)) return true;
  if (/==[^=\n]+==/.test(normalized)) return true;
  if (/`[^`\n]+`/.test(normalized)) return true;
  if (/(^|[\s([{"'])\*[^\s*\n](?:[^*\n]*[^\s*\n])?\*(?=[\s)\]}",.!?;:]|$)/m.test(normalized)) {
    return true;
  }

  return false;
}

/**
 * Returns true if clipboard HTML is just a plain-text/code-editor wrapper
 * (e.g. VS Code / terminal copy) with no semantic rich-text tags.
 */
export function isPlainCodeHtmlClipboard(html: string): boolean {
  if (!html.trim()) return true;
  // If semantic formatting tags exist, let TipTap preserve native rich HTML paste
  const hasSemanticTags =
    /<(h[1-6]|ul|ol|li|table|thead|tbody|tr|th|td|blockquote|strong|b|em|i|u|s|del|mark|a|img|hr|pre)\b/i.test(
      html
    );
  return !hasSemanticTags;
}

const highlightExtension: TokenizerAndRendererExtension = {
  name: 'highlight',
  level: 'inline',
  start(src: string) {
    return src.indexOf('==');
  },
  tokenizer(src: string) {
    const match = /^==(?=\S)([\s\S]*?\S)==/.exec(src);
    if (!match) return undefined;
    return {
      type: 'highlight',
      raw: match[0],
      text: match[1],
      tokens: this.lexer.inlineTokens(match[1]),
    };
  },
  renderer(token) {
    const inner = token.tokens
      ? this.parser.parseInline(token.tokens)
      : escapeHtml(String(token.text ?? ''));
    return `<mark>${inner}</mark>`;
  },
};

function createChirkutMarked(): Marked {
  const instance = new Marked({
    gfm: true,
    breaks: true,
  });

  instance.use({
    extensions: [highlightExtension],
    renderer: {
      heading({ tokens, depth }: Tokens.Heading) {
        const clamped = Math.min(4, Math.max(1, depth));
        const inner = this.parser.parseInline(tokens);
        return `<h${clamped}>${inner}</h${clamped}>\n`;
      },

      code({ text, lang }: Tokens.Code) {
        const cleanLang = (lang ?? '').trim().split(/\s+/)[0] ?? '';
        const safeLang = cleanLang.replace(/[^a-zA-Z0-9_+#.-]/g, '');
        const classAttr = safeLang ? ` class="language-${escapeAttr(safeLang)}"` : '';
        return `<pre><code${classAttr}>${escapeHtml(text)}</code></pre>\n`;
      },

      list(token: Tokens.List) {
        const renderItem = (item: Tokens.ListItem): string => {
          const itemTokens = item.tokens.filter((tk) => tk.type !== 'checkbox');

          // Render inline vs nested block tokens cleanly for TipTap schema
          const blockParts: string[] = [];
          let inlineBuffer: string[] = [];

          const flushInline = () => {
            if (inlineBuffer.length === 0) return;
            const joined = inlineBuffer.join('').trim();
            if (joined) {
              blockParts.push(`<p>${joined}</p>`);
            }
            inlineBuffer = [];
          };

          for (const tk of itemTokens) {
            if (tk.type === 'text') {
              const textToken = tk as Tokens.Text;
              const html = textToken.tokens
                ? this.parser.parseInline(textToken.tokens)
                : escapeHtml(textToken.text);
              inlineBuffer.push(html);
            } else if (tk.type === 'paragraph') {
              flushInline();
              blockParts.push(this.parser.parse([tk]));
            } else if (
              tk.type === 'list' ||
              tk.type === 'blockquote' ||
              tk.type === 'code' ||
              tk.type === 'table' ||
              tk.type === 'heading' ||
              tk.type === 'hr'
            ) {
              flushInline();
              blockParts.push(this.parser.parse([tk]));
            } else if (tk.type === 'space') {
              // ignore whitespace tokens between blocks
            } else {
              inlineBuffer.push(this.parser.parseInline([tk]));
            }
          }
          flushInline();

          const body = blockParts.length > 0 ? blockParts.join('') : '<p></p>';

          if (item.task) {
            const checked = Boolean(item.checked);
            return `<li data-type="taskItem" data-checked="${checked ? 'true' : 'false'}"><label><input type="checkbox"${
              checked ? ' checked="checked"' : ''
            }><span></span></label><div>${body}</div></li>`;
          }
          return `<li>${body}</li>`;
        };

        // Group contiguous runs of task items vs normal list items so mixed lists never break TipTap
        const segments: Array<{ isTask: boolean; items: Tokens.ListItem[] }> = [];
        for (const item of token.items) {
          const isTask = Boolean(item.task);
          const last = segments[segments.length - 1];
          if (last && last.isTask === isTask) {
            last.items.push(item);
          } else {
            segments.push({ isTask, items: [item] });
          }
        }

        return segments
          .map((seg) => {
            const inner = seg.items.map(renderItem).join('');
            if (seg.isTask) {
              return `<ul data-type="taskList">${inner}</ul>\n`;
            }
            if (token.ordered) {
              const startAttr =
                typeof token.start === 'number' && token.start !== 1
                  ? ` start="${token.start}"`
                  : '';
              return `<ol${startAttr}>${inner}</ol>\n`;
            }
            return `<ul>${inner}</ul>\n`;
          })
          .join('');
      },

      table(token: Tokens.Table) {
        const headerCells = token.header
          .map((cell) => `<th><p>${this.parser.parseInline(cell.tokens)}</p></th>`)
          .join('');
        const bodyRows = token.rows
          .map((row) => {
            const cells = row
              .map((cell) => `<td><p>${this.parser.parseInline(cell.tokens)}</p></td>`)
              .join('');
            return `<tr>${cells}</tr>`;
          })
          .join('');
        return `<table><tbody><tr>${headerCells}</tr>${bodyRows}</tbody></table>\n`;
      },

      link({ href, title, tokens }: Tokens.Link) {
        const inner = this.parser.parseInline(tokens);
        if (!isSafeUrl(href)) {
          return inner;
        }
        const titleAttr = title ? ` title="${escapeAttr(title)}"` : '';
        return `<a href="${escapeAttr(href)}"${titleAttr} target="_blank" rel="noopener noreferrer">${inner}</a>`;
      },

      image({ href, title, text }: Tokens.Image) {
        if (!isSafeUrl(href, true)) {
          return escapeHtml(text || '');
        }
        const altAttr = ` alt="${escapeAttr(text || '')}"`;
        const titleAttr = title ? ` title="${escapeAttr(title)}"` : '';
        return `<img src="${escapeAttr(href)}"${altAttr}${titleAttr} />`;
      },

      html({ text }: Tokens.HTML | Tokens.Tag) {
        const trimmed = text.trim();
        // Allow only minimal benign inline tags; escape everything else
        if (/^<\/?(?:u|mark|br\s*\/?)>$/i.test(trimmed)) {
          return trimmed;
        }
        return escapeHtml(text);
      },
    },
  });

  return instance;
}

const chirkutMarked = createChirkutMarked();

/**
 * Converts GFM / Notion Markdown text into sanitized TipTap-compatible HTML.
 */
export function markdownToTipTapHtml(markdown: string): string {
  const normalized = markdown.replace(/\r\n?/g, '\n');
  const html = chirkutMarked.parse(normalized, { async: false });
  return typeof html === 'string' ? html.trim() : '';
}

function serializeChildren(node: Node, indent = ''): string {
  let out = '';
  node.childNodes.forEach((child) => {
    out += serializeNode(child, indent);
  });
  return out;
}

function serializeInline(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent ?? '';
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return '';
  }
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  const inner = Array.from(el.childNodes).map(serializeInline).join('');

  switch (tag) {
    case 'strong':
    case 'b':
      return inner ? `**${inner}**` : '';
    case 'em':
    case 'i':
      return inner ? `*${inner}*` : '';
    case 's':
    case 'del':
    case 'strike':
      return inner ? `~~${inner}~~` : '';
    case 'mark':
      return inner ? `==${inner}==` : '';
    case 'u':
      return inner ? `<u>${inner}</u>` : '';
    case 'code':
      return inner ? `\`${inner}\`` : '';
    case 'br':
      return '\n';
    case 'a': {
      const href = el.getAttribute('href') ?? '';
      if (!href) return inner;
      return `[${inner || href}](${href})`;
    }
    case 'img': {
      const src = el.getAttribute('src') ?? '';
      const alt = el.getAttribute('alt') ?? '';
      return src ? `![${alt}](${src})` : '';
    }
    default:
      return inner;
  }
}

function serializeTable(tableEl: HTMLElement): string {
  const rows = Array.from(tableEl.querySelectorAll('tr'));
  if (rows.length === 0) return '';

  const matrix = rows.map((tr) =>
    Array.from(tr.children)
      .filter((c) => c.tagName === 'TH' || c.tagName === 'TD')
      .map((cell) =>
        Array.from(cell.childNodes)
          .map((child) => {
            if (child.nodeType === Node.ELEMENT_NODE && (child as HTMLElement).tagName === 'P') {
              return serializeInline(child);
            }
            return serializeInline(child);
          })
          .join(' ')
          .replace(/\n+/g, ' ')
          .replace(/\|/g, '\\|')
          .trim()
      )
  );

  const colCount = Math.max(...matrix.map((r) => r.length), 0);
  if (colCount === 0) return '';

  const padRow = (row: string[]) => {
    const padded = [...row];
    while (padded.length < colCount) padded.push('');
    return `| ${padded.join(' | ')} |`;
  };

  const header = padRow(matrix[0]);
  const separator = `| ${Array(colCount).fill('---').join(' | ')} |`;
  const body = matrix.slice(1).map(padRow);

  return [header, separator, ...body].join('\n') + '\n\n';
}

function serializeListItem(
  li: HTMLElement,
  prefix: string,
  indent: string
): string {
  // For TipTap taskItem, content lives inside the direct `> div`
  const isTaskItem = li.getAttribute('data-type') === 'taskItem';
  const container: HTMLElement = isTaskItem
    ? (li.querySelector(':scope > div') as HTMLElement) ?? li
    : li;

  const lines: string[] = [];
  const childIndent = `${indent}  `;

  Array.from(container.childNodes).forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      const text = (child.textContent ?? '').trim();
      if (text) lines.push(text);
      return;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) return;
    const childEl = child as HTMLElement;
    const tag = childEl.tagName.toLowerCase();

    if (tag === 'ul' || tag === 'ol') {
      const nested = serializeNode(childEl, childIndent).trimEnd();
      if (nested) lines.push(`\n${nested}`);
    } else if (tag === 'p') {
      lines.push(serializeInline(childEl));
    } else {
      lines.push(serializeNode(childEl, childIndent).trimEnd());
    }
  });

  if (lines.length === 0) {
    return `${indent}${prefix}\n`;
  }

  const first = lines[0];
  const rest = lines.slice(1).join('');
  return `${indent}${prefix}${first}${rest}\n`;
}

function serializeNode(node: Node, indent = ''): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent ?? '';
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return '';
  }

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  switch (tag) {
    case 'h1':
    case 'h2':
    case 'h3':
    case 'h4':
    case 'h5':
    case 'h6': {
      const level = Number(tag.slice(1));
      return `${'#'.repeat(level)} ${serializeInline(el).trim()}\n\n`;
    }
    case 'p': {
      const text = serializeInline(el);
      return `${text}\n\n`;
    }
    case 'blockquote': {
      const inner = serializeChildren(el, '').trim();
      const quoted = inner
        .split('\n')
        .map((line) => (line ? `> ${line}` : '>'))
        .join('\n');
      return `${quoted}\n\n`;
    }
    case 'pre': {
      const codeEl = el.querySelector('code');
      const className = codeEl?.getAttribute('class') ?? '';
      const langMatch = /language-([^\s]+)/.exec(className);
      const lang = langMatch?.[1] ?? '';
      const raw = (codeEl ?? el).textContent ?? '';
      return `\`\`\`${lang}\n${raw.replace(/\n$/, '')}\n\`\`\`\n\n`;
    }
    case 'hr':
      return '---\n\n';
    case 'ul': {
      const isTaskList = el.getAttribute('data-type') === 'taskList';
      const items = Array.from(el.children).filter((c) => c.tagName === 'LI') as HTMLElement[];
      const body = items
        .map((li) => {
          if (isTaskList || li.getAttribute('data-type') === 'taskItem') {
            const checked = li.getAttribute('data-checked') === 'true';
            return serializeListItem(li, checked ? '- [x] ' : '- [ ] ', indent);
          }
          return serializeListItem(li, '- ', indent);
        })
        .join('');
      return indent ? body : `${body}\n`;
    }
    case 'ol': {
      const start = Number(el.getAttribute('start') ?? '1') || 1;
      const items = Array.from(el.children).filter((c) => c.tagName === 'LI') as HTMLElement[];
      const body = items
        .map((li, idx) => serializeListItem(li, `${start + idx}. `, indent))
        .join('');
      return indent ? body : `${body}\n`;
    }
    case 'table':
      return serializeTable(el);
    case 'img':
      return `${serializeInline(el)}\n\n`;
    default:
      return serializeChildren(el, indent);
  }
}

/**
 * Serializes TipTap HTML back into clean GFM / Notion Markdown.
 */
export function tipTapHtmlToMarkdown(html: string): string {
  if (!html.trim()) return '';
  if (typeof DOMParser === 'undefined') return html;

  const doc = new DOMParser().parseFromString(html, 'text/html');
  return serializeChildren(doc.body, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
