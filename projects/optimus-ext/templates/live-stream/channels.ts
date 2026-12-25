import { Injectable, computed, inject, signal } from '@angular/core';
import { CATEGORIES, CHANNELS, MODERATED } from './data';
import { type Category, type Channel, ME, type Recording } from './model';
import { Timers } from './timers';

/** How you are told that a channel you follow goes live. */
export type Bell = 'all' | 'some' | 'off';
export interface Subscription {
  readonly tier: 1 | 2 | 3;
  readonly months: number;
}
export const TIERS: readonly { readonly tier: 1 | 2 | 3; readonly price: number; readonly gives: string }[] = [
  { tier: 1, price: 4.99, gives: 'No ads, four emotes and a badge' },
  { tier: 2, price: 9.99, gives: 'The same, and two votes in polls' },
  { tier: 3, price: 24.99, gives: 'The same, and your name under the videos' },
];
export interface Told {
  readonly id: number;
  readonly icon: string;
  readonly text: string;
  readonly at: number;
  readonly channelId?: string;
}

/** The channels and categories, and what you have to do with them: following, subscriptions, what you watched. */
@Injectable()
export class Channels {
  private readonly timers = inject(Timers);
  readonly all = signal<readonly Channel[]>(CHANNELS);
  readonly categories = signal<readonly Category[]>(CATEGORIES);
  /** The channels you follow, and how loud. */
  readonly followed = signal<Readonly<Record<string, Bell>>>({ clay: 'all', chess: 'some', train: 'some', dough: 'some', letters: 'off', paper: 'some', walk: 'some' });
  readonly liked = signal<ReadonlySet<string>>(new Set(['craft', 'board']));
  readonly subscriptions = signal<Readonly<Record<string, Subscription>>>({ clay: { tier: 1, months: 8 } });
  /** Channels you do not want to see again. */
  readonly hidden = signal<ReadonlySet<string>>(new Set());
  /** Where you stopped, per recording, in seconds. */
  readonly seen = signal<Readonly<Record<string, number>>>({ 'clay-b0': 2140, 'dough-b1': 4800 });
  readonly searched = signal<readonly string[]>(['clay', 'chess endgames']);
  readonly told = signal<readonly Told[]>([
    { id: 1, icon: 'pi pi-video', text: 'Open Board is live: You against the club, one move a minute', at: Date.now() - 12_000_000, channelId: 'chess' },
    { id: 2, icon: 'pi pi-heart', text: 'Your subscription to Studio Clay goes on for another month', at: Date.now() - 95_000_000, channelId: 'clay' },
    { id: 3, icon: 'pi pi-calendar', text: 'Cab View rides tomorrow at 08:00', at: Date.now() - 180_000_000, channelId: 'train' },
  ]);
  /** Up to where you read what you were told. */
  readonly toldUpTo = signal(2);
  readonly live = computed(() => this.all().filter((channel) => channel.viewers && channel.id !== ME && !this.hidden().has(channel.id)).sort((a, b) => b.viewers - a.viewers));
  readonly mine = computed(() => this.all().filter((channel) => channel.id in this.followed()).sort((a, b) => b.viewers - a.viewers));
  readonly recommended = computed(() => this.live().filter((channel) => !(channel.id in this.followed())));
  readonly tags = computed(() => [...new Set(this.live().flatMap((channel) => channel.tags))].sort());
  private readonly made = signal(10);

  constructor() {
    // People come and go.
    this.timers.every(6000, () => this.all.update((all) => all.map((channel) => (channel.viewers && channel.id !== ME ? { ...channel, viewers: Math.max(5, Math.round(channel.viewers * (0.985 + Math.random() * 0.032))) } : channel))));
    this.timers.every(60_000, () => this.all.update((all) => all.map((channel) => (channel.viewers ? { ...channel, minutes: channel.minutes + 1 } : channel))));
  }

  of(id: string): Channel {
    return this.all().find((channel) => channel.id === id) ?? this.all()[0];
  }

