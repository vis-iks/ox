import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { logConsoleTokens } from './log-console-tokens';

/** The CSS of `ox-log-console`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-log-console { display: flex; flex-direction: column; gap: 0.375rem; min-width: 0; }
  .ox-log-console-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.375rem 0.75rem; }
  .ox-log-console-search { flex: 1 1 12rem; max-width: 20rem; }
  .ox-log-console-auto-scroll { margin-inline-start: auto; }
  .ox-log-console-matches { color: dt('oxlogconsole.head.mutedColor'); font-size: dt('oxlogconsole.fontSize'); }
  .ox-log-console-screen {
    overflow: auto;
    border: 1px solid dt('oxlogconsole.borderColor');
    border-radius: dt('oxlogconsole.borderRadius');
    background: dt('oxlogconsole.screen.background');
    font-family: dt('oxlogconsole.fontFamily');
    font-size: dt('oxlogconsole.fontSize');
    line-height: 1.5;
  }
  .ox-log-console-screen:focus-visible { outline: 2px solid dt('oxlogconsole.focusRingColor'); outline-offset: -2px; }
  .ox-log-console-step + .ox-log-console-step { border-top: 1px solid dt('oxlogconsole.borderColor'); }
  .ox-log-console-head {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: dt('oxlogconsole.head.paddingY') 0.625rem;
    background: dt('oxlogconsole.head.background');
    font-family: var(--p-font-family, inherit);
    list-style: none;
    cursor: pointer;
  }
  .ox-log-console-head::-webkit-details-marker { display: none; }
  .ox-log-console-head:hover { background: dt('oxlogconsole.head.hoverBackground'); }
  .ox-log-console-head:focus-visible { outline: 2px solid dt('oxlogconsole.focusRingColor'); outline-offset: -2px; }
  .ox-log-console-chevron { color: dt('oxlogconsole.head.mutedColor'); font-size: 0.625rem; transition: transform 0.12s ease; }
  details[open] > .ox-log-console-head .ox-log-console-chevron { transform: rotate(90deg); }
  .ox-log-console-status-icon { font-size: 0.875rem; color: dt('oxlogconsole.pending.color'); }
  .ox-log-console-step-pending .ox-log-console-status-icon { color: dt('oxlogconsole.pending.color'); }
  .ox-log-console-step-skipped .ox-log-console-status-icon { color: dt('oxlogconsole.skipped.color'); }
  .ox-log-console-step-running .ox-log-console-status-icon { color: dt('oxlogconsole.running.color'); }
  .ox-log-console-step-success .ox-log-console-status-icon { color: dt('oxlogconsole.success.color'); }
  .ox-log-console-step-failed .ox-log-console-status-icon { color: dt('oxlogconsole.failed.color'); }
  .ox-log-console-name { font-weight: 600; }
  .ox-log-console-status { color: dt('oxlogconsole.head.mutedColor'); font-size: dt('oxlogconsole.fontSize'); }
  .ox-log-console-step-failed .ox-log-console-status { color: dt('oxlogconsole.failed.color'); }
  .ox-log-console-badge { padding: 0 0.375rem; border-radius: 999px; background: dt('oxlogconsole.match.badgeBackground'); font-size: 0.75rem; }
  .ox-log-console-duration { margin-inline-start: auto; color: dt('oxlogconsole.head.mutedColor'); font-size: dt('oxlogconsole.fontSize'); font-variant-numeric: tabular-nums; }
  .ox-log-console-lines { margin: 0; padding: 0 0 0.375rem; list-style: none; }
  .ox-log-console-line { display: flex; gap: 0.75rem; padding: 0 0.625rem; }
  .ox-log-console-line:hover { background: dt('oxlogconsole.line.hoverBackground'); }
  .ox-log-console-number { flex: none; min-width: 2.25rem; color: dt('oxlogconsole.line.numberColor'); text-align: end; user-select: none; }
  .ox-log-console-time { flex: none; color: dt('oxlogconsole.line.numberColor'); }
  .ox-log-console-text { min-width: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
  .ox-log-console-text mark { border-radius: 2px; background: dt('oxlogconsole.match.background'); color: inherit; }
  .ox-log-console-empty { margin: 0; padding: 0.375rem 0.625rem 0.5rem 3.5rem; color: dt('oxlogconsole.head.mutedColor'); }
  .ox-log-console-ansi-black { color: dt('oxlogconsole.ansi.black.color'); }
  .ox-log-console-ansi-red { color: dt('oxlogconsole.ansi.red.color'); }
  .ox-log-console-ansi-green { color: dt('oxlogconsole.ansi.green.color'); }
  .ox-log-console-ansi-yellow { color: dt('oxlogconsole.ansi.yellow.color'); }
  .ox-log-console-ansi-blue { color: dt('oxlogconsole.ansi.blue.color'); }
  .ox-log-console-ansi-magenta { color: dt('oxlogconsole.ansi.magenta.color'); }
  .ox-log-console-ansi-cyan { color: dt('oxlogconsole.ansi.cyan.color'); }
  .ox-log-console-ansi-white { color: dt('oxlogconsole.ansi.white.color'); }
  .ox-log-console-ansi-dim { color: dt('oxlogconsole.ansi.dim.color'); }
  .ox-log-console-ansi-bold { font-weight: 700; }
  .ox-log-console-ansi-italic { font-style: italic; }
  .ox-log-console-ansi-underline { text-decoration: underline; }
  @media (prefers-reduced-motion: reduce) {
    .ox-log-console-chevron { transition: none; }
    .ox-log-console .pi-spin { animation: none; }
  }
`;

const classes = {
  root: 'ox-log-console p-component',
  bar: 'ox-log-console-bar',
  search: 'ox-log-console-search',
  matches: 'ox-log-console-matches',
  autoScroll: 'ox-log-console-auto-scroll',
  screen: 'ox-log-console-screen',
  step: ({ status }: { status: string }) => ['ox-log-console-step', `ox-log-console-step-${status}`],
  head: 'ox-log-console-head',
  chevron: 'ox-log-console-chevron',
  statusIcon: 'ox-log-console-status-icon',
  name: 'ox-log-console-name',
  status: 'ox-log-console-status',
  badge: 'ox-log-console-badge',
  duration: 'ox-log-console-duration',
  lines: 'ox-log-console-lines',
  line: 'ox-log-console-line',
  number: 'ox-log-console-number',
  time: 'ox-log-console-time',
  text: 'ox-log-console-text',
  mark: 'ox-log-console-mark',
  empty: 'ox-log-console-empty',
};

@Injectable()
export class LogConsoleStyle extends OxStyle {
  override name = 'oxlogconsole';
  override tokens = logConsoleTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum LogConsoleClasses {
  root = 'ox-log-console',
  bar = 'ox-log-console-bar',
  search = 'ox-log-console-search',
  matches = 'ox-log-console-matches',
  autoScroll = 'ox-log-console-auto-scroll',
  screen = 'ox-log-console-screen',
  step = 'ox-log-console-step',
  head = 'ox-log-console-head',
  chevron = 'ox-log-console-chevron',
  statusIcon = 'ox-log-console-status-icon',
  name = 'ox-log-console-name',
  status = 'ox-log-console-status',
  badge = 'ox-log-console-badge',
  duration = 'ox-log-console-duration',
  lines = 'ox-log-console-lines',
  line = 'ox-log-console-line',
  number = 'ox-log-console-number',
  time = 'ox-log-console-time',
  text = 'ox-log-console-text',
  mark = 'ox-log-console-mark',
  empty = 'ox-log-console-empty',
}
