import { DAY, HOUR, MINUTE, clamp, hump, rise, rough, seedOf } from './noise';

/**
 * What happened at Row Seven, a shop that sells tickets for events: the sale of a big concert, a new version of
 * the payments in the middle of it, and an hour in which people could not pay. Every number and every line of the
 * log follows from this, so they all tell the same.
 */
export const OPENED = Math.floor(Date.now() / (5 * MINUTE)) * 5 * MINUTE;
export const SALE = OPENED - 190 * MINUTE;
export const BROKEN = { deploy: OPENED - 125 * MINUTE, from: OPENED - 120 * MINUTE, back: OPENED - 80 * MINUTE, to: OPENED - 76 * MINUTE } as const;
/** A slow search, three days ago. */
export const SLOW = { from: OPENED - 3 * DAY - 2 * HOUR, to: OPENED - 3 * DAY - 70 * MINUTE } as const;
/** The big sale, and smaller ones before it. */
const SALES: readonly (readonly [at: number, size: number, lasts: number])[] = [
  [SALE, 4.6, 100 * MINUTE],
  [SALE - 2 * DAY + 3 * HOUR, 1.3, 50 * MINUTE],
  [SALE - 5 * DAY, 2.1, 70 * MINUTE],
  [SALE - 9 * DAY + 2 * HOUR, 1.6, 60 * MINUTE],
  [SALE - 13 * DAY, 2.4, 70 * MINUTE],
];

export const SERVICES = ['web', 'search', 'queue', 'seats', 'orders', 'payments', 'tickets', 'mail'] as const;
export type Service = (typeof SERVICES)[number];
export const EVENTS = ['Night Ferries', 'Swan Lake', 'Comedy night', 'Harbour Jazz', 'Cup final'] as const;
/** What runs where. */
export const MACHINES: Readonly<Record<string, readonly Service[]>> = {
  'web-1': ['web'], 'web-2': ['web'], 'web-3': ['web'],
  'api-1': ['search', 'queue'], 'api-2': ['seats', 'orders'], 'api-3': ['payments', 'orders'], 'api-4': ['tickets', 'mail'],
  'db-1': [], 'db-2': [], 'cache-1': [],
};
export const MACHINE_NAMES = Object.keys(MACHINES);
export const machinesOf = (service: Service): readonly string[] => MACHINE_NAMES.filter((name) => MACHINES[name].includes(service));

const zone = new Date(OPENED).getTimezoneOffset() * MINUTE;
/** How busy an ordinary moment is: quiet at four in the morning, busy at noon and in the evening, busiest on Friday. */
function rhythm(at: number): number {
  const local = at - zone;
  const hour = (local % DAY) / HOUR;
  const bell = (middle: number, width: number): number => Math.exp(-(((((hour - middle + 36) % 24) - 12) / width) ** 2));
  const day = Math.floor(local / DAY + 4) % 7;
  return (0.16 + 0.55 * bell(12.5, 3.4) + 0.84 * bell(20, 2.9)) * [0.92, 0.8, 0.82, 0.9, 1.04, 1.22, 1.12][day];
}
/** How many more people there are because a sale opened. */
export const rush = (at: number): number => SALES.reduce((sum, [from, size, lasts]) => (at < from - 20 * MINUTE || at > from + 9 * lasts ? sum : sum + size * (0.35 * rise(at, from - 18 * MINUTE, from) + 0.65 * rise(at, from - MINUTE, from + 3 * MINUTE)) * Math.exp(-Math.max(0, at - from) / lasts)), 0);
/** How much of the payments is broken, 0 to 1. */
export const broken = (at: number): number => hump(at, BROKEN.from, BROKEN.back, 7 * MINUTE, 4 * MINUTE);
/** Those who could not pay come back once it works. */
const catchUp = (at: number): number => hump(at, BROKEN.back + 2 * MINUTE, BROKEN.to + 8 * MINUTE, 5 * MINUTE, 22 * MINUTE);
export const slowSearch = (at: number): number => hump(at, SLOW.from, SLOW.to, 9 * MINUTE, 12 * MINUTE);
/** Everybody in the shop, 1 for an ordinary busy moment. */
export const crowd = (at: number): number => rhythm(at) + rush(at);

