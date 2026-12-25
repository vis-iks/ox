import { Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxMap } from 'optimus-ext/map';
import { OxMapMarker, OxMapMarkerContent } from 'optimus-ext/map-markers';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Photo } from './model';

/** Where a photo was taken, in words and on a small map. */
@Component({
  selector: 'ox-photos-info-place',
  imports: [Button, OxMap, OxMapMarker, OxMapMarkerContent],
  template: `
    @if (photo().spot; as spot) {
      <div class="row"><i class="pi pi-map-marker" aria-hidden="true"></i><button type="button" class="plain grow" [disabled]="fixed() && desk.place().link" (click)="desk.search(spot.town)"><span>{{ spot.name }}</span><span class="muted small">{{ spot.name === spot.town ? spot.country : spot.town + ', ' + spot.country }}</span></button>@if (!fixed()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-pencil" ariaLabel="Change place" title="Change place" (onClick)="desk.placing.set([photo().id])" /> }</div>
      <ox-map [ariaLabel]="'Map of ' + spot.name" [interactive]="false" [basemap]="desk.basemap()" [camera]="camera()"><ox-map-marker [position]="camera()!.center" [label]="spot.name"><ng-template oxMapMarkerContent><i class="pi pi-map-marker pin" aria-hidden="true"></i></ng-template></ox-map-marker></ox-map>
    } @else if (!fixed()) { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-map-marker" label="Add a place" (onClick)="desk.placing.set([photo().id])" /> }
  `,
  styles: [LOOK, `
    :host { display: grid; gap: 0.5rem; }
    .row { display: flex; align-items: flex-start; gap: 0.75rem; }
    .row > i { flex: none; width: 1.25rem; margin-top: 0.25rem; text-align: center; color: var(--p-text-muted-color); }
    .plain { display: grid; }
    .plain:disabled { cursor: default; }
    ox-map { height: 9rem; }
    .pin { color: var(--p-primary-color); font-size: 1.75rem; filter: drop-shadow(0 1px 2px rgb(0 0 0 / 0.4)); }
  `],
})
export class InfoPlace {
  protected readonly desk = inject(Desk);
  readonly photo = input.required<Photo>();
  readonly fixed = input(false, { transform: booleanAttribute });
  protected readonly camera = computed(() => { const spot = this.photo().spot; return spot ? { center: [spot.lng, spot.lat] as [number, number], zoom: 12 } : null; });
}
