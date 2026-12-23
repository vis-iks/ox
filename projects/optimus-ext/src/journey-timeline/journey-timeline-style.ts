import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { TRANSIT_MODES } from 'optimus-ext/transit-line';
import { journeyTimelineTokens } from './journey-timeline-tokens';

const modes = TRANSIT_MODES.map((mode) => `.ox-journeytimeline-${mode} { --ox-journeytimeline-line: dt('oxjourneytimeline.${mode}.background'); }`).join('\n  ');

/** The CSS of `ox-journey-timeline`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-journeytimeline { display: block; min-width: 0; color: dt('oxjourneytimeline.color'); }
  .ox-journeytimeline-list, .ox-journeytimeline-vias { margin: 0; padding: 0; list-style: none; }
  /* Three columns the whole way down: the times, the line, and what is said about it. */
  .ox-journeytimeline .ox-journeytimeline-list {
    display: grid;
    grid-template-columns: auto dt('oxjourneytimeline.marker.size') minmax(0, 1fr);
    column-gap: dt('oxjourneytimeline.column.gap');
  }
  .ox-journeytimeline-leg,
  .ox-journeytimeline-vias,
  .ox-journeytimeline-row { display: grid; grid-column: 1 / -1; grid-template-columns: subgrid; }
  ${modes}
  /* A line's own colour can be as dark as the ground, so on a dark one it is made lighter. */
  .ox-journeytimeline-colored { --ox-journeytimeline-line: color-mix(in srgb, var(--ox-journeytimeline-color), dt('oxjourneytimeline.colored.mix.color') dt('oxjourneytimeline.colored.mix.amount')); }
  .ox-journeytimeline-leg-cancelled { --ox-journeytimeline-line: dt('oxjourneytimeline.connector.color'); }
  .ox-journeytimeline-leg + .ox-journeytimeline-leg { margin-top: 0.25rem; }
  .ox-journeytimeline-row { position: relative; isolation: isolate; }

  /* The summary: when it leaves and arrives, large, and what it takes at the other end. */
  .ox-journeytimeline-summary { display: flex; flex-wrap: wrap; align-items: flex-end; gap: dt('oxjourneytimeline.summary.gap'); padding: dt('oxjourneytimeline.summary.padding'); }
  .ox-journeytimeline-moment { display: grid; }
  .ox-journeytimeline-label { color: dt('oxjourneytimeline.summary.label.color'); font-size: dt('oxjourneytimeline.summary.label.font.size'); }
  .ox-journeytimeline-moment .ox-transittime { font-size: dt('oxjourneytimeline.summary.font.size'); line-height: 1.25; }
  .ox-journeytimeline-moment .ox-transitplatform { font-size: 1rem; line-height: calc(dt('oxjourneytimeline.summary.font.size') * 1.25); }
  .ox-journeytimeline-moment .ox-transitplatform-number { min-width: 2.25rem; }
  .ox-journeytimeline-arrow { flex: none; width: 1rem; height: calc(dt('oxjourneytimeline.summary.font.size') * 1.25); color: dt('oxjourneytimeline.summary.label.color'); }
  .ox-journeytimeline-totals { display: grid; gap: 0.25rem; margin-inline-start: auto; }
  .ox-journeytimeline-totals > span { display: flex; align-items: center; gap: 0.5rem; white-space: nowrap; }
  .ox-journeytimeline-totals .pi { color: dt('oxjourneytimeline.summary.label.color'); }

  /* Left of the line: the times of the stops, and between them how long it takes. */
  .ox-journeytimeline-time { grid-column: 1; align-self: start; padding: dt('oxjourneytimeline.stop.padding.y') 0; }
  .ox-journeytimeline-row-start .ox-journeytimeline-time { font-weight: dt('oxjourneytimeline.stop.font.weight'); }
  .ox-journeytimeline-aside { display: grid; grid-column: 1; align-content: center; justify-items: start; gap: 0.25rem; white-space: nowrap; }
  .ox-journeytimeline-mode-icon { width: dt('oxjourneytimeline.aside.icon.size'); height: dt('oxjourneytimeline.aside.icon.size'); color: dt('oxjourneytimeline.aside.icon.color'); }

  .ox-journeytimeline-rail { position: relative; grid-column: 2; }
  /* The line runs on through every row; at a stop it starts or ends in the middle of the marker, which is on the first line of text. */
  .ox-journeytimeline-rail::before {
    content: '';
    position: absolute;
    inset: 0 auto 0 50%;
    width: dt('oxjourneytimeline.connector.size');
    transform: translateX(-50%);
    background: var(--ox-journeytimeline-line);
  }
  .ox-journeytimeline-row-start .ox-journeytimeline-rail::before { top: calc(dt('oxjourneytimeline.stop.padding.y') + 0.5lh); }
  .ox-journeytimeline-row-end .ox-journeytimeline-rail::before { bottom: auto; height: calc(dt('oxjourneytimeline.stop.padding.y') + 0.5lh); }
  /* Without a vehicle there is no line, only a short bar beside each row. */
  .ox-journeytimeline-own .ox-journeytimeline-rail::before { display: none; }
  .ox-journeytimeline-row-way .ox-journeytimeline-rail::before { display: block; inset-block: 0.375rem; width: dt('oxjourneytimeline.connector.own.size'); background: dt('oxjourneytimeline.connector.color'); }
  .ox-journeytimeline-marker {
    position: absolute;
    top: calc(dt('oxjourneytimeline.stop.padding.y') + 0.5lh);
    left: 50%;
    box-sizing: border-box;
    width: dt('oxjourneytimeline.marker.size');
    height: dt('oxjourneytimeline.marker.size');
    transform: translate(-50%, -50%);
    border: dt('oxjourneytimeline.marker.border.width') solid var(--ox-journeytimeline-line);
    border-radius: dt('oxjourneytimeline.marker.border.radius');
    background: dt('oxjourneytimeline.marker.background');
  }
  .ox-journeytimeline-own .ox-journeytimeline-marker { border-color: dt('oxjourneytimeline.meta.color'); }
  /* A stop in between is a tick on the line. */
  .ox-journeytimeline-row-via .ox-journeytimeline-marker {
    width: dt('oxjourneytimeline.marker.via.width');
    height: dt('oxjourneytimeline.marker.via.height');
    border: 0 none;
    border-radius: 0;
    background: var(--ox-journeytimeline-line);
  }

  .ox-journeytimeline-stop { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0 1rem; min-width: 0; grid-column: 3; padding: dt('oxjourneytimeline.stop.padding.y') 0; }
  /* The ride lies between two thin lines; as shadows they take no room, so the times stay beside the names. */
  .ox-journeytimeline-leg:not(.ox-journeytimeline-own) > .ox-journeytimeline-row-start .ox-journeytimeline-stop { box-shadow: inset 0 -1px dt('oxjourneytimeline.stop.border.color'); }
  .ox-journeytimeline-leg:not(.ox-journeytimeline-own) > .ox-journeytimeline-row-end .ox-journeytimeline-stop { box-shadow: inset 0 1px dt('oxjourneytimeline.stop.border.color'); }
  .ox-journeytimeline-name { min-width: 0; color: inherit; font-weight: dt('oxjourneytimeline.stop.font.weight'); overflow-wrap: anywhere; text-decoration: none; }
  a.ox-journeytimeline-name:hover { text-decoration: underline; }
  .ox-journeytimeline-row-via .ox-journeytimeline-name { font-weight: inherit; }
  .ox-journeytimeline-note { flex: 1 0 100%; color: dt('oxjourneytimeline.meta.color'); font-size: dt('oxjourneytimeline.meta.font.size'); }
  .ox-journeytimeline-off .ox-journeytimeline-name { color: dt('oxjourneytimeline.meta.color'); text-decoration: line-through; }
  .ox-journeytimeline-passed { color: dt('oxjourneytimeline.passed.color'); }
  .ox-journeytimeline-next .ox-journeytimeline-name { color: dt('oxjourneytimeline.next.color'); font-weight: dt('oxjourneytimeline.stop.font.weight'); }
  .ox-journeytimeline-next .ox-journeytimeline-marker {
    width: dt('oxjourneytimeline.marker.size');
    height: dt('oxjourneytimeline.marker.size');
    border: dt('oxjourneytimeline.marker.border.width') solid dt('oxjourneytimeline.marker.background');
    border-radius: dt('oxjourneytimeline.marker.border.radius');
    background: dt('oxjourneytimeline.next.color');
    box-shadow: 0 0 0 2px dt('oxjourneytimeline.next.color');
  }

  .ox-journeytimeline-body { display: flex; align-items: center; gap: 0.75rem; grid-column: 3; min-width: 0; padding: dt('oxjourneytimeline.body.padding'); }
  .ox-journeytimeline-info { display: grid; flex: 1; gap: dt('oxjourneytimeline.body.gap'); min-width: 0; }
  .ox-journeytimeline-ride { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 0.5rem; min-width: 0; }
  /* The vehicle is drawn beside the line already. */
  .ox-journeytimeline-ride .ox-transitline-icon { display: none; }
  .ox-journeytimeline-headsign { display: flex; align-items: center; gap: 0.375rem; min-width: 0; overflow-wrap: anywhere; }
  .ox-journeytimeline-headsign svg { flex: none; width: 0.75rem; height: 0.75rem; color: dt('oxjourneytimeline.meta.color'); }
  .ox-journeytimeline-operator,
  .ox-journeytimeline-stops,
  .ox-journeytimeline-distance { color: dt('oxjourneytimeline.meta.color'); }
  .ox-journeytimeline-actions { position: relative; z-index: 1; display: flex; flex: none; align-items: center; gap: 0.25rem; }
  .ox-journeytimeline-actions:empty { display: none; }
  .ox-journeytimeline-body .ox-crowding { flex: none; }
  .ox-journeytimeline-alert { display: flex; gap: 0.375rem; margin: 0; color: dt('oxjourneytimeline.alert.color'); font-size: dt('oxjourneytimeline.meta.font.size'); }
  .ox-journeytimeline-alert svg,
  .ox-journeytimeline-tight svg { flex: none; width: 0.875rem; height: 1lh; }
  .ox-journeytimeline-cancelled { color: dt('oxjourneytimeline.cancelled.color'); }

  /* A walk, a change, a wait. */
  .ox-journeytimeline-row-way .ox-journeytimeline-aside { padding: 0.375rem 0; }
  .ox-journeytimeline-way { display: flex; align-items: center; gap: 0.75rem; grid-column: 3; min-width: 0; padding: 0.375rem 0; }
  .ox-journeytimeline-way-text { display: flex; flex: 1; flex-wrap: wrap; gap: 0 0.5rem; min-width: 0; }
  .ox-journeytimeline-tight { color: dt('oxjourneytimeline.alert.color'); }

  .ox-journeytimeline-toggle {
    flex: none;
    margin: 0;
    padding: 0;
    border: 0 none;
    outline: none;
    background: none;
    color: dt('oxjourneytimeline.toggle.color');
    font: inherit;
    cursor: pointer;
  }
  .ox-journeytimeline-toggle svg { display: block; width: 0.875rem; height: 0.875rem; transition: transform dt('oxjourneytimeline.toggle.transition.duration'); }
  .ox-journeytimeline-toggle[aria-expanded='true'] svg { transform: rotate(180deg); }
  /* What shows and what takes the press are as wide as the row, and a little wider so the text keeps clear of the edge. */
  .ox-journeytimeline-toggle::after,
  .ox-journeytimeline-folds::before { content: ''; position: absolute; inset: 0 -0.5rem; border-radius: dt('oxjourneytimeline.row.border.radius'); }
  .ox-journeytimeline-folds::before { z-index: -1; transition: background dt('oxjourneytimeline.toggle.transition.duration'); }
  .ox-journeytimeline-folds:hover::before { background: dt('oxjourneytimeline.row.hover.background'); }
  .ox-journeytimeline-toggle:focus-visible::after,
  a.ox-journeytimeline-name:focus-visible {
    box-shadow: dt('oxjourneytimeline.toggle.focus.ring.shadow');
    outline: dt('oxjourneytimeline.toggle.focus.ring.width') dt('oxjourneytimeline.toggle.focus.ring.style') dt('oxjourneytimeline.toggle.focus.ring.color');
    outline-offset: dt('oxjourneytimeline.toggle.focus.ring.offset');
  }
  .ox-journeytimeline-toggle:focus-visible::after { outline-offset: -1px; }

  /* What a ride folds out to. */
  .ox-journeytimeline-details { display: grid; gap: 1rem; grid-column: 3; min-width: 0; padding: 0.25rem 0 1rem; }
  .ox-journeytimeline-facts { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: dt('oxjourneytimeline.facts.gap'); margin: 0; font-size: dt('oxjourneytimeline.meta.font.size'); }
  .ox-journeytimeline-facts dt { color: dt('oxjourneytimeline.meta.color'); }
  .ox-journeytimeline-facts dd { margin: 0; font-variant-numeric: tabular-nums; }
  .ox-journeytimeline-amenities { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0; padding: 0; list-style: none; }
  .ox-journeytimeline-amenity {
    display: grid;
    place-items: center;
    min-width: dt('oxjourneytimeline.amenity.size');
    height: dt('oxjourneytimeline.amenity.size');
    border-radius: dt('oxjourneytimeline.amenity.border.radius');
    background: dt('oxjourneytimeline.amenity.background');
    color: dt('oxjourneytimeline.amenity.color');
    font-size: 0.875rem;
    font-weight: 600;
  }
  @media (prefers-reduced-motion: reduce) {
    .ox-journeytimeline-folds::before, .ox-journeytimeline-toggle svg { transition: none; }
  }
