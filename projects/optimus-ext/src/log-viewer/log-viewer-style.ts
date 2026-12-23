import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { logViewerTokens } from './log-viewer-tokens';

/** The CSS of `ox-log-viewer`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-log-viewer { position: relative; display: flex; flex-direction: column; gap: 0.375rem; min-width: 0; }
  .ox-log-viewer-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 0.5rem; }
  .ox-log-viewer-status { margin-inline-start: auto; color: dt('oxlogviewer.status.color'); font-size: dt('oxlogviewer.fontSize'); font-variant-numeric: tabular-nums; }
  .ox-log-viewer-live { margin-inline-end: 0.25rem; color: dt('oxlogviewer.status.liveColor'); font-size: 0.5rem; vertical-align: middle; }
  .ox-log-viewer-body { position: relative; }
  /* What stands in place of the lines keeps their box, with the padding of an empty table. */
  .ox-log-viewer-body-state { box-sizing: border-box; overflow: auto; padding: dt('oxlogviewer.state.padding'); border: 1px solid dt('oxlogviewer.borderColor'); border-radius: dt('oxlogviewer.borderRadius'); background: dt('oxlogviewer.background'); color: dt('oxlogviewer.empty.color'); }
  .ox-log-viewer-body-state > :is(p, ox-state):only-child { margin: 0; }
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
  /* Output is indented with spaces. */
  .ox-log-viewer-message > :is(span, mark) { white-space: pre; }
  .ox-log-viewer-wrapped .ox-log-viewer-message > :is(span, mark) { white-space: pre-wrap; }
  .ox-log-viewer-wrapped .ox-log-viewer-message { display: -webkit-box; white-space: normal; overflow-wrap: anywhere; -webkit-box-orient: vertical; -webkit-line-clamp: 3; }
  .ox-log-viewer-ansi-black, .ox-log-viewer-ansi-dim { color: dt('oxlogviewer.ansi.mutedColor'); }
  .ox-log-viewer-ansi-red { color: dt('oxlogviewer.error.color'); }
  .ox-log-viewer-ansi-green { color: dt('oxlogviewer.ansi.greenColor'); }
  .ox-log-viewer-ansi-yellow { color: dt('oxlogviewer.warn.color'); }
  .ox-log-viewer-ansi-blue { color: dt('oxlogviewer.info.color'); }
  .ox-log-viewer-ansi-magenta { color: dt('oxlogviewer.ansi.magentaColor'); }
  .ox-log-viewer-ansi-cyan { color: dt('oxlogviewer.ansi.cyanColor'); }
  .ox-log-viewer-ansi-bold { font-weight: 700; }
  .ox-log-viewer-ansi-italic { font-style: italic; }
  .ox-log-viewer-ansi-underline { text-decoration: underline; }
  .ox-log-viewer-message mark { border-radius: 2px; background: dt('oxlogviewer.match.background'); color: inherit; }
  /* Over the empty rows, so the box keeps its height. */
  .ox-log-viewer-empty { position: absolute; inset-inline: 0; z-index: 1; margin: 0; padding: 1rem; color: dt('oxlogviewer.empty.color'); }
  .ox-log-viewer-jump { position: absolute; bottom: 0.75rem; inset-inline-start: 50%; transform: translateX(-50%); border-radius: 999px; box-shadow: var(--p-overlay-popover-shadow, 0 2px 6px rgb(0 0 0 / 0.2)); }
  .ox-log-viewer-probe { position: absolute; visibility: hidden; pointer-events: none; }
`;

const classes = {
  root: ({ instance }: { instance: { wrap(): boolean; compact(): boolean } }) => ['ox-log-viewer p-component', { 'ox-log-viewer-wrapped': instance.wrap(), 'ox-log-viewer-compact': instance.compact() }],
  bar: 'ox-log-viewer-bar',
  follow: 'ox-log-viewer-follow',
  wrapToggle: 'ox-log-viewer-wrap-toggle',
  status: 'ox-log-viewer-status',
  live: 'ox-log-viewer-live',
  body: ({ state }: { state?: boolean }) => ['ox-log-viewer-body', { 'ox-log-viewer-body-state': state }],
  grid: 'ox-log-viewer-grid',
  head: 'ox-log-viewer-row ox-log-viewer-head',
  heading: 'ox-log-viewer-heading',
  viewport: 'ox-log-viewer-viewport',
  entry: ({ level, selected }: { level?: string; selected?: boolean }) => ['ox-log-viewer-row ox-log-viewer-entry', level ? `ox-log-viewer-entry-${level}` : '', { 'ox-log-viewer-entry-selected': selected }],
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
  follow = 'ox-log-viewer-follow',
  wrapToggle = 'ox-log-viewer-wrap-toggle',
  status = 'ox-log-viewer-status',
  live = 'ox-log-viewer-live',
  body = 'ox-log-viewer-body',
  grid = 'ox-log-viewer-grid',
  head = 'ox-log-viewer-head',
  heading = 'ox-log-viewer-heading',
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
