import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { itineraryTokens } from './itinerary-tokens';

/** The CSS of `ox-itinerary`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-itinerary { display: block; min-width: 0; --ox-itinerary-color: dt('oxitinerary.color'); }
  .ox-itinerary-list { display: block; margin: 0; padding: 0; list-style: none; }
  .ox-itinerary-list:empty { min-height: 3rem; }
  .ox-itinerary-stop { position: relative; display: grid; grid-template-columns: dt('oxitinerary.marker.size') minmax(0, 1fr); column-gap: dt('oxitinerary.row.gap'); list-style: none; }
  .ox-itinerary-stop-timed { grid-template-columns: dt('oxitinerary.time.width') dt('oxitinerary.marker.size') minmax(0, 1fr); }
  .ox-itinerary-row { display: grid; grid-column: 1 / -1; grid-template-columns: subgrid; align-items: start; padding: dt('oxitinerary.row.padding'); margin-inline: calc(-1 * dt('oxitinerary.row.padding')); border-radius: dt('oxitinerary.row.border.radius'); transition: background dt('oxitinerary.transition.duration'); }
  .ox-itinerary-active > .ox-itinerary-row { background: dt('oxitinerary.row.active.background'); }
  .ox-itinerary-time { display: grid; justify-items: end; align-content: start; min-height: dt('oxitinerary.marker.size'); padding-top: calc((dt('oxitinerary.marker.size') - 1lh) / 2); color: dt('oxitinerary.time.color'); font-size: dt('oxitinerary.time.font.size'); line-height: 1.25rem; font-variant-numeric: tabular-nums; }
  .ox-itinerary-time-fixed { color: dt('oxitinerary.time.fixed.color'); font-weight: dt('oxitinerary.time.fixed.font.weight'); }
  .ox-itinerary-until { font-size: 0.75rem; line-height: 1rem; }
  .ox-itinerary-marker {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    position: relative;
    z-index: 1;
    width: dt('oxitinerary.marker.size');
    height: dt('oxitinerary.marker.size');
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--ox-itinerary-color);
    color: dt('oxitinerary.marker.color');
    font: inherit;
    font-size: dt('oxitinerary.marker.font.size');
    font-weight: dt('oxitinerary.marker.font.weight');
    line-height: 1;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    outline-color: transparent;
    transition: box-shadow dt('oxitinerary.transition.duration');
  }
  .ox-itinerary-marker-own:not(.ox-itinerary-marker-done) { color: dt('oxitinerary.marker.own.color'); }
  .ox-itinerary-marker i { font-size: 0.875rem; }
  .ox-itinerary-movable .ox-itinerary-marker:not(.ox-itinerary-marker-locked) { cursor: grab; touch-action: none; }
  .ox-itinerary-active > .ox-itinerary-row > .ox-itinerary-marker { box-shadow: 0 0 0 3px color-mix(in srgb, var(--ox-itinerary-color) 30%, transparent); }
  .ox-itinerary-marker-done { background: dt('oxitinerary.marker.done.background'); color: dt('oxitinerary.marker.done.color'); }
  .ox-itinerary-marker-now { box-shadow: 0 0 0 2px dt('oxitinerary.drag.background'), 0 0 0 4px dt('oxitinerary.marker.now.color'); }
  .ox-itinerary-marker:focus-visible {
    box-shadow: dt('oxitinerary.marker.focus.ring.shadow');
    outline: dt('oxitinerary.marker.focus.ring.width') dt('oxitinerary.marker.focus.ring.style') dt('oxitinerary.marker.focus.ring.color');
    outline-offset: dt('oxitinerary.marker.focus.ring.offset');
  }
  /* From the middle of one marker to the middle of the next. */
  .ox-itinerary-line { position: absolute; z-index: 0; top: calc(dt('oxitinerary.row.padding') + dt('oxitinerary.marker.size') / 2); bottom: calc(-1 * (dt('oxitinerary.row.padding') + dt('oxitinerary.marker.size') / 2)); inset-inline-start: calc((dt('oxitinerary.marker.size') - dt('oxitinerary.line.width')) / 2); width: dt('oxitinerary.line.width'); background: dt('oxitinerary.line.color'); }
  .ox-itinerary-timed .ox-itinerary-line { inset-inline-start: calc(dt('oxitinerary.time.width') + dt('oxitinerary.row.gap') + (dt('oxitinerary.marker.size') - dt('oxitinerary.line.width')) / 2); }
  .ox-itinerary-body { grid-column: -2; min-width: 0; min-height: dt('oxitinerary.marker.size'); }
  .ox-itinerary-title { display: block; padding-top: calc((dt('oxitinerary.marker.size') - 1lh) / 2); font-weight: dt('oxitinerary.title.font.weight'); overflow-wrap: anywhere; }
  .ox-itinerary-detail, .ox-itinerary-problem { display: block; color: dt('oxitinerary.detail.color'); font-size: dt('oxitinerary.detail.font.size'); overflow-wrap: anywhere; }
  .ox-itinerary-problem { display: flex; align-items: baseline; gap: 0.375rem; color: dt('oxitinerary.problem.color'); }
  .ox-itinerary-problem svg { flex: none; align-self: center; width: 0.875rem; height: 0.875rem; }
  .ox-itinerary-way { grid-column: -2; display: flex; align-items: center; gap: dt('oxitinerary.way.gap'); min-width: 0; min-height: dt('oxitinerary.way.min.height'); color: dt('oxitinerary.way.color'); font-size: dt('oxitinerary.way.font.size'); }
  .ox-itinerary-way > svg { flex: none; }
  .ox-itinerary-list.cdk-drop-list-dragging .ox-itinerary-way { visibility: hidden; }
  .ox-itinerary-list.cdk-drop-list-dragging .ox-itinerary-stop:not(.cdk-drag-placeholder) { transition: transform 200ms cubic-bezier(0, 0, 0.2, 1); }
  .ox-itinerary-stop.cdk-drag-placeholder > * { visibility: hidden; }
  .ox-itinerary-stop.cdk-drag-placeholder { border-radius: dt('oxitinerary.row.border.radius'); outline: 1px dashed dt('oxitinerary.drag.placeholder.border.color'); outline-offset: -1px; }
  /* While dragged the stop is on the page's body, outside the list: it takes its own look along. */
  .ox-itinerary-stop.cdk-drag-preview { box-sizing: border-box; padding: 0 dt('oxitinerary.row.padding'); border-radius: dt('oxitinerary.row.border.radius'); background: dt('oxitinerary.drag.background'); box-shadow: dt('oxitinerary.drag.shadow'); color: dt('oxitinerary.drag.color'); cursor: grabbing; }
  .ox-itinerary-stop.cdk-drag-preview .ox-itinerary-line, .ox-itinerary-stop.cdk-drag-preview .ox-itinerary-way { display: none; }
  .ox-itinerary-stop.cdk-drag-animating { transition: transform 200ms cubic-bezier(0, 0, 0.2, 1); }
  @media (prefers-reduced-motion: reduce) {
    .ox-itinerary-row, .ox-itinerary-marker, .ox-itinerary-stop.cdk-drag-animating, .ox-itinerary-list.cdk-drop-list-dragging .ox-itinerary-stop:not(.cdk-drag-placeholder) { transition: none; }
  }
