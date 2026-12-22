import { addDays, dayList, daysBetween, viewRange, weekdayOf, type DateRange, type LocalDate } from 'optimus-ext/scheduler';

/** The longest range that is banded: a week. A month on screen would tint the whole grid. */
export const MINI_MONTH_BAND_DAYS = 7;

/** One day of the small month. */
export interface MiniMonthDay {
  readonly day: LocalDate;
  /** The day of the month. */
  readonly number: number;
  /** A day of a neighbouring month, which fills the six weeks. */
  readonly outside: boolean;
  readonly today: boolean;
  readonly selected: boolean;
  /** The day cannot be picked (`disabledDay`): drawn dimmed and struck through, and a click on it reports nothing. */
  readonly disabled: boolean;
  /** Something is on that day. */
  readonly marked: boolean;
  /** It is one of the days on screen. */
  readonly band: boolean;
  /** The band starts here, or goes on from the row above. */
  readonly bandStart: boolean;
  /** The band stops here, or goes on in the row below. */
  readonly bandEnd: boolean;
}

/** What `miniMonthDays` draws besides the month. */
export interface MiniMonthOptions {
  /** The selected day; `null` selects none. */
  readonly date: LocalDate | null;
  readonly today: LocalDate;
  readonly range?: DateRange | null;
  readonly marked?: ReadonlySet<LocalDate>;
  /** Days that cannot be picked. */
  readonly disabled?: (day: LocalDate) => boolean;
}

/** The six weeks around `month`, each day with what it is; a range of two to seven days is a band. */
export function miniMonthDays(month: LocalDate, options: MiniMonthOptions): readonly MiniMonthDay[] {
  const { range = null, marked } = options;
  const length = range ? daysBetween(range.from, range.to) : 0;
  const shown = range && length > 1 && length <= MINI_MONTH_BAND_DAYS ? range : null;
  return dayList(viewRange('month', month)).map((day, index) => {
    const band = shown !== null && day >= shown.from && day < shown.to;
    return {
      day,
      number: Number(day.slice(8)),
      outside: day.slice(0, 7) !== month.slice(0, 7),
      today: day === options.today,
      selected: options.date !== null && day === options.date,
      disabled: options.disabled?.(day) ?? false,
      marked: marked?.has(day) ?? false,
      band,
      bandStart: band && (day === shown.from || index % 7 === 0),
      bandEnd: band && (day === addDays(shown.to, -1) || index % 7 === 6),
    };
  });
}

/** Where an arrow key (or Home or End) takes the focus from `from`: a day or a week, the week's ends; `null` for any other key. */
export function miniMonthKeyTarget(from: LocalDate, key: string): LocalDate | null {
  switch (key) {
    case 'ArrowLeft':
      return addDays(from, -1);
    case 'ArrowRight':
      return addDays(from, 1);
    case 'ArrowUp':
      return addDays(from, -7);
    case 'ArrowDown':
      return addDays(from, 7);
    case 'Home':
      return addDays(from, -weekdayOf(from));
    case 'End':
      return addDays(from, 6 - weekdayOf(from));
    default:
      return null;
  }
}
