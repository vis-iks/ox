/**
 * Calendar days, pure: `yyyy-mm-dd` days without time zones, months as `yyyy-mm`, and the month
 * grid `ox-activity-calendar` draws. No Angular, no strings.
 */

/** Adds `days` to a `yyyy-mm-dd` day, without time zones. */
export function shiftDay(day: string, days: number): string {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date + days)).toISOString().slice(0, 10);
}

/** The month of a day, `yyyy-mm`. */
export function monthOf(day: string): string {
  return day.slice(0, 7);
}

/** `month` (`yyyy-mm`) moved by `months`. */
export function shiftMonth(month: string, months: number): string {
  const [year, m] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, m - 1 + months, 1));
  return date.toISOString().slice(0, 7);
}

export interface MonthCell {
  /** `yyyy-mm-dd`, or `null` for a blank before the first or after the last day. */
  readonly day: string | null;
  /** Day of the month. */
  readonly date: number;
  /** 0–6 within the week row (0 = `weekStart`). */
  readonly column: number;
}

/**
 * A month as weeks of seven cells, blanks before the 1st and after the last day so every row is
 * full; `weekStart` 1 is Monday (ISO), 0 Sunday.
 */
export function monthGrid(month: string, weekStart: 0 | 1 = 1): readonly (readonly MonthCell[])[] {
  const [year, m] = month.split('-').map(Number);
  const first = new Date(Date.UTC(year, m - 1, 1));
  const length = new Date(Date.UTC(year, m, 0)).getUTCDate();
  const lead = (first.getUTCDay() - weekStart + 7) % 7;
  const cells: MonthCell[] = [];
  for (let i = 0; i < lead; i++) cells.push({ day: null, date: 0, column: i });
  for (let date = 1; date <= length; date++) cells.push({ day: `${month}-${String(date).padStart(2, '0')}`, date, column: cells.length % 7 });
  while (cells.length % 7) cells.push({ day: null, date: 0, column: cells.length % 7 });
  const weeks: MonthCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
