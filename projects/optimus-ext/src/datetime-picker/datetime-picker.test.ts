import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { OxDatetimePicker } from './datetime-picker';
import { clampDateTime, dayBlocked, hourOptions, isLocalDateTime, listTarget, minuteOptions, parseDateTime, withinBounds } from './datetime-picker-model';

describe('datetime picker model', () => {
  it('keeps only a real day with a 24-hour time', () => {
    expect(parseDateTime('2026-10-27T14:30')).toBe('2026-10-27T14:30');
    expect(parseDateTime('2026-02-30T10:00')).toBeNull();
    expect(parseDateTime('2026-10-27T24:00')).toBeNull();
    expect(parseDateTime('2026-10-27 14:30')).toBeNull();
    expect(isLocalDateTime(null)).toBe(false);
  });

  it('has inclusive bounds that clamp both ways', () => {
    const min = '2026-10-27T09:00';
    const max = '2026-10-28T17:00';
    expect(withinBounds(min, min, max)).toBe(true);
    expect(withinBounds('2026-10-28T17:01', min, max)).toBe(false);
    expect(clampDateTime('2026-10-01T00:00', min, max)).toBe(min);
    expect(clampDateTime('2026-11-01T00:00', min, max)).toBe(max);
    expect(clampDateTime('2026-10-27T12:00', null, null)).toBe('2026-10-27T12:00');
    expect([dayBlocked('2026-10-26', min, max), dayBlocked('2026-10-27', min, max), dayBlocked('2026-10-29', min, max)]).toEqual([true, false, true]);
  });

  it('greys out hours and minutes with no allowed moment, and keeps an odd minute', () => {
    const hours = hourOptions('2026-10-27T10:30', '2026-10-01', '2026-10-27T09:00', '2026-10-27T17:00');
    expect(hours.filter((hour) => hour.blocked).map((hour) => hour.value)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 18, 19, 20, 21, 22, 23]);
    expect(hours.find((hour) => hour.on)?.value).toBe(10);
    const minutes = minuteOptions('2026-10-27T17:00', '2026-10-01', null, '2026-10-27T17:20', 15);
    expect(minutes.map((minute) => [minute.value, minute.blocked])).toEqual([[0, false], [15, false], [30, true], [45, true]]);
    expect(minuteOptions('2026-10-27T10:07', '2026-10-01', null, null, 15).map((minute) => minute.value)).toEqual([0, 7, 15, 30, 45]);
  });

  it('walks a list to the nearest allowed neighbour', () => {
    const hours = hourOptions('2026-10-27T10:00', '2026-10-01', '2026-10-27T09:00', '2026-10-27T11:59');
    expect(['ArrowDown', 'ArrowUp', 'Home', 'End', 'x'].map((key) => listTarget(hours, 10, key))).toEqual([11, 9, 9, 11, undefined]);
  });
});

@Component({
  imports: [OxDatetimePicker, FormsModule],
  template: `<ox-datetime-picker [(ngModel)]="value" [min]="min()" [max]="max()" ariaLabel="Start" inputId="start" [minuteStep]="15" (onChange)="events.push($event.value)" />`,
})
class ModelHost {
  value: string | null = '2026-10-27T14:30';
  readonly min = signal<string | null>(null);
  readonly max = signal<string | null>(null);
  readonly events: (string | null)[] = [];
}

@Component({
  imports: [OxDatetimePicker, ReactiveFormsModule],
  template: `<ox-datetime-picker [formControl]="control" />`,
})
class FormHost {
  readonly control = new FormControl<string | null>(null);
}

