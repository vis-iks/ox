import { Injectable, signal } from '@angular/core';

export type Quality = 'Auto' | '1080p' | '720p' | '480p' | '160p' | 'Sound only';
export const QUALITIES: readonly Quality[] = ['Auto', '1080p', '720p', '480p', '160p', 'Sound only'];

/** How you like the player and the chat. Keep these in your user's profile. */
@Injectable()
export class Prefs {
  readonly quality = signal<Quality>('Auto');
  readonly volume = signal(70);
  readonly muted = signal(false);
  /** Keep watching in a corner when you go to another page. */
  readonly corner = signal(true);
  readonly size = signal<'small' | 'normal' | 'large'>('normal');
  readonly times = signal(false);
  readonly badges = signal(true);
  readonly stripes = signal(false);
  /** Names of channels you follow that go live, in the corner. */
  readonly tellLive = signal(true);
  readonly whispers = signal(true);
  readonly sideOpen = signal(true);
}
