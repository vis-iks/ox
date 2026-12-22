/** The part of `Storage` the announcement uses; easy to replace in a test or with a cookie. */
export interface AnnouncementStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** A moment: an ISO 8601 string (`2026-11-08T12:00:00Z`, or a date alone, which is UTC), epoch milliseconds or a `Date`. */
export type AnnouncementTime = string | number | Date;

const ISO = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:\d{2})?)?$/;

/**
 * A moment as epoch milliseconds, or `null` when it is not one. Strings must be ISO 8601 and a real
 * date: `2026-02-30` is refused rather than moved to March.
 */
export function parseAnnouncementTime(value: AnnouncementTime): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.getTime() : null;
  const match = ISO.exec(value.trim());
  if (!match) return null;
  const [year, month, day, hour = 0, minute = 0, second = 0] = match.slice(1, 7).map(Number);
  if (month < 1 || month > 12 || hour > 23 || minute > 59 || second > 59 || year < 1) return null;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  if (day < 1 || day > days) return null;
  const time = Date.parse(match[4] === undefined || match[7] ? value.trim() : `${value.trim()}Z`);
  return Number.isFinite(time) ? time : null;
}

/**
 * Whether `now` is inside the period `from` (included) to `until` (excluded); either may be `null`
 * for no limit. A time that cannot be read, or a period that ends before it starts, is never in
 * window: a notice with a broken date stays hidden rather than showing forever.
 */
export function isAnnouncementInWindow(from: AnnouncementTime | null | undefined, until: AnnouncementTime | null | undefined, now: number): boolean {
  const start = from == null ? null : parseAnnouncementTime(from);
  const end = until == null ? null : parseAnnouncementTime(until);
  if ((from != null && start === null) || (until != null && end === null)) return false;
  if (start !== null && end !== null && start >= end) return false;
  return (start === null || now >= start) && (end === null || now < end);
}

/** The next moment the window opens or closes after `now`, to wake up at; `null` when there is none. */
export function nextAnnouncementBoundary(from: AnnouncementTime | null | undefined, until: AnnouncementTime | null | undefined, now: number): number | null {
  const start = from == null ? null : parseAnnouncementTime(from);
  const end = until == null ? null : parseAnnouncementTime(until);
  if (start !== null && start > now) return start;
  return end !== null && end > now ? end : null;
}

/** The storage key of a notice's "closed": its `id` after an optional `namespace` (an app), so ids do not collide and a new id shows again. */
export function announcementStorageKey(id: string, namespace = ''): string {
  return `ox-announcement:${encodeURIComponent(namespace.trim())}:${encodeURIComponent(id.trim())}`;
}

/** Whether the viewer closed it before. A storage that throws (private browsing) says no. */
export function isAnnouncementDismissed(storage: AnnouncementStorage | null, key: string): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(key) === '1';
  } catch {
    return false;
  }
}

/** Remembers that the viewer closed it. A storage that refuses is not an error: the notice still closes for this visit. */
export function rememberAnnouncementDismissal(storage: AnnouncementStorage | null, key: string): void {
  if (!storage) return;
  try {
    storage.setItem(key, '1');
  } catch {
    // Storage policies can deny it; memory is enough for the visit.
  }
}

/** An absolute `http` or `https` address without a password, or `null`: the only addresses a notice may link to from data. */
export function safeAnnouncementUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.username || url.password) return null;
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}
