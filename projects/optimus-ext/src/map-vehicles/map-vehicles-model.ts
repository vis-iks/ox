import type { FeatureCollection, Point } from 'geojson';
import type { LayerSpecification } from 'maplibre-gl';
import { type LngLat, initialBearing, pathLength, pointAlong } from 'optimus-ext/geo';
import { type MapSlot, markerRadius } from 'optimus-ext/maplibre';
import type { TransitMode } from 'optimus-ext/transit-line';

/** A vehicle's run from one stop to the next. */
export interface VehicleHop {
  readonly from: string;
  readonly to: string;
  /** When it leaves and arrives, as expected now (ISO). */
  readonly departure: string;
  readonly arrival: string;
  /** Minutes late, negative when early; `null` or left out without live times. */
  readonly delay?: number | null;
  /** The way it goes, `[longitude, latitude]` each; at least the stop it leaves from. */
  readonly path: readonly LngLat[];
}

/** A vehicle with the hops it runs, in the order of time. */
export interface Vehicle<T = unknown> {
  /** Stays the same as long as the trip runs. */
  readonly id: string;
  readonly mode: TransitMode;
  readonly line?: string | null;
  /** The line's own colour and that of the icon on it, as CSS colours; those of the mode without. */
  readonly color?: string | null;
  readonly textColor?: string | null;
  /** `false` when the times are the timetable's: it is drawn faint, since that is where it should be. */
  readonly live?: boolean;
  readonly hops: readonly VehicleHop[];
  /** Yours: comes back with the vehicle in every output. */
  readonly data?: T;
}

/** Where a vehicle is at a moment, and what it is doing. */
export interface VehicleState {
  readonly position: LngLat;
  /** Which way it goes, in degrees clockwise from north; `null` when there is no line to tell from. */
  readonly heading: number | null;
  /** Between two stops, or standing at one. */
  readonly moving: boolean;
  /** The stop it goes to, or stands at. */
  readonly next: string;
  /** When it is there, or leaves it (ISO). */
  readonly nextAt: string;
  readonly delay: number | null;
}

/** A vehicle and where it is. */
export interface PlacedVehicle {
  readonly vehicle: Vehicle;
  readonly at: VehicleState;
}

/** It stands at its first stop this long before it leaves, and at its last this long after it came in. */
const DWELL_MS = 60_000;

const lengths = new WeakMap<VehicleHop, number>();

function lengthOf(hop: VehicleHop): number {
  let metres = lengths.get(hop);
  if (metres === undefined) {
    metres = pathLength(hop.path);
    lengths.set(hop, metres);
  }
  return metres;
}

/** From a few metres behind it to a few metres ahead, so a kink in the line does not turn it round. */
function headingAt(path: readonly LngLat[], metres: number, total: number): number | null {
  if (path.length < 2 || total === 0) return null;
  const a = pointAlong(path, Math.max(0, Math.min(metres, total) - 5));
  const b = pointAlong(path, Math.min(total, metres + 5));
  return a[0] === b[0] && a[1] === b[1] ? null : initialBearing(a, b);
}

/**
 * Where a vehicle is at `now` (milliseconds): on its way between two stops in proportion to the time gone, or
 * standing at one. `null` before it shows up and after it is gone. `waitMs` is how long before it leaves it
 * already stands at its first stop: a minute, `Infinity` for one that someone picked to follow.
 */
export function vehicleAt(vehicle: Pick<Vehicle, 'hops'>, now: number, waitMs = DWELL_MS): VehicleState | null {
  const hops = vehicle.hops;
  for (const [index, hop] of hops.entries()) {
    const leaves = Date.parse(hop.departure);
    const arrives = Date.parse(hop.arrival);
    const delay = hop.delay ?? null;
    if (now < leaves) {
      if (index === 0 && leaves - now > waitMs) return null;
      return { position: hop.path[0], heading: headingAt(hop.path, 0, lengthOf(hop)), moving: false, next: hop.from, nextAt: hop.departure, delay };
    }
    if (now < arrives) {
      const total = lengthOf(hop);
      const metres = (total * (now - leaves)) / Math.max(1, arrives - leaves);
      return { position: pointAlong(hop.path, metres), heading: headingAt(hop.path, metres, total), moving: true, next: hop.to, nextAt: hop.arrival, delay };
    }
  }
  const last = hops.at(-1);
  if (!last || now - Date.parse(last.arrival) > DWELL_MS) return null;
  const total = lengthOf(last);
  return { position: last.path[last.path.length - 1], heading: headingAt(last.path, total, total), moving: false, next: last.to, nextAt: last.arrival, delay: last.delay ?? null };
}

/** Every vehicle that is on the map at `now` (milliseconds), with where it is. */
export function placeVehicles(vehicles: readonly Vehicle[], now: number): readonly PlacedVehicle[] {
  return vehicles.flatMap((vehicle) => {
    const at = vehicleAt(vehicle, now);
    return at ? [{ vehicle, at }] : [];
  });
}

/** A stop on a trip, as a journey planner gives it. */
export interface VehicleCall {
  readonly name: string;
  readonly position: LngLat;
  /** The expected times (ISO); the first stop has no arrival, the last no departure. */
  readonly arrival?: string | null;
  readonly departure?: string | null;
  readonly delay?: number | null;
  readonly cancelled?: boolean;
}

