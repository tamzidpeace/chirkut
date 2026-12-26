import { useCallback, useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckSquare,
  Code2,
  Copy,
  CopyPlus,
  GripVertical,
  Heading,
  Image as ImageIcon,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Plus,
  Quote,
  Table2,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import type { AppLanguage } from '../types/note';
import { DICTIONARY, type Translations } from '../lib/i18n';
import {
  collectNestedListSlots,
  collectTopLevelVisualSlots,
  deleteSlot,
  duplicateSlot,
  insertSlashBlockBelow,
  moveTopLevelSlot,
  reorderNestedListItem,
  resolveListItemAtPos,
  type VisualBlockSlot,
} from '../lib/blockReorderExtension';

interface BlockHandleOverlayProps {
  editor: Editor | null;
  containerRef: React.RefObject<HTMLDivElement | null>;
  language: AppLanguage;
  compact?: boolean;
}

interface HoveredBlock {
  slot: VisualBlockSlot;
  top: number;
  /** For nested list items, explicit pixel left; for top-level blocks, null (uses CSS calc(100% + 4px) rail) */
  nestedLeft: number | null;
  rtl: boolean;
  labelText: string;
  /** Top-end coordinates for hovered codeBlock Copy button */
  codeCopyPos?: { top: number; rightFromContainer: number; leftFromContainer: number };
}

interface DragState {
  scope: 'topLevel' | 'nestedList';
  fromSlotIndex: number;
  gapIndex: number;
  indicatorTop: number;
  indicatorLeft: number;
  indicatorWidth: number;
  ghostX: number;
  ghostY: number;
  labelText: string;
  nodeType: string;
  listTypeName?: string;
  rtl: boolean;
}

function isTaskListItemEl(el: HTMLElement): boolean {
  return (
    el.getAttribute('data-type') === 'taskItem' ||
    el.hasAttribute('data-checked') ||
    el.parentElement?.getAttribute('data-type') === 'taskList'
  );
}

function getBlockIcon(nodeType: string, listTypeName?: string): LucideIcon {
  if (nodeType === 'table') return Table2;
  if (nodeType === 'codeBlock') return Code2;
  if (nodeType === 'blockquote') return Quote;
  if (nodeType === 'heading') return Heading;
  if (nodeType === 'horizontalRule') return Minus;
  if (nodeType === 'image') return ImageIcon;
  if (nodeType === 'taskItem' || listTypeName === 'taskList') return CheckSquare;
  if (listTypeName === 'orderedList') return ListOrdered;
  if (nodeType === 'listItem' || listTypeName === 'bulletList') return List;
  return Pilcrow;
}

function extractBlockPreview(slot: VisualBlockSlot, t: Translations): string {
  if (slot.nodeType === 'table') {
    const rows = slot.node.childCount;
    const cols = rows > 0 ? slot.node.child(0).childCount : 0;
    return cols > 0 ? `${t.blockTypeTable} (${rows}×${cols})` : t.blockTypeTable;
  }
  if (slot.nodeType === 'horizontalRule') {
    return t.blockTypeDivider;
  }
  if (slot.nodeType === 'image') {
    const alt = (slot.node.attrs?.alt as string | undefined)?.trim();
    return alt ? `${t.blockTypeImage}: ${alt.slice(0, 32)}` : t.blockTypeImage;
  }
  if (slot.nodeType === 'codeBlock') {
    const firstLine = slot.node.textContent
      .split('\n')
      .map((l) => l.trim())
      .find(Boolean);
    if (!firstLine) return t.blockTypeCode;
    const clipped = firstLine.length > 38 ? `${firstLine.slice(0, 37)}…` : firstLine;
    return `${t.blockTypeCode}: ${clipped}`;
  }

  let raw = '';
  if (slot.nodeType === 'listItem' || slot.nodeType === 'taskItem') {
    const isTask = isTaskListItemEl(slot.dom);
    const bodyRoot = isTask
      ? (slot.dom.querySelector(':scope > div > p') as HTMLElement | null) ??
        (slot.dom.querySelector(':scope > div') as HTMLElement | null)
      : (slot.dom.querySelector(':scope > p') as HTMLElement | null);
    raw = (bodyRoot?.textContent ?? slot.node.textContent ?? '').replace(/\s+/g, ' ').trim();
  } else {
    raw = slot.node.textContent.replace(/\s+/g, ' ').trim();
  }

  if (!raw) return '…';
  return raw.length > 44 ? `${raw.slice(0, 43)}…` : raw;
}

function findScrollContainer(el: HTMLElement | null): HTMLElement | null {
  let curr = el?.parentElement ?? null;
  while (curr) {
    const style = getComputedStyle(curr);
    if (
      curr.classList.contains('kagoz-scroll') ||
      style.overflowY === 'auto' ||
      style.overflowY === 'scroll'
    ) {
      return curr;
    }
    curr = curr.parentElement;
  }
  return el?.parentElement ?? null;
}

export function BlockHandleOverlay({
  editor,
  containerRef,
  language,
  compact = false,
}: BlockHandleOverlayProps) {
  const t = DICTIONARY[language];
  const [hovered, setHovered] = useState<HoveredBlock | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [copiedCodeNodePos, setCopiedCodeNodePos] = useState<number | null>(null);

  const controlsWrapRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const codeCopyBtnRef = useRef<HTMLButtonElement | null>(null);
  const hoveredRef = useRef<HoveredBlock | null>(null);
  hoveredRef.current = hovered;

  const activeDragRef = useRef<{
    scope: 'topLevel' | 'nestedList';
    listPos?: number;
    fromSlotIndex: number;
    slots: VisualBlockSlot[];
    dom: HTMLElement;
    startX: number;
    startY: number;
    lastClientY: number;
    lastClientX: number;
    isDragging: boolean;
    gapIndex: number;
    labelText: string;
    nodeType: string;
    listTypeName?: string;
    rtl: boolean;
    scrollEl: HTMLElement | null;
    rafId: number | null;
  } | null>(null);

  const buildHoveredForSlot = useCallback(
    (slot: VisualBlockSlot): HoveredBlock | null => {
      if (!containerRef.current) return null;
      const containerRect = containerRef.current.getBoundingClientRect();
      const domRect = slot.dom.getBoundingClientRect();
      if (domRect.width === 0 && domRect.height === 0) return null;

      const rtl =
        getComputedStyle(slot.dom).direction === 'rtl' ||
        document.documentElement.dir === 'rtl';

      let top: number;
      if (slot.nodeType === 'codeBlock') {
        top = domRect.top - containerRect.top + 10;
      } else if (slot.nodeType === 'table') {
        top = domRect.top - containerRect.top + 8;
      } else if (slot.nodeType === 'horizontalRule') {
        top = domRect.top - containerRect.top + Math.max(0, (domRect.height - 20) / 2);
      } else if (slot.nodeType === 'image') {
        top = domRect.top - containerRect.top + 6;
      } else {
        const isTask = isTaskListItemEl(slot.dom);
        const anchorEl =
          slot.nodeType === 'listItem' || slot.nodeType === 'taskItem'
            ? isTask
              ? (slot.dom.querySelector(':scope > div > p') as HTMLElement | null) ??
                slot.dom
              : (slot.dom.querySelector(':scope > p') as HTMLElement | null) ??
                slot.dom
            : slot.nodeType === 'blockquote'
              ? (slot.dom.querySelector(':scope > p') as HTMLElement | null) ??
                slot.dom
              : slot.dom;

        const anchorRect = anchorEl.getBoundingClientRect();
        const lineHeight =
          parseFloat(getComputedStyle(anchorEl).lineHeight) || 24;
        top =
          anchorRect.top -
          containerRect.top +
          Math.max(0, (Math.min(anchorRect.height, lineHeight) - 20) / 2);
      }

      let nestedLeft: number | null = null;
      if (slot.scope === 'nestedList') {
        const parentList = slot.dom.parentElement;
        const listRect = parentList?.getBoundingClientRect() ?? domRect;
        const isTask = isTaskListItemEl(slot.dom);
        const gutterW = compact ? 22 : 24;
        if (rtl) {
          nestedLeft =
            (isTask ? domRect.right : listRect.right) - containerRect.left + 4;
        } else {
          nestedLeft =
            (isTask ? domRect.left : listRect.left) - containerRect.left - gutterW;
        }
      }

      let codeCopyPos: HoveredBlock['codeCopyPos'];
      if (slot.nodeType === 'codeBlock') {
        codeCopyPos = {
          top: domRect.top - containerRect.top + 8,
          rightFromContainer: Math.max(8, containerRect.right - domRect.right + 8),
          leftFromContainer: Math.max(8, domRect.left - containerRect.left + 8),
        };
      }

      return {
        slot,
        top,
        nestedLeft,
        rtl,
        labelText: extractBlockPreview(slot, t),
        codeCopyPos,
      };
    },
    [compact, containerRef, t]
  );

  // Track pointer movement across editor & gutter rail
  useEffect(() => {
    if (!editor || !containerRef.current) return;
    const container = containerRef.current;
    const listenTarget = findScrollContainer(container) ?? container;

    const onPointerMove = (e: PointerEvent) => {
      if (activeDragRef.current) return;
      if (menuOpen) return;

      const target = e.target as Node | null;
      if (
        target &&
        (controlsWrapRef.current?.contains(target) ||
          menuRef.current?.contains(target) ||
          codeCopyBtnRef.current?.contains(target))
      ) {
        return;
      }

      // Keep handle alive when pointer transitions horizontally between block and controls
      if (controlsWrapRef.current && hoveredRef.current) {
        const hRect = controlsWrapRef.current.getBoundingClientRect();
        if (
          e.clientX >= hRect.left - 12 &&
          e.clientX <= hRect.right + 16 &&
          e.clientY >= hRect.top - 8 &&
          e.clientY <= hRect.bottom + 8
        ) {
          return;
        }
      }

      // 1. Check for nested list items first when hovering directly over an inner <li>
      if (target instanceof HTMLElement) {
        const directLi = target.closest('li');
        if (directLi && container.contains(directLi)) {
          try {
            const pos = editor.view.posAtDOM(directLi, 0);
            const listCtx = resolveListItemAtPos(editor.state.doc, pos);
            if (listCtx && !listCtx.isTopLevelList) {
              const nestedSlots = collectNestedListSlots(
                editor.view,
                listCtx.listPos
              );
              const matched = nestedSlots.find(
                (s) => s.slotIndex === listCtx.itemIndex
              );
              if (matched) {
                setHovered(buildHoveredForSlot(matched));
                return;
              }
            }
          } catch {
            // Fall through to top-level geometric match
          }
        }
      }

      // 2. Geometric match against all top-level visual slots (covers tables, code blocks,
      //    paragraphs, headings, blockquotes, dividers, images, and top-level list items —
      //    even when hovering in the left/right gutter margin!)
      const containerRect = container.getBoundingClientRect();
      const withinHorizontal =
        e.clientX >= containerRect.left - 76 &&
        e.clientX <= containerRect.right + 76;
      const withinVertical =
        e.clientY >= containerRect.top - 10 &&
        e.clientY <= containerRect.bottom + 10;

      if (!withinHorizontal || !withinVertical) {
        setHovered(null);
        return;
      }

      const slots = collectTopLevelVisualSlots(editor.view);
      let matchedSlot: VisualBlockSlot | null = null;
      let closestGapSlot: VisualBlockSlot | null = null;
      let closestGapDist = 10;

      for (const slot of slots) {
        const rect = slot.dom.getBoundingClientRect();
        if (e.clientY >= rect.top && e.clientY <= rect.bottom) {
          matchedSlot = slot;
          break;
        }
        const dist = Math.min(
          Math.abs(e.clientY - rect.top),
          Math.abs(e.clientY - rect.bottom)
        );
        if (dist < closestGapDist) {
          closestGapDist = dist;
          closestGapSlot = slot;
        }
      }

      const winner = matchedSlot ?? closestGapSlot;
      if (!winner) {
        setHovered(null);
        return;
      }

      setHovered(buildHoveredForSlot(winner));
    };

    const onPointerLeave = () => {
      if (activeDragRef.current || menuOpen) return;
      setHovered(null);
    };

    listenTarget.addEventListener('pointermove', onPointerMove);
    listenTarget.addEventListener('pointerleave', onPointerLeave);
    return () => {
      listenTarget.removeEventListener('pointermove', onPointerMove);
      listenTarget.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [buildHoveredForSlot, containerRef, editor, menuOpen]);

  // Keep handle available on keyboard/touch selection changes and close menu on doc updates
  useEffect(() => {
    if (!editor) return;

    const syncFromSelection = () => {
      if (activeDragRef.current) return;
      const { state, view } = editor;
      const { selection } = state;

      // Nested list item check
      const listCtx = resolveListItemAtPos(state.doc, selection.from);
      if (listCtx && !listCtx.isTopLevelList) {
        const nestedSlots = collectNestedListSlots(view, listCtx.listPos);
        const match = nestedSlots.find((s) => s.slotIndex === listCtx.itemIndex);
        if (match) {
          setHovered(buildHoveredForSlot(match));
        }
        return;
      }

      // Top-level slot check
      const slots = collectTopLevelVisualSlots(view);
      const posToFind = listCtx
        ? listCtx.itemPos
        : selection.$from.depth >= 1
          ? selection.$from.before(1)
          : selection.from;

      const match = slots.find((s) => s.nodePos === posToFind);
      if (match) {
        setHovered(buildHoveredForSlot(match));
      }
    };

    const onDocUpdate = () => {
      setMenuOpen(false);
    };

    editor.on('selectionUpdate', syncFromSelection);
    editor.on('update', onDocUpdate);
    return () => {
      editor.off('selectionUpdate', syncFromSelection);
      editor.off('update', onDocUpdate);
    };
  }, [buildHoveredForSlot, editor]);

  // Close block menu on outside click or Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        menuRef.current?.contains(target) ||
        controlsWrapRef.current?.contains(target)
      ) {
        return;
      }
      setMenuOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const computeDropIndicator = useCallback(
    (clientY: number, slots: VisualBlockSlot[], scope: 'topLevel' | 'nestedList') => {
      if (!containerRef.current || slots.length === 0) return null;
      const containerRect = containerRef.current.getBoundingClientRect();

      let gapIndex = slots.length;
      for (let i = 0; i < slots.length; i++) {
        const rect = slots[i].dom.getBoundingClientRect();
        const mid = (rect.top + rect.bottom) / 2;
        if (clientY < mid) {
          gapIndex = i;
          break;
        }
      }

      let indicatorTop: number;
      if (gapIndex === 0) {
        indicatorTop =
          slots[0].dom.getBoundingClientRect().top - containerRect.top - 3;
      } else if (gapIndex === slots.length) {
        indicatorTop =
          slots[slots.length - 1].dom.getBoundingClientRect().bottom -
          containerRect.top +
          3;
      } else {
        const prevBottom = slots[gapIndex - 1].dom.getBoundingClientRect().bottom;
        const nextTop = slots[gapIndex].dom.getBoundingClientRect().top;
        indicatorTop = (prevBottom + nextTop) / 2 - containerRect.top;
      }

      let indicatorLeft = 0;
      let indicatorWidth = containerRect.width;
      if (scope === 'nestedList') {
        const listEl = slots[0].dom.parentElement;
        if (listEl) {
          const listRect = listEl.getBoundingClientRect();
          indicatorLeft = listRect.left - containerRect.left;
          indicatorWidth = listRect.width;
        }
      }

      return {
        gapIndex,
        indicatorTop,
        indicatorLeft,
        indicatorWidth,
      };
    },
    [containerRef]
  );

  const updateDragVisuals = useCallback(
    (clientX: number, clientY: number) => {
      const drag = activeDragRef.current;
      if (!drag || !drag.isDragging) return;

      const drop = computeDropIndicator(clientY, drag.slots, drag.scope);
      if (!drop) return;
      drag.gapIndex = drop.gapIndex;

      setDragState({
        scope: drag.scope,
        fromSlotIndex: drag.fromSlotIndex,
        gapIndex: drop.gapIndex,
        indicatorTop: drop.indicatorTop,
        indicatorLeft: drop.indicatorLeft,
        indicatorWidth: drop.indicatorWidth,
        ghostX: clientX,
        ghostY: clientY,
        labelText: drag.labelText,
        nodeType: drag.nodeType,
        listTypeName: drag.listTypeName,
        rtl: drag.rtl,
      });
    },
    [computeDropIndicator]
  );

  const startAutoScrollLoop = useCallback(() => {
    const tick = () => {
      const drag = activeDragRef.current;
      if (!drag || !drag.isDragging || !drag.scrollEl) return;

      const scrollRect = drag.scrollEl.getBoundingClientRect();
      const edgeZone = 52;
      let delta = 0;
      if (drag.lastClientY < scrollRect.top + edgeZone) {
        delta = -Math.ceil(((scrollRect.top + edgeZone - drag.lastClientY) / edgeZone) * 12);
      } else if (drag.lastClientY > scrollRect.bottom - edgeZone) {
        delta = Math.ceil(((drag.lastClientY - (scrollRect.bottom - edgeZone)) / edgeZone) * 12);
      }

      if (delta !== 0) {
        drag.scrollEl.scrollTop += delta;
        updateDragVisuals(drag.lastClientX, drag.lastClientY);
      }

      drag.rafId = window.requestAnimationFrame(tick);
    };

    const drag = activeDragRef.current;
    if (drag && drag.rafId === null) {
      drag.rafId = window.requestAnimationFrame(tick);
    }
  }, [updateDragVisuals]);

  const handleGripPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!hovered || !editor) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    e.preventDefault();
    e.stopPropagation();

    const slots =
      hovered.slot.scope === 'nestedList' && hovered.slot.listPos !== undefined
        ? collectNestedListSlots(editor.view, hovered.slot.listPos)
        : collectTopLevelVisualSlots(editor.view);

    const freshSlot =
      slots.find((s) => s.slotIndex === hovered.slot.slotIndex) ?? hovered.slot;

    activeDragRef.current = {
      scope: freshSlot.scope,
      listPos: freshSlot.listPos,
      fromSlotIndex: freshSlot.slotIndex,
      slots,
      dom: freshSlot.dom,
      startX: e.clientX,
      startY: e.clientY,
      lastClientX: e.clientX,
      lastClientY: e.clientY,
      isDragging: false,
      gapIndex: freshSlot.slotIndex,
      labelText: hovered.labelText,
      nodeType: freshSlot.nodeType,
      listTypeName: freshSlot.listTypeName,
      rtl: hovered.rtl,
      scrollEl: findScrollContainer(containerRef.current),
      rafId: null,
    };

    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleGripPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = activeDragRef.current;
    if (!drag) return;

    drag.lastClientX = e.clientX;
    drag.lastClientY = e.clientY;

    const dist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
    if (!drag.isDragging && dist < 4) return;

    if (!drag.isDragging) {
      if (drag.slots.length <= 1) return;
      drag.isDragging = true;
      setMenuOpen(false);
      drag.dom.setAttribute('data-kagoz-dragging', 'true');
      document.body.style.cursor = 'grabbing';
      document.body.style.userSelect = 'none';
      startAutoScrollLoop();
    }

    updateDragVisuals(e.clientX, e.clientY);
  };

  const finishDrag = useCallback(
    (commit: boolean) => {
      const drag = activeDragRef.current;
      if (!drag) return;
      activeDragRef.current = null;

      if (drag.rafId !== null) {
        window.cancelAnimationFrame(drag.rafId);
      }
      drag.dom.removeAttribute('data-kagoz-dragging');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';

      if (!drag.isDragging) {
        setDragState(null);
        if (commit) {
          setMenuOpen((prev) => !prev);
        }
        return;
      }

      setDragState(null);

      if (commit && editor) {
        const { scope, fromSlotIndex, gapIndex, listPos } = drag;
        if (gapIndex !== fromSlotIndex && gapIndex !== fromSlotIndex + 1) {
          if (scope === 'nestedList' && listPos !== undefined) {
            const toIndex = gapIndex > fromSlotIndex ? gapIndex - 1 : gapIndex;
            reorderNestedListItem(editor.view, listPos, fromSlotIndex, toIndex);
          } else {
            moveTopLevelSlot(editor.view, fromSlotIndex, gapIndex);
          }
        }
      }

      setHovered(null);
    },
    [editor]
  );

  // Clean up styles & RAF if unmounted mid-drag
  useEffect(() => {
    return () => {
      const drag = activeDragRef.current;
      if (drag) {
        if (drag.rafId !== null) {
          window.cancelAnimationFrame(drag.rafId);
        }
        drag.dom.removeAttribute('data-kagoz-dragging');
        activeDragRef.current = null;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    };
  }, []);

  const handleQuickMove = (direction: 'up' | 'down') => {
    if (!editor || !hovered) return;
    const { slot } = hovered;
    if (slot.scope === 'nestedList' && slot.listPos !== undefined) {
      const toIndex =
        direction === 'up' ? slot.slotIndex - 1 : slot.slotIndex + 1;
      reorderNestedListItem(editor.view, slot.listPos, slot.slotIndex, toIndex);
    } else {
      const gapIndex =
        direction === 'up' ? slot.slotIndex - 1 : slot.slotIndex + 2;
      moveTopLevelSlot(editor.view, slot.slotIndex, gapIndex);
    }
    setMenuOpen(false);
    setHovered(null);
  };

  const handleDuplicate = () => {
    if (!editor || !hovered) return;
    duplicateSlot(editor.view, hovered.slot);
    setMenuOpen(false);
    setHovered(null);
  };

  const handleDelete = () => {
    if (!editor || !hovered) return;
    deleteSlot(editor.view, hovered.slot);
    setMenuOpen(false);
    setHovered(null);
  };

  const handleAddBelow = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!editor || !hovered) return;
    setMenuOpen(false);
    insertSlashBlockBelow(editor, hovered.slot);
  };

  const handleCopyCodeBlock = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!hovered || hovered.slot.nodeType !== 'codeBlock') return;
    const codeText = hovered.slot.node.textContent;
    const pos = hovered.slot.nodePos;
    try {
      await navigator.clipboard.writeText(codeText);
      setCopiedCodeNodePos(pos);
      window.setTimeout(() => {
        setCopiedCodeNodePos((prev) => (prev === pos ? null : prev));
      }, 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  if (!editor) return null;

  const DragGhostIcon = dragState
    ? getBlockIcon(dragState.nodeType, dragState.listTypeName)
    : GripVertical;

  return (
    <>
      {/* Left/inline-start Notion-style gutter controls: `+` and `⋮⋮` */}
      {hovered && (
        <div
          ref={controlsWrapRef}
          dir={hovered.rtl ? 'rtl' : 'ltr'}
          style={
            hovered.nestedLeft !== null
              ? { top: `${hovered.top}px`, left: `${hovered.nestedLeft}px` }
              : hovered.rtl
                ? { top: `${hovered.top}px`, left: 'calc(100% + 4px)' }
                : { top: `${hovered.top}px`, right: 'calc(100% + 4px)' }
          }
          className="absolute z-20 flex items-center gap-0.5"
        >
          {!compact && hovered.slot.scope === 'topLevel' && (
            <button
              type="button"
              tabIndex={-1}
              title={t.addBlockBelow}
              aria-label={t.addBlockBelow}
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleAddBelow}
              className="hidden sm:flex h-5 w-5 items-center justify-center rounded-md text-stone-400 transition hover:bg-stone-900/8 hover:text-stone-700 dark:text-stone-500 dark:hover:bg-white/12 dark:hover:text-stone-200 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            title={t.dragToReorder}
            aria-label={t.dragToReorder}
            onPointerDown={handleGripPointerDown}
            onPointerMove={handleGripPointerMove}
            onPointerUp={() => finishDrag(true)}
            onPointerCancel={() => finishDrag(false)}
            className={`flex h-5 w-5 items-center justify-center rounded-md text-stone-400 transition hover:bg-stone-900/8 hover:text-stone-700 dark:text-stone-500 dark:hover:bg-white/12 dark:hover:text-stone-200 ${
              dragState
                ? 'cursor-grabbing bg-stone-900/10 text-stone-800 dark:bg-white/15 dark:text-stone-100'
                : 'cursor-grab'
            }`}
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>

          {menuOpen && !dragState && (
            <div
              ref={menuRef}
              className={`absolute top-6 z-30 min-w-[168px] rounded-xl border border-stone-200/90 bg-white/95 p-1 shadow-xl backdrop-blur-xl dark:border-stone-700 dark:bg-stone-900/95 ${
                hovered.rtl ? 'end-0' : 'start-0'
              }`}
            >
              <button
                type="button"
                disabled={hovered.slot.slotIndex <= 0}
                onClick={() => handleQuickMove('up')}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100 disabled:pointer-events-none disabled:opacity-40 dark:text-stone-200 dark:hover:bg-stone-800 cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <ArrowUp className="h-3.5 w-3.5" />
                  <span>{t.moveItemUp}</span>
                </span>
                <kbd dir="ltr" className="font-mono text-[10px] text-stone-400">
                  ⌥↑
                </kbd>
              </button>

              <button
                type="button"
                disabled={hovered.slot.slotIndex >= hovered.slot.totalSlots - 1}
                onClick={() => handleQuickMove('down')}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100 disabled:pointer-events-none disabled:opacity-40 dark:text-stone-200 dark:hover:bg-stone-800 cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <ArrowDown className="h-3.5 w-3.5" />
                  <span>{t.moveItemDown}</span>
                </span>
                <kbd dir="ltr" className="font-mono text-[10px] text-stone-400">
                  ⌥↓
                </kbd>
              </button>

              <div className="my-1 h-px bg-stone-200/80 dark:bg-stone-700/80" />

              <button
                type="button"
                onClick={handleDuplicate}
                className="flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-800 cursor-pointer"
              >
                <CopyPlus className="h-3.5 w-3.5" />
                <span>{t.duplicateBlock}</span>
              </button>

              <button
                type="button"
                onClick={handleDelete}
                className="flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{t.deleteBlock}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Notion-style hover Copy button for code blocks */}
      {hovered &&
        !dragState &&
        hovered.slot.nodeType === 'codeBlock' &&
        hovered.codeCopyPos && (
          <button
            ref={codeCopyBtnRef}
            type="button"
            tabIndex={-1}
            title={
              copiedCodeNodePos === hovered.slot.nodePos
                ? t.copiedCode
                : t.copyCode
            }
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => void handleCopyCodeBlock(e)}
            style={
              hovered.rtl
                ? {
                    top: `${hovered.codeCopyPos.top}px`,
                    left: `${hovered.codeCopyPos.leftFromContainer}px`,
                  }
                : {
                    top: `${hovered.codeCopyPos.top}px`,
                    right: `${hovered.codeCopyPos.rightFromContainer}px`,
                  }
            }
            className={`absolute z-20 inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium shadow-xs backdrop-blur-md transition cursor-pointer ${
              copiedCodeNodePos === hovered.slot.nodePos
                ? 'border-emerald-500/40 bg-emerald-600 text-white'
                : 'border-stone-300/70 bg-white/85 text-stone-600 hover:bg-white hover:text-stone-900 dark:border-stone-700/80 dark:bg-stone-900/85 dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-stone-100'
            }`}
          >
            {copiedCodeNodePos === hovered.slot.nodePos ? (
              <>
                <Check className="h-3 w-3" />
                <span>{t.copiedCode}</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>{t.copyCode}</span>
              </>
            )}
          </button>
        )}

      {/* Notion-style horizontal drop-indicator bar */}
      {dragState && (
        <div
          style={{
            top: `${dragState.indicatorTop}px`,
            left: `${dragState.indicatorLeft}px`,
            width: `${Math.max(48, dragState.indicatorWidth)}px`,
          }}
          className="pointer-events-none absolute z-30 flex items-center"
        >
          <span
            className={`h-2 w-2 shrink-0 rounded-full bg-amber-600 dark:bg-amber-400 ${
              dragState.rtl ? 'order-2 -ms-1' : '-ms-1'
            }`}
          />
          <span className="h-[2px] flex-1 rounded-full bg-amber-600/90 dark:bg-amber-400/90" />
        </div>
      )}

      {/* Floating drag preview pill */}
      {dragState && (
        <div
          style={{
            left: `${dragState.ghostX + 14}px`,
            top: `${dragState.ghostY - 14}px`,
          }}
          className="pointer-events-none fixed z-50 flex max-w-[270px] items-center gap-1.5 rounded-xl border border-stone-200/90 bg-white/95 px-2.5 py-1.5 text-xs font-medium text-stone-800 shadow-lg backdrop-blur-md dark:border-stone-700 dark:bg-stone-900/95 dark:text-stone-100"
        >
          <DragGhostIcon className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span dir="auto" className="truncate">
            {dragState.labelText}
          </span>
        </div>
      )}
    </>
  );
}
