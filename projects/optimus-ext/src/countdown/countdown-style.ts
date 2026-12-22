import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { countdownTokens } from './countdown-tokens';

/** The CSS of `ox-countdown`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-countdown {
    display: flex;
    flex-direction: column;
    gap: dt('oxcountdown.root.gap');
    padding: dt('oxcountdown.root.padding');
    border: 1px solid dt('oxcountdown.root.border.color');
    border-radius: dt('oxcountdown.root.border.radius');
    background: dt('oxcountdown.root.background');
    color: dt('oxcountdown.root.color');
  }
  .ox-countdown-running { border-color: dt('oxcountdown.running.border.color'); }
  .ox-countdown-done {
    border-color: dt('oxcountdown.done.border.color');
    background: dt('oxcountdown.done.background');
  }
  .ox-countdown-head,
  .ox-countdown-row {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-width: 0;
  }
  .ox-countdown-label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-weight: dt('oxcountdown.label.font.weight');
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ox-countdown-state {
    color: dt('oxcountdown.state.color');
    font-size: dt('oxcountdown.state.font.size');
  }
  .ox-countdown-done .ox-countdown-state {
    color: dt('oxcountdown.done.color');
    font-weight: 600;
  }
  .ox-countdown-face {
    flex: 1;
    min-width: 0;
    font-size: dt('oxcountdown.face.font.size');
    font-weight: dt('oxcountdown.face.font.weight');
    font-variant-numeric: tabular-nums;
  }
  .ox-countdown-actions {
    display: flex;
    gap: 0.125rem;
  }
  @media (prefers-reduced-motion: no-preference) {
    .ox-countdown-done .ox-countdown-face {
      animation: ox-countdown-blink dt('oxcountdown.blink.duration') steps(2) infinite;
    }
  }
  @keyframes ox-countdown-blink {
    50% { opacity: 0.4; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { running(): boolean; done(): boolean } }) => [
    'ox-countdown p-component',
    { 'ox-countdown-running': instance.running() && !instance.done() },
    { 'ox-countdown-done': instance.done() },
  ],
  head: 'ox-countdown-head',
  label: 'ox-countdown-label',
  state: 'ox-countdown-state',
  row: 'ox-countdown-row',
  face: 'ox-countdown-face',
  actions: 'ox-countdown-actions',
};

@Injectable()
export class CountdownStyle extends OxStyle {
  override name = 'oxcountdown';
  override tokens = countdownTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum CountdownClasses {
  root = 'ox-countdown',
  head = 'ox-countdown-head',
  label = 'ox-countdown-label',
  state = 'ox-countdown-state',
  row = 'ox-countdown-row',
  face = 'ox-countdown-face',
  actions = 'ox-countdown-actions',
}
