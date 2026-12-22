import { Component, signal } from '@angular/core';
import { OxMediaScrubber, type ScrubberSpan } from 'optimus-ext/media-scrubber';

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
