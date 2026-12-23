import { Component, signal } from '@angular/core';
import { type FramePlayerFrame, OxFramePlayer, OxMediaScrubber, type ScrubberSpan } from 'optimus-ext/media-scrubber';

const SPANS: readonly ScrubberSpan[] = [
  { id: 'intro', from: 0, to: 20, color: 'var(--p-sky-500)' },
  { id: 'chorus', from: 80, to: 120, color: 'var(--p-orange-500)' },
];

/**
 * Basic
 * A seek bar over a span of seconds: click, drag or use the arrow keys (5 s, with Shift 30 s), Page Up and Down, Home and End. It only asks (`onSeek`); you move the value.
 */
@Component({
  selector: 'ox-demo-media-scrubber-basic',
  imports: [OxMediaScrubber],
  template: `
    <ox-media-scrubber [value]="value()" [max]="180" [step]="5" [largeStep]="30" [pageStep]="60" ariaLabel="Position" (onSeek)="value.set($event)" />
    <p>{{ value() }} s of 180 s</p>
  `,
})
export class MediaScrubberBasicDemo {
  readonly value = signal(45);
}

/**
 * Spans and a limit
 * `spans` draw stretches on the bar (a chapter, an event), and `limit` with `unavailableFrom` stops the playhead at a live edge and hatches what is after it.
 */
@Component({
  selector: 'ox-demo-media-scrubber-spans',
  imports: [OxMediaScrubber],
  template: `<ox-media-scrubber [value]="value()" [max]="180" [step]="5" [spans]="spans" [limit]="140" [unavailableFrom]="140" ariaLabel="Position" (onSeek)="value.set($event)" />`,
})
export class MediaScrubberSpansDemo {
  readonly spans = SPANS;
  readonly value = signal(60);
}

/**
 * The thin variant
 * `variant="line"` is the slim bar of a video player: it thickens under the pointer and has a round knob. `[(scrubbing)]` says when a drag is under way.
 */
@Component({
  selector: 'ox-demo-media-scrubber-line',
  imports: [OxMediaScrubber],
  template: `
    <ox-media-scrubber variant="line" [value]="value()" [max]="42" [step]="5" [(scrubbing)]="scrubbing" ariaLabel="Position in the video" valueText="Dragging" (onSeek)="value.set($event)" />
    <p>{{ scrubbing() ? 'Dragging' : 'Idle' }}</p>
  `,
})
export class MediaScrubberLineDemo {
  readonly value = signal(12);
  readonly scrubbing = signal(false);
}

const NOW = Date.UTC(2026, 9, 23, 12, 0);
const STEP = 10 * 60_000;
const FRAMES: readonly FramePlayerFrame[] = Array.from({ length: 9 }, (_, i) => ({
  id: `f${i}`,
  time: NOW + (i - 5) * STEP,
  future: i > 5,
}));

/**
 * Frame player
 * `ox-frame-player` puts previous, play, next, a clock and a loop toggle around the bar, for a series of frames (a radar loop); you draw the frame at `[(index)]`.
 */
@Component({
  selector: 'ox-demo-media-scrubber-frames',
  imports: [OxFramePlayer],
  template: `
    <ox-frame-player [frames]="frames" [(index)]="index" [(playing)]="playing" [now]="now" [utcOffsetSeconds]="0" locale="en" />
    <p>Frame {{ index() + 1 }} of {{ frames.length }}</p>
  `,
})
export class MediaScrubberFramesDemo {
  readonly frames = FRAMES;
  readonly now = NOW;
  readonly index = signal(5);
  readonly playing = signal(false);
}

/**
 * Frame player, timing and keys
 * `interval` and `endPause` set the pace, `[(loop)]` false stops at the last frame, and `globalKeys` makes Space and the arrows work anywhere on the page.
 */
@Component({
  selector: 'ox-demo-media-scrubber-timing',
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
export class MediaScrubberTimingDemo {
  readonly frames = FRAMES;
  readonly now = NOW;
  readonly index = signal(0);
  readonly playing = signal(false);
  readonly loop = signal(false);
}
