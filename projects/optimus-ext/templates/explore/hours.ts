/** The opening hours of a week, Sunday first: per day the spans in minutes after midnight. Past midnight goes on above 1440. */
export type Week = readonly (readonly (readonly [number, number])[])[];

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** `08:05` for 485 minutes after midnight. */
export const clock = (minutes: number): string => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(Math.floor(minutes % 60)).padStart(2, '0')}`;

export const allDay = (week: Week): boolean => week.every((spans) => spans[0]?.[0] === 0 && spans[0][1] === 1440);

export interface OpenState {
  readonly open: boolean;
  /** Closes or opens within the hour. */
  readonly soon: boolean;
  /** `Open`, `Closes soon`, `Closed`. */
  readonly text: string;
  /** `Closes at 17:00`, `Opens Monday at 09:00`. */
  readonly detail: string;
}

/** Whether a place is open at a moment, and when that changes. */
export function openState(week: Week, at: Date): OpenState {
  if (allDay(week)) return { open: true, soon: false, text: 'Open', detail: 'Open 24 hours' };
  const [day, minute] = [at.getDay(), at.getHours() * 60 + at.getMinutes()];
  const now = [...week[day], ...week[(day + 6) % 7].map(([from, to]) => [from - 1440, to - 1440] as const)].find(([from, to]) => from <= minute && minute < to);
  if (now) {
    const soon = now[1] - minute <= 60;
    return { open: true, soon, text: soon ? 'Closes soon' : 'Open', detail: `Closes at ${clock(now[1])}` };
  }
  for (let ahead = 0; ahead < 8; ahead++) {
    const next = week[(day + ahead) % 7].find(([from]) => ahead > 0 || from > minute);
    if (!next) continue;
    const soon = !ahead && next[0] - minute <= 60;
    return { open: false, soon, text: soon ? 'Opens soon' : 'Closed', detail: `Opens ${ahead ? (ahead === 1 ? 'tomorrow ' : `${DAY_NAMES[(day + ahead) % 7]} `) : ''}at ${clock(next[0])}` };
  }
  return { open: false, soon: false, text: 'Closed for now', detail: '' };
}

/** The hours of one day in words. */
export const hoursText = (spans: Week[number]): string => (spans.length ? spans.map(([from, to]) => (to - from >= 1440 ? 'Open 24 hours' : `${clock(from)} to ${clock(to)}`)).join(', ') : 'Closed');

/** How busy it is per hour of a day, from 0 to 1, from the hours it is open and the hour it is at its fullest. */
export function busyHours(week: Week, peak: number, day: number): readonly { readonly hour: number; readonly share: number }[] {
  const spans = week[day];
  if (!spans.length) return [];
  const [first, last] = [Math.floor(spans[0][0] / 60), Math.ceil(spans.at(-1)![1] / 60)];
  const weekend = day === 0 || day === 6 ? 1.15 : 0.85;
  return Array.from({ length: Math.min(20, Math.max(last, first + 1) - Math.max(first, 6)) }, (_, index) => {
    const hour = Math.max(first, 6) + index;
    const bump = (at: number, width: number, high: number): number => high * Math.exp(-((hour - at) ** 2) / width);
    return { hour, share: Math.min(1, (0.08 + bump(peak, 6, 0.72) + bump(peak - 5, 5, 0.38)) * weekend * (0.92 + 0.16 * Math.sin(hour * 3 + day))) };
  });
}

export const busyText = (share: number): string => (share < 0.25 ? 'Usually not busy' : share < 0.5 ? 'Usually not too busy' : share < 0.75 ? 'Usually a little busy' : 'Usually as busy as it gets');
