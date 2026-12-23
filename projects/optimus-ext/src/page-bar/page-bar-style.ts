import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { pageBarTokens } from './page-bar-tokens';

/** The CSS of the bars, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  @property --ox-page-bar-fade-start { syntax: '<length>'; inherits: false; initial-value: 0px; }
  @property --ox-page-bar-fade-end { syntax: '<length>'; inherits: false; initial-value: 0px; }
  @keyframes ox-page-bar-fade {
    0% { --ox-page-bar-fade-start: 0px; --ox-page-bar-fade-end: dt('oxpagebar.toolbar.fadeSize'); }
    8%, 92% { --ox-page-bar-fade-start: dt('oxpagebar.toolbar.fadeSize'); --ox-page-bar-fade-end: dt('oxpagebar.toolbar.fadeSize'); }
    100% { --ox-page-bar-fade-start: dt('oxpagebar.toolbar.fadeSize'); --ox-page-bar-fade-end: 0px; }
  }

  .ox-pane-bar,
  .ox-page-toolbar {
    display: flex;
    flex: none;
    flex-wrap: wrap;
    align-items: center;
    gap: dt('oxpagebar.root.gap');
    box-sizing: border-box;
    min-width: 0;
    border-bottom: 1px solid dt('oxpagebar.root.borderColor');
  }
  .ox-pane-bar { min-height: dt('oxpagebar.pane.minHeight'); padding: dt('oxpagebar.pane.padding'); }
  .ox-page-toolbar { min-height: dt('oxpagebar.toolbar.minHeight'); padding: dt('oxpagebar.toolbar.padding'); }

  .ox-page-bar-title {
    min-width: 0;
    margin: 0;
    overflow: hidden;
    font-size: dt('oxpagebar.title.fontSize');
    font-weight: dt('oxpagebar.title.fontWeight');
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ox-page-bar-icon { flex: none; color: dt('oxpagebar.icon.color'); }
  .ox-page-bar-count {
    flex: none;
    padding: dt('oxpagebar.count.padding');
    border-radius: dt('oxpagebar.count.borderRadius');
    background: dt('oxpagebar.count.background');
    color: dt('oxpagebar.count.color');
    font-variant-numeric: tabular-nums;
  }
  .ox-page-bar-note { color: dt('oxpagebar.note.color'); font-size: dt('oxpagebar.note.fontSize'); }
  .ox-page-bar-spacer { flex: 1 1 0; }
  .ox-page-bar-actions { display: flex; flex: none; align-items: center; gap: dt('oxpagebar.actions.gap'); min-width: 0; margin-inline-start: auto; }
  .ox-page-bar-search { display: block; flex: 0 1 dt('oxpagebar.search.width'); width: dt('oxpagebar.search.width'); min-width: 0; }
  .ox-page-bar-slot { display: flex; align-items: center; gap: dt('oxpagebar.root.gap'); min-width: 0; }
  .ox-page-bar-slot:empty { display: none; }

  /* One row at any width: the search gives way first, then the row scrolls sideways, its edge fading while more is hidden. */
  .ox-page-toolbar-scroll { flex-wrap: nowrap; overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: none; }
  .ox-page-toolbar-scroll > * { flex: 0 0 auto; }
  .ox-page-toolbar-scroll > .ox-page-bar-search { flex: 0 1 dt('oxpagebar.search.width'); min-width: dt('oxpagebar.search.narrowWidth'); }
  .ox-page-toolbar-scroll > .ox-page-bar-spacer { flex: 1 0 0; }
  @supports (animation-timeline: scroll()) {
    .ox-page-toolbar-scroll {
      mask-image: linear-gradient(to right, transparent, #000 var(--ox-page-bar-fade-start), #000 calc(100% - var(--ox-page-bar-fade-end)), transparent);
      animation: ox-page-bar-fade linear both;
      animation-timeline: scroll(self inline);
    }
  }
  @media (max-width: 48rem) {
    .ox-page-bar-search, .ox-page-toolbar-scroll > .ox-page-bar-search { flex-grow: 1; }
    :not(.ox-page-toolbar-scroll) > .ox-page-bar-search { flex-basis: 100%; width: auto; }
  }
`;

const classes = {
  pane: 'ox-pane-bar',
  toolbar: ({ instance }: { instance: { narrow(): string } }) => ['ox-page-toolbar', { 'ox-page-toolbar-scroll': instance.narrow() === 'scroll' }],
};

@Injectable()
export class PageBarStyle extends OxStyle {
  override name = 'oxpagebar';
  override tokens = pageBarTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for styling unstyled mode. */
export enum PageBarClasses {
  pane = 'ox-pane-bar',
  toolbar = 'ox-page-toolbar',
  title = 'ox-page-bar-title',
  icon = 'ox-page-bar-icon',
  count = 'ox-page-bar-count',
  note = 'ox-page-bar-note',
  spacer = 'ox-page-bar-spacer',
  actions = 'ox-page-bar-actions',
  search = 'ox-page-bar-search',
  slot = 'ox-page-bar-slot',
}
