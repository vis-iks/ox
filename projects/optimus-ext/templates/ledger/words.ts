/** Days, quarters and amounts in words, in one place. */
const DAY = 86_400_000;
const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' });
const SHORT = format({ day: 'numeric', month: 'short' });
const LONG = format({ day: 'numeric', month: 'long', year: 'numeric' });
const MONTH = format({ month: 'long' });
const EURO = new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR' });
const EURO_ROUND = new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

/** Nothing is `€0.00`, also when it was taken away from nothing. */
export const money = (cents: number): string => EURO.format((cents || 0) / 100);
export const moneyRound = (cents: number): string => EURO_ROUND.format((cents || 0) / 100);

/** The day on the viewer's own calendar, `YYYY-MM-DD`. */
export const isoDay = (date: Date): string => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
/** For a date field, which works with the viewer's own midnight. */
export const toDate = (day: string): Date => new Date(`${day}T00:00`);
export const today = (): string => isoDay(new Date());
export const addDays = (day: string, days: number): string => new Date(Date.parse(day) + days * DAY).toISOString().slice(0, 10);
export const dayFromNow = (days: number): string => addDays(today(), days);
export const daysBetween = (from: string, to: string): number => Math.round((Date.parse(to) - Date.parse(from)) / DAY);
/** The month of a day, so many months further, as `YYYY-MM`. */
export const monthOf = (day: string, further = 0): string => {
  const [year, month] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1 + further, 1)).toISOString().slice(0, 7);
};
export const shortDay = (day: string): string => SHORT.format(Date.parse(day.slice(0, 10)));
export const longDay = (day: string): string => LONG.format(Date.parse(day.slice(0, 10)));
/** `Today`, `In 5 days`, `3 days late`. */
export function dueWord(due: string): string {
  const left = daysBetween(today(), due);
  return left === 0 ? 'Today' : left > 0 ? `In ${count(left, 'day')}` : `${count(-left, 'day')} late`;
}

/** `2026-Q4`. */
export const quarterOf = (day: string): string => `${day.slice(0, 4)}-Q${Math.ceil(Number(day.slice(5, 7)) / 3)}`;
/** The first day of a quarter and the last. */
export function daysOf(quarter: string): readonly [string, string] {
  const first = `${quarter.slice(0, 4)}-${String(Number(quarter.slice(6)) * 3 - 2).padStart(2, '0')}-01`;
  return [first, addDays(`${monthOf(first, 3)}-01`, -1)];
}
export const quarterBefore = (quarter: string): string => quarterOf(addDays(daysOf(quarter)[0], -1));
/** `October to December 2026`. */
export function quarterName(quarter: string): string {
  const [first, last] = daysOf(quarter);
  return `${MONTH.format(Date.parse(first))} to ${MONTH.format(Date.parse(last))} ${quarter.slice(0, 4)}`;
}
/** The return has to be in at the end of the month after the quarter. */
export const deadlineOf = (quarter: string): string => addDays(`${monthOf(daysOf(quarter)[1], 2)}-01`, -1);

export const count = (many: number, one: string, more = `${one}s`): string => `${many} ${many === 1 ? one : more}`;
export const sum = (numbers: readonly number[]): number => numbers.reduce((all, one) => all + one, 0);
export const weight = (bytes: number): string => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} kB` : `${(bytes / 1_000_000).toFixed(1)} MB`);
/** Account numbers of a bank in groups of four. */
export const spaced = (iban: string): string => iban.replace(/(.{4})(?=.)/g, '$1 ');
