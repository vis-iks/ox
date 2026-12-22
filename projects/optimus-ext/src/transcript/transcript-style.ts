import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { transcriptTokens } from './transcript-tokens';

/** The CSS of `ox-transcript`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-transcript {
    display: block;
    min-height: 0;
    overflow-y: auto;
  }
  .ox-transcript-list {
    display: flex;
    flex-direction: column;
    gap: dt('oxtranscript.root.gap');
  }
  .ox-transcript-group {
    display: flex;
    flex-direction: column;
  }
  .ox-transcript-chapter {
    margin: 0 0 0.125rem;
    font-size: inherit;
  }
  .ox-transcript-chapter-button,
  .ox-transcript-cue {
    display: grid;
    grid-template-columns: dt('oxtranscript.time.width') minmax(0, 1fr);
    gap: dt('oxtranscript.row.gap');
    width: 100%;
    padding: dt('oxtranscript.row.padding');
    border: 0;
    border-radius: dt('oxtranscript.row.border.radius');
    background: none;
    color: dt('oxtranscript.row.color');
    font: inherit;
    text-align: start;
    cursor: pointer;
  }
  .ox-transcript-chapter-button {
    color: dt('oxtranscript.chapter.color');
    font-weight: dt('oxtranscript.chapter.font.weight');
  }
  .ox-transcript-chapter-button:hover,
  .ox-transcript-cue:hover {
    background: dt('oxtranscript.row.hover.background');
  }
  .ox-transcript-chapter-button:focus-visible,
  .ox-transcript-cue:focus-visible {
    outline: dt('oxtranscript.focus.ring.width') dt('oxtranscript.focus.ring.style') dt('oxtranscript.focus.ring.color');
    outline-offset: dt('oxtranscript.focus.ring.offset');
  }
  .ox-transcript-cue {
    line-height: 1.5;
  }
  .ox-transcript-cue.ox-transcript-current {
    background: dt('oxtranscript.current.background');
    color: dt('oxtranscript.current.color');
  }
  .ox-transcript-chapter-button.ox-transcript-current {
    color: dt('oxtranscript.chapter.current.color');
  }
  .ox-transcript-time {
    color: dt('oxtranscript.time.color');
    font-size: dt('oxtranscript.time.font.size');
    font-variant-numeric: tabular-nums;
    line-height: 1.85;
  }
  .ox-transcript-current .ox-transcript-time {
    color: inherit;
  }
  .ox-transcript-empty {
    margin: 0;
    color: dt('oxtranscript.empty.color');
  }
`;

const classes = {
  root: 'ox-transcript p-component',
  list: 'ox-transcript-list',
  group: 'ox-transcript-group',
  chapter: 'ox-transcript-chapter',
  chapterButton: ({ current }: { current?: boolean }) => ['ox-transcript-chapter-button', { 'ox-transcript-current': !!current }],
  cue: ({ current }: { current?: boolean }) => ['ox-transcript-cue', { 'ox-transcript-current': !!current }],
  time: 'ox-transcript-time',
  text: 'ox-transcript-text',
  empty: 'ox-transcript-empty',
};

@Injectable()
export class TranscriptStyle extends OxStyle {
  override name = 'oxtranscript';
  override tokens = transcriptTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum TranscriptClasses {
  root = 'ox-transcript',
  list = 'ox-transcript-list',
  group = 'ox-transcript-group',
  chapter = 'ox-transcript-chapter',
  chapterButton = 'ox-transcript-chapter-button',
  cue = 'ox-transcript-cue',
  current = 'ox-transcript-current',
  time = 'ox-transcript-time',
  text = 'ox-transcript-text',
  empty = 'ox-transcript-empty',
}
