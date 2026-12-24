/** Somebody on the app, or an account of a place or a shop. */
export interface Person {
  readonly id: string;
  readonly name: string;
  readonly handle: string;
  readonly about?: string;
  readonly link?: string;
  readonly verified?: boolean;
  /** Only followers see the photos; following has to be asked. */
  readonly closed?: boolean;
  readonly followers: number;
  readonly follows: number;
}

export interface Picture {
  readonly src: string;
  readonly alt: string;
  /** A CSS filter, from `FILTERS`. */
  readonly filter?: string;
}

export interface Comment {
  readonly id: string;
  readonly by: string;
  readonly at: number;
  /** Rich text, as `ox-rich-text` gives it: mentions are in it. */
  readonly html: string;
  readonly likes: number;
  readonly liked?: boolean;
  /** The comment it answers. */
  readonly under?: string;
}

export interface Post {
  readonly id: string;
  readonly by: string;
  readonly pictures: readonly Picture[];
  /** Width over height. */
  readonly ratio: number;
  readonly place: string;
  readonly caption: string;
  readonly at: number;
  readonly likes: number;
  readonly liked?: boolean;
  /** Who is in it. */
  readonly people: readonly string[];
  readonly comments: readonly Comment[];
  /** Plays by itself, on the page with reels. */
  readonly reel?: boolean;
  readonly plays?: number;
  readonly hideLikes?: boolean;
  readonly noComments?: boolean;
  /** Only you still see it. */
  readonly archived?: boolean;
}

export interface Slide {
  readonly id: string;
  readonly picture: Picture;
  readonly at: number;
  readonly liked?: boolean;
  /** Who looked at it: for your own. */
  readonly seenBy?: readonly string[];
}
export interface Story {
  readonly by: string;
  readonly slides: readonly Slide[];
}
/** Stories that stay on a profile. */
export interface Highlight {
  readonly id: string;
  readonly by: string;
  readonly name: string;
  readonly slides: readonly Slide[];
}

export interface Collection {
  readonly id: string;
  readonly name: string;
  readonly posts: readonly string[];
}

export interface ChatMessage {
  readonly id: string;
  readonly authorId: string;
  /** ISO 8601 instant. */
  readonly sentAt: string;
  readonly html: string;
  readonly liked?: boolean;
  /** A post that was sent along. */
  readonly post?: string;
  /** What it answers: a message, or a story. */
  readonly quote?: string;
  readonly picture?: string;
}
export interface Chat {
  readonly id: string;
  readonly people: readonly string[];
  readonly unread: number;
  readonly messages: readonly ChatMessage[];
  readonly muted?: boolean;
}

export type NewsKind = 'like' | 'comment' | 'follow' | 'ask' | 'tag';
export interface News {
  readonly id: string;
  readonly kind: NewsKind;
  readonly by: string;
  readonly at: number;
  readonly post?: string;
  readonly text?: string;
  readonly seen?: boolean;
}

/** Where you are: `profile` of somebody, everything with a `tag` or from a `place`. */
export interface Place {
  readonly page: 'feed' | 'explore' | 'reels' | 'messages' | 'news' | 'profile' | 'tag' | 'place';
  readonly id?: string;
}

const DAY = 86_400_000;
const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' });

/** `Just now`, `5 min`, `3 h`, `2 d`, `3 w`, then the date. */
export function since(at: number, now = Date.now()): string {
  const passed = now - at;
  if (passed < 60_000) return 'Just now';
  if (passed < 3_600_000) return `${Math.floor(passed / 60_000)} min`;
  if (passed < DAY) return `${Math.floor(passed / 3_600_000)} h`;
  if (passed < 7 * DAY) return `${Math.floor(passed / DAY)} d`;
  return passed < 56 * DAY ? `${Math.floor(passed / (7 * DAY))} w` : DATE.format(at);
}

/** `941`, `12.4k`, `1.2M`. */
export function short(count: number): string {
  if (count < 10_000) return count.toLocaleString('en-GB');
  return count < 1_000_000 ? `${(count / 1000).toFixed(count < 100_000 ? 1 : 0)}k` : `${(count / 1_000_000).toFixed(1)}M`;
}

/** Makes a mention of each `#word` that was typed as plain text, so it can be pressed. */
export function withTags(html: string): string {
  return html.replace(/(^|<p>|\s)#([\p{L}\d_]+)/gu, (_, before: string, tag: string) => `${before}${tagOf(tag)}`);
}

export function tagOf(tag: string): string {
  return mention('#', tag.toLowerCase(), tag);
}

export function mention(char: string, id: string, label: string): string {
  return `<span class="ox-rich-text-mention" data-type="mention" data-id="${id}" data-label="${label}" data-mention-suggestion-char="${char}">${char}${label}</span>`;
}
