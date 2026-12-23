import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { TRANSIT_MODES } from './transit-line-model';
import { transitLineTokens } from './transit-line-tokens';

const modes = TRANSIT_MODES.map((mode) => `.ox-transitline-${mode} { background: dt('oxtransitline.${mode}.background'); color: dt('oxtransitline.${mode}.color'); }`).join('\n  ');

/** The CSS of `ox-transit-line`, `ox-transit-time` and `ox-transit-platform`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-transitline {
    display: inline-flex;
    align-items: center;
    gap: dt('oxtransitline.gap');
    max-width: 100%;
    min-width: 0;
    box-sizing: border-box;
    padding: dt('oxtransitline.padding');
    border-radius: dt('oxtransitline.border.radius');
    font-size: dt('oxtransitline.font.size');
    font-weight: dt('oxtransitline.font.weight');
    line-height: 1.25rem;
    white-space: nowrap;
    vertical-align: middle;
  }
  ${modes}
  .ox-transitline-sm {
    gap: dt('oxtransitline.sm.gap');
    padding: dt('oxtransitline.sm.padding');
    font-size: dt('oxtransitline.sm.font.size');
  }
  .ox-transitline-icon-only { padding-inline: 0.25rem; }
  .ox-transitline-cancelled { background: dt('oxtransitline.cancelled.background'); color: dt('oxtransitline.cancelled.color'); }
  .ox-transitline-cancelled .ox-transitline-name { text-decoration: line-through; }
  .ox-transitline-icon { flex: none; width: dt('oxtransitline.icon.size'); height: dt('oxtransitline.icon.size'); }
  .ox-transitline-sm .ox-transitline-icon { width: dt('oxtransitline.icon.sm.size'); height: dt('oxtransitline.icon.sm.size'); }
  .ox-transitline-name { overflow: hidden; text-overflow: ellipsis; }

  .ox-transittime {
    display: inline-flex;
    align-items: baseline;
    gap: dt('oxtransitline.time.gap');
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .ox-transittime-cancelled .ox-transittime-planned { text-decoration: line-through; }
  .ox-transittime-delay { font-size: dt('oxtransitline.delay.font.size'); font-weight: dt('oxtransitline.delay.font.weight'); color: dt('oxtransitline.late.color'); }
  .ox-transittime-early { color: dt('oxtransitline.early.color'); }

  .ox-transitplatform {
    display: inline-flex;
    align-items: center;
    gap: dt('oxtransitline.platform.gap');
    font-size: dt('oxtransitline.platform.font.size');
    font-variant-numeric: tabular-nums;
    line-height: 1.375rem;
    white-space: nowrap;
  }
  .ox-transitplatform-label,
  .ox-transitplatform-was { color: dt('oxtransitline.platform.label.color'); }
  .ox-transitplatform-was { text-decoration: line-through; }
  .ox-transitplatform-number {
    box-sizing: border-box;
    min-width: dt('oxtransitline.platform.min.width');
    padding: dt('oxtransitline.platform.padding');
    border-radius: dt('oxtransitline.platform.border.radius');
    background: dt('oxtransitline.platform.background');
    color: dt('oxtransitline.platform.color');
    font-weight: dt('oxtransitline.platform.font.weight');
    text-align: center;
  }
  .ox-transitplatform-changed .ox-transitplatform-number { background: dt('oxtransitline.changed.background'); color: dt('oxtransitline.changed.color'); }
`;

const classes = {
  root: ({ instance }: { instance: { mode(): string; size(): string; cancelled(): boolean; bare(): boolean } }) => [
    'ox-transitline p-component',
    `ox-transitline-${instance.mode()}`,
    { 'ox-transitline-sm': instance.size() === 'small', 'ox-transitline-icon-only': instance.bare(), 'ox-transitline-cancelled': instance.cancelled() },
  ],
  icon: 'ox-transitline-icon',
  name: 'ox-transitline-name',
  time: ({ instance }: { instance: { cancelled(): boolean } }) => ['ox-transittime p-component', { 'ox-transittime-cancelled': instance.cancelled() }],
  planned: 'ox-transittime-planned',
  delay: ({ instance }: { instance: { early(): boolean } }) => ['ox-transittime-delay', { 'ox-transittime-early': instance.early() }],
  platform: ({ instance }: { instance: { changed(): boolean } }) => ['ox-transitplatform p-component', { 'ox-transitplatform-changed': instance.changed() }],
  label: 'ox-transitplatform-label',
  was: 'ox-transitplatform-was',
  number: 'ox-transitplatform-number',
};

@Injectable()
export class TransitLineStyle extends OxStyle {
  override name = 'oxtransitline';
  override tokens = transitLineTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum TransitLineClasses {
  root = 'ox-transitline',
  icon = 'ox-transitline-icon',
  name = 'ox-transitline-name',
  time = 'ox-transittime',
  planned = 'ox-transittime-planned',
  delay = 'ox-transittime-delay',
  platform = 'ox-transitplatform',
  label = 'ox-transitplatform-label',
  was = 'ox-transitplatform-was',
  number = 'ox-transitplatform-number',
}
