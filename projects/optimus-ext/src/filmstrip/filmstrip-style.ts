import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { filmstripTokens } from './filmstrip-tokens';

/** The CSS of `ox-filmstrip`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-filmstrip {
    display: flex;
    align-items: center;
    gap: dt('oxfilmstrip.root.gap');
    min-width: 0;
    font-size: dt('oxfilmstrip.root.fontSize');
  }
  .ox-filmstrip-strip {
    position: relative;
    flex: 1;
    display: flex;
    gap: dt('oxfilmstrip.strip.gap');
    min-width: 0;
    overflow-x: auto;
    padding: dt('oxfilmstrip.strip.padding');
    scrollbar-width: thin;
  }
  .ox-filmstrip-frame {
    flex: 0 0 auto;
    box-sizing: border-box;
    width: dt('oxfilmstrip.frame.width');
    padding: dt('oxfilmstrip.frame.padding');
    border: 2px solid transparent;
    border-radius: dt('oxfilmstrip.frame.borderRadius');
    cursor: pointer;
  }
  .ox-filmstrip-frame:hover { background: dt('oxfilmstrip.frame.hoverBackground'); }
  .ox-filmstrip-frame:focus-visible {
    outline: dt('oxfilmstrip.focus.ringWidth') solid dt('oxfilmstrip.focus.ringColor');
    outline-offset: dt('oxfilmstrip.focus.ringOffset');
  }
  .ox-filmstrip-frame-current { border-color: dt('oxfilmstrip.frame.currentBorderColor'); }
  .ox-filmstrip-thumb {
    position: relative;
    aspect-ratio: dt('oxfilmstrip.thumb.aspectRatio');
    overflow: hidden;
    border-radius: dt('oxfilmstrip.thumb.borderRadius');
    background: dt('oxfilmstrip.thumb.background');
  }
  /* What a slot draws fills the thumbnail, as the default picture does. */
  .ox-filmstrip-thumb > * { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
  .ox-filmstrip-image { object-fit: cover; }
  .ox-filmstrip-caption {
    display: block;
    padding-top: 0.125rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: dt('oxfilmstrip.caption.color');
    font-variant-numeric: tabular-nums;
  }
  .ox-filmstrip-frame-current .ox-filmstrip-caption { color: dt('oxfilmstrip.caption.currentColor'); font-weight: 600; }
`;

const classes = {
  root: 'ox-filmstrip p-component',
  strip: 'ox-filmstrip-strip',
  frame: ({ current }: { current: boolean }) => ['ox-filmstrip-frame', { 'ox-filmstrip-frame-current': current }],
  thumb: 'ox-filmstrip-thumb',
  image: 'ox-filmstrip-image',
  caption: 'ox-filmstrip-caption',
  button: 'ox-filmstrip-button',
};

@Injectable()
export class FilmstripStyle extends OxStyle {
  override name = 'oxfilmstrip';
  override tokens = filmstripTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum FilmstripClasses {
  root = 'ox-filmstrip',
  strip = 'ox-filmstrip-strip',
  frame = 'ox-filmstrip-frame',
  current = 'ox-filmstrip-frame-current',
  thumb = 'ox-filmstrip-thumb',
  image = 'ox-filmstrip-image',
  caption = 'ox-filmstrip-caption',
  button = 'ox-filmstrip-button',
}
