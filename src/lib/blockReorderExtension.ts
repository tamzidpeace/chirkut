import { Extension, type Editor } from '@tiptap/react';
import { Fragment, type Attrs, type Mark, type Node as ProseMirrorNode, type NodeType } from '@tiptap/pm/model';
import { NodeSelection, TextSelection, type EditorState } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';

export const LIST_CONTAINER_TYPES = new Set([
  'bulletList',
  'orderedList',
  'taskList',
]);

export const LIST_ITEM_TYPES = new Set(['listItem', 'taskItem']);

export interface ResolvedListItemContext {
  listPos: number;
  listNode: ProseMirrorNode;
  itemPos: number;
  itemNode: ProseMirrorNode;
  itemIndex: number;
  siblingCount: number;
  depth: number;
  isTopLevelList: boolean;
}

export type DocUnit =
  | {
      kind: 'block';
      node: ProseMirrorNode;
      pos: number;
      topLevelIndex: number;
    }
  | {
      kind: 'listItem';
      listType: NodeType;
      listAttrs: Attrs;
      listMarks: readonly Mark[];
      itemNode: ProseMirrorNode;
      pos: number;
      listPos: number;
      itemIndex: number;
      topLevelIndex: number;
    };

export interface VisualBlockSlot {
  scope: 'topLevel' | 'nestedList';
  /** Index in the flat top-level DocUnit array (when scope === 'topLevel') or inside parent nested list */
  slotIndex: number;
  /** Total sibling slots in this scope */
  totalSlots: number;
  /** Document position immediately before this block/item node */
  nodePos: number;
  /** ProseMirror node type name (paragraph, heading, codeBlock, table, blockquote, horizontalRule, image, listItem, taskItem) */
  nodeType: string;
  /** ProseMirror node */
  node: ProseMirrorNode;
  /** Live DOM element representing this draggable block/item */
  dom: HTMLElement;
  /** Enclosing list container pos when this slot is a list item */
  listPos?: number;
  /** Enclosing list container type name when this slot is a list item */
  listTypeName?: string;
}

/**
 * Given a ProseMirror position inside a list item, resolves the nearest enclosing
 * listItem/taskItem and its parent list container.
 */
export function resolveListItemAtPos(
  doc: ProseMirrorNode,
  pos: number
): ResolvedListItemContext | null {
  const safePos = Math.max(0, Math.min(pos, doc.content.size));
  const $pos = doc.resolve(safePos);

  for (let depth = $pos.depth; depth >= 1; depth--) {
    const node = $pos.node(depth);
    if (!LIST_ITEM_TYPES.has(node.type.name)) continue;

    const parentDepth = depth - 1;
    const parent = $pos.node(parentDepth);
    if (!LIST_CONTAINER_TYPES.has(parent.type.name)) continue;

    return {
      listPos: $pos.before(parentDepth),
      listNode: parent,
      itemPos: $pos.before(depth),
      itemNode: node,
      itemIndex: $pos.index(parentDepth),
      siblingCount: parent.childCount,
      depth,
      isTopLevelList: parentDepth === 1,
    };
  }

  return null;
}

/**
 * Flattens top-level document nodes into Notion-style individual movable units:
 * - Each top-level block (paragraph, heading, codeBlock, table, blockquote, hr, image) is 1 unit.
 * - Each direct item of a top-level bulletList / orderedList / taskList is 1 unit
 *   (preserving nested sub-lists inside each itemNode).
 */
export function flattenDocToUnits(doc: ProseMirrorNode): DocUnit[] {
  const units: DocUnit[] = [];

  doc.forEach((child, offset, topLevelIndex) => {
    if (LIST_CONTAINER_TYPES.has(child.type.name)) {
      let itemOffset = offset + 1;
      child.forEach((item, _relOffset, itemIndex) => {
        units.push({
          kind: 'listItem',
          listType: child.type,
          listAttrs: child.attrs,
          listMarks: child.marks,
          itemNode: item,
          pos: itemOffset,
          listPos: offset,
          itemIndex,
          topLevelIndex,
        });
        itemOffset += item.nodeSize;
      });
    } else {
      units.push({
        kind: 'block',
        node: child,
        pos: offset,
        topLevelIndex,
      });
    }
  });

  return units;
}

