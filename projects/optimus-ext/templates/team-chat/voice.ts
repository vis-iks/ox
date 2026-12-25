import { Injectable, computed, inject, signal } from '@angular/core';
import { IN_VOICE, PLAN } from './data';
import { ME } from './model';
import { Places } from './places';
import { Timers } from './timers';

export interface Screen {
  readonly title: string;
  readonly picture: string;
}

/** The voice channels: who is in them, and your own microphone. A real one starts WebRTC in `join`. */
@Injectable()
export class Voice {
  private readonly places = inject(Places);
  private readonly timers = inject(Timers);

  private readonly others = signal(IN_VOICE);
  /** The voice channel or conversation you are talking in. */
  readonly roomId = signal<string | null>(null);
  readonly connecting = signal(false);
  readonly muted = signal(false);
  readonly deafened = signal(false);
  /** Who shares a screen, with what is on it. */
  readonly screens = signal<Readonly<Record<string, Screen>>>({ bo: { title: 'Stage plan, version 3', picture: PLAN } });
  readonly speaking = signal<string | null>(null);
  readonly silent = signal<readonly string[]>(['cleo']);
  readonly sharing = computed(() => ME in this.screens());
  private readonly stop = signal<(() => void) | undefined>(undefined);

  peopleIn(roomId: string): readonly string[] {
    const others = this.others()[roomId] ?? [];
    return this.roomId() === roomId && !this.connecting() ? [...others, ME] : others;
  }

  join(roomId: string): void {
    if (this.roomId() === roomId) return;
    this.leave();
    this.roomId.set(roomId);
    this.connecting.set(true);
    const direct = this.places.roomOf(roomId)?.kind === 'person';
    this.stop.set(this.timers.after(direct ? 2400 : 700, () => {
      // Who picks up leaves the channel they were in, and stops sharing there.
      if (direct) {
        this.others.update((others) => ({ ...Object.fromEntries(Object.entries(others).map(([id, people]) => [id, people.filter((person) => person !== roomId)])), [roomId]: [roomId] }));
        this.screens.update((screens) => Object.fromEntries(Object.entries(screens).filter(([id]) => id !== roomId)));
      }
      this.connecting.set(false);
      this.talk();
    }));
  }

  leave(): void {
    const roomId = this.roomId();
    this.stop()?.();
    if (roomId && this.places.roomOf(roomId)?.kind === 'person') this.others.update((others) => ({ ...others, [roomId]: [] }));
    this.roomId.set(null);
    this.connecting.set(false);
    this.speaking.set(null);
    this.share(false);
  }

  toggleMuted(): void {
    if (this.deafened()) this.deafened.set(false);
    this.muted.update((muted) => !muted);
  }

  /** Who hears nothing says nothing either. */
  toggleDeafened(): void {
    this.deafened.update((deafened) => !deafened);
    this.muted.set(this.deafened());
  }

  share(on: boolean): void {
    this.screens.update((screens) => {
      const others = Object.fromEntries(Object.entries(screens).filter(([id]) => id !== ME));
      return on ? { ...others, [ME]: { title: 'Your screen', picture: PLAN } } : others;
    });
  }

  /** Somebody else speaks every now and then. */
  private talk(): void {
    this.stop.set(this.timers.after(1100 + Math.random() * 1500, () => {
      const able = this.peopleIn(this.roomId() ?? '').filter((id) => (id === ME ? !this.muted() : !this.silent().includes(id)));
      this.speaking.set(able.length && Math.random() < 0.8 ? able[Math.floor(Math.random() * able.length)] : null);
      this.talk();
    }));
  }
}
