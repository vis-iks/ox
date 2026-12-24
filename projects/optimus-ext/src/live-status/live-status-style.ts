import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { liveStatusTokens } from './live-status-tokens';

/** The CSS of `ox-live-status`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-live-status { display: flex; flex-direction: column; gap: dt('oxlivestatus.gap'); color: dt('oxlivestatus.color'); }
  .ox-live-status-heading { font-size: dt('oxlivestatus.heading.font.size'); font-weight: dt('oxlivestatus.heading.font.weight'); line-height: 1.3; text-wrap: balance; }
  .ox-live-status-detail { color: dt('oxlivestatus.detail.color'); }
  .ox-live-status-bar { display: flex; gap: dt('oxlivestatus.bar.gap'); }
  .ox-live-status-part { flex: 1; height: dt('oxlivestatus.bar.height'); border-radius: dt('oxlivestatus.bar.border.radius'); background: dt('oxlivestatus.bar.background'); overflow: hidden; }
  .ox-live-status-value { display: block; height: 100%; background: dt('oxlivestatus.bar.value.background'); transition: width dt('oxlivestatus.bar.transition.duration') ease-out; }
  .ox-live-status-person { display: flex; align-items: center; gap: 0.75rem; }
  .ox-live-status-person:empty { display: none; }
  @media (prefers-reduced-motion: reduce) { .ox-live-status-value { transition: none; } }
`;

const classes = {
  root: 'ox-live-status p-component',
  text: 'ox-live-status-text',
  heading: 'ox-live-status-heading',
  detail: 'ox-live-status-detail',
  bar: 'ox-live-status-bar',
  part: 'ox-live-status-part',
  value: 'ox-live-status-value',
  person: 'ox-live-status-person',
};

@Injectable()
export class LiveStatusStyle extends OxStyle {
  override name = 'oxlivestatus';
  override tokens = liveStatusTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum LiveStatusClasses {
  root = 'ox-live-status',
  text = 'ox-live-status-text',
  heading = 'ox-live-status-heading',
  detail = 'ox-live-status-detail',
  bar = 'ox-live-status-bar',
  part = 'ox-live-status-part',
  value = 'ox-live-status-value',
  person = 'ox-live-status-person',
}
