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
  /* Time runs from left to right in every language, as in any player, and so do the arrow keys. */
  .ox-frame-player-group {
    display: flex;
    direction: ltr;
    align-items: center;
    gap: dt('oxframeplayer.gap');
    min-width: 0;
  }
  .ox-frame-player-buttons { display: flex; flex: none; align-items: center; }
  .ox-frame-player .ox-frame-player-button.p-button { width: dt('oxframeplayer.button.size'); height: dt('oxframeplayer.button.size'); padding: 0; }
  .ox-frame-player .ox-frame-player-play.p-button { width: dt('oxframeplayer.play.size'); height: dt('oxframeplayer.play.size'); color: dt('oxframeplayer.play.color'); }
  .ox-frame-player-icon { width: dt('oxframeplayer.button.icon.size'); height: dt('oxframeplayer.button.icon.size'); }
  .ox-frame-player-play .ox-frame-player-icon { width: dt('oxframeplayer.play.icon.size'); height: dt('oxframeplayer.play.icon.size'); }
  .ox-frame-player .ox-frame-player-loop.p-button[aria-pressed='true'] { background: dt('oxframeplayer.loop.active.background'); color: dt('oxframeplayer.loop.active.color'); }
  /* Two lines beside two lines: the clock with the slider, the distance with the scale. */
  .ox-frame-player-time {
    display: flex;
    flex: none;
    flex-direction: column;
    min-width: dt('oxframeplayer.time.min.width');
    line-height: 1.25rem;
  }
  .ox-frame-player-clock {
    font-size: dt('oxframeplayer.time.font.size');
    font-weight: dt('oxframeplayer.time.font.weight');
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .ox-frame-player-relative {
    overflow: hidden;
    color: dt('oxframeplayer.relative.color');
    font-size: dt('oxframeplayer.relative.font.size');
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ox-frame-player-relative-future { color: dt('oxframeplayer.relative.future.color'); }
  .ox-frame-player-track {
    --p-oxmediascrubber-line-height: 1.25rem;
    --p-oxmediascrubber-line-track-height: dt('oxframeplayer.track.size');
    --p-oxmediascrubber-line-track-hover-height: dt('oxframeplayer.track.size');
    --p-oxmediascrubber-line-track-background: dt('oxframeplayer.track.background');
    --p-oxmediascrubber-line-thumb-size: dt('oxframeplayer.handle.size');
    --p-oxmediascrubber-span-color: dt('oxframeplayer.tick.color');
    --p-oxmediascrubber-span-opacity: dt('oxframeplayer.tick.future.opacity');
    isolation: isolate;
    position: relative;
    display: grid;
    flex: 1 1 10rem;
    grid-template-rows: 1.25rem 1.25rem;
    align-items: center;
    min-width: 0;
    /* Half the handle hangs over each end. */
    margin-inline: calc(dt('oxframeplayer.handle.size') / 2);
  }
  .ox-frame-player-track .ox-media-scrubber { grid-area: 1 / 1; }
  .ox-frame-player-track .ox-media-scrubber-thumb { z-index: 1; }
  /* Drawn on the track, under the handle: a notch per frame and a mark at "now". */
  .ox-frame-player-ticks { position: relative; grid-area: 1 / 1; height: dt('oxframeplayer.track.size'); pointer-events: none; }
  .ox-frame-player-tick {
    position: absolute;
    inset-block: 0;
    width: dt('oxframeplayer.tick.width');
    margin-left: calc(dt('oxframeplayer.tick.width') / -2);
    background: dt('oxframeplayer.tick.color');
  }
  .ox-frame-player-tick:first-of-type, .ox-frame-player-tick:last-of-type,
  .ox-frame-player-ticks-dense .ox-frame-player-tick:not(.ox-frame-player-tick-now) { background: transparent; }
  .ox-frame-player-tick-now:not(:last-of-type) {
    inset-block: -0.25rem;
    border-radius: dt('oxframeplayer.tick.width');
    background: dt('oxframeplayer.tick.now.color');
  }
  .ox-frame-player-scale {
    position: relative;
    display: flex;
    grid-area: 2 / 1;
    justify-content: space-between;
    margin-inline: calc(dt('oxframeplayer.handle.size') / -2);
    color: dt('oxframeplayer.scale.color');
    font-size: dt('oxframeplayer.scale.font.size');
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    pointer-events: none;
  }
  .ox-frame-player-scale-end-crowded { visibility: hidden; }
  .ox-frame-player-scale-now { position: absolute; transform: translateX(-50%); }
  @container (max-width: 28rem) {
    .ox-frame-player-group { flex-wrap: wrap; }
    .ox-frame-player-time { flex: 1; }
    .ox-frame-player-track { flex-basis: calc(100% - dt('oxframeplayer.handle.size')); order: 1; }
  }
`;

interface Params {
  future?: boolean;
  now?: boolean;
  active?: boolean;
  dense?: boolean;
  crowded?: boolean;
}

const classes = {
  root: 'ox-frame-player p-component',
  group: 'ox-frame-player-group',
  buttons: 'ox-frame-player-buttons',
  button: 'ox-frame-player-button',
  play: 'ox-frame-player-button ox-frame-player-play',
  loop: 'ox-frame-player-button ox-frame-player-loop',
  icon: 'p-button-icon ox-frame-player-icon',
  time: 'ox-frame-player-time',
  clock: 'ox-frame-player-clock',
  relative: ({ future }: Params) => ['ox-frame-player-relative', { 'ox-frame-player-relative-future': future }],
  track: 'ox-frame-player-track',
  slider: 'ox-frame-player-slider',
  ticks: ({ dense }: Params) => ['ox-frame-player-ticks', { 'ox-frame-player-ticks-dense': dense }],
  tick: ({ future, now, active }: Params) => [
    'ox-frame-player-tick',
    { 'ox-frame-player-tick-future': future, 'ox-frame-player-tick-now': now, 'ox-frame-player-tick-active': active },
  ],
  scale: 'ox-frame-player-scale',
  scaleEnd: ({ crowded }: Params) => ['ox-frame-player-scale-end', { 'ox-frame-player-scale-end-crowded': crowded }],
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
  button = 'ox-frame-player-button',
  play = 'ox-frame-player-play',
  loop = 'ox-frame-player-loop',
  icon = 'ox-frame-player-icon',
  time = 'ox-frame-player-time',
  clock = 'ox-frame-player-clock',
  relative = 'ox-frame-player-relative',
  track = 'ox-frame-player-track',
  ticks = 'ox-frame-player-ticks',
  tick = 'ox-frame-player-tick',
  scale = 'ox-frame-player-scale',
  scaleEnd = 'ox-frame-player-scale-end',
  scaleNow = 'ox-frame-player-scale-now',
}