`;

const classes = {
  root: 'ox-journeytimeline p-component',
  list: 'ox-journeytimeline-list',
  leg: ({ leg, own }: { leg: { mode: string; color?: string | null; cancelled?: boolean }; own: boolean }) => [
    'ox-journeytimeline-leg',
    `ox-journeytimeline-${leg.mode}`,
    { 'ox-journeytimeline-own': own, 'ox-journeytimeline-colored': !own && !!leg.color, 'ox-journeytimeline-leg-cancelled': !!leg.cancelled },
  ],
  row: ({ kind, stop, folds }: { kind: 'start' | 'end' | 'via' | 'way' | 'body' | 'details'; stop?: { cancelled?: boolean; live?: string | null }; folds?: boolean }) => [
    'ox-journeytimeline-row',
    `ox-journeytimeline-row-${kind}`,
    { 'ox-journeytimeline-folds': !!folds, 'ox-journeytimeline-off': !!stop?.cancelled, 'ox-journeytimeline-passed': stop?.live === 'passed', 'ox-journeytimeline-next': stop?.live === 'next' },
  ],
  vias: 'ox-journeytimeline-vias',
  time: 'ox-journeytimeline-time',
  rail: 'ox-journeytimeline-rail',
  marker: 'ox-journeytimeline-marker',
  stop: 'ox-journeytimeline-stop',
  name: 'ox-journeytimeline-name',
  body: 'ox-journeytimeline-body',
  ride: 'ox-journeytimeline-ride',
  headsign: 'ox-journeytimeline-headsign',
  actions: 'ox-journeytimeline-actions',
  summary: 'ox-journeytimeline-summary',
  moment: 'ox-journeytimeline-moment',
  label: 'ox-journeytimeline-label',
  arrow: 'ox-journeytimeline-arrow',
  totals: 'ox-journeytimeline-totals',
  aside: 'ox-journeytimeline-aside',
  modeIcon: 'ox-journeytimeline-mode-icon',
  info: 'ox-journeytimeline-info',
  operator: 'ox-journeytimeline-operator',
  stops: 'ox-journeytimeline-stops',
  note: 'ox-journeytimeline-note',
  details: 'ox-journeytimeline-details',
  facts: 'ox-journeytimeline-facts',
  amenities: 'ox-journeytimeline-amenities',
  amenity: 'ox-journeytimeline-amenity',
  alert: ({ cancelled }: { cancelled?: boolean } = {}) => ['ox-journeytimeline-alert', { 'ox-journeytimeline-cancelled': !!cancelled }],
  toggle: 'ox-journeytimeline-toggle',
  way: 'ox-journeytimeline-way',
  wayText: ({ tight }: { tight?: boolean } = {}) => ['ox-journeytimeline-way-text', { 'ox-journeytimeline-tight': !!tight }],
  distance: 'ox-journeytimeline-distance',
};

@Injectable()
export class JourneyTimelineStyle extends OxStyle {
  override name = 'oxjourneytimeline';
  override tokens = journeyTimelineTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum JourneyTimelineClasses {
  root = 'ox-journeytimeline',
  list = 'ox-journeytimeline-list',
  leg = 'ox-journeytimeline-leg',
  row = 'ox-journeytimeline-row',
  vias = 'ox-journeytimeline-vias',
  time = 'ox-journeytimeline-time',
  rail = 'ox-journeytimeline-rail',
  marker = 'ox-journeytimeline-marker',
  stop = 'ox-journeytimeline-stop',
  name = 'ox-journeytimeline-name',
  body = 'ox-journeytimeline-body',
  ride = 'ox-journeytimeline-ride',
  headsign = 'ox-journeytimeline-headsign',
  actions = 'ox-journeytimeline-actions',
  summary = 'ox-journeytimeline-summary',
  moment = 'ox-journeytimeline-moment',
  label = 'ox-journeytimeline-label',
  arrow = 'ox-journeytimeline-arrow',
  totals = 'ox-journeytimeline-totals',
  aside = 'ox-journeytimeline-aside',
  modeIcon = 'ox-journeytimeline-mode-icon',
  info = 'ox-journeytimeline-info',
  operator = 'ox-journeytimeline-operator',
  stops = 'ox-journeytimeline-stops',
  note = 'ox-journeytimeline-note',
  details = 'ox-journeytimeline-details',
  facts = 'ox-journeytimeline-facts',
  amenities = 'ox-journeytimeline-amenities',
  amenity = 'ox-journeytimeline-amenity',
  alert = 'ox-journeytimeline-alert',
  toggle = 'ox-journeytimeline-toggle',
  way = 'ox-journeytimeline-way',
  wayText = 'ox-journeytimeline-way-text',
  distance = 'ox-journeytimeline-distance',
}
