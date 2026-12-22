import { Component, signal } from '@angular/core';
import { OxWaveform, type WaveformMarker, type WaveformRegion } from 'optimus-ext/waveform';

const PEAKS = Array.from({ length: 120 }, (_, i) => 0.15 + 0.8 * Math.abs(Math.sin(i / 7) * Math.cos(i / 17)));

/**
 * Basic
 * A seek slider drawn as a waveform: the played part is highlighted, and click, drag or the arrow keys emit `seek`, which the page applies.
 */
@Component({
  selector: 'ox-demo-waveform-basic',
  imports: [OxWaveform],
  template: `<ox-waveform [peaks]="peaks" [duration]="180" [position]="position()" (seek)="position.set($event)" />`,
})
export class WaveformBasicDemo {
  readonly peaks = PEAKS;
  readonly position = signal(60);
}

/**
 * Regions and markers
 * Shaded, labelled stretches and dashed lines at single moments; `disabled` shows the track without letting anyone seek.
 */
@Component({
  selector: 'ox-demo-waveform-regions',
  imports: [OxWaveform],
  template: `<ox-waveform [peaks]="peaks" [duration]="180" [position]="45" [regions]="regions" [markers]="markers" disabled />`,
})
export class WaveformRegionsDemo {
  readonly peaks = PEAKS;
  readonly regions: readonly WaveformRegion[] = [{ start: 30, end: 75, label: 'Interview' }];
  readonly markers: readonly WaveformMarker[] = [{ time: 120, label: 'Question' }];
}
