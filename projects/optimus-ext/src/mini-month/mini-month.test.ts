import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { SchedulerDayClick } from 'optimus-ext/scheduler';
import { OxMiniMonth } from './mini-month';
import { miniMonthDays, miniMonthKeyTarget } from './mini-month-model';

describe('mini month model', () => {
  it('bands a week, with rounded ends, and not a month or a day', () => {
    const band = (from: string, to: string): string[] =>
      miniMonthDays('2026-10-01', { date: '2026-10-14', today: '2026-10-14', range: { from, to } }).filter((day) => day.band).map((day) => `${day.number}${day.bandStart ? '(' : ''}${day.bandEnd ? ')' : ''}`);
    expect(band('2026-10-12', '2026-10-17')).toEqual(['12(', '13', '14', '15', '16)']);
    expect(band('2026-10-17', '2026-10-20')).toEqual(['17(', '18)', '19()']);
    expect(band('2026-10-12', '2026-10-13')).toEqual([]);
    expect(band('2026-10-01', '2026-11-01')).toEqual([]);
  });

  it('walks by key', () => {
    expect(['ArrowLeft', 'ArrowDown', 'Home', 'End', 'x'].map((key) => miniMonthKeyTarget('2026-10-14', key))).toEqual(['2026-10-13', '2026-10-21', '2026-10-12', '2026-10-18', null]);
  });
});

@Component({
  imports: [OxMiniMonth],
  template: `<ox-mini-month [date]="date()" today="2026-10-14" [marked]="marked" [dayHref]="href()" [disabledDay]="disabled()" (onDayClick)="clicks.push($event)" />`,
})
class Host {
  readonly date = signal<string | null>('2026-10-31');
  readonly disabled = signal<(day: string) => boolean>(() => false);
  readonly marked: ReadonlySet<string> = new Set(['2026-10-15']);
  readonly href = signal<(day: string) => string | null>(() => null);
  readonly clicks: SchedulerDayClick[] = [];
}

describe('OxMiniMonth', () => {
  const setup = async () => {
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const day = (date: string): HTMLElement => root.querySelector<HTMLElement>(`[data-day="${date}"]`)!;
    return { fixture, root, day, title: () => root.querySelector('.ox-mini-month-title')?.textContent };
  };

  it('draws six weeks of buttons, says what is marked and reports a click', async () => {
    const { fixture, root, day } = await setup();
    expect(root.querySelectorAll('[data-day]')).toHaveLength(42);
    expect(day('2026-10-15').tagName).toBe('BUTTON');
    expect(day('2026-10-15').getAttribute('aria-label')).toMatch(/has events$/);
    expect(day('2026-10-31').getAttribute('aria-current')).toBe('date');
    day('2026-10-15').click();
    expect(fixture.componentInstance.clicks.map((click) => [click.date, click.href])).toEqual([['2026-10-15', null]]);
  });

  it('makes the days links when they have an address', async () => {
    const { fixture, day } = await setup();
    fixture.componentInstance.href.set((date) => `#${date}`);
    await fixture.whenStable();
    expect(day('2026-10-15').getAttribute('href')).toBe('#2026-10-15');
  });

  it('dims days that cannot be picked, says so, and reports no click on them', async () => {
    const { fixture, day } = await setup();
    fixture.componentInstance.disabled.set((date) => date < '2026-10-10');
    await fixture.whenStable();
    expect(day('2026-10-09').getAttribute('aria-disabled')).toBe('true');
    expect(day('2026-10-09').classList).toContain('ox-mini-month-day-disabled');
    expect(day('2026-10-10').hasAttribute('aria-disabled')).toBe(false);
    day('2026-10-09').click();
    expect(fixture.componentInstance.clicks).toEqual([]);
    day('2026-10-10').click();
    expect(fixture.componentInstance.clicks.map((click) => click.date)).toEqual(['2026-10-10']);
  });

  it('selects nothing without a date, and follows today instead', async () => {
    const { fixture, root, day, title } = await setup();
    fixture.componentInstance.date.set(null);
    await fixture.whenStable();
    expect(root.querySelector('[aria-current="date"]')).toBeNull();
    expect(title()).toBe('October 2026');
    expect(day('2026-10-14').getAttribute('tabindex')).toBe('0');
  });

  it('browses without moving the date, and follows the date again', async () => {
    const { fixture, root, title } = await setup();
    root.querySelector<HTMLElement>('[aria-label="Next month"]')!.click();
    await fixture.whenStable();
    expect(title()).toBe('November 2026');
    fixture.componentInstance.date.set('2026-12-24');
    await fixture.whenStable();
    expect(title()).toBe('December 2026');
  });

  it('has one tab stop, and the arrow keys walk into the next month', async () => {
    const { fixture, root, day, title } = await setup();
    expect([...root.querySelectorAll('[data-day][tabindex="0"]')].map((element) => element.getAttribute('data-day'))).toEqual(['2026-10-31']);
    day('2026-10-31').focus();
    day('2026-10-31').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect(title()).toBe('November 2026');
    expect(document.activeElement?.getAttribute('data-day')).toBe('2026-11-01');
  });
});
