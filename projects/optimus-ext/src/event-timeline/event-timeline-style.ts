import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { eventTimelineTokens } from './event-timeline-tokens';

/** The CSS of `ox-event-timeline`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-event-timeline { --ox-event-label: dt('oxeventtimeline.label.width'); display: flex; flex-direction: column; min-width: 0; container-type: inline-size; }
  .ox-event-timeline-state { display: block; padding: 0.75rem; }
  .ox-event-timeline-empty { margin: 0; padding: 0.75rem; color: dt('oxeventtimeline.empty.color'); }
  .ox-event-timeline-grid {
    position: relative;
    display: grid;
    grid-template-columns: var(--ox-event-label) minmax(0, 1fr);
    background: dt('oxeventtimeline.background');
    font-size: dt('oxeventtimeline.fontSize');
    touch-action: pan-y;
    user-select: none;
  }
  .ox-event-timeline-label {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    min-width: 0;
    padding: 0 0.5rem;
    border-inline-end: 1px solid dt('oxeventtimeline.borderColor');
    border-bottom: 1px solid dt('oxeventtimeline.borderColor');
    color: dt('oxeventtimeline.label.color');
  }
  .ox-event-timeline-label .pi { color: dt('oxeventtimeline.label.iconColor'); font-size: 0.75rem; }
  .ox-event-timeline-corner { color: dt('oxeventtimeline.label.headColor'); font-size: 0.6875rem; }
  .ox-event-timeline-lane-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-event-timeline-axis {
    position: relative;
    height: dt('oxeventtimeline.axis.height');
    border-bottom: 1px solid dt('oxeventtimeline.borderColor');
    background: dt('oxeventtimeline.axis.background');
    cursor: col-resize;
  }
  .ox-event-timeline-axis:focus-visible { outline: 2px solid dt('oxeventtimeline.focusRingColor'); outline-offset: -2px; }
  .ox-event-timeline-tick {
    position: absolute;
    top: 0.25rem;
    padding-inline-start: 0.25rem;
    border-inline-start: 1px solid dt('oxeventtimeline.borderColor');
    color: dt('oxeventtimeline.axis.color');
    font-size: dt('oxeventtimeline.axis.fontSize');
    font-variant-numeric: tabular-nums;
    line-height: 1.1;
    white-space: nowrap;
  }
  .ox-event-timeline-lane { position: relative; overflow: hidden; border-bottom: 1px solid dt('oxeventtimeline.borderColor'); cursor: col-resize; }
  .ox-event-timeline-gridline { position: absolute; top: 0; bottom: 0; border-inline-start: 1px solid dt('oxeventtimeline.gridline.color'); }
  .ox-event-timeline-event {
    --ox-event-tone: dt('oxeventtimeline.severity.secondary.color');
    position: absolute;
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    box-sizing: border-box;
    height: dt('oxeventtimeline.event.height');
    color: var(--ox-event-tone);
    cursor: pointer;
  }
  .ox-event-timeline-event-info { --ox-event-tone: dt('oxeventtimeline.severity.info.color'); }
  .ox-event-timeline-event-success { --ox-event-tone: dt('oxeventtimeline.severity.success.color'); }
  .ox-event-timeline-event-warn { --ox-event-tone: dt('oxeventtimeline.severity.warn.color'); }
  .ox-event-timeline-event-danger { --ox-event-tone: dt('oxeventtimeline.severity.danger.color'); }
  .ox-event-timeline-event-contrast { --ox-event-tone: dt('oxeventtimeline.severity.contrast.color'); }
  .ox-event-timeline-event:not(.ox-event-timeline-event-span) {
    justify-content: center;
    width: dt('oxeventtimeline.event.height');
    margin-inline-start: -0.5rem;
    border: 1.5px solid var(--ox-event-tone);
    border-radius: 50%;
    background: dt('oxeventtimeline.background');
  }
  .ox-event-timeline-event-span {
    min-width: 0.375rem;
    overflow: hidden;
    padding: 0 0.25rem;
    border-inline-start: 3px solid var(--ox-event-tone);
    border-radius: 2px;
    background: color-mix(in srgb, var(--ox-event-tone) dt('oxeventtimeline.event.spanTint'), dt('oxeventtimeline.background'));
    color: dt('oxeventtimeline.event.spanColor');
  }
  .ox-event-timeline-event .pi { font-size: 0.5625rem; font-weight: 700; }
  .ox-event-timeline-event-span .pi { color: var(--ox-event-tone); }
  .ox-event-timeline-event-selected { z-index: 1; outline: 2px solid dt('oxeventtimeline.focusRingColor'); outline-offset: -1px; }
  .ox-event-timeline-event-text { overflow: hidden; font-size: dt('oxeventtimeline.event.fontSize'); text-overflow: ellipsis; white-space: nowrap; }
  .ox-event-timeline-overlay { position: absolute; top: 0; right: 0; bottom: 0; left: var(--ox-event-label); pointer-events: none; }
  .ox-event-timeline-playhead { position: absolute; top: 0; bottom: 0; z-index: 2; border-inline-start: 2px solid dt('oxeventtimeline.playhead.color'); }
  .ox-event-timeline-playhead::before {
    position: absolute;
    top: 0;
    inset-inline-start: -6px;
    width: 0;
    height: 0;
    border: 5px solid transparent;
    border-top: 6px solid dt('oxeventtimeline.playhead.color');
    content: '';
  }
  .ox-event-timeline-help { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  @container (max-width: 30rem) {
    .ox-event-timeline { --ox-event-label: dt('oxeventtimeline.label.narrowWidth'); }
  }
`;

const classes = {
  root: 'ox-event-timeline p-component',
  toolbar: 'ox-event-timeline-toolbar',
  state: 'ox-event-timeline-state',
  empty: 'ox-event-timeline-empty',
  grid: 'ox-event-timeline-grid',
  corner: 'ox-event-timeline-label ox-event-timeline-corner',
  axis: 'ox-event-timeline-axis',
  tick: 'ox-event-timeline-tick',
  label: 'ox-event-timeline-label',
  laneIcon: 'ox-event-timeline-lane-icon',
  laneName: 'ox-event-timeline-lane-name',
  lane: 'ox-event-timeline-lane',
  gridline: 'ox-event-timeline-gridline',
  event: ({ severity, span, selected }: { severity: string; span: boolean; selected: boolean }) => [
    'ox-event-timeline-event',
    `ox-event-timeline-event-${severity}`,
    { 'ox-event-timeline-event-span': span, 'ox-event-timeline-event-selected': selected },
  ],
  eventText: 'ox-event-timeline-event-text',
  overlay: 'ox-event-timeline-overlay',
  playhead: 'ox-event-timeline-playhead',
  help: 'ox-event-timeline-help',
};

@Injectable()
export class EventTimelineStyle extends OxStyle {
  override name = 'oxeventtimeline';
  override tokens = eventTimelineTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum EventTimelineClasses {
  root = 'ox-event-timeline',
  toolbar = 'ox-event-timeline-toolbar',
  state = 'ox-event-timeline-state',
  empty = 'ox-event-timeline-empty',
  grid = 'ox-event-timeline-grid',
  corner = 'ox-event-timeline-corner',
  axis = 'ox-event-timeline-axis',
  tick = 'ox-event-timeline-tick',
  label = 'ox-event-timeline-label',
  laneIcon = 'ox-event-timeline-lane-icon',
  laneName = 'ox-event-timeline-lane-name',
  lane = 'ox-event-timeline-lane',
  gridline = 'ox-event-timeline-gridline',
  event = 'ox-event-timeline-event',
  eventText = 'ox-event-timeline-event-text',
  overlay = 'ox-event-timeline-overlay',
  playhead = 'ox-event-timeline-playhead',
  help = 'ox-event-timeline-help',
}
