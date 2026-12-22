import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { pageLayoutTokens } from './page-layout-tokens';

/** The CSS of `ox-page-layout`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-page-layout { display: flex; flex: 1 1 0; min-width: 0; min-height: 0; }
  .ox-page-layout-side,
  .ox-page-layout-detail {
    display: flex;
    flex: none;
    flex-direction: column;
    box-sizing: border-box;
    min-width: 0;
    min-height: 0;
    overflow-y: auto;
    border-right: 1px solid dt('oxpagelayout.root.borderColor');
  }
  .ox-page-layout-side { width: dt('oxpagelayout.side.width'); background: dt('oxpagelayout.side.background'); }
  .ox-page-layout-wide > .ox-page-layout-side { width: dt('oxpagelayout.side.wideWidth'); }
  .ox-page-layout-detail { width: dt('oxpagelayout.detail.width'); background: dt('oxpagelayout.detail.background'); }
  .ox-page-layout-main {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    gap: dt('oxpagelayout.main.gap');
    box-sizing: border-box;
    min-width: 0;
    min-height: 0;
    padding: dt('oxpagelayout.main.padding');
    overflow-y: auto;
  }
  .ox-page-layout-flush { gap: 0; padding: 0; }
  .ox-page-layout-no-side > .ox-page-layout-side { display: none; }

  .ox-page-layout-narrow { flex-direction: column; }
  .ox-page-layout-narrow > :is(.ox-page-layout-side, .ox-page-layout-detail) { width: auto; border-right: 0; }
  /* Under each other: the list on top keeps a share, the page gets the rest. An open detail takes the list's place. */
  .ox-page-layout-narrow > .ox-page-layout-side { max-height: dt('oxpagelayout.side.stackedHeight'); border-bottom: 1px solid dt('oxpagelayout.root.borderColor'); }
  .ox-page-layout-narrow > .ox-page-layout-detail { flex: 1 1 0; border-bottom: 1px solid dt('oxpagelayout.root.borderColor'); }
  .ox-page-layout-narrow:has(> .ox-page-layout-detail) > .ox-page-layout-side { display: none; }
  /* One at a time. */
  .ox-page-layout-one > :is(.ox-page-layout-side, .ox-page-layout-detail) { flex: 1 1 0; max-height: none; border-bottom: 0; }
  .ox-page-layout-one:not(.ox-page-layout-at-main) > .ox-page-layout-main,
  .ox-page-layout-one.ox-page-layout-at-main > :is(.ox-page-layout-side, .ox-page-layout-detail) { display: none; }
  /* The main part first (a map), the list under it, the two scrolling as one. */
  .ox-page-layout-first { overflow-y: auto; }
  .ox-page-layout-first > .ox-page-layout-main { flex: none; order: -1; min-height: dt('oxpagelayout.main.firstHeight'); }
  .ox-page-layout-first > :is(.ox-page-layout-side, .ox-page-layout-detail) {
    flex: none;
    max-height: none;
    overflow: visible;
    border-top: 1px solid dt('oxpagelayout.root.borderColor');
    border-bottom: 0;
  }

  .ox-page-layout-back {
    display: none;
    flex: none;
    align-items: center;
    justify-content: center;
    width: dt('oxpagelayout.back.size');
    height: dt('oxpagelayout.back.size');
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    color: dt('oxpagelayout.back.color');
    text-decoration: none;
    cursor: pointer;
  }
  .ox-page-layout-one .ox-page-layout-back { display: inline-flex; }
  .ox-page-layout-back:hover { background: dt('oxpagelayout.back.hoverBackground'); color: dt('oxpagelayout.back.hoverColor'); }
  .ox-page-layout-back:focus-visible { outline: 2px solid dt('oxpagelayout.back.focusRingColor'); outline-offset: 1px; }
`;

const classes = {
  root: ({ instance }: { instance: { side(): string; sideHidden(): boolean; isNarrow(): boolean; narrow(): string; view(): string } }) => [
    'ox-page-layout p-component',
    {
      'ox-page-layout-wide': instance.side() === 'wide',
      'ox-page-layout-no-side': instance.sideHidden(),
      'ox-page-layout-narrow': instance.isNarrow(),
      'ox-page-layout-one': instance.isNarrow() && instance.narrow() === 'one',
      'ox-page-layout-first': instance.isNarrow() && instance.narrow() === 'main-first',
      'ox-page-layout-at-main': instance.view() === 'main',
    },
  ],
};

@Injectable()
export class PageLayoutStyle extends OxStyle {
  override name = 'oxpagelayout';
  override tokens = pageLayoutTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum PageLayoutClasses {
  root = 'ox-page-layout',
  side = 'ox-page-layout-side',
  detail = 'ox-page-layout-detail',
  main = 'ox-page-layout-main',
  back = 'ox-page-layout-back',
}
