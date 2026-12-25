import type { LogQuery } from './language';
import type { Line, LogLevel, Matcher } from './model';
import { MINUTE, SECOND, clamp, dice, seedOf } from './noise';
import { fits } from './reckon';
import type { Values } from './reckon';
import { BROKEN, OPENED, SALE, SERVICES, type Service, broken, failing, machinesOf, slowSearch, typical, visits } from './story';

/**
 * The log. Time is cut in slots of a second and a half; in each a service writes a line or not. Everything about
 * the line follows from its slot, so the same moment always has the same lines.
 */
export const SLOT = 1.5 * SECOND;
export const LEVELS: readonly LogLevel[] = ['error', 'warn', 'info', 'debug'];

const pick = <T>(all: readonly T[], chance: number): T => all[Math.min(all.length - 1, Math.floor(chance * all.length))];
const PATHS = ['/', '/events/night-ferries', '/events/night-ferries/seats', '/events/swan-lake', '/events/cup-final', '/basket', '/orders', '/account/tickets'];
const WORDS = ['night ferries', 'comedy', 'swan lake', 'jazz harbour', 'football', 'ballet', 'saturday', 'family'];
const euros = (chance: number): string => `€${pick(['149.00', '74.50', '298.00', '116.00', '49.00', '64.00', '82.00', '223.50'], chance)}`;
const order = (chance: number): string => `RS-${String(Math.floor(chance * 89_999) + 10_000)}`;

/** What a service writes, by level. `ms` is how long the request took. */
type Say = (chance: number, ms: string) => string;
const SAYS: Readonly<Record<Service, Readonly<Record<LogLevel, readonly Say[]>>>> = {
  web: {
    info: [(own, ms) => `GET ${pick(PATHS, own)} 200 in ${ms}`, (own, ms) => `GET ${pick(PATHS, 1 - own)} 200 in ${ms}`, (_, ms) => `POST /orders 201 in ${ms}`],
    debug: [(own) => `Page ${pick(PATHS, own)} comes from the cache`],
    warn: [(own) => `Somebody asked for a page that is not there: /events/${pick(['old-tour', 'summer-23', 'test'], own)}`, () => 'Slow answer from seats, showing the map without prices'],
    error: [(own, ms) => `POST /orders 503 in ${ms}: orders did not answer`],
  },
  search: {
    info: [(own, ms) => `“${pick(WORDS, own)}” gives ${Math.floor(own * 40) + 1} events in ${ms}`],
    debug: [(own) => `Looked in ${pick(['events', 'places', 'artists'], own)} on db-2`],
    warn: [(own) => `“${pick(WORDS, own)}” took longer than a second on db-2`],
    error: [(own) => `Search for “${pick(WORDS, own)}” stopped: db-2 took too long`],
  },
  queue: {
    info: [(own) => `Let ${Math.floor(own * 60) + 20} people in`, (own) => `Place ${Math.floor(own * 6000) + 1} in the waiting room`],
    debug: [() => 'Counted the baskets that are still open'],
    warn: [() => 'More people come in than can pay, letting in fewer'],
    error: [() => 'Lost a place in the waiting room, giving it back at the end'],
  },
  seats: {
    info: [(own) => `Holding ${Math.floor(own * 4) + 2} seats in block ${pick(['A', 'B', 'C', 'F', 'K'], own)} for 10 minutes`, (own) => `Gave ${Math.floor(own * 4) + 2} seats back, the basket ran out`],
    debug: [(own) => `Drew the map of block ${pick(['A', 'B', 'C', 'F', 'K'], own)}`],
    warn: [(own) => `Two people want seat ${pick(['A', 'B', 'C'], own)}${Math.floor(own * 40) + 1}, the first one gets it`],
    error: [() => 'Could not hold the seats: db-1 took too long'],
  },
  orders: {
    info: [(own) => `Order ${order(own)} of ${euros(own)} is placed`, (own) => `Order ${order(own)} is paid`],
    debug: [(own) => `Worked out the fee of order ${order(own)}`],
    warn: [(own) => `Order ${order(own)} waits for its payment`],
    error: [(own, ms) => `Order ${order(own)} failed: payments did not answer in ${ms}`],
  },
  payments: {
    info: [(own) => `Payment of ${euros(own)} by ${pick(['bank', 'bank', 'card', 'wallet'], own)} is paid`, (own) => `Asked the bank for ${euros(own)}`],
    debug: [(own) => `Took a connection, ${Math.floor(own * 9) + 3} of 50 in use`],
    warn: [(own) => `Card declined for ${euros(own)}: not enough money`],
    error: [(own) => `The bank did not answer for ${euros(own)}, asking again`],
  },
  tickets: {
    info: [(own) => `Made ${Math.floor(own * 4) + 2} tickets for order ${order(own)}`],
    debug: [(own) => `Drew the code of ticket ${order(own)}-1`],
    warn: [() => 'Making a ticket took longer than a second'],
    error: [(own) => `No picture for order ${order(own)}, using the plain ticket`],
  },
  mail: {
    info: [(own) => `Sent the tickets of order ${order(own)}`],
    debug: [() => 'Took the next 50 mails'],
    warn: [() => 'The mail server asks to slow down, waiting 30 s'],
    error: [(own) => `Mail for order ${order(own)} came back: no such address`],
  },
};
/** What went wrong while the payments were broken. */
const TROUBLE: Partial<Record<Service, readonly Say[]>> = {
  payments: [
    () => 'No connection to db-1 within 5 s: all 50 are in use',
    (own) => `Payment of ${euros(own)} failed: timeout waiting for a connection`,
    () => 'Could not write the payment: db-1 has too many connections',
  ],
  orders: [(own) => `Order ${order(own)} failed: payments answered 503`, (own) => `Order ${order(own)} failed: timeout after 10 s waiting for payments`],
  seats: [() => 'Could not hold the seats: timeout waiting for a connection to db-1'],
};
const line = (at: number, level: LogLevel, service: Service, machine: string, message: string): Line => ({ id: `once-${at}`, time: new Date(at).toISOString(), level, service, machine, message, trace: null });
/** Lines that were written once. */
const ONCE: readonly Line[] = [
  line(SALE - 15 * MINUTE + 20, 'info', 'queue', 'api-1', 'The waiting room is open for Night Ferries'),
  line(SALE + 410, 'info', 'orders', 'api-2', 'The sale of Night Ferries is open'),
  line(BROKEN.deploy + 1210, 'info', 'payments', 'api-3', 'payments 3.18.0 started, 50 connections to db-1'),
  line(BROKEN.from + 3 * MINUTE + 700, 'warn', 'payments', 'api-3', 'A connection is open for more than 60 s and was never given back'),
  line(OPENED - 101 * MINUTE + 90, 'error', 'payments', 'api-3', 'Out of memory, stopping'),
  line(OPENED - 96 * MINUTE + 300, 'info', 'payments', 'api-3', 'payments 3.18.0 started, 50 connections to db-1'),
  line(BROKEN.back + 640, 'info', 'payments', 'api-3', 'payments 3.17.4 started, 50 connections to db-1'),
];

