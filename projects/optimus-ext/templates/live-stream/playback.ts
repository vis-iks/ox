import { Injectable, computed, inject, signal } from '@angular/core';
import { Channels } from './channels';
import { Prefs } from './prefs';
import { Timers } from './timers';

/** The one stream that plays, on its page or in the corner. Hand these signals to your player. */
@Injectable()
export class Playback {
  private readonly channels = inject(Channels);
  private readonly prefs = inject(Prefs);
  private readonly timers = inject(Timers);
  /** The channel whose stream is on; stays on when you go to another page. */
  readonly channelId = signal<string | null>(null);
  readonly playing = signal(false);
  /** The first picture is on its way. */
  readonly loading = signal(false);
  /** Seconds after the real moment, from pausing. */
  readonly behind = signal(0);
  readonly theatre = signal(false);
  readonly full = signal(false);
  readonly chat = signal(true);
  readonly sound = computed(() => (this.prefs.muted() ? 0 : this.prefs.volume()));
  private readonly stop = signal<(() => void) | undefined>(undefined);

  constructor() {
    this.timers.every(1000, () => {
      if (this.channelId() && !this.playing() && !this.loading()) this.behind.update((seconds) => seconds + 1);
    });
  }

  /** Opens a stream at the moment itself. A channel that already plays goes on. */
  open(id: string): void {
    if (this.channelId() === id) return;
    this.stop()?.();
    this.behind.set(0);
    this.theatre.set(false);
    this.channelId.set(this.channels.of(id).viewers ? id : null);
    this.playing.set(false);
    if (!this.channelId()) return;
    this.wait();
  }

  toggle(): void {
    if (this.loading()) return;
    this.playing.update((on) => !on);
  }

  /** Back to now. */
  catchUp(): void {
    this.behind.set(0);
    this.wait();
  }

  close(): void {
    this.stop()?.();
    this.channelId.set(null);
    this.playing.set(false);
    this.loading.set(false);
    this.theatre.set(false);
  }

  setVolume(volume: number): void {
    this.prefs.volume.set(Math.min(100, Math.max(0, volume)));
    this.prefs.muted.set(volume <= 0);
  }

  toggleMuted(): void {
    if (this.prefs.muted() && !this.prefs.volume()) this.prefs.volume.set(50);
    this.prefs.muted.update((on) => !on);
  }

  private wait(): void {
    this.loading.set(true);
    this.stop.set(this.timers.after(700, () => {
      this.loading.set(false);
      this.playing.set(true);
    }));
  }
}
