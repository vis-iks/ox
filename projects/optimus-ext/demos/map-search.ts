import { Component, signal } from '@angular/core';
import type { MapPlace } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import { OxMapSearch, OxMapSearchRow } from 'optimus-ext/map-search';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';
const PLACES: readonly MapPlace[] = [
  { id: 'dam', title: 'Dam Square', subtitle: 'Square · Centrum', category: 'Places', icon: 'pi pi-star', position: [4.8932, 52.3731] },
  { id: 'rijks', title: 'Rijksmuseum', subtitle: 'Museum · Oud-Zuid', category: 'Places', icon: 'pi pi-building', position: [4.8852, 52.36] },
  { id: 'vondel', title: 'Vondelpark', subtitle: 'Park · Oud-West', category: 'Places', icon: 'pi pi-sun', position: [4.8685, 52.3579] },
  { id: 'a1', title: 'Museumplein 6', subtitle: '1071 DJ Amsterdam', category: 'Addresses', position: [4.8795, 52.3563] },
  { id: 'a2', title: 'Damrak 1', subtitle: '1012 LG Amsterdam', category: 'Addresses', position: [4.8985, 52.3775] },
];

/** The answer to a search: what contains the text, after a short wait as a server would take. */
function answer(text: string): readonly MapPlace[] {
  const words = text.toLowerCase().split(/\s+/);
  return PLACES.filter((place) => words.every((word) => place.title.toLowerCase().includes(word)));
}

/**
 * Basic
 * The box reports the text after a pause (`onSearch`); you answer with `results`. Arrows move through the list, Enter picks, Escape closes.
 */
@Component({
  selector: 'ox-demo-map-search-basic',
  imports: [OxMapSearch],
  template: `
    <ox-map-search [results]="results()" [loading]="loading()" (onSearch)="ask($event)" (onSelect)="picked.set($event.title)" />
    <p>{{ picked() ? 'Picked ' + picked() : 'Type "mu" or "dam".' }}</p>
  `,
})
export class MapSearchBasicDemo {
  readonly results = signal<readonly MapPlace[]>([]);
  readonly loading = signal(false);
  readonly picked = signal('');
  ask(text: string): void {
    this.loading.set(!!text);
    setTimeout(() => {
      this.results.set(text ? answer(text) : []);
      this.loading.set(false);
    }, 300);
  }
}

/**
 * On a map
 * Inside `ox-map` a pick flies the map to the place, and the distance is from the map's centre. `recent` is what an empty box offers.
 */
@Component({
  selector: 'ox-demo-map-search-map',
  imports: [OxMap, OxMapSearch],
  template: `
    <ox-map [basemap]="basemap" [camera]="{ center: [4.8952, 52.3702], zoom: 12 }">
      <ox-map-search oxCorner="top-left" [results]="results()" [recent]="recent" (onSearch)="results.set(answer($event))" />
    </ox-map>
  `,
})
export class MapSearchMapDemo {
  readonly basemap = STREETS;
  readonly results = signal<readonly MapPlace[]>([]);
  readonly recent = [PLACES[0], PLACES[3]];
  readonly answer = answer;
}

/**
 * Template
 * `oxMapSearchRow` draws what is inside a row; the option, its keys and its selection stay the component's.
 */
@Component({
  selector: 'ox-demo-map-search-template',
  imports: [OxMapSearch, OxMapSearchRow],
  template: `
    <ox-map-search [results]="results()" (onSearch)="results.set(answer($event))">
      <ng-template oxMapSearchRow let-place let-distance="distance">
        <strong>{{ place.title }}</strong>
        <span style="margin-inline-start: auto">{{ place.category }}{{ distance ? ' · ' + distance : '' }}</span>
      </ng-template>
    </ox-map-search>
  `,
})
export class MapSearchTemplateDemo {
  readonly results = signal<readonly MapPlace[]>([]);
  readonly answer = answer;
}
