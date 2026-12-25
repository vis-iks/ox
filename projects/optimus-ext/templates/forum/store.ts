import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import type { RichTextMention } from 'optimus-ext/rich-text';
import type { SnackbarMessage } from 'optimus-ext/snackbar';
import { ARRIVING, CATEGORIES, MESSAGES, NOTICES, TAGS, TOPICS } from './data';
import { type Bookmark, type Category, DAY, type Deed, type Level, type ListView, type Notice, type Place, type Post, type Topic, lastPost, likesOf, spoken, voted } from './model';
import { ME, PEOPLE } from './people';

/** What just happened, with a way back. */
export interface ReplyDraft {
  readonly topic: string;
  readonly html: string;
  readonly replyTo?: string | null;
}

/** The whole forum in memory: what the pages read, and every change they make. Your API goes here. */
@Injectable()
export class Forum {
  readonly categories = CATEGORIES;
  readonly tags = TAGS;
  readonly place = signal<Place>({ page: 'list', view: 'latest' });
  readonly topics = signal<readonly Topic[]>([...TOPICS, ...MESSAGES]);
  readonly notices = signal<readonly Notice[]>(NOTICES);
  readonly levels = signal<Readonly<Record<string, Level>>>({ news: 'watching', help: 'tracking' });
  readonly snack = signal<SnackbarMessage | null>(null);
  /** What came in since the list was drawn; the reader decides when it moves. */
  readonly arrived = signal(0);
  readonly signature = signal('Bakes on Saturday, eats until Tuesday.');
  readonly settings = signal({ mail: true, quotes: true });

  readonly open = computed(() => this.topics().filter((topic) => topic.category !== null));
  readonly messages = computed(() => this.topics().filter((topic) => topic.category === null).sort((a, b) => lastPost(b).at - lastPost(a).at));
  readonly unreadNotices = computed(() => this.notices().filter((notice) => !notice.read).length);
  readonly unreadMessages = computed(() => this.messages().filter((topic) => this.unreadOf(topic) > 0).length);
  readonly bookmarks = computed(() => this.topics().flatMap((topic) => topic.posts.filter((post) => post.bookmark).map((post) => ({ topic, post }))).sort((a, b) => b.post.at - a.post.at));

