import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Slider } from '@openng/optimus-ui/slider';
import type { LngLat } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import { OxMapRoute } from 'optimus-ext/map-route';
import { OxMapVehicles, type Vehicle, type VehicleTrip, vehicleAt, vehicleOfTrip } from 'optimus-ext/map-vehicles';
import { OxTransitLine } from 'optimus-ext/transit-line';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';
const START = Date.now();
/** So many minutes from when the page opened, as a feed would say it. */
const at = (minutes: number): string => new Date(START + minutes * 60_000).toISOString();

/** From Centraal Station by the Nieuwezijds Voorburgwal and the Leidsestraat to the Museumplein. */
const TRAM_PATH: readonly LngLat[] = [
  [4.8990, 52.3776], [4.8945, 52.3774], [4.8923, 52.3760], [4.8905, 52.3744], [4.8899, 52.3722], [4.8888, 52.3695], [4.8890, 52.3675],
  [4.8868, 52.3660], [4.8829, 52.3640], [4.8814, 52.3634], [4.8794, 52.3621], [4.8782, 52.3617], [4.8785, 52.3595], [4.8797, 52.3584],
];
const BUS_PATH: readonly LngLat[] = [
  [4.9020, 52.3769], [4.9033, 52.3759], [4.9037, 52.3750], [4.9082, 52.3725], [4.9122, 52.3712], [4.9097, 52.3693], [4.9105, 52.3687],
  [4.9093, 52.3673], [4.9117, 52.3664], [4.9106, 52.3651], [4.9106, 52.3632], [4.9138, 52.3635], [4.9141, 52.3640],
];
const FERRY_PATH: readonly LngLat[] = [[4.8996, 52.3802], [4.9001, 52.3822], [4.9019, 52.3841]];
const TRAIN_PATH: readonly LngLat[] = [[4.8690, 52.3895], [4.8772, 52.3876], [4.8850, 52.3850], [4.8925, 52.3812], [4.9000, 52.3789], [4.9092, 52.3770], [4.9205, 52.3738], [4.9290, 52.3672], [4.9335, 52.3610]];

const TRIPS: readonly VehicleTrip[] = [
  {
    id: 'tram-2',
    mode: 'tram',
    line: '2',
    path: TRAM_PATH,
    calls: [
      { name: 'Centraal Station', position: [4.8990, 52.3776], departure: at(-2), delay: 1 },
      { name: 'Dam', position: [4.8903, 52.3735], arrival: at(0.5), departure: at(0.8), delay: 2 },
      { name: 'Leidseplein', position: [4.8829, 52.3640], arrival: at(3.5), departure: at(4), delay: 2 },
      { name: 'Museumplein', position: [4.8797, 52.3584], arrival: at(7) },
    ],
  },
  {
    id: 'tram-12',
    mode: 'tram',
    line: '12',
    path: [...TRAM_PATH].reverse(),
    calls: [
      { name: 'Museumplein', position: [4.8797, 52.3584], departure: at(-1.5) },
      { name: 'Leidseplein', position: [4.8829, 52.3640], arrival: at(1), departure: at(1.3) },
      { name: 'Centraal Station', position: [4.8990, 52.3776], arrival: at(7) },
    ],
  },
  { id: 'bus-22', mode: 'bus', line: '22', path: BUS_PATH, calls: [{ name: 'Centraal Station', position: [4.9020, 52.3769], departure: at(-2.5) }, { name: 'Weesperplein', position: [4.9141, 52.3640], arrival: at(5) }] },
  { id: 'ferry', mode: 'ferry', line: 'F3', live: false, path: FERRY_PATH, calls: [{ name: 'Centraal Station', position: [4.8996, 52.3802], departure: at(-1) }, { name: 'Buiksloterweg', position: [4.9019, 52.3841], arrival: at(4) }] },
  { id: 'train', mode: 'train', line: 'Intercity', path: TRAIN_PATH, calls: [{ name: 'Sloterdijk', position: [4.8690, 52.3895], departure: at(-1) }, { name: 'Centraal', position: [4.9000, 52.3789], arrival: at(1.5), departure: at(2.5) }, { name: 'Amstel', position: [4.9335, 52.3610], arrival: at(6) }] },
];
const VEHICLES: readonly Vehicle[] = TRIPS.flatMap((trip) => vehicleOfTrip(trip) ?? []);

/**
 * Basic
 * Each vehicle is where it is at this moment and moves on by itself. The ferry runs on the timetable alone, so it is faint. A click selects one.
 */
@Component({
  selector: 'ox-demo-map-vehicles-basic',
  imports: [OxMap, OxMapVehicles],
  template: `
    <ox-map [basemap]="basemap" [camera]="{ center: [4.895, 52.374], zoom: 12.4 }">
      <ox-map-vehicles [vehicles]="vehicles" [(selectedId)]="selected" />
    </ox-map>
  `,
})
export class MapVehiclesBasicDemo {
  readonly basemap = STREETS;
  readonly vehicles = VEHICLES;
  readonly selected = signal<string | null>('tram-2');
}

/**
 * One vehicle with its line
 * `now` shows any moment, here moved by hand; `vehicleAt` says what the vehicle is doing then.
 */
@Component({
  selector: 'ox-demo-map-vehicles-replay',
  imports: [FormsModule, OxMap, OxMapRoute, OxMapVehicles, OxTransitLine, Slider],
  styles: `.row { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; padding-top: 0.75rem; } p-slider { flex: 1; min-width: 10rem; }`,
  template: `
    <ox-map [basemap]="basemap" [camera]="{ center: [4.889, 52.3682], zoom: 12.8 }">
      <ox-map-route [routes]="routes" selectedId="tram-2" [arrows]="false" />
      <ox-map-vehicles [vehicles]="vehicles" [now]="now()" selectedId="tram-2" />
    </ox-map>
    <div class="row">
      <ox-transit-line mode="tram" line="2" />
      <p-slider [min]="-2" [max]="7" [step]="0.05" ariaLabel="Minutes" [ngModel]="minutes()" (ngModelChange)="minutes.set($event)" />
      <span>{{ state()?.moving ? 'On the way to' : 'At' }} {{ state()?.next }}</span>
    </div>
  `,
})
export class MapVehiclesReplayDemo {
  readonly basemap = STREETS;
  readonly routes = [{ id: 'tram-2', label: 'Tram 2', path: TRAM_PATH, color: 'var(--p-green-600)' }];
  readonly vehicles = VEHICLES.slice(0, 1);
  readonly minutes = signal(2);
  readonly now = computed(() => START + this.minutes() * 60_000);
  readonly state = computed(() => vehicleAt(this.vehicles[0], this.now()));
}
