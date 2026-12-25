import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import type { LngLat } from 'optimus-ext/geo';
import { OxMap, type MapView } from 'optimus-ext/map';
import { OxMapControls } from 'optimus-ext/map-controls';
import { OxMapMarker, OxMapMarkerContent } from 'optimus-ext/map-markers';
import { Desk } from './desk';
import { Finder } from './finder';
import { GivesBack } from './keyboard';
import { Library } from './library';
import { LOOK } from './look';
import type { Spot } from './model';
import { nearest } from './near';
import { Picked } from './picked';
import { count } from './words';

/** Another place: one you were before, or a point on the map with a name of your own. */
@Component({
  selector: 'ox-photos-place-dialog',
  imports: [Button, Dialog, FormsModule, GivesBack, InputText, OxMap, OxMapControls, OxMapMarker, OxMapMarkerContent],
  template: `
    <p-dialog closeAriaLabel="Close" header="Change place" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(44rem, calc(100vw - 2rem))' }" [visible]="!!desk.placing()" (visibleChange)="desk.placing.set(null)">
      @if (desk.placing()) {
        <form class="two" (ngSubmit)="save()">
          <div class="side">
            <input pInputText fluid name="find" autocomplete="off" aria-label="Find a place you were before" placeholder="Find a place you were before" [ngModel]="words()" (ngModelChange)="words.set($event)" />
            <ul>@for (own of found(); track own.spot.name) { <li><button type="button" class="plain" [attr.aria-pressed]="spot()?.name === own.spot.name" (click)="choose(own.spot)"><span class="cut">{{ own.spot.name }}</span><span class="cut muted small">{{ own.spot.town }}, {{ own.spot.country }}</span></button></li> } @empty { <li class="muted small">You were never there. Press on the map instead.</li> }</ul>
          </div>
          <div class="stack">
            <ox-map ariaLabel="Press where it was" cursor="crosshair" [basemap]="desk.basemap()" [(camera)]="camera" (onMapClick)="pin($event.position)">
              <ox-map-controls oxCorner="top-right" [fullscreen]="false" [compass]="false" />
              @if (spot(); as own) { <ox-map-marker draggable [position]="[own.lng, own.lat]" [label]="own.name" (onDragEnd)="pin($event)"><ng-template oxMapMarkerContent><i class="pi pi-map-marker pin" aria-hidden="true"></i></ng-template></ox-map-marker> }
            </ox-map>
            @if (spot(); as own) { <div class="field"><label for="photos-place-name">Name of this place</label><input pInputText fluid id="photos-place-name" name="name" autocomplete="off" [ngModel]="own.name" (ngModelChange)="spot.set({ name: $event, town: own.town, country: own.country, lat: own.lat, lng: own.lng })" /><span class="muted small">Near {{ own.town }}, {{ own.country }}</span></div> }
          </div>
          <button type="submit" hidden></button>
        </form>
      }
      <ng-template #footer>@if (has()) { <p-button class="first" severity="secondary" [text]="true" label="Remove the place" (onClick)="remove()" /> }<p-button severity="secondary" [text]="true" label="Cancel" (onClick)="desk.placing.set(null)" /><p-button [label]="'Save for ' + many()" [disabled]="!spot()?.name?.trim()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    .two { display: grid; grid-template-columns: 15rem minmax(0, 1fr); gap: 1.25rem; }
    .side { display: grid; grid-template-rows: auto minmax(0, 1fr); gap: 0.5rem; }
    .side ul { height: 21rem; overflow: auto; }
    .side button { display: grid; box-sizing: border-box; width: 100%; padding: 0.375rem 0.625rem; }
    .side button:hover { background: var(--p-content-hover-background); }
    .side [aria-pressed='true'] { background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .side [aria-pressed='true'] .muted { color: inherit; }
    .side .small { padding-block: 0; }
    ox-map { height: 17rem; }
    .pin { color: var(--p-primary-color); font-size: 2rem; filter: drop-shadow(0 1px 2px rgb(0 0 0 / 0.4)); }
    .first { margin-inline-end: auto; }
    @media (max-width: 40rem) { .two { grid-template-columns: minmax(0, 1fr); } .side ul { height: 9rem; } ox-map { height: 12rem; } }
  `],
})
export class PlaceDialog {
  protected readonly desk = inject(Desk);
  private readonly library = inject(Library);
  private readonly finder = inject(Finder);
  private readonly picked = inject(Picked);
  private readonly photos = computed(() => this.library.of(this.desk.placing() ?? []).filter(({ owner }) => owner === 'me'));
  protected readonly words = linkedSignal<unknown, string>({ source: this.desk.placing, computation: () => '' });
  protected readonly spot = linkedSignal<Spot | null>(() => this.photos().find(({ spot }) => spot)?.spot ?? null);
  protected readonly camera = linkedSignal<unknown, MapView | null>({ source: this.desk.placing, computation: () => { const own = this.photos().find(({ spot }) => spot)?.spot; return own ? { center: [own.lng, own.lat], zoom: 11 } : { center: [7, 51], zoom: 3 }; } });
  protected readonly has = computed(() => this.photos().some(({ spot }) => spot));
  protected readonly many = computed(() => count(this.photos().length, 'photo'));
  private readonly spots = computed(() => this.finder.many().spots.map(({ photos }) => ({ spot: photos[0].spot! })));
  protected readonly found = computed(() => { const words = this.words().trim().toLowerCase(); return this.spots().filter(({ spot }) => `${spot.name} ${spot.town} ${spot.country}`.toLowerCase().includes(words)); });

  protected choose(spot: Spot): void {
    this.spot.set(spot);
    this.camera.set({ center: [spot.lng, spot.lat], zoom: 12 });
  }
  /** A point on the map gets the town of the nearest place we know. Your server can look up the real one. */
  protected pin([lng, lat]: LngLat): void {
    const near = nearest(this.spots().map(({ spot }) => spot), lng, lat);
    this.spot.set({ name: near && near.away < 0.4 ? near.spot.name : 'A place on the map', town: near?.spot.town ?? '', country: near?.spot.country ?? '', lat, lng });
  }
  protected save(): void {
    const own = this.spot();
    if (own?.name.trim()) this.set({ ...own, name: own.name.trim() });
  }
  protected remove(): void {
    this.set(undefined);
  }
  private set(spot: Spot | undefined): void {
    this.library.setSpot(this.photos().map(({ id }) => id), spot);
    this.desk.placing.set(null);
    this.picked.clear();
  }
}
