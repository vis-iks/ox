import { Component } from '@angular/core';
import { type Milestone, OxMilestoneRail } from 'optimus-ext/milestone-rail';

const TODAY = Date.UTC(2026, 9, 14);
const DAY = 86_400_000;

@Component({
  selector: 'sc-scene-milestone-rail',
  imports: [OxMilestoneRail],
  template: `<ox-milestone-rail ariaLabel="Winter refit" [milestones]="milestones" [today]="today" locale="en" />`,
})
export class MilestoneRailScene {
  readonly today = TODAY;
  readonly milestones: readonly Milestone[] = [
    { id: 'e1', label: 'Dry dock', date: TODAY - 42 * DAY, group: 'Eider', state: 'done' },
    { id: 'e2', label: 'New battery', date: TODAY - 6 * DAY, group: 'Eider', state: 'at-risk', progress: 0.7, detail: 'Waiting for parts' },
    { id: 'e3', label: 'Back in service', date: TODAY + 34 * DAY, group: 'Eider', state: 'planned' },
    { id: 'g1', label: 'Survey', date: TODAY - 24 * DAY, group: 'Grutto', state: 'done' },
    { id: 'g2', label: 'Repaint', date: TODAY + 16 * DAY, group: 'Grutto', state: 'on-track', progress: 0.3 },
  ];
}