describe('OxDatetimePicker', () => {
  const setup = async (configure?: (host: ModelHost) => void) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(ModelHost);
    configure?.(fixture.componentInstance);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const trigger = root.querySelector<HTMLButtonElement>('button.ox-datetime-picker-trigger')!;
    const open = async () => {
      trigger.click();
      fixture.detectChanges();
      await fixture.whenStable();
    };
    const panel = () => document.body.querySelector<HTMLElement>('.ox-datetime-picker-panel')!;
    const day = (date: string) => panel().querySelector<HTMLElement>(`[data-day="${date}"]`)!;
    const hour = (n: number) => panel().querySelector<HTMLElement>(`[data-h="${n}"]`)!;
    const minute = (n: number) => panel().querySelector<HTMLElement>(`[data-m="${n}"]`)!;
    return { fixture, host: fixture.componentInstance, root, trigger, open, panel, day, hour, minute };
  };

  afterEach(() => document.body.querySelectorAll('.p-popover').forEach((element) => element.remove()));

  it('shows the value in words on a named button, and a placeholder when empty', async () => {
    const { root, trigger } = await setup();
    expect(trigger.textContent).toContain('Tue, Oct 27, 2026, 14:30');
    expect(trigger.getAttribute('aria-label')).toBe('Start: Tue, Oct 27, 2026, 14:30');
    expect(trigger.id).toBe('start');
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(root.querySelector('ox-datetime-picker')!.hasAttribute('id')).toBe(false);
    const empty = await setup((h) => (h.value = null));
    expect(empty.trigger.textContent).toContain('Pick a date and time');
    expect(empty.trigger.getAttribute('aria-label')).toBe('Start');
  });

  it('opens a calendar on the value and 24-hour lists, with the one tab stop on the value', async () => {
    const { open, panel, day, hour, minute } = await setup();
    await open();
    expect(panel().querySelector('.ox-mini-month-title')!.textContent).toBe('October 2026');
    expect(day('2026-10-27').getAttribute('aria-current')).toBe('date');
    expect(day('2026-10-27').tabIndex).toBe(0);
    expect(panel().querySelectorAll('[data-h]')).toHaveLength(24);
    expect(hour(14).getAttribute('aria-selected')).toBe('true');
    expect(minute(30).getAttribute('aria-selected')).toBe('true');
    expect(panel().querySelectorAll('[data-m]')).toHaveLength(4);
    expect(document.activeElement).toBe(day('2026-10-27'));
    const list = hour(14).parentElement!.getBoundingClientRect();
    const chosen = hour(14).getBoundingClientRect();
    expect(chosen.top >= list.top && chosen.bottom <= list.bottom).toBe(true);
  });

  it('writes a picked day, hour and minute back, keeping the rest of the time', async () => {
    const { fixture, host, open, day, hour, minute } = await setup();
    await open();
    day('2026-10-29').click();
    fixture.detectChanges();
    expect(host.value).toBe('2026-10-29T14:30');
    hour(8).click();
    fixture.detectChanges();
    expect(host.value).toBe('2026-10-29T08:30');
    minute(45).click();
    fixture.detectChanges();
    expect(host.value).toBe('2026-10-29T08:45');
    expect(host.events).toEqual(['2026-10-29T14:30', '2026-10-29T08:30', '2026-10-29T08:45']);
  });

  it('gives the first pick of an empty field the default time', async () => {
    const { fixture, host, open, day } = await setup((h) => (h.value = null));
    await open();
    const date = [...document.body.querySelectorAll<HTMLElement>('[data-day]')].find((element) => element.tabIndex === 0)!.dataset['day']!;
    day(date).click();
    fixture.detectChanges();
    expect(host.value).toBe(`${date}T09:00`);
  });

  it('refuses days and times outside min and max', async () => {
    const { fixture, host, open, day, hour } = await setup((h) => {
      h.min.set('2026-10-27T09:00');
      h.max.set('2026-10-28T17:00');
    });
    await open();
    expect(day('2026-10-26').getAttribute('aria-disabled')).toBe('true');
    day('2026-10-26').click();
    fixture.detectChanges();
    expect(host.value).toBe('2026-10-27T14:30');
    day('2026-10-28').click();
    fixture.detectChanges();
    expect(host.value).toBe('2026-10-28T14:30');
    expect(hour(18).getAttribute('aria-disabled')).toBe('true');
    hour(18).click();
    fixture.detectChanges();
    expect(host.value).toBe('2026-10-28T14:30');
    hour(17).click();
    fixture.detectChanges();
    expect(host.value).toBe('2026-10-28T17:00');
  });

  it('picks the neighbour with the keys of a list, and moves focus with it', async () => {
    const { fixture, host, open, hour } = await setup();
    await open();
    hour(14).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.value).toBe('2026-10-27T15:30');
    expect(document.activeElement).toBe(hour(15));
  });

  it('clears and closes, and says the value is gone', async () => {
    const { fixture, host, open, trigger } = await setup();
    await open();
    [...document.body.querySelectorAll<HTMLButtonElement>('.ox-datetime-picker-foot button')].find((button) => button.textContent!.includes('Clear'))!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.value).toBeNull();
    expect(host.events).toEqual([null]);
    expect(trigger.textContent).toContain('Pick a date and time');
  });

  it('is a reactive form control that disables with it and drops what is not a date-time', async () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(FormHost);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button')!;
    fixture.componentInstance.control.setValue('2026-10-27T14:30');
    await fixture.whenStable();
    expect(button.textContent).toContain('Oct 27');
    fixture.componentInstance.control.setValue('nonsense');
    await fixture.whenStable();
    expect(button.textContent).toContain('Pick a date and time');
    fixture.componentInstance.control.disable();
    await fixture.whenStable();
    expect(button.disabled).toBe(true);
  });
});
