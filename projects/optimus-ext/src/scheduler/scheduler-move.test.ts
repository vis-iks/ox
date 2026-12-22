import { describe, expect, it } from 'vitest';
import { fromMinutes, moved, resized, roomConflict, snap, toMinutes } from './scheduler-move';
import type { SchedulerEvent } from './scheduler-model';

const meeting = (id: string, start: string, end: string, roomId: string | null = null): SchedulerEvent => ({
  id,
  title: id,
  icon: null,
  calendarId: 'work',
  start,
  end,
  allDay: false,
  roomId,
  location: null,
});

describe('scheduler moves', () => {
  it('round-trips local moments', () => {
    expect(fromMinutes(toMinutes('2026-10-12T09:30'))).toBe('2026-10-12T09:30');
  });

  it('snaps to a quarter hour', () => {
    expect(snap(22)).toBe(15);
    expect(snap(23)).toBe(30);
    expect(snap(-8)).toBe(-15);
  });

  it('moves by minutes and days and keeps the length', () => {
    expect(moved(meeting('a', '2026-10-12T09:00', '2026-10-12T10:00'), 45)).toEqual({ start: '2026-10-12T09:45', end: '2026-10-12T10:45' });
    expect(moved(meeting('a', '2026-10-12T09:00', '2026-10-12T10:00'), 0, 2)).toEqual({ start: '2026-10-14T09:00', end: '2026-10-14T10:00' });
    expect(moved(meeting('a', '2026-10-12T23:30', '2026-10-13T00:00'), 30)).toEqual({ start: '2026-10-13T00:00', end: '2026-10-13T00:30' });
  });

  it('resizes the end but never below one snap', () => {
    expect(resized(meeting('a', '2026-10-12T09:00', '2026-10-12T10:00'), 30).end).toBe('2026-10-12T10:30');
    expect(resized(meeting('a', '2026-10-12T09:00', '2026-10-12T10:00'), -120).end).toBe('2026-10-12T09:15');
  });

  it('finds a double booking of the same room only', () => {
    const others = [meeting('b', '2026-10-12T10:00', '2026-10-12T11:00', 'ROOM-ADA'), meeting('c', '2026-10-12T10:00', '2026-10-12T11:00', 'ROOM-TURING')];
    expect(roomConflict(others, { id: 'a', start: '2026-10-12T10:30', end: '2026-10-12T11:30', roomId: 'ROOM-ADA' })?.id).toBe('b');
    expect(roomConflict(others, { id: 'a', start: '2026-10-12T11:00', end: '2026-10-12T12:00', roomId: 'ROOM-ADA' })).toBeNull();
    expect(roomConflict(others, { id: 'b', start: '2026-10-12T10:30', end: '2026-10-12T11:30', roomId: 'ROOM-ADA' })).toBeNull();
  });
});
