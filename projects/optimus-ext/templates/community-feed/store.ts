import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import type { NotificationItem } from 'optimus-ext/notification-list';
import type { RichTextMention } from 'optimus-ext/rich-text';
import type { SnackbarMessage } from 'optimus-ext/snackbar';
import type { VoteValue } from 'optimus-ext/vote';
import { COMMUNITIES } from './data';
import { type Awards, type Comment, type Community, HOUR, type Order, type Place, type Post, short, sortPosts, total } from './model';
import { ME } from './people';
import { ARRIVING, POSTS } from './posts';

/** Which posts of a community you hear about. */
export type Bell = 'all' | 'best' | 'off';
export interface CustomFeed {
  readonly id: string;
  readonly name: string;
  readonly communities: readonly string[];
}
export interface Deed {
  readonly at: number;
  readonly who: string;
  readonly text: string;
  readonly community: string;
}
/** Something in the queue of a moderator: a post, or a comment under it. */
export interface Case {
  readonly post: Post;
  readonly comment: Comment | null;
}
type Target = { readonly post: string; readonly comment?: string };
/** What the dialog asks about: why you report something, or why you remove it. */
export interface Asking {
  readonly what: 'report' | 'remove';
  readonly post: string;
  readonly comment?: string;
}
export type NewsItem = NotificationItem & { readonly place: Place };

/** Everything the pages read, and every change they make, in memory. Your API goes here. */
@Injectable()
export class Feed {
  readonly place = signal<Place>({ page: 'feed', id: 'home' });
  readonly communities = signal<readonly Community[]>(COMMUNITIES);
  readonly posts = signal<readonly Post[]>(POSTS);
  /** What you joined, and what you hear about it. */
  readonly joined = signal<Readonly<Record<string, Bell>>>({ cycling: 'best', plants: 'all', stars: 'off', cooking: 'best', letters: 'off' });
  readonly customFeeds = signal<readonly CustomFeed[]>([{ id: 'outside', name: 'Outside', communities: ['cycling', 'birds', 'stars'] }]);
  readonly following = signal<ReadonlySet<string>>(new Set(['lena', 'joost']));
  readonly blocked = signal<ReadonlySet<string>>(new Set());
  readonly recent = signal<readonly string[]>(['maps', 'plants']);
  readonly order = signal<Order>('best');
  readonly days = signal(7);
  readonly view = signal<'cards' | 'compact'>('cards');
  readonly about = signal('Plants on the sill, bike in the hall.');
  readonly snack = signal<SnackbarMessage | null>(null);
  readonly arrived = signal<readonly Post[]>([]);
  readonly log = signal<readonly Deed[]>([]);
  readonly asking = signal<Asking | null>(null);
  /** The post you are changing. */
  readonly editing = signal<string | null>(null);
  /** What you are typing under a post or a comment, by its id. */
  readonly typed = signal<Readonly<Record<string, string>>>({});
  readonly news = signal<readonly NewsItem[]>([
    { id: 'n1', title: 'joost answered you in House plants', body: 'My fern turns brown at the tips. Too dry, or too much water?', time: new Date(Date.now() - HOUR).toISOString(), read: false, source: 'Reply', icon: 'pi pi-reply', severity: 'secondary', place: { page: 'post', id: 'fern' } },
    { id: 'n2', title: '3 things to look at in House plants', body: 'Reports from members', time: new Date(Date.now() - 3 * HOUR).toISOString(), read: false, source: 'Moderation', icon: 'pi pi-shield', severity: 'warn', place: { page: 'community', id: 'plants', part: 'queue' } },
    { id: 'n3', title: 'Your post got 50 votes', body: 'Swap day in January: what do you bring?', time: new Date(Date.now() - 30 * HOUR).toISOString(), read: true, source: 'Votes', icon: 'pi pi-arrow-up', severity: 'secondary', place: { page: 'post', id: 'swap' } },
    { id: 'n4', title: 'lena posted in Cycling', body: 'Through the dunes in the last light', time: new Date(Date.now() - 4 * HOUR).toISOString(), read: true, source: 'Following', icon: 'pi pi-user', severity: 'secondary', place: { page: 'post', id: 'dunes' } },
  ]);
  readonly unread = computed(() => this.news().filter((item) => !item.read).length);
  readonly moderated = computed(() => this.communities().filter((own) => own.moderators.includes(ME)));

