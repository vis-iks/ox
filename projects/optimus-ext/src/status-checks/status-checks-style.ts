import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { statusChecksTokens } from './status-checks-tokens';

/** The CSS of `ox-status-checks`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-status-checks { display: block; border: 1px solid dt('oxstatuschecks.border.color'); border-radius: dt('oxstatuschecks.border.radius'); background: dt('oxstatuschecks.background'); color: dt('oxstatuschecks.color'); overflow: hidden; }
  .ox-status-checks-header { display: flex; align-items: center; gap: dt('oxstatuschecks.header.gap'); box-sizing: border-box; width: 100%; padding: dt('oxstatuschecks.header.padding'); border: 0 none; background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; transition: background dt('oxstatuschecks.transition.duration'); }
  .ox-status-checks-header:hover { background: dt('oxstatuschecks.header.hover.background'); }
  .ox-status-checks-header .ox-status-checks-icon { font-size: dt('oxstatuschecks.header.icon.size'); }
  .ox-status-checks-titles { display: flex; flex: 1; flex-direction: column; min-width: 0; }
  .ox-status-checks-headline { font-weight: dt('oxstatuschecks.header.font.weight'); }
  .ox-status-checks-counts, .ox-status-checks-detail, .ox-status-checks-time { color: dt('oxstatuschecks.detail.color'); font-size: dt('oxstatuschecks.detail.font.size'); }
  .ox-status-checks-chevron { flex: none; color: dt('oxstatuschecks.detail.color'); transition: transform dt('oxstatuschecks.transition.duration'); }
  .ox-status-checks-open .ox-status-checks-chevron { transform: rotate(180deg); }
  .ox-status-checks-items { margin: 0; padding: 0; list-style: none; }
  .ox-status-checks-check { display: flex; align-items: center; gap: dt('oxstatuschecks.check.gap'); padding: dt('oxstatuschecks.check.padding'); border-top: 1px solid dt('oxstatuschecks.border.color'); }
  .ox-status-checks-icon { flex: none; width: 1.25rem; text-align: center; }
  .ox-status-checks-passed { color: dt('oxstatuschecks.icon.success'); }
  .ox-status-checks-failed { color: dt('oxstatuschecks.icon.danger'); }
  .ox-status-checks-running { color: dt('oxstatuschecks.icon.info'); }
  .ox-status-checks-queued, .ox-status-checks-skipped { color: dt('oxstatuschecks.icon.secondary'); }
  .ox-status-checks-main { display: flex; flex: 1; flex-wrap: wrap; align-items: baseline; column-gap: 0.5rem; min-width: 0; overflow-wrap: anywhere; }
  .ox-status-checks-name { font-weight: 500; }
  .ox-status-checks-time { flex: none; font-variant-numeric: tabular-nums; }
  .ox-status-checks-link { flex: none; border-radius: dt('oxstatuschecks.border.radius'); color: dt('oxstatuschecks.link.color'); font-size: dt('oxstatuschecks.detail.font.size'); text-decoration: none; }
  .ox-status-checks-link:hover { text-decoration: underline; }
  .ox-status-checks-header, .ox-status-checks-link { outline-color: transparent; }
  .ox-status-checks-header:focus-visible, .ox-status-checks-link:focus-visible {
    box-shadow: dt('oxstatuschecks.focus.ring.shadow');
    outline: dt('oxstatuschecks.focus.ring.width') dt('oxstatuschecks.focus.ring.style') dt('oxstatuschecks.focus.ring.color');
    outline-offset: -1px;
  }
  @media (prefers-reduced-motion: reduce) { .ox-status-checks-header, .ox-status-checks-chevron { transition: none; } .ox-status-checks .pi-spin { animation: none; } }
`;

const classes = {
  root: ({ instance }: { instance: { open(): boolean } }) => ['ox-status-checks p-component', { 'ox-status-checks-open': instance.open() }],
  header: 'ox-status-checks-header',
  titles: 'ox-status-checks-titles',
  headline: 'ox-status-checks-headline',
  counts: 'ox-status-checks-counts',
  chevron: 'ox-status-checks-chevron pi pi-chevron-down',
  items: 'ox-status-checks-items',
  check: 'ox-status-checks-check',
  icon: ({ status }: { status: string }) => ['ox-status-checks-icon', `ox-status-checks-${status}`],
  main: 'ox-status-checks-main',
  name: 'ox-status-checks-name',
  detail: 'ox-status-checks-detail',
  time: 'ox-status-checks-time',
  link: 'ox-status-checks-link',
};

@Injectable()
export class StatusChecksStyle extends OxStyle {
  override name = 'oxstatuschecks';
  override tokens = statusChecksTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum StatusChecksClasses {
  root = 'ox-status-checks',
  header = 'ox-status-checks-header',
  titles = 'ox-status-checks-titles',
  headline = 'ox-status-checks-headline',
  counts = 'ox-status-checks-counts',
  chevron = 'ox-status-checks-chevron',
  items = 'ox-status-checks-items',
  check = 'ox-status-checks-check',
  icon = 'ox-status-checks-icon',
  main = 'ox-status-checks-main',
  name = 'ox-status-checks-name',
  detail = 'ox-status-checks-detail',
  time = 'ox-status-checks-time',
  link = 'ox-status-checks-link',
}
