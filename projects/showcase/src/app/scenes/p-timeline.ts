import { Component } from '@angular/core';
import { Timeline } from '@openng/optimus-ui/timeline';

@Component({
  selector: 'sc-scene-p-timeline',
  imports: [Timeline],
  template: `
    <p-timeline [value]="events">
      <ng-template #opposite let-event><span>{{ event.time }}</span></ng-template>
      <ng-template #content let-event>{{ event.name }}</ng-template>
    </p-timeline>
  `,
  styles: `
    span { color: var(--p-text-muted-color); }
  `,
})
export class TimelineScene {
  readonly events = [{ time: '08:45', name: 'Boarding' }, { time: '09:15', name: 'Departure' }, { time: '10:20', name: 'In sight' }, { time: '10:45', name: 'Arrival' }];
}