/**
 * Rebuilds top-level ProseMirror nodes from a flat DocUnit array, merging adjacent
 * list items of the same list type back into single list containers and returning
 * the exact document start position of each unit in the rebuilt doc.
 */
export function rebuildDocNodesFromUnits(units: DocUnit[]): {
  nodes: ProseMirrorNode[];
  unitPositions: number[];
} {
  const nodes: ProseMirrorNode[] = [];
  const unitPositions: number[] = new Array(units.length).fill(0);
  let cursorPos = 0;

  let i = 0;
  while (i < units.length) {
    const unit = units[i];
    if (unit.kind === 'block') {
      unitPositions[i] = cursorPos;
      nodes.push(unit.node);
      cursorPos += unit.node.nodeSize;
      i += 1;
      continue;
    }

    // Group consecutive list items of the same list container type
    const groupType = unit.listType;
    const groupAttrs = unit.listAttrs;
    const groupMarks = unit.listMarks;
    const items: ProseMirrorNode[] = [];
    const groupStartPos = cursorPos;
    let itemCursor = groupStartPos + 1;

    while (
      i < units.length &&
      units[i].kind === 'listItem' &&
      (units[i] as Extract<DocUnit, { kind: 'listItem' }>).listType === groupType
    ) {
      const liUnit = units[i] as Extract<DocUnit, { kind: 'listItem' }>;
      unitPositions[i] = itemCursor;
      items.push(liUnit.itemNode);
      itemCursor += liUnit.itemNode.nodeSize;
      i += 1;
    }

    const listNode = groupType.create(groupAttrs, items, groupMarks);
    nodes.push(listNode);
    cursorPos += listNode.nodeSize;
  }

  return { nodes, unitPositions };
}

function setSelectionInsideNode(
  tr: EditorState['tr'],
  nodePos: number,
  node: ProseMirrorNode,
  relativeOffset?: number
): void {
  try {
    if (node.isAtom || node.isLeaf) {
      tr.setSelection(NodeSelection.create(tr.doc, nodePos));
      return;
    }
    const maxOffset = Math.max(1, node.nodeSize - 1);
    const offset =
      relativeOffset !== undefined
        ? Math.max(1, Math.min(relativeOffset, maxOffset))
        : 1;
    const desired = Math.max(0, Math.min(nodePos + offset, tr.doc.content.size));
    tr.setSelection(TextSelection.near(tr.doc.resolve(desired)));
  } catch {
    // Fallback safely if selection resolution fails
  }
}

/**
 * Collects all top-level visual slots (with live DOM elements) in document order.
 */
export function collectTopLevelVisualSlots(view: EditorView): VisualBlockSlot[] {
  const units = flattenDocToUnits(view.state.doc);
  const slots: VisualBlockSlot[] = [];

  for (let i = 0; i < units.length; i++) {
    const unit = units[i];
    const dom = view.nodeDOM(unit.pos);
    if (!(dom instanceof HTMLElement)) continue;

    if (unit.kind === 'listItem') {
      slots.push({
        scope: 'topLevel',
        slotIndex: i,
        totalSlots: units.length,
        nodePos: unit.pos,
        nodeType: unit.itemNode.type.name,
        node: unit.itemNode,
        dom,
        listPos: unit.listPos,
        listTypeName: unit.listType.name,
      });
    } else {
      slots.push({
        scope: 'topLevel',
        slotIndex: i,
        totalSlots: units.length,
        nodePos: unit.pos,
        nodeType: unit.node.type.name,
        node: unit.node,
        dom,
      });
    }
  }

  return slots;
}

/**
 * Collects sibling visual slots for a nested sub-list (depth > 1).
 */
