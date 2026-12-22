import { Component, DestroyRef, inject, signal } from '@angular/core';
import { OxAudioClip, OxAudioClipArt } from 'optimus-ext/audio-clip';

const PEAKS: readonly number[] = Array.from({ length: 90 }, (_, i) => 0.25 + 0.6 * Math.abs(Math.sin(i / 5)) * (0.6 + 0.4 * Math.sin(i / 13)));

/** A tone of `seconds` as a WAV blob URL: a recording to play without a file. */
function tone(seconds: number): string {
  const rate = 8000;
  const bytes = new Uint8Array(44 + rate * seconds);
  const view = new DataView(bytes.buffer);
  const text = (at: number, value: string): void => [...value].forEach((c, i) => bytes.set([c.charCodeAt(0)], at + i));
  text(0, 'RIFF');
  view.setUint32(4, 36 + rate * seconds, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  text(36, 'data');
  view.setUint32(40, rate * seconds, true);
  for (let i = 0; i < rate * seconds; i++) bytes[44 + i] = 128 + Math.round(24 * Math.sin((i / rate) * 2 * Math.PI * 330));
  return URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }));
}

/**
 * A recording
 * The waveform is the seek bar (click, drag or the arrow keys); play and pause, 10 seconds back and forward, mute and the time. `peaks` are measured from the file or made up.
 */
@Component({
  selector: 'ox-demo-audio-clip-basic',
  imports: [OxAudioClip],
  template: `<ox-audio-clip [src]="src" [peaks]="peaks" [duration]="12" title="Voice memo" [hotkeys]="false" [(time)]="time" style="height: 18rem" />`,
})
export class AudioClipBasicDemo {
  readonly peaks = PEAKS;
  readonly time = signal(0);
  readonly src = tone(12);

  constructor() {
    inject(DestroyRef).onDestroy(() => URL.revokeObjectURL(this.src));
  }
}

/**
 * Preparing, with a cover
 * While `src` is `null` the clip says it is being prepared and cannot be played. An `oxAudioClipArt` template puts a picture above the title.
 */
@Component({
  selector: 'ox-demo-audio-clip-preparing',
  imports: [OxAudioClip, OxAudioClipArt],
  template: `
    <ox-audio-clip [src]="null" [peaks]="peaks" [duration]="12" title="Voice memo" [hotkeys]="false" style="height: 22rem">
      <ng-template oxAudioClipArt>
        <span style="display: grid; place-items: center; background: linear-gradient(160deg, var(--p-teal-300), var(--p-indigo-500)); color: white; font-size: 3rem">♪</span>
      </ng-template>
    </ox-audio-clip>
  `,
})
export class AudioClipPreparingDemo {
  readonly peaks = PEAKS;
}
