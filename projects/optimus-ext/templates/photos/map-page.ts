import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { boxOf } from 'optimus-ext/geo';
import { type MapView, OxMap } from 'optimus-ext/map';
import { OxMapControls } from 'optimus-ext/map-controls';
import { OxMapMarker, OxMapMarkerContent } from 'optimus-ext/map-markers';
import { OxPeriodBrush } from 'optimus-ext/period-brush';
import { Desk } from './desk';
import { PhotoGrid } from './grid';
import { Library } from './library';
import { LOOK } from './look';
import type { Photo } from './model';
import { type Heap, heapsOf } from './near';
import { Nothing } from './nothing';
import { Picture } from './parts';
import { count, listed, number } from './words';

const monthOf = (at: Date): string => `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}`;
interface Corners { readonly west: number; readonly south: number; readonly east: number; readonly north: number }

/** Where everything was taken. Photos that would cover each other become one picture with a number; the list beside the map shows what is in view. */
@Component({
  selector: 'ox-photos-map',
  imports: [Button, Nothing, OxMap, OxMapControls, OxMapMarker, OxMapMarkerContent, OxPeriodBrush, PhotoGrid, Picture],
  template: `
    <div class="map">
      <ox-map flush ariaLabel="Map of your photos" [basemap]="desk.basemap()" [(camera)]="camera" [bounds]="$any(area)" [options]="{ fitBoundsOptions: { padding: { top: 60, right: 60, bottom: 190, left: 60 } }, minZoom: 1.5, renderWorldCopies: false }" (onReady)="ready($event)" (onMapClick)="open.set(null)">
        <ox-map-controls oxCorner="top-right" [fullscreen]="false" [compass]="false" />
        @for (heap of heaps(); track heap.key) {
          <!-- The map takes a marker out of the page to place it. What stays behind here keeps the order. -->
          <div class="kept"><ox-map-marker [position]="[heap.lng, heap.lat]" [label]="nameOf(heap)"><ng-template oxMapMarkerContent><button type="button" class="heap" tabindex="0" [class.on]="open()?.key === heap.key" [attr.aria-label]="nameOf(heap)" [title]="nameOf(heap)" (click)="$event.stopPropagation(); pick(heap)"><ox-photos-picture [photo]="heap.photos[0]" /><span>{{ number(heap.photos.length) }}</span></button></ng-template></ox-map-marker></div>
        }
      </ox-map>
      <div class="when"><ox-period-brush ariaLabel="When" [buckets]="months()" [(from)]="from" [(until)]="until" /></div>
    </div>
    <aside aria-label="Photos in view">
      <header><div class="grow"><h2 class="cut">{{ title() }}</h2><p class="muted small" role="status">{{ many() }}</p></div>@if (open()) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-times" label="All in view" (onClick)="open.set(null)" /> }</header>
      <ox-photos-grid name="Photos in view" groupBy="month" [rowHeight]="110" [photos]="listing()"><ox-photos-nothing empty icon="pi pi-map" title="No photos here" text="Move the map, or choose a longer time." /></ox-photos-grid>
    </aside>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr) minmax(20rem, 26rem); height: 100%; }
    .kept { display: contents; }
    .map { position: relative; min-width: 0; min-height: 0; }
    ox-map { height: 100%; }
    .when { position: absolute; inset: auto 1rem 1rem; z-index: 2; max-width: 30rem; padding: 0.625rem 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-overlay-popover-border-radius); background: var(--p-content-background); box-shadow: var(--p-overlay-popover-shadow); }
    .heap { position: relative; display: block; width: 3.75rem; height: 3.75rem; padding: 0; border: 2px solid var(--p-content-background); border-radius: var(--p-border-radius-xl); background: var(--p-content-background); box-shadow: 0 2px 8px rgb(0 0 0 / 0.35); cursor: pointer; }
    .heap ox-photos-picture { width: 100%; height: 100%; border-radius: calc(var(--p-border-radius-xl) - 2px); }
    .heap span { position: absolute; inset: -0.5rem -0.5rem auto auto; min-width: 1.25rem; padding: 0.0625rem 0.375rem; box-sizing: border-box; border-radius: 1rem; background: var(--p-primary-color); color: var(--p-primary-contrast-color); font: inherit; font-size: 0.75rem; font-weight: 600; line-height: 1.125rem; text-align: center; }
    .heap:hover, .heap.on { border-color: var(--p-primary-color); }
    .heap:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    aside { display: flex; flex-direction: column; min-width: 0; min-height: 0; border-inline-start: 1px solid var(--p-content-border-color); }
    header { display: flex; align-items: center; gap: 0.5rem; padding: 0.875rem 1rem 0.5rem; }
    ox-photos-grid { flex: 1; --pad: 1rem; }
    @container (max-width: 52rem) { :host { grid-template: minmax(0, 11fr) minmax(0, 9fr) / minmax(0, 1fr); } aside { border: 0; border-top: 1px solid var(--p-content-border-color); } .when { inset: auto 0.5rem 0.5rem; } }
  `],
})
export class MapPage {
  protected readonly desk = inject(Desk);
  private readonly library = inject(Library);
  protected readonly number = number;
  protected readonly nameOf = (heap: Heap): string => `${listed(heap.spots.length > 3 ? [...heap.spots.slice(0, 2), `${heap.spots.length - 2} more places`] : heap.spots)}, ${count(heap.photos.length, 'photo')}`;
  private readonly placed = computed(() => this.library.live().filter(({ spot, archived }) => spot && !archived));
  /** Where most of them are: a journey far away does not push the rest into a corner. */
  protected readonly area = boxOf(this.placed().map(({ spot }): [number, number] => [spot!.lng, spot!.lat]));
  protected readonly camera = signal<MapView | null>(null);
  private readonly corners = signal<Corners | null>(null);
  protected readonly from = signal<string | null>(null);
  protected readonly until = signal<string | null>(null);