  private readonly past = signal<readonly Place[]>([]);
  readonly canGoBack = computed(() => this.past().length > 0);
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();
  private readonly made = signal(0);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach(clearTimeout));
    this.later(() => this.arrived.set(ARRIVING()), 10_000);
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
    this.show(place);
  }

  /** Somebody who is named in a text. */
  goTo({ id }: RichTextMention): void {
    this.go({ page: 'user', name: id, tab: 'overview' });
  }

  back(): void {
    const last = this.past().at(-1);
    this.past.update((past) => past.slice(0, -1));
    this.show(last ?? { page: 'feed', id: 'home' });
  }

  private show(place: Place): void {
    this.place.set(place);
    this.editing.set(null);
    const community = place.page === 'community' ? place.id : place.page === 'post' ? this.post(place.id)?.community : null;
    if (community) this.recent.update((list) => [community, ...list.filter((id) => id !== community)].slice(0, 4));
    if (place.page === 'post') this.patch(place.id, { seen: true });
  }

  post(id: string): Post | undefined {
    return this.posts().find((post) => post.id === id);
  }

  community(id: string): Community | undefined {
    return this.communities().find((own) => own.id === id);
  }

  moderates(community: string): boolean {
    return !!this.community(community)?.moderators.includes(ME);
  }

  /** Whether you may read it: not removed, not hidden, not by somebody you blocked. */
  visible(post: Post): boolean {
    return !post.removed && !post.hidden && !this.blocked().has(post.author);
  }

  /** The posts of home, popular, all or one of your own feeds, in the chosen order. */
  feed(id: string): readonly Post[] {
    const custom = this.customFeeds().find((own) => own.id === id);
    const inFeed = (post: Post) => (id === 'home' ? post.community in this.joined() || this.following().has(post.author) : id === 'popular' ? total(post) > 150 : custom ? custom.communities.includes(post.community) : true);
    return sortPosts(this.posts().filter((post) => this.visible(post) && inFeed(post)), this.order(), this.days());
  }

  // Votes, saving and hiding.

  vote(id: string, vote: VoteValue): void {
    this.patch(id, { vote });
  }

  save(id: string): void {
    const saved = !this.post(id)?.saved;
    this.patch(id, { saved });
    this.say(saved ? 'Saved. You find it on your page.' : 'No longer saved.', () => this.patch(id, { saved: !saved }));
  }

  hide(id: string): void {
    this.patch(id, { hidden: true });
    this.say('Post hidden.', () => this.patch(id, { hidden: false }));
  }

  choose(id: string, option: string): void {
    const poll = this.post(id)?.poll;
    if (poll && poll.ends > Date.now()) this.patch(id, { poll: { ...poll, mine: poll.mine === option ? null : option } });
  }

  award(target: Target, award: string): void {
    const add = (awards: Awards | undefined): Awards => ({ ...awards, [award]: (awards?.[award] ?? 0) + 1 });
    const { post, comment } = this.find(target);
    if (comment) this.patchComment(target.post, comment.id, { awards: add(comment.awards) });
    else if (post) this.patch(post.id, { awards: add(post.awards) });
    this.say(`Award given to ${(comment ?? post)?.author}.`, () => (comment ? this.patchComment(target.post, comment.id, { awards: comment.awards }) : this.patch(target.post, { awards: post?.awards })));
  }

  report(target: Target, reason: string): void {
    const { post, comment } = this.find(target);
    const reports = [...((comment ?? post)?.reports ?? []), reason];
    if (comment) this.patchComment(target.post, comment.id, { reports });
    else this.patch(target.post, { reports });
    this.say('Thank you. The moderators will look at it.');
  }

  // Writing.

  publish(post: Omit<Post, 'id' | 'author' | 'at' | 'score' | 'vote' | 'comments'>): string {
    const id = `post-${this.next()}`;
    this.posts.update((list) => [{ ...post, id, author: ME, at: Date.now(), score: 0, vote: 1, comments: [], seen: true }, ...list]);
    return id;
  }

  edit(id: string, html: string): void {
    if (this.post(id)?.html !== html) this.patch(id, { html, edited: true });
  }

  /** Takes your post away; everybody who had it open sees that it is gone. */
  remove(id: string): void {
    const before = this.posts();
    this.posts.update((list) => list.filter((post) => post.id !== id));
    if (this.place().page === 'post') this.back();
    this.say('Post deleted.', () => this.posts.set(before));
  }

  answer(id: string, parentId: string | null, html: string): string {
    const comment: Comment = { id: `comment-${this.next()}`, parentId, author: ME, at: Date.now(), html, score: 0, vote: 1 };
    const post = this.post(id);
    if (!post) return comment.id;
    this.patch(id, { comments: [...post.comments, comment] });
    const other = post.author === ME ? 'joost' : post.author;
    // Now and then somebody answers while you are still there.
    if (this.made() % 2) this.later(() => this.replied(id, comment.id, other), 7000);
    return comment.id;
  }

  private replied(id: string, parentId: string, author: string): void {
    const post = this.post(id);
    if (!post) return;
    this.patch(id, { comments: [...post.comments, { id: `comment-${this.next()}`, parentId, author, at: Date.now(), html: '<p>Good point. I had not looked at it that way.</p>', score: 1, vote: 0 }] });
    this.news.update((list) => [{ id: `news-${this.made()}`, title: `${author} answered you`, body: post.title, time: new Date().toISOString(), read: false, source: 'Reply', icon: 'pi pi-reply', severity: 'secondary', place: { page: 'post', id } }, ...list]);
  }

  editComment(post: string, id: string, html: string): void {
    this.patchComment(post, id, { html, edited: true });
  }

  /** The words go, the replies stay. */
  removeComment(post: string, id: string): void {
    const before = this.find({ post, comment: id }).comment;
    this.patchComment(post, id, { author: null });
    this.say('Comment deleted.', () => before && this.patchComment(post, id, { author: before.author }));
  }

  patchComment(post: string, id: string, patch: Partial<Comment>): void {
    this.posts.update((list) => list.map((own) => (own.id === post ? { ...own, comments: own.comments.map((comment) => (comment.id === id ? { ...comment, ...patch } : comment)) } : own)));
  }

  /** Fetches the replies that wait behind "more replies". */
  loadReplies(post: string, parentId: string): void {
    for (const comment of this.post(post)?.comments ?? []) if (comment.parentId === parentId && comment.later) this.patchComment(post, comment.id, { later: false });
  }

  // Communities and people.

  /** How many are in it, you included. */
  members(id: string): string {
    const count = (this.community(id)?.members ?? 0) + (id in this.joined() ? 1 : 0);
    return `${short(count)} ${count === 1 ? 'member' : 'members'}`;
  }

  join(id: string): void {
    const before = this.joined();
    if (!(id in before)) return this.joined.set({ ...before, [id]: 'best' });
    const { [id]: _, ...rest } = before;
    this.joined.set(rest);
    this.say(`You left ${this.community(id)?.name}.`, () => this.joined.set(before));
  }

  create(name: string, about: string, hue: number, closed: boolean): string {
    const id = `${name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')}-${this.next()}`;
    this.communities.update((list) => [...list, { id, name, about, hue, closed, members: 0, online: 1, made: 0, moderators: [ME], pinned: [], flairs: [], rules: [] }]);
    this.joined.update((joined) => ({ ...joined, [id]: 'all' }));
    return id;
  }

  change(id: string, patch: Partial<Community>): void {
    this.communities.update((list) => list.map((own) => (own.id === id ? { ...own, ...patch } : own)));
  }

  keepFeed(feed: CustomFeed): void {
    this.customFeeds.update((list) => (list.some((own) => own.id === feed.id) ? list.map((own) => (own.id === feed.id ? feed : own)) : [...list, feed]));
  }

  dropFeed(id: string): void {
    const before = this.customFeeds();
    this.customFeeds.set(before.filter((own) => own.id !== id));
    if (this.place().page === 'feed') this.show({ page: 'feed', id: 'home' });
    this.say('Feed deleted.', () => this.customFeeds.set(before));
  }

  follow(name: string): void {
    this.following.update((set) => toggled(set, name));
  }

  block(name: string): void {
    const on = !this.blocked().has(name);
    this.blocked.update((set) => toggled(set, name));
    this.say(on ? `You no longer see what ${name} writes.` : `You see ${name} again.`, () => this.blocked.update((set) => toggled(set, name)));
  }

  // Moderating.

  /** What members reported and nobody looked at yet, the most reported first. */
  queue(community: string): readonly Case[] {
    const own = this.posts().filter((post) => post.community === community);
    const posts: Case[] = own.filter((post) => post.reports?.length && !post.removed).map((post) => ({ post, comment: null }));
    const comments: Case[] = own.flatMap((post) => post.comments.filter((comment) => comment.reports?.length && !comment.removed).map((comment) => ({ post, comment })));
    return [...posts, ...comments].sort((a, b) => ((b.comment ?? b.post).reports?.length ?? 0) - ((a.comment ?? a.post).reports?.length ?? 0));
  }

  removed(community: string): readonly Case[] {
    return this.posts().filter((post) => post.community === community).flatMap((post) => [...(post.removed ? [{ post, comment: null }] : []), ...post.comments.filter((comment) => comment.removed).map((comment) => ({ post, comment }))]);
  }

  /** Keeps it, or takes it away with a `reason`; both empty the reports. */
  judge(target: Target, reason: string | null): void {
    const { post, comment } = this.find(target);
    if (!post) return;
    const own = comment ?? post;
    const back = { reports: own.reports, removed: own.removed };
    const next = { reports: [], removed: reason ?? undefined };
    const set = (patch: Partial<Comment> & Partial<Post>) => (comment ? this.patchComment(post.id, comment.id, patch) : this.patch(post.id, patch));
    const before = this.log();
    set(next);
    this.note(post.community, `${reason ? 'removed' : 'approved'} ${comment ? `a comment by ${comment.author}` : `"${post.title}"`}${reason ? `: ${reason}` : ''}`);
    this.say(reason ? 'Removed. The writer gets the reason.' : 'Approved.', () => {
      set(back);
      this.log.set(before);
    });
  }

  lock(id: string): void {
    const post = this.post(id)!;
    this.patch(id, { locked: !post.locked });
    this.note(post.community, `${post.locked ? 'opened' : 'closed'} the comments of "${post.title}"`);
  }

  pin(id: string): void {
    const post = this.post(id)!;
    const pinned = this.community(post.community)?.pinned ?? [];
    this.change(post.community, { pinned: pinned.includes(id) ? pinned.filter((own) => own !== id) : [...pinned, id] });
  }

  private note(community: string, text: string): void {
    this.log.update((log) => [{ at: Date.now(), who: ME, text, community }, ...log]);
  }

  // Around it.

  showArrived(): void {
    this.posts.update((list) => [...this.arrived(), ...list]);
    this.arrived.set([]);
  }

  read(id?: string): void {
    this.news.update((list) => list.map((item) => (!id || item.id === id ? { ...item, read: true } : item)));
  }

  /** Votes on what somebody wrote here, and what they had before. */
  karmaOf(name: string, before: number): { readonly posts: number; readonly comments: number } {
    const posts = this.posts().filter((post) => post.author === name).reduce((sum, post) => sum + total(post), 0);
    const comments = this.posts().flatMap((post) => post.comments).filter((comment) => comment.author === name).reduce((sum, comment) => sum + total(comment), 0);
    return { posts: posts + Math.round(before * 0.6), comments: comments + Math.round(before * 0.4) };
  }

  copyLink(path: string): void {
    void navigator.clipboard?.writeText(`https://community.example/${path}`).catch(() => undefined);
    this.say('Link copied.');
  }

  say(text: string, undo?: () => void): void {
    this.snack.set({ text, action: undo && { label: 'Undo', run: undo } });
  }

  patch(id: string, patch: Partial<Post>): void {
    this.posts.update((list) => list.map((post) => (post.id === id ? { ...post, ...patch } : post)));
  }

  private find(target: Target): { readonly post?: Post; readonly comment?: Comment } {
    const post = this.post(target.post);
    return { post, comment: post?.comments.find((own) => own.id === target.comment) };
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}

const toggled = (set: ReadonlySet<string>, id: string): ReadonlySet<string> => new Set(set.has(id) ? [...set].filter((own) => own !== id) : [...set, id]);
