export type Kind = 'mail' | 'mention' | 'task';
/** Where something is kept. What is put off stays in the inbox, with `until`. */
export type Folder = 'inbox' | 'done' | 'spam' | 'trash';

export interface Person {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly about?: string;
}

export interface Attachment {
  readonly name: string;
  readonly size: number;
  /** The address of a picture, or of a file you added yourself. */
  readonly url?: string;
  readonly picture?: boolean;
}

export type Answer = 'yes' | 'maybe' | 'no';
export interface Invite {
  readonly title: string;
  readonly start: number;
  readonly end: number;
  readonly place: string;
  readonly answer?: Answer;
}

export interface Letter {
  readonly id: string;
  readonly from: string;
  readonly to: readonly string[];
  readonly cc?: readonly string[];
  readonly at: number;
  /** Rich text, as `ox-rich-text` gives it. */
  readonly html: string;
  /** What it answers, folded away under it. */
  readonly quoted?: string;
  readonly files?: readonly Attachment[];
  readonly invite?: Invite;
}

export interface Step {
  readonly id: string;
  readonly text: string;
  readonly done: boolean;
}
export interface Task {
  readonly done: boolean;
  /** `YYYY-MM-DD` */
  readonly due: string | null;
  readonly who: string;
  readonly steps: readonly Step[];
}

export interface Item {
  readonly id: string;
  readonly kind: Kind;
  readonly title: string;
  readonly folder: Folder;
  /** When it comes back, for one that was put off. */
  readonly until?: number;
  readonly unread: boolean;
  readonly starred: boolean;
  readonly muted?: boolean;
  /** A newsletter: it can be left. */
  readonly list?: boolean;
  readonly labels: readonly string[];
  readonly letters: readonly Letter[];
  readonly task?: Task;
  /** The task made from it, or what a task was made from. */
  readonly linkId?: string;
}

export interface Label {
  readonly id: string;
  readonly name: string;
  readonly color: string;
}

export type DraftKind = 'new' | 'reply' | 'replyAll' | 'forward';
export interface Draft {
  readonly id: string;
  readonly kind: DraftKind;
  /** What it answers or passes on. */
  readonly itemId?: string;
  readonly to: readonly Person[];
  readonly cc: readonly Person[];
  readonly bcc: readonly Person[];
  readonly subject: string;
  readonly html: string;
  readonly quoted?: string;
  readonly files: readonly Attachment[];
  /** The signature goes under it. */
  readonly signed: boolean;
  readonly at: number;
  /** When it goes out by itself. */
  readonly sendAt?: number;
}

export interface Settings {
  readonly signature: string;
  /** How long a sent mail can be taken back, in seconds. */
  readonly undoFor: number;
  readonly compact: boolean;
  readonly away: boolean;
  readonly awayText: string;
}

export const KINDS: Readonly<Record<Kind, { readonly icon: string; readonly label: string }>> = {
  mail: { icon: 'pi pi-envelope', label: 'Mail' },
  mention: { icon: 'pi pi-at', label: 'Mention' },
  task: { icon: 'pi pi-check-square', label: 'Task' },
};

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', options);
const TIME = format({ hour: '2-digit', minute: '2-digit' });
const WEEKDAY = format({ weekday: 'short' });
const SHORT = format({ day: 'numeric', month: 'short' });
const YEAR = format({ day: 'numeric', month: 'short', year: 'numeric' });
const FULL = format({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export const startOfDay = (at: number): number => new Date(at).setHours(0, 0, 0, 0);
/** How many days `at` is from today; yesterday is -1. */
export const daysFrom = (at: number, now = Date.now()): number => Math.round((startOfDay(at) - startOfDay(now)) / DAY);

/** As short as it can be: a time today, a day this week, else a date. */
export function when(at: number, now = Date.now()): string {
  const days = daysFrom(at, now);
  if (days === 0) return TIME.format(at);
  if (days === -1) return 'Yesterday';
  if (days === 1) return `Tomorrow ${TIME.format(at)}`;
  if (Math.abs(days) < 7) return days > 0 ? `${WEEKDAY.format(at)} ${TIME.format(at)}` : WEEKDAY.format(at);
  return new Date(at).getFullYear() === new Date(now).getFullYear() ? SHORT.format(at) : YEAR.format(at);
}
export const fullDate = (at: number): string => FULL.format(at);
export const timeOf = (at: number): string => TIME.format(at);

/** The heading it stands under in a list. */
export function periodOf(at: number, now = Date.now()): string {
  const days = daysFrom(at, now);
  if (days > 0) return 'Coming';
  return days === 0 ? 'Today' : days === -1 ? 'Yesterday' : days > -7 ? 'This week' : days > -31 ? 'This month' : 'Earlier';
}

export function sizeOf(bytes: number): string {
  return bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1000))} kB`;
}

export function fileIcon({ name, picture }: Attachment): string {
  if (picture) return 'pi pi-image';
  const kind = name.split('.').at(-1)?.toLowerCase() ?? '';
  return ({ pdf: 'pi pi-file-pdf', xlsx: 'pi pi-file-excel', csv: 'pi pi-file-excel', docx: 'pi pi-file-word', zip: 'pi pi-box', ics: 'pi pi-calendar' } as Record<string, string>)[kind] ?? 'pi pi-file';
}

/** The moments to put something off to, or to send it at, from now on. */
export function moments(now = new Date()): readonly { readonly id: string; readonly label: string; readonly at: number }[] {
  const on = (days: number, hour: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, hour).getTime();
  const toMonday = ((8 - now.getDay()) % 7 || 7) as number;
  return [
    ...(now.getHours() < 16 ? [{ id: 'today', label: 'Later today', at: on(0, 18) }] : []),
    { id: 'tomorrow', label: 'Tomorrow morning', at: on(1, 8) },
    ...(toMonday > 2 ? [{ id: 'weekend', label: 'Saturday', at: on((6 - now.getDay() + 7) % 7 || 7, 9) }] : []),
    { id: 'week', label: 'Monday', at: on(toMonday, 8) },
  ];
}
