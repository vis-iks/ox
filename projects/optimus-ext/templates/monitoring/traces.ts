import type { OxSpan } from 'optimus-ext/span-waterfall';
import type { LogLevel } from './model';
import { MINUTE, dice, seedOf } from './noise';
import { SLOT, lineAt, readTrace } from './lines';
import { SERVICES, type Service, broken, machinesOf, typical } from './story';

/** One step of a request, with what is known about it. */
export interface Step extends OxSpan {
  readonly group: Service | 'db-1' | 'db-2' | 'bank';
  readonly facts: Readonly<Record<string, string>>;
}
export interface Trace {
  readonly id: string;
  readonly at: number;
  readonly name: string;
  readonly service: Service;
  readonly duration: number;
  readonly failed: boolean;
  readonly spans: readonly Step[];
}
/** `[place, inside, where, what, share of the usual time, what is known]` */
type Shape = readonly (readonly [id: string, parent: string | null, group: Step['group'], name: string, facts?: Readonly<Record<string, string>>])[];
const ORDER: Shape = [
  ['a', null, 'web', 'POST /orders', { 'http.method': 'POST', 'http.route': '/orders' }],
  ['b', 'a', 'queue', 'Check the place in line'],
  ['c', 'a', 'seats', 'Hold seats', { seats: '2' }],
  ['d', 'c', 'db-1', 'update seats', { 'db.statement': 'update seats set held_until = $1 where id = any($2)' }],
  ['e', 'a', 'orders', 'Place order'],
  ['f', 'e', 'db-1', 'insert order', { 'db.statement': 'insert into orders (…) values (…)' }],
  ['g', 'e', 'payments', 'Take payment', { method: 'bank', version: '3.17.4' }],
  ['h', 'g', 'db-1', 'wait for a connection', { 'pool.size': '50' }],
  ['i', 'g', 'bank', 'Ask for the money'],
  ['j', 'g', 'db-1', 'insert payment', { 'db.statement': 'insert into payments (…) values (…)' }],
  ['k', 'e', 'tickets', 'Make tickets', { tickets: '2' }],
  ['l', 'e', 'mail', 'Put the mail in line'],
];
const SEARCH: Shape = [
  ['a', null, 'web', 'GET /search', { 'http.method': 'GET', 'http.route': '/search' }],
  ['b', 'a', 'search', 'Search events'],
  ['c', 'b', 'db-2', 'select events', { 'db.statement': 'select … from events where words @@ $1 order by starts limit 40' }],
  ['d', 'b', 'db-2', 'select places', { 'db.statement': 'select … from places where id = any($1)' }],
];
const PAGE: Shape = [
  ['a', null, 'web', 'GET /events/night-ferries', { 'http.method': 'GET', 'http.route': '/events/:name' }],
  ['b', 'a', 'search', 'Read the event'],
  ['c', 'b', 'db-2', 'select event', { 'db.statement': 'select … from events where name = $1' }],
  ['d', 'a', 'seats', 'Draw the seats'],
  ['e', 'd', 'db-1', 'select seats', { 'db.statement': 'select id, state from seats where event = $1' }],
];
const LEAF: Readonly<Record<string, number>> = { 'db-1': 0.012, 'db-2': 0.02, bank: 0.19 };

/** A whole request, from its number. While the payments are broken it stops where nobody gives a connection back. */
export function traceOf(id: string): Trace | null {
  const own = readTrace(id);
  if (!own) return null;
  const { slot, service } = own;
  const written = lineAt(slot, service);
  if (!written) return null;
  const at = Date.parse(written.time);
  const seed = seedOf(id);
  const failed = written.level === 'error';
  const shape = service === 'search' ? SEARCH : service === 'web' && !failed ? PAGE : ORDER;
  const stuck = failed && shape === ORDER && broken(at) > 0.3;
  const chance = (n: number): number => 0.55 + 0.95 * dice(seed, n);
  const spans: Step[] = [];
  /** Lays a step and what is inside it, one after the other. Gives back where it ends. */
  const lay = (which: string, start: number): number => {
    const n = shape.findIndex(([key]) => key === which);
    const [key, parent, group, name, facts] = shape[n];
    const inside = shape.filter(([, up]) => up === key);
    const itself = (LEAF[group] ?? typical(group as Service, at, MINUTE) * 0.16) * 1000 * chance(n);
    let end = start + itself * 0.4;
    let bad = false;
    for (const [child] of inside) {
      if (bad) break;
      end = lay(child, end + itself * 0.06);
      bad = !!spans.find((span) => span.id === child)?.error;
    }
    const waits = name === 'wait for a connection';
    if (waits) end = start + (stuck ? 5000 : 1.4 * chance(n));
    else end += itself * 0.6;
    const breaks = waits ? stuck : bad || (failed && !stuck && !inside.length && ['bank', 'db-2'].includes(group));
    const machine = SERVICES.includes(group as Service) ? machinesOf(group as Service)[Math.floor(dice(seed, n + 40) * machinesOf(group as Service).length)] : group === 'bank' ? 'bank.example' : group;
    spans.push({ id: key, parentId: parent, group, name, start, duration: end - start, error: breaks, facts: { machine, ...facts, ...(facts?.['version'] && broken(at) > 0.1 ? { version: '3.18.0' } : {}), ...(breaks ? { error: waits ? 'timeout after 5 s, all 50 connections are in use' : inside.length ? 'the step inside it failed' : 'no answer in time' } : {}) } });
    return end;
  };
  lay('a', 0);
  spans.sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
  const [root] = spans;
  return { id, at, name: root.name, service, duration: root.duration, failed: !!root.error, spans };
}

/** What each step wrote while it ran. */
export function linesOfTrace(trace: Trace): readonly { readonly id: string; readonly time: string; readonly level: LogLevel; readonly service: string; readonly message: string }[] {
  return trace.spans.filter(({ group }) => SERVICES.includes(group as Service)).map((span) => ({ id: span.id, time: new Date(trace.at + span.start + span.duration).toISOString(), level: span.error ? 'error' as const : 'info' as const, service: span.group, message: span.error ? `${span.name}: ${span.facts['error']}` : `${span.name} took ${Math.round(span.duration)} ms` })).sort((a, b) => a.time.localeCompare(b.time));
}

export interface TraceSearch {
  readonly service: string | null;
  /** At least so many milliseconds. */
  readonly slower: number;
  readonly failed: boolean;
}
/** The newest requests of a time that fit. */
export function tracesOf({ service, slower, failed }: TraceSearch, from: number, to: number, most = 40): readonly Trace[] {
  const found: Trace[] = [];
  const services = SERVICES.filter((own) => own !== 'queue' && (!service || own === service));
  let looked = 0;
  for (let slot = Math.floor(to / SLOT) - 1; slot * SLOT >= from && found.length < most && looked < 12_000; slot--, looked++) {
    for (const own of services) {
      const written = lineAt(slot, own, failed ? ['error'] : undefined);
      if (!written?.trace) continue;
      const trace = traceOf(written.trace);
      if (trace && trace.duration >= slower && (!failed || trace.failed)) found.push(trace);
    }
  }
  return found.sort((a, b) => b.at - a.at).slice(0, most);
}
