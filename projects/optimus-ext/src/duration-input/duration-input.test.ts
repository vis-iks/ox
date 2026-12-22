import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Optimus } from '@openng/optimus-ui/config';
import { formatDuration, parseDuration } from './duration';
import { DURATION_INPUT_TRANSLATION_KEYS, OxDurationInput } from './duration-input';

@Component({
  imports: [OxDurationInput, FormsModule],
  template: `<ox-duration-input [(ngModel)]="seconds" ariaLabel="Within" [format]="format()" [disabled]="off()" />`,
})
class ModelHost {
  seconds: number | null = 5400;
  readonly format = signal<'short' | 'long'>('short');
  readonly off = signal(false);
}

@Component({
  imports: [OxDurationInput, ReactiveFormsModule],
  template: `<ox-duration-input [formControl]="control" locale="nl" format="long" />`,
})
class FormHost {
  readonly control = new FormControl<number | null>(120);
}

async function stable(fixture: { whenStable(): Promise<unknown>; detectChanges(): void }): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

function box(host: HTMLElement): HTMLInputElement {
  return host.querySelector('input') as HTMLInputElement;
}

function type(input: HTMLInputElement, text: string): void {
  input.value = text;
  input.dispatchEvent(new Event('input'));
}

describe('duration helpers', () => {
  it('reads words, clock times and bare seconds', () => {
    expect(parseDuration('1h 30m')).toBe(5400);
    expect(parseDuration('2 days')).toBe(172_800);
    expect(parseDuration('1:30')).toBe(5400);
    expect(parseDuration(':45')).toBe(45);
    expect(parseDuration('90')).toBe(90);
    expect(parseDuration('2 uur 5 minuten')).toBe(7500);
    expect(parseDuration('')).toBeNull();
    expect(parseDuration('soon')).toBeUndefined();
  });

  it('writes a length back short or long, and 0 as 0s', () => {
    expect(formatDuration(5400, 'short', 'en')).toBe('1h 30m');
    expect(formatDuration(5400, 'long', 'en')).toBe('1 hour, 30 minutes');
    expect(formatDuration(0, 'short', 'en')).toBe('0s');
    expect(formatDuration(null)).toBe('');
  });
});

describe('OxDurationInput', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('writes the model into the box and names it', async () => {
    const fixture = TestBed.createComponent(ModelHost);
    await stable(fixture);
    const input = box(fixture.nativeElement);
    expect(input.value).toBe('1h 30m');
    expect(input.getAttribute('aria-label')).toBe('Within');
  });

  it('saves what was typed on blur and on Enter, written back in full', async () => {
    const fixture = TestBed.createComponent(ModelHost);
    await stable(fixture);
    const input = box(fixture.nativeElement);
    type(input, '2h');
    input.dispatchEvent(new Event('blur'));
    await stable(fixture);
    expect(fixture.componentInstance.seconds).toBe(7200);
    expect(input.value).toBe('2h');
    type(input, '90 min');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await stable(fixture);
    expect(fixture.componentInstance.seconds).toBe(5400);
    expect(input.value).toBe('1h 30m');
  });

  it('keeps text it cannot read open with a message, and Escape puts the saved value back', async () => {
    const fixture = TestBed.createComponent(ModelHost);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    const input = box(host);
    type(input, 'soon');
    input.dispatchEvent(new Event('blur'));
    await stable(fixture);
    expect(fixture.componentInstance.seconds).toBe(5400);
    expect(input.value).toBe('soon');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('not a length of time');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await stable(fixture);
    expect(input.value).toBe('1h 30m');
    expect(host.querySelector('[role="alert"]')).toBeNull();
  });

  it('empties to null', async () => {
    const fixture = TestBed.createComponent(ModelHost);
    await stable(fixture);
    const input = box(fixture.nativeElement);
    type(input, '');
    input.dispatchEvent(new Event('blur'));
    await stable(fixture);
    expect(fixture.componentInstance.seconds).toBeNull();
  });

  it('is a reactive-forms control: value in, value out, in the given language', async () => {
    const fixture = TestBed.createComponent(FormHost);
    await stable(fixture);
    const input = box(fixture.nativeElement);
    expect(input.value).toBe('2 minuten');
    type(input, '1:00');
    input.dispatchEvent(new Event('blur'));
    await stable(fixture);
    expect(fixture.componentInstance.control.value).toBe(3600);
    expect(fixture.componentInstance.control.touched).toBe(true);
    fixture.componentInstance.control.setValue(30);
    await stable(fixture);
    expect(input.value).toBe('30 seconden');
    fixture.componentInstance.control.disable();
    await stable(fixture);
    expect(input.disabled).toBe(true);
  });

  it('shows its message from the Optimus translation', async () => {
    TestBed.inject(Optimus).setTranslation({ [DURATION_INPUT_TRANSLATION_KEYS.invalid]: 'Geen tijdsduur' } as never);
    const fixture = TestBed.createComponent(ModelHost);
    await stable(fixture);
    const input = box(fixture.nativeElement);
    type(input, 'soon');
    input.dispatchEvent(new Event('blur'));
    await stable(fixture);
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent).toContain('Geen tijdsduur');
  });
});
