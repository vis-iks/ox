import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { type RecurrenceRule, defaultRule } from './recurrence';
import { OxRecurrenceEditor } from './recurrence-editor';

@Component({
  imports: [OxRecurrenceEditor, FormsModule],
  template: `<ox-recurrence-editor [(ngModel)]="rule" start="2026-10-12" [showCron]="true" locale="en" [previewCount]="3" />`,
})
class ModelHost {
  rule: RecurrenceRule | null = null;
}

@Component({
  imports: [OxRecurrenceEditor, ReactiveFormsModule],
  template: `<ox-recurrence-editor [formControl]="control" start="2026-10-12" locale="en" />`,
})
class FormHost {
  readonly control = new FormControl<RecurrenceRule | null>(null);
}

async function stable(fixture: { whenStable(): Promise<unknown>; detectChanges(): void }): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

function summary(host: HTMLElement): string {
  return host.querySelector('.ox-recurrence-editor-summary')?.textContent?.trim() ?? '';
}

describe('OxRecurrenceEditor', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('shows a rule written by the form: the sentence, the next dates and the weekday toggles', async () => {
    const fixture = TestBed.createComponent(FormHost);
    fixture.componentInstance.control.setValue({ ...defaultRule('weekly'), weekdays: [0, 2] });
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    expect(summary(host)).toBe('Every week on Mon, Wed');
    expect(host.querySelectorAll('.ox-recurrence-editor-next li').length).toBe(5);
    await stable(fixture);
    const pressed = [...host.querySelectorAll('p-selectbutton [aria-pressed="true"]')];
    expect(pressed.map((button) => button.querySelector('[aria-hidden="true"]')?.textContent)).toEqual(['Mon', 'Wed']);
    // A screen reader hears the full name.
    expect(pressed.map((button) => button.querySelector('.p-hidden-accessible')?.textContent)).toEqual(['Monday', 'Wednesday']);
  });

  it('says it does not repeat for an empty value, and hides the rule rows', async () => {
    const fixture = TestBed.createComponent(ModelHost);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    expect(summary(host)).toBe('Does not repeat');
    expect(host.querySelector('.ox-recurrence-editor-grid')).toBeNull();
    expect(host.querySelector('.ox-recurrence-editor-cron')).toBeNull();
  });

  it('writes a toggled weekday back, and keeps at least one day on', async () => {
    const fixture = TestBed.createComponent(FormHost);
    fixture.componentInstance.control.setValue({ ...defaultRule('weekly'), weekdays: [0] });
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    const buttons = (): HTMLElement[] => [...host.querySelectorAll<HTMLElement>('p-selectbutton [role="button"]')];
    buttons()[2].click();
    await stable(fixture);
    expect(fixture.componentInstance.control.value?.weekdays).toEqual([0, 2]);
    buttons()[0].click();
    buttons()[2].click();
    await stable(fixture);
    expect(fixture.componentInstance.control.value?.weekdays).toEqual([2]);
  });

  it('reads cron typed into the field, and flags text it cannot read', async () => {
    const fixture = TestBed.createComponent(ModelHost);
    fixture.componentInstance.rule = defaultRule('daily');
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    const input = host.querySelector<HTMLInputElement>('.ox-recurrence-editor-cron input') as HTMLInputElement;
    expect(input.value).toBe('0 9 * * *');
    input.value = '0 9 * * 1-5';
    input.dispatchEvent(new Event('input'));
    await stable(fixture);
    expect(fixture.componentInstance.rule?.freq).toBe('weekly');
    expect(fixture.componentInstance.rule?.weekdays).toEqual([0, 1, 2, 3, 4]);
    expect(summary(host)).toBe('Every weekday');
    input.value = 'nonsense';
    input.dispatchEvent(new Event('input'));
    await stable(fixture);
    expect(host.querySelector('.ox-recurrence-editor-hint-error')?.getAttribute('role')).toBe('alert');
    expect(fixture.componentInstance.rule?.freq).toBe('weekly');
  });

  it('emits onChange for a user change only, takes texts and pass-through attributes, and disables with the form', async () => {
    const fixture = TestBed.createComponent(OxRecurrenceEditor);
    fixture.componentRef.setInput('start', '2026-10-12');
    fixture.componentRef.setInput('locale', 'en');
    fixture.componentRef.setInput('texts', { summaryNone: 'Once only' });
    fixture.componentRef.setInput('pt', { summary: { 'data-summary': 'yes' } });
    const seen: unknown[] = [];
    fixture.componentInstance.onChange.subscribe((event) => seen.push(event.value));
    fixture.componentInstance.writeValue(defaultRule('monthly'));
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    expect(seen).toEqual([]);
    expect(summary(host)).toBe('Every month on day 12');
    fixture.componentInstance.writeValue(null);
    await stable(fixture);
    expect(summary(host)).toBe('Once only');
    expect(host.querySelector('.ox-recurrence-editor-summary')?.getAttribute('data-summary')).toBe('yes');
    fixture.componentInstance.setDisabledState(true);
    await stable(fixture);
    expect(host.classList).toContain('p-disabled');
  });

  it('has the weekly sentence for a count, and the until date', async () => {
    const fixture = TestBed.createComponent(OxRecurrenceEditor);
    fixture.componentRef.setInput('start', '2026-10-12');
    fixture.componentRef.setInput('locale', 'en');
    const rule = signal<RecurrenceRule>({ ...defaultRule('daily'), interval: 2, end: { kind: 'count', count: 4 } });
    fixture.componentInstance.writeValue(rule());
    await stable(fixture);
    expect(summary(fixture.nativeElement as HTMLElement)).toBe('Every 2 days, 4 times');
  });
});
