import { Component, signal } from '@angular/core';
import { type JourneyCardData, OxJourneyCard } from 'optimus-ext/journey-card';

const DIRECT: JourneyCardData = {
  departure: { planned: '08:12', delay: 0 },
  arrival: { planned: '08:49', delay: 0 },
  durationMin: 37,
  transfers: 0,
  legs: [{ mode: 'train', line: 'Intercity' }],
  platform: '13',
  plannedPlatform: '13',
  crowding: 2,
  fare: '€ 11.20',
};
const WITH_CHANGE: JourneyCardData = {
  departure: { planned: '08:18', delay: 4 },
  arrival: { planned: '09:21', delay: 2 },
  durationMin: 63,
  transfers: 1,
  legs: [{ mode: 'metro', line: 'E', color: '#003a78' }, { mode: 'walk', line: '4 min' }, { mode: 'train', line: 'Sprinter' }],
  platform: 'D',
  plannedPlatform: 'C',
  crowding: 1,
  fare: '€ 10.40',
};
const CANCELLED: JourneyCardData = {
  departure: { planned: '08:27' },
  arrival: { planned: '09:04' },
  durationMin: 37,
  transfers: 0,
  legs: [{ mode: 'train', line: 'Intercity', cancelled: true }],
  cancelled: true,
};
const WITH_BUS: JourneyCardData = {
  departure: { planned: '08:33', delay: 0 },
  arrival: { planned: '09:31', delay: 0 },
  durationMin: 58,
  transfers: 1,
  legs: [{ mode: 'bus', line: '44' }, { mode: 'train', line: 'Intercity' }],
  crowding: 3,
  fare: '€ 12.10',
  notice: 'Works near Gouda, 10 minutes longer',
};

/**
 * Basic
 * Cards to choose from: on time, late from another platform, cancelled, and with something to know first.
 */
@Component({
  selector: 'ox-demo-journey-card-basic',
  imports: [OxJourneyCard],
  styles: `:host { display: grid; gap: 0.5rem; max-width: 28rem; }`,
  template: `
    @for (journey of journeys; track $index) {
      <ox-journey-card [journey]="journey" selectable [selected]="chosen() === $index" (onSelect)="chosen.set($index)" />
    }
  `,
})
export class JourneyCardBasicDemo {
  readonly journeys = [DIRECT, WITH_CHANGE, CANCELLED, WITH_BUS];
  readonly chosen = signal(1);
}

/**
 * On its own
 * Without `selectable` or `href` it is a summary, with your own content below it.
 */
@Component({
  selector: 'ox-demo-journey-card-own',
  imports: [OxJourneyCard],
  styles: `:host { display: block; max-width: 28rem; }`,
  template: `<ox-journey-card [journey]="journey"><span>Seats 21 and 22 in carriage 4</span></ox-journey-card>`,
})
export class JourneyCardOwnDemo {
  readonly journey = DIRECT;
}
