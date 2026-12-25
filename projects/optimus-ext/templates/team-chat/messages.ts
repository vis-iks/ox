import { Injectable, computed, inject, signal } from '@angular/core';
import { type ReactionEvent, withReaction } from 'optimus-ext/reactions';
import { plainToRichText, richTextToPlain } from 'optimus-ext/rich-text';
import { ANSWERS, MESSAGES, READ_UNTIL, ago, olderPage } from './data';
import { type ChatFile, type ChatMessage, ME, type Poll, type RoomGroup, namesMe, withVote } from './model';
import { Places } from './places';
import { Timers } from './timers';

/** A message with where it was said; `rootId` for an answer in a thread. */
export interface Found {
  readonly roomId: string;
  readonly message: ChatMessage;
  readonly rootId?: string;
}
/** What you send: words, files or a poll. */
export interface Draft {
  readonly html: string;
  readonly files?: readonly ChatFile[];
  readonly poll?: Poll;
  readonly replyTo?: string;
  readonly forwarded?: string;
}

/** Everything that was said, what you read of it, and what you are about to say. */
@Injectable()
export class Messages {
  private readonly places = inject(Places);
  private readonly timers = inject(Timers);

  readonly all = signal<Readonly<Record<string, readonly ChatMessage[]>>>(MESSAGES);
  /** What you had typed, per channel or thread. */
  readonly drafts = signal<Readonly<Record<string, string>>>({});
  /** The message you answer, per channel. */
  readonly replying = signal<Readonly<Record<string, string>>>({});
  readonly editing = signal<string | null>(null);
  /** Who types now, per channel or thread. */
  readonly typing = signal<Readonly<Record<string, readonly string[]>>>({});
  readonly loadingOlder = signal(false);
  /** The last thing somebody else said, for a notification. */
  readonly heard = signal<Found | null>(null);
  private readonly pages = signal<Readonly<Record<string, number>>>({});
  /** Until when you read each channel. */
  private readonly read = signal<Readonly<Record<string, string>>>(Object.fromEntries(Object.entries(READ_UNTIL).map(([id, minutes]) => [id, ago(minutes)])));
  /** Where the line with "new" stands in the open channel. */
  private readonly fresh = signal<{ readonly roomId: string; readonly since: string } | null>(null);
  /** A channel you marked as unread stays that way while it is open. */
  private readonly held = signal<string | null>(null);
  private readonly started = new Date().toISOString();
  private readonly made = signal(0);
  private readonly spoken = signal(0);

  readonly shown = computed(() => this.of(this.places.roomId()));
  readonly hasOlder = computed(() => this.places.roomId() === 'general' && (this.pages()['general'] ?? 0) < 3);
  /** How many of the last messages stand under the line with "new". */
  readonly newCount = computed(() => {
    const fresh = this.fresh();
    return fresh?.roomId === this.places.roomId() ? this.shown().filter((message) => message.authorId !== ME && !message.system && message.sentAt > fresh.since).length : 0;
  });
  readonly pins = computed(() => this.shown().filter((message) => message.pinned));
  readonly threads = computed(() => this.shown().filter((message) => message.answers?.length));
  /** Every message everywhere, answers too, newest first. */
  readonly everything = computed<readonly Found[]>(() =>
    Object.entries(this.all())
      .filter(([roomId]) => this.places.roomOf(roomId))
      .flatMap(([roomId, messages]) => messages.filter((message) => !message.system).flatMap((message) => [{ roomId, message }, ...(message.answers ?? []).map((answer) => ({ roomId, message: answer, rootId: message.id }))]))
      .sort((a, b) => b.message.sentAt.localeCompare(a.message.sentAt)),
  );
  /** Where somebody named you or answered you. */
  readonly mentions = computed(() => {
    const mine = new Set(this.everything().filter(({ message }) => message.authorId === ME).map(({ message }) => message.id));
    return this.everything().filter(({ message }) => namesMe(message) || (message.authorId !== ME && message.replyTo !== undefined && mine.has(message.replyTo)));
  });
  readonly newMentions = computed(() => this.mentions().filter((found) => this.isNew(found)).length);
  /** The channels of the open space, with what is new in them. */
  readonly groups = computed<readonly RoomGroup[]>(() => (this.places.space()?.groups ?? []).map((group) => ({ ...group, channels: group.channels.map((room) => ({ ...room, ...this.news(room.id) })) })));

