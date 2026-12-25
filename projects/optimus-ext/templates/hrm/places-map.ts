import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { type LngLat, boxOf } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import { OxMapCallout } from 'optimus-ext/map-callout';
import { OxMapControls } from 'optimus-ext/map-controls';
import { OxMapGeojson } from 'optimus-ext/map-layers';
import { OxMapLegend } from 'optimus-ext/map-legend';
import { type MapMarkerItem, OxMapMarkers } from 'optimus-ext/map-markers';
import { LOOK } from './look';
import type { Spot } from './model';
import { Office } from './office';
import { Faces } from './parts';

export type PlaceKind = 'site' | 'home' | 'former' | 'lease';
/** Something on the map: who it is for is up to the page that shows it. */
export interface MapPlace {
  readonly id: string;
  readonly kind: PlaceKind;
  readonly name: string;
  readonly text: string;
  readonly more?: string;
  readonly spot: Spot;
  readonly people?: readonly string[];
}
export const PLACE_KINDS: Readonly<Record<PlaceKind, { readonly name: string; readonly icon: string; readonly color: string }>> = {
  site: { name: 'Where we work', icon: 'pi-building', color: 'var(--p-primary-color)' },
  home: { name: 'Home', icon: 'pi-home', color: 'var(--p-teal-600)' },
  former: { name: 'Earlier jobs', icon: 'pi-briefcase', color: 'var(--p-violet-500)' },
  lease: { name: 'Lease garages', icon: 'pi-car', color: 'var(--p-orange-500)' },
};
type LibreMap = { fitBounds(bounds: [LngLat, LngLat], options: object): unknown; easeTo(options: object): unknown };

/** Places on a map with a legend that switches kinds on and off, and a card for the one you press. */
@Component({
  selector: 'ox-hrm-map',
  imports: [Faces, OxMap, OxMapCallout, OxMapControls, OxMapGeojson, OxMapLegend, OxMapMarkers],
  template: `
    <ox-map [ariaLabel]="label()" [basemap]="office.basemap()" [bounds]="$any(area())" [options]="{ fitBoundsOptions: { padding: 56, maxZoom: 13 } }" (onReady)="map.set($any($event))">
      @if (ways()) { <ox-map-geojson layerId="ways" slot="lines" color="var(--p-text-muted-color)" [dash]="[2, 2]" [data]="ways()!" /> }
      <ox-map-markers [clusterRadius]="24" [clusterMaxZoom]="11" [ariaLabel]="label()" [items]="items()" [selectedId]="open()" (onSelect)="pick($event.id)" />
      @if (now(); as own) {
        <ox-map-callout closable interactive width="15rem" [position]="$any(own.spot)" (onClose)="open.set(null)">
          <strong>{{ own.name }}</strong><p class="muted small">{{ own.text }}</p>@if (own.more) { <p class="small">{{ own.more }}</p> }@if (own.people?.length) { <ox-hrm-faces [ids]="own.people!" [most]="6" /> }
        </ox-map-callout>
      }
      <ox-map-controls oxCorner="top-right" [locate]="false" />
      @if (kinds().length > 1) { <ox-map-legend oxCorner="bottom-left" [entries]="$any(kinds())" [(hidden)]="hidden" (onToggle)="fit()" /> }
    </ox-map>
  `,
  styles: [LOOK, `:host { display: block; min-height: 20rem; } ox-map { height: 100%; } ox-hrm-faces { margin-top: 0.5rem; } strong { font-weight: 600; }`],
})
export class PlacesMap {
  protected readonly office = inject(Office);
  readonly places = input.required<readonly MapPlace[]>();
  readonly label = input('Places');
  /** Kinds that are off at first. */
  readonly off = input<readonly PlaceKind[]>([]);
  /** Draws a line from here to every place where they work. */
  readonly from = input<Spot | null>(null);
  protected readonly map = signal<LibreMap | null>(null);
  protected readonly hidden = linkedSignal<readonly string[]>(() => this.off());
  readonly open = signal<string | null>(null);
  protected readonly shown = computed(() => this.places().filter(({ kind }) => !this.hidden().includes(kind)));
  protected readonly items = computed<readonly MapMarkerItem[]>(() => this.shown().map(({ id, kind, name, spot }) => ({ id, position: spot, label: name, icon: PLACE_KINDS[kind].icon, color: PLACE_KINDS[kind].color })));
  protected readonly now = computed(() => this.shown().find(({ id }) => id === this.open()));
  protected readonly area = computed(() => boxOf(this.shown().map(({ spot }) => spot)));
  protected readonly kinds = computed(() => (Object.keys(PLACE_KINDS) as PlaceKind[]).filter((kind) => this.places().some((own) => own.kind === kind)).map((id) => ({ id, label: PLACE_KINDS[id].name, symbol: 'icon', icon: PLACE_KINDS[id].icon, color: PLACE_KINDS[id].color, switchable: true })));
  protected readonly ways = computed(() => {
    const from = this.from();
    const to = this.shown().filter(({ kind }) => kind === 'site');
    if (!from || !to.length || this.hidden().includes('home')) return null;
    return { type: 'FeatureCollection' as const, features: to.map(({ id, spot }) => ({ type: 'Feature' as const, id, properties: {}, geometry: { type: 'LineString' as const, coordinates: [[...from], [...spot]] } })) };
  });

  /** Shows a place, from a list beside the map. */
  show(id: string): void {
    const own = this.places().find((place) => place.id === id);
    if (!own) return;
    this.hidden.update((all) => all.filter((kind) => kind !== own.kind));
    this.open.set(id);
    this.map()?.easeTo({ center: own.spot, zoom: 12.5 });
  }
  protected pick(id: string): void {
    this.open.set(this.open() === id ? null : id);
  }
  protected fit(): void {
    // After the legend has changed what is shown.
    setTimeout(() => this.area() && this.map()?.fitBounds(this.area() as unknown as [LngLat, LngLat], { padding: 56, maxZoom: 13 }));
  }
}
