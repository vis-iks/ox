import { richTextToPlain } from 'optimus-ext/rich-text';
import type { VoteValue } from 'optimus-ext/vote';

export interface Flair {
  readonly id: string;
  readonly label: string;
  readonly color: string;
}
export interface Rule {
  readonly title: string;
  readonly text: string;
}
export interface Community {
  readonly id: string;
  readonly name: string;
  readonly about: string;
  readonly members: number;
  readonly online: number;
  /** The colour of its banner and its letter. */
  readonly hue: number;
  /** Days ago. */
  readonly made: number;
  readonly rules: readonly Rule[];
  readonly flairs: readonly Flair[];
  readonly moderators: readonly string[];
  /** Posts kept at the top. */
  readonly pinned: readonly string[];
  /** Only members can post. */
  readonly closed?: boolean;
}

export interface Picture {
  readonly src: string;
  readonly caption: string;
}
export interface PollOption {
  readonly id: string;
  readonly text: string;
  readonly votes: number;
}
export type Kind = 'text' | 'pictures' | 'video' | 'link' | 'poll';
export type Awards = Readonly<Record<string, number>>;

export interface Comment {
  readonly id: string;
  readonly parentId: string | null;
  /** `null` once it is deleted: the replies stay. */
  readonly author: string | null;
  readonly at: number;
  readonly html: string;
  /** The votes of the others. */
  readonly score: number;
  readonly vote: VoteValue;
  readonly awards?: Awards;
  readonly edited?: boolean;
  readonly saved?: boolean;
  /** Not loaded yet: it waits behind "more replies". */
  readonly later?: boolean;
  readonly reports?: readonly string[];
  /** The reason a moderator removed it for. */
  readonly removed?: string;
}
export interface Post {
  readonly id: string;
  readonly community: string;
  readonly author: string;
  readonly title: string;
  readonly at: number;
  readonly kind: Kind;
  readonly score: number;
  readonly vote: VoteValue;
  readonly html?: string;
  readonly pictures?: readonly Picture[];
  readonly link?: { readonly href: string; readonly title: string; readonly text: string; readonly image?: string };
  readonly video?: { readonly seconds: number; /** A drawn film. */ readonly scene?: 'train' | 'owl'; readonly src?: string };
  readonly poll?: { readonly options: readonly PollOption[]; readonly mine: string | null; readonly ends: number };
  /** The post this one shows in another community. */
  readonly from?: string;
  readonly flair?: string;
  readonly spoiler?: boolean;
  readonly sensitive?: boolean;
  readonly awards?: Awards;
  readonly saved?: boolean;
  readonly hidden?: boolean;
  readonly seen?: boolean;
  readonly edited?: boolean;
  readonly locked?: boolean;
  readonly reports?: readonly string[];
  readonly removed?: string;
  readonly comments: readonly Comment[];
}

export type Order = 'best' | 'hot' | 'new' | 'top' | 'rising';
export type CommentOrder = 'best' | 'top' | 'new' | 'old';
export type SearchTab = 'posts' | 'comments' | 'communities' | 'people';
export type UserTab = 'overview' | 'posts' | 'comments' | 'saved' | 'upvoted' | 'hidden';
/** The open page. Put this in your router's address instead. */
export type Place =
  | { readonly page: 'feed'; readonly id: string }
  | { readonly page: 'community'; readonly id: string; readonly part?: 'queue' | 'settings' }
  | { readonly page: 'post'; readonly id: string; readonly comment?: string }
  | { readonly page: 'write'; readonly community?: string; readonly from?: string; readonly draft?: string }
  | { readonly page: 'search'; readonly query: string; readonly tab: SearchTab; readonly community?: string }
  | { readonly page: 'user'; readonly name: string; readonly tab: UserTab };

export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

/** `4 h ago`, `2 d ago`. */
export function ageText(at: number, now = Date.now()): string {
  const hours = (now - at) / HOUR;
  if (hours < 1 / 60) return 'just now';
  if (hours < 1) return `${Math.floor(hours * 60)} min ago`;
  if (hours < 24) return `${Math.floor(hours)} h ago`;
  return hours < 24 * 60 ? `${Math.floor(hours / 24)} d ago` : `${Math.floor(hours / 24 / 30)} mo ago`;
}

/** `1.2k`, `48k`. */
export const short = (count: number): string => (count < 1000 ? String(count) : `${(count / 1000).toFixed(count < 10_000 ? 1 : 0).replace('.0', '')}k`);

export const total = (own: { readonly score: number; readonly vote: number }): number => own.score + own.vote;

/** Votes that count for less as a post gets older, so new ones get a chance. */
export function heat(post: { readonly score: number; readonly vote: number; readonly at: number }, now = Date.now()): number {
  return total(post) / ((now - post.at) / HOUR + 2) ** 1.5;
}

/** Posts in the order asked for; `days` is the period of `top`. */
export function sortPosts(posts: readonly Post[], order: Order, days = 7, now = Date.now()): readonly Post[] {
  const hours = (post: Post) => (now - post.at) / HOUR + 1;
  if (order === 'new') return [...posts].sort((a, b) => b.at - a.at);
  if (order === 'top') return posts.filter((post) => post.at > now - days * DAY).sort((a, b) => total(b) - total(a));
  if (order === 'rising') return posts.filter((post) => hours(post) < 30).sort((a, b) => (total(b) + b.comments.length * 3) / hours(b) - (total(a) + a.comments.length * 3) / hours(a));
  // The best first, but what you read makes room for what you did not.
  if (order === 'best') return [...posts].sort((a, b) => heat(b, now) * (b.seen ? 0.2 : 1) - heat(a, now) * (a.seen ? 0.2 : 1));
  return [...posts].sort((a, b) => heat(b, now) - heat(a, now));
}

/** Comments in the order asked for; the tree keeps this order among the replies of each one. */
export function sortComments(comments: readonly Comment[], order: CommentOrder): readonly Comment[] {
  const by = {
    best: (a: Comment, b: Comment) => total(b) - total(a) || b.at - a.at,
    top: (a: Comment, b: Comment) => total(b) - total(a),
    new: (a: Comment, b: Comment) => b.at - a.at,
    old: (a: Comment, b: Comment) => a.at - b.at,
  }[order];
  return [...comments].sort(by);
}

/** The start of a text, to a whole word. */
export function excerpt(html: string, length = 220): string {
  const text = richTextToPlain(html).replace(/\s+/g, ' ').trim();
  return text.length <= length ? text : `${text.slice(0, text.lastIndexOf(' ', length))} …`;
}

/** Whether every word is in the text. */
export function matches(text: string, query: string): boolean {
  const own = text.toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((word) => own.includes(word));
}

export const awardsOf = (awards: Awards | undefined): number => Object.values(awards ?? {}).reduce((sum, count) => sum + count, 0);

export const without = <T>(list: readonly T[], index: number): readonly T[] => list.filter((_, i) => i !== index);
