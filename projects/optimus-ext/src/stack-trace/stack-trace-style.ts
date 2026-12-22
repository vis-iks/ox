import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { stackTraceTokens } from './stack-trace-tokens';

/** The CSS of `ox-stack-trace`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-stack-trace { display: flex; flex-direction: column; gap: 0.375rem; min-width: 0; }
  .ox-stack-trace-bar { display: flex; align-items: center; gap: 0.5rem; }
  .ox-stack-trace-spacer { flex: 1; }
  .ox-stack-trace-status { color: dt('oxstacktrace.status.color'); font-size: dt('oxstacktrace.fontSize'); }
  .ox-stack-trace-body {
    padding: 0.5rem 0;
    overflow-x: auto;
    border: 1px solid dt('oxstacktrace.borderColor');
    border-radius: dt('oxstacktrace.borderRadius');
    background: dt('oxstacktrace.background');
    font-family: dt('oxstacktrace.fontFamily');
    font-size: dt('oxstacktrace.fontSize');
    line-height: 1.5;
  }
  .ox-stack-trace-message { margin: 0 0 0.375rem; padding: 0 0.75rem; color: dt('oxstacktrace.message.color'); font-weight: 600; white-space: pre-wrap; overflow-wrap: anywhere; }
  .ox-stack-trace-none { margin: 0; padding: 0 0.75rem; color: dt('oxstacktrace.status.color'); }
  .ox-stack-trace-frames { margin: 0; padding: 0; list-style: none; }
  .ox-stack-trace-frame,
  .ox-stack-trace-separator,
  .ox-stack-trace-fold {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 0.5rem;
    padding: dt('oxstacktrace.frame.paddingY') 0.75rem;
  }
  .ox-stack-trace-frame-library { padding-inline-start: 2rem; color: dt('oxstacktrace.frame.libraryColor'); }
  .ox-stack-trace-frame-app { display: block; border-inline-start: 3px solid dt('oxstacktrace.app.color'); padding-inline-start: calc(0.75rem - 3px); }
  .ox-stack-trace-frame-app > summary,
  .ox-stack-trace-frame-app > details > summary { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 0.5rem; cursor: pointer; }
  .ox-stack-trace-frame-app > .ox-stack-trace-kind,
  .ox-stack-trace-frame-app > .ox-stack-trace-fn,
  .ox-stack-trace-frame-app > .ox-stack-trace-location { margin-inline-end: 0.5rem; }
  .ox-stack-trace-separator { margin-top: 0.25rem; color: dt('oxstacktrace.separator.color'); }
  .ox-stack-trace-fold { color: dt('oxstacktrace.status.color'); cursor: pointer; list-style: none; }
  .ox-stack-trace-fold::-webkit-details-marker { display: none; }
  .ox-stack-trace-fold:hover { background: dt('oxstacktrace.frame.hoverBackground'); }
  .ox-stack-trace-fold .pi { font-size: 0.625rem; transition: transform 0.12s ease; }
  details[open] > .ox-stack-trace-fold .pi { transform: rotate(90deg); }
  .ox-stack-trace-body summary:focus-visible { outline: 2px solid dt('oxstacktrace.focusRingColor'); outline-offset: -2px; }
  .ox-stack-trace-kind {
    min-width: 3.75rem;
    color: dt('oxstacktrace.kind.color');
    font-family: var(--p-font-family, inherit);
    font-size: dt('oxstacktrace.kind.fontSize');
    letter-spacing: 0.03em;
    text-transform: uppercase;
  }
  .ox-stack-trace-frame-app .ox-stack-trace-kind { color: dt('oxstacktrace.app.color'); font-weight: 600; }
  .ox-stack-trace-frame-app .ox-stack-trace-fn { font-weight: 600; }
  .ox-stack-trace-location { color: dt('oxstacktrace.location.color'); }
  .ox-stack-trace-snippet { margin: 0.25rem 0 0.375rem; padding: 0.375rem 0; border-radius: 4px; background: dt('oxstacktrace.snippet.background'); overflow-x: auto; }
  .ox-stack-trace-snippet-line { display: block; min-height: 1.5em; padding: 0 0.5rem; }
  .ox-stack-trace-snippet-line-current { background: dt('oxstacktrace.snippet.currentBackground'); font-weight: 600; }
  .ox-stack-trace-snippet-number { display: inline-block; width: 3rem; padding-inline-end: 0.75rem; color: dt('oxstacktrace.snippet.numberColor'); text-align: end; user-select: none; }
  @media (prefers-reduced-motion: reduce) {
    .ox-stack-trace-fold .pi { transition: none; }
  }
`;

const classes = {
  root: 'ox-stack-trace p-component',
  bar: 'ox-stack-trace-bar',
  toggle: 'ox-stack-trace-toggle',
  spacer: 'ox-stack-trace-spacer',
  status: 'ox-stack-trace-status',
  copy: 'ox-stack-trace-copy',
  body: 'ox-stack-trace-body',
  message: 'ox-stack-trace-message',
  none: 'ox-stack-trace-none',
  frames: 'ox-stack-trace-frames',
  group: 'ox-stack-trace-group',
  fold: 'ox-stack-trace-fold',
  frame: ({ app }: { app: boolean }) => ['ox-stack-trace-frame', app ? 'ox-stack-trace-frame-app' : 'ox-stack-trace-frame-library'],
  separator: 'ox-stack-trace-separator',
  kind: 'ox-stack-trace-kind',
  fn: 'ox-stack-trace-fn',
  location: 'ox-stack-trace-location',
  snippet: 'ox-stack-trace-snippet',
  snippetLine: ({ current }: { current?: boolean }) => ['ox-stack-trace-snippet-line', { 'ox-stack-trace-snippet-line-current': current }],
  snippetNumber: 'ox-stack-trace-snippet-number',
};

@Injectable()
export class StackTraceStyle extends OxStyle {
  override name = 'oxstacktrace';
  override tokens = stackTraceTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum StackTraceClasses {
  root = 'ox-stack-trace',
  bar = 'ox-stack-trace-bar',
  toggle = 'ox-stack-trace-toggle',
  spacer = 'ox-stack-trace-spacer',
  status = 'ox-stack-trace-status',
  copy = 'ox-stack-trace-copy',
  body = 'ox-stack-trace-body',
  message = 'ox-stack-trace-message',
  none = 'ox-stack-trace-none',
  frames = 'ox-stack-trace-frames',
  group = 'ox-stack-trace-group',
  fold = 'ox-stack-trace-fold',
  frame = 'ox-stack-trace-frame',
  separator = 'ox-stack-trace-separator',
  kind = 'ox-stack-trace-kind',
  fn = 'ox-stack-trace-fn',
  location = 'ox-stack-trace-location',
  snippet = 'ox-stack-trace-snippet',
  snippetLine = 'ox-stack-trace-snippet-line',
  snippetNumber = 'ox-stack-trace-snippet-number',
}
