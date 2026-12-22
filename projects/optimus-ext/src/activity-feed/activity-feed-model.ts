import { startOfDay } from 'optimus-ext/time-range';

/** Who did it. */
export interface OxActivityActor {
  readonly name: string;
  /** A picture; the initials stand in without one. */
  readonly image?: string | null;
  /** The address of the person's page; the name is a link with one. */
  readonly href?: string | null;
}

/** What it was done to. */
export interface OxActivityEntity {
  /** `TRK-1042`, `checkout-api`: data, shown as it is. */
  readonly label: string;
  /** The address of its page; the label is a link with one. */
  readonly href?: string | null;
}

/**
 * One thing that happened: *Ines Carvalho* *opened* *INC-1042*, "checkout-api p95 above 800 ms".
 * `action` is already translated (a verb phrase); `detail` is an optional line under it.
 * `data` is yours, handed back to the templates and to `onLink`.
 */
export interface OxActivityItem<T = unknown> {
  readonly id: string;
  /** When it happened: ISO 8601, epoch milliseconds or a `Date`. */
  readonly at: string | number | Date;
  readonly actor: OxActivityActor;
  readonly action: string;
  readonly entity?: OxActivityEntity | null;
  readonly detail?: string | null;
  /** An icon class (`pi pi-cog`) in place of the avatar, for something the system did without a person. */
  readonly icon?: string | null;
  readonly data?: T;
}

/** An item with its times worked out, for the templates. */
export interface OxActivityView<T = unknown> {
  readonly item: OxActivityItem<T>;
  /** Epoch milliseconds. */
  readonly ms: number;
  /** `5 min. ago`, `yesterday`. */
  readonly relative: string;
  /** The exact time in the feed's zone, the hint of the relative one. */
  readonly exact: string;
  /** The ISO 8601 instant, for `<time datetime>`. */
  readonly iso: string;
}

/** A day of activity: its heading and its items, newest first. */
export interface OxActivityGroup<T = unknown> {
  readonly key: string;
  readonly label: string;
  readonly views: readonly OxActivityView<T>[];
}

/** Which day group an instant falls in, seen from `now` in `timeZone`. */
export type ActivityDayBucket = 'today' | 'yesterday' | 'earlier';

/** The words and zone a feed is drawn with. */
export interface ActivityFeedOptions {
  readonly now: number;
  readonly timeZone: string;
  readonly locale: string;
  /** The headings of the two named days; older days are dates. */
  readonly labels: { readonly today: string; readonly yesterday: string };
}

/** An instant as epoch milliseconds, `null` when it is not one. */
export function activityTime(at: string | number | Date): number | null {
  const ms = at instanceof Date ? at.getTime() : typeof at === 'number' ? at : Date.parse(at);
  return Number.isFinite(ms) ? ms : null;
}

/** Which day group `at` falls in, seen from `now` in `timeZone`. */
export function activityDayBucket(at: number, now: number, timeZone: string): ActivityDayBucket {
  const today = startOfDay(now, timeZone);
  if (at >= today) return 'today';
  return at >= startOfDay(today - 1, timeZone) ? 'yesterday' : 'earlier';
}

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
 * `5 min. ago`, `in 2 hr.`, `yesterday`: how long before or after `now` the instant `at` is, in the
 * largest unit that fits, in `locale`. Under 45 seconds reads as *now*.
 */
export function formatActivityTime(at: number, now: number, locale: string): string {
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' });
  let value = (at - now) / 1000;
  if (Math.abs(value) < 45) return format.format(0, 'second');
  for (const [unit, size] of STEPS) {
    if (Math.abs(value) < size) return format.format(Math.round(value), unit);
    value /= size;
  }
  return format.format(Math.round(value), 'year');
}

/** The exact time, `Dec 15, 2026, 14:05`, in the feed's zone. */
export function formatActivityExact(ms: number, locale: string, timeZone: string): string {
  return new Intl.DateTimeFormat(locale, { timeZone, dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23' }).format(ms);
}

/**
 * The items newest first, grouped by day: *Today*, *Yesterday*, then a date (`Mon, 3 Nov`) for each
 * older day, in the feed's zone. Items whose time cannot be read are left out.
 */
export function activityGroups<T>(items: readonly OxActivityItem<T>[], options: ActivityFeedOptions): readonly OxActivityGroup<T>[] {
  const { now, timeZone, locale, labels } = options;
  const dated = items
    .map((item) => ({ item, ms: activityTime(item.at) }))
    .filter((entry): entry is { item: OxActivityItem<T>; ms: number } => entry.ms !== null)
    .sort((a, b) => b.ms - a.ms);
  const groups: { key: string; label: string; views: OxActivityView<T>[] }[] = [];
  const date = new Intl.DateTimeFormat(locale, { timeZone, weekday: 'short', day: 'numeric', month: 'short' });
  for (const { item, ms } of dated) {
    const bucket = activityDayBucket(ms, now, timeZone);
    const key = bucket === 'earlier' ? String(startOfDay(ms, timeZone)) : bucket;
    let group = groups.find((candidate) => candidate.key === key);
    if (!group) {
      group = { key, label: bucket === 'earlier' ? date.format(ms) : labels[bucket], views: [] };
      groups.push(group);
    }
    group.views.push({ item, ms, relative: formatActivityTime(ms, now, locale), exact: formatActivityExact(ms, locale, timeZone), iso: new Date(ms).toISOString() });
  }
  return groups;
}

/** `Ada Lovelace` → `AL`, `dev` → `DE`: what an avatar without a picture says. */
export function activityInitials(name: string): string {
  const parts = name.split(/[\s._-]+/).filter((part) => part.length > 0);
  const letters = parts.length >= 2 ? parts[0].charAt(0) + parts[parts.length - 1].charAt(0) : name.slice(0, 2);
  return letters.toUpperCase();
}
