import { DestroyRef, Injectable, type WritableSignal, computed, inject, signal } from '@angular/core';
import type { SnackbarMessage } from 'optimus-ext/snackbar';
import { NOTICES } from './data';
import { PEOPLE, VIEWERS } from './data-people';
import type { CityId, Notice, Person, TripPage, Whereabouts } from './model';
import { clock, isoDay, minutesOf } from './words';

/** The form for a trip: a new one, for a guide or a city perhaps, or the settings of one there is. */
export interface TripForm {
  readonly id?: string;
  readonly city?: CityId;
  readonly guide?: string;
}
/** The form for a booking; with an `id` it changes one. */
export interface BookingForm {
  readonly id?: string;
  readonly kind?: string;
  readonly from?: string;
  readonly to?: string;
}
/** The form for a cost; with an `id` it changes one. */
export interface CostForm {
  readonly id?: string;
  readonly booking?: string;
}
/** The form for a payment between two. */
export interface PayForm {
  readonly from: string;
  readonly to: string;
  readonly amount: number;
}
/** The form for a place that is not known yet, and where it goes in the plan. */
export interface PlaceForm {
  readonly name: string;
  readonly where: string;
  readonly at?: readonly [number, number];
}

/** The way back to how these are now. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function keep(...all: readonly WritableSignal<any>[]): () => void {
  const were = all.map((own) => own());
  return () => all.forEach((own, at) => own.set(were[at]));
}

/** Everything around the trips: who looks, where they are, what time it is, and what the page says. Your router and sign-in go here. */
@Injectable()
export class Desk {
  readonly viewer = signal<string>(VIEWERS[0].id);
  readonly me = computed(() => this.person(this.viewer()));
  /** The people you travel with; somebody you invite comes to it. */
  readonly people = signal<readonly Person[]>(PEOPLE);
  readonly place = signal<Whereabouts>({ page: 'trip', trip: 'japan', tab: 'plan' });
  readonly tab = computed<TripPage>(() => this.place().tab ?? 'plan');

  /** What time it is. The page looks at the clock twice a minute. */
  readonly now = signal(new Date());
  readonly today = computed(() => isoDay(this.now()));
  readonly minute = computed(() => minutesOf(clock(this.now())));

  /** What the maps are drawn on. `null` is a plain ground. */
  readonly basemap = signal<string | null>('https://tiles.openfreemap.org/styles/liberty');

  // The forms that are open.
  readonly trip = signal<TripForm | null>(null);
  readonly booking = signal<BookingForm | null>(null);
  readonly cost = signal<CostForm | null>(null);
  readonly pay = signal<PayForm | null>(null);
  readonly newPlace = signal<PlaceForm | null>(null);
  /** The trip whose people, link or copy is on the screen. */
  readonly sharing = signal<string | null>(null);
  readonly copying = signal<string | null>(null);
  readonly searching = signal(false);

  private readonly notices = signal<readonly Notice[]>(NOTICES);
  readonly news = computed(() => this.notices().filter(({ to }) => to === this.viewer()));
  readonly unread = computed(() => this.news().filter(({ read }) => !read).length);
  readonly message = signal<SnackbarMessage | null>(null);
  private readonly made = signal(0);

  constructor() {
    const ticking = setInterval(() => this.now.set(new Date()), 30_000);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(ticking);
    });
  }

  person(id: string | null | undefined): Person {
    return this.people().find((own) => own.id === id) ?? { id: id ?? '', name: 'Somebody', email: '', phone: '' };
  }
  home(): void {
    this.place.set({ page: 'home' });
  }
  open(trip: string, tab: TripPage = 'plan'): void {
    this.place.set({ page: 'trip', trip, tab });
  }
  /** Looks through somebody else's eyes. */
  become(viewer: string): void {
    this.viewer.set(viewer);
    this.message.set(null);
  }
  /** An id that nothing has yet. */
  id(kind: string): string {
    return `${kind}-new-${this.next()}`;
  }

  /** The line at the bottom: what just happened, and what you can do about it. */
  say(text: string, action?: SnackbarMessage['action']): void {
    this.message.set({ text, action });
  }
  undoable(text: string, run: () => void): void {
    this.say(text, { label: 'Undo', run });
  }
  read(ids?: readonly string[], read = true): void {
    this.notices.update((all) => all.map((own) => (own.to === this.viewer() && (!ids || ids.includes(own.id)) ? { ...own, read } : own)));
  }
  /** Tells the others; they see it when you look through their eyes. */
  tell(to: readonly string[], icon: string, title: string, body: string, place: Whereabouts): void {
    const others = [...new Set(to)].filter((id) => id !== this.viewer());
    this.notices.update((all) => [...others.map((id) => ({ id: `notice-${this.next()}`, to: id, by: this.viewer(), title, body, icon: `pi pi-${icon}`, place, at: new Date().toISOString(), read: false })), ...all]);
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