export function collectNestedListSlots(
  view: EditorView,
  listPos: number
): VisualBlockSlot[] {
  const listNode = view.state.doc.nodeAt(listPos);
  if (!listNode || !LIST_CONTAINER_TYPES.has(listNode.type.name)) {
    return [];
  }

  const slots: VisualBlockSlot[] = [];
  let itemOffset = listPos + 1;
  listNode.forEach((item, _rel, index) => {
    const dom = view.nodeDOM(itemOffset);
    if (dom instanceof HTMLElement) {
      slots.push({
        scope: 'nestedList',
        slotIndex: index,
        totalSlots: listNode.childCount,
        nodePos: itemOffset,
        nodeType: item.type.name,
        node: item,
        dom,
        listPos,
        listTypeName: listNode.type.name,
      });
    }
    itemOffset += item.nodeSize;
  });

  return slots;
}

/**
 * Atomically moves a top-level unit (paragraph, heading, codeBlock, table, blockquote,
 * hr, image, or top-level bullet/ordered/task item) from `fromSlotIndex` to `gapIndex`
 * (0..units.length). Supports splitting and merging lists seamlessly in one transaction.
 */
export function moveTopLevelSlot(
  view: EditorView,
  fromSlotIndex: number,
  gapIndex: number,
  preserveSelectionOffset?: number
): boolean {
  const { state } = view;
  const units = flattenDocToUnits(state.doc);
  if (
    units.length <= 1 ||
    fromSlotIndex < 0 ||
    fromSlotIndex >= units.length ||
    gapIndex < 0 ||
    gapIndex > units.length ||
    gapIndex === fromSlotIndex ||
    gapIndex === fromSlotIndex + 1
  ) {
    return false;
  }

  const [moved] = units.splice(fromSlotIndex, 1);
  if (!moved) return false;

  const insertIndex = gapIndex > fromSlotIndex ? gapIndex - 1 : gapIndex;
  units.splice(insertIndex, 0, moved);

  const { nodes, unitPositions } = rebuildDocNodesFromUnits(units);
  const tr = state.tr.replaceWith(
    0,
    state.doc.content.size,
    Fragment.fromArray(nodes)
  );

  const movedNode = moved.kind === 'block' ? moved.node : moved.itemNode;
  setSelectionInsideNode(
    tr,
    unitPositions[insertIndex],
    movedNode,
    preserveSelectionOffset
  );

  view.dispatch(tr.scrollIntoView());
  return true;
}

/**
 * Atomically reorders a child item inside a nested list container.
 */
export function reorderNestedListItem(
  view: EditorView,
  listPos: number,
  fromIndex: number,
  toIndex: number,
  preserveSelectionOffset?: number
): boolean {
  const { state } = view;
  const listNode = state.doc.nodeAt(listPos);
  if (!listNode || !LIST_CONTAINER_TYPES.has(listNode.type.name)) {
    return false;
  }

  const count = listNode.childCount;
  if (
    count <= 1 ||
    fromIndex < 0 ||
    fromIndex >= count ||
    toIndex < 0 ||
    toIndex >= count ||
    fromIndex === toIndex
  ) {
    return false;
  }

  const children: ProseMirrorNode[] = [];
  listNode.forEach((child) => children.push(child));

  const [moved] = children.splice(fromIndex, 1);
  if (!moved) return false;
  children.splice(toIndex, 0, moved);

  const newList = listNode.type.create(listNode.attrs, children, listNode.marks);
  const tr = state.tr.replaceWith(listPos, listPos + listNode.nodeSize, newList);

  let newItemPos = listPos + 1;
  for (let i = 0; i < toIndex; i++) {
    newItemPos += children[i].nodeSize;
  }

  setSelectionInsideNode(tr, newItemPos, moved, preserveSelectionOffset);
  view.dispatch(tr.scrollIntoView());
  return true;
}

/**
 * Duplicates a block or list item directly below itself in a single transaction.
 */
