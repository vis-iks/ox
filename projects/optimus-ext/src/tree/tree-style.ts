import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { treeTokens } from './tree-tokens';

/** The CSS of `ox-tree`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-tree { display: flex; flex-direction: column; gap: dt('oxtree.root.gap'); min-width: 0; min-height: 0; }
  .ox-tree-filter { display: block; flex: none; position: relative; }
  .ox-tree-filter input { width: 100%; padding-inline-end: 2rem; }
  .ox-tree-filter input::-webkit-search-cancel-button { display: none; }
  .ox-tree-filter-clear {
    display: inline-flex;
    position: absolute;
    top: 50%;
    inset-inline-end: 0.375rem;
    padding: 0.25rem;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: dt('oxtree.note.color');
    transform: translateY(-50%);
    cursor: pointer;
  }
  .ox-tree-filter-clear:hover { background: dt('oxtree.row.hoverBackground'); color: dt('oxtree.row.color'); }
  .ox-tree-filter-clear:focus-visible { outline: 2px solid dt('oxtree.row.focusRingColor'); }
  .ox-tree-note { margin: 0; padding: dt('oxtree.note.padding'); color: dt('oxtree.note.color'); }

  .ox-tree-list { display: flex; flex-direction: column; min-height: 0; overflow: auto; }
  .ox-tree-row {
    display: flex;
    position: relative;
    align-items: center;
    gap: dt('oxtree.row.gap');
    min-height: dt('oxtree.row.minHeight');
    padding: dt('oxtree.row.paddingY') dt('oxtree.row.paddingEnd');
    padding-inline-start: calc(dt('oxtree.row.paddingStart') + (var(--ox-tree-level, 1) - 1) * dt('oxtree.row.indent'));
    border-radius: dt('oxtree.row.borderRadius');
    color: dt('oxtree.row.color');
    text-decoration: none;
    cursor: pointer;
    user-select: none;
  }
  .ox-tree-row:hover { background: dt('oxtree.row.hoverBackground'); }
  .ox-tree-row:focus-visible { outline: 2px solid dt('oxtree.row.focusRingColor'); outline-offset: -2px; }
  .ox-tree-row-selected,
  .ox-tree-row-selected:hover { background: dt('oxtree.row.selectedBackground'); color: dt('oxtree.row.selectedColor'); }
  .ox-tree-row-disabled { opacity: dt('oxtree.row.disabledOpacity'); cursor: default; }

  .ox-tree-toggle {
    display: inline-grid;
    flex: none;
    place-items: center;
    width: dt('oxtree.toggle.size');
    color: dt('oxtree.toggle.color');
    font-size: dt('oxtree.toggle.fontSize');
  }
  /* An icon font sets its own size on the glyph. */
  :is(.ox-tree-toggle, .ox-tree-handle, .ox-tree-icon) > * { font-size: inherit; }
  .ox-tree-toggle > .pi-chevron-right { transition: transform 0.12s ease; }
  .ox-tree-toggle-open > .pi-chevron-right { transform: rotate(90deg); }
  .ox-tree-toggle:dir(rtl):not(.ox-tree-toggle-open) > .pi-chevron-right { transform: rotate(180deg); }
  .ox-tree-icon { display: inline-flex; flex: none; color: dt('oxtree.icon.color'); font-size: dt('oxtree.icon.fontSize'); }
  .ox-tree-image {
    flex: none;
    width: dt('oxtree.image.size');
    height: dt('oxtree.image.size');
    border-radius: 50%;
    object-fit: cover;
    box-shadow: 0 0 0 1.5px var(--ox-tree-ring, dt('oxtree.image.ringColor'));
  }
  .ox-tree-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-tree-badge {
    flex: none;
    padding: 0 0.3125rem;
    border: 1px solid dt('oxtree.badge.borderColor');
    border-radius: dt('oxtree.badge.borderRadius');
    color: dt('oxtree.badge.color');
    font-size: dt('oxtree.badge.fontSize');
    line-height: 1.25rem;
  }
  .ox-tree-count { flex: none; margin-inline-start: auto; color: dt('oxtree.count.color'); font-size: dt('oxtree.count.fontSize'); font-variant-numeric: tabular-nums; }
  .ox-tree-row-selected :is(.ox-tree-icon, .ox-tree-count) { color: inherit; }
  /* A row's own buttons show while it is hovered, focused or selected; always where nothing can hover. */
  .ox-tree-actions { display: inline-flex; flex: none; align-items: center; margin: -0.25rem 0; visibility: hidden; }
  .ox-tree-row:is(:hover, :focus-visible, :focus-within, .ox-tree-row-selected) .ox-tree-actions { visibility: visible; }
  @media (pointer: coarse) { .ox-tree-actions { visibility: visible; } }
  .ox-tree-dragging .ox-tree-actions { visibility: hidden; }

  /* Arranging: a line before or after a row, set in to the level the node lands on; a frame for into it. */
  .ox-tree-handle {
    display: inline-grid;
    flex: none;
    place-items: center;
    width: 1.5rem;
    height: 1.5rem;
    margin: -0.25rem 0;
    color: dt('oxtree.toggle.color');
    font-size: dt('oxtree.toggle.fontSize');
    cursor: grab;
    touch-action: none;
  }
  .ox-tree-row-drop-before::before,
  .ox-tree-row-drop-after::after {
    position: absolute;
    inset-inline: calc(dt('oxtree.row.paddingStart') + dt('oxtree.toggle.size') + (var(--ox-tree-drop-level, 1) - 1) * dt('oxtree.row.indent')) 0.25rem;
    height: dt('oxtree.drop.lineWidth');
    border-radius: 1px;
    background: dt('oxtree.drop.color');
    content: '';
    pointer-events: none;
  }
  .ox-tree-row-drop-before::before { top: -1px; }
  .ox-tree-row-drop-after::after { bottom: -1px; }
  .ox-tree-dragging .ox-tree-row { cursor: grabbing; }
  .ox-tree-dragging .ox-tree-row:hover:not(.ox-tree-row-selected) { background: transparent; }
  .ox-tree-row.ox-tree-row-drop-inside,
  .ox-tree-dragging .ox-tree-row.ox-tree-row-drop-inside:hover {
    background: dt('oxtree.row.selectedBackground');
    box-shadow: inset 0 0 0 1px dt('oxtree.drop.color');
    color: dt('oxtree.row.selectedColor');
  }
  .ox-tree-dragging .ox-tree-row-drop-refused { cursor: not-allowed; }
  .ox-tree-row.cdk-drag-placeholder { opacity: 0.4; }
  .ox-tree-preview {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    max-width: 16rem;
    margin: 0.875rem 0 0 0.75rem;
    padding: 0.25rem 0.5rem;
    overflow: hidden;
    border: 1px solid dt('oxtree.preview.borderColor');
    border-radius: dt('oxtree.preview.borderRadius');
    background: dt('oxtree.preview.background');
    box-shadow: dt('oxtree.preview.shadow');
    color: dt('oxtree.preview.color');
    font-size: dt('oxtree.preview.fontSize');
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ox-tree-preview .ox-tree-icon { font-size: dt('oxtree.preview.iconSize'); }

  .ox-tree-live { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  @media (prefers-reduced-motion: reduce) {
    .ox-tree-toggle > .pi-chevron-right { transition: none; }
    .ox-tree-toggle > .pi-spin { animation: none; }
  }
`;

/** What the component says about a row, for its classes. */
interface RowState {
  readonly selected: boolean;
  readonly disabled: boolean;
  readonly drop: 'before' | 'inside' | 'after' | null;
  readonly refused: boolean;
}

const classes = {
  root: 'ox-tree p-component',
  filter: 'ox-tree-filter',
  filterClear: 'ox-tree-filter-clear',
  note: 'ox-tree-note',
  list: ({ dragging }: { dragging: boolean }) => ['ox-tree-list', { 'ox-tree-dragging': dragging }],
  row: ({ selected, disabled, drop, refused }: RowState) => [
    'ox-tree-row',
    drop && `ox-tree-row-drop-${drop}`,
    { 'ox-tree-row-selected': selected, 'ox-tree-row-disabled': disabled, 'ox-tree-row-drop-refused': refused },
  ],
  handle: 'ox-tree-handle',
  toggle: ({ open }: { open: boolean }) => ['ox-tree-toggle', { 'ox-tree-toggle-open': open }],
  icon: 'ox-tree-icon',
  image: 'ox-tree-image',
  label: 'ox-tree-label',
  badge: 'ox-tree-badge',
  count: 'ox-tree-count',
  actions: 'ox-tree-actions',
  preview: 'ox-tree-preview',
  live: 'ox-tree-live',
};

@Injectable()
export class TreeStyle extends OxStyle {
  override name = 'oxtree';
  override tokens = treeTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum TreeClasses {
  root = 'ox-tree',
  filter = 'ox-tree-filter',
  filterClear = 'ox-tree-filter-clear',
  note = 'ox-tree-note',
  list = 'ox-tree-list',
  row = 'ox-tree-row',
  handle = 'ox-tree-handle',
  toggle = 'ox-tree-toggle',
  icon = 'ox-tree-icon',
  image = 'ox-tree-image',
  label = 'ox-tree-label',
  badge = 'ox-tree-badge',
  count = 'ox-tree-count',
  actions = 'ox-tree-actions',
  preview = 'ox-tree-preview',
  live = 'ox-tree-live',
}
