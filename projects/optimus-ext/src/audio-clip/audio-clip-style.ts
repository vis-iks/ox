import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { audioClipTokens } from './audio-clip-tokens';

/** The CSS of `ox-audio-clip`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-audio-clip { display: grid; width: 100%; height: 100%; place-items: center; }
  .ox-audio-clip-body {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: dt('oxaudioclip.root.gap');
    width: min(dt('oxaudioclip.root.maxWidth'), 100%);
    padding: dt('oxaudioclip.root.padding');
  }
  .ox-audio-clip-art {
    width: min(dt('oxaudioclip.art.size'), 40vh);
    aspect-ratio: 1;
    overflow: hidden;
    border-radius: dt('oxaudioclip.art.borderRadius');
  }
  .ox-audio-clip-art > * { display: block; width: 100%; height: 100%; }
  .ox-audio-clip-title {
    max-width: 100%;
    margin: 0;
    overflow: hidden;
    font-weight: dt('oxaudioclip.title.fontWeight');
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ox-audio-clip-wave { width: 100%; }
  .ox-audio-clip-controls { display: flex; align-items: center; gap: dt('oxaudioclip.controls.gap'); }
  .ox-audio-clip-spinner.p-progressspinner { width: 1.5rem; height: 1.5rem; }
  .ox-audio-clip-time {
    margin-left: 0.5rem;
    color: dt('oxaudioclip.time.color');
    font-size: dt('oxaudioclip.time.fontSize');
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .ox-audio-clip-time span { color: dt('oxaudioclip.time.currentColor'); }
  .ox-audio-clip-preparing { color: dt('oxaudioclip.muted.color'); }
`;

const classes = {
  root: 'ox-audio-clip p-component',
  body: 'ox-audio-clip-body',
  art: 'ox-audio-clip-art',
  title: 'ox-audio-clip-title',
  wave: 'ox-audio-clip-wave',
  controls: 'ox-audio-clip-controls',
  spinner: 'ox-audio-clip-spinner',
  time: 'ox-audio-clip-time',
  preparing: 'ox-audio-clip-preparing',
};

@Injectable()
export class AudioClipStyle extends OxStyle {
  override name = 'oxaudioclip';
  override tokens = audioClipTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum AudioClipClasses {
  root = 'ox-audio-clip',
  body = 'ox-audio-clip-body',
  art = 'ox-audio-clip-art',
  title = 'ox-audio-clip-title',
  wave = 'ox-audio-clip-wave',
  controls = 'ox-audio-clip-controls',
  spinner = 'ox-audio-clip-spinner',
  time = 'ox-audio-clip-time',
  preparing = 'ox-audio-clip-preparing',
}
