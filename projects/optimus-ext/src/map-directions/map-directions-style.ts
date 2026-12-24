import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapDirectionsTokens } from './map-directions-tokens';

/** The CSS of `ox-map-directions`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-directions { display: flex; flex-direction: column; gap: dt('oxmapdirections.root.gap'); box-sizing: border-box; min-width: 0; min-height: 0; color: dt('oxmapdirections.root.color'); }
  /* A side sheet has a margin of its own: only the rows' highlight reaches into it, the words line up with its title. */
  .ox-side-sheet-body .ox-map-directions { margin-inline: -0.75rem; }
  /* In a corner of the map it is a panel. */
  .ox-map-corner > .ox-map-directions {
    width: dt('oxmapdirections.corner.width');
    max-height: 100%;
    overflow-y: auto;
    padding-block: 0.75rem;
    border: 1px solid dt('oxmapdirections.corner.borderColor');
    border-radius: dt('oxmapdirections.corner.borderRadius');
    background: dt('oxmapdirections.corner.background');
    box-shadow: dt('oxmapdirections.corner.shadow');
  }
  /* Every way of travelling keeps its place; the chosen one is filled. */
  .ox-map-directions-modes { display: flex; flex-wrap: wrap; gap: 0.25rem; padding: 0 0.75rem; }
  .ox-map-directions-mode {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    min-width: dt('oxmapdirections.mode.width');
    height: dt('oxmapdirections.mode.height');
    padding: 0 0.5rem;
    overflow: hidden;
    border: 0;
    border-radius: dt('oxmapdirections.mode.height');
    background: none;
    color: dt('oxmapdirections.mode.color');
    font: inherit;
    font-size: 0.875rem;
    cursor: pointer;
    transition: background-color 0.15s, color 0.15s;
  }
  .ox-map-directions-mode:hover { background: dt('oxmapdirections.row.hoverBackground'); color: dt('oxmapdirections.root.color'); }
  .ox-map-directions-mode[aria-pressed='true'] { background: dt('oxmapdirections.mode.selectedBackground'); color: dt('oxmapdirections.mode.selectedColor'); }
  .ox-map-directions-mode:focus-visible { outline: 2px solid dt('oxmapdirections.row.accentColor'); outline-offset: 2px; }
  .ox-map-directions-mode > .p-icon { width: dt('oxmapdirections.mode.iconSize'); height: dt('oxmapdirections.mode.iconSize'); }
  .ox-map-directions-mode > i { font-size: 1.125rem; }
  .ox-map-directions-mode:has(> .ox-map-directions-mode-note) { flex-direction: column; gap: 0.125rem; height: auto; padding: 0.375rem 0.625rem; border-radius: dt('content.border.radius'); }
  .ox-map-directions-mode-note { font-size: 0.75rem; font-variant-numeric: tabular-nums; white-space: nowrap; }
  @media (prefers-reduced-motion: reduce) {
    .ox-map-directions-mode { transition: none; }
  }
  .ox-map-directions-trip { padding: 0.25rem 0.75rem 0; }
  .ox-map-directions-stop { position: relative; }
  .ox-map-directions-field.p-inputtext { width: 100%; padding-inline-end: 2.25rem; text-overflow: ellipsis; }
  .ox-map-directions-remove { position: absolute; inset-block: 0; inset-inline-end: 0.125rem; display: flex; align-items: center; }
  .ox-map-directions .ox-map-directions-remove .p-button { width: 1.75rem; height: 1.75rem; padding: 0; }
  .ox-map-directions-add { align-self: flex-start; margin: 0 0.75rem; }
  .ox-map-directions-when { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; padding: 0 0.75rem; }
  .ox-map-directions-when .p-selectbutton { display: flex; flex: 1 1 100%; }
  .ox-map-directions-when .p-togglebutton { flex: 1 1 auto; padding-inline: 0.125rem; font-size: 0.875rem; white-space: nowrap; }
  .ox-map-directions-when input { flex: 1 1 10rem; min-width: 0; }
  .ox-map-directions-heading {
    margin: 0;
    padding: 0.5rem 0.75rem 0.25rem;
    color: dt('oxmapdirections.meta.color');
    font-size: 0.875rem;
    font-weight: 600;
  }
  .ox-map-directions-body { min-height: 0; overflow-y: auto; }
  .ox-map-directions-routes,
  .ox-map-directions-steps { margin: 0; padding: 0; list-style: none; }
  .ox-map-directions-route {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    box-sizing: border-box;
    width: 100%;
    padding: dt('oxmapdirections.row.padding');
    border: 0;
    border-radius: dt('oxmapdirections.row.borderRadius');
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }
  .ox-map-directions-route:hover { background: dt('oxmapdirections.row.hoverBackground'); }
  .ox-map-directions-route[aria-pressed='true'] { background: dt('oxmapdirections.row.selectedBackground'); }
  .ox-map-directions-route[aria-pressed='true'], .ox-map-directions-route[aria-pressed='true'] .ox-map-directions-meta { color: dt('oxmapdirections.row.selectedColor'); }
  .ox-map-directions-route:focus-visible,
  .ox-map-directions-step:focus-visible { outline: 2px solid dt('oxmapdirections.row.accentColor'); outline-offset: -2px; }
  .ox-map-directions-time { flex: none; white-space: nowrap; font-size: dt('oxmapdirections.time.fontSize'); font-weight: 600; font-variant-numeric: tabular-nums; }
  .ox-map-directions-text { display: flex; flex: 1 1 auto; flex-direction: column; min-width: 0; line-height: 1.3; }
  .ox-map-directions-meta { color: dt('oxmapdirections.meta.color'); font-size: 0.875rem; font-variant-numeric: tabular-nums; }
  .ox-map-directions-tag { padding: 0.0625rem 0.5rem; border-radius: 1rem; background: dt('oxmapdirections.row.selectedBackground'); color: dt('oxmapdirections.row.selectedColor'); font-size: 0.75rem; }
  .ox-map-directions-step {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    box-sizing: border-box;
    width: 100%;
    padding: 0.5rem 0.75rem;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 0.875rem;
    text-align: start;
    cursor: pointer;
  }
  .ox-map-directions-step:hover { background: dt('oxmapdirections.row.hoverBackground'); }
  .ox-map-directions-step-icon { flex: none; width: 1.25rem; padding-top: 0.125rem; color: dt('oxmapdirections.meta.color'); text-align: center; }
  .ox-map-directions-status { padding: 0.25rem 0.75rem 0.75rem; }
  .ox-map-directions-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
