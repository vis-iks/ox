/** One frame of an animation: when it shows, and whether it is after "now" (a forecast, a planned state). */
export interface FramePlayerFrame {
  readonly id: string;
  /** Epoch milliseconds. */
  readonly time: number;
  /** Drawn after the "now" mark. */
  readonly future?: boolean;
}

const HOUR = 60;
const DAY = 24 * HOUR;

/**
 * What a frame's label has to say to tell the frames apart: the time within a day, the date when they
 * are whole days apart, and both for a series of hours over several days. The year only when there is more than one.
 */
export function frameTimeFormat(frames: readonly FramePlayerFrame[]): Intl.DateTimeFormatOptions {
  const clock: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' };
  if (frames.length < 2) return clock;
  const minutes = frames.map((frame) => Math.round((frame.time - frames[0].time) / 60_000));
  const span = minutes[minutes.length - 1];
  if (span < DAY) return clock;
  const date: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', ...(span >= 365 * DAY ? { year: 'numeric' } : {}) };
  // An hour more or less is the clock that changed in between.
  const wholeDays = minutes.every((each) => Math.min(each % DAY, DAY - (each % DAY)) <= HOUR);
  return wholeDays ? date : { ...date, ...clock };
}

/** How far a frame is from the present, in the unit a person would use; `null` under an hour and a half, which is said in minutes. */
export function frameDistance(minutes: number): { readonly value: number; readonly unit: 'hour' | 'day' | 'month' | 'year' } | null {
  const size = Math.abs(minutes);
  if (size < 1.5 * HOUR) return null;
  if (size < DAY) return { value: Math.round(minutes / HOUR), unit: 'hour' };
  if (size < 60 * DAY) return { value: Math.round(minutes / DAY), unit: 'day' };
  if (size < 730 * DAY) return { value: Math.round(minutes / (30.44 * DAY)), unit: 'month' };
  return { value: Math.round(minutes / (365.25 * DAY)), unit: 'year' };
}
