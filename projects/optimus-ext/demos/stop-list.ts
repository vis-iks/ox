import { Component, signal } from '@angular/core';
import { OxStopList } from 'optimus-ext/stop-list';

/**
 * Basic
 * Two stops joined by a dotted line, with a button between them that swaps the two; each stop's content is your template.
 */
@Component({
  selector: 'ox-demo-stop-list-basic',
  imports: [OxStopList],
  template: `
    <ox-stop-list [stops]="stops()" actionLabel="Swap" (onAction)="swap()">
      <ng-template #stop let-place>{{ place }}</ng-template>
    </ox-stop-list>
  `,
})
export class StopListBasicDemo {
  readonly stops = signal(['Amsterdam Centraal', 'Utrecht Centraal']);

  swap(): void {
    this.stops.update(([from, to]) => [to, from]);
  }
}

/**
 * Template
 * The `stop` template gets the stop and its `index`, `first` and `last`: here three stops, each a place with its own role.
 */
@Component({
  selector: 'ox-demo-stop-list-template',
  imports: [OxStopList],
  template: `
    <ox-stop-list [stops]="stops">
      <ng-template #stop let-place let-first="first" let-last="last">
        <strong>{{ place }}</strong> <small>{{ first ? 'Depart' : last ? 'Arrive' : 'Via' }}</small>
      </ng-template>
    </ox-stop-list>
  `,
})
export class StopListTemplateDemo {
  readonly stops = ['Amsterdam', 'Utrecht', 'Eindhoven'];
}