/** A whole trip: its stops in order and the one line it follows. */
export interface VehicleTrip extends Omit<Vehicle, 'hops'> {
  readonly calls: readonly VehicleCall[];
  readonly path: readonly LngLat[];
}

/** The point of the path nearest a stop, looking from `from` on. */
function nearestFrom(path: readonly LngLat[], from: number, [lng, lat]: LngLat): number {
  const squeeze = Math.cos((lat * Math.PI) / 180);
  let best = from;
  let least = Infinity;
  for (let i = from; i < path.length; i += 1) {
    const distance = ((path[i][0] - lng) * squeeze) ** 2 + (path[i][1] - lat) ** 2;
    if (distance < least) {
      least = distance;
      best = i;
    }
  }
  return best;
}

/**
 * A vehicle from a whole trip: its line is cut at the point nearest each stop, in order, so a loop that
 * passes a stop twice comes out right. Cancelled stops are passed without stopping. `null` when there is no line, or
 * fewer than two stops with a time.
 */
export function vehicleOfTrip(trip: VehicleTrip): Vehicle | null {
  const { calls, path, ...vehicle } = trip;
  if (path.length < 2) return null;
  let from = 0;
  const cuts = calls
    .filter((call) => !call.cancelled)
    .map((call) => {
      from = nearestFrom(path, from, call.position);
      return { call, cut: from };
    });
  const hops: VehicleHop[] = [];
  for (let i = 0; i + 1 < cuts.length; i += 1) {
    const { call: a, cut: start } = cuts[i];
    const { call: b, cut: end } = cuts[i + 1];
    const departure = a.departure ?? a.arrival;
    const arrival = b.arrival ?? b.departure;
    if (!departure || !arrival) continue;
    hops.push({ from: a.name, to: b.name, departure, arrival, delay: a.delay ?? null, path: path.slice(start, end + 1) });
  }
  return hops.length ? { ...vehicle, hops } : null;
}

/** What the map draws of each vehicle. */
export interface VehicleProperties {
  readonly id: string;
  readonly name: string;
  readonly image: string;
  /** The arrow that shows its heading, `''` when it has none. */
  readonly arrow: string;
  readonly heading: number;
  readonly opacity: number;
}

/** The GeoJSON of the vehicles; `images` gives the disc and the arrow of each. */
export function vehicleFeatures(placed: readonly PlacedVehicle[], images: (vehicle: Vehicle) => { readonly disc: string; readonly arrow: string }): FeatureCollection<Point, VehicleProperties> {
  return {
    type: 'FeatureCollection',
    features: placed.map(({ vehicle, at }) => {
      const { disc, arrow } = images(vehicle);
      return {
        type: 'Feature',
        properties: { id: vehicle.id, name: vehicle.line ?? '', image: disc, arrow: at.heading === null ? '' : arrow, heading: at.heading ?? 0, opacity: vehicle.live === false ? 0.55 : 1 },
        geometry: { type: 'Point', coordinates: [at.position[0], at.position[1]] },
      };
    }),
  };
}

/** The layers: a ring under the selected vehicle, the arrows at the edge of the discs, the discs with the lines' names. */
export function vehicleLayers(id: string, options: { readonly ring: string; readonly selected: string | null; readonly label: { readonly layout: object; readonly paint: object } | null }): readonly LayerSpecification[] {
  const radius = markerRadius({ shape: 'disc', text: '' });
  const always = { 'icon-allow-overlap': true, 'icon-ignore-placement': true } as const;
  return [
    {
      id: `${id}-ring`,
      type: 'circle',
      source: id,
      filter: ['==', ['get', 'id'], options.selected ?? ''],
      paint: { 'circle-radius': radius + 4, 'circle-color': 'rgba(0, 0, 0, 0)', 'circle-stroke-width': 3, 'circle-stroke-color': options.ring },
    },
    {
      id: `${id}-arrows`,
      type: 'symbol',
      source: id,
      filter: ['!=', ['get', 'arrow'], ''],
      layout: { ...always, 'icon-image': ['get', 'arrow'], 'icon-size': 1.25, 'icon-offset': [(radius + 5) / 1.25, 0], 'icon-rotate': ['-', ['get', 'heading'], 90], 'icon-rotation-alignment': 'map' },
      paint: { 'icon-opacity': ['get', 'opacity'] },
    },
    {
      id: `${id}-points`,
      type: 'symbol',
      source: id,
      layout: { ...always, 'icon-image': ['get', 'image'], ...(options.label?.layout ?? { 'text-field': '' }) },
      paint: { ...(options.label?.paint ?? {}), 'icon-opacity': ['get', 'opacity'] },
    },
  ];
}

/** The ids of the layers `vehicleLayers` makes. */
export function vehicleLayerIds(id: string): readonly string[] {
  return [`${id}-ring`, `${id}-arrows`, `${id}-points`];
}

/** Where the vehicles go when nothing else is said: over the lines and the stops. */
export const VEHICLES_SLOT: MapSlot = 'markers';