/** How the lines of a service are spread over the levels at a moment. */
function shares(service: Service, at: number): Readonly<Record<LogLevel, number>> {
  const error = clamp(failing(service, at, MINUTE), 0.0005, 0.9);
  const warn = service === 'mail' && at > SALE + 25 * MINUTE ? 0.18 : 0.025 + 0.3 * (service === 'search' ? slowSearch(at) : 0) + 0.12 * broken(at);
  const rest = Math.max(0, 1 - error - warn);
  return { error, warn, info: rest * 0.86, debug: rest * 0.14 };
}
const amounts = new Map<string, { readonly often: number; readonly shares: Readonly<Record<LogLevel, number>>; readonly took: number }>();
/** The same for a whole minute: working it out for every line would take too long. */
function minuteOf(service: Service, slot: number) {
  const minute = Math.floor((slot * SLOT) / MINUTE);
  const key = `${service}${minute}`;
  if (!amounts.has(key)) {
    if (amounts.size > 20_000) amounts.clear();
    const at = (minute + 0.5) * MINUTE;
    amounts.set(key, { often: clamp(0.06 + visits(service, at, MINUTE) / 220, 0, 0.92), shares: shares(service, at), took: typical(service, at, MINUTE) });
  }
  return amounts.get(key)!;
}

