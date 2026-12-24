import { Injectable, signal } from '@angular/core';

/** How you like it. Keep these with the account on your server. */
@Injectable()
export class Prefs {
  /** Smaller pictures and less room between messages. */
  readonly compact = signal(false);
  readonly previews = signal(true);
  readonly enterSends = signal(true);
  /** What you get a notification for. */
  readonly notify = signal<'everything' | 'mentions' | 'nothing'>('mentions');
  readonly microphone = signal('Built-in microphone');
  readonly speaker = signal('Built-in speakers');
  readonly volume = signal(80);
}
