import { describe, expect, it } from 'vitest';
import { convertMoment, zoneLabel, zonedEvent } from './scheduler-zone';

describe('convertMoment', () => {
  it('moves a wall-clock moment to another zone', () => {
    expect(convertMoment('2026-10-05T08:30', 'Europe/Amsterdam', 'America/New_York')).toBe('2026-10-05T02:30');
    expect(convertMoment('2026-10-05T08:30', 'Europe/Amsterdam', 'Asia/Tokyo')).toBe('2026-10-05T15:30');
  });

  it('crosses midnight onto the next or previous day', () => {
    expect(convertMoment('2026-10-05T01:00', 'Europe/Amsterdam', 'America/Los_Angeles')).toBe('2026-10-04T16:00');
  });

  it('uses the offset of the day itself across a DST change', () => {
    // Amsterdam leaves summer time on 25 October 2026; New York only on 1 November.
    expect(convertMoment('2026-10-26T12:00', 'Europe/Amsterdam', 'America/New_York')).toBe('2026-10-26T07:00');
    expect(convertMoment('2026-10-24T12:00', 'Europe/Amsterdam', 'America/New_York')).toBe('2026-10-24T06:00');
  });

  it('round-trips', () => {
    const shown = convertMoment('2026-03-29T10:15', 'Europe/Amsterdam', 'Asia/Kolkata');
    expect(convertMoment(shown, 'Asia/Kolkata', 'Europe/Amsterdam')).toBe('2026-03-29T10:15');
  });
});

describe('zonedEvent', () => {
  it('keeps all-day items on their days', () => {
    const event = { start: '2026-10-05T00:00', end: '2026-10-06T00:00', allDay: true };
    expect(zonedEvent(event, 'Europe/Amsterdam', 'America/New_York')).toBe(event);
  });
});

describe('zoneLabel', () => {
  it('names a zone by its city and offset', () => {
    expect(zoneLabel('America/New_York', Date.UTC(2026, 9, 5))).toBe('New York (UTC-04:00)');
    expect(zoneLabel('UTC')).toBe('UTC');
  });
});
