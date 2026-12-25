import { Injectable, computed, inject, signal } from '@angular/core';
import { type LngLat, boxOf } from 'optimus-ext/geo';
import type { OxMap } from 'optimus-ext/map';
import type { OxMapShell } from 'optimus-ext/map-shell';
import { PLACES } from './data';
import { Desk } from './desk';
import { CITIES, placeKind } from './kinds';
import type { City, CityId, Place, PlaceKind } from './model';
import { apart } from './routes';
import { Trips } from './trips';
import { isDay, plain } from './words';

/** Every place that is known, and what the map shows. Put your search for places here. */
@Injectable()
export class Atlas {
  private readonly desk = inject(Desk);
  private readonly trips = inject(Trips);
  readonly places = signal<readonly Place[]>(PLACES);
  private readonly byId = computed(() => new Map(this.places().map((own) => [own.id, own])));

  /** The stop under the pointer, in the plan or on the map. */
  readonly hovered = signal<string | null>(null);
  /** The stop whose card is open. */
  readonly selected = signal<string | null>(null);
  /** The day or list that the map is about; `null` is the whole trip. */
  readonly focus = signal<string | null>(null);
  /** The list that gets another name, and the day that begins at another time. */
  readonly renaming = signal<string | null>(null);
  readonly beginning = signal<string | null>(null);
  /** What somebody folded or opened by hand, by trip and day; the rest follows the days that are over. */
  private readonly folds = signal<Readonly<Record<string, boolean>>>({});
  readonly map = signal<OxMap | null>(null);
  readonly shell = signal<OxMapShell | null>(null);

  /** Days that are over fold themselves while the trip goes on, and so do the lists once there are days. */
  isFolded(where: string): boolean {
    const trip = this.trips.current();
    return this.folds()[`${trip?.id} ${where}`] ?? (!!trip && (isDay(where) ? this.trips.phase(trip) === 'now' && where < this.desk.today() : !!trip.from));
  }
  fold(where: string, folded: boolean): void {
    this.folds.update((all) => ({ ...all, [`${this.trips.current()?.id} ${where}`]: folded }));
  }

  place(id: string | null | undefined): Place | null {
    return (id && this.byId().get(id)) || null;
  }
  city(id: CityId): City {
    return CITIES[id];
  }

  /** Places that fit the words, those that begin with them first; in these cities, or everywhere. */
  find(text: string, cities: readonly CityId[] = [], kinds: readonly PlaceKind[] = []): readonly Place[] {
    const words = plain(text.trim()).split(/\s+/).filter(Boolean);
    const rank = (own: Place): number => {
      const name = plain(own.name);
      const all = plain(`${own.name} ${placeKind(own.kind).name} ${placeKind(own.kind).more} ${own.address} ${CITIES[own.city].name}`);
      if (!words.every((word) => all.includes(word))) return -1;
      return name.startsWith(words[0] ?? '') ? 0 : name.includes(words[0] ?? '') ? 1 : 2;
    };
    return this.places()
      .filter((own) => (!cities.length || cities.includes(own.city)) && (!kinds.length || kinds.includes(own.kind)))
      .map((own) => ({ own, at: rank(own) }))
      .filter(({ at }) => at >= 0)
      .sort((a, b) => a.at - b.at)
      .map(({ own }) => own);
  }
  /** What is near a place and not in the plan yet, the nearest first. */
  near(own: Pick<Place, 'at' | 'city'>, without: ReadonlySet<string>, kinds: readonly PlaceKind[] = []): readonly Place[] {
    return this.places()
      .filter(({ id, kind }) => !without.has(id) && kind !== 'hotel' && kind !== 'airport' && kind !== 'station' && (!kinds.length || kinds.includes(kind)))
      .map((other) => ({ other, metres: apart(own, other) }))
      .filter(({ metres }) => metres < 12_000)
      .sort((a, b) => a.metres - b.metres)
      .map(({ other }) => other);
  }
  add(draft: Omit<Place, 'id' | 'own'>): Place {
    const made: Place = { ...draft, id: this.desk.id('place'), own: true };
    this.places.update((all) => [...all, made]);
    return made;
  }

  /** Moves the map when a place is out of sight, or under a panel. */
  reveal(at: LngLat): void {
    const map = this.map();
    const [point, box] = [map?.controller.project(at), map?.controller.element()];
    const camera = map?.controller.camera();
    if (!map || !point || !box || !camera) return;
    const inset = this.shell()?.coverInset(48) ?? { top: 48, right: 48, bottom: 48, left: 48 };
    const seen = point.x > inset.left && point.x < box.clientWidth - inset.right && point.y > inset.top && point.y < box.clientHeight - inset.bottom;
    if (!seen) map.controller.frameCamera({ center: at, zoom: Math.max(camera.zoom, 13) }, { inset });
  }
  /** Moves the map so that all of these are in sight, clear of the panels. */
  frame(positions: readonly LngLat[], jump = false): void {
    const [map, box] = [this.map(), boxOf(positions)];
    if (!map || !box) return;
    const [[west, south], [east, north]] = box;
    const inset = this.shell()?.coverInset(56) ?? { top: 48, right: 48, bottom: 48, left: 48 };
    map.controller.frameCamera({ center: [(west + east) / 2, (south + north) / 2], zoom: 15, bounds: east - west < 0.002 && north - south < 0.002 ? null : box }, { inset, maxZoom: 16, ...(jump ? { duration: 0 } : {}) });
  }
}
