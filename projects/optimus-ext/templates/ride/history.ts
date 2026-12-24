import { CARS, COURIERS, DRIVERS, HERE, HOME, PLACES, type Place, type Ride, WORK, carOf } from './data';
import { busyAt, priceOf } from './money';
import { findWays } from './router';

const HOUR = 3_600_000;
const TRIPS: readonly (readonly [from: string, to: string, daysAgo: number, hour: number, car: string, stars: number, tip: number])[] = [
  ['work', 'home', 1, 18, 'basic', 5, 2], ['home', 'opera', 3, 19, 'green', 5, 0], ['opera', 'home', 3, 23, 'comfort', 4, 1], ['central', 'home', 6, 22, 'basic', 5, 0],
  ['home', 'market', 9, 11, 'pets', 5, 2], ['home', 'east', 12, 9, 'basic', 4, 0], ['here', 'cinema', 16, 20, 'basic', 0, 0], ['museum', 'work', 20, 13, 'green', 5, 1],
  ['home', 'central', 27, 7, 'large', 5, 5], ['west', 'home', 34, 17, 'basic', 3, 0], ['work', 'library', 41, 14, 'courier', 5, 0], ['hotel', 'central', 55, 10, 'comfort', 5, 2],
];
const placeOf = (id: string): Place => [HERE, HOME, WORK, ...PLACES].find((own) => own.id === id)!;

/** What you did before, and one ride that is planned. */
export function history(now = Date.now()): readonly Ride[] {
  const made = TRIPS.map(([from, to, days, hour, car, stars, tip], index): Ride => {
    const at = new Date(now - days * 24 * HOUR);
    at.setHours(hour, (index * 17) % 60, 0, 0);
    const ends = [placeOf(from), placeOf(to)];
    const way = findWays(ends.map((own) => own.position), 'car', {}, 1)[0];
    const kind = carOf(car);
    const cancelled = index === 6;
    return {
      id: `past-${index}`, service: COURIERS.includes(kind) ? 'package' : 'ride', state: cancelled ? 'cancelled' : 'done', at: at.getTime(), stops: ends.map(({ id, name, position }) => ({ id, name, position })), way, car,
      price: cancelled ? { lines: [], total: 0 } : priceOf(kind, way, { busy: busyAt(at) }), pay: index % 4 === 3 ? 'Balance' : 'Card ending in 4417', driver: DRIVERS[index % DRIVERS.length], code: String(1000 + ((index * 2377) % 9000)), who: null,
      note: cancelled ? 'I found another way' : '', hours: 0, parcel: COURIERS.includes(kind) ? { what: 'Library books', size: 'small', name: 'Noor Jansen', phone: '06 5550 2297', inPerson: true } : null, stars, tip, thanks: stars === 5 ? ['Drives safely'] : [], lost: null,
    };
  });
  const morning = new Date(now + 2 * 24 * HOUR);
  morning.setHours(7, 30, 0, 0);
  const [home, central] = [placeOf('home'), placeOf('central')];
  const way = findWays([home.position, central.position], 'car', {}, 1)[0];
  return [...made, { ...made[0], id: 'planned-0', service: 'reserve', state: 'planned', at: morning.getTime(), stops: [home, central].map(({ id, name, position }) => ({ id, name, position })), way, car: 'comfort', price: priceOf(CARS[2], way, { reserved: true }), driver: null, note: 'Two suitcases', stars: 0, tip: 0, thanks: [] }];
}
