import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { isRichTextEmpty, richTextMentions, richTextToPlain } from 'optimus-ext/rich-text';
import type { SnackbarMessage } from 'optimus-ext/snackbar';
import { ANSWERS, CHATS, COLLECTIONS, FOLLOWERS, FOLLOWING, HIGHLIGHTS, ME, NEWS, PEOPLE, POSTS, STORIES } from './data';
import { type Chat, type ChatMessage, type Collection, type Comment, type Highlight, type News, type Person, type Picture, type Place, type Post, type Slide, type Story, withTags } from './types';

/** The stories that play now, one person after the other. */
export interface Playing {
  readonly stories: readonly { readonly by: string; readonly name?: string; readonly slides: readonly Slide[] }[];
  readonly at: number;
}

/**
 * The photos, the people and what you do with them, in memory. Save in your own server where a method
 * changes something, and let its news come in through `hear()` and `receive()`.
 */
@Injectable()
export class PhotoStore {
  readonly me = ME;
  readonly people = signal<readonly Person[]>(PEOPLE);
  readonly posts = signal<readonly Post[]>(POSTS);
  readonly stories = signal<readonly Story[]>(STORIES);
  readonly highlights = signal<readonly Highlight[]>(HIGHLIGHTS);
  readonly collections = signal<readonly Collection[]>(COLLECTIONS);
  readonly saved = signal<readonly string[]>(COLLECTIONS.flatMap((collection) => collection.posts));
  readonly chats = signal<readonly Chat[]>(CHATS);
  readonly news = signal<readonly News[]>(NEWS);
  readonly following = signal<readonly string[]>(FOLLOWING);
  readonly followers = signal<readonly string[]>(FOLLOWERS);
  /** Whom you asked, and who did not answer yet. */
  readonly asked = signal<readonly string[]>([]);
  readonly blocked = signal<readonly string[]>([]);
  /** Posts you do not want to see. */
  readonly hidden = signal<readonly string[]>([]);
  readonly seen = signal<ReadonlySet<string>>(new Set(['s-museum-1']));

  private readonly trail = signal<readonly Place[]>([{ page: 'feed' }]);
  readonly place = computed(() => this.trail().at(-1)!);
  readonly canGoBack = computed(() => this.trail().length > 1);
  readonly openId = signal<string | null>(null);
  readonly open = computed(() => this.posts().find((post) => post.id === this.openId()) ?? null);
  /** The post that is being sent to somebody. */
  readonly sharing = signal<Post | null>(null);
  readonly playing = signal<Playing | null>(null);
  readonly creating = signal<'post' | 'story' | null>(null);
  readonly chatId = signal<string | null>(CHATS[0].id);
  readonly typing = signal<string | null>(null);
  readonly notice = signal<SnackbarMessage | null>(null);

  readonly visible = computed(() => this.posts().filter((post) => !post.archived && !this.blocked().includes(post.by) && !this.hidden().includes(post.id) && this.canSee(post.by)));
  readonly feed = computed(() => this.visible().filter((post) => !post.reel && (this.following().includes(post.by) || (post.by === ME && Date.now() - post.at < 86_400_000))).sort((a, b) => b.at - a.at));
  readonly reels = computed(() => this.visible().filter((post) => post.reel));
  /** People you may know: who follows you, or is followed by many. */
  readonly suggested = computed(() => this.people().filter((person) => person.id !== ME && !this.following().includes(person.id) && !this.blocked().includes(person.id)));
  readonly unreadChats = computed(() => this.chats().filter((chat) => chat.unread > 0).length);
  readonly unseenNews = computed(() => this.news().filter((news) => !news.seen).length);
  readonly tags = computed(() => {
    const counts = new Map<string, number>();
    for (const post of this.visible()) for (const tag of tagsOf(post)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    return [...counts].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count);
  });
  readonly places = computed(() => [...new Set(this.visible().map((post) => post.place).filter(Boolean))].map((name) => ({ name, count: this.visible().filter((post) => post.place === name).length })));
  /** For the field to write in: people by `@`, tags by `#`. */
  readonly triggers = computed(() => [
    { char: '@', options: this.people().filter((person) => person.id !== ME).map((person) => ({ value: person.id, label: person.name, description: person.handle })) },
    { char: '#', options: this.tags().map(({ tag, count }) => ({ value: tag, label: tag, description: `${count} ${count === 1 ? 'photo' : 'photos'}` })) },
  ]);