/** The line that a service wrote in a slot, if it wrote one, and if it has one of these levels. */
export function lineAt(slot: number, service: Service, levels = LEVELS): Line | null {
  const seed = seedOf(service);
  const { often, shares: own, took } = minuteOf(service, slot);
  if (dice(seed, slot) > often) return null;
  let left = dice(seed + 1, slot);
  const level = LEVELS.find((one) => (left -= own[one]) < 0) ?? 'info';
  if (!levels.includes(level)) return null;
  const at = Math.floor((slot + dice(seed + 2, slot)) * SLOT);
  const trouble = level === 'error' && dice(seed + 3, slot) < broken(at) * 1.4 ? TROUBLE[service] : undefined;
  const say = pick(trouble ?? SAYS[service][level], dice(seed + 4, slot));
  const ms = Math.round(took * 1000 * (0.4 + 1.8 * dice(seed + 5, slot)));
  const machine = pick(machinesOf(service), dice(seed + 6, slot));
  const asked = level !== 'debug' && service !== 'queue';
  return { id: `${slot}-${service}`, time: new Date(at).toISOString(), level, service, machine, message: say(dice(seed + 7, slot), ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`), trace: asked ? traceId(slot, service) : null };
}

const wanted = (query: LogQuery, values: Values, own: Pick<Line, 'service' | 'level' | 'machine' | 'message'>): boolean => fits({ service: own.service, level: own.level, machine: own.machine }, query.matchers, values) && query.words.every(({ has, text }) => own.message.toLowerCase().includes(text.toLowerCase()) === has);
/** Matchers of one label only, to leave whole services out before looking at their lines. */
const only = (matchers: readonly Matcher[], label: string): readonly Matcher[] => matchers.filter((own) => own.label === label);

/** At most so many slots are looked through: a rare line in a long time is not worth a page that stands still. */
const MOST_SLOTS = 40_000;
/** The newest lines of a time that fit a query, oldest first. */
export function linesOf(query: LogQuery, from: number, to: number, most = 500, values: Values = {}): readonly Line[] {
  const services = SERVICES.filter((service) => fits({ service }, only(query.matchers, 'service'), values));
  const levels = LEVELS.filter((level) => fits({ level }, only(query.matchers, 'level'), values));
  const found: Line[] = ONCE.filter((own) => Date.parse(own.time) >= from && Date.parse(own.time) <= to && wanted(query, values, own));
  const last = Math.floor(from / SLOT);
  let looked = 0;
  for (let slot = Math.floor(to / SLOT); slot >= last && found.length < most && looked < MOST_SLOTS; slot--, looked++) {
    for (const service of services) {
      const own = lineAt(slot, service, levels);
      if (own && Date.parse(own.time) >= from && Date.parse(own.time) <= to && wanted(query, values, own)) found.push(own);
    }
  }
  return found.sort((a, b) => a.time.localeCompare(b.time)).slice(-most);
}
/** How many lines there are at each moment, by level. Worked out, not counted: that also works for a week. */
export function countLines(query: LogQuery, times: readonly number[], step: number, values: Values = {}): Readonly<Record<LogLevel, readonly number[]>> {
  const services = SERVICES.filter((service) => fits({ service }, only(query.matchers, 'service'), values) && machinesOf(service).some((machine) => fits({ machine }, only(query.matchers, 'machine'), values)));
  const levels = LEVELS.filter((level) => fits({ level }, only(query.matchers, 'level'), values));
  // Which part of what a service writes has the words in it.
  const said = (service: Service, level: LogLevel, at: number): number => {
    if (!query.words.length) return 1;
    const usual = SAYS[service][level];
    const share = (all: readonly Say[]): number => all.filter((say) => query.words.every(({ has, text }) => [0.1, 0.3, 0.5, 0.7, 0.9].some((own) => say(own, '100 ms').toLowerCase().includes(text.toLowerCase())) === has)).length / all.length;
    const worse = level === 'error' && TROUBLE[service] ? Math.min(1, broken(at) * 1.4) : 0;
    return share(usual) * (1 - worse) + (worse ? share(TROUBLE[service]!) * worse : 0);
  };
  const count = (level: LogLevel): readonly number[] => times.map((time) => {
    if (!levels.includes(level)) return 0;
    const at = time - step / 2;
    const slot = Math.floor(at / SLOT);
    return Math.round(services.reduce((sum, service) => { const { often, shares: own } = minuteOf(service, slot); return sum + often * own[level] * said(service, level, at) * (step / SLOT); }, 0) * (0.94 + 0.12 * dice(seedOf(level), slot)));
  });
  return { error: count('error'), warn: count('warn'), info: count('info'), debug: count('debug') };
}

/** The number of a request says when it was and where, so it can be found again. */
const traceId = (slot: number, service: Service): string => `${slot.toString(16).padStart(9, '0')}${SERVICES.indexOf(service).toString(16)}${Math.floor(dice(seedOf(service) + 9, slot) * 0xffffff).toString(16).padStart(6, '0')}`;
export function readTrace(id: string): { readonly slot: number; readonly service: Service } | null {
  if (!/^[0-9a-f]{16}$/.test(id)) return null;
  const own = { slot: parseInt(id.slice(0, 9), 16), service: SERVICES[parseInt(id[9], 16)] };
  return own.service && traceId(own.slot, own.service) === id ? own : null;
}