  constructor() {
    this.open(this.places.roomId());
  }

  of(roomId: string): readonly ChatMessage[] {
    return this.all()[roomId] ?? [];
  }

  find(id: string): Found | undefined {
    return this.everything().find(({ message }) => message.id === id);
  }

  isNew({ roomId, message }: Found): boolean {
    return message.authorId !== ME && message.sentAt > (this.read()[roomId] ?? this.started) && (roomId !== this.places.roomId() || this.held() === roomId);
  }

  /** What is new in a channel: anything at all, and how often you were named. In a conversation every message is for you. */
  news(roomId: string): { readonly unread: boolean; readonly mentions: number } {
    const fresh = this.of(roomId).filter((message) => !message.system && this.isNew({ roomId, message }));
    return { unread: fresh.length > 0, mentions: this.places.roomOf(roomId)?.kind === 'person' ? fresh.length : fresh.filter(namesMe).length };
  }

  /** Opens a channel: what is new gets a line above it, and counts as read. */
  open(roomId: string): void {
    const since = this.read()[roomId] ?? this.started;
    if (roomId !== this.places.roomId()) this.leave();
    this.places.show(roomId);
    this.fresh.set(this.of(roomId).some((message) => message.authorId !== ME && message.sentAt > since) ? { roomId, since } : null);
  }

  /** What stood on the screen was read, unless you said it was not. */
  private leave(): void {
    if (this.held() !== this.places.roomId()) this.markRead(this.places.roomId());
    this.held.set(null);
    this.editing.set(null);
  }

  markRead(roomId: string): void {
    if (this.held() === roomId) this.held.set(null);
    this.read.update((read) => ({ ...read, [roomId]: new Date().toISOString() }));
  }

  /** From this message on it is new again. */
  markUnread(message: ChatMessage): void {
    const roomId = this.places.roomId();
    const since = new Date(Date.parse(message.sentAt) - 1).toISOString();
    this.read.update((read) => ({ ...read, [roomId]: since }));
    this.held.set(roomId);
    this.fresh.set({ roomId, since });
  }

  draft(key: string, html: string): void {
    this.drafts.update((drafts) => ({ ...drafts, [key]: html }));
  }

  reply(roomId: string, id: string | null): void {
    this.replying.update((replying) => (id ? { ...replying, [roomId]: id } : Object.fromEntries(Object.entries(replying).filter(([own]) => own !== roomId))));
  }

  /** Sends to a channel, or with `rootId` to the thread of a message. */
  send(roomId: string, draft: Draft, rootId?: string): string {
    const message: ChatMessage = { id: `new-${this.next()}`, authorId: ME, sentAt: new Date().toISOString(), sending: true, ...draft };
    this.put(roomId, message, rootId);
    if (this.fresh()?.roomId === roomId && !rootId) this.fresh.set(null);
    if (this.places.roomOf(roomId)?.kind === 'person') this.places.raise(roomId);
    this.timers.after(350, () => this.change(message.id, { sending: false }));
    this.answer(roomId, rootId);
    return message.id;
  }

  /** A note of the app itself: somebody pinned something, the topic changed. */
  tell(roomId: string, text: string): void {
    this.put(roomId, { id: `note-${this.next()}`, authorId: 'app', html: '', text, system: true, sentAt: new Date().toISOString() });
  }

  put(roomId: string, message: ChatMessage, rootId?: string): void {
    const messages = this.of(roomId);
    const next = rootId ? messages.map((own) => (own.id === rootId ? { ...own, answers: [...(own.answers ?? []), message] } : own)) : [...messages, message];
    this.all.update((all) => ({ ...all, [roomId]: next }));
  }

