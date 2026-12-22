import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { recurrenceEditorTokens } from './recurrence-editor-tokens';

/** The CSS of `ox-recurrence-editor`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-recurrence-editor {
    display: flex;
    flex-direction: column;
    gap: dt('oxrecurrenceeditor.root.gap');
    min-width: 0;
  }
  .ox-recurrence-editor-grid {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: dt('oxrecurrenceeditor.grid.gap');
  }
  .ox-recurrence-editor-inline {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: dt('oxrecurrenceeditor.inline.gap');
    min-width: 0;
  }
  .ox-recurrence-editor-label,
  .ox-recurrence-editor-unit {
    font-size: dt('oxrecurrenceeditor.label.fontSize');
  }
  .ox-recurrence-editor-label { color: dt('oxrecurrenceeditor.label.color'); }
  .ox-recurrence-editor-preset { display: flex; width: 100%; }
  /* Specific enough to win over a page's own "fields fill their row" rule. */
  .ox-recurrence-editor-inline > .ox-recurrence-editor-interval.p-inputnumber,
  .ox-recurrence-editor-inline > .ox-recurrence-editor-count.p-inputnumber { width: dt('oxrecurrenceeditor.interval.width'); flex: none; }
  .ox-recurrence-editor-interval .p-inputnumber-input,
  .ox-recurrence-editor-count .p-inputnumber-input { width: 100%; }
  .ox-recurrence-editor-end { flex: 1 1 8rem; max-width: 12rem; }
  .ox-recurrence-editor-until { flex: 1 1 9rem; max-width: 12rem; }
  /* Each day keeps the width of its name; in a narrow editor the days wrap to a second line. */
  .ox-recurrence-editor-days.p-selectbutton { flex-wrap: wrap; gap: dt('oxrecurrenceeditor.days.gap'); }
  .ox-recurrence-editor-preview {
    display: flex;
    flex-direction: column;
    gap: dt('oxrecurrenceeditor.preview.gap');
    padding: dt('oxrecurrenceeditor.preview.padding');
    border-radius: dt('oxrecurrenceeditor.preview.borderRadius');
    background: dt('oxrecurrenceeditor.preview.background');
  }
  .ox-recurrence-editor-summary {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    margin: 0;
    font-size: 0.875rem;
    font-weight: 600;
  }
  .ox-recurrence-editor-summary .pi {
    font-size: 0.8125rem;
    color: dt('oxrecurrenceeditor.preview.icon.color');
  }
  .ox-recurrence-editor-next {
    margin: 0;
    padding: 0 0 0 1.3125rem;
    list-style: none;
    font-size: dt('oxrecurrenceeditor.next.fontSize');
    color: dt('oxrecurrenceeditor.next.color');
    font-variant-numeric: tabular-nums;
  }
  .ox-recurrence-editor-cron { display: flex; flex-direction: column; gap: 0.25rem; }
  .ox-recurrence-editor-cron-input { max-width: dt('oxrecurrenceeditor.cron.maxWidth'); }
  .ox-recurrence-editor-hint {
    margin: 0;
    font-size: dt('oxrecurrenceeditor.hint.fontSize');
    color: dt('oxrecurrenceeditor.hint.color');
  }
  .ox-recurrence-editor-hint-error { color: dt('oxrecurrenceeditor.hint.errorColor'); }
`;

const classes = {
  root: ({ instance }: { instance: { $disabled(): boolean } }) => ['ox-recurrence-editor p-component', { 'p-disabled': instance.$disabled() }],
  preset: 'ox-recurrence-editor-preset',
  grid: 'ox-recurrence-editor-grid',
  inline: 'ox-recurrence-editor-inline',
  label: 'ox-recurrence-editor-label',
  unit: 'ox-recurrence-editor-unit',
  interval: 'ox-recurrence-editor-interval',
  days: 'ox-recurrence-editor-days',
  end: 'ox-recurrence-editor-end',
  count: 'ox-recurrence-editor-count',
  until: 'ox-recurrence-editor-until',
  preview: 'ox-recurrence-editor-preview',
  summary: 'ox-recurrence-editor-summary',
  next: 'ox-recurrence-editor-next',
  cron: 'ox-recurrence-editor-cron',
  cronInput: 'ox-recurrence-editor-cron-input',
  hint: ({ error }: { error?: boolean }) => ['ox-recurrence-editor-hint', { 'ox-recurrence-editor-hint-error': error }],
};

@Injectable()
export class RecurrenceEditorStyle extends OxStyle {
  override name = 'oxrecurrenceeditor';
  override tokens = recurrenceEditorTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum RecurrenceEditorClasses {
  root = 'ox-recurrence-editor',
  preset = 'ox-recurrence-editor-preset',
  grid = 'ox-recurrence-editor-grid',
  inline = 'ox-recurrence-editor-inline',
  label = 'ox-recurrence-editor-label',
  unit = 'ox-recurrence-editor-unit',
  interval = 'ox-recurrence-editor-interval',
  days = 'ox-recurrence-editor-days',
  end = 'ox-recurrence-editor-end',
  count = 'ox-recurrence-editor-count',
  until = 'ox-recurrence-editor-until',
  preview = 'ox-recurrence-editor-preview',
  summary = 'ox-recurrence-editor-summary',
  next = 'ox-recurrence-editor-next',
  cron = 'ox-recurrence-editor-cron',
  cronInput = 'ox-recurrence-editor-cron-input',
  hint = 'ox-recurrence-editor-hint',
  hintError = 'ox-recurrence-editor-hint-error',
}