`;

interface Params {
  active?: boolean;
  timed?: boolean;
  locked?: boolean;
  fixed?: boolean;
  own?: boolean;
  state?: 'done' | 'now' | null;
}

const classes = {
  root: ({ instance }: { instance: { timed(): boolean; movable(): boolean } }) => ['ox-itinerary p-component', { 'ox-itinerary-timed': instance.timed(), 'ox-itinerary-movable': instance.movable() }],
  list: 'ox-itinerary-list',
  stop: ({ active, timed }: Params) => ['ox-itinerary-stop', { 'ox-itinerary-active': active, 'ox-itinerary-stop-timed': timed }],
  row: 'ox-itinerary-row',
  time: ({ fixed }: Params) => ['ox-itinerary-time', { 'ox-itinerary-time-fixed': fixed }],
  until: 'ox-itinerary-until',
  marker: ({ locked, state, own }: Params) => ['ox-itinerary-marker', { 'ox-itinerary-marker-own': own, 'ox-itinerary-marker-locked': locked, 'ox-itinerary-marker-done': state === 'done', 'ox-itinerary-marker-now': state === 'now' }],
  line: 'ox-itinerary-line',
  body: 'ox-itinerary-body',
  title: 'ox-itinerary-title',
  detail: 'ox-itinerary-detail',
  problem: 'ox-itinerary-problem',
  way: 'ox-itinerary-way',
};

@Injectable()
export class ItineraryStyle extends OxStyle {
  override name = 'oxitinerary';
  override tokens = itineraryTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum ItineraryClasses {
  root = 'ox-itinerary',
  list = 'ox-itinerary-list',
  stop = 'ox-itinerary-stop',
  row = 'ox-itinerary-row',
  time = 'ox-itinerary-time',
  until = 'ox-itinerary-until',
  marker = 'ox-itinerary-marker',
  line = 'ox-itinerary-line',
  body = 'ox-itinerary-body',
  title = 'ox-itinerary-title',
  detail = 'ox-itinerary-detail',
  problem = 'ox-itinerary-problem',
  way = 'ox-itinerary-way',
}
