import { Component, signal } from '@angular/core';
import { type Departure, OxDeparturesBoard, OxDeparturesBoardNote } from 'optimus-ext/departures-board';

const DEPARTURES: readonly Departure[] = [
  { id: '1', time: { planned: '08:12', delay: 0 }, mode: 'train', line: 'Intercity', destination: 'Leeuwarden', note: 'via Amersfoort Centraal', platform: '13', plannedPlatform: '13', crowding: 2 },
  { id: '2', time: { planned: '08:15', delay: 5 }, mode: 'train', line: 'Sprinter', destination: 'Den Haag Centraal', platform: '4', plannedPlatform: '4', crowding: 1 },
  { id: '3', time: { planned: '08:18', delay: 0 }, mode: 'metro', line: 'E', color: '#003a78', destination: 'Slinge', platform: 'C', plannedPlatform: 'D' },
  { id: '4', time: { planned: '08:20' }, mode: 'train', line: 'Intercity direct', destination: 'Amsterdam Centraal', note: 'Signal failure near Hoofddorp', platform: '9', plannedPlatform: '9', cancelled: true },
  { id: '5', time: { planned: '08:21', delay: 1 }, mode: 'bus', line: '44', destination: 'Zuidplein', platform: 'K', plannedPlatform: 'K', crowding: 3 },
  { id: '6', time: { planned: '08:24', delay: 0 }, mode: 'tram', line: '7', destination: 'Willemsplein' },
];

/**
 * Basic
 * On time, late, from another platform and cancelled.
 */
@Component({
  selector: 'ox-demo-departures-board-basic',
  imports: [OxDeparturesBoard],
  template: `<ox-departures-board [departures]="departures" ariaLabel="Departures from Rotterdam Centraal" />`,
})
export class DeparturesBoardBasicDemo {
  readonly departures = DEPARTURES;
}

/**
 * Rows to press
 * With `selectable` every row is a button, a departure with `href` a link. In a narrow place the line moves under the destination.
 */
@Component({
  selector: 'ox-demo-departures-board-selectable',
  imports: [OxDeparturesBoard],
  styles: `.pane { max-width: 24rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); overflow: hidden; }`,
  template: `
    <div class="pane"><ox-departures-board [departures]="departures" selectable (onSelect)="opened.set($event.departure.destination)" /></div>
    <p>Opened: {{ opened() ?? 'none' }}</p>
  `,
})
export class DeparturesBoardSelectableDemo {
  readonly departures = DEPARTURES;
  readonly opened = signal<string | null>(null);
}

/**
 * Own content and empty
 * The template draws what comes after the destination.
 */
@Component({
  selector: 'ox-demo-departures-board-own',
  imports: [OxDeparturesBoard, OxDeparturesBoardNote],
  template: `
    <ox-departures-board [departures]="departures">
      <ng-template oxDeparturesBoardNote let-departure>in {{ minutes[departure.id] }} min</ng-template>
    </ox-departures-board>
    <ox-departures-board [departures]="[]" />
  `,
})
export class DeparturesBoardOwnDemo {
  readonly departures = DEPARTURES.slice(0, 3);
  readonly minutes: Readonly<Record<string, number>> = { 1: 4, 2: 12, 3: 10 };
}
