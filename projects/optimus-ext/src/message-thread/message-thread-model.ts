/** What the thread needs to know of a message; yours can carry anything else, and the template draws it. */
export interface ThreadMessage {
  readonly id: string;
  readonly authorId: string;
  /** ISO 8601 instant. */
  readonly sentAt: string;
  /** The text of a system note. */
  readonly text?: string;
  /** A note the system wrote ("Ada joined"): centred, without your template. */
  readonly system?: boolean;
}

export type ThreadItem<T extends ThreadMessage = ThreadMessage> =
  | { readonly kind: 'day'; readonly key: string; readonly at: string; readonly relative: 'today' | 'yesterday' | null }
  | { readonly kind: 'unread'; readonly key: string; readonly count: number }
  | { readonly kind: 'system'; readonly key: string; readonly text: string }
  | {
      readonly kind: 'message';
      readonly key: string;
      readonly message: T;
      readonly mine: boolean;
      /** First of a run by the same author: the place for an avatar and a name. */
      readonly first: boolean;
      /** Last of a run: the next item is someone else's, a divider or a note. */
      readonly last: boolean;
    };

/** The messages as thread rows: a divider per day (in the app's time zone), the "new" divider, runs by one author marked. */
export function threadItems<T extends ThreadMessage>(
  messages: readonly T[],
  options: {
    readonly me: string;
    /** The last this many messages from others are new. */
    readonly unread: number;
    readonly dayOf: (iso: string) => string;
    readonly relativeDay: (iso: string) => 'today' | 'yesterday' | null;
  },
): readonly ThreadItem<T>[] {
  const items: ThreadItem<T>[] = [];
  let unreadFrom: string | null = null;
  let left = options.unread;
  for (let i = messages.length - 1; i >= 0 && left > 0; i--) {
    if (messages[i].authorId !== options.me && !messages[i].system) {
      left--;
      unreadFrom = messages[i].id;
    }
  }
  let lastDay = '';
  let lastAuthor = '';
  for (const message of messages) {
    const day = options.dayOf(message.sentAt);
    if (day !== lastDay) {
      items.push({ kind: 'day', key: `day-${day}`, at: message.sentAt, relative: options.relativeDay(message.sentAt) });
      lastDay = day;
      lastAuthor = '';
    }
    if (message.id === unreadFrom) {
      items.push({ kind: 'unread', key: 'unread', count: options.unread });
      lastAuthor = '';
    }
    if (message.system) {
      items.push({ kind: 'system', key: message.id, text: message.text ?? '' });
      lastAuthor = '';
      continue;
    }
    items.push({
      kind: 'message',
      key: message.id,
      message,
      mine: message.authorId === options.me,
      first: message.authorId !== lastAuthor,
      last: true,
    });
    lastAuthor = message.authorId;
  }
  return items.map((item, i) => {
    const next = items[i + 1];
    return item.kind === 'message' && next?.kind === 'message' && !next.first ? { ...item, last: false } : item;
  });
}

/** The rows of a thread per day, each day starting with its divider. */
export function threadDays<T extends ThreadMessage>(items: readonly ThreadItem<T>[]): readonly { readonly key: string; readonly items: readonly ThreadItem<T>[] }[] {
  const days: { key: string; items: ThreadItem<T>[] }[] = [];
  for (const item of items) {
    if (item.kind === 'day' || !days.length) days.push({ key: item.key, items: [] });
    days[days.length - 1].items.push(item);
  }
  return days;
}

/** The calendar day of an instant in a time zone as `YYYY-MM-DD`; days compare as strings. */
export function dayKey(iso: string | number | Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
}

/** `today` or `yesterday` when the instant falls on that day seen from `now` in `timeZone`, `null` for any other day. */
export function relativeDayOf(iso: string, now: number, timeZone: string): 'today' | 'yesterday' | null {
  const day = dayKey(iso, timeZone);
  if (day === dayKey(now, timeZone)) return 'today';
  return day === dayKey(now - 86_400_000, timeZone) ? 'yesterday' : null;
}
