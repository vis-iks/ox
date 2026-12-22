import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { OxRecurrenceEditor, type RecurrenceRule } from 'optimus-ext/recurrence-editor';

/**
 * Basic
 * A form control whose value is a repeat rule, or `null` for no repeat. The sentence and the next dates are counted from `start`.
 */
@Component({
  selector: 'ox-demo-recurrence-editor-basic',
  imports: [OxRecurrenceEditor, FormsModule],
  template: `<ox-recurrence-editor [(ngModel)]="rule" start="2026-10-12" />`,
})
export class RecurrenceEditorBasicDemo {
  readonly rule = signal<RecurrenceRule | null>({ freq: 'weekly', interval: 1, weekdays: [0, 2], end: { kind: 'never' } });
}

/**
 * Cron
 * `showCron` adds a cron field that reads and writes the same rule at `time`: for a schedule rather than a calendar event.
 */
@Component({
  selector: 'ox-demo-recurrence-editor-cron',
  imports: [OxRecurrenceEditor, FormsModule],
  template: `<ox-recurrence-editor [(ngModel)]="rule" start="2026-10-12" time="02:30" showCron [previewCount]="3" />`,
})
export class RecurrenceEditorCronDemo {
  readonly rule = signal<RecurrenceRule | null>({ freq: 'daily', interval: 1, weekdays: [], end: { kind: 'never' } });
}
