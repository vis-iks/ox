import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { waveformTokens } from './waveform-tokens';

/** The CSS of `ox-waveform`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-waveform {
    display: block;
    min-width: 0;
    font-size: dt('oxwaveform.root.font.size');
  }
  .ox-waveform-surface {
    position: relative;
    height: dt('oxwaveform.root.height');
    border-radius: dt('oxwaveform.root.border.radius');
    cursor: pointer;
    touch-action: none;
    user-select: none;
  }
  .ox-waveform-surface:focus-visible {
    outline: dt('oxwaveform.focus.ring.width') dt('oxwaveform.focus.ring.style') dt('oxwaveform.focus.ring.color');
    outline-offset: dt('oxwaveform.focus.ring.offset');
  }
  .ox-waveform-disabled .ox-waveform-surface {
    opacity: dt('oxwaveform.disabled.opacity');
    cursor: default;
  }
  .ox-waveform-svg {
    position: absolute;
    inset: dt('oxwaveform.label.height') 0 0;
    width: 100%;
    height: calc(100% - dt('oxwaveform.label.height'));
  }
  .ox-waveform-bar {
    fill: dt('oxwaveform.bar.color');
    fill-opacity: dt('oxwaveform.bar.opacity');
  }
  .ox-waveform-played .ox-waveform-bar {
    fill: dt('oxwaveform.bar.played.color');
    fill-opacity: 1;
  }
  .ox-waveform-region {
    position: absolute;
    top: 0;
    bottom: 0;
    border-left: 1px solid color-mix(in srgb, dt('oxwaveform.region.border.color') 55%, transparent);
    border-right: 1px solid color-mix(in srgb, dt('oxwaveform.region.border.color') 55%, transparent);
    background: dt('oxwaveform.region.background');
  }
  .ox-waveform-marker {
    position: absolute;
    top: 0;
    bottom: 0;
    border-left: 1px dashed dt('oxwaveform.marker.color');
  }
  .ox-waveform-region-label,
  .ox-waveform-marker-label {
    position: absolute;
    top: 0;
    left: 0.25rem;
    max-width: calc(100% - 0.25rem);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: dt('oxwaveform.label.color');
    line-height: 1;
  }
  .ox-waveform-marker-label { max-width: 8rem; }
  .ox-waveform-playhead {
    position: absolute;
    top: dt('oxwaveform.playhead.top');
    bottom: 0;
    width: dt('oxwaveform.playhead.width');
    transform: translateX(-50%);
    background: dt('oxwaveform.playhead.color');
  }
`;

const classes = {
  root: ({ instance }: { instance: { disabled(): boolean } }) => ['ox-waveform p-component', { 'ox-waveform-disabled': instance.disabled() }],
  surface: 'ox-waveform-surface',
  region: 'ox-waveform-region',
  regionLabel: 'ox-waveform-region-label',
  svg: 'ox-waveform-svg',
  bars: 'ox-waveform-bars',
  barsPlayed: 'ox-waveform-bars ox-waveform-played',
  bar: 'ox-waveform-bar',
  marker: 'ox-waveform-marker',
  markerLabel: 'ox-waveform-marker-label',
  playhead: 'ox-waveform-playhead',
};

@Injectable()
export class WaveformStyle extends OxStyle {
  override name = 'oxwaveform';
  override tokens = waveformTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum WaveformClasses {
  root = 'ox-waveform',
  disabled = 'ox-waveform-disabled',
  surface = 'ox-waveform-surface',
  region = 'ox-waveform-region',
  regionLabel = 'ox-waveform-region-label',
  svg = 'ox-waveform-svg',
  bars = 'ox-waveform-bars',
  played = 'ox-waveform-played',
  bar = 'ox-waveform-bar',
  marker = 'ox-waveform-marker',
  markerLabel = 'ox-waveform-marker-label',
  playhead = 'ox-waveform-playhead',
}
