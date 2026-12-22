import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { ganttTokens } from './gantt-tokens';

/** The CSS of `ox-gantt`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-gantt {
    --ox-gantt-label: dt('oxgantt.label.width');
    --ox-gantt-row: dt('oxgantt.row.height');
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    height: 100%;
    container-type: inline-size;
  }
  @container (max-width: 30rem) {
    .ox-gantt-sheet { --ox-gantt-label: dt('oxgantt.label.narrowWidth'); }
  }
  .ox-gantt-scroll {
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
    overflow: auto;
    /* Sideways only: a sideways swipe at the chart's end must not go back in history, but a wheel at the last row hands on to the page. */
    overscroll-behavior-x: contain;
  }
  .ox-gantt-scroll:focus-visible { outline: 2px solid dt('oxgantt.focusRingColor'); outline-offset: -2px; }
  .ox-gantt-scroll.ox-gantt-panning { cursor: grabbing; user-select: none; }
  .ox-gantt-sheet {
    position: relative;
    width: calc(var(--ox-gantt-label) + var(--ox-gantt-chart));
    min-height: 100%;
    font-size: dt('oxgantt.fontSize');
  }
  .ox-gantt-head {
    position: sticky;
    top: 0;
    z-index: 4;
    display: flex;
    border-bottom: 1px solid dt('oxgantt.head.borderColor');
    background: dt('oxgantt.head.background');
  }
  .ox-gantt-corner {
    position: sticky;
    left: 0;
    z-index: 1;
    display: flex;
    align-items: flex-end;
    box-sizing: border-box;
    flex: none;
    width: var(--ox-gantt-label);
    padding: 0.25rem dt('oxgantt.label.paddingX');
    border-right: 1px solid dt('oxgantt.head.borderColor');
    background: dt('oxgantt.head.background');
    color: dt('oxgantt.corner.color');
    font-size: dt('oxgantt.corner.fontSize');
  }
  .ox-gantt-scale { position: relative; flex: none; width: var(--ox-gantt-chart); height: 2.5rem; }
  .ox-gantt-bands, .ox-gantt-ticks { position: absolute; right: 0; left: 0; height: 1.25rem; }
  .ox-gantt-ticks { top: 1.25rem; }
  .ox-gantt-band, .ox-gantt-tick {
    position: absolute;
    top: 0;
    box-sizing: border-box;
    height: 100%;
    overflow: clip;
    padding: 0.125rem 0.25rem;
    border-left: 1px solid dt('oxgantt.cell.borderColor');
    color: dt('oxgantt.cell.color');
    font-size: dt('oxgantt.cell.fontSize');
    font-variant-numeric: tabular-nums;
    line-height: 1;
    white-space: nowrap;
  }
  .ox-gantt-band { color: dt('oxgantt.band.color'); font-weight: 600; }
  /* A band's label stays in view while its band scrolls under the label column. */
  .ox-gantt-band-text { position: sticky; left: calc(var(--ox-gantt-label) + 0.25rem); }
  .ox-gantt-tick-weekend { background: dt('oxgantt.weekend.background'); }
  .ox-gantt-body { position: relative; }
  .ox-gantt-body.ox-gantt-dragging { cursor: grabbing; user-select: none; }
  .ox-gantt-probe { position: absolute; visibility: hidden; height: var(--ox-gantt-row); }
  .ox-gantt-overlay {
    position: absolute;
    top: 0;
    bottom: 0;
    left: var(--ox-gantt-label);
    width: var(--ox-gantt-chart);
    pointer-events: none;
  }
  .ox-gantt-line { position: absolute; top: 0; bottom: 0; border-left: 1px solid dt('oxgantt.line.color'); }
  .ox-gantt-line-weekend { background: dt('oxgantt.weekend.lineBackground'); }
  .ox-gantt-arrows { position: absolute; top: 0; left: 0; z-index: 1; overflow: visible; }
  .ox-gantt-arrow { fill: none; stroke: dt('oxgantt.arrow.color'); stroke-width: 1.25; }
  .ox-gantt-arrow-on { stroke: dt('oxgantt.arrow.activeColor'); stroke-width: 2; }
  .ox-gantt-arrowhead { fill: dt('oxgantt.arrow.color'); }
  .ox-gantt-arrowhead-on { fill: dt('oxgantt.arrow.activeColor'); }
  .ox-gantt-today { position: absolute; top: 0; bottom: 0; z-index: 1; border-left: 2px solid dt('oxgantt.today.color'); }
  .ox-gantt-today-label {
    position: absolute;
    top: 0;
    left: 2px;
    padding: 0 0.25rem;
    border-radius: 0 0 dt('oxgantt.bar.borderRadius') 0;
    background: dt('oxgantt.today.color');
    color: dt('oxgantt.today.labelColor');
    font-size: 0.625rem;
    font-weight: 600;
    line-height: 1.4;
  }
  .ox-gantt-row {
    display: flex;
    box-sizing: border-box;
    height: var(--ox-gantt-row);
    border-bottom: 1px solid dt('oxgantt.row.borderColor');
  }
  .ox-gantt-row-selected .ox-gantt-label { background: dt('oxgantt.row.selectedBackground'); color: dt('oxgantt.row.selectedColor'); }
  .ox-gantt-label {
    position: sticky;
    left: 0;
    z-index: 3;
    display: flex;
    align-items: center;
    gap: dt('oxgantt.label.gap');
    box-sizing: border-box;
    flex: none;
    width: var(--ox-gantt-label);
    min-width: 0;
    /* Reach over the row's bottom border so arrows running along it pass under the label. */
    margin-bottom: -1px;
    padding: 0 dt('oxgantt.label.paddingX');
    border-right: 1px solid dt('oxgantt.row.borderColor');
    border-bottom: 1px solid dt('oxgantt.row.borderColor');
    background: dt('oxgantt.label.background');
  }
  .ox-gantt-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-gantt-status { flex: none; font-size: 0.75rem; }
  .ox-gantt-row-group .ox-gantt-label { font-weight: dt('oxgantt.label.groupFontWeight'); }
  .ox-gantt-group {
    display: flex;
    align-items: center;
    gap: dt('oxgantt.label.gap');
    min-width: 0;
    cursor: pointer;
    border-radius: dt('oxgantt.bar.borderRadius');
  }
  .ox-gantt-group .pi { font-size: 0.6875rem; }
  .ox-gantt-group:focus-visible { outline: 2px solid dt('oxgantt.focusRingColor'); outline-offset: 1px; }
  .ox-gantt-count { color: dt('oxgantt.corner.color'); font-weight: 400; font-variant-numeric: tabular-nums; }
  .ox-gantt-track { position: relative; flex: none; width: var(--ox-gantt-chart); cursor: grab; }
  .ox-gantt-summary {
    position: absolute;
    top: calc(50% - 3px);
    height: 6px;
    border-radius: 3px;
    background: dt('oxgantt.summary.background');
  }
  .ox-gantt-bar {
    --ox-gantt-tone: dt('oxgantt.bar.tone');
    position: absolute;
    top: 18%;
    z-index: 2;
    display: flex;
    align-items: center;
    box-sizing: border-box;
    height: 64%;
    min-width: 4px;
    overflow: hidden;
    border: 1px solid color-mix(in srgb, var(--ox-gantt-tone) 70%, transparent);
    border-radius: dt('oxgantt.bar.borderRadius');
    background: color-mix(in srgb, var(--ox-gantt-tone) 18%, dt('oxgantt.bar.background'));
    color: dt('oxgantt.bar.color');
    cursor: pointer;
    touch-action: none;
  }
  .ox-gantt-bar-editable { cursor: grab; }
  .ox-gantt-bar-selected { outline: 2px solid dt('oxgantt.bar.focusRingColor'); outline-offset: -1px; }
  .ox-gantt-bar:focus-visible { outline: 2px solid dt('oxgantt.focusRingColor'); outline-offset: 2px; }
  .ox-gantt-progress { position: absolute; inset: 0 auto 0 0; background: color-mix(in srgb, var(--ox-gantt-tone) 45%, dt('oxgantt.bar.background')); }
  .ox-gantt-bar-text {
    position: relative;
    overflow: hidden;
    padding: 0 0.375rem;
    font-size: dt('oxgantt.bar.fontSize');
    font-variant-numeric: tabular-nums;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ox-gantt-handle { position: absolute; top: 0; bottom: 0; width: 6px; cursor: ew-resize; }
  .ox-gantt-handle-start { left: 0; }
  .ox-gantt-handle-end { right: 0; }
  .ox-gantt-milestone {
    position: absolute;
    top: calc(50% - dt('oxgantt.milestone.size') / 2);
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: center;
    width: dt('oxgantt.milestone.size');
    height: dt('oxgantt.milestone.size');
    margin-left: calc(-1 * dt('oxgantt.milestone.size') / 2);
    cursor: pointer;
    touch-action: none;
  }
  .ox-gantt-diamond {
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    transform: rotate(45deg);
    border: 1px solid dt('oxgantt.milestone.color');
    background: dt('oxgantt.milestone.color');
  }
  .ox-gantt-milestone-selected .ox-gantt-diamond { outline: 1px solid dt('oxgantt.milestone.color'); outline-offset: 2px; }
  .ox-gantt-milestone:focus-visible { outline: none; }
  .ox-gantt-milestone:focus-visible .ox-gantt-diamond { outline: 2px solid dt('oxgantt.focusRingColor'); outline-offset: 3px; }
  .ox-gantt-milestone-custom:focus-visible { outline: 2px solid dt('oxgantt.focusRingColor'); outline-offset: 3px; }
  .ox-gantt-after {
    position: absolute;
    top: 50%;
    z-index: 2;
    transform: translateY(-50%);
    color: dt('oxgantt.after.color');
    font-size: dt('oxgantt.after.fontSize');
    white-space: nowrap;
    pointer-events: none;
  }
`;

const classes = {
  root: 'ox-gantt p-component',
  scroll: ({ panning }: { panning?: boolean }) => ['ox-gantt-scroll', { 'ox-gantt-panning': panning }],
  sheet: 'ox-gantt-sheet',
  head: 'ox-gantt-head',
  corner: 'ox-gantt-corner',
  scale: 'ox-gantt-scale',
  bands: 'ox-gantt-bands',
  ticks: 'ox-gantt-ticks',
  band: 'ox-gantt-band',
  bandText: 'ox-gantt-band-text',
  tick: ({ weekend }: { weekend?: boolean }) => ['ox-gantt-tick', { 'ox-gantt-tick-weekend': weekend }],
  body: ({ dragging }: { dragging?: boolean }) => ['ox-gantt-body', { 'ox-gantt-dragging': dragging }],
  probe: 'ox-gantt-probe',
  overlay: 'ox-gantt-overlay',
  line: ({ weekend }: { weekend?: boolean }) => ['ox-gantt-line', { 'ox-gantt-line-weekend': weekend }],
  arrows: 'ox-gantt-arrows',
  arrow: ({ on }: { on?: boolean }) => ['ox-gantt-arrow', { 'ox-gantt-arrow-on': on }],
  arrowhead: ({ on }: { on?: boolean }) => ['ox-gantt-arrowhead', { 'ox-gantt-arrowhead-on': on }],
  today: 'ox-gantt-today',
  todayLabel: 'ox-gantt-today-label',
  row: ({ selected, group }: { selected?: boolean; group?: boolean }) => ['ox-gantt-row', { 'ox-gantt-row-selected': selected, 'ox-gantt-row-group': group }],
  label: 'ox-gantt-label',
  text: 'ox-gantt-text',
  status: 'ox-gantt-status',
  group: 'ox-gantt-group',
  count: 'ox-gantt-count',
  track: 'ox-gantt-track',
  summary: 'ox-gantt-summary',
  bar: ({ selected, editable }: { selected?: boolean; editable?: boolean }) => ['ox-gantt-bar', { 'ox-gantt-bar-selected': selected, 'ox-gantt-bar-editable': editable }],
  progress: 'ox-gantt-progress',
  barText: 'ox-gantt-bar-text',
  handle: ({ side }: { side: 'start' | 'end' }) => ['ox-gantt-handle', `ox-gantt-handle-${side}`],
  milestone: ({ selected, custom }: { selected?: boolean; custom?: boolean }) => ['ox-gantt-milestone', { 'ox-gantt-milestone-selected': selected, 'ox-gantt-milestone-custom': custom }],
  diamond: 'ox-gantt-diamond',
  after: 'ox-gantt-after',
  help: 'p-hidden-accessible',
  live: 'p-hidden-accessible',
};

@Injectable()
export class GanttStyle extends OxStyle {
  override name = 'oxgantt';
  override tokens = ganttTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum GanttClasses {
  root = 'ox-gantt',
  scroll = 'ox-gantt-scroll',
  sheet = 'ox-gantt-sheet',
  head = 'ox-gantt-head',
  corner = 'ox-gantt-corner',
  scale = 'ox-gantt-scale',
  bands = 'ox-gantt-bands',
  ticks = 'ox-gantt-ticks',
  band = 'ox-gantt-band',
  bandText = 'ox-gantt-band-text',
  tick = 'ox-gantt-tick',
  body = 'ox-gantt-body',
  probe = 'ox-gantt-probe',
  overlay = 'ox-gantt-overlay',
  line = 'ox-gantt-line',
  arrows = 'ox-gantt-arrows',
  arrow = 'ox-gantt-arrow',
  arrowhead = 'ox-gantt-arrowhead',
  today = 'ox-gantt-today',
  todayLabel = 'ox-gantt-today-label',
  row = 'ox-gantt-row',
  label = 'ox-gantt-label',
  text = 'ox-gantt-text',
  status = 'ox-gantt-status',
  group = 'ox-gantt-group',
  count = 'ox-gantt-count',
  track = 'ox-gantt-track',
  summary = 'ox-gantt-summary',
  bar = 'ox-gantt-bar',
  progress = 'ox-gantt-progress',
  barText = 'ox-gantt-bar-text',
  handle = 'ox-gantt-handle',
  milestone = 'ox-gantt-milestone',
  diamond = 'ox-gantt-diamond',
  after = 'ox-gantt-after',
}
