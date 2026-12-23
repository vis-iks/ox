import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { videoPlayerTokens } from './video-player-tokens';

/** The CSS of `ox-video-player`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-video-player {
    position: relative;
    display: block;
    width: 100%;
    /* On its own it is a box of the ratio input (the host's aspect-ratio); a viewer that gives it
       height: 100% gets the picture letterboxed in that space instead. */
    height: auto;
    min-height: 0;
    aspect-ratio: var(--ox-video-ratio, 1.7778);
    container-type: size;
  }
  .ox-video-player:fullscreen { background: dt('oxvideoplayer.root.fullscreenBackground'); }
  .ox-video-player-idle { cursor: none; }
  .ox-video-player-stage { position: relative; display: grid; width: 100%; height: 100%; place-items: center; }
  .ox-video-player-frame {
    position: relative;
    width: min(100cqw, 100cqh * var(--ox-video-ratio, 1.7778));
    aspect-ratio: var(--ox-video-ratio, 1.7778);
    max-height: 100cqh;
    cursor: pointer;
  }
  .ox-video-player-video,
  .ox-video-player-still { display: block; width: 100%; height: 100%; }
  .ox-video-player-video { object-fit: contain; background: dt('oxvideoplayer.video.background'); }
  .ox-video-player-start { position: absolute; inset: 0; display: grid; place-items: center; pointer-events: none; }
  .ox-video-player-start .pi {
    display: grid;
    place-items: center;
    width: dt('oxvideoplayer.start.size');
    height: dt('oxvideoplayer.start.size');
    border-radius: 50%;
    background: dt('oxvideoplayer.start.background');
    color: dt('oxvideoplayer.start.color');
    font-size: 1.5rem;
  }
  /* The controls over the bottom of the picture, on a gradient so they read on any frame. */
  .ox-video-player-bar {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    padding: dt('oxvideoplayer.bar.padding');
    background: linear-gradient(transparent, dt('oxvideoplayer.bar.shade'));
    color: dt('oxvideoplayer.bar.color');
    transition: opacity dt('oxvideoplayer.bar.transition');
    --p-oxmediascrubber-line-track-background: dt('oxvideoplayer.scrubber.trackBackground');
  }
  .ox-video-player-idle .ox-video-player-bar:not(:focus-within) { opacity: 0; pointer-events: none; }
  .ox-video-player-scrub { margin: 0 0.375rem; }
  .ox-video-player-controls { display: flex; align-items: center; gap: 0.125rem; min-width: 0; }
  .ox-video-player .ox-video-player-button.p-button {
    flex: none;
    color: dt('oxvideoplayer.button.color');
  }
  .ox-video-player .ox-video-player-button.p-button:not(:disabled):hover { background: dt('oxvideoplayer.button.hoverBackground'); color: dt('oxvideoplayer.button.color'); }
  .ox-video-player .ox-video-player-button.p-button:focus-visible { outline: 2px solid dt('oxvideoplayer.button.focusRingColor'); outline-offset: 1px; }
  .ox-video-player-time {
    margin-left: 0.375rem;
    color: dt('oxvideoplayer.bar.mutedColor');
    font-size: 0.8125rem;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .ox-video-player-time span { color: dt('oxvideoplayer.bar.color'); }
  .ox-video-player-spacer { flex: 1; }
  /* No room for them all in a narrow, portrait video: the bar and the arrow keys still seek. */
  @container (max-width: 20rem) {
    .ox-video-player .ox-video-player-button-extra.p-button { display: none; }
  }
  @container (max-width: 13rem) {
    .ox-video-player-time { display: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    .ox-video-player-bar { transition: none; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { idle(): boolean } }) => ['ox-video-player p-component', { 'ox-video-player-idle': instance.idle() }],
  stage: 'ox-video-player-stage',
  frame: 'ox-video-player-frame',
  video: 'ox-video-player-video',
  still: 'ox-video-player-still',
  start: 'ox-video-player-start',
  bar: 'ox-video-player-bar',
  scrub: 'ox-video-player-scrub',
  controls: 'ox-video-player-controls',
  button: ({ extra }: { extra?: boolean } = {}) => ['ox-video-player-button', { 'ox-video-player-button-extra': !!extra }],
  time: 'ox-video-player-time',
  spacer: 'ox-video-player-spacer',
};

@Injectable()
export class VideoPlayerStyle extends OxStyle {
  override name = 'oxvideoplayer';
  override tokens = videoPlayerTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum VideoPlayerClasses {
  root = 'ox-video-player',
  idle = 'ox-video-player-idle',
  stage = 'ox-video-player-stage',
  frame = 'ox-video-player-frame',
  video = 'ox-video-player-video',
  still = 'ox-video-player-still',
  start = 'ox-video-player-start',
  bar = 'ox-video-player-bar',
  scrub = 'ox-video-player-scrub',
  controls = 'ox-video-player-controls',
  button = 'ox-video-player-button',
  time = 'ox-video-player-time',
  spacer = 'ox-video-player-spacer',
}