  protected readonly months = computed(() => {
    const all = new Map<string, number>();
    for (const { at } of this.placed()) all.set(monthOf(at), (all.get(monthOf(at)) ?? 0) + 1);
    const keys = [...all.keys()].sort();
    const first = keys[0]?.split('-').map(Number) ?? [2020, 1];
    // Every month has a column, also one without photos.
    const long = keys.length ? (Number(keys.at(-1)!.slice(0, 4)) - first[0]) * 12 + Number(keys.at(-1)!.slice(5)) - first[1] + 1 : 0;
    return Array.from({ length: long }, (_, at) => { const day = new Date(first[0], first[1] - 1 + at, 1); const key = monthOf(day); return { key, label: day.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }), count: all.get(key) ?? 0 }; });
  });
  private readonly inTime = computed(() => { const [from, until] = [this.from(), this.until()]; return from || until ? this.placed().filter(({ at }) => { const own = monthOf(at); return (!from || own >= from) && (!until || own <= until); }) : this.placed(); });
  private readonly zoom = computed(() => Math.round((this.camera()?.zoom ?? 3.4) * 4) / 4);
  /** Only what is on screen, and a little around it: nearby, every photo is a place of its own. */
  protected readonly heaps = computed(() => {
    const box = this.corners();
    if (!box || this.zoom() < 6) return heapsOf(this.inTime(), this.zoom());
    const [x, y] = [(box.east - box.west) * 0.2, (box.north - box.south) * 0.2];
    return heapsOf(this.inTime().filter(({ spot }) => spot!.lng > box.west - x && spot!.lng < box.east + x && spot!.lat > box.south - y && spot!.lat < box.north + y), this.zoom());
  });
  /** The heap whose photos are listed. It is let go when the map changes so much that it no longer exists. */
  protected readonly open = linkedSignal<readonly Heap[], Heap | null>({ source: this.heaps, computation: (heaps, before) => heaps.find(({ key, photos }) => key === before?.value?.key && photos.length === before.value.photos.length) ?? null });
  protected readonly listing = computed<readonly Photo[]>(() => {
    const [open, box] = [this.open(), this.corners()];
    return open ? open.photos : box ? this.inTime().filter(({ spot }) => spot!.lng >= box.west && spot!.lng <= box.east && spot!.lat >= box.south && spot!.lat <= box.north) : this.inTime();
  });
  protected readonly title = computed(() => { const open = this.open(); return open ? listed(open.spots.length > 2 ? [open.spots[0], `${open.spots.length - 1} more`] : open.spots) : 'In view'; });
  protected readonly many = computed(() => count(this.listing().length, 'photo'));
  private readonly zoomTo = signal<(heap: Heap) => void>(() => undefined);

  protected ready(map: { getBounds: () => { getWest: () => number; getSouth: () => number; getEast: () => number; getNorth: () => number }; on: (event: 'moveend', run: () => void) => unknown; getZoom: () => number; easeTo: (to: { center: [number, number]; zoom: number }) => unknown }): void {
    const look = (): void => { const box = map.getBounds(); this.corners.set({ west: box.getWest(), south: box.getSouth(), east: box.getEast(), north: box.getNorth() }); };
    map.on('moveend', look);
    look();
    this.zoomTo.set(({ lng, lat }) => map.easeTo({ center: [lng, lat], zoom: Math.min(14, map.getZoom() + 2.5) }));
  }
  /** Shows the photos of a heap. When it holds several places, the map goes closer until they come apart. */
  protected pick(heap: Heap): void {
    if (heap.spots.length > 1 && this.zoom() < 13) this.zoomTo()(heap);
    else this.open.set(heap);
  }
}
