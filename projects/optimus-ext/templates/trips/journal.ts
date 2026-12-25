import { Injectable, computed, inject, signal } from '@angular/core';
import { PAGES } from './data';
import { Desk } from './desk';
import type { JournalPage } from './model';
import { Trips } from './trips';

/** What you wrote and the pictures you kept, a page for each day. */
@Injectable()
export class Journal {
  private readonly desk = inject(Desk);
  private readonly trips = inject(Trips);
  readonly all = signal<readonly JournalPage[]>(PAGES);
  /** The page that is being written; one at a time. */
  readonly writing = signal<string | null>(null);

  /** A page for every day of the trip until today, written or not. */
  readonly pages = computed<readonly JournalPage[]>(() => {
    const trip = this.trips.current();
    if (!trip) return [];
    return this.trips.days().filter((day) => day <= this.desk.today()).map((day) => this.of(trip.id, day));
  });

  of(trip: string, day: string): JournalPage {
    return this.all().find((own) => own.trip === trip && own.day === day) ?? { trip, day, title: '', text: '', pictures: [], by: this.desk.viewer() };
  }
  has(page: JournalPage): boolean {
    return !!(page.title || page.text || page.pictures.length);
  }
  save(page: JournalPage): void {
    this.all.update((all) => (all.some((own) => own.trip === page.trip && own.day === page.day) ? all.map((own) => (own.trip === page.trip && own.day === page.day ? page : own)) : [...all, page]));
  }
}