export function duplicateSlot(view: EditorView, slot: VisualBlockSlot): boolean {
  const { state } = view;

  if (slot.scope === 'nestedList' && slot.listPos !== undefined) {
    const listNode = state.doc.nodeAt(slot.listPos);
    if (!listNode || !LIST_CONTAINER_TYPES.has(listNode.type.name)) return false;

    const children: ProseMirrorNode[] = [];
    listNode.forEach((child) => children.push(child));
    const original = children[slot.slotIndex];
    if (!original) return false;

    const clone = original.copy(original.content);
    children.splice(slot.slotIndex + 1, 0, clone);

    const newList = listNode.type.create(listNode.attrs, children, listNode.marks);
    const tr = state.tr.replaceWith(
      slot.listPos,
      slot.listPos + listNode.nodeSize,
      newList
    );

    let clonePos = slot.listPos + 1;
    for (let i = 0; i <= slot.slotIndex; i++) {
      clonePos += children[i].nodeSize;
    }
    setSelectionInsideNode(tr, clonePos, clone);
    view.dispatch(tr.scrollIntoView());
    return true;
  }

  const units = flattenDocToUnits(state.doc);
  const target = units[slot.slotIndex];
  if (!target) return false;

  const clonedUnit: DocUnit =
    target.kind === 'block'
      ? {
          ...target,
          node: target.node.copy(target.node.content),
        }
      : {
          ...target,
          itemNode: target.itemNode.copy(target.itemNode.content),
        };

  units.splice(slot.slotIndex + 1, 0, clonedUnit);
  const { nodes, unitPositions } = rebuildDocNodesFromUnits(units);
  const tr = state.tr.replaceWith(
    0,
    state.doc.content.size,
    Fragment.fromArray(nodes)
  );

  const clonedNode =
    clonedUnit.kind === 'block' ? clonedUnit.node : clonedUnit.itemNode;
  setSelectionInsideNode(tr, unitPositions[slot.slotIndex + 1], clonedNode);
  view.dispatch(tr.scrollIntoView());
  return true;
}

/**
 * Deletes a block or list item in a single transaction, always keeping at least one
 * empty paragraph if the last block in the document is removed.
 */
export function deleteSlot(view: EditorView, slot: VisualBlockSlot): boolean {
  const { state } = view;

  if (slot.scope === 'nestedList' && slot.listPos !== undefined) {
    const listNode = state.doc.nodeAt(slot.listPos);
    if (!listNode || !LIST_CONTAINER_TYPES.has(listNode.type.name)) return false;

    if (listNode.childCount <= 1) {
      const tr = state.tr.delete(slot.listPos, slot.listPos + listNode.nodeSize);
      view.dispatch(tr.scrollIntoView());
      return true;
    }

    const children: ProseMirrorNode[] = [];
    listNode.forEach((child) => children.push(child));
    if (slot.slotIndex < 0 || slot.slotIndex >= children.length) return false;
    children.splice(slot.slotIndex, 1);

    const newList = listNode.type.create(listNode.attrs, children, listNode.marks);
    const tr = state.tr.replaceWith(
      slot.listPos,
      slot.listPos + listNode.nodeSize,
      newList
    );
    view.dispatch(tr.scrollIntoView());
    return true;
  }

  const units = flattenDocToUnits(state.doc);
  if (slot.slotIndex < 0 || slot.slotIndex >= units.length) return false;

  units.splice(slot.slotIndex, 1);

  if (units.length === 0) {
    const emptyPara = state.schema.nodes.paragraph?.create();
    if (!emptyPara) return false;
    const tr = state.tr.replaceWith(0, state.doc.content.size, emptyPara);
    tr.setSelection(TextSelection.near(tr.doc.resolve(1)));
    view.dispatch(tr.scrollIntoView());
    return true;
  }

  const { nodes, unitPositions } = rebuildDocNodesFromUnits(units);
  const tr = state.tr.replaceWith(
    0,
    state.doc.content.size,
    Fragment.fromArray(nodes)
  );
  const focusIdx = Math.min(slot.slotIndex, units.length - 1);
  const focusUnit = units[focusIdx];
  const focusNode =
    focusUnit.kind === 'block' ? focusUnit.node : focusUnit.itemNode;
  setSelectionInsideNode(tr, unitPositions[focusIdx], focusNode);
  view.dispatch(tr.scrollIntoView());
  return true;
}

