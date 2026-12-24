import type { LngLat } from 'optimus-ext/geo';
import type { Price } from './money';
import type { Way } from './router';

export type ServiceId = 'ride' | 'reserve' | 'package' | 'hourly';
export const SERVICES: readonly { readonly id: ServiceId; readonly name: string; readonly text: string; readonly icon: string }[] = [
  { id: 'ride', name: 'Ride', text: 'Go now', icon: 'pi pi-car' },
  { id: 'reserve', name: 'Reserve', text: 'Pick a time', icon: 'pi pi-calendar-clock' },
  { id: 'package', name: 'Package', text: 'By courier', icon: 'pi pi-box' },
  { id: 'hourly', name: 'By the hour', text: 'Keep the car', icon: 'pi pi-stopwatch' },
];

export interface Place {
  readonly id: string;
  readonly name: string;
  readonly address: string;
  readonly icon: string;
  readonly position: LngLat;
}
export interface RideStop {
  readonly id: string;
  readonly name: string;
  readonly position: LngLat | null;
}
export type CarShape = 'small' | 'long' | 'van' | 'bike';
/** A kind of car, with what it costs. */
export interface Car {
  readonly id: string;
  readonly name: string;
  readonly text: string;
  readonly more: string;
  readonly shape: CarShape;
  readonly color: string;
  /** People, or 0 for packages only. */
  readonly seats: number;
  readonly bags: number;
  /** Euros to start, for a kilometre, for a minute, for an hour, and the least it costs. */
  readonly start: number;
  readonly km: number;
  readonly minute: number;
  readonly hour: number;
  readonly least: number;
  /** Minutes until one is there. */
  readonly wait: number;
}
export interface Driver {
  readonly name: string;
  readonly car: string;
  readonly plate: string;
  readonly stars: number;
  readonly trips: number;
  readonly since: number;
  readonly speaks: string;
}
export interface Parcel {
  readonly what: string;
  readonly size: 'small' | 'medium' | 'large';
  readonly name: string;
  readonly phone: string;
  /** Hand it over in person, or leave it at the door. */
  readonly inPerson: boolean;
}
export type RideState = 'planned' | 'live' | 'done' | 'cancelled';
export interface Ride {
  readonly id: string;
  readonly service: ServiceId;
  readonly state: RideState;
  /** When it was, or will be. */
  readonly at: number;
  readonly stops: readonly { readonly id: string; readonly name: string; readonly position: LngLat }[];
  readonly way: Way;
  readonly car: string;
  readonly price: Price;
  readonly pay: string;
  readonly driver: Driver | null;
  /** The code the driver asks for. */
  readonly code: string;
  /** Who rides, when it is not you. */
  readonly who: string | null;
  readonly note: string;
  readonly hours: number;
  readonly parcel: Parcel | null;
  readonly stars: number;
  readonly tip: number;
  readonly thanks: readonly string[];
  /** Something was left in the car, and what was heard about it. */
  readonly lost: string | null;
}

const car = (id: string, name: string, text: string, more: string, look: readonly [CarShape, string], room: readonly [number, number], price: readonly [number, number, number, number, number], wait: number): Car => ({
  id, name, text, more, shape: look[0], color: look[1], seats: room[0], bags: room[1], start: price[0], km: price[1], minute: price[2], hour: price[3], least: price[4], wait,
});
export const CARS: readonly Car[] = [
  car('basic', 'Basic', 'Good price, every day', 'A clean car that is close by. The cheapest way to have one to yourself.', ['small', 'var(--p-slate-400)'], [4, 2], [2.6, 1.55, 0.32, 32, 7], 3),
  car('green', 'Electric', 'Quiet, without fumes', 'Only electric cars. Costs a little more than Basic.', ['small', 'var(--p-emerald-500)'], [4, 2], [2.9, 1.7, 0.34, 35, 8], 5),
  car('comfort', 'Comfort', 'Newer, more leg room', 'Cars of at most three years old, and drivers with 4.8 stars or more.', ['long', 'var(--p-slate-700)'], [4, 3], [3.9, 2.1, 0.44, 45, 11], 6),
  car('large', 'Large', 'For a group or a sofa', 'Six seats, or fold them down for something big.', ['van', 'var(--p-sky-600)'], [6, 5], [5, 2.7, 0.52, 54, 14], 8),
  car('pets', 'With pets', 'Your dog comes along', 'The driver knows that an animal comes with you. Bring a blanket.', ['small', 'var(--p-amber-500)'], [4, 1], [4.1, 1.7, 0.34, 36, 10], 7),
  car('ramp', 'With ramp', 'Room for a wheelchair', 'A van with a ramp and belts for one wheelchair, and a seat beside it. The driver helps you in.', ['van', 'var(--p-violet-500)'], [3, 2], [2.6, 1.55, 0.32, 38, 7], 11),
];
export const COURIERS: readonly Car[] = [
  car('courier', 'By bike', 'Up to 8 kg, fits in a bag', 'Quickest in the centre. Not for things that must stay flat.', ['bike', 'var(--p-orange-500)'], [0, 1], [3.2, 1.1, 0.12, 0, 5], 4),
  car('boot', 'By car', 'Up to 30 kg, fits in a boot', 'For boxes and things that must stay flat or dry.', ['small', 'var(--p-slate-500)'], [0, 4], [3.9, 1.6, 0.3, 0, 8], 6),
];
export const carOf = (id: string): Car => [...CARS, ...COURIERS].find((own) => own.id === id) ?? CARS[0];

