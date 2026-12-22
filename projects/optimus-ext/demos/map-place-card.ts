import { Component, signal } from '@angular/core';
import type { MapPlace } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import { type MapPlaceAction, OxMapPlaceCard, OxMapPlaceCardSections } from 'optimus-ext/map-place-card';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';
const PLACE: MapPlace = {
  id: 'rijks',
  title: 'Rijksmuseum',
  subtitle: 'Museum · Oud-Zuid',
  icon: 'pi pi-building',
  address: 'Museumstraat 1, 1071 XX Amsterdam',
  position: [4.8852, 52.36],
  distance: 1250,
  href: '#rijksmuseum',
};
const ACTIONS: readonly MapPlaceAction[] = [
  { id: 'directions', label: 'Directions', icon: 'pi pi-directions', primary: true },
  { id: 'save', label: 'Save', icon: 'pi pi-star', primary: true },
  { id: 'share', label: 'Share', icon: 'pi pi-share-alt' },
  { id: 'report', label: 'Report a problem', icon: 'pi pi-flag' },
];
const FACTS = [
  { icon: 'pi pi-clock', text: 'Open until 17:00' },
  { icon: 'pi pi-phone', text: '020 674 7000', href: 'tel:0206747000' },
  { icon: 'pi pi-globe', text: 'rijksmuseum.nl', href: 'https://www.rijksmuseum.nl' },
];

/**
 * Basic
 * The full card: icon, title as a link, address, coordinates with a copy button, distance and facts. The primary actions are buttons, the rest wait behind the dots.
 */
@Component({
  selector: 'ox-demo-map-place-card-basic',
  imports: [OxMapPlaceCard],
  template: `
    <ox-map-place-card [place]="place" [facts]="facts" [actions]="actions" [closable]="true" (onAction)="last.set($event.label)" />
    <p>{{ last() ? 'Pressed ' + last() : 'Press an action.' }}</p>
  `,
})
export class MapPlaceCardBasicDemo {
  readonly place = PLACE;
  readonly facts = FACTS;
  readonly actions = ACTIONS;
  readonly last = signal('');
}

/**
 * In a map
 * The compact card is a popup: click the map for a bare point that asks "What's here?" and shows a skeleton while the answer is on its way.
 */
@Component({
  selector: 'ox-demo-map-place-card-map',
  imports: [OxMap, OxMapPlaceCard],
  template: `
    <ox-map [basemap]="basemap" [camera]="{ center: [4.8852, 52.36], zoom: 14 }" (onMapClick)="drop($event.position)">
      <ox-map-place-card
        oxCorner="top-left"
        mode="compact"
        [place]="place()"
        [point]="point()"
        [loading]="loading()"
        [lookingUp]="loading()"
        [actions]="actions"
        [closable]="true"
        (onWhatsHere)="ask()"
        (onClose)="place.set(null)"
      />
    </ox-map>
  `,
})
export class MapPlaceCardMapDemo {
  readonly basemap = STREETS;
  readonly actions = ACTIONS.slice(0, 2);
  readonly place = signal<MapPlace | null>(PLACE);
  readonly point = signal(false);
  readonly loading = signal(false);
  drop(position: MapPlace['position']): void {
    this.point.set(true);
    this.place.set({ id: 'pin', title: '', position });
  }
  ask(): void {
    this.loading.set(true);
    setTimeout(() => {
      this.point.set(false);
      this.loading.set(false);
      this.place.set({ ...PLACE, position: this.place()?.position ?? PLACE.position });
    }, 800);
  }
}

/**
 * Template
 * `oxMapPlaceCardSections` adds your own sections between the facts and the actions, and gets the place and the card's mode.
 */
@Component({
  selector: 'ox-demo-map-place-card-template',
  imports: [OxMapPlaceCard, OxMapPlaceCardSections],
  template: `
    <ox-map-place-card [place]="place" [showCoordinates]="false">
      <ng-template oxMapPlaceCardSections let-place>
        <strong>Opening hours</strong>
        <span>Every day 09:00 to 17:00 · {{ place.title }}</span>
      </ng-template>
    </ox-map-place-card>
  `,
})
export class MapPlaceCardTemplateDemo {
  readonly place = PLACE;
}
