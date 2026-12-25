import type { Labels, UnitId } from './model';
import { DAY, HOUR, MINUTE, rough, seedOf } from './noise';
import { EVENTS, MACHINES, MACHINE_NAMES, OPENED, PRICES, SERVICES, behind, broken, busy, connections, crowd, diskUsed, failing, health, memoryOf, memoryUsed, rush, seatsLeft, slowSearch, sold, spreadOf, typical, unsent, visits, waiting } from './story';

/** One measured thing with its labels. */
export interface Measured {
  readonly labels: Labels;
  /** The value at a moment; for a counter how much it goes up in a second. `step` is how far apart you look. */
  readonly at: (time: number, step: number) => number;
}
export interface Metric {
  readonly name: string;
  readonly help: string;
  /** A counter only goes up: it means something with `rate` or `increase` around it. */
  readonly kind: 'counter' | 'gauge';
  readonly unit: UnitId;
  readonly all: readonly Measured[];
}

/** The steps in which the length of a request is counted, in seconds. */
const BUCKETS: readonly number[] = [0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, Infinity];
/** The share below a value that is `z` from the middle, for values spread as a bell. */
function below(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const tail = 0.3989423 * Math.exp((-z * z) / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - tail : tail;
}
/** Remembers what was worked out for a moment: all steps of a histogram ask for the same. */
function once<T>(work: (time: number, step: number) => T): (time: number, step: number) => T {
  const known = new Map<number, T>();
  let last = -1;
  return (time, step) => {
    if (step !== last || known.size > 5000) known.clear();
    last = step;
    if (!known.has(time)) known.set(time, work(time, step));
    return known.get(time)!;
  };
}
const METHODS: readonly (readonly [name: string, share: number])[] = [['bank', 0.52], ['card', 0.27], ['wallet', 0.17], ['voucher', 0.04]];
const paid = (time: number, step: number): number => visits('payments', time, step) * 0.55;

export const METRICS: readonly Metric[] = [
  {
    name: 'http_requests_total', help: 'Requests that a service answered, by status code', kind: 'counter', unit: 'perSecond',
    all: SERVICES.flatMap((service) => ([['200', (bad: number) => 1 - bad - 0.021], ['404', () => 0.021], ['500', (bad: number) => bad * 0.28], ['503', (bad: number) => bad * 0.72]] as const).map(([code, share]) => ({ labels: { service, code }, at: (time: number, step: number) => visits(service, time, step) * Math.max(0, share(failing(service, time, step))) }))),
  },
  {
    name: 'http_request_duration_seconds_bucket', help: 'Requests by how long they took: `le` is at most so many seconds', kind: 'counter', unit: 'perSecond',
    all: SERVICES.flatMap((service) => {
      const how = once((time, step) => ({ many: visits(service, time, step), middle: Math.log(typical(service, time, step)), spread: spreadOf(service, time) }));
      return BUCKETS.map((most) => ({ labels: { service, le: most === Infinity ? '+Inf' : String(most) }, at: (time: number, step: number) => { const { many, middle, spread } = how(time, step); return many * (most === Infinity ? 1 : below((Math.log(most) - middle) / spread)); } }));
    }),
  },
  { name: 'http_request_duration_seconds_sum', help: 'Seconds that all requests took together', kind: 'counter', unit: 'seconds', all: SERVICES.map((service) => ({ labels: { service }, at: (time, step) => visits(service, time, step) * typical(service, time, step) * Math.exp(spreadOf(service, time) ** 2 / 2) })) },
  { name: 'http_request_duration_seconds_count', help: 'Requests that were timed', kind: 'counter', unit: 'perSecond', all: SERVICES.map((service) => ({ labels: { service }, at: (time, step) => visits(service, time, step) })) },
  { name: 'service_health', help: 'How a service is: 2 works, 1 is slow, 0 is down', kind: 'gauge', unit: 'plain', all: SERVICES.map((service) => ({ labels: { service }, at: (time) => health(service, time) })) },

  { name: 'tickets_sold_total', help: 'Tickets sold', kind: 'counter', unit: 'perSecond', all: EVENTS.map((event, at) => ({ labels: { event }, at: (time, step) => sold(at, time, step) })) },
  { name: 'revenue_euros_total', help: 'What people paid, in euros', kind: 'counter', unit: 'euro', all: EVENTS.map((event, at) => ({ labels: { event }, at: (time, step) => sold(at, time, step) * PRICES[at] })) },
  { name: 'seats_left', help: 'Seats that can still be sold', kind: 'gauge', unit: 'short', all: EVENTS.map((event, at) => ({ labels: { event }, at: (time) => seatsLeft(at, time) })) },
  { name: 'seats_held', help: 'Seats in a basket, not paid yet', kind: 'gauge', unit: 'short', all: EVENTS.map((event, at) => ({ labels: { event }, at: (time, step) => 40 + sold(at, time, step) * 190 * (1 + 2.4 * broken(time)) })) },
  {
    name: 'payments_total', help: 'Payments, by how people pay and how it ended', kind: 'counter', unit: 'perSecond',
    all: METHODS.flatMap(([method, share]) => (['paid', 'declined', 'failed'] as const).map((result) => ({ labels: { method, result }, at: (time: number, step: number) => {
      const failed = failing('payments', time, step);
      const declined = method === 'card' ? 0.062 : 0.018;
      return paid(time, step) * share * (1 + 0.1 * rough(seedOf(method), time, step)) * (result === 'failed' ? failed : result === 'declined' ? declined * (1 - failed) : (1 - declined) * (1 - failed));
    } }))),
  },
  { name: 'queue_waiting', help: 'People in the waiting room', kind: 'gauge', unit: 'short', all: [{ labels: { service: 'queue' }, at: waiting }] },
  { name: 'queue_wait_seconds', help: 'How long the next one has to wait', kind: 'gauge', unit: 'seconds', all: [{ labels: { service: 'queue' }, at: (time, step) => waiting(time, step) / (14 - 9 * broken(time)) }] },
  { name: 'mails_unsent', help: 'Mails that still have to go out', kind: 'gauge', unit: 'short', all: [{ labels: { service: 'mail' }, at: unsent }] },

  { name: 'machine_cpu_percent', help: 'How hard the processor of a machine works', kind: 'gauge', unit: 'percent', all: MACHINE_NAMES.map((machine) => ({ labels: { machine }, at: (time, step) => busy(machine, time, step) })) },
  { name: 'machine_memory_used_bytes', help: 'Memory in use', kind: 'gauge', unit: 'bytes', all: MACHINE_NAMES.map((machine) => ({ labels: { machine }, at: (time, step) => memoryUsed(machine, time, step) })) },
  { name: 'machine_memory_total_bytes', help: 'Memory there is', kind: 'gauge', unit: 'bytes', all: MACHINE_NAMES.map((machine) => ({ labels: { machine }, at: () => memoryOf(machine) })) },
  { name: 'machine_disk_percent', help: 'How full the disk is', kind: 'gauge', unit: 'percent', all: MACHINE_NAMES.map((machine) => ({ labels: { machine }, at: (time, step) => diskUsed(machine, time, step) })) },
  {
    name: 'machine_network_bytes_total', help: 'Bytes over the network, by direction', kind: 'counter', unit: 'bytesRate',
    all: MACHINE_NAMES.flatMap((machine) => (['in', 'out'] as const).map((direction) => ({ labels: { machine, direction }, at: (time: number, step: number) => (direction === 'in' ? 0.7 : 2.6) * (MACHINES[machine].includes('web') ? 9e6 : 3e6) * crowd(time) * (1 + 0.3 * rough(seedOf(`${machine} ${direction}`), time, step)) }))),
  },
  { name: 'service_up', help: '1 for a machine that answers, 0 for one that does not', kind: 'gauge', unit: 'plain', all: MACHINE_NAMES.map((machine) => ({ labels: { machine }, at: (time) => (machine === 'api-3' && time > OPENED - 101 * MINUTE && time < OPENED - 96 * MINUTE) || (machine === 'web-2' && time > OPENED - 30 * HOUR && time < OPENED - 30 * HOUR + 7 * MINUTE) ? 0 : 1 })) },

  { name: 'db_connections', help: 'Open connections of a database', kind: 'gauge', unit: 'short', all: ['db-1', 'db-2'].map((machine) => ({ labels: { machine }, at: (time, step) => connections(machine, time, step) })) },
  { name: 'db_connections_max', help: 'Connections a database takes at most', kind: 'gauge', unit: 'short', all: ['db-1', 'db-2'].map((machine) => ({ labels: { machine }, at: () => 200 })) },
  { name: 'db_queries_total', help: 'Questions a database answered', kind: 'counter', unit: 'perSecond', all: ['db-1', 'db-2'].flatMap((machine, at) => (['read', 'write'] as const).map((kind) => ({ labels: { machine, kind }, at: (time: number, step: number) => (kind === 'read' ? [620, 890][at] : [210, 0.6][at]) * crowd(time) * (1 - 0.3 * broken(time)) * (1 + 0.18 * rough(seedOf(`${machine} ${kind}`), time, step)) }))) },
  { name: 'db_slow_queries_total', help: 'Questions that took longer than a second', kind: 'counter', unit: 'perSecond', all: ['db-1', 'db-2'].map((machine, at) => ({ labels: { machine }, at: (time, step) => Math.max(0, (0.04 + 0.05 * rush(time) + (at ? 0.9 * slowSearch(time) : 3.4 * broken(time))) * (1 + 0.6 * rough(seedOf(`${machine} slow`), time, step))) })) },
  { name: 'db_replica_behind_seconds', help: 'How far the second database is behind the first', kind: 'gauge', unit: 'seconds', all: [{ labels: { machine: 'db-2' }, at: behind }] },
  { name: 'cache_reads_total', help: 'Reads from the cache: found or not', kind: 'counter', unit: 'perSecond', all: (['hit', 'miss'] as const).map((result) => ({ labels: { machine: 'cache-1', result }, at: (time: number, step: number) => 1900 * crowd(time) * (result === 'hit' ? 0.93 - 0.02 * rush(time) : 0.07 + 0.02 * rush(time)) * (1 + 0.08 * rough(seedOf(`cache ${result}`), time, step)) })) },
];
const byName = new Map(METRICS.map((own) => [own.name, own]));
export const metricOf = (name: string): Metric | undefined => byName.get(name);
export const labelNamesOf = (metric: Metric): readonly string[] => [...new Set(metric.all.flatMap(({ labels }) => Object.keys(labels)))];
export const labelValuesOf = (metric: Metric, label: string): readonly string[] => [...new Set(metric.all.map(({ labels }) => labels[label]).filter((own) => own !== undefined))];
/** How many lines there are in all, for the test of a source. */
export const howMany = METRICS.reduce((sum, { all }) => sum + all.length, 0);

const PART = 5 * MINUTE;
const sums = new Map<string, readonly number[]>();
/** What a counter stands at: it starts at nothing every day, when the services start again. */
export function counted(name: string, own: Measured, time: number): number {
  const day = Math.floor(time / DAY) * DAY;
  const key = `${name}${JSON.stringify(own.labels)}${day}`;
  if (!sums.has(key)) {
    const all = [0];
    for (let at = 0; at < DAY / PART; at++) all.push(all[at] + own.at(day + (at + 0.5) * PART, PART) * (PART / 1000));
    sums.set(key, all);
  }
  const all = sums.get(key)!;
  const part = Math.floor((time - day) / PART);
  return all[part] + (all[part + 1] - all[part]) * ((time - day) / PART - part);
}
