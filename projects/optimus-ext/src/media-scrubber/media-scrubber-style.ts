import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mediaScrubberTokens } from './media-scrubber-tokens';

/** The CSS of `ox-media-scrubber`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-media-scrubber { display: block; min-width: 0; }
  .ox-media-scrubber-surface {
    position: relative;
    height: dt('oxmediascrubber.bar.height');
    cursor: pointer;
    touch-action: none;
    user-select: none;
  }
  .ox-media-scrubber-surface:focus-visible {
    outline: dt('oxmediascrubber.focus.ringWidth') solid dt('oxmediascrubber.focus.ringColor');
    outline-offset: dt('oxmediascrubber.focus.ringOffset');
    border-radius: dt('oxmediascrubber.bar.radius');
  }
  .ox-media-scrubber-dragging .ox-media-scrubber-surface { cursor: grabbing; }
  .ox-media-scrubber-disabled .ox-media-scrubber-surface { opacity: dt('oxmediascrubber.disabled.opacity'); cursor: default; pointer-events: none; }
  .ox-media-scrubber-track {
    position: absolute;
    inset: 0;
    overflow: hidden;
    border-radius: dt('oxmediascrubber.bar.radius');
    background: dt('oxmediascrubber.bar.trackBackground');
  }
  .ox-media-scrubber-played {
    position: absolute;
    inset: 0 auto 0 0;
    background: dt('oxmediascrubber.bar.playedBackground');
  }
  .ox-media-scrubber-span {
    position: absolute;
    top: 0;
    bottom: 0;
    min-width: dt('oxmediascrubber.span.minWidth');
    background: dt('oxmediascrubber.span.color');
    opacity: dt('oxmediascrubber.span.opacity');
  }
  .ox-media-scrubber-future {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    background: repeating-linear-gradient(135deg, transparent 0 4px, dt('oxmediascrubber.future.stripe') 4px 6px);
  }
  .ox-media-scrubber-thumb {
    position: absolute;
    top: -0.25rem;
    bottom: -0.25rem;
    width: dt('oxmediascrubber.bar.thumbWidth');
    transform: translateX(-50%);
    border-radius: 2px;
    background: dt('oxmediascrubber.bar.thumbColor');
  }

  /* The thin variant: a slim track that thickens under the pointer, a round knob. */
  .ox-media-scrubber-line .ox-media-scrubber-surface { height: dt('oxmediascrubber.line.height'); }
  .ox-media-scrubber-line .ox-media-scrubber-track {
    inset: 50% 0 auto;
    height: dt('oxmediascrubber.line.trackHeight');
    transform: translateY(-50%);
    border-radius: dt('oxmediascrubber.line.radius');
    background: dt('oxmediascrubber.line.trackBackground');
    transition: height 120ms;
  }
  .ox-media-scrubber-line .ox-media-scrubber-surface:hover .ox-media-scrubber-track { height: dt('oxmediascrubber.line.trackHoverHeight'); }
  .ox-media-scrubber-line .ox-media-scrubber-played { background: dt('oxmediascrubber.line.playedBackground'); }
  .ox-media-scrubber-line .ox-media-scrubber-thumb {
    top: 50%;
    bottom: auto;
    width: dt('oxmediascrubber.line.thumbSize');
    height: dt('oxmediascrubber.line.thumbSize');
    transform: translate(-50%, -50%);
    border-radius: 50%;
    background: dt('oxmediascrubber.line.thumbColor');
  }
  @media (prefers-reduced-motion: reduce) {
    .ox-media-scrubber-line .ox-media-scrubber-track { transition: none; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { disabled(): boolean; scrubbing(): boolean; variant(): string } }) => [
    'ox-media-scrubber p-component',
    { 'ox-media-scrubber-disabled': instance.disabled(), 'ox-media-scrubber-dragging': instance.scrubbing(), 'ox-media-scrubber-line': instance.variant() === 'line' },
  ],
  surface: 'ox-media-scrubber-surface',
  track: 'ox-media-scrubber-track',
  played: 'ox-media-scrubber-played',
  span: 'ox-media-scrubber-span',
  future: 'ox-media-scrubber-future',
  thumb: 'ox-media-scrubber-thumb',
};

@Injectable()
export class MediaScrubberStyle extends OxStyle {
  override name = 'oxmediascrubber';
  override tokens = mediaScrubberTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MediaScrubberClasses {
  root = 'ox-media-scrubber',
  disabled = 'ox-media-scrubber-disabled',
  line = 'ox-media-scrubber-line',
  surface = 'ox-media-scrubber-surface',
  track = 'ox-media-scrubber-track',
  played = 'ox-media-scrubber-played',
  span = 'ox-media-scrubber-span',
  future = 'ox-media-scrubber-future',
  thumb = 'ox-media-scrubber-thumb',
}
