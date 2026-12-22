/** Data shapes of the message thread. App data is mapped to these; the component knows no chat or comment type. */

export interface ThreadPerson {
  readonly id: string;
  readonly name: string;
  /** What a mention of this person looks like (`@ada`), to tell mentions of the viewer from the rest; for a slot that draws mentions. */
  readonly handle?: string;
}

export interface ThreadAttachment {
  readonly id: string;
  readonly name: string;
  readonly kind: 'image' | 'file';
  /** An image's address; without it the picture shows as a file. */
  readonly url?: string;
  /** Bytes. */
  readonly size?: number;
}

export interface ThreadReaction {
  readonly emoji: string;
  readonly count: number;
  /** The viewer is one of them. */
  readonly mine: boolean;
  /** Who, by name. */
  readonly people?: readonly string[];
}

/** The message a reply answers, as the reply shows it. */
export interface ThreadQuote {
  readonly id: string;
  readonly author: string;
  readonly text: string;
}

export interface ThreadMessage {
  readonly id: string;
  readonly authorId: string;
  /** The text; shown as it is, and a slot can draw Markdown (`@handle` mentions are for it to mark). */
  readonly text: string;
  /** ISO 8601 instant. */
  readonly sentAt: string;
  readonly edited?: boolean;
  /** Removed: its text is gone, its place stays. */
  readonly deleted?: boolean;
  /** A note the system wrote ("Ada joined"): centred, no bubble. */
  readonly system?: boolean;
  readonly replyTo?: ThreadQuote | null;
  readonly reactions?: readonly ThreadReaction[];
  readonly attachments?: readonly ThreadAttachment[];
}

export type ThreadItem =
  | { readonly kind: 'day'; readonly key: string; readonly at: string; readonly relative: 'today' | 'yesterday' | null }
  | { readonly kind: 'unread'; readonly key: string; readonly count: number }
  | { readonly kind: 'system'; readonly key: string; readonly text: string }
  | {
      readonly kind: 'message';
      readonly key: string;
      readonly message: ThreadMessage;
      readonly mine: boolean;
      readonly author: string;
      /** First of a run by the same author: shows the avatar and name. */
      readonly first: boolean;
      /** Last of a run: the next item is someone else's, a divider or a note. */
      readonly last: boolean;
    };

/** The messages as thread rows: a divider per day (in the app's time zone), the "new" divider, runs by one author marked. */
export function threadItems(
  messages: readonly ThreadMessage[],
  options: {
    readonly me: string;
    readonly names: ReadonlyMap<string, string>;
    /** The last this many messages from others are new. */
    readonly unread: number;
    readonly dayOf: (iso: string) => string;
    readonly relativeDay: (iso: string) => 'today' | 'yesterday' | null;
  },
): readonly ThreadItem[] {
  const items: ThreadItem[] = [];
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
      items.push({ kind: 'system', key: message.id, text: message.text });
      lastAuthor = '';
      continue;
    }
    items.push({
      kind: 'message',
      key: message.id,
      message,
      mine: message.authorId === options.me,
      author: options.names.get(message.authorId) ?? '',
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
export function threadDays(items: readonly ThreadItem[]): readonly { readonly key: string; readonly items: readonly ThreadItem[] }[] {
  const days: { key: string; items: ThreadItem[] }[] = [];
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

/** `850 kB`, `1.2 MB`: a size in bytes for a file chip; empty for an unknown size. */
export function formatBytes(bytes: number | undefined): string {
  if (bytes === undefined) return '';
  return bytes >= 1_048_576 ? `${(bytes / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} kB`;
}

/** The images of a message (with an address, drawn as pictures). */
export function messageImages(message: ThreadMessage): readonly ThreadAttachment[] {
  return (message.attachments ?? []).filter((file) => file.kind === 'image' && file.url);
}

/** The other attachments of a message (files, and images without an address), drawn as chips. */
export function messageFiles(message: ThreadMessage): readonly ThreadAttachment[] {
  return (message.attachments ?? []).filter((file) => !(file.kind === 'image' && file.url));
}

/** Whether the viewer has reacted to a message with `emoji`. */
export function hasReacted(message: ThreadMessage, emoji: string): boolean {
  return (message.reactions ?? []).some((reaction) => reaction.emoji === emoji && reaction.mine);
}
