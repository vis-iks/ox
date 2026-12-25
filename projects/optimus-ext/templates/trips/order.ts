import type { LngLat } from 'optimus-ext/geo';
import { type Spot, dayTotals, planDay } from './day';
import { meansFor, wayBetween } from './routes';
import { hoursOn } from './warnings';
import { minutesOf } from './words';

/** What a minute too late, or in front of a closed door, counts for in minutes of travel. */
const LATE = 8;
const CLOSED = 400;

export interface Sorted {
  readonly ids: readonly string[];
  readonly before: { readonly metres: number; readonly minutes: number };
  readonly after: { readonly metres: number; readonly minutes: number };
}

/**
 * The order with the least travel, from the bed of the night before to the bed of this one. Agreed times stay
 * where they are, nobody ends up before a closed door, and stops without a place keep their company.
 */
export function shortestOrder(day: string, spots: readonly Spot[], begin: string, trip: 'transit' | 'car', beds: { readonly from?: LngLat | null; readonly to?: LngLat | null } = {}): Sorted {
  const loose = spots.filter(({ enter }) => enter);
  const totals = (own: readonly Spot[]) => { const { metres, minutes } = dayTotals(planDay(own, begin, trip)); return { metres, minutes }; };
  const travel = (from: LngLat | null | undefined, to: LngLat | null | undefined): number => (from && to ? wayBetween(from, to, meansFor(from, to, trip)).minutes : 0);
  const ways = loose.map((a) => loose.map((b) => (a === b ? 0 : travel(a.exit, b.enter))));
  const spans = loose.map(({ place }) => (place ? hoursOn(place, day) : null));
  interface Step { readonly cost: number; readonly time: number; readonly path: readonly number[] }
  const visit = (step: Step, next: number): Step => {
    const spot = loose[next];
    const way = step.path.length ? ways[step.path.at(-1)!][next] : travel(beds.from, spot.enter);
    const arrive = step.path.length ? step.time + way : step.time;
    const start = spot.fixed ?? arrive;
    const late = spot.fixed === null ? 0 : Math.max(0, arrive + spot.early - spot.fixed) + Math.max(0, start - arrive - spot.early) * 0.05;
    const shut = spot.booking || !spans[next] || spans[next]!.some(({ from, to }) => start >= from - 5 && start + spot.minutes <= to + 10) ? 0 : CLOSED;
    return { cost: step.cost + way + late * LATE + shut, time: start + spot.minutes, path: [...step.path, next] };
  };
  let best: Step = { cost: 0, time: minutesOf(begin), path: [] };
  if (loose.length <= 10) {
    // The best way through every set of stops, for each stop it can end at.
    let layer = new Map<string, Step>([['', best]]);
    for (let size = 0; size < loose.length; size++) {
      const further = new Map<string, Step>();
      for (const step of layer.values()) {
        for (let next = 0; next < loose.length; next++) {
          if (step.path.includes(next)) continue;
          const made = visit(step, next);
          const key = `${[...made.path].sort((a, b) => a - b).join()}:${next}`;
          if (made.cost < (further.get(key)?.cost ?? Infinity)) further.set(key, made);
        }
      }
      layer = further;
    }
    const ends = [...layer.values()].map((step) => ({ ...step, cost: step.cost + travel(step.path.length ? loose[step.path.at(-1)!].exit : null, beds.to) }));
    best = ends.reduce((a, b) => (b.cost < a.cost ? b : a), ends[0] ?? best);
  } else {
    while (best.path.length < loose.length) best = loose.flatMap((_, next) => (best.path.includes(next) ? [] : [visit(best, next)])).reduce((a, b) => (b.cost < a.cost ? b : a));
  }
  // What has no place goes along with the stop before it.
  const sorted = best.path.flatMap((at) => {
    const own = spots.indexOf(loose[at]);
    const followers = spots.slice(own + 1);
    const until = followers.findIndex(({ enter }) => enter);
    return [loose[at], ...followers.slice(0, until < 0 ? undefined : until)];
  });
  const first = spots.findIndex(({ enter }) => enter);
  const all = [...spots.slice(0, first < 0 ? undefined : first), ...sorted];
  return { ids: all.map(({ stop }) => stop.id), before: totals(spots), after: totals(all) };
}