  private readonly timers = new Set<ReturnType<typeof setTimeout>>();
  private readonly addresses: string[] = [];
  private readonly made = signal(0);

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.timers.forEach(clearTimeout);
      this.addresses.forEach((address) => URL.revokeObjectURL(address));
    });
  }

  // ---------------------------------------------------------------- around

  go(page: Place['page'], id?: string): void {
    this.openId.set(null);
    const next: Place = { page, id };
    // The main pages start over; a profile, a tag or a place can be left again.
    this.trail.update((trail) => (['profile', 'tag', 'place'].includes(page) && !(page === 'profile' && id === ME) ? [...trail, next] : [next]));
  }

  back(): void {
    this.trail.update((trail) => (trail.length > 1 ? trail.slice(0, -1) : trail));
  }

  visit(id: string): void {
    this.playing.set(null);
    this.go('profile', id);
  }

  /** A person or tag that was pressed in a text. */
  openMention({ char, id }: { readonly char: string; readonly id: string }): void {
    if (char === '#') this.go('tag', id);
    else this.visit(id);
  }

  person(id: string): Person {
    return this.people().find((person) => person.id === id) ?? { id, name: 'Somebody', handle: id, followers: 0, follows: 0 };
  }

  canSee(id: string): boolean {
    return id === ME || !this.person(id).closed || this.following().includes(id);
  }

  say(text: string, undo?: () => void): void {
    this.notice.set({ text, action: undo && { label: 'Undo', run: undo } });
  }

  // ---------------------------------------------------------------- people

  follow(id: string): void {
    const person = this.person(id);
    if (this.following().includes(id)) {
      this.following.update((ids) => ids.filter((own) => own !== id));
      this.count(id, 'followers', -1);
      this.count(ME, 'follows', -1);
      this.say(`You no longer follow ${person.name}`, () => this.follow(id));
    } else if (this.asked().includes(id)) this.asked.update((ids) => ids.filter((own) => own !== id));
    else if (person.closed) {
      this.asked.update((ids) => [...ids, id]);
      this.later(7000, () => {
        if (!this.asked().includes(id)) return;
        this.asked.update((ids) => ids.filter((own) => own !== id));
        this.accept(id);
        this.say(`${person.name} lets you follow them`);
      });
    } else this.accept(id);
  }

  /** `Follow`, `Following` or `Asked`: what the button says. */
  relation(id: string): string {
    if (this.following().includes(id)) return 'Following';
    if (this.asked().includes(id)) return 'Asked';
    return this.followers().includes(id) ? 'Follow back' : 'Follow';
  }

  block(id: string): void {
    const following = this.following();
    this.blocked.update((ids) => [...ids, id]);
    this.following.set(following.filter((own) => own !== id));
    this.go('feed');
    this.say(`${this.person(id).name} is blocked`, () => {
      this.blocked.update((ids) => ids.filter((own) => own !== id));
      this.following.set(following);
    });
  }

  /** Somebody who asked to follow you. */
  answer(news: News, yes: boolean): void {
    if (yes) {
      this.followers.update((ids) => [...ids, news.by]);
      this.count(ME, 'followers', 1);
    }
    this.news.update((all) => (yes ? all.map((own) => (own.id === news.id ? { ...own, kind: 'follow' as const, seen: true } : own)) : all.filter((own) => own.id !== news.id)));
  }

  removeFollower(id: string): void {
    this.followers.update((ids) => ids.filter((own) => own !== id));
    this.count(ME, 'followers', -1);
  }

  setProfile(change: Partial<Person>): void {
    this.people.update((people) => people.map((person) => (person.id === ME ? { ...person, ...change } : person)));
  }

  // ---------------------------------------------------------------- posts

  /** Likes, or takes it back; a double click only ever likes. */
  like(post: Post, only = false): void {
    if (only && post.liked) return;
    this.change(post.id, { liked: !post.liked, likes: post.likes + (post.liked ? -1 : 1) });
  }

  save(post: Post): void {
    if (this.saved().includes(post.id)) {
      const collections = this.collections();
      this.saved.update((ids) => ids.filter((id) => id !== post.id));
      this.collections.update((all) => all.map((own) => ({ ...own, posts: own.posts.filter((id) => id !== post.id) })));
      this.say('No longer saved', () => {
        this.saved.update((ids) => [post.id, ...ids]);
        this.collections.set(collections);
      });
    } else {
      this.saved.update((ids) => [post.id, ...ids]);
      this.say('Saved, only you see it');
    }
  }

  /** The collections a post is in; being in one saves it as well. */
  collect(post: Post, ids: readonly string[]): void {
    this.collections.update((all) => all.map((own) => ({ ...own, posts: ids.includes(own.id) ? [...new Set([post.id, ...own.posts])] : own.posts.filter((id) => id !== post.id) })));
    if (ids.length && !this.saved().includes(post.id)) this.saved.update((saved) => [post.id, ...saved]);
  }

  addCollection(name: string): string {
    const id = this.newId('collection');
    this.collections.update((all) => [...all, { id, name, posts: [] }]);
    return id;
  }

  comment(post: Post, html: string, under?: string): void {
    if (isRichTextEmpty(html)) return;
    const comment: Comment = { id: this.newId('comment'), by: ME, at: Date.now(), html: withTags(html), likes: 0, under };
    this.change(post.id, { comments: [...post.comments, comment] });
    // Who is named, or whose photo it is, says something back.
    const other = richTextMentions(html).find((mention) => mention.char === '@' && ANSWERS[mention.id])?.id ?? (post.by === ME ? undefined : post.by);
    if (other) this.later(6000, () => this.hear(post.id, other, comment));
  }

  /** Somebody likes your comment and answers it. */
  hear(postId: string, by: string, to: Comment): void {
    const post = this.posts().find((own) => own.id === postId);
    if (!post?.comments.some((own) => own.id === to.id)) return;
    const answer: Comment = { id: this.newId('comment'), by, at: Date.now(), html: `<p>${ANSWERS[by] ?? 'Thank you!'}</p>`, likes: 0, under: to.under ?? to.id };
    this.change(postId, { comments: [...post.comments.map((own) => (own.id === to.id ? { ...own, likes: own.likes + 1 } : own)), answer] });
    this.tell({ kind: 'comment', by, post: postId, text: richTextToPlain(answer.html) });
  }

  likeComment(post: Post, comment: Comment): void {
    this.change(post.id, { comments: post.comments.map((own) => (own.id === comment.id ? { ...own, liked: !own.liked, likes: own.likes + (own.liked ? -1 : 1) } : own)) });
  }

  dropComment(post: Post, comment: Comment): void {
    const { comments } = post;
    this.change(post.id, { comments: comments.filter((own) => own.id !== comment.id && own.under !== comment.id) });
    this.say('Comment deleted', () => this.change(post.id, { comments }));
  }

  archive(post: Post): void {
    this.change(post.id, { archived: !post.archived });
    this.openId.set(null);
    this.say(post.archived ? 'Back on your profile' : 'Only you see it now, under Archive', () => this.change(post.id, { archived: post.archived }));
  }

  drop(post: Post): void {
    const posts = this.posts();
    this.openId.set(null);
    this.posts.set(posts.filter((own) => own.id !== post.id));
    this.say('Photo deleted', () => this.posts.set(posts));
  }

  hide(post: Post): void {
    this.hidden.update((ids) => [...ids, post.id]);
    this.openId.set(null);
    this.say('You see fewer of these', () => this.hidden.update((ids) => ids.filter((id) => id !== post.id)));
  }

  publish(post: Pick<Post, 'pictures' | 'ratio' | 'place' | 'caption' | 'people' | 'hideLikes' | 'noComments'>): void {
    const id = this.newId('post');
    this.posts.update((posts) => [{ id, by: ME, at: Date.now(), likes: 0, comments: [], ...post, caption: withTags(post.caption) }, ...posts]);
    this.creating.set(null);
    this.go('feed');
    this.say('Your photo is on the feed');
    ['lena', 'bo', 'ada'].forEach((by, index) => this.later(4000 + index * 3000, () => this.likedBy(id, by)));
  }

  /** The address of a file or a drawing, given free when the app closes. */
  address(file: Blob): string {
    const address = URL.createObjectURL(file);
    this.addresses.push(address);
    return address;
  }

  change(id: string, patch: Partial<Post>): void {
    this.posts.update((posts) => posts.map((post) => (post.id === id ? { ...post, ...patch } : post)));
  }

  // ---------------------------------------------------------------- stories

  storyOf(id: string): Story | undefined {
    return this.stories().find((story) => story.by === id && story.slides.length > 0);
  }

  isSeen(story: Story): boolean {
    return story.slides.every((slide) => this.seen().has(slide.id));
  }

  /** Plays from this person on, through the row as it is. */
  play(by: string): void {
    const stories = by === ME ? [this.storyOf(ME)!] : this.row().filter((story) => story.by !== ME);
    this.playing.set({ stories, at: Math.max(0, stories.findIndex((story) => story.by === by)) });
  }

  playHighlight(highlight: Highlight): void {
    this.playing.set({ stories: [highlight], at: 0 });
  }

  /** You first, then what you did not see yet. */
  readonly row = computed(() => {
    const others = this.stories().filter((story) => story.by !== ME && story.slides.length && !this.blocked().includes(story.by) && this.following().includes(story.by));
    const mine = this.storyOf(ME);
    return [...(mine ? [mine] : []), ...others.filter((story) => !this.isSeen(story)), ...others.filter((story) => this.isSeen(story))];
  });

  look(slide: Slide): void {
    if (!this.seen().has(slide.id)) this.seen.update((seen) => new Set([...seen, slide.id]));
  }

  addSlide(picture: Picture): void {
    const slide: Slide = { id: this.newId('slide'), at: Date.now(), picture, seenBy: [] };
    this.stories.update((stories) => (stories.some((story) => story.by === ME) ? stories.map((story) => (story.by === ME ? { ...story, slides: [...story.slides, slide] } : story)) : [{ by: ME, slides: [slide] }, ...stories]));
    this.creating.set(null);
    this.say('Added to your story, for a day');
    this.later(5000, () => this.patchSlide(slide.id, (own) => ({ ...own, seenBy: ['lena'] })));
  }

  dropSlide(slide: Slide): void {
    const stories = this.stories();
    this.stories.set(stories.map((story) => ({ ...story, slides: story.slides.filter((own) => own.id !== slide.id) })));
    this.say('Gone from your story', () => this.stories.set(stories));
  }

  likeSlide(slide: Slide): void {
    this.patchSlide(slide.id, (own) => ({ ...own, liked: !own.liked }));
  }

  keep(slide: Slide, name: string): void {
    this.highlights.update((all) => (all.some((own) => own.by === ME && own.name === name) ? all.map((own) => (own.by === ME && own.name === name ? { ...own, slides: [...own.slides, slide] } : own)) : [...all, { id: this.newId('highlight'), by: ME, name, slides: [slide] }]));
    this.say(`Kept in ${name}, on your profile`);
  }

  patchSlide(id: string, change: (slide: Slide) => Slide): void {
    this.stories.update((stories) => stories.map((story) => ({ ...story, slides: story.slides.map((own) => (own.id === id ? change(own) : own)) })));
  }

  // ---------------------------------------------------------------- messages

  readonly chat = computed(() => this.chats().find((chat) => chat.id === this.chatId()) ?? null);

  nameOf(chat: Chat): string {
    return chat.people.map((id) => (chat.people.length > 1 ? this.person(id).name.split(' ')[0] : this.person(id).name)).join(', ');
  }

  openChat(id: string | null): void {
    this.chatId.set(id);
    if (id) this.changeChat(id, { unread: 0 });
  }

  /** The chat with these people, made when there is none. */
  chatWith(people: readonly string[]): string {
    const same = this.chats().find((chat) => chat.people.length === people.length && people.every((id) => chat.people.includes(id)));
    if (same) return same.id;
    const id = this.newId('chat');
    this.chats.update((chats) => [{ id, people, unread: 0, messages: [] }, ...chats]);
    return id;
  }

  talkTo(id: string): void {
    this.go('messages');
    this.openChat(this.chatWith([id]));
  }

  send(chatId: string, message: Partial<Pick<ChatMessage, 'html' | 'post' | 'quote' | 'picture'>>): void {
    this.put(chatId, { id: this.newId('message'), authorId: ME, sentAt: new Date().toISOString(), html: '', ...message });
    const [other] = this.chats().find((chat) => chat.id === chatId)?.people ?? [];
    this.later(1500, () => this.typing.set(chatId));
    this.later(4500, () => {
      this.typing.set(null);
      this.receive(chatId, other, `<p>${ANSWERS[other] ?? 'Nice!'}</p>`);
    });
  }

  receive(chatId: string, by: string, html: string): void {
    this.put(chatId, { id: this.newId('message'), authorId: by, sentAt: new Date().toISOString(), html });
    if (this.place().page === 'messages' && this.chatId() === chatId) return;
    this.changeChat(chatId, { unread: (this.chats().find((chat) => chat.id === chatId)?.unread ?? 0) + 1 });
  }

  likeMessage(chat: Chat, message: ChatMessage): void {
    this.changeChat(chat.id, { messages: chat.messages.map((own) => (own.id === message.id ? { ...own, liked: !own.liked } : own)) });
  }

  unsend(chat: Chat, message: ChatMessage): void {
    this.changeChat(chat.id, { messages: chat.messages.filter((own) => own.id !== message.id) });
  }

  dropChat(chat: Chat): void {
    const chats = this.chats();
    this.chats.set(chats.filter((own) => own.id !== chat.id));
    this.chatId.set(null);
    this.say('Conversation deleted', () => this.chats.set(chats));
  }

  changeChat(id: string, change: Partial<Chat>): void {
    this.chats.update((chats) => chats.map((chat) => (chat.id === id ? { ...chat, ...change } : chat)));
  }

  // ---------------------------------------------------------------- inside

  /** News for you, unless it is about yourself. */
  tell(news: Omit<News, 'id' | 'at'>): void {
    this.news.update((all) => [{ id: this.newId('news'), at: Date.now(), ...news }, ...all]);
  }

  private likedBy(id: string, by: string): void {
    const post = this.posts().find((own) => own.id === id);
    if (!post) return;
    this.change(id, { likes: post.likes + 1 });
    this.tell({ kind: 'like', by, post: id });
  }

  private accept(id: string): void {
    this.following.update((ids) => [...ids, id]);
    this.count(id, 'followers', 1);
    this.count(ME, 'follows', 1);
  }

  private count(id: string, what: 'followers' | 'follows', by: number): void {
    this.people.update((people) => people.map((person) => (person.id === id ? { ...person, [what]: person[what] + by } : person)));
  }

  /** The newest chat is on top. */
  private put(chatId: string, message: ChatMessage): void {
    this.chats.update((chats) => {
      const chat = chats.find((own) => own.id === chatId);
      return chat ? [{ ...chat, messages: [...chat.messages, message] }, ...chats.filter((own) => own.id !== chatId)] : chats;
    });
  }

  private later(time: number, run: () => void): void {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      run();
    }, time);
    this.timers.add(timer);
  }

  private newId(kind: string): string {
    return `new-${kind}-${this.next()}`;
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}

export function tagsOf(post: Post): readonly string[] {
  return [...new Set([post.caption, ...post.comments.map((comment) => comment.html)].flatMap((html) => richTextMentions(html).filter((mention) => mention.char === '#').map((mention) => mention.id)))];
}
