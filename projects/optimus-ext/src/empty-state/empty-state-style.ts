import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { emptyStateTokens } from './empty-state-tokens';

/** The CSS of `ox-empty-state`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: dt('oxemptystate.root.gap');
    padding: dt('oxemptystate.root.padding');
    text-align: center;
    color: dt('oxemptystate.root.color');
  }
  /* A template or component of the app's draws it: no layout of ours around it. */
  .ox-empty-state-custom { display: block; }
  .ox-empty-state-icon {
    display: grid;
    place-items: center;
    flex: none;
    width: dt('oxemptystate.icon.size');
    height: dt('oxemptystate.icon.size');
    border-radius: 50%;
    background: color-mix(in srgb, currentColor dt('oxemptystate.icon.background.mix'), transparent);
    font-size: dt('oxemptystate.icon.font.size');
  }
  /* The icon font sets 1rem on the icon itself. */
  .ox-empty-state-icon > .pi { font-size: inherit; }
  .ox-empty-state-text {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    max-width: dt('oxemptystate.text.max.width');
  }
  .ox-empty-state-title {
    color: dt('oxemptystate.title.color');
    font-weight: dt('oxemptystate.title.font.weight');
  }
  .ox-empty-state-body { font-size: dt('oxemptystate.text.font.size'); }
  .ox-empty-state-error .ox-empty-state-icon { color: dt('oxemptystate.error.color'); }
  .ox-empty-state-permission .ox-empty-state-icon,
  .ox-empty-state-offline .ox-empty-state-icon,
  .ox-empty-state-stale .ox-empty-state-icon { color: dt('oxemptystate.warn.color'); }
  /* Loading: the skeleton fills the width, the spinner sits in the middle. */
  .ox-empty-state-loading { align-items: stretch; }
  .ox-empty-state-loading .ox-empty-state-icon { align-self: center; background: none; }
  .ox-empty-state-loading .ox-empty-state-text { align-self: center; }
  .ox-empty-state-skeleton {
    display: grid;
    flex: 1 1 100%;
    gap: 0.5rem;
  }
  .ox-empty-state-skeleton-row {
    display: grid;
    gap: 1rem;
    padding: 0.25rem 0;
  }
  .ox-empty-state-skeleton-line {
    margin: 0;
    font-size: dt('oxemptystate.text.font.size');
  }
  /* Inline: one row, for the stale bar above a list or a state inside a narrow panel. */
  .ox-empty-state-compact,
  .ox-empty-state-stale {
    flex-direction: row;
    flex-wrap: wrap;
    justify-content: flex-start;
    gap: dt('oxemptystate.compact.gap');
    padding: dt('oxemptystate.compact.padding');
    text-align: start;
  }
  .ox-empty-state-compact .ox-empty-state-icon,
  .ox-empty-state-stale .ox-empty-state-icon {
    width: dt('oxemptystate.icon.compact.size');
    height: dt('oxemptystate.icon.compact.size');
    font-size: dt('oxemptystate.icon.compact.font.size');
  }
  /* In a narrow panel the action wraps under the text instead of squeezing it. */
  .ox-empty-state-compact .ox-empty-state-text,
  .ox-empty-state-stale .ox-empty-state-text {
    flex: 1 1 10rem;
    min-width: 0;
    max-width: none;
  }
  .ox-empty-state-stale {
    border: 1px solid color-mix(in srgb, dt('oxemptystate.warn.color') dt('oxemptystate.stale.border.mix'), transparent);
    border-radius: dt('oxemptystate.stale.border.radius');
    background: color-mix(in srgb, dt('oxemptystate.warn.color') dt('oxemptystate.stale.background.mix'), dt('oxemptystate.stale.surface'));
  }
  .ox-empty-state-stale .ox-empty-state-icon { background: none; }
`;

const classes = {
  root: ({ instance }: { instance: { kind(): string; compact(): boolean; custom(): boolean } }) =>
    instance.custom()
      ? ['ox-empty-state-custom']
      : ['ox-empty-state p-component', `ox-empty-state-${instance.kind()}`, { 'ox-empty-state-compact': instance.compact() }],
  icon: 'ox-empty-state-icon',
  text: 'ox-empty-state-text',
  title: 'ox-empty-state-title',
  body: 'ox-empty-state-body',
  action: 'ox-empty-state-action',
  skeleton: 'ox-empty-state-skeleton',
  skeletonRow: 'ox-empty-state-skeleton-row',
  skeletonLine: 'ox-empty-state-skeleton-line',
};

@Injectable()
export class EmptyStateStyle extends OxStyle {
  override name = 'oxemptystate';
  override tokens = emptyStateTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum EmptyStateClasses {
  root = 'ox-empty-state',
  icon = 'ox-empty-state-icon',
  text = 'ox-empty-state-text',
  title = 'ox-empty-state-title',
  body = 'ox-empty-state-body',
  action = 'ox-empty-state-action',
  skeleton = 'ox-empty-state-skeleton',
}
