import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { diffTokens } from './diff-tokens';

/** The CSS of `ox-diff`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-diff {
    display: flex;
    flex-direction: column;
    gap: dt('oxdiff.root.gap');
    min-width: 0;
  }
  .ox-diff-bar { display: flex; align-items: center; gap: dt('oxdiff.bar.gap'); }
  .ox-diff-stats {
    display: flex;
    gap: dt('oxdiff.stats.gap');
    font-size: dt('oxdiff.stats.font.size');
    font-variant-numeric: tabular-nums;
  }
  .ox-diff-stat-added { color: dt('oxdiff.added.color'); }
  .ox-diff-stat-removed { color: dt('oxdiff.removed.color'); }
  .ox-diff-spacer { flex: 1; }
  .ox-diff-identical {
    margin: 0;
    color: dt('oxdiff.identical.color');
    font-size: dt('oxdiff.identical.font.size');
  }
  .ox-diff-table {
    --ox-diff-no: dt('oxdiff.no.width');
    container-type: inline-size;
    overflow: auto;
    border: 1px solid dt('oxdiff.table.border.color');
    border-radius: dt('oxdiff.table.border.radius');
    background: dt('oxdiff.table.background');
    font-family: dt('oxdiff.table.font.family');
    font-size: dt('oxdiff.table.font.size');
    line-height: dt('oxdiff.table.line.height');
  }
  .ox-diff-flush { border: 0; border-radius: 0; }
  .ox-diff:has(> .ox-diff-flush) .ox-diff-bar { padding: dt('oxdiff.bar.gap'); }
  .ox-diff-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    min-width: max-content;
  }
  .ox-diff-split > .ox-diff-row { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .ox-diff-row-head {
    position: sticky;
    top: 0;
    z-index: 1;
    background: dt('oxdiff.table.background');
    border-bottom: 1px solid dt('oxdiff.table.border.color');
  }
  .ox-diff-head {
    padding: dt('oxdiff.head.padding');
    font-family: inherit;
    font-weight: dt('oxdiff.head.font.weight');
  }
  .ox-diff-side {
    display: grid;
    grid-template-columns: var(--ox-diff-no) var(--ox-diff-no) 1.25rem max-content;
    white-space: pre;
  }
  .ox-diff-split > .ox-diff-row > .ox-diff-side { grid-template-columns: var(--ox-diff-no) 1.25rem max-content; }
  .ox-diff-split > .ox-diff-row > .ox-diff-side + .ox-diff-side { border-left: 1px solid dt('oxdiff.table.border.color'); }
  .ox-diff-no {
    padding-right: 0.5rem;
    color: dt('oxdiff.no.color');
    text-align: right;
    user-select: none;
  }
  .ox-diff-sign { text-align: center; user-select: none; }
  .ox-diff-side-added { background: dt('oxdiff.added.background'); }
  .ox-diff-side-removed { background: dt('oxdiff.removed.background'); }
  .ox-diff-side-none { background: dt('oxdiff.empty.background'); }
  .ox-diff-fold-cell { grid-column: 1 / -1; }
  .ox-diff-fold {
    width: 100%;
    padding: 0.125rem 0.5rem;
    border: 0;
    background: dt('oxdiff.fold.background');
    color: dt('oxdiff.fold.color');
    font: inherit;
    font-size: dt('oxdiff.fold.font.size');
    text-align: left;
    cursor: pointer;
  }
  .ox-diff-fold:hover { color: dt('oxdiff.fold.hover.color'); }
  .ox-diff-fold:focus-visible {
    color: dt('oxdiff.fold.hover.color');
    outline: dt('oxdiff.fold.focus.ring.width') dt('oxdiff.fold.focus.ring.style') dt('oxdiff.fold.focus.ring.color');
    outline-offset: dt('oxdiff.fold.focus.ring.offset');
  }
  .ox-diff-hl { border-radius: 2px; background: none; color: inherit; }
  .ox-diff-side-added .ox-diff-hl { background: dt('oxdiff.added.highlight'); }
  .ox-diff-side-removed .ox-diff-hl { background: dt('oxdiff.removed.highlight'); }
  .ox-diff-wrap > .ox-diff-row { min-width: 0; }
  .ox-diff-wrap > .ox-diff-row > .ox-diff-side { grid-template-columns: var(--ox-diff-no) var(--ox-diff-no) 1.25rem minmax(0, 1fr); }
  .ox-diff-wrap.ox-diff-split > .ox-diff-row > .ox-diff-side { grid-template-columns: var(--ox-diff-no) 1.25rem minmax(0, 1fr); }
  .ox-diff-wrap > .ox-diff-row > .ox-diff-side > .ox-diff-text { white-space: pre-wrap; overflow-wrap: anywhere; }
  .ox-diff-commentable > .ox-diff-row > .ox-diff-side { grid-template-columns: 1.5rem var(--ox-diff-no) var(--ox-diff-no) 1.25rem max-content; }
  .ox-diff-commentable.ox-diff-split > .ox-diff-row > .ox-diff-side { grid-template-columns: 1.5rem var(--ox-diff-no) 1.25rem max-content; }
  .ox-diff-commentable.ox-diff-wrap > .ox-diff-row > .ox-diff-side { grid-template-columns: 1.5rem var(--ox-diff-no) var(--ox-diff-no) 1.25rem minmax(0, 1fr); }
  .ox-diff-commentable.ox-diff-wrap.ox-diff-split > .ox-diff-row > .ox-diff-side { grid-template-columns: 1.5rem var(--ox-diff-no) 1.25rem minmax(0, 1fr); }
  .ox-diff-gutter { display: flex; align-items: center; justify-content: center; }
  .ox-diff-plus {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: dt('oxdiff.plus.size');
    height: dt('oxdiff.plus.size');
    padding: 0;
    border: 0;
    border-radius: dt('oxdiff.plus.border.radius');
    background: dt('oxdiff.plus.background');
    color: dt('oxdiff.plus.color');
    font-size: 0.625rem;
    cursor: pointer;
    opacity: 0;
  }
  /* The icon font sets 1rem on the icon itself. */
  .ox-diff-plus > .pi { font-size: inherit; }
  .ox-diff-side:hover .ox-diff-plus, .ox-diff-plus:focus-visible { opacity: 1; }
  .ox-diff-plus:focus-visible {
    outline: dt('oxdiff.fold.focus.ring.width') dt('oxdiff.fold.focus.ring.style') dt('oxdiff.fold.focus.ring.color');
    outline-offset: 1px;
  }
  @media (hover: none) { .ox-diff-plus { opacity: 0.6; } }
  @container (max-width: 30rem) { .ox-diff-row { --ox-diff-no: dt('oxdiff.no.narrow.width'); } }
  .ox-diff-row-note { border-block: 1px solid dt('oxdiff.table.border.color'); }
  .ox-diff-note {
    position: sticky;
    left: 0;
    box-sizing: border-box;
    width: 100cqi;
    padding: dt('oxdiff.note.padding');
    background: dt('oxdiff.note.background');
    font-family: var(--p-font-family, sans-serif);
    font-size: dt('oxdiff.note.font.size');
    line-height: 1.5;
    white-space: normal;
  }
  .ox-diff-sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