/**
 * Notion-style `+` button action:
 * - If the hovered block is an empty paragraph, focuses it and inserts `/` to open the slash menu.
 * - Otherwise, inserts a new paragraph right below the block containing `/` so the slash menu
 *   opens immediately at the insertion point.
 */
export function insertSlashBlockBelow(
  editor: Editor,
  slot: VisualBlockSlot
): boolean {
  const { state, view } = editor;
  const paragraphType = state.schema.nodes.paragraph;
  if (!paragraphType) return false;

  // Empty paragraph in place -> just type `/`
  if (
    slot.scope === 'topLevel' &&
    slot.nodeType === 'paragraph' &&
    slot.node.textContent.trim().length === 0
  ) {
    const slashNode = paragraphType.create(null, state.schema.text('/'));
    const tr = state.tr.replaceWith(
      slot.nodePos,
      slot.nodePos + slot.node.nodeSize,
      slashNode
    );
    tr.setSelection(TextSelection.create(tr.doc, slot.nodePos + 2));
    view.dispatch(tr.scrollIntoView());
    view.focus();
    return true;
  }

  // Nested list item -> insert a new paragraph after the enclosing top-level block
  if (slot.scope === 'nestedList') {
    const $pos = state.doc.resolve(Math.min(slot.nodePos, state.doc.content.size));
    const afterTop = $pos.depth >= 1 ? $pos.after(1) : state.doc.content.size;
    const slashNode = paragraphType.create(null, state.schema.text('/'));
    const tr = state.tr.insert(afterTop, slashNode);
    tr.setSelection(TextSelection.create(tr.doc, afterTop + 2));
    view.dispatch(tr.scrollIntoView());
    view.focus();
    return true;
  }

  const units = flattenDocToUnits(state.doc);
  if (slot.slotIndex < 0 || slot.slotIndex >= units.length) return false;

  const slashPara = paragraphType.create(null, state.schema.text('/'));
  units.splice(slot.slotIndex + 1, 0, {
    kind: 'block',
    node: slashPara,
    pos: 0,
    topLevelIndex: 0,
  });

  const { nodes, unitPositions } = rebuildDocNodesFromUnits(units);
  const tr = state.tr.replaceWith(
    0,
    state.doc.content.size,
    Fragment.fromArray(nodes)
  );
  const newParaPos = unitPositions[slot.slotIndex + 1];
  tr.setSelection(TextSelection.create(tr.doc, newParaPos + 2));
  view.dispatch(tr.scrollIntoView());
  view.focus();
  return true;
}

/**
 * Moves the block or list item containing the current selection up or down by one slot.
 * Works on paragraphs, headings, code blocks, tables, blockquotes, dividers, images,
 * and checklist / bullet / numbered list items.
 */
export function moveCurrentBlock(
  editor: Editor,
  direction: 'up' | 'down'
): boolean {
  const { state, view } = editor;
  const { selection } = state;

  // 1. Check if inside a list item (either nested or top-level)
  const listCtx = resolveListItemAtPos(state.doc, selection.from);
  if (listCtx) {
    const relativeOffset = Math.max(1, selection.from - listCtx.itemPos);
    if (!listCtx.isTopLevelList) {
      const targetIndex =
        direction === 'up' ? listCtx.itemIndex - 1 : listCtx.itemIndex + 1;
      return reorderNestedListItem(
        view,
        listCtx.listPos,
        listCtx.itemIndex,
        targetIndex,
        relativeOffset
      );
    }

    const units = flattenDocToUnits(state.doc);
    const slotIndex = units.findIndex(
      (u) => u.kind === 'listItem' && u.pos === listCtx.itemPos
    );
    if (slotIndex === -1) return false;
    const gapIndex = direction === 'up' ? slotIndex - 1 : slotIndex + 2;
    return moveTopLevelSlot(view, slotIndex, gapIndex, relativeOffset);
  }

  // 2. Top-level block (paragraph, heading, codeBlock, table, blockquote, hr, image)
  const units = flattenDocToUnits(state.doc);
  let targetPos: number | null = null;
  let relativeOffset: number | undefined;

  if (selection instanceof NodeSelection) {
    targetPos = selection.from;
  } else {
    const $from = selection.$from;
    if ($from.depth >= 1) {
      targetPos = $from.before(1);
      relativeOffset = Math.max(1, selection.from - targetPos);
    }
  }

  if (targetPos === null) return false;

  const slotIndex = units.findIndex(
    (u) => u.kind === 'block' && u.pos === targetPos
  );
  if (slotIndex === -1) return false;

  const gapIndex = direction === 'up' ? slotIndex - 1 : slotIndex + 2;
  return moveTopLevelSlot(view, slotIndex, gapIndex, relativeOffset);
}

