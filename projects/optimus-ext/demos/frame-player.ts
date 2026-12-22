import { Component, signal } from '@angular/core';
import { type FramePlayerFrame, OxFramePlayer } from 'optimus-ext/frame-player';

const NOW = Date.UTC(2026, 9, 23, 12, 0);
const STEP = 10 * 60_000;
const FRAMES: readonly FramePlayerFrame[] = Array.from({ length: 9 }, (_, i) => ({
  id: `f${i}`,
  time: NOW + (i - 5) * STEP,
  future: i > 5,
}));

/**
 * Basic
 * Previous, play, next, a scrubber and a loop toggle for a series of frames (a radar loop); you draw the frame at `[(index)]`.
 */
@Component({
  selector: 'ox-demo-frame-player-basic',
  imports: [OxFramePlayer],
  template: `
    <ox-frame-player [frames]="frames" [(index)]="index" [(playing)]="playing" [now]="now" [utcOffsetSeconds]="0" locale="en" />
    <p>Frame {{ index() + 1 }} of {{ frames.length }}</p>
  `,
})
export class FramePlayerBasicDemo {
  readonly frames = FRAMES;
  readonly now = NOW;
  readonly index = signal(5);
  readonly playing = signal(false);
}

/**
 * Timing and keys
 * `interval` and `endPause` set the pace, `[(loop)]` false stops at the last frame, and `globalKeys` makes Space and the arrows work anywhere on the page.
 */
@Component({
  selector: 'ox-demo-frame-player-timing',
  imports: [OxFramePlayer],
  template: `
    <ox-frame-player
      [frames]="frames"
      [(index)]="index"
      [(playing)]="playing"
      [(loop)]="loop"
      [interval]="300"
      [endPause]="0"
      [now]="now"
      [utcOffsetSeconds]="0"
      locale="en"
      globalKeys
      ariaLabel="Rain radar"
    />
  `,
})
export class FramePlayerTimingDemo {
  readonly frames = FRAMES;
  readonly now = NOW;
  readonly index = signal(0);
  readonly playing = signal(false);
  readonly loop = signal(false);
}
