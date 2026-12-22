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
  /** ISO 8601 instant. */
  readonly time: string;
  readonly level: LogLevel;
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
  /** What it sorts by, for a column whose text does not sort well (a duration, a size); its text when absent. */
  readonly sortValue?: (entry: LogViewerEntry) => string | number;
  /** `false` leaves its filter out: a column where nearly every line has a value of its own. */
  readonly filterable?: boolean;
}

/** A piece of text, marked when it matched the search. */
export interface TextSegment {
  readonly text: string;
  readonly match: boolean;
}

/**
 * `text` cut into plain and matching pieces for every case-insensitive occurrence of `query`, so a
 * template can wrap the matches in `<mark>` without HTML. An empty query gives one plain piece.
 */
export function highlightSegments(text: string, query: string): readonly TextSegment[] {
  const needle = query.toLowerCase();
  if (!needle || !text) return [{ text, match: false }];
  const haystack = text.toLowerCase();
  const segments: TextSegment[] = [];
  let from = 0;
  for (let at = haystack.indexOf(needle); at !== -1; at = haystack.indexOf(needle, at + needle.length)) {
    if (at > from) segments.push({ text: text.slice(from, at), match: false });
    segments.push({ text: text.slice(at, at + needle.length), match: true });
    from = at + needle.length;
  }
  if (from < text.length) segments.push({ text: text.slice(from), match: false });
  return segments;
}

/** Whether `text` contains `query`, case-insensitive; an empty query matches everything. */
export function matchesQuery(text: string, query: string): boolean {
  return !query || text.toLowerCase().includes(query.toLowerCase());
}

/** `HH:mm:ss.SSS` of an instant in `locale` and `timeZone` (the browser's when absent); the text itself when it is not a date. */
export function formatLogTime(iso: string, locale = 'en-GB', timeZone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(locale, { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3, hourCycle: 'h23' }).format(date);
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

/** The grid tracks of the visible columns: time, level, the extra columns and the message. `controls`: the headings hold a sort and a filter button. */
export function logGridTemplate(columns: readonly LogViewerColumn[], compact: boolean, controls = false): string {
  const level = controls ? (compact ? '1.75rem' : '6rem') : compact ? '1.25rem' : '4.75rem';
  return ['6.75rem', level, ...columns.map((column) => column.width ?? (controls ? 'minmax(6.5rem, 9rem)' : 'minmax(4rem, 7rem)')), 'minmax(0, 1fr)'].join(' ');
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
  if (field === 'time' || field === 'level' || field === 'message') return entry[field];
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
      (matchesQuery(entry.message, query) || columns.some((column) => matchesQuery(column.value(entry), query))),
  );
}

/** The lines by `field`, upwards (1) or downwards (-1); equal ones stay in the order they came. Time is the order they came in, a level sorts by how severe it is. */
export function sortLogEntries(entries: readonly LogViewerEntry[], columns: readonly LogViewerColumn[], field: string | null, order: 1 | -1): readonly LogViewerEntry[] {
  if (!field || field === 'time') return order === -1 && field ? [...entries].reverse() : entries;
  const own = columns.find((column) => column.id === field)?.sortValue;
  const keyOf = (entry: LogViewerEntry): string | number => (field === 'level' ? LOG_LEVELS.indexOf(entry.level) : own ? own(entry) : logFieldText(entry, field, columns));
  return entries
    .map((entry) => ({ entry, key: keyOf(entry) }))
    .sort((a, b) => order * (typeof a.key === 'number' && typeof b.key === 'number' ? a.key - b.key : collator.compare(String(a.key), String(b.key))))
    .map(({ entry }) => entry);
}

/** The values to filter `field` by: all there are, each with how many lines have it under the other filters. Levels go by severity, the rest by name. */
export function logFilterOptions(entries: readonly LogViewerEntry[], columns: readonly LogViewerColumn[], field: string, filters: LogFilters, search = ''): readonly LogFilterOption[] {
  const counts = new Map<string, number>((filters[field] ?? []).map((value) => [value, 0]));
  for (const entry of entries) counts.set(logFieldText(entry, field, columns), 0);
  for (const entry of filterLogEntries(entries, columns, { ...filters, [field]: [] }, search)) {
    const value = logFieldText(entry, field, columns);
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  const place = (value: string): number => (LOG_LEVELS as readonly string[]).indexOf(value);
  return [...counts].map(([value, count]) => ({ value, count })).sort((a, b) => (field === 'level' ? place(a.value) - place(b.value) : collator.compare(a.value, b.value)));
}

/** Where the newest line is in this order: at the end, at the start, or anywhere (`null`), when there is nothing to follow. */
export function newestAt(field: string | null, order: 1 | -1): 'end' | 'start' | null {
  if (!field) return 'end';
  return field === 'time' ? (order === 1 ? 'end' : 'start') : null;
}