const VISITS: Readonly<Record<Service, number>> = { web: 210, search: 74, queue: 46, seats: 61, orders: 21, payments: 15, tickets: 9, mail: 7 };
/** Requests a second. */
export function visits(service: Service, at: number, step: number): number {
  const down = broken(at);
  const less = { web: 0.08, search: 0.1, queue: -0.45, seats: 0.2, orders: 0.12, payments: -0.35, tickets: 0.68, mail: 0.62 }[service];
  const more = { web: 0.1, search: 0, queue: 0.1, seats: 0.25, orders: 0.45, payments: 0.5, tickets: 0.6, mail: 0.6 }[service];
  const size = crowd(at) * (1 - less * down) * (1 + more * catchUp(at));
  return Math.max(0.05, VISITS[service] * size * (1 + 0.2 * rough(seedOf(service), at, step)));
}
/** The share of requests that fail. */
export function failing(service: Service, at: number, step: number): number {
  const usual = { web: 0.0012, search: 0.002, queue: 0.0008, seats: 0.0025, orders: 0.004, payments: 0.007, tickets: 0.002, mail: 0.009 }[service];
  const worse = { web: 0.012, search: 0, queue: 0.004, seats: 0.03, orders: 0.21, payments: 0.38, tickets: 0.01, mail: 0 }[service];
  const wobble = 1 + 0.7 * rough(seedOf(`${service} fails`), at, step);
  return clamp(usual * wobble * (1 + 0.5 * rush(at) / 4) + worse * broken(at) * (1 + 0.25 * rough(seedOf(`${service} breaks`), at, step)) + (service === 'search' ? 0.03 * slowSearch(at) : 0), 0, 0.97);
}
/** How long half of the requests take at most, in seconds. */
export function typical(service: Service, at: number, step: number): number {
  const usual = { web: 0.085, search: 0.12, queue: 0.018, seats: 0.055, orders: 0.16, payments: 0.31, tickets: 0.24, mail: 0.09 }[service];
  const worse = { web: 0.6, search: 0.05, queue: 0.4, seats: 0.9, orders: 7, payments: 9.5, tickets: 0.1, mail: 0 }[service];
  return usual * (1 + 0.09 * rush(at) + worse * broken(at) + (service === 'search' ? 6 * slowSearch(at) : 0)) * (1 + 0.16 * rough(seedOf(`${service} takes`), at, step));
}
/** How far the slow ones are from the usual: more of them while something is wrong. */
export const spreadOf = (service: Service, at: number): number => 0.62 + 0.35 * broken(at) * (service === 'payments' || service === 'orders' ? 1 : 0.3) + (service === 'search' ? 0.3 * slowSearch(at) : 0);

const EVENT_SALES: readonly number[] = [0.95, 0.13, 0.08, 0.07, 0.11];
/** Tickets a second for an event. The big sale is all for the first one, which cannot be bought before it. */
export function sold(event: number, at: number, step: number): number {
  const works = (1 - 0.74 * broken(at)) * (1 + 0.8 * catchUp(at));
  const own = event === 0 ? (at >= SALE ? 0.1 * rhythm(at) + rush(at) * rise(at, SALE, SALE + 4 * MINUTE) : 0) : rhythm(at) + 0.25 * rush(at);
  return Math.max(0, EVENT_SALES[event] * own * works * (1 + 0.32 * rough(seedOf(EVENTS[event]), at, step)));
}
export const PRICES: readonly number[] = [74.5, 58, 24.5, 32, 41];
/** Seats that are left now, and that there were. */
const SEATS: readonly (readonly [now: number, all: number])[] = [[9412, 40_000], [381, 9600], [122, 4200], [1450, 6000], [5230, 18_000]];
const PART = 5 * MINUTE;
const gone: (readonly number[])[] = [];
/** What was sold since a moment, counted back from now in steps of five minutes, for two weeks. */
function backwards(event: number): readonly number[] {
  const all = [0];
  for (let step = 0; step < (15 * DAY) / PART; step++) all.push(all[step] + sold(event, OPENED - (step + 0.5) * PART, PART) * (PART / 1000));
  return all;
}
/** Seats that can still be sold: those of now, and what was sold since the moment you look at. */
export function seatsLeft(event: number, at: number): number {
  gone[event] ??= backwards(event);
  const [now, all] = SEATS[event];
  if (at >= OPENED) return Math.max(0, now - (sold(event, OPENED, PART) * (at - OPENED)) / 1000);
  const place = Math.min(gone[event].length - 2, (OPENED - at) / PART);
  const before = Math.floor(place);
  return Math.round(Math.min(all, now + gone[event][before] + (gone[event][before + 1] - gone[event][before]) * (place - before)));
}

