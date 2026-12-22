import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { milestoneRailTokens } from './milestone-rail-tokens';

/** The CSS of `ox-milestone-rail`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-milestonerail {
    display: block;
    min-width: 0;
  }
  .ox-milestonerail-scroll {
    overflow-x: auto;
    overscroll-behavior-x: contain;
    padding: 0.5rem 0;
  }
  .ox-milestonerail-sheet {
    position: relative;
    min-width: calc(var(--ox-milestonerail-count) * dt('oxmilestonerail.point.width'));
    margin: 0 4.5rem;
  }
  .ox-milestonerail-today {
    position: absolute;
    top: 0;
    bottom: 0;
    z-index: 0;
    border-left: 2px dashed dt('oxmilestonerail.today.color');
  }
  .ox-milestonerail-today-label {
    position: absolute;
    top: 0;
    left: 0.25rem;
    color: dt('oxmilestonerail.today.color');
    font-size: 0.625rem;
    font-weight: 600;
    text-transform: uppercase;
  }
  .ox-milestonerail-lane {
    position: relative;
    padding: 0.25rem 0;
  }
  .ox-milestonerail-lane + .ox-milestonerail-lane {
    border-top: 1px solid dt('oxmilestonerail.lane.border.color');
  }
  .ox-milestonerail-lane-head {
    display: flex;
    gap: 0.5rem;
    align-items: baseline;
    margin-left: -4rem;
    padding-left: 1rem;
    font-size: 0.75rem;
  }
  .ox-milestonerail-lane-name { font-weight: 600; }
  .ox-milestonerail-lane-count {
    color: dt('oxmilestonerail.muted.color');
    font-variant-numeric: tabular-nums;
  }
  .ox-milestonerail-rail {
    position: relative;
    height: dt('oxmilestonerail.rail.height');
  }
  .ox-milestonerail-line {
    position: absolute;
    top: 50%;
    left: 0;
    right: 0;
    height: 2px;
    margin-top: -1px;
    background: dt('oxmilestonerail.line.color');
  }
  .ox-milestonerail-line-past {
    right: auto;
    background: dt('oxmilestonerail.line.past.color');
  }
  .ox-milestonerail-point {
    position: absolute;
    top: 50%;
    z-index: 1;
    width: 0;
    height: 0;
    outline: none;
    cursor: pointer;
    --ox-milestonerail-tone: dt('oxmilestonerail.planned.color');
  }
  .ox-milestonerail-state-done { --ox-milestonerail-tone: dt('oxmilestonerail.done.color'); }
  .ox-milestonerail-state-on-track { --ox-milestonerail-tone: dt('oxmilestonerail.on.track.color'); }
  .ox-milestonerail-state-at-risk { --ox-milestonerail-tone: dt('oxmilestonerail.at.risk.color'); }
  .ox-milestonerail-state-missed { --ox-milestonerail-tone: dt('oxmilestonerail.missed.color'); }
  .ox-milestonerail-point:focus-visible .ox-milestonerail-dot {
    outline: 2px solid dt('oxmilestonerail.focus.ring.color');
    outline-offset: 2px;
  }
  .ox-milestonerail-point-selected .ox-milestonerail-dot {
    outline: 1px solid dt('oxmilestonerail.focus.ring.color');
    outline-offset: 2px;
  }
  .ox-milestonerail-point-selected .ox-milestonerail-card {
    border-color: dt('oxmilestonerail.focus.ring.color');
    background: dt('oxmilestonerail.card.selected.background');
  }
  .ox-milestonerail-dot {
    position: absolute;
    top: -0.6875rem;
    left: -0.6875rem;
    display: grid;
    place-items: center;
    width: 1.375rem;
    height: 1.375rem;
    border: 2px solid var(--ox-milestonerail-tone);
    border-radius: 50%;
    background: dt('oxmilestonerail.card.background');
    color: var(--ox-milestonerail-tone);
  }
  .ox-milestonerail-dot svg {
    width: 0.625rem;
    height: 0.625rem;
  }
  .ox-milestonerail-card {
    position: absolute;
    left: 0;
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    box-sizing: border-box;
    width: dt('oxmilestonerail.card.width');
    padding: 0.25rem 0.375rem;
    transform: translateX(-50%);
    border: 1px solid dt('oxmilestonerail.card.border.color');
    border-radius: dt('oxmilestonerail.card.border.radius');
    background: dt('oxmilestonerail.card.background');
  }
  .ox-milestonerail-point-above .ox-milestonerail-card { bottom: 1rem; }
  .ox-milestonerail-point-below .ox-milestonerail-card { top: 1rem; }
  .ox-milestonerail-name,
  .ox-milestonerail-meta {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ox-milestonerail-name {
    font-size: 0.75rem;
    font-weight: 600;
  }
  .ox-milestonerail-meta {
    color: dt('oxmilestonerail.muted.color');
    font-size: 0.6875rem;
    font-variant-numeric: tabular-nums;
  }
  .ox-milestonerail-progress {
    height: 3px;
    overflow: hidden;
    border-radius: 2px;
    background: color-mix(in srgb, var(--ox-milestonerail-tone) 18%, transparent);
  }
  .ox-milestonerail-progress-bar {
    display: block;
    height: 100%;
    background: var(--ox-milestonerail-tone);
  }
  @media (prefers-reduced-motion: no-preference) {
    .ox-milestonerail-scroll { scroll-behavior: smooth; }
  }
`;

const classes = {
  root: 'ox-milestonerail p-component',
  scroll: 'ox-milestonerail-scroll',
  sheet: 'ox-milestonerail-sheet',
  today: 'ox-milestonerail-today',
  todayLabel: 'ox-milestonerail-today-label',
  lane: 'ox-milestonerail-lane',
  laneHead: 'ox-milestonerail-lane-head',
  laneName: 'ox-milestonerail-lane-name',
  laneCount: 'ox-milestonerail-lane-count',
  rail: 'ox-milestonerail-rail',
  line: 'ox-milestonerail-line',
  linePast: 'ox-milestonerail-line ox-milestonerail-line-past',
  point: ({ side, state, selected }: { side: string; state: string; selected: boolean }) => [
    'ox-milestonerail-point',
    `ox-milestonerail-point-${side}`,
    `ox-milestonerail-state-${state}`,
    { 'ox-milestonerail-point-selected': selected },
  ],
  dot: 'ox-milestonerail-dot',
  card: 'ox-milestonerail-card',
  name: 'ox-milestonerail-name',
  meta: 'ox-milestonerail-meta',
  progress: 'ox-milestonerail-progress',
  progressBar: 'ox-milestonerail-progress-bar',
};

@Injectable()
export class MilestoneRailStyle extends OxStyle {
  override name = 'oxmilestonerail';
  override tokens = milestoneRailTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MilestoneRailClasses {
  root = 'ox-milestonerail',
  scroll = 'ox-milestonerail-scroll',
  sheet = 'ox-milestonerail-sheet',
  today = 'ox-milestonerail-today',
  todayLabel = 'ox-milestonerail-today-label',
  lane = 'ox-milestonerail-lane',
  laneHead = 'ox-milestonerail-lane-head',
  laneName = 'ox-milestonerail-lane-name',
  laneCount = 'ox-milestonerail-lane-count',
  rail = 'ox-milestonerail-rail',
  line = 'ox-milestonerail-line',
  point = 'ox-milestonerail-point',
  dot = 'ox-milestonerail-dot',
  card = 'ox-milestonerail-card',
  name = 'ox-milestonerail-name',
  meta = 'ox-milestonerail-meta',
  progress = 'ox-milestonerail-progress',
}
