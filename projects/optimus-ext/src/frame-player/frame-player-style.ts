import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { framePlayerTokens } from './frame-player-tokens';

/** The CSS of `ox-frame-player`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-frame-player {
    display: block;
    container-type: inline-size;
    min-width: 0;
  }
  .ox-frame-player-group {
    display: flex;
    align-items: center;
    gap: dt('oxframeplayer.root.gap');
    min-width: 0;
  }
  .ox-frame-player-buttons {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.25rem;
  }
  .ox-frame-player-time {
    display: flex;
    flex: none;
    flex-direction: column;
    justify-content: center;
    min-width: dt('oxframeplayer.time.minWidth');
    line-height: 1.2;
  }
  .ox-frame-player-clock {
    font-size: dt('oxframeplayer.time.fontSize');
    font-variant-numeric: tabular-nums;
  }
  .ox-frame-player-relative {
    overflow: hidden;
    color: dt('oxframeplayer.relative.color');
    font-size: dt('oxframeplayer.relative.fontSize');
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ox-frame-player-relative-future { color: dt('oxframeplayer.relative.futureColor'); }
  .ox-frame-player-track {
    --ox-frame-player-inset: calc(var(--p-slider-handle-width, 1.125rem) / 2 + 2px);
    position: relative;
    flex: 1 1 10rem;
    min-width: 0;
    padding: 0.5rem var(--ox-frame-player-inset) 1.5rem;
  }
  .ox-frame-player-ticks {
    position: absolute;
    top: calc((100% - 1rem) / 2);
    inset-inline: var(--ox-frame-player-inset);
    height: 0;
    pointer-events: none;
  }
  .ox-frame-player-tick {
    position: absolute;
    top: 0.4rem;
    width: 1px;
    height: 0.3125rem;
    background: dt('oxframeplayer.tick.color');
    transform: translateX(-50%);
  }
  .ox-frame-player-tick-future {
    background: color-mix(in srgb, dt('oxframeplayer.tick.futureColor') dt('oxframeplayer.tick.futureOpacity'), transparent);
  }
  .ox-frame-player-tick-now {
    top: 0.25rem;
    width: 2px;
    height: 0.5rem;
    background: dt('oxframeplayer.tick.nowColor');
  }
  .ox-frame-player-tick-active { background: dt('oxframeplayer.tick.activeColor'); }
  .ox-frame-player-scale {
    position: absolute;
    inset-inline: var(--ox-frame-player-inset);
    bottom: 0.25rem;
    display: flex;
    justify-content: space-between;
    color: dt('oxframeplayer.scale.color');
    font-size: dt('oxframeplayer.scale.fontSize');
    font-variant-numeric: tabular-nums;
    line-height: 1;
    pointer-events: none;
  }
  .ox-frame-player-scale-now {
    position: absolute;
    bottom: 0;
    transform: translateX(-50%);
    font-weight: 600;
  }
  @container (max-width: 26rem) {
    .ox-frame-player-group { flex-wrap: wrap; }
    .ox-frame-player-time { flex: 1; }
    .ox-frame-player-track { flex-basis: 100%; order: 1; }
  }
`;

interface Params {
  future?: boolean;
  now?: boolean;
  active?: boolean;
}

const classes = {
  root: 'ox-frame-player p-component',
  group: 'ox-frame-player-group',
  buttons: 'ox-frame-player-buttons',
  button: 'ox-frame-player-button',
  time: 'ox-frame-player-time',
  clock: 'ox-frame-player-clock',
  relative: ({ future }: Params) => ['ox-frame-player-relative', { 'ox-frame-player-relative-future': future }],
  track: 'ox-frame-player-track',
  slider: 'ox-frame-player-slider',
  ticks: 'ox-frame-player-ticks',
  tick: ({ future, now, active }: Params) => [
    'ox-frame-player-tick',
    { 'ox-frame-player-tick-future': future, 'ox-frame-player-tick-now': now, 'ox-frame-player-tick-active': active },
  ],
  scale: 'ox-frame-player-scale',
  scaleNow: 'ox-frame-player-scale-now',
};

@Injectable()
export class FramePlayerStyle extends OxStyle {
  override name = 'oxframeplayer';
  override tokens = framePlayerTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum FramePlayerClasses {
  root = 'ox-frame-player',
  group = 'ox-frame-player-group',
  buttons = 'ox-frame-player-buttons',
  time = 'ox-frame-player-time',
  clock = 'ox-frame-player-clock',
  relative = 'ox-frame-player-relative',
  track = 'ox-frame-player-track',
  ticks = 'ox-frame-player-ticks',
  tick = 'ox-frame-player-tick',
  scale = 'ox-frame-player-scale',
  scaleNow = 'ox-frame-player-scale-now',
}