`;

const classes = {
  root: 'ox-diff p-component',
  bar: 'ox-diff-bar',
  stats: 'ox-diff-stats',
  statAdded: 'ox-diff-stat-added',
  statRemoved: 'ox-diff-stat-removed',
  spacer: 'ox-diff-spacer',
  identical: 'ox-diff-identical',
  table: ({ instance }: { instance: { mode(): string; wrap(): boolean; commentable(): boolean; flush(): boolean } }) => [
    'ox-diff-table',
    {
      'ox-diff-split': instance.mode() === 'split',
      'ox-diff-wrap': instance.wrap(),
      'ox-diff-commentable': instance.commentable(),
      'ox-diff-flush': instance.flush(),
    },
  ],
  row: ({ note, head }: { note?: boolean; head?: boolean }) => ['ox-diff-row', { 'ox-diff-row-note': note, 'ox-diff-row-head': head }],
  head: 'ox-diff-head',
  side: ({ kind }: { kind: string }) => ['ox-diff-side', `ox-diff-side-${kind}`],
  no: 'ox-diff-no',
  sign: 'ox-diff-sign',
  text: 'ox-diff-text',
  hl: 'ox-diff-hl',
  foldCell: 'ox-diff-fold-cell',
  fold: 'ox-diff-fold',
  gutter: 'ox-diff-gutter',
  plus: 'ox-diff-plus',
  note: 'ox-diff-note',
  srOnly: 'ox-diff-sr-only',
};

@Injectable()
export class DiffStyle extends OxStyle {
  override name = 'oxdiff';
  override tokens = diffTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum DiffClasses {
  root = 'ox-diff',
  bar = 'ox-diff-bar',
  stats = 'ox-diff-stats',
  table = 'ox-diff-table',
  row = 'ox-diff-row',
  side = 'ox-diff-side',
  no = 'ox-diff-no',
  sign = 'ox-diff-sign',
  text = 'ox-diff-text',
  hl = 'ox-diff-hl',
  fold = 'ox-diff-fold',
  plus = 'ox-diff-plus',
  note = 'ox-diff-note',
}
