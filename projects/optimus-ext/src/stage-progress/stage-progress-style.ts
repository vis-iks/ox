import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { stageProgressTokens } from './stage-progress-tokens';

/** The CSS of `ox-stage-progress`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-stage-progress { display: block; min-width: 0; container-type: inline-size; }
  .ox-stage-progress-summary { margin: 0 0 dt('oxstageprogress.summary.marginBottom'); font-weight: dt('oxstageprogress.label.fontWeight'); }
  .ox-stage-progress-compact:not(.ox-stage-progress-summarized) .ox-stage-progress-summary { display: none; }
  .ox-stage-progress-list { display: flex; margin: 0; padding: 0; list-style: none; }
  .ox-stage-progress-stage {
    --ox-stage-tone: dt('oxstageprogress.pending.color');
    --ox-stage-on-tone: dt('oxstageprogress.marker.color');
    /* Room around a stage that can be pressed; without it the first marker stands at the very start. */
    --ox-stage-pad: 0rem;
    position: relative;
    min-width: 0;
  }
  .ox-stage-progress-stage:has(> button) { --ox-stage-pad: dt('oxstageprogress.step.padding'); }
  .ox-stage-progress-stage[data-status='running'] { --ox-stage-tone: dt('oxstageprogress.running.color'); }
  .ox-stage-progress-stage[data-status='succeeded'] { --ox-stage-tone: dt('oxstageprogress.succeeded.color'); --ox-stage-on-tone: dt('oxstageprogress.succeeded.iconColor'); }
  .ox-stage-progress-stage[data-status='failed'] { --ox-stage-tone: dt('oxstageprogress.failed.color'); --ox-stage-on-tone: dt('oxstageprogress.failed.iconColor'); }
  .ox-stage-progress-stage[data-status='skipped'] { --ox-stage-tone: dt('oxstageprogress.skipped.color'); }
  .ox-stage-progress-step {
    display: flex;
    box-sizing: border-box;
    width: 100%;
    margin: 0;
    padding: var(--ox-stage-pad);
    border: 0;
    border-radius: dt('oxstageprogress.step.borderRadius');
    outline-color: transparent;
    background: none;
    color: dt('oxstageprogress.label.color');
    font: inherit;
    text-align: start;
  }
  button.ox-stage-progress-step { cursor: pointer; transition: background dt('oxstageprogress.transitionDuration'), color dt('oxstageprogress.transitionDuration'); }
  button.ox-stage-progress-step:hover { background: dt('oxstageprogress.step.hoverBackground'); color: dt('oxstageprogress.step.hoverColor'); }
  button.ox-stage-progress-step:focus-visible {
    box-shadow: dt('oxstageprogress.step.focusRing.shadow');
    outline: dt('oxstageprogress.step.focusRing.width') dt('oxstageprogress.step.focusRing.style') dt('oxstageprogress.step.focusRing.color');
    outline-offset: dt('oxstageprogress.step.focusRing.offset');
  }
  button.ox-stage-progress-step.ox-stage-progress-step-selected { background: dt('oxstageprogress.step.selectedBackground'); color: dt('oxstageprogress.step.selectedColor'); }
  /* The number of a p-step: a ring; done and failed fill it, and a running one turns. */
  .ox-stage-progress-marker {
    position: relative;
    z-index: 1;
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: dt('oxstageprogress.marker.size');
    height: dt('oxstageprogress.marker.size');
    border: dt('oxstageprogress.marker.borderWidth') solid dt('oxstageprogress.marker.borderColor');
    border-radius: 50%;
    background: dt('oxstageprogress.marker.background');
    color: var(--ox-stage-on-tone);
    font-size: dt('oxstageprogress.marker.fontSize');
    font-weight: 500;
    line-height: 1;
  }
  .ox-stage-progress-marker .pi { font-size: inherit; line-height: 1; }
  [data-status='succeeded'] .ox-stage-progress-marker,
  [data-status='failed'] .ox-stage-progress-marker { border-color: var(--ox-stage-tone); background: var(--ox-stage-tone); }
  [data-status='running'] .ox-stage-progress-marker { color: var(--ox-stage-tone); }
  [data-status='running'] .ox-stage-progress-marker::before {
    position: absolute;
    inset: calc(-1 * dt('oxstageprogress.marker.borderWidth'));
    border: dt('oxstageprogress.marker.borderWidth') solid transparent;
    border-block-start-color: var(--ox-stage-tone);
    border-inline-end-color: var(--ox-stage-tone);
    border-radius: 50%;
    animation: ox-stage-progress-turn dt('oxstageprogress.running.duration') linear infinite;
    content: '';
  }
  /* On a highlight that is a solid colour (Nora) the ring takes the colour of its text. */
  :is([data-status='running'], [data-status='pending'], [data-status='skipped']) > .ox-stage-progress-step-selected .ox-stage-progress-marker { border-color: color-mix(in srgb, currentColor 30%, transparent); background: transparent; color: inherit; --ox-stage-tone: currentColor; }
  @keyframes ox-stage-progress-turn { to { transform: rotate(1turn); } }
  .ox-stage-progress-content { display: flex; flex-direction: column; min-width: 0; }
  .ox-stage-progress-label { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-stage-progress-retry { white-space: nowrap; }
  .ox-stage-progress-label { font-weight: dt('oxstageprogress.label.fontWeight'); }
  [data-status='pending'] .ox-stage-progress-label,
  [data-status='skipped'] .ox-stage-progress-label { color: dt('oxstageprogress.meta.color'); }
  .ox-stage-progress-meta,
  .ox-stage-progress-detail { color: dt('oxstageprogress.meta.color'); font-size: dt('oxstageprogress.meta.fontSize'); font-variant-numeric: tabular-nums; }
  [data-status='failed'] .ox-stage-progress-meta { color: dt('oxstageprogress.failed.textColor'); }
  .ox-stage-progress-step-selected :is(.ox-stage-progress-label, .ox-stage-progress-meta, .ox-stage-progress-detail) { color: inherit; }
  .ox-stage-progress-stage::after { position: absolute; background: dt('oxstageprogress.connector.background'); content: ''; }
  .ox-stage-progress-stage:last-child::after { display: none; }
  .ox-stage-progress-stage[data-status='succeeded']::after { background: dt('oxstageprogress.succeeded.color'); }

  /* Compact: a row; each stage starts at its marker, and the last one is as wide as its words, so the line runs the whole width. */
  .ox-stage-progress-compact .ox-stage-progress-stage { flex: 1 1 0; }
  .ox-stage-progress-compact .ox-stage-progress-stage:last-child { flex: 0 1 auto; }
  .ox-stage-progress-compact .ox-stage-progress-step { flex-direction: column; gap: dt('oxstageprogress.step.gap'); }
  .ox-stage-progress-compact .ox-stage-progress-content { width: 100%; }
  .ox-stage-progress-compact .ox-stage-progress-stage:not(:last-child) .ox-stage-progress-content { box-sizing: border-box; padding-inline-end: 1rem; }
  .ox-stage-progress-compact .ox-stage-progress-stage::after {
    top: calc(var(--ox-stage-pad) + (dt('oxstageprogress.marker.size') - dt('oxstageprogress.connector.size')) / 2);
    inset-inline-start: calc(var(--ox-stage-pad) + dt('oxstageprogress.marker.size') + dt('oxstageprogress.connector.gap'));
    inset-inline-end: calc(dt('oxstageprogress.connector.gap') - var(--ox-stage-pad));
    height: dt('oxstageprogress.connector.size');
  }
  /* No room for the labels: the line above says where it stands, the markers keep their words for a screen reader. */
  @container (max-width: 26rem) {
    .ox-stage-progress-compact:not(.ox-stage-progress-summarized) .ox-stage-progress-summary { display: block; }
    .ox-stage-progress-compact .ox-stage-progress-content { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  }

  /* Expanded: a vertical list, with the line from below each marker to the next one. */
  .ox-stage-progress-expanded .ox-stage-progress-list { flex-direction: column; }
  .ox-stage-progress-expanded .ox-stage-progress-step { gap: 0.75rem; }
  .ox-stage-progress-expanded .ox-stage-progress-stage:not(:last-child) > div { padding-bottom: dt('oxstageprogress.row.gap'); }
  .ox-stage-progress-expanded .ox-stage-progress-stage:has(> button):not(:last-child) { padding-bottom: 0.5rem; }
  .ox-stage-progress-expanded .ox-stage-progress-content { display: grid; flex: 1; grid-template-columns: minmax(0, 1fr) auto; column-gap: 1rem; align-items: baseline; }
  .ox-stage-progress-expanded .ox-stage-progress-detail { grid-column: 1 / -1; }
  .ox-stage-progress-expanded .ox-stage-progress-stage::after {
    top: calc(var(--ox-stage-pad) + dt('oxstageprogress.marker.size') + 0.25rem);
    bottom: calc(0.25rem - var(--ox-stage-pad));
    z-index: 1;
    pointer-events: none;
    inset-inline-start: calc(var(--ox-stage-pad) + (dt('oxstageprogress.marker.size') - dt('oxstageprogress.connector.size')) / 2);
    width: dt('oxstageprogress.connector.size');
  }
  @media (prefers-reduced-motion: reduce) {
    [data-status='running'] .ox-stage-progress-marker::before { animation: none; }
    button.ox-stage-progress-step { transition: none; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { mode(): string; showSummary(): boolean } }) => ['ox-stage-progress p-component', `ox-stage-progress-${instance.mode()}`, { 'ox-stage-progress-summarized': instance.showSummary() }],
  summary: 'ox-stage-progress-summary',
  list: 'ox-stage-progress-list',
  stage: 'ox-stage-progress-stage',
  step: ({ selected }: { selected?: boolean }) => ['ox-stage-progress-step', { 'ox-stage-progress-step-selected': selected }],
  marker: 'ox-stage-progress-marker',
  content: 'ox-stage-progress-content',
  label: 'ox-stage-progress-label',
  meta: 'ox-stage-progress-meta',
  retry: 'ox-stage-progress-retry',
  detail: 'ox-stage-progress-detail',
};

@Injectable()
export class StageProgressStyle extends OxStyle {
  override name = 'oxstageprogress';
  override tokens = stageProgressTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum StageProgressClasses {
  root = 'ox-stage-progress',
  summarized = 'ox-stage-progress-summarized',
  summary = 'ox-stage-progress-summary',
  list = 'ox-stage-progress-list',
  stage = 'ox-stage-progress-stage',
  step = 'ox-stage-progress-step',
  marker = 'ox-stage-progress-marker',
  content = 'ox-stage-progress-content',
  label = 'ox-stage-progress-label',
  meta = 'ox-stage-progress-meta',
  retry = 'ox-stage-progress-retry',
  detail = 'ox-stage-progress-detail',
}
