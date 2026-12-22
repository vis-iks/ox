import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { stageProgressTokens } from './stage-progress-tokens';

/** The CSS of `ox-stage-progress`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-stage-progress { display: block; min-width: 0; }
  .ox-stage-progress-summary {
    margin: 0 0 0.5rem;
    font-size: dt('oxstageprogress.summary.fontSize');
    font-weight: 600;
  }
  .ox-stage-progress-list { display: flex; margin: 0; padding: 0; list-style: none; }
  .ox-stage-progress-stage {
    --ox-stage-tone: dt('oxstageprogress.pending.color');
    position: relative;
    min-width: 0;
  }
  .ox-stage-progress-stage[data-status='running'] { --ox-stage-tone: dt('oxstageprogress.running.color'); }
  .ox-stage-progress-stage[data-status='succeeded'] { --ox-stage-tone: dt('oxstageprogress.succeeded.color'); }
  .ox-stage-progress-stage[data-status='failed'] { --ox-stage-tone: dt('oxstageprogress.failed.color'); }
  .ox-stage-progress-stage[data-status='skipped'] { --ox-stage-tone: dt('oxstageprogress.skipped.color'); }
  .ox-stage-progress-step {
    display: flex;
    box-sizing: border-box;
    width: 100%;
    margin: 0;
    padding: dt('oxstageprogress.step.padding');
    border: 0;
    border-radius: dt('oxstageprogress.step.borderRadius');
    background: none;
    color: dt('oxstageprogress.label.color');
    font: inherit;
    text-align: inherit;
  }
  button.ox-stage-progress-step { cursor: pointer; }
  button.ox-stage-progress-step:hover { background: dt('oxstageprogress.step.hoverBackground'); }
  button.ox-stage-progress-step:focus-visible { outline: 2px solid dt('oxstageprogress.step.focusRingColor'); outline-offset: 1px; }
  .ox-stage-progress-step.ox-stage-progress-step-selected { background: dt('oxstageprogress.step.selectedBackground'); }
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
    border: 2px solid var(--ox-stage-tone);
    border-radius: 50%;
    background: dt('oxstageprogress.marker.background');
    color: var(--ox-stage-tone);
    font-size: dt('oxstageprogress.marker.fontSize');
  }
  /* A square box: centred in the dot, and a running stage's spinning icon turns about its middle. */
  .ox-stage-progress-marker .pi { display: block; width: 1em; height: 1em; font-size: inherit; line-height: 1; }
  [data-status='succeeded'] .ox-stage-progress-marker,
  [data-status='failed'] .ox-stage-progress-marker { background: var(--ox-stage-tone); color: dt('oxstageprogress.marker.background'); }
  [data-status='pending'] .ox-stage-progress-marker,
  [data-status='skipped'] .ox-stage-progress-marker { border-style: dashed; }
  .ox-stage-progress-content { display: flex; flex-direction: column; min-width: 0; line-height: 1.3; }
  .ox-stage-progress-label,
  .ox-stage-progress-meta,
  .ox-stage-progress-retry,
  .ox-stage-progress-detail { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-stage-progress-label { font-size: dt('oxstageprogress.label.fontSize'); font-weight: 600; }
  .ox-stage-progress-stage[aria-current='step'] .ox-stage-progress-label { color: var(--ox-stage-tone); }
  .ox-stage-progress-meta,
  .ox-stage-progress-retry,
  .ox-stage-progress-detail {
    color: dt('oxstageprogress.meta.color');
    font-size: dt('oxstageprogress.meta.fontSize');
    font-variant-numeric: tabular-nums;
  }
  .ox-stage-progress-retry { color: dt('oxstageprogress.retry.color'); }
  .ox-stage-progress-retry .pi { font-size: 0.9em; }

  /* Compact: one row, connectors between the dots. */
  .ox-stage-progress-compact .ox-stage-progress-stage { flex: 1 1 0; }
  .ox-stage-progress-compact .ox-stage-progress-step { flex-direction: column; align-items: center; gap: 0.25rem; text-align: center; }
  .ox-stage-progress-compact .ox-stage-progress-content { align-items: center; width: 100%; }
  .ox-stage-progress-compact .ox-stage-progress-stage + .ox-stage-progress-stage::before {
    position: absolute;
    top: calc(dt('oxstageprogress.step.padding') + dt('oxstageprogress.marker.size') / 2 - 1px);
    right: calc(50% + dt('oxstageprogress.marker.size') / 2);
    left: calc(-50% + dt('oxstageprogress.marker.size') / 2);
    height: 2px;
    background: dt('oxstageprogress.connector.background');
    content: '';
  }
  .ox-stage-progress-compact .ox-stage-progress-stage[data-status='succeeded'] + .ox-stage-progress-stage::before { background: dt('oxstageprogress.succeeded.color'); }

  /* Expanded: a vertical list with a rail from below each dot to the next one. */
  .ox-stage-progress-expanded .ox-stage-progress-list { flex-direction: column; }
  .ox-stage-progress-expanded .ox-stage-progress-step {
    align-items: flex-start;
    gap: 0.625rem;
    padding: dt('oxstageprogress.row.paddingY') dt('oxstageprogress.step.padding');
  }
  .ox-stage-progress-expanded .ox-stage-progress-stage:not(:last-child)::after {
    position: absolute;
    top: calc(dt('oxstageprogress.row.paddingY') + dt('oxstageprogress.marker.size'));
    bottom: calc(-1 * dt('oxstageprogress.row.paddingY'));
    inset-inline-start: calc(dt('oxstageprogress.step.padding') + dt('oxstageprogress.marker.size') / 2 - 1px);
    width: 2px;
    background: dt('oxstageprogress.connector.background');
    content: '';
  }
  .ox-stage-progress-expanded .ox-stage-progress-stage[data-status='succeeded']:not(:last-child)::after { background: dt('oxstageprogress.succeeded.color'); }
  .ox-stage-progress-expanded .ox-stage-progress-detail { white-space: normal; }
  @media (prefers-reduced-motion: reduce) {
    .ox-stage-progress .pi-spin { animation: none; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { mode(): string } }) => ['ox-stage-progress p-component', `ox-stage-progress-${instance.mode()}`],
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
