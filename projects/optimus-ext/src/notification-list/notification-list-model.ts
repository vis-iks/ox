/** The tones of a notification, Optimus's severities that make sense for one. */
export type NotificationSeverity = 'info' | 'success' | 'warn' | 'danger' | 'secondary';

/** The icon classes of each severity: a severity is never shown by colour alone. */
export const NOTIFICATION_SEVERITY_ICONS: Readonly<Record<NotificationSeverity, string>> = {
  info: 'pi pi-info-circle',
  success: 'pi pi-check-circle',
  warn: 'pi pi-exclamation-triangle',
  danger: 'pi pi-times-circle',
  secondary: 'pi pi-circle',
};

/** What a notification needs to be shown; extra properties stay on it and reach the templates. */
export interface NotificationItem {
  readonly id: string;
  /** The headline (already translated). */
  readonly title: string;
  /** A longer text under it, cut at two lines. */
  readonly body?: string;
  /** ISO 8601 instant. */
  readonly time: string;
  readonly read: boolean;
  /** Where it comes from (already translated): an app, a service. */
  readonly source?: string;
  /** Where opening it goes; the title is a real link when it is set. */
  readonly href?: string | null;
  /** The tone; `info` when left out. */
  readonly severity?: NotificationSeverity;
  /** Icon classes in place of the severity's. */
  readonly icon?: string;
  /** The severity in words for a screen reader (already translated); the icon and colour alone say nothing. */
  readonly severityLabel?: string;
}

/** The day groups: when a notification was, seen from the clock in a time zone. */
export type NotificationBucket = 'today' | 'yesterday' | 'earlier';

export interface NotificationGroup {
  readonly key: NotificationBucket;
  readonly items: readonly NotificationItem[];
}

const GROUP_ORDER: readonly NotificationBucket[] = ['today', 'yesterday', 'earlier'];
const DAY = 86_400_000;

/** The calendar day of an instant in a zone, as a count of days since 1970 (so days subtract). */
export function dayNumber(at: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(at);
  const part = (type: string): number => Number(parts.find((p) => p.type === type)?.value);
  return Math.floor(Date.UTC(part('year'), part('month') - 1, part('day')) / DAY);
}

/** Which group an instant falls in, seen from `now` in `timeZone`; a future instant counts as today. */
export function notificationBucket(at: number, now: number, timeZone: string): NotificationBucket {
  const ago = dayNumber(now, timeZone) - dayNumber(at, timeZone);
  if (ago <= 0) return 'today';
  return ago === 1 ? 'yesterday' : 'earlier';
}

/** Newest first and grouped against the given clock and time zone; an item with an invalid time is left out. Empty groups are not returned. */
export function groupNotifications(items: readonly NotificationItem[], now: number, timeZone: string): readonly NotificationGroup[] {
  const groups = new Map<NotificationBucket, NotificationItem[]>();
  const dated = items
    .map((item) => ({ item, at: Date.parse(item.time) }))
    .filter(({ at }) => Number.isFinite(at))
    .sort((a, b) => b.at - a.at);
  for (const { item, at } of dated) {
    const key = notificationBucket(at, now, timeZone);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return GROUP_ORDER.flatMap((key) => {
    const rows = groups.get(key);
    return rows?.length ? [{ key, items: rows }] : [];
  });
}

/** The same list without grouping: newest first, invalid times left out. */
export function sortNotifications(items: readonly NotificationItem[]): readonly NotificationItem[] {
  return items
    .map((item) => ({ item, at: Date.parse(item.time) }))
    .filter(({ at }) => Number.isFinite(at))
    .sort((a, b) => b.at - a.at)
    .map(({ item }) => item);
}

const formats = new Map<string, Intl.RelativeTimeFormat>();

const STEPS: readonly (readonly [Intl.RelativeTimeFormatUnit, number])[] = [
  ['second', 60],
  ['minute', 60],
  ['hour', 24],
  ['day', 7],
  ['week', 4.35],
  ['month', 12],
  ['year', Number.POSITIVE_INFINITY],
];

/**
 * `5 min ago`, `in 2 hr`, `yesterday`: how long before or after `now` the instant `at` is, in the
 * largest unit that fits, in `locale`. Under 45 seconds reads as *now*.
 */
export function formatRelativeTime(at: number, now: number, locale: string): string {
  let format = formats.get(locale);
  if (!format) {
    format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' });
    formats.set(locale, format);
  }
  let value = (at - now) / 1000;
  if (Math.abs(value) < 45) return format.format(0, 'second');
  for (const [unit, size] of STEPS) {
    if (Math.abs(value) < size) return format.format(Math.round(value), unit);
    value /= size;
  }
  return format.format(Math.round(value), 'year');
}

/** How many of the items are unread. */
export function unreadCount(items: readonly NotificationItem[]): number {
  return items.filter((item) => !item.read).length;
}
