import { Component } from '@angular/core';
import { Timeline } from '@openng/optimus-ui/timeline';

@Component({
  selector: 'sc-scene-p-timeline-horizontal',
  imports: [Timeline],
  template: `
    <p-timeline [value]="['Booked', 'Paid', 'Aboard', 'Arrived']" layout="horizontal" align="top">
      <ng-template #content let-event>{{ event }}</ng-template>
    </p-timeline>
  `,
})
export class TimelineHorizontalScene {}
