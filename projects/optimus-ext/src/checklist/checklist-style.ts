import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { checklistTokens } from './checklist-tokens';

/** The CSS of `ox-checklist`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-checklist { display: flex; flex-direction: column; min-width: 0; }
  /* What comes before the text, in one place: the grip's gutter, then the checkbox, so the bar, the rows and the add line share their edges. */
  .ox-checklist { --ox-checklist-gutter: dt('oxchecklist.row.paddingX'); }
  .ox-checklist-editable { --ox-checklist-gutter: dt('oxchecklist.grip.gutter'); }
  .ox-checklist-progress {
    display: flex;
    align-items: center;
    gap: dt('oxchecklist.progress.gap');
    padding: 0 dt('oxchecklist.row.paddingX') dt('oxchecklist.progress.marginBottom') var(--ox-checklist-gutter);
  }
  .ox-checklist-progress-text {
    flex: none;
    order: 1;
    color: dt('oxchecklist.progress.color');
    font-size: dt('oxchecklist.progress.fontSize');
    font-variant-numeric: tabular-nums;
  }
  .ox-checklist-bar { display: block; flex: 1; --p-progressbar-height: dt('oxchecklist.progress.barHeight'); }
  .ox-checklist-list { display: flex; flex-direction: column; gap: dt('oxchecklist.list.gap'); margin: 0; padding: 0; list-style: none; }
  /* A subtask's checkbox stands under its parent's text. */
  .ox-checklist-sub { margin-block: dt('oxchecklist.list.gap'); margin-inline-start: dt('oxchecklist.sub.indent'); }
  /* While dragged the item is on the page's body, outside the list: it takes its own "no bullet" along. */
  .ox-checklist-item { list-style: none; border-radius: dt('oxchecklist.item.borderRadius'); outline-color: transparent; }
  .ox-checklist-item:focus-visible {
    box-shadow: dt('oxchecklist.item.focusRing.shadow');
    outline: dt('oxchecklist.item.focusRing.width') dt('oxchecklist.item.focusRing.style') dt('oxchecklist.item.focusRing.color');
    outline-offset: dt('oxchecklist.item.focusRing.offset');
  }
  .ox-checklist-row {
    position: relative;
    display: flex;
    align-items: flex-start;
    gap: dt('oxchecklist.row.gap');
    padding: dt('oxchecklist.row.paddingY') dt('oxchecklist.row.paddingX');
    padding-inline-start: var(--ox-checklist-gutter);
    border-radius: dt('oxchecklist.item.borderRadius');
    transition: background dt('oxchecklist.transitionDuration');
  }
  .ox-checklist-editable .ox-checklist-row:hover { background: dt('oxchecklist.row.hoverBackground'); }
  .ox-checklist-row-done .ox-checklist-text { color: dt('oxchecklist.text.doneColor'); text-decoration: line-through; }
  .ox-checklist-grip {
    position: absolute;
    top: calc(dt('oxchecklist.row.paddingY') + 0.5lh - 0.5rem);
    inset-inline-start: calc((dt('oxchecklist.grip.gutter') - 0.625rem) / 2);
    width: 0.625rem;
    height: 1rem;
    color: dt('oxchecklist.grip.color');
    cursor: grab;
    opacity: 0;
    touch-action: none;
    transition: opacity dt('oxchecklist.transitionDuration');
  }
  .ox-checklist-checkbox { display: inline-flex; flex: none; align-items: center; height: 1lh; }
  /* The date stands at the end of the line, and under the text when the two do not fit. */
  .ox-checklist-main { display: flex; flex: 1 1 auto; flex-wrap: wrap; align-items: baseline; justify-content: space-between; column-gap: dt('oxchecklist.meta.gap'); min-width: 0; }
  .ox-checklist-text { flex: 0 1 auto; min-width: 0; overflow-wrap: anywhere; cursor: pointer; }
  .ox-checklist .ox-checklist-rename { flex: 1 1 auto; min-width: 0; margin: -0.25rem 0 -0.25rem -0.375rem; padding: calc(0.25rem - 1px) calc(0.375rem - 1px); font-size: inherit; line-height: inherit; }
  .ox-checklist-meta { display: flex; flex-wrap: wrap; gap: dt('oxchecklist.meta.gap'); }
  /* A tag of your own is taller than a line of text; its padding lies outside the line, so the text stays beside its checkbox. */
  .ox-checklist-meta > :not(.ox-checklist-due) { margin-block: -0.25rem; }
  .ox-checklist-due {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    color: dt('oxchecklist.meta.color');
    font-size: dt('oxchecklist.meta.fontSize');
    white-space: nowrap;
  }
  .ox-checklist-due .pi { font-size: inherit; }
  .ox-checklist-due[data-due='overdue'] { color: dt('oxchecklist.meta.overdueColor'); }
  .ox-checklist-due[data-due='today'] { color: dt('oxchecklist.meta.todayColor'); }
  .ox-checklist-actions { display: inline-flex; flex: none; gap: dt('oxchecklist.actions.gap'); margin-block: calc((1lh - dt('oxchecklist.actions.size')) / 2); }
  .ox-checklist-actions .p-button.p-button-icon-only { width: dt('oxchecklist.actions.size'); height: dt('oxchecklist.actions.size'); padding: 0; }
  /* With a pointer the grip and the actions come with the row; the actions lie over the date, so a date has the end of the line to itself. */
  @media (hover: hover) {
    .ox-checklist-actions {
      position: absolute;
      inset-inline-end: 0;
      top: dt('oxchecklist.row.paddingY');
      padding-inline: 1.5rem 0.25rem;
      border-radius: inherit;
      background: linear-gradient(to right, transparent, dt('oxchecklist.row.hoverBackground') 1.5rem);
      opacity: 0;
    }
    .ox-checklist-actions:dir(rtl) { background: linear-gradient(to left, transparent, dt('oxchecklist.row.hoverBackground') 1.5rem); }
    .ox-checklist-row:hover .ox-checklist-actions,
    .ox-checklist-actions:focus-within { opacity: 1; }
    .ox-checklist-row:hover .ox-checklist-grip,
    .ox-checklist-item:focus-visible > .ox-checklist-row .ox-checklist-grip { opacity: 1; }
  }
  @media (hover: none) { .ox-checklist-grip { opacity: 1; } }
  .ox-checklist-empty { margin: 0; padding: dt('oxchecklist.row.paddingY') dt('oxchecklist.row.paddingX'); padding-inline-start: var(--ox-checklist-gutter); color: dt('oxchecklist.empty.color'); }
  /* The add line is the list's next row: a plus where the checkbox goes, and a field without a box until it is used. */
  .ox-checklist-add {
    display: flex;
    align-items: center;
    gap: dt('oxchecklist.row.gap');
    box-sizing: border-box;
    margin-top: dt('oxchecklist.list.gap');
    padding-inline-start: calc(var(--ox-checklist-gutter) - 1px);
    padding-inline-end: 0.25rem;
    border: 1px solid transparent;
    border-radius: dt('oxchecklist.item.borderRadius');
    transition: border-color dt('oxchecklist.transitionDuration'), background dt('oxchecklist.transitionDuration');
  }
  .ox-checklist-add:hover { background: dt('oxchecklist.row.hoverBackground'); }
  .ox-checklist-add:focus-within { border-color: dt('oxchecklist.add.focusBorderColor'); background: dt('oxchecklist.add.focusBackground'); }
  .ox-checklist-add-icon { display: inline-flex; flex: none; justify-content: center; width: dt('oxchecklist.checkbox.width'); color: dt('oxchecklist.add.iconColor'); }
  .ox-checklist-add .p-button.p-button { padding-block: 0.25rem; }
  .ox-checklist-add .p-button:disabled { visibility: hidden; }
  .ox-checklist-add-sub { margin-inline-start: dt('oxchecklist.sub.indent'); }
  .ox-checklist-input {
    flex: 1;
    min-width: 0;
    padding: calc(dt('oxchecklist.row.paddingY') - 1px) 0;
    border: 0;
    outline: none;
    background: transparent;
    color: inherit;
    font: inherit;
  }
  .ox-checklist-input::placeholder { color: dt('oxchecklist.add.placeholderColor'); opacity: 1; }
  .ox-checklist-item.cdk-drag-preview {
    --ox-checklist-gutter: dt('oxchecklist.grip.gutter');
    background: dt('oxchecklist.drag.background');
    box-shadow: dt('oxchecklist.drag.shadow');
    color: dt('oxchecklist.drag.color');
  }
  .ox-checklist-item.cdk-drag-preview .ox-checklist-grip { opacity: 1; cursor: grabbing; }
  .ox-checklist-item.cdk-drag-preview .ox-checklist-actions { display: none; }
  /* Where it lands: an empty place of its size. */
  .ox-checklist-item.cdk-drag-placeholder { background: dt('oxchecklist.row.hoverBackground'); }
  .ox-checklist-item.cdk-drag-placeholder > * { visibility: hidden; }
  @media (prefers-reduced-motion: no-preference) {
    .ox-checklist-item.cdk-drag-animating,
    .ox-checklist-list.cdk-drop-list-dragging > .ox-checklist-item:not(.cdk-drag-placeholder) {
      transition: transform 180ms cubic-bezier(0, 0, 0.2, 1);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .ox-checklist-row, .ox-checklist-grip, .ox-checklist-add { transition: none; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { editable(): boolean } }) => ['ox-checklist p-component', { 'ox-checklist-editable': instance.editable() }],
  progress: 'ox-checklist-progress',
  progressText: 'ox-checklist-progress-text',
  bar: 'ox-checklist-bar',
  list: ({ sub }: { sub?: boolean }) => ['ox-checklist-list', { 'ox-checklist-sub': sub }],
  item: 'ox-checklist-item',
  row: ({ done }: { done?: boolean }) => ['ox-checklist-row', { 'ox-checklist-row-done': done }],
  grip: 'ox-checklist-grip',
  checkbox: 'ox-checklist-checkbox',
  main: 'ox-checklist-main',
  text: 'ox-checklist-text',
  rename: 'ox-checklist-rename',
  meta: 'ox-checklist-meta',
  due: 'ox-checklist-due',
  actions: 'ox-checklist-actions',
  empty: 'ox-checklist-empty',
  add: ({ sub }: { sub?: boolean }) => ['ox-checklist-add', { 'ox-checklist-add-sub': sub }],
  addIcon: 'ox-checklist-add-icon',
  input: 'ox-checklist-input',
  help: 'p-hidden-accessible',
};

@Injectable()
export class ChecklistStyle extends OxStyle {
  override name = 'oxchecklist';
  override tokens = checklistTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum ChecklistClasses {
  root = 'ox-checklist',
  editable = 'ox-checklist-editable',
  progress = 'ox-checklist-progress',
  progressText = 'ox-checklist-progress-text',
  bar = 'ox-checklist-bar',
  list = 'ox-checklist-list',
  item = 'ox-checklist-item',
  row = 'ox-checklist-row',
  grip = 'ox-checklist-grip',
  checkbox = 'ox-checklist-checkbox',
  main = 'ox-checklist-main',
  text = 'ox-checklist-text',
  rename = 'ox-checklist-rename',
  meta = 'ox-checklist-meta',
  due = 'ox-checklist-due',
  actions = 'ox-checklist-actions',
  empty = 'ox-checklist-empty',
  add = 'ox-checklist-add',
  addIcon = 'ox-checklist-add-icon',
  input = 'ox-checklist-input',
}
