import { Injectable, computed, inject, signal } from '@angular/core';
import type { OxActivityItem } from 'optimus-ext/activity-feed';
import { Channels } from './channels';
import { Chat } from './chat';
import { VOICES } from './data';
import { ME } from './model';
import { Timers } from './timers';
import { View } from './view';

const EVENTS: readonly (readonly [action: string, icon: string, detail?: string])[] = [['followed you', 'pi pi-heart'], ['subscribed', 'pi pi-star', 'First month'], ['followed you', 'pi pi-heart'], ['made a clip', 'pi pi-video', 'The first bowl that stands'], ['gave 3 subscriptions', 'pi pi-gift'], ['followed you', 'pi pi-heart'], ['came over with 42 people', 'pi pi-users']];
const NAMES = VOICES.map((voice) => voice.name);

/** Your own stream: getting ready, being live, and what it brought. */
@Injectable()
export class Broadcast {
  private readonly channels = inject(Channels);
  private readonly chat = inject(Chat);
  private readonly timers = inject(Timers);
  private readonly view = inject(View);
  readonly state = signal<'off' | 'starting' | 'live'>('off');
  readonly seconds = signal(0);
  /** Viewers through the stream, for the line. */
  readonly trend = signal<readonly number[]>([]);
  readonly follows = signal(0);
  readonly subscribers = signal(0);
  readonly camera = signal(true);
  readonly microphone = signal(true);
  readonly events = signal<readonly OxActivityItem[]>([
    { id: 'e1', at: Date.now() - 86_400_000 * 2, actor: { name: 'fenna' }, action: 'followed you' },
    { id: 'e2', at: Date.now() - 86_400_000 * 2.1, actor: { name: 'hugo' }, action: 'followed you' },
    { id: 'e3', at: Date.now() - 86_400_000 * 3, actor: { name: 'juno' }, action: 'made a clip', detail: 'A very long silence' },
  ]);
  /** How the last stream went, right after it. */
  readonly result = signal<{ readonly seconds: number; readonly best: number; readonly follows: number; readonly subscribers: number } | null>(null);
  readonly channel = computed(() => this.channels.of(ME));
  readonly best = computed(() => Math.max(0, ...this.trend()));
  private readonly stop = signal<(() => void) | undefined>(undefined);

  constructor() {
    this.timers.every(1000, () => this.state() === 'live' && this.tick());
  }

  start(): void {
    if (this.state() !== 'off') return;
    this.state.set('starting');
    this.result.set(null);
    this.stop.set(this.timers.after(1800, () => {
      this.state.set('live');
      this.seconds.set(0);
      this.follows.set(0);
      this.subscribers.set(0);
      this.trend.set([4]);
      this.channels.edit(ME, { viewers: 4, minutes: 0 });
      // You may have gone to another channel while it started.
      if (this.view.place().page === 'dashboard') this.chat.open(ME);
      this.chat.tell(ME, 'You are live. Say hello!');
    }));
  }

  cancel(): void {
    this.stop()?.();
    this.state.set('off');
  }

  /** Stops the stream and keeps it as a video. */
  end(): void {
    const { title, hue } = this.channel();
    this.result.set({ seconds: this.seconds(), best: this.best(), follows: this.follows(), subscribers: this.subscribers() });
    this.channels.record(ME, { kind: 'broadcast', title, seconds: Math.max(1, this.seconds()), views: this.best(), daysAgo: 0, hue });
    this.channels.edit(ME, { viewers: 0, minutes: 0 });
    this.state.set('off');
    if (this.chat.channelId() === ME) this.chat.open(null);
  }

  private tick(): void {
    this.seconds.update((seconds) => seconds + 1);
    const seconds = this.seconds();
    if (seconds % 3 === 0) {
      const viewers = Math.max(3, Math.round(this.channel().viewers + 1 + Math.random() * 7 - 3));
      this.channels.edit(ME, { viewers, minutes: Math.floor(seconds / 60) });
      this.trend.update((all) => [...all, viewers].slice(-60));
    }
    if (seconds % 9 === 5) this.happen(Math.floor(seconds / 9));
  }

  private happen(turn: number): void {
    const [action, icon, detail] = EVENTS[turn % EVENTS.length];
    const name = NAMES[(turn * 5 + 1) % NAMES.length];
    this.events.update((all) => [{ id: `n${this.seconds()}-${turn}`, at: Date.now(), actor: { name }, action, detail, icon }, ...all].slice(0, 60));
    if (action === 'followed you') {
      this.follows.update((count) => count + 1);
      this.channels.edit(ME, { followers: this.channel().followers + 1 });
    }
    if (action === 'subscribed') {
      this.subscribers.update((count) => count + 1);
      this.chat.celebrate(ME, name, 'subscribed for the first time');
    }
  }
}
