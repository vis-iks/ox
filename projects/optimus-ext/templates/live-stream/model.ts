/** You, in the chat and as a channel. */
export const ME = 'you';

export type Scene = 'craft' | 'music' | 'board' | 'cooking' | 'code' | 'travel' | 'talk' | 'art' | 'garden' | 'race';
export interface Category {
  readonly id: string;
  readonly name: string;
  readonly scene: Scene;
  readonly hue: number;
  readonly tags: readonly string[];
  readonly followers: number;
}
export interface Slot {
  /** Days from today; a negative one has been. */
  readonly day: number;
  readonly hour: number;
  readonly minutes: number;
  readonly title: string;
  readonly categoryId: string;
}
export interface Recording {
  readonly id: string;
  readonly kind: 'broadcast' | 'highlight' | 'clip';
  readonly title: string;
  readonly seconds: number;
  readonly views: number;
  readonly daysAgo: number;
  readonly hue: number;
  /** Who made the clip. */
  readonly by?: string;
}
export interface Channel {
  readonly id: string;
  readonly name: string;
  readonly title: string;
  readonly categoryId: string;
  readonly tags: readonly string[];
  readonly language: string;
  /** How many watch; `0` is not live. */
  readonly viewers: number;
  /** Live since this many minutes. */
  readonly minutes: number;
  readonly followers: number;
  readonly hue: number;
  readonly verified?: boolean;
  readonly about: string;
  readonly links: readonly { readonly label: string; readonly icon: string }[];
  readonly schedule: readonly Slot[];
  readonly recordings: readonly Recording[];
  /** Not live itself, but showing this channel. */
  readonly hosts?: string;
}

/** Where you are. Put this in your router's address instead. */
export type Place =
  | { readonly page: 'home' | 'following' | 'dashboard' }
  | { readonly page: 'browse'; readonly tab: 'categories' | 'channels' }
  | { readonly page: 'category'; readonly id: string }
  | { readonly page: 'search'; readonly words: string }
  | { readonly page: 'channel'; readonly id: string; readonly tab?: ChannelTab; readonly recording?: string };
export type ChannelTab = 'home' | 'about' | 'schedule' | 'videos' | 'clips';

export type Badge = 'host' | 'moderator' | 'vip' | 'subscriber' | 'verified';
export const BADGES: Readonly<Record<Badge, { readonly icon: string; readonly label: string; readonly color: string }>> = {
  host: { icon: 'pi pi-video', label: 'This channel', color: 'red' },
  moderator: { icon: 'pi pi-shield', label: 'Moderator', color: 'green' },
  vip: { icon: 'pi pi-star-fill', label: 'Guest of honour', color: 'pink' },
  subscriber: { icon: 'pi pi-heart-fill', label: 'Subscriber', color: 'violet' },
  verified: { icon: 'pi pi-verified', label: 'Verified', color: 'sky' },
};
export interface Voice {
  readonly name: string;
  readonly badges: readonly Badge[];
  /** Subscribed for this many months. */
  readonly months?: number;
}
export interface Line {
  readonly id: number;
  /** `message` is somebody talking; the others are the page telling what happened. */
  readonly kind: 'message' | 'celebration' | 'reward' | 'notice';
  readonly author: string;
  readonly badges: readonly Badge[];
  readonly text: string;
  readonly at: number;
  readonly replyTo?: { readonly author: string; readonly text: string };
  /** What a celebration or reward says above the words. */
  readonly headline?: string;
  readonly deleted?: boolean;
}
export interface Modes {
  /** Seconds between two messages of one person; `0` is off. */
  readonly slow: number;
  readonly followers: boolean;
  readonly subscribers: boolean;
  readonly emotes: boolean;
}

export interface Poll {
  readonly question: string;
  readonly options: readonly { readonly label: string; readonly votes: number }[];
  readonly choice: number | null;
  readonly seconds: number;
  readonly left: number;
}
export interface Prediction {
  readonly question: string;
  readonly outcomes: readonly { readonly label: string; readonly points: number; readonly people: number }[];
  readonly mine: { readonly outcome: number; readonly points: number } | null;
  readonly seconds: number;
  /** Seconds until nobody can join any more. */
  readonly left: number;
  readonly winner: number | null;
}

/** `940`, `1.3K`, `48K`. */
export function shortCount(count: number): string {
  return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(count);
}
/** `1:04:09`, `3:20`. */
export function clock(seconds: number): string {
  const [hours, minutes, rest] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, Math.floor(seconds) % 60];
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}` : `${minutes}:${String(rest).padStart(2, '0')}`;
}
/** `today`, `3 days ago`, `2 months ago`. */
export function daysAgo(days: number): string {
  const format = new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto' });
  if (days < 7) return format.format(-days, 'day');
  return days < 60 ? format.format(-Math.round(days / 7), 'week') : format.format(-Math.round(days / 30), 'month');
}

/** The part of the votes for each option, in percent. */
export function shares(counts: readonly number[]): readonly number[] {
  const total = counts.reduce((sum, count) => sum + count, 0);
  return counts.map((count) => (total ? Math.round((count / total) * 100) : 0));
}

/** What you get back when your side of a prediction wins: your stake, and your part of what the others put in. */
export function winnings({ outcomes, mine, winner }: Prediction): number {
  if (!mine || winner !== mine.outcome) return 0;
  const total = outcomes.reduce((sum, outcome) => sum + outcome.points, 0);
  return Math.round((mine.points / outcomes[mine.outcome].points) * total);
}

export type Token = { readonly kind: 'text' | 'name' | 'emote' | 'link'; readonly text: string };
/** A message in pieces: names, emotes and links apart from the words. */
export function tokens(text: string, emotes: ReadonlySet<string>): readonly Token[] {
  return text.split(/(\s+)/).filter(Boolean).reduce<Token[]>((all, word) => {
    const kind = emotes.has(word) ? 'emote' : /^@[\w-]+/.test(word) ? 'name' : /^https?:\/\/\S+$/.test(word) ? 'link' : 'text';
    const last = all.at(-1);
    if (kind === 'text' && last?.kind === 'text') all[all.length - 1] = { kind, text: last.text + word };
    else all.push({ kind, text: word });
    return all;
  }, []);
}
