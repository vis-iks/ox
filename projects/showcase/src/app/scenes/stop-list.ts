import { Component } from '@angular/core';
import { OxStopList } from 'optimus-ext/stop-list';

@Component({
  selector: 'sc-scene-stop-list',
  imports: [OxStopList],
  template: `
    <ox-stop-list [stops]="stops">
      <ng-template #stop let-stop>
        <span class="stop"><strong>{{ stop.place }}</strong><time>{{ stop.time }}</time></span>
      </ng-template>
    </ox-stop-list>
  `,
  styles: `
    .stop { display: flex; justify-content: space-between; gap: 1rem; padding: 0.375rem 0; }
    strong { font-weight: 600; }
    time { color: var(--p-text-muted-color); font-variant-numeric: tabular-nums; }
  `,
})
export class StopListScene {
  readonly stops = [
    { place: 'Harlingen', time: '09:15' },
    { place: 'Vlieland', time: '10:45' },
    { place: 'Terschelling', time: '11:30' },
  ];
}