/**
 * Reorders the current row inside a TipTap table up or down by one slot,
 * preserving cell formatting and cursor column.
 */
export function moveCurrentTableRow(
  editor: Editor,
  direction: 'up' | 'down'
): boolean {
  const { state, view } = editor;
  const $pos = state.selection.$from;

  let tableDepth = -1;
  let rowDepth = -1;
  let cellDepth = -1;

  for (let d = $pos.depth; d >= 1; d--) {
    const name = $pos.node(d).type.name;
    if (cellDepth === -1 && (name === 'tableCell' || name === 'tableHeader')) {
      cellDepth = d;
    } else if (rowDepth === -1 && name === 'tableRow') {
      rowDepth = d;
    } else if (tableDepth === -1 && name === 'table') {
      tableDepth = d;
      break;
    }
  }

  if (tableDepth === -1 || rowDepth === -1) return false;

  const tablePos = $pos.before(tableDepth);
  const tableNode = $pos.node(tableDepth);
  const rowIndex = $pos.index(tableDepth);
  const targetRowIndex = direction === 'up' ? rowIndex - 1 : rowIndex + 1;

  if (targetRowIndex < 0 || targetRowIndex >= tableNode.childCount) {
    return false;
  }

  const rows: ProseMirrorNode[] = [];
  tableNode.forEach((row) => rows.push(row));

  const [movedRow] = rows.splice(rowIndex, 1);
  if (!movedRow) return false;
  rows.splice(targetRowIndex, 0, movedRow);

  const newTable = tableNode.type.create(tableNode.attrs, rows, tableNode.marks);
  const tr = state.tr.replaceWith(
    tablePos,
    tablePos + tableNode.nodeSize,
    newTable
  );

  // Restore cursor inside the same cell column of the moved row
  const cellIndex = cellDepth !== -1 ? $pos.index(rowDepth) : 0;
  let newRowPos = tablePos + 1;
  for (let i = 0; i < targetRowIndex; i++) {
    newRowPos += rows[i].nodeSize;
  }

  let newCellPos = newRowPos + 1;
  const safeCellIndex = Math.min(cellIndex, Math.max(0, movedRow.childCount - 1));
  for (let c = 0; c < safeCellIndex; c++) {
    newCellPos += movedRow.child(c).nodeSize;
  }

  try {
    tr.setSelection(
      TextSelection.near(
        tr.doc.resolve(Math.min(newCellPos + 1, tr.doc.content.size))
      )
    );
  } catch {
    // ignore
  }

  view.dispatch(tr.scrollIntoView());
  return true;
}

/**
 * TipTap extension adding Notion/VS Code-style Alt+ArrowUp / Alt+ArrowDown
 * reordering for ANY block (paragraphs, headings, code blocks, tables, quotes,
 * dividers, images, and checklist / bullet / numbered list items).
 */
export const BlockReorder = Extension.create({
  name: 'blockReorder',

  addKeyboardShortcuts() {
    return {
      'Alt-ArrowUp': () => moveCurrentBlock(this.editor, 'up'),
      'Alt-ArrowDown': () => moveCurrentBlock(this.editor, 'down'),
    };
  },
});
