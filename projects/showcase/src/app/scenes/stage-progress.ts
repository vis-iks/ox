import { Component } from '@angular/core';
import { OxStageProgress, type Stage } from 'optimus-ext/stage-progress';

@Component({
  selector: 'sc-scene-stage-progress',
  imports: [OxStageProgress],
  template: `<ox-stage-progress [stages]="stages" ariaLabel="Sailing 09:15 to Vlieland" />`,
})
export class StageProgressScene {
  readonly stages: readonly Stage[] = [
    { id: 'board', label: 'Boarding', status: 'succeeded', durationMs: 1_260_000 },
    { id: 'cast-off', label: 'Cast off', status: 'succeeded', durationMs: 240_000 },
    { id: 'cross', label: 'Crossing', status: 'running', detail: '11 of 24 miles' },
    { id: 'dock', label: 'Docking', status: 'pending' },
  ];
}
