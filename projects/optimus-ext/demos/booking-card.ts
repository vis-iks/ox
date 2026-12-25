import { Component } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { type BookingCardData, OxBookingCard, OxBookingCardIcon } from 'optimus-ext/booking-card';

const FLIGHT: BookingCardData = {
  kind: 'plane',
  title: 'Flight SK 861',
  by: 'Skylark Air, 2 people',
  from: { at: '2026-05-02T12:05', code: 'AMS', place: 'Amsterdam', detail: 'Gate E9' },
  to: { at: '2026-05-03T08:45', code: 'HND', place: 'Tokyo Haneda', detail: 'Terminal 3' },
  duration: '13 h 40 min',
  state: 'booked',
  code: 'K7QF2M',
  facts: [{ label: 'Seats', value: '21A and 21C' }, { label: 'Bags', value: '2 of 23 kg' }],
  price: '€1,624',
  files: [{ name: 'boarding-passes.pdf', href: '#boarding-passes' }],
};
const HOTEL: BookingCardData = {
  kind: 'hotel',
  title: 'Hotel Kawabata',
  by: 'A double room with breakfast',
  from: { at: '2026-05-03T15:00', detail: 'Reception until 23:00' },
  to: { at: '2026-05-07T11:00' },
  duration: '4 nights',
  state: 'booked',
  code: '4471-902',
  price: '€640',
};
const TABLE: BookingCardData = {
  kind: 'table',
  title: 'Soba Minamoto',
  by: '4 people',
  from: { at: '2026-05-04T19:30', place: 'Asakusa 2-12', detail: 'Ask for the room upstairs' },
  state: 'held',
  notice: 'Confirm before May 1, or the table goes to somebody else',
};

/**
 * Basic
 * A flight by its times, a hotel by its days, and a table at one moment that still has to be confirmed.
 */
@Component({
  selector: 'ox-demo-booking-card-basic',
  imports: [OxBookingCard],
  styles: `:host { display: grid; gap: 1rem; max-width: 34rem; }`,
  template: `@for (booking of bookings; track booking.title) { <ox-booking-card [booking]="booking" /> }`,
})
export class BookingCardBasicDemo {
  readonly bookings = [FLIGHT, HOTEL, TABLE];
}

/**
 * Your own parts
 * `oxBookingCardIcon` puts a logo in the head, `oxBookingCardActions` your buttons, and what is inside comes below.
 */
@Component({
  selector: 'ox-demo-booking-card-template',
  imports: [Button, OxBookingCard, OxBookingCardIcon],
  styles: `:host { display: block; max-width: 34rem; } b { color: var(--p-primary-color); } p { margin: 0; padding: 0 1rem 1rem; color: var(--p-text-muted-color); }`,
  template: `
    <ox-booking-card [booking]="train" openable showBooked>
      <ng-template oxBookingCardIcon><b>nl</b></ng-template>
      <p-button oxBookingCardActions size="small" severity="secondary" [text]="true" icon="pi pi-ellipsis-v" ariaLabel="More" />
      <p>The bicycles are in carriage 4.</p>
    </ox-booking-card>
  `,
})
export class BookingCardTemplateDemo {
  readonly train: BookingCardData = {
    kind: 'train',
    title: 'Night train to Vienna',
    by: 'Night Line 421',
    from: { at: '2026-07-10T20:41', place: 'Utrecht Centraal', detail: 'Platform 7' },
    to: { at: '2026-07-11T09:19', place: 'Wien Hbf' },
    duration: '12 h 38 min',
    state: 'booked',
    code: 'NL-88-2210',
  };
}
