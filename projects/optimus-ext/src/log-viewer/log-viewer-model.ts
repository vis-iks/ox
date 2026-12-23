import { stripAnsi } from './log-viewer-ansi';
import { matchesQuery } from './log-viewer-text';

/** The levels a line may have, least to most severe. */
export const LOG_LEVELS = ['trace', 'debug', 'info', 'warn', 'error', 'fatal'] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

/** The icon classes of each level: a level is never shown by colour alone. */
export const LOG_LEVEL_ICONS: Readonly<Record<LogLevel, string>> = {
  trace: 'pi pi-angle-double-right',
  debug: 'pi pi-cog',
  info: 'pi pi-info-circle',
  warn: 'pi pi-exclamation-triangle',
  error: 'pi pi-times-circle',
  fatal: 'pi pi-ban',
};

/** What a line needs to be shown; extra properties stay on it and reach `value` and the templates. */
export interface LogViewerEntry {
  readonly id: string;
  /** ISO 8601 instant, if known; without any the time column is left out. */
  readonly time?: string;
  /** How severe it is, if known; without any the level column is left out. */
  readonly level?: LogLevel;
  /** The text; ANSI colour codes in it are drawn as tones of the theme. */
  readonly message: string;
}

/** An extra column between the level and the message (a service, a host, a request). */
export interface LogViewerColumn {
  readonly id: string;
  /** The heading (already translated). */
  readonly label: string;
  /** The text of the column for a line. */
  readonly value: (entry: LogViewerEntry) => string;
  /** The CSS grid track, `minmax(4rem, 7rem)` when absent. */
  readonly width?: string;
  /** The column hides while the viewer is narrower than this many pixels. */
  readonly minWidth?: number;
  /** Draws the text in the accent colour instead of the muted one. */
  readonly accent?: boolean;
}

/** Whether an ISO 8601 instant is written with a fraction of a second. */
export function hasMilliseconds(iso: string): boolean {
  return /[.,]\d/.test(iso);
}

/** `HH:mm:ss.SSS` of an instant in `locale` and `timeZone` (the browser's when absent), without the milliseconds when `iso` has none; the text itself when it is not a date. */
export function formatLogTime(iso: string, locale = 'en-GB', timeZone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(locale, { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', ...(hasMilliseconds(iso) ? { fractionalSecondDigits: 3 as const } : {}), hourCycle: 'h23' }).format(date);
}

/** The index a key moves the selection to, or `null` for a key that does not move it. `current` is -1 for no selection. */
export function moveSelection(key: string, current: number, count: number, page: number): number | null {
  if (count === 0) return null;
  let next: number;
  switch (key) {
    case 'ArrowDown':
      next = current === -1 ? 0 : current + 1;
      break;
    case 'ArrowUp':
      next = current === -1 ? count - 1 : current - 1;
      break;
    case 'PageDown':
      next = current + page;
      break;
    case 'PageUp':
      next = current - page;
      break;
    case 'Home':
      next = 0;
      break;
    case 'End':
      next = count - 1;
      break;
    default:
      return null;
  }
  return Math.max(0, Math.min(count - 1, next));
}

/** Which of the fixed columns there are. */
export interface LogGridParts {
  readonly time: boolean;
  /** No time has milliseconds, so its column can be narrower. */
  readonly short?: boolean;
  readonly level: boolean;
}

/** The grid tracks of the visible columns: time, level, the extra columns and the message. */
export function logGridTemplate(columns: readonly LogViewerColumn[], compact: boolean, parts: LogGridParts = { time: true, level: true }): string {
  const level = compact ? '1.25rem' : '4.75rem';
  return [...(parts.time ? [parts.short ? '4.75rem' : '6.75rem'] : []), ...(parts.level ? [level] : []), ...columns.map((column) => column.width ?? 'minmax(4rem, 7rem)'), 'minmax(0, 1fr)'].join(' ');
}

/** The values picked per column: `level`, or the `id` of a column of yours. A column without any lets every line through. */
export type LogFilters = Readonly<Record<string, readonly string[]>>;

/** One value to filter a column by, with how many lines have it. */
export interface LogFilterOption {
  readonly value: string;
  readonly count: number;
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/** The text of a line in `field`: `time`, `level`, `message` or the `id` of a column. */
export function logFieldText(entry: LogViewerEntry, field: string, columns: readonly LogViewerColumn[]): string {
  if (field === 'message') return entry.message.includes('\u001b') ? stripAnsi(entry.message) : entry.message;
  if (field === 'time' || field === 'level') return entry[field] ?? '';
  return columns.find((column) => column.id === field)?.value(entry) ?? '';
}

/** The lines that have a picked value in every filtered column and contain `search` in the message or a column. The same array when nothing narrows. */
export function filterLogEntries(entries: readonly LogViewerEntry[], columns: readonly LogViewerColumn[], filters: LogFilters, search = ''): readonly LogViewerEntry[] {
  const picked = Object.entries(filters)
    .filter(([, values]) => values.length)
    .map(([field, values]) => [field, new Set(values)] as const);
  const query = search.trim();
  if (!picked.length && !query) return entries;
  return entries.filter(
    (entry) =>
      picked.every(([field, values]) => values.has(logFieldText(entry, field, columns))) &&
      (matchesQuery(logFieldText(entry, 'message', columns), query) || columns.some((column) => matchesQuery(column.value(entry), query))),
  );
}

/** The values to filter `field` by: all there are, each with how many lines have it under the other filters. Levels go by severity, the rest by name. */
export function logFilterOptions(entries: readonly LogViewerEntry[], columns: readonly LogViewerColumn[], field: string, filters: LogFilters, search = ''): readonly LogFilterOption[] {
  const counts = new Map<string, number>((filters[field] ?? []).map((value) => [value, 0]));
  for (const entry of entries) counts.set(logFieldText(entry, field, columns), 0);
  for (const entry of filterLogEntries(entries, columns, { ...filters, [field]: [] }, search)) {
    const value = logFieldText(entry, field, columns);
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  // A line without a level has nothing to pick it by.
  if (field === 'level') counts.delete('');
  const place = (value: string): number => (LOG_LEVELS as readonly string[]).indexOf(value);
  return [...counts].map(([value, count]) => ({ value, count })).sort((a, b) => (field === 'level' ? place(a.value) - place(b.value) : collator.compare(a.value, b.value)));
}
