import { richTextToPlain } from 'optimus-ext/rich-text';

/** How closely you follow a topic or a category. */
export type Level = 'watching' | 'tracking' | 'normal' | 'muted';

export interface Category {
  readonly id: string;
  readonly name: string;
  readonly text: string;
  readonly color: string;
  /** A reply can be marked as the answer. */
  readonly answers?: boolean;
}

export interface PollOption {
  readonly id: string;
  readonly text: string;
  readonly voters: readonly string[];
}
export interface Poll {
  readonly question: string;
  readonly multiple?: boolean;
  readonly closed?: boolean;
  readonly options: readonly PollOption[];
}

export interface Revision {
  readonly at: number;
  readonly by: string;
  readonly html: string;
}
export interface Bookmark {
  readonly note: string;
  /** When it asks for attention again. */
  readonly remind: number | null;
}
/** Something a moderator did, as a line between the posts. */
export type Deed = 'closed' | 'opened' | 'pinned' | 'unpinned' | 'moved' | 'split';

export interface Post {
  readonly id: string;
  readonly author: string;
  readonly at: number;
  readonly html: string;
  readonly likes: readonly string[];
  /** The post this one answers. */
  readonly replyTo?: string;
  readonly poll?: Poll;
  /** What it said before, oldest first. */
  readonly revisions?: readonly Revision[];
  readonly deletedBy?: string;
  readonly bookmark?: Bookmark;
  readonly flagged?: string;
  readonly deed?: Deed;
}

export interface Topic {
  readonly id: string;
  readonly title: string;
  /** `null` for a private message. */
  readonly category: string | null;
  readonly tags: readonly string[];
  readonly views: number;
  /** How many posts you read; `0` is a topic you never opened. */
  readonly read: number;
  readonly posts: readonly Post[];
  readonly level?: Level;
  readonly pinned?: boolean;
  readonly closed?: boolean;
  /** The post that answers the question. */
  readonly solution?: string;
  /** Who can read a private message. */
  readonly people?: readonly string[];
}

export type NoticeKind = 'mention' | 'reply' | 'quote' | 'like' | 'message' | 'solution' | 'badge' | 'reminder';
export interface Notice {
  readonly id: string;
  readonly kind: NoticeKind;
  readonly who: string;
  readonly at: number;
  readonly read: boolean;
  readonly topic?: string;
  readonly post?: string;
  readonly text: string;
}

export type ListView = 'latest' | 'new' | 'unread' | 'top';
export type UserTab = 'summary' | 'activity' | 'badges' | 'preferences';
/** The open page. Put this in your router's address instead. */
export type Place =
  | { readonly page: 'list'; readonly view: ListView; readonly category?: string; readonly tag?: string }
  | { readonly page: 'categories' }
  | { readonly page: 'topic'; readonly id: string; readonly post?: string }
  | { readonly page: 'search'; readonly query: string }
  | { readonly page: 'messages' }
  | { readonly page: 'bookmarks' }
  | { readonly page: 'user'; readonly name: string; readonly tab: UserTab }
  | { readonly page: 'badges' };

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** `5 m`, `3 h`, `2 d`, `4 mo`: how long ago, short enough for a column. */
export function shortAge(at: number, now = Date.now()): string {
  const ago = Math.max(0, now - at);
  if (ago < MINUTE) return 'now';
  if (ago < HOUR) return `${Math.floor(ago / MINUTE)} m`;
  if (ago < DAY) return `${Math.floor(ago / HOUR)} h`;
  if (ago < 30 * DAY) return `${Math.floor(ago / DAY)} d`;
  return ago < 365 * DAY ? `${Math.floor(ago / (30 * DAY))} mo` : `${Math.floor(ago / (365 * DAY))} y`;
}

/** The posts a reader counts: without what moderators did and what was deleted. */
export const spoken = (topic: Topic): readonly Post[] => topic.posts.filter((post) => !post.deed && !post.deletedBy);
export const lastPost = (topic: Topic): Post => spoken(topic).at(-1) ?? topic.posts[topic.posts.length - 1];
export const likesOf = (topic: Topic): number => topic.posts.reduce((sum, post) => sum + post.likes.length, 0);