  private readonly past = signal<readonly Place[]>([]);
  readonly canGoBack = computed(() => this.past().length > 0);
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();
  private readonly waiting = signal<ReturnType<typeof ARRIVING> | null>(null);
  private readonly made = signal(0);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach(clearTimeout));
    this.later(() => this.arrive(), 9000);
  }

  /** Runs once, unless the page is closed before. */
  later(run: () => void, ms = 0): void {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      run();
    }, ms);
    this.timers.add(timer);
  }

  go(place: Place): void {
    this.past.update((past) => [...past.slice(-20), this.place()]);
    this.place.set(place);
  }

  /** A person, category or tag that is named in a text. */
  goTo({ char, id }: RichTextMention): void {
    if (char === '@') this.go({ page: 'user', name: PEOPLE.find((own) => own.handle === id)?.name ?? id, tab: 'summary' });
    else if (this.category(id)) this.go({ page: 'list', view: 'latest', category: id });
    else this.go({ page: 'list', view: 'latest', tag: id });
  }

  back(): void {
    const last = this.past().at(-1);
    this.past.update((past) => past.slice(0, -1));
    this.place.set(last ?? { page: 'list', view: 'latest' });
  }

  topic(id: string): Topic | undefined {
    return this.topics().find((topic) => topic.id === id);
  }

  category(id: string | null): Category | null {
    return this.categories.find((own) => own.id === id) ?? null;
  }

  levelOf(topic: Topic): Level {
    return topic.level ?? this.levels()[topic.category ?? ''] ?? 'normal';
  }

  isNew(topic: Topic): boolean {
    return topic.read === 0 && topic.category !== null && lastPost(topic).at > Date.now() - 14 * DAY && this.levelOf(topic) !== 'muted';
  }

  /** How many posts came after what you read, in a topic you opened. */
  unreadOf(topic: Topic): number {
    const follows = topic.category === null || ['watching', 'tracking'].includes(this.levelOf(topic));
    return topic.read > 0 && follows ? Math.max(0, topic.posts.length - topic.read) : 0;
  }

  /** The topics of a list, pinned ones first where the newest are on top. */
  list(view: ListView, category?: string, tag?: string, since = 0): readonly Topic[] {
    const own = this.open().filter((topic) => (!category || topic.category === category) && (!tag || topic.tags.includes(tag)) && (category || this.levelOf(topic) !== 'muted'));
    const latest = (a: Topic, b: Topic) => lastPost(b).at - lastPost(a).at;
    if (view === 'new') return own.filter((topic) => this.isNew(topic)).sort(latest);
    if (view === 'unread') return own.filter((topic) => this.unreadOf(topic) > 0).sort(latest);
    if (view === 'top') return own.filter((topic) => lastPost(topic).at >= since).sort((a, b) => likesOf(b) * 20 + b.views - (likesOf(a) * 20 + a.views));
    return own.sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || latest(a, b));
  }

  countOf(view: 'new' | 'unread', category?: string, tag?: string): number {
    return this.list(view, category, tag).length;
  }

  // What came in.

  private arrive(): void {
    const waiting = ARRIVING();
    this.waiting.set(waiting);
    this.arrived.set(waiting.topics.length + waiting.replies.length);
    this.notify({ kind: 'like', who: 'Ines Costa', topic: 'welcome', post: this.topic('welcome')?.posts[1].id, text: 'Start here: how this place works' });
  }

  showArrived(): void {
    const { topics = [], replies = [] } = this.waiting() ?? {};
    this.waiting.set(null);
    this.arrived.set(0);
    this.topics.update((list) => [...topics, ...list.map((topic) => ({ ...topic, posts: [...topic.posts, ...replies.filter((reply) => reply.topic === topic.id).map((reply) => reply.post)] }))]);
  }

  notify(notice: Omit<Notice, 'id' | 'at' | 'read'>): void {
    this.notices.update((list) => [{ ...notice, id: `notice-${this.next()}`, at: Date.now(), read: false }, ...list]);
  }

  readNotices(id?: string): void {
    this.notices.update((list) => list.map((notice) => (!id || notice.id === id ? { ...notice, read: true } : notice)));
  }

  // Reading.

  /** You saw up to this post. */
  readTo(id: string, count: number): void {
    const topic = this.topic(id);
    if (topic && count > topic.read) this.change(id, { read: Math.min(count, topic.posts.length) });
  }

  markRead(ids: readonly string[]): void {
    const before = this.topics();
    this.topics.update((list) => list.map((topic) => (ids.includes(topic.id) ? { ...topic, read: topic.posts.length } : topic)));
    this.say(ids.length === 1 ? 'Marked as read.' : `${ids.length} topics marked as read.`, () => this.topics.set(before));
  }

  follow(ids: readonly string[], level: Level): void {
    const before = this.topics();
    this.topics.update((list) => list.map((topic) => (ids.includes(topic.id) ? { ...topic, level } : topic)));
    if (ids.length > 1 || level === 'muted') this.say(level === 'muted' ? 'Muted. It is gone from your lists.' : `${ids.length} topics: ${level}.`, () => this.topics.set(before));
  }

  followCategory(id: string, level: Level): void {
    this.levels.update((levels) => ({ ...levels, [id]: level }));
  }

  // Writing.

  create(title: string, category: string, tags: readonly string[], html: string): string {
    const id = `topic-${this.next()}`;
    this.topics.update((list) => [{ id, title, category, tags, views: 1, read: 1, level: 'watching', posts: [this.write(html)] }, ...list]);
    return id;
  }

  message(title: string, people: readonly string[], html: string): string {
    const id = `message-${this.next()}`;
    this.topics.update((list) => [{ id, title, category: null, tags: [], views: 1, read: 1, level: 'watching', people: [...people, ME], posts: [this.write(html)] }, ...list]);
    const [first] = people;
    if (first) this.later(() => this.answer(id, first, '<p>Thanks for your message. I will have a look tonight.</p>'), 6000);
    return id;
  }

  reply({ topic: id, html, replyTo }: ReplyDraft): string {
    const post = this.write(html, replyTo ?? undefined);
    const topic = this.topic(id);
    if (topic) this.change(id, { posts: [...topic.posts, post], read: topic.posts.length + 1, level: topic.level ?? 'tracking' });
    return post.id;
  }

  /** Somebody answers, while the reader is there. */
  private answer(id: string, author: string, html: string): void {
    const topic = this.topic(id);
    if (!topic) return;
    this.change(id, { posts: [...topic.posts, { ...this.write(html), author }] });
    this.notify({ kind: 'message', who: author, topic: id, text: topic.title });
  }

  private write(html: string, replyTo?: string): Post {
    return { id: `post-${this.next()}`, author: ME, at: Date.now(), html, likes: [], replyTo };
  }

  editPost(topic: string, post: Post, html: string): void {
    if (html === post.html) return;
    this.changePost(topic, post.id, { html, revisions: [...(post.revisions ?? []), { at: Date.now(), by: ME, html: post.html }] });
  }

  editTopic(id: string, patch: { readonly title: string; readonly category: string | null; readonly tags: readonly string[] }): void {
    this.change(id, patch);
  }

  // A post.

  like(topic: string, post: Post): void {
    this.changePost(topic, post.id, { likes: post.likes.includes(ME) ? post.likes.filter((name) => name !== ME) : [...post.likes, ME] });
  }

  remove(topic: string, post: Post): void {
    this.changePost(topic, post.id, { deletedBy: ME });
    this.say('Post deleted.', () => this.recover(topic, post.id));
  }

  recover(topic: string, post: string): void {
    this.changePost(topic, post, { deletedBy: undefined });
  }

  bookmark(topic: string, post: string, bookmark: Bookmark | undefined): void {
    const before = this.topic(topic)?.posts.find((own) => own.id === post)?.bookmark;
    this.changePost(topic, post, { bookmark });
    if (!bookmark) this.say('Bookmark removed.', () => this.changePost(topic, post, { bookmark: before }));
  }

  flag(topic: string, post: string, reason: string): void {
    this.changePost(topic, post, { flagged: reason });
    this.say('Thank you. A moderator will look at it.', () => this.changePost(topic, post, { flagged: undefined }));
  }

  vote(topic: string, post: Post, option: string): void {
    if (post.poll && !post.poll.closed) this.changePost(topic, post.id, { poll: voted(post.poll, option, ME) });
  }

  closePoll(topic: string, post: Post): void {
    if (post.poll) this.changePost(topic, post.id, { poll: { ...post.poll, closed: !post.poll.closed } });
  }

  solve(id: string, post: string): void {
    const topic = this.topic(id);
    if (topic) this.change(id, { solution: topic.solution === post ? undefined : post });
  }

  // What a moderator does.

  toggle(id: string, what: 'closed' | 'pinned'): void {
    const topic = this.topic(id);
    if (!topic) return;
    const on = !topic[what];
    this.change(id, { [what]: on, posts: [...topic.posts, this.deed(what === 'closed' ? (on ? 'closed' : 'opened') : on ? 'pinned' : 'unpinned', '')], read: topic.posts.length + 1 });
  }

  move(ids: readonly string[], category: string): void {
    const before = this.topics();
    const name = this.category(category)?.name ?? '';
    this.topics.update((list) => list.map((topic) => (ids.includes(topic.id) && topic.category !== category ? { ...topic, category, posts: [...topic.posts, this.deed('moved', `to ${name}`)], read: topic.read ? topic.read + 1 : 0 } : topic)));
    this.say(`Moved to ${name}.`, () => this.topics.set(before));
  }

  /** Puts some posts in a topic of their own; the old one says where they went. */
  split(id: string, posts: readonly string[], title: string): string | null {
    const topic = this.topic(id);
    const taken = topic?.posts.filter((post) => posts.includes(post.id)) ?? [];
    if (!topic || !taken.length || taken.length >= spoken(topic).length) return null;
    const next = `topic-${this.next()}`;
    const rest = topic.posts.filter((post) => !posts.includes(post.id));
    const old: Topic = { ...topic, posts: [...rest, this.deed('split', `${taken.length} ${taken.length === 1 ? 'post' : 'posts'} to "${title}"`)], read: rest.length + 1, solution: topic.solution && posts.includes(topic.solution) ? undefined : topic.solution };
    this.topics.update((list) => [{ id: next, title, category: topic.category, tags: topic.tags, views: 1, read: taken.length, posts: taken }, ...list.map((own) => (own.id === id ? old : own))]);
    return next;
  }

  private deed(deed: Deed, html: string): Post {
    return { ...this.write(html), deed };
  }

  // Around it.

  say(text: string, undo?: () => void): void {
    this.snack.set({ text, action: undo && { label: 'Undo', run: undo } });
  }

  copyLink(topic: string, number?: number): void {
    const link = `https://forum.example/t/${topic}${number ? `/${number}` : ''}`;
    void navigator.clipboard?.writeText(link).catch(() => undefined);
    this.say('Link copied.');
  }

  change(id: string, patch: Partial<Topic>): void {
    this.topics.update((list) => list.map((topic) => (topic.id === id ? { ...topic, ...patch } : topic)));
  }

  private changePost(topic: string, id: string, patch: Partial<Post>): void {
    this.topics.update((list) => list.map((own) => (own.id === topic ? { ...own, posts: own.posts.map((post) => (post.id === id ? { ...post, ...patch } : post)) } : own)));
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