  category(id: string): Category {
    return this.categories().find((category) => category.id === id) ?? this.categories()[0];
  }

  /** Everybody who watches a category now. */
  viewersIn(categoryId: string): number {
    return this.live().filter((channel) => channel.categoryId === categoryId).reduce((sum, channel) => sum + channel.viewers, 0);
  }

  moderates(id: string): boolean {
    return MODERATED.includes(id);
  }

  edit(id: string, change: Partial<Channel>): void {
    this.all.update((all) => all.map((channel) => (channel.id === id ? { ...channel, ...change } : channel)));
  }

  /** Follows with the bell on, or changes the bell; `null` stops. Gives the way back. */
  follow(id: string, bell: Bell | null): () => void {
    const before = this.followed();
    const { [id]: own, ...rest } = before;
    this.followed.set(bell ? { ...rest, [id]: bell } : rest);
    if (Boolean(own) !== Boolean(bell)) this.edit(id, { followers: this.of(id).followers + (bell ? 1 : -1) });
    return () => this.follow(id, own ?? null);
  }

  like(categoryId: string): void {
    const add = !this.liked().has(categoryId);
    this.liked.update((all) => new Set(add ? [...all, categoryId] : [...all].filter((id) => id !== categoryId)));
    this.categories.update((all) => all.map((category) => (category.id === categoryId ? { ...category, followers: category.followers + (add ? 1 : -1) } : category)));
  }

  subscribe(id: string, tier: 1 | 2 | 3 | null): () => void {
    const before = this.subscriptions();
    const { [id]: own, ...rest } = before;
    this.subscriptions.set(tier ? { ...rest, [id]: { tier, months: own?.months ?? 1 } } : rest);
    return () => this.subscriptions.set(before);
  }

  hide(id: string): () => void {
    this.hidden.update((all) => new Set([...all, id]));
    return () => this.hidden.update((all) => new Set([...all].filter((own) => own !== id)));
  }

  recording(channelId: string, id: string): Recording | undefined {
    return this.of(channelId).recordings.find((recording) => recording.id === id);
  }

  record(channelId: string, recording: Omit<Recording, 'id'>): Recording {
    const made = { ...recording, id: `${channelId}-m${this.next()}` };
    this.edit(channelId, { recordings: [made, ...this.of(channelId).recordings] });
    return made;
  }

  /** Takes a recording away. Gives the way back. */
  erase(channelId: string, id: string): () => void {
    const before = this.of(channelId).recordings;
    this.edit(channelId, { recordings: before.filter((recording) => recording.id !== id) });
    return () => this.edit(channelId, { recordings: before });
  }

  tell(told: Omit<Told, 'id' | 'at'>): void {
    this.told.update((all) => [{ ...told, id: this.next(), at: Date.now() }, ...all]);
  }

  remember(words: string): void {
    this.searched.update((all) => [words, ...all.filter((own) => own !== words)].slice(0, 6));
  }

  /** Channels, categories and videos with these words in their name, title or tags; live first. */
  find(words: string): { readonly channels: readonly Channel[]; readonly categories: readonly Category[]; readonly recordings: readonly { readonly channel: Channel; readonly recording: Recording }[] } {
    const parts = words.toLowerCase().split(/\s+/).filter(Boolean);
    if (!parts.length) return { channels: [], categories: [], recordings: [] };
    const has = (...texts: readonly string[]): boolean => parts.every((part) => texts.some((text) => text.toLowerCase().includes(part)));
    const others = this.all().filter((channel) => channel.id !== ME);
    return {
      channels: others.filter((channel) => has(channel.name, channel.title, ...channel.tags, this.category(channel.categoryId).name)).sort((a, b) => Number(has(b.name)) - Number(has(a.name)) || b.viewers - a.viewers),
      categories: this.categories().filter((category) => has(category.name, ...category.tags)),
      recordings: others.flatMap((channel) => channel.recordings.filter((recording) => recording.kind !== 'clip' && has(recording.title, channel.name)).map((recording) => ({ channel, recording }))),
    };
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