`;

const classes = {
  root: 'ox-map-directions p-component',
  modes: 'ox-map-directions-modes',
  mode: 'ox-map-directions-mode',
  modeNote: 'ox-map-directions-mode-note',
  trip: 'ox-map-directions-trip',
  stop: 'ox-map-directions-stop',
  field: 'ox-map-directions-field',
  remove: 'ox-map-directions-remove',
  add: 'ox-map-directions-add',
  when: 'ox-map-directions-when',
  heading: 'ox-map-directions-heading',
  body: 'ox-map-directions-body',
  routes: 'ox-map-directions-routes',
  route: 'ox-map-directions-route',
  time: 'ox-map-directions-time',
  text: 'ox-map-directions-text',
  meta: 'ox-map-directions-meta',
  tag: 'ox-map-directions-tag',
  steps: 'ox-map-directions-steps',
  step: 'ox-map-directions-step',
  stepIcon: 'ox-map-directions-step-icon',
  status: 'ox-map-directions-status',
  hidden: 'ox-map-directions-hidden',
};

@Injectable()
export class MapDirectionsStyle extends OxStyle {
  override name = 'oxmapdirections';
  override tokens = mapDirectionsTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapDirectionsClasses {
  root = 'ox-map-directions',
  modes = 'ox-map-directions-modes',
  mode = 'ox-map-directions-mode',
  modeNote = 'ox-map-directions-mode-note',
  trip = 'ox-map-directions-trip',
  stop = 'ox-map-directions-stop',
  field = 'ox-map-directions-field',
  remove = 'ox-map-directions-remove',
  add = 'ox-map-directions-add',
  when = 'ox-map-directions-when',
  heading = 'ox-map-directions-heading',
  body = 'ox-map-directions-body',
  routes = 'ox-map-directions-routes',
  route = 'ox-map-directions-route',
  time = 'ox-map-directions-time',
  text = 'ox-map-directions-text',
  meta = 'ox-map-directions-meta',
  tag = 'ox-map-directions-tag',
  steps = 'ox-map-directions-steps',
  step = 'ox-map-directions-step',
  stepIcon = 'ox-map-directions-step-icon',
  status = 'ox-map-directions-status',
  hidden = 'ox-map-directions-hidden',
}