  change(id: string, change: Partial<ChatMessage> | ((message: ChatMessage) => ChatMessage)): void {
    const edit = (message: ChatMessage): ChatMessage => {
      if (message.id === id) return typeof change === 'function' ? change(message) : { ...message, ...change };
      return message.answers?.some((answer) => answer.id === id) ? { ...message, answers: message.answers.map(edit) } : message;
    };
    this.all.update((all) => Object.fromEntries(Object.entries(all).map(([roomId, messages]) => [roomId, messages.some((own) => own.id === id || own.answers?.some((answer) => answer.id === id)) ? messages.map(edit) : messages])));
  }

  /** Takes a message away, and gives a function that brings it back. */
  remove(id: string): () => void {
    const before = this.all();
    const without = (messages: readonly ChatMessage[]): readonly ChatMessage[] => messages.filter((message) => message.id !== id).map((message) => (message.answers?.some((answer) => answer.id === id) ? { ...message, answers: without(message.answers) } : message));
    this.all.update((all) => Object.fromEntries(Object.entries(all).map(([roomId, messages]) => [roomId, without(messages)])));
    return () => this.all.set(before);
  }

  react(id: string, event: ReactionEvent): void {
    this.change(id, (message) => ({ ...message, reactions: withReaction(message.reactions ?? [], event) }));
  }

  vote(id: string, option: number): void {
    this.change(id, (message) => (message.poll ? { ...message, poll: withVote(message.poll, option, ME) } : message));
  }

  /** Arrow up in an empty field: your last message, to change it. */
  editLast(messages: readonly ChatMessage[]): boolean {
    const last = messages.filter((message) => message.authorId === ME && !message.poll && !message.system).at(-1);
    if (last) this.editing.set(last.id);
    return Boolean(last);
  }

  loadOlder(): void {
    if (this.loadingOlder()) return;
    this.loadingOlder.set(true);
    this.timers.after(700, () => {
      const page = this.pages()['general'] ?? 0;
      this.all.update((all) => ({ ...all, general: [...olderPage(this.of('general')[0].sentAt, page), ...this.of('general')] }));
      this.pages.update((pages) => ({ ...pages, general: page + 1 }));
      this.loadingOlder.set(false);
    });
  }

  /** Somebody writes: first the dots, then the words. Your server tells you this instead. */
  hear(roomId: string, authorId: string, html: string, { after = 900, rootId, replyTo }: { readonly after?: number; readonly rootId?: string; readonly replyTo?: string } = {}): void {
    const key = rootId ?? roomId;
    const type = (on: boolean) => this.typing.update((typing) => ({ ...typing, [key]: [...(typing[key] ?? []).filter((id) => id !== authorId), ...(on ? [authorId] : [])] }));
    this.timers.after(after, () => {
      type(true);
      this.timers.after(1400 + Math.min(1600, html.length * 12), () => {
        type(false);
        const message: ChatMessage = { id: `heard-${this.next()}`, authorId, html, replyTo, sentAt: new Date().toISOString() };
        this.put(roomId, message, rootId);
        this.heard.set({ roomId, message, rootId });
        if (this.places.roomOf(roomId)?.kind === 'person') this.places.raise(roomId);
      });
    });
  }

  private answer(roomId: string, rootId?: string): void {
    const room = this.places.roomOf(roomId);
    const lines = room?.kind === 'person' ? ANSWERS['person'] : (ANSWERS[roomId] ?? ANSWERS['*']);
    const [who, words] = lines[this.spoken() % lines.length];
    this.spoken.update((own) => own + 1);
    const members = this.places.spaces().find((space) => space.id === this.places.spaceOf(roomId))?.members ?? {};
    const authorId = room?.kind === 'person' ? roomId : who in members ? who : Object.keys(members).find((id) => id !== ME);
    if (authorId) this.hear(roomId, authorId, plainToRichText(words), { rootId });
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}

/** One line for a quote, a list or a notification. */
export function gist(message: ChatMessage): string {
  const words = richTextToPlain(message.html).replace(/\s+/g, ' ');
  if (words) return words;
  if (message.poll) return `Poll: ${message.poll.question}`;
  return message.files?.length ? message.files.map((file) => file.name).join(', ') : (message.text ?? '');
}
