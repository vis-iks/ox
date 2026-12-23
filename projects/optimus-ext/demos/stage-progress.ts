import { Component, signal } from '@angular/core';
import { OxStageContent, OxStageMarker, OxStageProgress, type Stage } from 'optimus-ext/stage-progress';

const STAGES: readonly Stage[] = [
  { id: 'build', label: 'Build', status: 'succeeded', durationMs: 84_000 },
  { id: 'canary', label: 'Canary', status: 'succeeded', durationMs: 310_000, detail: '5 % of traffic' },
  { id: 'rollout', label: 'Rollout', status: 'running', attempt: 2, maxAttempts: 3, detail: '25 % of traffic' },
  { id: 'verify', label: 'Verify', status: 'pending' },
];

/**
 * Basic
 * One row: each stage with its status, duration and retries.
 */
@Component({
  selector: 'ox-demo-stage-progress-basic',
  imports: [OxStageProgress],
  template: `<ox-stage-progress [stages]="stages" />`,
})
export class StageProgressBasicDemo {
  readonly stages = STAGES;
}

/**
 * Expanded and selectable
 * A vertical list with each stage's detail. With `selectable` a stage is a button that sets `selectedId`.
 */
@Component({
  selector: 'ox-demo-stage-progress-selectable',
  imports: [OxStageProgress],
  template: `<ox-stage-progress [stages]="stages" mode="expanded" selectable [(selectedId)]="selected" />`,
})
export class StageProgressSelectableDemo {
  readonly stages = STAGES;
  readonly selected = signal<string | null>('rollout');
}

/**
 * Template
 * `oxStageMarker` draws what is in the dot and `oxStageContent` what is beside it, with the words already resolved.
 */
@Component({
  selector: 'ox-demo-stage-progress-template',
  imports: [OxStageProgress, OxStageContent, OxStageMarker],
  template: `
    <ox-stage-progress [stages]="stages">
      <ng-template oxStageMarker let-view>{{ view.index + 1 }}</ng-template>
      <ng-template oxStageContent let-view><span style="font-weight: 500">{{ view.stage.label }}</span><small>{{ view.status }}</small></ng-template>
    </ox-stage-progress>
  `,
})
export class StageProgressTemplateDemo {
  readonly stages = STAGES;
}
