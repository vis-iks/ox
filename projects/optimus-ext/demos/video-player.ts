import { Component, signal } from '@angular/core';
import { OxVideoPlayer, OxVideoPlayerStill } from 'optimus-ext/video-player';

/**
 * Without a file
 * No `src`: the `oxVideoPlayerStill` template is shown and a playhead runs over `duration`, with the same controls. Click the picture, press Space or K (with `hotkeys`), or drag the bar.
 */
@Component({
  selector: 'ox-demo-video-player-still',
  imports: [OxVideoPlayer, OxVideoPlayerStill],
  template: `
    <ox-video-player [duration]="42" [hotkeys]="false" ariaLabel="Harbour at dawn" style="max-width: 32rem">
      <ng-template oxVideoPlayerStill let-time>
        <div style="display: grid; place-items: center; height: 100%; background: linear-gradient(160deg, var(--p-sky-300), var(--p-green-600)); color: white; font-size: 2rem; font-variant-numeric: tabular-nums">{{ time.toFixed(0) }} s</div>
      </ng-template>
    </ox-video-player>
  `,
})
export class VideoPlayerStillDemo {}

/**
 * Resume and speed
 * `[(time)]`, `[(playing)]`, `[(muted)]` and `[(speed)]` are the player's state: store `time` to resume where the viewer left off, and pick the cycle of speeds with `speeds`.
 */
@Component({
  selector: 'ox-demo-video-player-state',
  imports: [OxVideoPlayer, OxVideoPlayerStill],
  template: `
    <ox-video-player [duration]="42" [hotkeys]="false" [speeds]="[1, 2, 4]" [(time)]="time" [(speed)]="speed" [(playing)]="playing" style="max-width: 32rem">
      <ng-template oxVideoPlayerStill>
        <div style="height: 100%; background: linear-gradient(200deg, var(--p-orange-300), var(--p-violet-600))"></div>
      </ng-template>
    </ox-video-player>
    <p>{{ time().toFixed(1) }} s at {{ speed() }}×, {{ playing() ? 'playing' : 'paused' }}</p>
  `,
})
export class VideoPlayerStateDemo {
  readonly time = signal(12);
  readonly speed = signal(1);
  readonly playing = signal(false);
}

/**
 * A portrait video
 * `ratio` is width over height; a phone clip gets a tall frame, and the picture is letterboxed when the box is wider.
 */
@Component({
  selector: 'ox-demo-video-player-portrait',
  imports: [OxVideoPlayer, OxVideoPlayerStill],
  template: `
    <ox-video-player [duration]="18" [ratio]="9 / 16" [hotkeys]="false" style="max-width: 14rem">
      <ng-template oxVideoPlayerStill>
        <div style="height: 100%; background: linear-gradient(0deg, var(--p-teal-400), var(--p-blue-700))"></div>
      </ng-template>
    </ox-video-player>
  `,
})
export class VideoPlayerPortraitDemo {}
