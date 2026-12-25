import type { LngLat } from 'optimus-ext/geo';
import type { OpeningException, OpeningSpan } from 'optimus-ext/opening-hours';
import type { AmountSplit } from 'optimus-ext/amount-split';
import type { BookingKind, BookingState } from 'optimus-ext/booking-card';
import type { Light, Scene } from './pictures';

/** A picture that is drawn, or the address of a photo. */
export type Picture = string | readonly [Scene, Light];

export type Currency = 'EUR' | 'JPY' | 'GBP' | 'USD';
export type CityId = 'tokyo' | 'kyoto' | 'nara' | 'osaka' | 'lisbon' | 'sintra' | 'porto' | 'douro' | 'edinburgh' | 'highlands' | 'skye' | 'glasgow' | 'newyork' | 'amsterdam';
export interface City {
  readonly id: CityId;
  readonly name: string;
  readonly country: string;
  readonly at: LngLat;
}

export type PlaceKind = 'sight' | 'museum' | 'temple' | 'castle' | 'park' | 'view' | 'walk' | 'food' | 'cafe' | 'bar' | 'market' | 'station' | 'airport' | 'hotel';
/** Somewhere you can go. */
export interface Place {
  readonly id: string;
  readonly name: string;
  readonly city: CityId;
  readonly kind: PlaceKind;
  readonly at: LngLat;
  readonly address: string;
  readonly about: string;
  /** How long people stay, in minutes. */
  readonly stay: number;
  /** When it is open; without hours it always is. */
  readonly hours?: readonly OpeningSpan[];
  readonly closed?: readonly OpeningException[];
  /** What it costs to get in, in the money of the country; 0 is free. */
  readonly ticket?: number;
  readonly picture: Picture;
  /** Added by somebody, and not from a guide. */
  readonly own?: boolean;
}

/** How you get from a stop to the next one. */
export type Means = 'walk' | 'transit' | 'bike' | 'car';
export interface Way {
  readonly means: Means;
  readonly path: readonly LngLat[];
  readonly metres: number;
  readonly minutes: number;
}

/** A place in the plan: on a day, or in a list until it has one. */
export interface Stop {
  readonly id: string;
  readonly trip: string;
  /** A day, `2026-05-02`, or the id of a list. */
  readonly where: string;
  readonly place: string | null;
  /** What was booked, and which end of it when it takes more than a day. */
  readonly booking?: string;
  readonly part?: 'from' | 'to';
  /** What you call it yourself, or a note without a place. */
  readonly title?: string;
  /** An agreed time, `14:00`; without one it comes after what is before it. */
  readonly at: string | null;
  readonly minutes: number;
  /** How to get to the next one; `null` leaves the choice to the page. */
  readonly means: Means | null;
  readonly note: string;
  readonly by: string;
  readonly votes: readonly string[];
  readonly done?: boolean;
}

export interface List {
  readonly id: string;
  readonly name: string;
}
/** What somebody may do in a trip: everything, change the plan, or only look, vote and talk. */
export type Right = 'owner' | 'edit' | 'look';
export interface Member {
  readonly person: string;
  readonly right: Right;
}
export interface Trip {
  readonly id: string;
  readonly name: string;
  readonly cities: readonly CityId[];
  readonly picture: Picture;
  /** The first and the last day; `null` for a trip that is still an idea. */
  readonly from: string | null;
  readonly to: string | null;
  readonly members: readonly Member[];
  readonly lists: readonly List[];
  readonly currency: Currency;
  /** In euros; 0 is none. */
  readonly budget: number;
  readonly note: string;
  /** What a day is called, and when it begins, by day. */
  readonly names: Readonly<Record<string, string>>;
  readonly begins: Readonly<Record<string, string>>;
  /** How you go further than a walk: with public transport, or with a car. */
  readonly means: 'transit' | 'car';
  /** Who has the link may look. */
  readonly open: boolean;
}

/** Where and when a booking begins or ends, in the time of that place. */
export interface End {
  readonly at: string;
  readonly place: string;
  readonly code?: string;
  readonly detail?: string;
}
export interface Booking {
  readonly id: string;
  readonly trip: string;
  readonly kind: BookingKind;
  readonly title: string;
  readonly by: string;
  readonly from: End;
  readonly to: End | null;
  /** In minutes, for what crosses a time zone. */
  readonly takes?: number;
  readonly state: BookingState;
  /** The last day to confirm what is on hold. */
  readonly until?: string;
  readonly code: string;
  readonly facts: readonly { readonly label: string; readonly value: string }[];
  readonly files: readonly { readonly name: string; readonly href: string }[];
  readonly note: string;
  /** Where the line on the map goes past. */
  readonly past?: readonly LngLat[];
}

export type CostKind = 'travel' | 'stay' | 'food' | 'tickets' | 'shopping' | 'other';
export interface Cost {
  readonly id: string;
  readonly trip: string;
  readonly what: string;
  readonly kind: CostKind;
  readonly amount: number;
  readonly currency: Currency;
  readonly day: string;
  /** Who paid. */
  readonly by: string;
  readonly split: AmountSplit;
  readonly booking?: string;
}
/** Money from one to the other, to settle. */
export interface Payment {
  readonly id: string;
  readonly trip: string;
  readonly from: string;
  readonly to: string;
  /** In euros. */
  readonly amount: number;
  readonly day: string;
}

/** Something to pack or to do. */
export interface Thing {
  readonly id: string;
  readonly trip: string;
  readonly list: 'pack' | 'do';
  /** Whose it is; `null` is for everybody together. */
  readonly who: string | null;
  readonly group: string;
  readonly text: string;
  readonly done: boolean;
  readonly due?: string;
}

/** What somebody said about a stop. */
export interface Remark {
  readonly id: string;
  readonly stop: string;
  readonly by: string;
  readonly at: string;
  readonly text: string;
}

export interface JournalPage {
  readonly trip: string;
  readonly day: string;
  readonly title: string;
  /** HTML from the editor. */
  readonly text: string;
  readonly pictures: readonly { readonly id: string; readonly src: Picture; readonly caption: string }[];
  readonly weather?: string;
  readonly by: string;
}

/** Ideas from somebody who knows the city. */
export interface Guide {
  readonly id: string;
  readonly title: string;
  readonly city: CityId;
  readonly by: string;
  readonly about: string;
  readonly picture: Picture;
  /** Days it takes; without them it is a list. */
  readonly parts: readonly { readonly name: string; readonly text: string; readonly places: readonly { readonly place: string; readonly why: string }[] }[];
}

export interface Person {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string;
}

export interface Notice {
  readonly id: string;
  readonly to: string;
  readonly by: string;
  readonly title: string;
  readonly body: string;
  readonly at: string;
  readonly read: boolean;
  readonly icon: string;
  readonly place: Whereabouts;
}

export type TripPage = 'plan' | 'today' | 'bookings' | 'costs' | 'lists' | 'journal' | 'paper';
/** Where the viewer is: what your router would keep. */
export interface Whereabouts {
  readonly page: 'home' | 'guides' | 'trip';
  readonly trip?: string;
  readonly tab?: TripPage;
  readonly guide?: string;
}
