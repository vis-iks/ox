import { Component, effect, inject, input, model, output, untracked, viewChild } from '@angular/core';
import { type LngLat, boxOf } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import { OxMapControls } from 'optimus-ext/map-controls';
import { OxMapMarker } from 'optimus-ext/map-markers';
import { injectScreen } from 'optimus-ext/app-shell';
import { Desk } from './desk';

/** A place on the map, with a number or an icon in it. */
export interface Pin {
  readonly id: string;
  readonly at: LngLat;
  readonly label: string;
  readonly color: string;
  readonly number?: number;
  readonly icon?: string;
}

/** A few places on a map that always shows all of them: where you have been, or what is in a guide. */
@Component({
  selector: 'ox-trips-places-map',
  imports: [OxMap, OxMapControls, OxMapMarker],
  template: `
    <ox-map [basemap]="desk.basemap()" [camera]="{ center: pins()[0]?.at ?? [4.9, 52.37], zoom: 10 }" [ariaLabel]="label()">
      @for (own of pins(); track own.id) {
        <div>
          <ox-map-marker [position]="own.at" [class.lit]="lit() === own.id">
            <button type="button" [style.--color]="own.color" [attr.aria-label]="own.label" [title]="own.label" (click)="onPick.emit(own.id)" (pointerenter)="lit.set(own.id)" (pointerleave)="lit.set(null)" (focus)="lit.set(own.id)" (blur)="lit.set(null)">@if (own.number) { {{ own.number }} } @else { <i [class]="own.icon" aria-hidden="true"></i> }</button>
          </ox-map-marker>
        </div>
      }
      @if (!screen.phone()) { <ox-map-controls oxCorner="bottom-right" [locate]="false" [compass]="false" [fullscreen]="false" /> }
    </ox-map>
  `,
  styles: `
    :host { display: block; height: 100%; }
    ox-map { display: block; height: 100%; }
    .lit { z-index: 3; }
    button { display: grid; place-items: center; width: 1.875rem; height: 1.875rem; padding: 0; border: 2px solid #fff; border-radius: 50%; background: var(--color); box-shadow: 0 1px 4px rgb(0 0 0 / 35%); color: #fff; font: inherit; font-size: 0.8125rem; font-weight: 700; line-height: 1; cursor: pointer; transition: scale 150ms; }
    .lit button { scale: 1.25; }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    i { font-size: 0.8125rem; }
    @media (prefers-reduced-motion: reduce) { button { transition: none; } }
  `,
})
export class PlacesMap {
  protected readonly desk = inject(Desk);
  protected readonly screen = injectScreen();
  readonly pins = input.required<readonly Pin[]>();
  readonly label = input.required<string>();
  /** The place under the pointer, here or in the list beside the map. */
  readonly lit = model<string | null>(null);
  readonly onPick = output<string>();
  private readonly map = viewChild.required(OxMap);

  constructor() {
    let shown = '';
    effect(() => {
      const [map, positions] = [this.map(), this.pins().map(({ at }) => at)];
      const [box, key] = [boxOf(positions), positions.join(' ')];
      if (!map.map() || !box || key === shown) return;
      const first = !shown;
      shown = key;
      const [[west, south], [east, north]] = box;
      untracked(() => setTimeout(() => map.controller.frameCamera({ center: [(west + east) / 2, (south + north) / 2], zoom: 13, bounds: positions.length > 1 ? box : null }, { inset: { top: 48, right: 48, bottom: 48, left: 48 }, maxZoom: 15, ...(first ? { duration: 0 } : {}) })));
    });
  }
}