/** Who wrote in a topic: who started it, then who wrote most, who wrote last at the end. */
export function postersOf(topic: Topic, max = 5): readonly string[] {
  const counts = new Map<string, number>();
  for (const post of spoken(topic)) counts.set(post.author, (counts.get(post.author) ?? 0) + 1);
  const [first, last] = [topic.posts[0].author, lastPost(topic).author];
  const rest = [...counts.keys()].filter((name) => name !== first && name !== last).sort((a, b) => counts.get(b)! - counts.get(a)!);
  return [...new Set([first, ...rest.slice(0, max - 2), last])];
}

/** The one or two lines of a post around the words that were looked for, without what it quotes. */
export function excerpt(html: string, words: readonly string[] = [], length = 180): string {
  const own = richTextToPlain(html.replace(/<blockquote>.*?<\/blockquote>/gs, ''));
  const text = own.replace(/\s+/g, ' ').trim();
  const found = words.map((word) => text.toLowerCase().indexOf(word)).filter((at) => at >= 0);
  // From a whole word to a whole word.
  const from = found.length && Math.min(...found) > 60 ? text.indexOf(' ', Math.min(...found) - 50) + 1 : 0;
  const to = from + length < text.length ? text.lastIndexOf(' ', from + length) : text.length;
  return `${from ? '… ' : ''}${text.slice(from, to)}${to < text.length ? ' …' : ''}`;
}

export interface Search {
  readonly words: readonly string[];
  readonly category?: string;
  readonly tag?: string;
  readonly author?: string;
  readonly solved?: boolean;
  readonly mine?: boolean;
}
/** What was typed: words, and `#category`, `tag:rye`, `@name`, `is:solved`, `in:mine`. */
export function parseSearch(query: string): Search {
  const search: { words: string[]; category?: string; tag?: string; author?: string; solved?: boolean; mine?: boolean } = { words: [] };
  for (const part of query.toLowerCase().split(/\s+/).filter(Boolean)) {
    if (part.startsWith('#') && part.length > 1) search.category = part.slice(1);
    else if (part.startsWith('tag:') && part.length > 4) search.tag = part.slice(4);
    else if (part.startsWith('@') && part.length > 1) search.author = part.slice(1);
    else if (part === 'is:solved') search.solved = true;
    else if (part === 'in:mine') search.mine = true;
    else search.words.push(part);
  }
  return search;
}

/** Topics that share words with a title being typed, the closest first. */
export function similarTopics(title: string, topics: readonly Topic[], max = 4): readonly Topic[] {
  const words = title.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? [];
  if (!words.length) return [];
  const score = (topic: Topic) => words.filter((word) => topic.title.toLowerCase().includes(word.slice(0, 6))).length;
  return topics.map((topic) => ({ topic, hits: score(topic) })).filter(({ hits }) => hits > 0).sort((a, b) => b.hits - a.hits).slice(0, max).map(({ topic }) => topic);
}

/** The posts of a long topic worth reading: the first, the answer, and the most liked, in their own order. */
export function summaryOf(topic: Topic, max = 8): ReadonlySet<string> {
  const best = [...spoken(topic)].slice(1).sort((a, b) => b.likes.length - a.likes.length).slice(0, max - 1);
  return new Set([topic.posts[0].id, ...(topic.solution ? [topic.solution] : []), ...best.map((post) => post.id)]);
}

/** A poll after your vote for an option: one choice replaces the last, `multiple` turns one on or off. */
export function voted(poll: Poll, option: string, me: string): Poll {
  return {
    ...poll,
    options: poll.options.map((own) => {
      const had = own.voters.includes(me);
      const others = own.voters.filter((name) => name !== me);
      const on = own.id === option ? !had : !!poll.multiple && had;
      return { ...own, voters: on ? [...others, me] : others };
    }),
  };
}
