import { CdkDropListGroup } from '@angular/cdk/drag-drop';
import { Component, signal } from '@angular/core';
import { Tag } from '@openng/optimus-ui/tag';
import { type ItineraryMove, type ItineraryStep, type ItineraryStop, OxItinerary, OxItineraryStop, applyItineraryMove } from 'optimus-ext/itinerary';

const SATURDAY: readonly ItineraryStop[] = [
  { id: 'train', title: 'Train from Utrecht', time: '09:14', until: '09:52', fixed: true, icon: 'pi pi-ticket', locked: true, detail: 'Platform 5', way: { mode: 'walk', minutes: 6, detail: '450 m' } },
  { id: 'market', title: 'Market', time: '10:00', until: '11:00', detail: 'On the square until 17:00', way: { mode: 'walk', minutes: 9, detail: '700 m' } },
  { id: 'museum', title: 'Museum Prinsenhof', time: '11:10', until: '12:40', problem: 'Opens at 11:30', way: { mode: 'bike', minutes: 7, detail: '1.8 km' } },
  { id: 'lunch', title: 'Lunch by the water', time: '12:50', fixed: true, detail: 'A table for four' },
];
const SUNDAY: readonly ItineraryStop[] = [
  { id: 'beach', title: 'Beach', time: '10:30', until: '13:00', way: { mode: 'tram', minutes: 24, detail: 'line 1' } },
  { id: 'gallery', title: 'Picture gallery', time: '13:30', until: '15:00' },
];

/**
 * Basic
 * A day in town: what is agreed stands out, the ways are between the stops, and what does not fit says so. Drag a stop by its number, or press Alt with an arrow key on it.
 */
@Component({
  selector: 'ox-demo-itinerary-basic',
  imports: [OxItinerary],
  styles: `:host { display: block; max-width: 28rem; }`,
  template: `<ox-itinerary ariaLabel="Saturday" [stops]="stops()" (onMove)="move($event)" />`,
})
export class ItineraryBasicDemo {
  readonly stops = signal(SATURDAY);

  move(move: ItineraryMove): void {
    this.stops.set(applyItineraryMove({ '': this.stops() }, move)['']);
  }
}

/**
 * Two days
 * Lists inside one `cdkDropListGroup` take each other's stops. `onLeave` does the same for the keyboard: past the last stop of a day comes the next day.
 */
@Component({
  selector: 'ox-demo-itinerary-days',
  imports: [CdkDropListGroup, OxItinerary],
  styles: `:host > div { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr)); gap: 2rem; } h4 { margin: 0 0 0.5rem; }`,
  template: `
    <div cdkDropListGroup>
      @for (day of days; track day.id) {
        <section><h4>{{ day.name }}</h4><ox-itinerary [listId]="day.id" [ariaLabel]="day.name" [color]="day.color" [stops]="lists()[day.id]" (onMove)="move($event)" (onLeave)="leave($event)" /></section>
      }
    </div>
  `,
})
export class ItineraryDaysDemo {
  readonly days = [{ id: 'saturday', name: 'Saturday', color: 'var(--p-sky-600)' }, { id: 'sunday', name: 'Sunday', color: 'var(--p-pink-600)' }];
  readonly lists = signal<Readonly<Record<string, readonly ItineraryStop[]>>>({ saturday: SATURDAY, sunday: SUNDAY });

  move(move: ItineraryMove): void {
    this.lists.set(applyItineraryMove(this.lists(), move));
  }
  leave({ id, from, past }: ItineraryStep): void {
    const to = past === 'end' ? 'sunday' : 'saturday';
    if (to !== from) this.move({ id, from, to, fromIndex: 0, toIndex: past === 'end' ? 0 : this.lists()[to].length });
  }
}

/**
 * Template
 * A round of visits, for looking only: `oxItineraryStop` draws what is beside the marker, and `state` says what is done and where they are now.
 */
@Component({
  selector: 'ox-demo-itinerary-template',
  imports: [OxItinerary, OxItineraryStop, Tag],
  styles: `:host { display: block; max-width: 26rem; } .visit { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; min-height: 1.75rem; }`,
  template: `
    <ox-itinerary ariaLabel="Visits today" [movable]="false" [stops]="visits">
      <ng-template oxItineraryStop let-stop><span class="visit">{{ stop.title }}<p-tag [severity]="stop.state === 'done' ? 'success' : 'secondary'" [value]="stop.detail" /></span></ng-template>
    </ox-itinerary>
  `,
})
export class ItineraryTemplateDemo {
  readonly visits: readonly ItineraryStop[] = [
    { id: 'a', title: 'Boiler, Lindenlaan 4', time: '08:30', state: 'done', detail: 'Repaired', way: { mode: 'car', minutes: 12 } },
    { id: 'b', title: 'Heat pump, Marktstraat 19', time: '10:00', state: 'now', detail: 'Yearly check', way: { mode: 'car', minutes: 18 } },
    { id: 'c', title: 'Radiators, Havenkade 2', time: '13:00', fixed: true, detail: 'New customer' },
  ];
}
