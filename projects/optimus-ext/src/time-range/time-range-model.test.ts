import {
  absoluteRange,
  formatOffset,
  formatRange,
  isRelative,
  presetOf,
  presetRange,
  rangeFromParams,
  rangeToParams,
  resolveExpression,
  resolveRange,
  startOfDay,
  zonedInstant,
  zonedParts,
} from './time-range-model';

const AMS = 'Europe/Amsterdam';
/** 2026-10-10 09:42 in Amsterdam (CEST, UTC+2). */
const NOW = Date.UTC(2026, 9, 10, 7, 42);

describe('time-range model', () => {
  it('resolves relative expressions against now', () => {
    expect(resolveExpression('now', NOW, AMS)).toBe(NOW);
    expect(resolveExpression('now-15m', NOW, AMS)).toBe(NOW - 15 * 60_000);
    expect(resolveExpression('now-1h', NOW, AMS)).toBe(NOW - 3_600_000);
    expect(resolveExpression('now+30s', NOW, AMS)).toBe(NOW + 30_000);
    expect(resolveExpression('now-7d', NOW, AMS)).toBe(NOW - 7 * 86_400_000);
  });

  it('rounds /d to midnight in the range zone', () => {
    expect(resolveExpression('now/d', NOW, AMS)).toBe(Date.UTC(2026, 9, 9, 22, 0));
    expect(resolveExpression('now/d', NOW, 'UTC')).toBe(Date.UTC(2026, 9, 10));
    expect(resolveExpression('now-1d/d', NOW, AMS)).toBe(Date.UTC(2026, 9, 8, 22, 0));
  });

  it('reads ISO instants and rejects anything else', () => {
    expect(resolveExpression('2026-10-10T06:00:00.000Z', NOW, AMS)).toBe(Date.UTC(2026, 9, 10, 6));
    expect(resolveExpression('2026-10-10T08:00+02:00', NOW, AMS)).toBe(Date.UTC(2026, 9, 10, 6));
    for (const bad of ['', 'yesterday', 'now-1y', 'now-', '2026-10-10', 'now-1h/w']) {
      expect(resolveExpression(bad, NOW, AMS), bad).toBeNull();
    }
  });

  it('resolves a range only when from is before to', () => {
    expect(resolveRange(presetRange('1h', AMS), NOW)).toEqual({ from: NOW - 3_600_000, to: NOW });
    expect(resolveRange({ from: 'now', to: 'now-1h', timezone: AMS }, NOW)).toBeNull();
    expect(resolveRange({ from: 'nonsense', to: 'now', timezone: AMS }, NOW)).toBeNull();
  });

  it('knows presets and relative ranges', () => {
    expect(presetOf('now-6h', 'now')).toBe('6h');
    expect(presetOf('now/d', 'now')).toBe('today');
    expect(presetOf('now-2h', 'now')).toBeUndefined();
    expect(isRelative(presetRange('24h', AMS))).toBe(true);
    expect(isRelative(absoluteRange(NOW - 1000, NOW, AMS))).toBe(false);
  });

  it('converts wall clocks in a zone, across a DST change', () => {
    expect(zonedInstant('2026-10-10', '09:42', AMS)).toBe(NOW);
    expect(zonedParts(NOW, AMS)).toEqual({ date: '2026-10-10', time: '09:42' });
    // 25 October 2026: clocks go back from CEST (+2) to CET (+1).
    expect(zonedInstant('2026-10-26', '12:00', AMS)).toBe(Date.UTC(2026, 9, 26, 11));
    expect(startOfDay(Date.UTC(2026, 9, 26, 11), AMS)).toBe(Date.UTC(2026, 9, 25, 23));
    expect(zonedInstant('10-10-2026', '09:42', AMS)).toBeNull();
    expect(formatOffset(NOW, AMS)).toBe('+02:00');
    expect(formatOffset(NOW, 'UTC')).toBe('+00:00');
    expect(formatOffset(NOW, 'America/St_Johns')).toBe('-02:30');
  });

  it('formats a range on one day once, across days twice', () => {
    expect(formatRange(presetRange('1h', AMS), NOW, 'en-GB')).toBe('10 Oct 08:42 – 09:42');
    expect(formatRange(presetRange('24h', AMS), NOW, 'en-GB')).toBe('9 Oct 09:42 – 10 Oct 09:42');
    expect(formatRange({ from: 'now', to: 'now-1h', timezone: AMS }, NOW, 'en-GB')).toBe('');
  });

  it('round-trips through the URL and falls back on a bad link', () => {
    const fallback = presetRange('1h', AMS);
    const custom = absoluteRange(NOW - 7_200_000, NOW, AMS);
    expect(rangeFromParams(rangeToParams(presetRange('7d', AMS)), fallback, NOW)).toEqual(presetRange('7d', AMS));
    expect(rangeFromParams(rangeToParams(custom), fallback, NOW)).toEqual({ ...custom, preset: undefined });
    expect(rangeFromParams({ from: 'now-1h' }, fallback, NOW)).toBe(fallback);
    expect(rangeFromParams({ from: 'now', to: 'now-1h' }, fallback, NOW)).toBe(fallback);
    expect(rangeFromParams({ from: 'drop table', to: 'now' }, fallback, NOW)).toBe(fallback);
  });
});
