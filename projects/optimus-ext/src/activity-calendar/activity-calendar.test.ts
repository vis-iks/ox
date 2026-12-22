import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { ACTIVITY_CALENDAR_TRANSLATION_KEYS, OxActivityCalendar } from './activity-calendar';
import { monthGrid, monthOf, shiftDay, shiftMonth } from './activity-calendar-model';

function render(inputs: Record<string, unknown>) {
  TestBed.resetTestingModule();
  const fixture = TestBed.createComponent(OxActivityCalendar);
  fixture.componentRef.setInput('locale', 'en');
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  const cells = () => Array.from(host.querySelectorAll<HTMLElement>('.ox-activity-calendar-cell'));
  return { fixture, host, cells, buttons: Array.from(host.querySelectorAll('button')) };
}

describe('activity calendar model', () => {
  it('shifts days and months across their ends', () => {
    expect(shiftDay('2026-10-31', 1)).toBe('2026-11-01');
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(monthOf('2026-10-23')).toBe('2026-10');
  });

  it('lays a month out in full weeks', () => {
    const weeks = monthGrid('2026-10');
    expect(weeks).toHaveLength(5);
    expect(weeks[0].map((cell) => cell.date)).toEqual([0, 0, 0, 1, 2, 3, 4]);
    expect(monthGrid('2026-10', 0)[0].filter((cell) => !cell.day)).toHaveLength(4);
  });
});

describe('OxActivityCalendar', () => {
  const base = { today: '2026-10-23', days: ['2026-10-20', '2026-10-21', '2026-10-23'], special: ['2026-10-22'] };

  it('titles the month and marks, rings, outlines and mutes days', () => {
    const { host, cells } = render(base);
    expect(host.querySelector('.ox-activity-calendar-title')?.textContent).toBe('October 2026');
    const byDate = (n: number) => cells().find((c) => c.querySelector('.ox-activity-calendar-date')?.textContent === String(n))!;
    expect(byDate(20).classList).toContain('ox-activity-calendar-marked');
    expect(byDate(22).classList).toContain('ox-activity-calendar-special');
    expect(byDate(23).classList).toContain('ox-activity-calendar-today');
    expect(byDate(25).classList).toContain('ox-activity-calendar-future');
  });

  it('joins a run of marked and special days within the week', () => {
    const { cells } = render(base);
    const byDate = (n: number) => cells().find((c) => c.querySelector('.ox-activity-calendar-date')?.textContent === String(n))!;
    expect(byDate(20).classList).toContain('ox-activity-calendar-join-next');
    expect(byDate(20).classList).not.toContain('ox-activity-calendar-join-previous');
    expect(byDate(22).classList).toContain('ox-activity-calendar-join-previous');
    expect(byDate(22).classList).toContain('ox-activity-calendar-join-next');
  });

  it('speaks each day, with the value and the caller labels', () => {
    const { fixture, cells } = render({ ...base, values: { '2026-10-20': '30 XP' } });
    const spoken = () => cells().map((c) => c.querySelector('.ox-activity-calendar-hidden')?.textContent ?? '');
    expect(spoken()).toContain('Tuesday, October 20: marked, 30 XP');
    expect(spoken()).toContain('Wednesday, October 21: marked');
    expect(spoken()).toContain('Thursday, October 22: special day');
    fixture.componentRef.setInput('labels', { special: '{date}: streak freeze' });
    fixture.detectChanges();
    expect(spoken()).toContain('Thursday, October 22: streak freeze');
  });

  it('goes back a month, never past today or min, and reports the month', () => {
    const { fixture, host, buttons } = render({ ...base, min: '2026-09' });
    expect(buttons[1].disabled).toBe(true);
    buttons[0].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.month()).toBe('2026-09');
    expect(host.querySelector('.ox-activity-calendar-title')?.textContent).toBe('September 2026');
    expect(buttons[0].disabled).toBe(true);
    buttons[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.month()).toBeNull();
  });

  it('reads the button names from the translation', () => {
    const { fixture, buttons } = render(base);
    expect(buttons[0].getAttribute('aria-label')).toBe('Previous month');
    const optimus = TestBed.inject(Optimus);
    optimus.setTranslation({ aria: { [ACTIVITY_CALENDAR_TRANSLATION_KEYS.previous]: 'Vorige maand' } } as never);
    fixture.detectChanges();
    expect(buttons[0].getAttribute('aria-label')).toBe('Vorige maand');
  });
});
