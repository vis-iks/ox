import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { logViewerTokens } from './log-viewer-tokens';

/** The CSS of `ox-log-viewer`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-log-viewer { position: relative; display: flex; flex-direction: column; gap: 0.375rem; min-width: 0; }
  .ox-log-viewer-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 0.5rem; }
  .ox-log-viewer-search { flex: 1 1 12rem; max-width: 20rem; }
  .ox-log-viewer-search .p-inputtext { width: 100%; }
  .ox-log-viewer-status { margin-inline-start: auto; color: dt('oxlogviewer.status.color'); font-size: dt('oxlogviewer.fontSize'); font-variant-numeric: tabular-nums; }
  .ox-log-viewer-live { margin-inline-end: 0.25rem; color: dt('oxlogviewer.status.liveColor'); font-size: 0.5rem; vertical-align: middle; }
  .ox-log-viewer-body { position: relative; }
  .ox-log-viewer-grid {
    position: relative;
    overflow: hidden;
    border: 1px solid dt('oxlogviewer.borderColor');
    border-radius: dt('oxlogviewer.borderRadius');
    background: dt('oxlogviewer.background');
    font-size: dt('oxlogviewer.fontSize');
  }
  .ox-log-viewer-grid:focus-visible { outline: 2px solid dt('oxlogviewer.focusRingColor'); outline-offset: -2px; }
  .ox-log-viewer-viewport { display: block; font-family: dt('oxlogviewer.fontFamily'); }
  .ox-log-viewer-row {
    display: grid;
    grid-template-columns: var(--ox-log-columns);
    gap: dt('oxlogviewer.line.gap');
    align-items: start;
    box-sizing: border-box;
    height: calc(dt('oxlogviewer.line.height') + 2 * dt('oxlogviewer.line.paddingY'));
    padding: dt('oxlogviewer.line.paddingY') dt('oxlogviewer.line.paddingX');
    line-height: dt('oxlogviewer.line.height');
    white-space: nowrap;
  }
  .ox-log-viewer-row > * { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .ox-log-viewer-wrapped .ox-log-viewer-row { height: calc(3 * dt('oxlogviewer.line.height') + 2 * dt('oxlogviewer.line.paddingY')); }
  .ox-log-viewer-head,
  .ox-log-viewer-wrapped .ox-log-viewer-head {
    align-items: center;
    height: auto;
    padding-block: dt('oxlogviewer.head.paddingY');
    border-bottom: 1px solid dt('oxlogviewer.borderColor');
    background: dt('oxlogviewer.head.background');
    color: dt('oxlogviewer.head.color');
    font-family: inherit;
    font-size: dt('oxlogviewer.head.fontSize');
    font-weight: dt('oxlogviewer.head.fontWeight');
  }
  .ox-log-viewer-heading { display: flex; align-items: center; gap: 0.5rem; }
  .ox-log-viewer-row > .ox-log-viewer-heading { overflow: visible; }
  .ox-log-viewer-sort,
  .ox-log-viewer-filter { display: inline-flex; align-items: center; gap: 0.375rem; min-width: 0; padding: 0.125rem; margin: -0.125rem; border: 0; border-radius: dt('oxlogviewer.borderRadius'); background: none; color: inherit; font: inherit; cursor: pointer; }
  .ox-log-viewer-sort > span { overflow: hidden; text-overflow: ellipsis; }
  .ox-log-viewer-sort > svg,
  .ox-log-viewer-filter { flex: none; color: dt('oxlogviewer.head.iconColor'); }
  .ox-log-viewer-sort:hover > svg,
  .ox-log-viewer-filter:hover { color: dt('oxlogviewer.head.color'); }
  .ox-log-viewer-sort-on > svg,
  .ox-log-viewer-sort-on:hover > svg,
  .ox-log-viewer-filter-on,
  .ox-log-viewer-filter-on:hover { color: dt('oxlogviewer.head.activeColor'); }
  .ox-log-viewer-sort:focus-visible,
  .ox-log-viewer-filter:focus-visible { outline: 2px solid dt('oxlogviewer.focusRingColor'); outline-offset: 1px; }
  /* Room for one of the two: the filter. */
  .ox-log-viewer-compact .ox-log-viewer-sort-level { display: none; }
  .ox-log-viewer-panel { width: 14rem; }
  .ox-log-viewer-panel .p-listbox { border: 0; background: none; box-shadow: none; }
  .ox-log-viewer-option { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .ox-log-viewer-option-count { margin-inline-start: auto; padding-inline-start: 0.75rem; color: dt('oxlogviewer.status.color'); font-size: dt('oxlogviewer.fontSize'); font-variant-numeric: tabular-nums; }
  .ox-log-viewer-entry { cursor: pointer; }
  .ox-log-viewer-entry:hover { background: dt('oxlogviewer.hoverBackground'); }
  .ox-log-viewer-entry-warn { background: dt('oxlogviewer.warn.background'); }
  .ox-log-viewer-entry-error,
  .ox-log-viewer-entry-fatal { background: dt('oxlogviewer.error.background'); }
  .ox-log-viewer-entry.ox-log-viewer-entry-selected { background: dt('oxlogviewer.selected.background'); color: dt('oxlogviewer.selected.color'); }
  .ox-log-viewer-time { color: dt('oxlogviewer.time.color'); font-variant-numeric: tabular-nums; }
  .ox-log-viewer-level { display: flex; align-items: center; height: dt('oxlogviewer.line.height'); gap: 0.375rem; font-weight: 600; }
  .ox-log-viewer-level .pi { font-size: 0.75rem; }
  .ox-log-viewer-compact .ox-log-viewer-heading-text,
  .ox-log-viewer-compact .ox-log-viewer-level-text { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .ox-log-viewer-entry-trace .ox-log-viewer-level { color: dt('oxlogviewer.trace.color'); }
  .ox-log-viewer-entry-debug .ox-log-viewer-level { color: dt('oxlogviewer.debug.color'); }
  .ox-log-viewer-entry-info .ox-log-viewer-level { color: dt('oxlogviewer.info.color'); }
  .ox-log-viewer-entry-warn .ox-log-viewer-level { color: dt('oxlogviewer.warn.color'); }
  .ox-log-viewer-entry-error .ox-log-viewer-level,
  .ox-log-viewer-entry-fatal .ox-log-viewer-level { color: dt('oxlogviewer.error.color'); }
  .ox-log-viewer-column { color: dt('oxlogviewer.column.color'); }
  .ox-log-viewer-column-accent { color: dt('oxlogviewer.column.accentColor'); }
  .ox-log-viewer-head .ox-log-viewer-column,
  .ox-log-viewer-head .ox-log-viewer-column-accent { color: inherit; }
  .ox-log-viewer-wrapped .ox-log-viewer-message { display: -webkit-box; white-space: normal; overflow-wrap: anywhere; -webkit-box-orient: vertical; -webkit-line-clamp: 3; }
  .ox-log-viewer-message mark { border-radius: 2px; background: dt('oxlogviewer.match.background'); color: inherit; }
  /* Over the empty rows, so the box keeps its height when a filter leaves nothing. */
  .ox-log-viewer-empty { position: absolute; inset-inline: 0; z-index: 1; margin: 0; padding: 1rem; color: dt('oxlogviewer.empty.color'); }
  .ox-log-viewer-jump { position: absolute; bottom: 0.75rem; inset-inline-start: 50%; transform: translateX(-50%); border-radius: 999px; box-shadow: var(--p-overlay-popover-shadow, 0 2px 6px rgb(0 0 0 / 0.2)); }
  .ox-log-viewer-probe { position: absolute; visibility: hidden; pointer-events: none; }
`;

const classes = {
  root: ({ instance }: { instance: { wrap(): boolean; compact(): boolean } }) => ['ox-log-viewer p-component', { 'ox-log-viewer-wrapped': instance.wrap(), 'ox-log-viewer-compact': instance.compact() }],
  bar: 'ox-log-viewer-bar',
  search: 'ox-log-viewer-search',
  follow: 'ox-log-viewer-follow',
  wrapToggle: 'ox-log-viewer-wrap-toggle',
  clear: 'ox-log-viewer-clear',
  status: 'ox-log-viewer-status',
  live: 'ox-log-viewer-live',
  body: 'ox-log-viewer-body',
  grid: 'ox-log-viewer-grid',
  head: 'ox-log-viewer-row ox-log-viewer-head',
  heading: 'ox-log-viewer-heading',
  sort: ({ on, level }: { on?: number; level?: boolean }) => ['ox-log-viewer-sort', { 'ox-log-viewer-sort-on': on, 'ox-log-viewer-sort-level': level }],
  filter: ({ on }: { on?: number }) => ['ox-log-viewer-filter', { 'ox-log-viewer-filter-on': on }],
  panel: 'ox-log-viewer-panel',
  option: 'ox-log-viewer-option',
  optionCount: 'ox-log-viewer-option-count',
  viewport: 'ox-log-viewer-viewport',
  entry: ({ level, selected }: { level: string; selected?: boolean }) => ['ox-log-viewer-row ox-log-viewer-entry', `ox-log-viewer-entry-${level}`, { 'ox-log-viewer-entry-selected': selected }],
  time: 'ox-log-viewer-time',
  level: 'ox-log-viewer-level',
  levelText: 'ox-log-viewer-level-text',
  column: ({ accent }: { accent?: boolean }) => ['ox-log-viewer-column', { 'ox-log-viewer-column-accent': accent }],
  message: 'ox-log-viewer-message',
  mark: 'ox-log-viewer-mark',
  empty: 'ox-log-viewer-empty',
  jump: 'ox-log-viewer-jump',
  probe: 'ox-log-viewer-row ox-log-viewer-probe',
};

@Injectable()
export class LogViewerStyle extends OxStyle {
  override name = 'oxlogviewer';
  override tokens = logViewerTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum LogViewerClasses {
  root = 'ox-log-viewer',
  bar = 'ox-log-viewer-bar',
  search = 'ox-log-viewer-search',
  follow = 'ox-log-viewer-follow',
  wrapToggle = 'ox-log-viewer-wrap-toggle',
  clear = 'ox-log-viewer-clear',
  status = 'ox-log-viewer-status',
  live = 'ox-log-viewer-live',
  body = 'ox-log-viewer-body',
  grid = 'ox-log-viewer-grid',
  head = 'ox-log-viewer-head',
  heading = 'ox-log-viewer-heading',
  sort = 'ox-log-viewer-sort',
  filter = 'ox-log-viewer-filter',
  panel = 'ox-log-viewer-panel',
  option = 'ox-log-viewer-option',
  optionCount = 'ox-log-viewer-option-count',
  viewport = 'ox-log-viewer-viewport',
  entry = 'ox-log-viewer-entry',
  time = 'ox-log-viewer-time',
  level = 'ox-log-viewer-level',
  levelText = 'ox-log-viewer-level-text',
  column = 'ox-log-viewer-column',
  message = 'ox-log-viewer-message',
  mark = 'ox-log-viewer-mark',
  empty = 'ox-log-viewer-empty',
  jump = 'ox-log-viewer-jump',
  probe = 'ox-log-viewer-probe',
}
