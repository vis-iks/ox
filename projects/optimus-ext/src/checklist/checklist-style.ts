import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { checklistTokens } from './checklist-tokens';

/** The CSS of `ox-checklist`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-checklist { display: flex; flex-direction: column; gap: dt('oxchecklist.gap'); min-width: 0; }
  .ox-checklist-progress { display: flex; align-items: center; gap: dt('oxchecklist.progress.gap'); }
  .ox-checklist-progress-text {
    flex: none;
    color: dt('oxchecklist.progress.color');
    font-size: dt('oxchecklist.progress.fontSize');
    font-variant-numeric: tabular-nums;
  }
  .ox-checklist-bar { display: block; flex: 1; --p-progressbar-height: dt('oxchecklist.progress.barHeight'); }
  .ox-checklist-list { display: flex; flex-direction: column; margin: 0; padding: 0; list-style: none; }
  .ox-checklist-sub {
    margin-left: dt('oxchecklist.sub.indent');
    border-left: 1px solid dt('oxchecklist.sub.borderColor');
    padding-left: dt('oxchecklist.sub.paddingLeft');
  }
  .ox-checklist-item { border-radius: dt('oxchecklist.item.borderRadius'); background: dt('oxchecklist.item.background'); }
  .ox-checklist-item:focus-visible { outline: 2px solid dt('oxchecklist.item.focusRingColor'); outline-offset: 1px; }
  .ox-checklist-row {
    display: flex;
    align-items: flex-start;
    gap: dt('oxchecklist.row.gap');
    padding: dt('oxchecklist.row.paddingY') dt('oxchecklist.row.paddingX');
    border-bottom: 1px solid dt('oxchecklist.row.borderColor');
  }
  .ox-checklist-row-done .ox-checklist-text { color: dt('oxchecklist.text.doneColor'); text-decoration: line-through; }
  .ox-checklist-row:hover .ox-checklist-actions, .ox-checklist-row:focus-within .ox-checklist-actions { opacity: 1; }
  .ox-checklist-grip { padding-top: 0.3rem; color: dt('oxchecklist.grip.color'); font-size: dt('oxchecklist.grip.fontSize'); cursor: grab; }
  .ox-checklist-main { display: flex; flex: 1 1 auto; flex-direction: column; gap: 0.125rem; min-width: 0; padding-top: 0.125rem; }
  .ox-checklist-text { font-size: dt('oxchecklist.text.fontSize'); cursor: pointer; }
  .ox-checklist-rename { display: block; width: 100%; }
  .ox-checklist-meta { display: flex; flex-wrap: wrap; gap: dt('oxchecklist.meta.gap'); }
  .ox-checklist-due {
    display: inline-flex;
    align-items: center;
    gap: 0.2rem;
    color: dt('oxchecklist.meta.color');
    font-size: dt('oxchecklist.meta.fontSize');
    white-space: nowrap;
  }
  .ox-checklist-due .pi { font-size: dt('oxchecklist.meta.fontSize'); }
  .ox-checklist-due[data-due='overdue'] { color: dt('oxchecklist.meta.overdueColor'); font-weight: 600; }
  .ox-checklist-due[data-due='today'] { color: dt('oxchecklist.meta.todayColor'); }
  .ox-checklist-actions { display: inline-flex; flex: none; gap: dt('oxchecklist.actions.gap'); opacity: dt('oxchecklist.actions.opacity'); }
  .ox-checklist-actions .p-button.p-button-icon-only {
    width: dt('oxchecklist.actions.size');
    height: dt('oxchecklist.actions.size');
    min-height: dt('oxchecklist.actions.size');
  }
  .ox-checklist-empty { margin: 0; color: dt('oxchecklist.empty.color'); font-size: dt('oxchecklist.empty.fontSize'); }
  .ox-checklist-add { display: flex; gap: dt('oxchecklist.add.gap'); }
  .ox-checklist-add p-button { display: flex; }
  .ox-checklist-add .p-button { height: 100%; }
  .ox-checklist-add-sub { margin: 0.25rem 0 0.375rem dt('oxchecklist.sub.indent'); }
  .ox-checklist-input { flex: 1; min-width: 0; }
  .ox-checklist-item.cdk-drag-preview { box-shadow: none; }
  .ox-checklist-item.cdk-drag-placeholder { opacity: 0.35; }
  @media (prefers-reduced-motion: no-preference) {
    .ox-checklist .cdk-drag-animating,
    .ox-checklist-list.cdk-drop-list-dragging > .ox-checklist-item:not(.cdk-drag-placeholder) {
      transition: transform 180ms cubic-bezier(0, 0, 0.2, 1);
    }
  }
`;

const classes = {
  root: 'ox-checklist p-component',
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
  input = 'ox-checklist-input',
}