/** People in the waiting room. It opens for a sale, and fills up when nobody can pay. */
export function waiting(at: number, step: number): number {
  const sale = Math.max(0, rush(at) - 0.55);
  return Math.max(0, (sale * 2300 + broken(at) * 5200) * (1 + 0.12 * rough(seedOf('waiting'), at, step)));
}
/** Connections in use, of the 200 there are. The new version of the payments never gave them back. */
export function connections(machine: string, at: number, step: number): number {
  const leak = rise(at, BROKEN.deploy, BROKEN.from + 6 * MINUTE) * (1 - rise(at, BROKEN.back, BROKEN.to));
  const usual = machine === 'db-1' ? 34 + 17 * crowd(at) : 16 + 7 * crowd(at);
  return clamp(usual * (1 + 0.16 * rough(seedOf(`${machine} connections`), at, step)) + (machine === 'db-1' ? 150 * leak : 18 * leak), 2, 200);
}
/** How hard a machine works, in per cent. */
export function busy(machine: string, at: number, step: number): number {
  const [base, share, hurt] = machine.startsWith('web') ? [9, 11.5, 2] : machine.startsWith('api') ? [8, 10, machine === 'api-3' ? 26 : 4] : machine === 'db-1' ? [14, 12, 19] : machine === 'db-2' ? [8, 6, 4] : [6, 5, 2];
  const lean = 1 + (seedOf(machine) % 17) / 100;
  return clamp((base + share * crowd(at) * lean + hurt * broken(at)) * (1 + 0.24 * rough(seedOf(`${machine} busy`), at, step)), 1, 99.4);
}
const GIGABYTE = 1_073_741_824;
export const memoryOf = (machine: string): number => (machine.startsWith('db') ? 64 : machine.startsWith('cache') ? 32 : 16) * GIGABYTE;
export function memoryUsed(machine: string, at: number, step: number): number {
  const leak = machine === 'api-3' ? 0.27 * rise(at, BROKEN.deploy, BROKEN.back) * (1 - rise(at, BROKEN.back, BROKEN.back + 3 * MINUTE)) : 0;
  const base = machine.startsWith('db') ? 0.71 : machine.startsWith('cache') ? 0.64 : 0.41;
  return memoryOf(machine) * clamp(base + 0.035 * crowd(at) + leak + 0.045 * rough(seedOf(`${machine} memory`), at, step), 0.05, 0.985);
}
/** Disks fill up slowly. The one of `db-2` is nearly full. */
export function diskUsed(machine: string, at: number, step: number): number {
  const [now, week] = machine === 'db-2' ? [91.6, 6.4] : machine === 'db-1' ? [68, 3.1] : [28 + (seedOf(machine) % 23), 1.2];
  return clamp(now + (week * (at - OPENED)) / (7 * DAY) + 0.25 * rough(seedOf(`${machine} disk`), at, step), 1, 99.9);
}
/** Seconds that the second database is behind the first. */
export const behind = (at: number, step: number): number => Math.max(0.02, 0.35 * (1 + 0.8 * rough(seedOf('behind'), at, step)) + 0.5 * rush(at) + 6 * broken(at));
/** Mails that still have to go out: more than usual since the sale opened. */
export const unsent = (at: number, step: number): number => Math.max(0, (40 * rhythm(at) + 380 * rise(at, SALE, SALE + 40 * MINUTE) * Math.min(1.6, 0.5 + rush(at)) + 260 * catchUp(at)) * (1 + 0.2 * rough(seedOf('unsent'), at, step)));
/** 2 works, 1 is slow, 0 is down. */
export function health(service: Service, at: number): number {
  if (service === 'payments') return at > BROKEN.from + 3 * MINUTE && at < BROKEN.to ? (at < BROKEN.from + 8 * MINUTE || at > BROKEN.back ? 1 : 0) : 2;
  if (service === 'orders') return at > BROKEN.from + 6 * MINUTE && at < BROKEN.to + 3 * MINUTE ? 1 : 2;
  if (service === 'search') return slowSearch(at) > 0.4 ? 1 : 2;
  if (service === 'mail') return at > SALE + 25 * MINUTE ? 1 : 2;
  if (service === 'queue') return at > BROKEN.from + 14 * MINUTE && at < BROKEN.back ? 1 : 2;
  return 2;
}
