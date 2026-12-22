import { describe, expect, it } from 'vitest';
import { defaultRule, occurrences, parseCron, parseRRule, toCron, toRRule, type RecurrenceRule } from './recurrence';

const rule = (partial: Partial<RecurrenceRule>): RecurrenceRule => ({ ...defaultRule('daily'), ...partial });

describe('occurrences', () => {
  it('counts every n days, the start first', () => {
    expect(occurrences(rule({ interval: 3 }), '2026-10-01', 3)).toEqual(['2026-10-01', '2026-10-04', '2026-10-07']);
  });

  it('walks the chosen weekdays and skips days before the start', () => {
    const weekly = rule({ freq: 'weekly', weekdays: [0, 2] });
    // 2026-10-07 is a Wednesday: the Monday of that week is before the start.
    expect(occurrences(weekly, '2026-10-07', 3)).toEqual(['2026-10-07', '2026-10-12', '2026-10-14']);
  });

  it('keeps every other week apart', () => {
    expect(occurrences(rule({ freq: 'weekly', interval: 2 }), '2026-10-05', 3)).toEqual(['2026-10-05', '2026-10-19', '2026-11-02']);
  });

  it('clamps a month end without drifting', () => {
    expect(occurrences(rule({ freq: 'monthly' }), '2026-01-31', 4)).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
  });

  it('stops after a count or an until day', () => {
    expect(occurrences(rule({ end: { kind: 'count', count: 2 } }), '2026-10-01', 10)).toHaveLength(2);
    expect(occurrences(rule({ end: { kind: 'until', until: '2026-10-03' } }), '2026-10-01', 10)).toEqual(['2026-10-01', '2026-10-02', '2026-10-03']);
  });

  it('counts occurrences before `from` towards the count', () => {
    expect(occurrences(rule({ end: { kind: 'count', count: 3 } }), '2026-10-01', 10, '2026-10-03')).toEqual(['2026-10-03']);
  });
});

describe('RRULE', () => {
  it('round-trips', () => {
    const source = rule({ freq: 'weekly', interval: 2, weekdays: [0, 2], end: { kind: 'until', until: '2026-12-31' } });
    expect(toRRule(source)).toBe('FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE;UNTIL=20261231');
    expect(parseRRule(toRRule(source))).toEqual(source);
  });

  it('refuses what the model cannot say', () => {
    expect(parseRRule('FREQ=MONTHLY;BYSETPOS=-1')).toBeNull();
  });
});

describe('cron', () => {
  it('writes open-ended rules and reads them back', () => {
    expect(toCron(rule({ freq: 'weekly', weekdays: [0, 1, 2, 3, 4] }), '09:30', '2026-10-05')).toBe('30 9 * * 1,2,3,4,5');
    expect(parseCron('30 9 * * 1-5')).toEqual({ rule: { ...defaultRule('weekly'), weekdays: [0, 1, 2, 3, 4] }, time: '09:30' });
    expect(parseCron('0 8 15 * *')?.rule.freq).toBe('monthly');
    expect(parseCron('*/5 * * * *')).toBeNull();
  });

  it('has none for a rule cron cannot count', () => {
    expect(toCron(rule({ interval: 2 }), '09:00', '2026-10-05')).toBeNull();
    expect(toCron(rule({ end: { kind: 'count', count: 3 } }), '09:00', '2026-10-05')).toBeNull();
  });
});
