import { Component, booleanAttribute, computed, effect, inject, input, untracked, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import type { LngLat } from 'optimus-ext/geo';
import { stopNumbers } from 'optimus-ext/itinerary';
import { OxMap } from 'optimus-ext/map';
import { OxMapControls } from 'optimus-ext/map-controls';
import { OxMapGeojson } from 'optimus-ext/map-layers';
import { type MapMarkerItem, OxMapMarker, OxMapMarkers } from 'optimus-ext/map-markers';
import { Atlas } from './atlas';
import { Bookings } from './bookings';
import { type Slot, planDay } from './day';
import { Desk } from './desk';
import { LIST_COLOR, placeKind } from './kinds';
import { Plan } from './plan';
import { flight } from './routes';
import { Trips } from './trips';
import { addDays, isDay } from './words';

interface MapLine {
  readonly id: string;
  readonly color: string;
  readonly path: readonly LngLat[];
  readonly width: number;
}

/**
 * The trip on the map. All of it: every place in the colour of its day, and the ways between them. With one day
 * in focus: its stops with the numbers they have in the plan, and where you sleep. What is under the pointer here
 * lights up in the plan, and the other way round.
 */
@Component({
  selector: 'ox-trips-map',
  imports: [Button, OxMap, OxMapControls, OxMapGeojson, OxMapMarker, OxMapMarkers],
  template: `
    <ox-map [basemap]="desk.basemap()" [camera]="camera()" ariaLabel="Map of the trip">
      <ox-map-geojson layerId="ways" slot="lines" [data]="lines()" [opacity]="0.85" />
      @if (focus()) {
        @for (own of pins(); track own.id) {
          <div>
            <ox-map-marker [position]="own.at" [class.lit]="own.id === atlas.hovered() || own.id === atlas.selected()">
              <button type="button" class="pin" [style.--color]="own.color" [attr.aria-label]="own.label" [title]="own.label" (click)="press(own.id)" (pointerenter)="atlas.hovered.set(own.id)" (pointerleave)="atlas.hovered.set(null)" (focus)="atlas.hovered.set(own.id)" (blur)="atlas.hovered.set(null)">
                @if (own.number) { {{ own.number }} } @else { <i [class]="own.icon" aria-hidden="true"></i> }
              </button>
            </ox-map-marker>
          </div>
        }
        @for (bed of beds(); track bed.id) { <div><ox-map-marker [position]="bed.at"><span class="bed" role="img" [attr.aria-label]="bed.label" [title]="bed.label"><i class="pi pi-moon" aria-hidden="true"></i></span></ox-map-marker></div> }
      } @else {
        <ox-map-markers ariaLabel="Places in this trip" [items]="markers()" [clusterRadius]="26" [clusterMaxZoom]="12" [selectedId]="atlas.selected() ?? atlas.hovered()" (onSelect)="press($event.id)" (onHover)="atlas.hovered.set($event?.id ?? null)" />
      }
      @if (!atlas.shell()?.isPhone()) { <ox-map-controls oxCorner="bottom-right" [locate]="false" /> }
      @if (!day() && focused(); as own) {
        <div oxCorner="top" class="focus" role="group" [attr.aria-label]="own.title">
          <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-chevron-left" ariaLabel="The day before" title="The day before" [disabled]="!own.before" (onClick)="atlas.focus.set(own.before)" />
          <span class="what"><span class="dot" [style.background]="own.color"></span><span class="names"><strong>{{ own.title }}</strong><span>{{ own.detail }}</span></span></span>
          <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-chevron-right" ariaLabel="The day after" title="The day after" [disabled]="!own.after" (onClick)="atlas.focus.set(own.after)" />
          <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" ariaLabel="Show the whole trip" title="Show the whole trip" (onClick)="atlas.focus.set(null)" />
        </div>
      }
    </ox-map>
  `,
  styles: `
    :host { display: block; height: 100%; }
    ox-map { display: block; height: 100%; }
    ox-map-marker.lit { z-index: 3; }
    .pin { display: grid; place-items: center; width: 1.875rem; height: 1.875rem; padding: 0; border: 2px solid #fff; border-radius: 50%; background: var(--color); box-shadow: 0 1px 4px rgb(0 0 0 / 35%); color: #fff; font: inherit; font-size: 0.8125rem; font-weight: 700; line-height: 1; cursor: pointer; transition: scale 150ms; }
    .lit .pin { scale: 1.25; }
    .pin:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .pin i { font-size: 0.8125rem; }
    .bed { display: grid; place-items: center; width: 1.5rem; height: 1.5rem; border: 2px solid #fff; border-radius: 0.375rem; background: var(--p-slate-700); box-shadow: 0 1px 4px rgb(0 0 0 / 35%); color: #fff; }
    .bed i { font-size: 0.6875rem; }
    .focus { display: flex; align-items: center; gap: 0.25rem; max-width: calc(100vw - 2rem); padding: 0.25rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-overlay-popover-border-radius); background: var(--p-overlay-popover-background); box-shadow: var(--p-overlay-popover-shadow); }
    .what { display: flex; align-items: center; gap: 0.625rem; min-width: 0; padding-inline: 0.25rem; }
    .dot { flex: none; width: 0.75rem; height: 0.75rem; border-radius: 50%; }
    .names { display: grid; min-width: 0; line-height: 1.35; }
    .names > * { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .names > span { color: var(--p-text-muted-color); font-size: 0.875rem; }
    @media (prefers-reduced-motion: reduce) { .pin { transition: none; } }
  `,
})
export class TripMap {
  protected readonly atlas = inject(Atlas);
  private readonly bookings = inject(Bookings);
  protected readonly desk = inject(Desk);
  private readonly plan = inject(Plan);
  private readonly trips = inject(Trips);
  /** Only for looking: a press does not open the card of a place. */
  readonly quiet = input(false, { transform: booleanAttribute });
  /** Always this day, whatever the plan is about. */
  readonly day = input<string | null>(null);
  protected readonly focus = computed(() => this.day() ?? this.atlas.focus());
  private readonly map = viewChild.required(OxMap);
  private readonly city = computed(() => this.trips.current()?.cities[0]);
  /** Only another city moves the map: with the trip itself in here, every change of a name would. */
  protected readonly camera = computed(() => { const city = this.city(); return { center: city ? this.atlas.city(city).at : ([4.9, 52.37] as LngLat), zoom: 11 }; });

  /** What is drawn: a day, a list, or everything, in stretches that belong together. */
  private readonly parts = computed<readonly { readonly where: string; readonly color: string; readonly slots: readonly Slot[] }[]>(() => {
    const [trip, focus] = [this.trips.current(), this.focus()];
    if (!trip) return [];
    const lists = trip.lists.map(({ id }) => ({ where: id, color: LIST_COLOR, slots: planDay(this.plan.byWhere().get(id) ?? [], '09:00', trip.means) }));
    const days = this.plan.days().map(({ day, color, slots }) => ({ where: day, color, slots }));
    return [...days, ...lists].filter(({ where }) => !focus || where === focus);
  });
  protected readonly lines = computed(() => {
    const focus = this.focus();
    const found = this.parts().filter(({ where }) => isDay(where)).flatMap(({ color, slots }) =>
      slots.flatMap((slot): readonly MapLine[] => [
        ...(slot.way && slot.way.path.length > 1 && slot.way.metres ? [{ id: `way ${slot.stop.id}`, color, path: slot.way.path, width: focus ? 5 : 3 }] : []),
        ...this.ride(slot).map((path) => ({ id: `ride ${slot.stop.id}`, color, path, width: focus ? 4 : 2.5 })),
      ]),
    );
    return { type: 'FeatureCollection' as const, features: found.map(({ id, color, path, width }) => ({ type: 'Feature' as const, id, properties: { color, width }, geometry: { type: 'LineString' as const, coordinates: path.map((at) => [...at]) } })) };
  });
  /** The line of a flight or a train. */
  private ride({ booking, stop }: Slot): readonly (readonly LngLat[])[] {
    if (!booking?.to || stop.part === 'to' || booking.kind === 'hotel' || booking.kind === 'car') return [];
    const [from, to] = [this.atlas.place(booking.from.place)?.at, this.atlas.place(booking.to.place)?.at];
    if (!from || !to) return [];
    return [booking.kind === 'plane' ? flight(from, to) : [from, ...(booking.past ?? []), to]];
  }

  protected readonly pins = computed(() =>
    this.parts().flatMap(({ where, color, slots }) => {
      const numbers = stopNumbers(slots.map(({ stop, booking }) => ({ id: stop.id, icon: booking && booking.kind !== 'table' && booking.kind !== 'ticket' ? 'x' : null })));
      return slots.flatMap(({ stop, place, enter, exit, title }) => {
        const at = enter ?? exit;
        const number = isDay(where) ? numbers.get(stop.id) ?? null : null;
        return at && place ? [{ id: stop.id, at, color, number, icon: placeKind(place.kind).icon, label: number ? `${number}, ${title}` : title }] : [];
      });
    }),
  );
  protected readonly markers = computed<readonly MapMarkerItem[]>(() => this.pins().map(({ id, at, color, icon, label }) => ({ id, position: at, color, icon: icon.replace('pi ', ''), label: label.replace(/^\d+, /, '') })));
  /** Where you wake up and where you sleep on the day in focus. */
  protected readonly beds = computed(() => {
    const [trip, focus] = [this.trips.current(), this.focus()];
    if (!trip || !focus || !isDay(focus)) return [];
    const [before, after] = [this.bookings.bed(trip.id, addDays(focus, -1)), this.bookings.bed(trip.id, focus)];
    const shown = new Set(this.pins().map(({ at }) => at.join()));
    return [...new Set([before, after])].flatMap((own) => {
      const at = this.atlas.place(own?.from.place)?.at;
      return own && at && !shown.has(at.join()) ? [{ id: own.id, at, label: own.title }] : [];
    });
  });

  protected readonly focused = computed(() => {
    const [trip, focus, days] = [this.trips.current(), this.focus(), this.plan.days()];
    if (!trip || !focus) return null;
    const at = days.findIndex(({ day }) => day === focus);
    const names = trip.names[focus];
    return {
      title: this.plan.whereWords(trip, focus), detail: at < 0 ? 'Without a day' : names || `Day ${at + 1}`, color: at < 0 ? LIST_COLOR : days[at].color,
      before: days[at - 1]?.day ?? null, after: at < 0 ? days[0]?.day ?? null : days[at + 1]?.day ?? null,
    };
  });

  constructor() {
    effect((onCleanup) => {
      this.atlas.map.set(this.map());
      onCleanup(() => this.atlas.map.set(null));
    });
    // Another trip or day comes into sight; what changes within it leaves the map where it is.
    let shown = '';
    effect(() => {
      const [trip, focus, ready] = [this.trips.current()?.id, this.focus(), this.map().map()];
      if (!trip || !ready) return;
      const now = `${trip} ${focus}`;
      const jump = shown.split(' ')[0] !== trip;
      if (now === shown) return;
      shown = now;
      untracked(() => setTimeout(() => this.atlas.frame(this.positions(), jump)));
    });
    // The card takes a part of the map; what it is about stays in sight.
    effect(() => {
      const id = this.atlas.selected();
      if (id) untracked(() => setTimeout(() => { const own = this.pins().find((pin) => pin.id === id); if (own) this.atlas.reveal(own.at); }, 300));
    });
  }
  /** What has to be in sight: not the airport at home, unless there is nothing else. */
  private readonly positions = computed<readonly LngLat[]>(() => {
    const [trip, all] = [this.trips.current(), this.parts().flatMap(({ slots }) => slots)];
    const there = all.filter(({ place }) => place && trip?.cities.includes(place.city)).flatMap(({ enter, exit }): readonly LngLat[] => { const at = enter ?? exit; return at ? [at] : []; });
    const other = all.flatMap(({ enter, exit }): readonly LngLat[] => { const at = enter ?? exit; return at ? [at] : []; });
    const lines = this.focus() ? this.lines().features.filter(({ id }) => !there.length || id.startsWith('way')).flatMap(({ geometry }) => geometry.coordinates.map((at) => [at[0], at[1]] as LngLat)) : [];
    const found = [...(there.length ? there : other), ...lines, ...this.beds().map(({ at }) => at)];
    return found.length ? found : trip?.cities.map((city) => this.atlas.city(city).at) ?? [];
  });

  protected press(id: string): void {
    if (this.quiet()) return;
    this.atlas.selected.set(this.atlas.selected() === id ? null : id);
  }
}
