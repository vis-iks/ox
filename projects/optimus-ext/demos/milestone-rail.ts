import { Component, signal } from '@angular/core';
import { type Milestone, OxMilestoneRail } from 'optimus-ext/milestone-rail';

const TODAY = Date.UTC(2026, 5, 15);
const DAY = 86_400_000;
const MILESTONES: readonly Milestone[] = [
  { id: 'a1', label: 'Alpha', date: TODAY - 60 * DAY, group: 'Web', state: 'done' },
  { id: 'b1', label: 'Beta', date: TODAY - 10 * DAY, group: 'Web', state: 'at-risk', progress: 0.7, detail: 'v0.9' },
  { id: 'r1', label: 'Release', date: TODAY + 40 * DAY, group: 'Web', state: 'planned' },
  { id: 'm1', label: 'Pilot', date: TODAY - 25 * DAY, group: 'Mobile', state: 'missed', detail: 'Ana' },
  { id: 'm2', label: 'Store review', date: TODAY + 20 * DAY, group: 'Mobile', state: 'on-track', progress: 0.3 },
];

/**
 * Basic
 * One rail per group on a shared date axis, with a mark for today; it scrolls sideways and opens on today.
 */
@Component({
  selector: 'ox-demo-milestone-rail-basic',
  imports: [OxMilestoneRail],
  template: `<ox-milestone-rail ariaLabel="Releases" [milestones]="milestones" [today]="today" locale="en" />`,
})
export class MilestoneRailBasicDemo {
  readonly milestones = MILESTONES;
  readonly today = TODAY;
}

/**
 * Selection
 * `onSelect` gives the milestone picked by click or key; keep its id and pass it back as `selectedId`.
 */
@Component({
  selector: 'ox-demo-milestone-rail-selection',
  imports: [OxMilestoneRail],
  template: `
    <ox-milestone-rail ariaLabel="Releases" [milestones]="milestones" [today]="today" [selectedId]="selected()" (onSelect)="selected.set($event.id)" />
    <p>Selected: {{ selected() ?? 'nothing' }}</p>
  `,
})
export class MilestoneRailSelectionDemo {
  readonly milestones = MILESTONES;
  readonly today = TODAY;
  readonly selected = signal<string | null>('b1');
}
