import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapToolBarTokens } from './map-tool-bar-tokens';

/** The CSS of `ox-map-tool-bar`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-tool-bar { display: block; max-width: 100%; min-width: 0; pointer-events: none; }
  .ox-map-tool-bar-top-center,
  .ox-map-tool-bar-bottom-center { position: absolute; left: 50%; z-index: 3; max-width: calc(100% - 1rem); transform: translateX(-50%); }
  .ox-map-tool-bar-top-center { top: 0.5rem; }
  .ox-map-tool-bar-bottom-center { bottom: 0.5rem; }
  .ox-map-tool-bar-card {
    box-sizing: border-box;
    padding: dt('oxmaptoolbar.card.padding');
    border: 1px solid dt('oxmaptoolbar.card.borderColor');
    border-radius: dt('oxmaptoolbar.card.borderRadius');
    background: dt('oxmaptoolbar.card.background');
    color: dt('oxmaptoolbar.card.color');
    box-shadow: dt('oxmaptoolbar.card.shadow');
    pointer-events: auto;
  }
  .ox-map-tool-bar-row { display: flex; align-items: center; gap: dt('oxmaptoolbar.row.gap'); min-width: 0; }
  .ox-map-tool-bar-icon { flex: none; color: dt('oxmaptoolbar.icon.color'); font-size: 1rem; }
  .ox-map-tool-bar-icon + .ox-map-tool-bar-heading { margin-inline-start: -0.25rem; }
  /* The name, and under it what to do next. */
  .ox-map-tool-bar-heading { display: grid; flex: 0 1 auto; gap: dt('oxmaptoolbar.heading.gap'); min-width: 0; line-height: 1.25rem; }
  .ox-map-tool-bar-title { font-size: dt('oxmaptoolbar.title.font.size'); font-weight: dt('oxmaptoolbar.title.font.weight'); white-space: nowrap; }
  .ox-map-tool-bar-options { display: flex; flex: 1 1 auto; flex-wrap: wrap; align-items: center; gap: 0.25rem 0.5rem; min-width: 0; }
  .ox-map-tool-bar-options:empty { display: none; }
  /* A divider between groups of options: <span class="ox-map-tool-bar-separator"></span>. */
  .ox-map-tool-bar-options .ox-map-tool-bar-separator { flex: none; align-self: stretch; width: 1px; background: dt('oxmaptoolbar.card.border.color'); }
  .ox-map-tool-bar-history, .ox-map-tool-bar-actions { display: flex; flex: none; align-items: center; gap: 0.25rem; }
  .ox-map-tool-bar-actions { margin-inline-start: auto; }
  /* A line around the options and undo; the name and Done need none between them. */
  .ox-map-tool-bar-history, .ox-map-tool-bar-options:not(:empty), .ox-map-tool-bar-history ~ .ox-map-tool-bar-actions, .ox-map-tool-bar-options:not(:empty) ~ .ox-map-tool-bar-actions { padding-inline-start: dt('oxmaptoolbar.row.gap'); border-inline-start: 1px solid dt('oxmaptoolbar.card.border.color'); }
  .ox-map-tool-bar-button.p-button { height: dt('oxmaptoolbar.button.size'); }
  .ox-map-tool-bar-button.p-button.p-button-icon-only { width: dt('oxmaptoolbar.button.size'); }
  @media (max-width: 40rem) {
    .ox-map-tool-bar-row { flex-wrap: wrap; gap: 0.375rem; }
    .ox-map-tool-bar-heading { flex-grow: 1; }
    .ox-map-tool-bar-icon + .ox-map-tool-bar-heading { margin-inline-start: 0; }
    .ox-map-tool-bar-heading + .ox-map-tool-bar-actions { padding-inline-start: 0.375rem; }
    .ox-map-tool-bar-options { flex: 0 1 auto; }
    .ox-map-tool-bar-history, .ox-map-tool-bar-options:not(:empty), .ox-map-tool-bar-history ~ .ox-map-tool-bar-actions, .ox-map-tool-bar-options:not(:empty) ~ .ox-map-tool-bar-actions { padding-inline-start: 0.375rem; }
  }
  /* A phone has no room for the name beside its icon and the options; the bar still says it to a screen reader. */
  @media (max-width: 30rem) {
    .ox-map-tool-bar-icon + .ox-map-tool-bar-heading:has(~ .ox-map-tool-bar-history, ~ .ox-map-tool-bar-options:not(:empty)):not(:has(.ox-map-tool-bar-hint)) { display: none; }
  }
  .ox-map-tool-bar-hint { margin: 0; color: dt('oxmaptoolbar.hint.color'); font-size: dt('oxmaptoolbar.hint.font.size'); }
`;

const classes = {
  root: ({ instance }: { instance: { position(): string } }) => ['ox-map-tool-bar', `ox-map-tool-bar-${instance.position()}`],
  card: 'ox-map-tool-bar-card',
  row: 'ox-map-tool-bar-row',
  icon: 'ox-map-tool-bar-icon',
  heading: 'ox-map-tool-bar-heading',
  title: 'ox-map-tool-bar-title',
  options: 'ox-map-tool-bar-options',
  history: 'ox-map-tool-bar-history',
  actions: 'ox-map-tool-bar-actions',
  button: 'ox-map-tool-bar-button',
  hint: 'ox-map-tool-bar-hint',
};

@Injectable()
export class MapToolBarStyle extends OxStyle {
  override name = 'oxmaptoolbar';
  override tokens = mapToolBarTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapToolBarClasses {
  root = 'ox-map-tool-bar',
  card = 'ox-map-tool-bar-card',
  row = 'ox-map-tool-bar-row',
  icon = 'ox-map-tool-bar-icon',
  heading = 'ox-map-tool-bar-heading',
  title = 'ox-map-tool-bar-title',
  options = 'ox-map-tool-bar-options',
  history = 'ox-map-tool-bar-history',
  actions = 'ox-map-tool-bar-actions',
  button = 'ox-map-tool-bar-button',
  hint = 'ox-map-tool-bar-hint',
}
