import { describe, expect, it } from 'vitest';
import { clockHour, clockTime, hueOf, iconOf, longDay, timeSpan } from './scheduler-format';

describe('scheduler formatting', () => {
  it('says days in the locale without a time zone moving them', () => {
    expect(longDay('2026-10-12', 'en')).toBe('Monday, October 12, 2026');
    expect(longDay('2026-10-12', 'nl')).toContain('maandag');
  });

  it('writes clocks on 24 or 12 hours', () => {
    expect(timeSpan('2026-10-12T09:00', '2026-10-12T09:30', 'en', false)).toBe('09:00–09:30');
    expect(clockTime('13:05', 'en', true).replace(/\s/g, ' ')).toBe('1:05 PM');
    expect(clockHour(9, 'en', false)).toBe('09:00');
  });

  it('resolves an icon and a colour from the calendar', () => {
    const calendars = [{ id: 'work', hue: 'blue', icon: 'pi pi-briefcase' }];
    expect(iconOf(calendars, { icon: null, calendarId: 'work' })).toBe('pi pi-briefcase');
    expect(iconOf(calendars, { icon: 'x', calendarId: 'work' })).toBe('x');
    expect(iconOf(calendars, { icon: null, calendarId: 'none' }, 'event')).toBe('event');
    expect(hueOf(calendars, 'work')).toBe('var(--p-blue-500)');
    expect(hueOf(calendars, 'none')).toBe('var(--p-primary-color)');
  });
});
