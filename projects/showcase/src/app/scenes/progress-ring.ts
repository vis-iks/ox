import { Component } from '@angular/core';
import { OxProgressRing } from 'optimus-ext/progress-ring';

@Component({
  selector: 'sc-scene-progress-ring',
  imports: [OxProgressRing],
  template: `
    @for (sailing of sailings; track sailing.time) {
      <div class="sailing">
        <ox-progress-ring [value]="sailing.aboard" [max]="sailing.seats" [label]="'Boarding for ' + sailing.to" />
        <span><strong>{{ sailing.time }} {{ sailing.to }}</strong><small>{{ sailing.aboard }} of {{ sailing.seats }} aboard</small></span>
      </div>
    }
  `,
  styles: `
    :host { display: grid; gap: 0.75rem; }
    .sailing { display: flex; align-items: center; gap: 0.875rem; }
    strong, small { display: block; }
    strong { font-weight: 600; }
    small { color: var(--p-text-muted-color); font-size: 0.8125rem; }
  `,
})
export class ProgressRingScene {
  readonly sailings = [
    { time: '09:15', to: 'Vlieland', aboard: 280, seats: 280 },
    { time: '09:40', to: 'Terschelling', aboard: 412, seats: 560 },
    { time: '10:05', to: 'Ameland', aboard: 96, seats: 480 },
  ];
}
