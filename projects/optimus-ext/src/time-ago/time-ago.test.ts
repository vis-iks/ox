import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OxTimeAgo } from './time-ago';
import { type TimeAgoOptions, timeAgo } from './time-ago-model';

const NOW = new Date(2026, 9, 14, 12, 0);
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** What it says of so long ago; a negative time is still to come. */
const say = (ago: number, options: TimeAgoOptions = {}, now = NOW): string => timeAgo(now.getTime() - ago, now.getTime(), { locale: 'en', ...options });

describe('timeAgo', () => {
  it('takes the largest unit that fits', () => {
    expect([20_000, 50_000, 5 * MINUTE, 59.7 * MINUTE, 3 * HOUR, 5 * DAY, 15 * DAY, 80 * DAY, 400 * DAY].map((ago) => say(ago))).toEqual([
      'just now', '1 minute ago', '5 minutes ago', '1 hour ago', '3 hours ago', '5 days ago', '2 weeks ago', '3 months ago', '1 year ago',
    ]);
  });

  it('looks ahead as well', () => {
    expect([-10_000, -5 * MINUTE, -DAY, -3 * DAY].map((ago) => say(ago))).toEqual(['just now', 'in 5 minutes', 'tomorrow', 'in 3 days']);
  });

  it('goes by the calendar for days', () => {
    // 35 hours before eight in the morning is the evening of two days ago.
    expect(say(35 * HOUR, {}, new Date(2026, 9, 14, 8, 0))).toBe('2 days ago');
    expect(say(35 * HOUR, {}, new Date(2026, 9, 14, 20, 0))).toBe('yesterday');
    expect(say(23.7 * HOUR, {}, new Date(2026, 9, 14, 23, 50))).toBe('24 hours ago');
  });

  it('takes the midnight of another zone', () => {
    const now = new Date('2026-10-14T12:00:00Z');
    expect(say(37 * HOUR, { timeZone: 'UTC' }, now)).toBe('2 days ago');
    expect(say(37 * HOUR, { timeZone: 'Asia/Tokyo' }, now)).toBe('yesterday');
  });

  it('speaks other languages, and shorter', () => {
    expect([20_000, 5 * MINUTE, DAY].map((ago) => say(ago, { locale: 'nl' }))).toEqual(['nu', '5 minuten geleden', 'gisteren']);
    expect(say(3 * HOUR, { format: 'short' })).toBe('3 hr. ago');
    expect(say(3 * HOUR, { format: 'narrow' })).toBe('3h ago');
  });

  it('says the date when it is too long ago to count', () => {
    expect(say(6 * DAY, { locale: 'en-GB', dateAfter: 7 })).toBe('6 days ago');
    expect(say(7 * DAY, { locale: 'en-GB', dateAfter: 7 })).toBe('7 Oct');
    expect(say(300 * DAY, { locale: 'en-GB', dateAfter: 7 })).toBe('18 Dec 2025');
  });

  it('says nothing of what is not a moment', () => {
    expect(timeAgo('soon')).toBe('');
  });
});

describe('ox-time-ago', () => {
  afterEach(() => vi.useRealTimers());

  async function render(inputs: Record<string, unknown>) {
    const fixture = TestBed.createComponent(OxTimeAgo);
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    await fixture.whenStable();
    return { fixture, time: (fixture.nativeElement as HTMLElement).querySelector('time')! };
  }

  it('shows the words, with the whole date on hover and for machines', async () => {
    const { time } = await render({ at: new Date(2026, 9, 14, 9, 0), now: NOW, locale: 'en-GB' });
    expect(time.textContent).toBe('3 hours ago');
    expect(time.title).toBe('Wednesday, 14 October 2026 at 09:00');
    expect(time.dateTime).toBe(new Date(2026, 9, 14, 9, 0).toISOString());
  });

  it('has nothing to show for a wrong date', async () => {
    const { time } = await render({ at: 'soon' });
    expect(time.textContent).toBe('');
    expect(time.hasAttribute('title')).toBe(false);
  });

  it('keeps up with the clock', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    const { fixture, time } = await render({ at: Date.now() });
    expect(time.textContent).toBe('just now');
    vi.advanceTimersByTime(2 * MINUTE);
    await fixture.whenStable();
    expect(time.textContent).toBe('2 minutes ago');
    fixture.destroy();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('takes a translation for the last seconds', async () => {
    const { fixture, time } = await render({ at: Date.now(), locale: 'nl' });
    TestBed.inject(Optimus).setTranslation({ oxTimeAgoJustNow: 'zojuist' } as never);
    await fixture.whenStable();
    expect(time.textContent).toBe('zojuist');
  });
});
