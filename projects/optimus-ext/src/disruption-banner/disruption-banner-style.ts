import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { disruptionBannerTokens } from './disruption-banner-tokens';

const severities = ['info', 'warn', 'danger']
  .map((severity) => `.ox-disruptionbanner-${severity} { background: dt('oxdisruptionbanner.${severity}.background'); border-color: dt('oxdisruptionbanner.${severity}.border.color'); color: dt('oxdisruptionbanner.${severity}.color'); }`)
  .join('\n  ');

/** The CSS of `ox-disruption-banner`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-disruptionbanner { display: block; }
  .ox-disruptionbanner:empty { display: none; }
  .ox-disruptionbanner-box {
    display: flex;
    align-items: flex-end;
    flex-wrap: wrap;
    gap: dt('oxdisruptionbanner.gap');
    padding: dt('oxdisruptionbanner.padding');
    border: dt('oxdisruptionbanner.border.width') solid transparent;
    border-radius: dt('oxdisruptionbanner.border.radius');
  }
  ${severities}
  .ox-disruptionbanner-list {
    display: grid;
    flex: 1 1 20rem;
    gap: dt('oxdisruptionbanner.gap');
    min-width: 0;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .ox-disruptionbanner-item { display: flex; gap: dt('oxdisruptionbanner.gap'); min-width: 0; }
  .ox-disruptionbanner-icon { flex: none; width: dt('oxdisruptionbanner.icon.size'); height: 1lh; }
  .ox-disruptionbanner-text { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: 0.75rem; min-width: 0; overflow-wrap: anywhere; }
  .ox-disruptionbanner-title { color: inherit; font-weight: dt('oxdisruptionbanner.title.font.weight'); text-decoration: none; }
  a.ox-disruptionbanner-title:hover { text-decoration: underline; }
  .ox-disruptionbanner-detail { font-size: dt('oxdisruptionbanner.detail.font.size'); }
  .ox-disruptionbanner-more {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    margin: 0 0 0 auto;
    padding: 0.125rem 0.25rem;
    border: 0 none;
    border-radius: dt('oxdisruptionbanner.more.border.radius');
    background: none;
    color: inherit;
    font: inherit;
    font-size: dt('oxdisruptionbanner.more.font.size');
    font-weight: dt('oxdisruptionbanner.more.font.weight');
    white-space: nowrap;
    cursor: pointer;
  }
  .ox-disruptionbanner-more:hover { text-decoration: underline; }
  .ox-disruptionbanner-more svg { width: 0.75rem; height: 0.75rem; transition: transform dt('oxdisruptionbanner.transition.duration'); }
  .ox-disruptionbanner-more[aria-expanded='true'] svg { transform: rotate(180deg); }
  .ox-disruptionbanner-more,
  a.ox-disruptionbanner-title { outline-color: transparent; }
  .ox-disruptionbanner-more:focus-visible,
  a.ox-disruptionbanner-title:focus-visible {
    box-shadow: dt('oxdisruptionbanner.more.focus.ring.shadow');
    outline: dt('oxdisruptionbanner.more.focus.ring.width') dt('oxdisruptionbanner.more.focus.ring.style') currentColor;
    outline-offset: dt('oxdisruptionbanner.more.focus.ring.offset');
  }
  @media (prefers-reduced-motion: reduce) {
    .ox-disruptionbanner-more svg { transition: none; }
  }
`;

const classes = {
  root: 'ox-disruptionbanner p-component',
  box: ({ severity }: { severity: string }) => ['ox-disruptionbanner-box', `ox-disruptionbanner-${severity}`],
  list: 'ox-disruptionbanner-list',
  item: 'ox-disruptionbanner-item',
  icon: 'ox-disruptionbanner-icon',
  text: 'ox-disruptionbanner-text',
  title: 'ox-disruptionbanner-title',
  detail: 'ox-disruptionbanner-detail',
  more: 'ox-disruptionbanner-more',
};

@Injectable()
export class DisruptionBannerStyle extends OxStyle {
  override name = 'oxdisruptionbanner';
  override tokens = disruptionBannerTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum DisruptionBannerClasses {
  root = 'ox-disruptionbanner',
  box = 'ox-disruptionbanner-box',
  list = 'ox-disruptionbanner-list',
  item = 'ox-disruptionbanner-item',
  icon = 'ox-disruptionbanner-icon',
  text = 'ox-disruptionbanner-text',
  title = 'ox-disruptionbanner-title',
  detail = 'ox-disruptionbanner-detail',
  more = 'ox-disruptionbanner-more',
}
