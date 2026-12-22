import { describe, expect, it } from 'vitest';
import { inAllDayRow, isLocalDate, minutesBetween, overlapsDay, shiftDate, viewRange } from './scheduler-dates';

describe('minutesBetween', () => {
  it('counts across midnight', () => {
    expect(minutesBetween('2026-10-01T22:00', '2026-10-02T07:30')).toBe(570);
  });
});

describe('inAllDayRow', () => {
  it('keeps a night in the day columns and a day or longer in the all-day row', () => {
    expect(inAllDayRow({ allDay: false, start: '2026-10-01T22:00', end: '2026-10-02T07:30' })).toBe(false);
    expect(inAllDayRow({ allDay: false, start: '2026-10-01T09:00', end: '2026-10-02T09:00' })).toBe(true);
    expect(inAllDayRow({ allDay: true, start: '2026-10-01T00:00', end: '2026-10-02T00:00' })).toBe(true);
  });
});

describe('view ranges', () => {
  it('shows the weeks a month touches, a work week, and a calendar year', () => {
    expect(viewRange('month', '2026-10-15')).toEqual({ from: '2026-09-28', to: '2026-11-09' });
    expect(viewRange('workweek', '2026-10-15')).toEqual({ from: '2026-10-12', to: '2026-10-17' });
    expect(viewRange('year', '2026-10-15')).toEqual({ from: '2026-01-01', to: '2027-01-01' });
    expect(viewRange('timeline', '2026-10-15', 'week').to).toBe('2026-10-19');
  });

  it('steps by the view and clamps months', () => {
    expect(shiftDate('week', '2026-10-15', -1)).toBe('2026-10-08');
    expect(shiftDate('month', '2026-01-31', 1)).toBe('2026-02-28');
    expect(shiftDate('year', '2026-10-15', 1)).toBe('2027-10-15');
  });
});

describe('overlaps and validation', () => {
  it('knows a real day and which days an event touches', () => {
    expect(isLocalDate('2026-02-30')).toBe(false);
    expect(isLocalDate('2026-02-28')).toBe(true);
    expect(overlapsDay('2026-10-01T22:00', '2026-10-02T07:00', '2026-10-02')).toBe(true);
    expect(overlapsDay('2026-10-01T22:00', '2026-10-02T00:00', '2026-10-02')).toBe(false);
  });
});