const driver = (name: string, look: string, plate: string, stars: number, trips: number, since: number, speaks: string): Driver => ({ name, car: look, plate, stars, trips, since, speaks });
export const DRIVERS: readonly Driver[] = [
  driver('Samira Haddad', 'White hatchback', 'K-482-ZV', 4.9, 3120, 2021, 'Dutch, English, Arabic'),
  driver('Joost van Dam', 'Grey estate', 'T-907-HB', 4.8, 1460, 2023, 'Dutch, English'),
  driver('Adwoa Mensah', 'Dark blue saloon', 'R-155-NX', 5, 5230, 2018, 'English, Dutch, Twi'),
  driver('Milan Kovač', 'Black estate', 'L-618-DP', 4.7, 860, 2024, 'English, German'),
  driver('Fatma Yıldız', 'Silver hatchback', 'S-240-FJ', 4.9, 2040, 2020, 'Dutch, Turkish'),
];

const place = (id: string, name: string, address: string, icon: string, lng: number, lat: number): Place => ({ id, name, address, icon: `pi pi-${icon}`, position: [lng, lat] });
export const HERE = place('here', 'Prinsengracht 263', 'Where you are now', 'bullseye', 4.8841, 52.3752);
export const HOME = place('home', 'Home', 'Bilderdijkstraat 61', 'home', 4.8733, 52.3692);
export const WORK = place('work', 'Work', 'Nieuwe Herengracht 20', 'briefcase', 4.9053, 52.3672);
export const PLACES: readonly Place[] = [
  place('central', 'Central Station', 'Stationsplein 9', 'forward', 4.8996, 52.3782),
  place('museum', 'Museumplein', 'Museumplein 6', 'building-columns', 4.8811, 52.3578),
  place('leidse', 'Leidseplein', 'Leidseplein 12', 'map-marker', 4.8829, 52.3641),
  place('spui', 'Spui', 'Spui 21', 'map-marker', 4.8893, 52.3688),
  place('dam', 'Dam Square', 'Dam 1', 'map-marker', 4.8932, 52.3731),
  place('vondel', 'Vondelpark, east gate', 'Stadhouderskade 1', 'sun', 4.8794, 52.3621),
  place('weesper', 'Weesperplein', 'Sarphatistraat 47', 'map-marker', 4.9075, 52.3614),
  place('east', 'East Hospital', 'Oosterpark 9', 'heart', 4.9163, 52.3585),
  place('opera', 'The Opera', 'Amstel 3', 'ticket', 4.9012, 52.3674),
  place('market', 'Albert Cuyp market', 'Albert Cuypstraat 120', 'shopping-bag', 4.8928, 52.3558),
  place('ship', 'Maritime Museum', 'Kattenburgerplein 1', 'building-columns', 4.9147, 52.3716),
  place('west', 'Westerpark', 'Haarlemmerweg 8', 'sun', 4.8776, 52.3862),
  place('library', 'City library', 'Oosterdokskade 143', 'graduation-cap', 4.9081, 52.3759),
  place('hotel', 'Hotel Drie Grachten', 'Reguliersgracht 40', 'moon', 4.8958, 52.3641),
  place('gym', 'Climbing hall West', 'Jan Evertsenstraat 88', 'trophy', 4.8571, 52.3703),
  place('cinema', 'Cinema De Uitkijk', 'Prinsengracht 452', 'video', 4.8845, 52.3645),
];

export const CONTACTS: readonly { readonly name: string; readonly phone: string }[] = [
  { name: 'Bram Peters', phone: '06 5550 1834' },
  { name: 'Noor Jansen', phone: '06 5550 2297' },
  { name: 'Grandma Els', phone: '020 555 0146' },
];
export const REASONS = ['The driver takes too long', 'I found another way', 'Wrong pick-up or destination', 'The driver asked me to', 'My plans changed'];
export const THANKS = ['Drives safely', 'Good company', 'Clean car', 'Knows the way', 'Helped with my bags', 'Nice music'];
export const COMPLAINTS = ['Drove too fast', 'Took a detour', 'Was late', 'Car was not clean', 'Was not friendly'];
export const HELP: readonly { readonly id: string; readonly title: string; readonly text: string }[] = [
  { id: 'price', title: 'The price is not right', text: 'We compare the way you went with the way that was planned. You hear from us within a day.' },
  { id: 'route', title: 'The driver took another way', text: 'If it was longer without a reason, you get the difference back.' },
  { id: 'driver', title: 'Something about the driver', text: 'Tell us what happened. The driver does not see who said it.' },
  { id: 'else', title: 'Something else', text: 'Tell us in your own words.' },
];
