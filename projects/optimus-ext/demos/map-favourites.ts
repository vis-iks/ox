import { Component, signal } from '@angular/core';
import type { MapPlace } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import {
  type FavouriteChange,
  type FavouriteItem,
  type FavouriteList,
  type FavouriteToggle,
  type FavouriteView,
  OxMapFavouriteButton,
  OxMapFavourites,
  OxMapFavouritesRow,
} from 'optimus-ext/map-favourites';
import { applyReorder } from 'optimus-ext/reorder-list';

const STREETS = 'https://tiles.openfreemap.org/styles/liberty';
const LISTS: readonly FavouriteList[] = [
  { id: 'eat', name: 'Eat and drink', color: 'var(--p-orange-500)', icon: 'pi pi-heart' },
  { id: 'see', name: 'To see', color: 'var(--p-blue-500)', icon: 'pi pi-bookmark' },
];
const ITEMS: readonly FavouriteItem[] = [
  { id: 'cafe', title: 'Café Central', subtitle: 'Cafe · Centrum', position: [4.8932, 52.3731], lists: ['eat'] },
  { id: 'rijks', title: 'Rijksmuseum', subtitle: 'Museum · Oud-Zuid', position: [4.8852, 52.36], lists: ['see'], icon: 'pi pi-building' },
  { id: 'vondel', title: 'Vondelpark', subtitle: 'Park · Oud-West', position: [4.8685, 52.3579], lists: ['see', 'eat'], icon: 'pi pi-sun' },
];
const VIEWS: readonly FavouriteView[] = [{ id: 'v1', name: 'Canal ring', camera: { center: [4.8952, 52.3702], zoom: 14 } }];

/**
 * Basic
 * Your data goes in and every change comes out: remove a place and the panel offers an undo (`onUndo`) for a few seconds. Lists drag, or move with Alt and the arrow keys.
 */
@Component({
  selector: 'ox-demo-map-favourites-basic',
  imports: [OxMapFavourites],
  template: `
    <ox-map-favourites
      [items]="items()"
      [lists]="lists()"
      [views]="views()"
      (onRemove)="remove($event)"
      (onUndo)="undo($event)"
      (onListMove)="lists.set(move(lists(), $event))"
      (onListCreate)="lists.set([...lists(), { id: 'l' + lists().length, name: $event.name, color: $event.color, icon: $event.icon }])"
      (onListChange)="lists.set(rename(lists(), $event))"
      (onViewSave)="views.set([...views(), { id: 'v' + views().length, name: $event.name, camera: $event.camera }])"
    />
  `,
})
export class MapFavouritesBasicDemo {
  readonly items = signal(ITEMS);
  readonly lists = signal(LISTS);
  readonly views = signal(VIEWS);
  private gone: FavouriteItem | FavouriteList | FavouriteView | undefined;
  readonly move = applyReorder<FavouriteList>;
  rename(lists: readonly FavouriteList[], change: { id: string | null; name: string; color: string; icon: string }): readonly FavouriteList[] {
    return lists.map((list) => (list.id === change.id ? { ...list, name: change.name, color: change.color, icon: change.icon } : list));
  }
  remove(change: FavouriteChange): void {
    if (change.kind === 'place') {
      this.gone = this.items().find((item) => item.id === change.id);
      this.items.update((items) => items.filter((item) => item.id !== change.id));
    } else if (change.kind === 'view') {
      this.gone = this.views().find((view) => view.id === change.id);
      this.views.update((views) => views.filter((view) => view.id !== change.id));
    } else {
      this.gone = this.lists().find((list) => list.id === change.id);
      this.lists.update((lists) => lists.filter((list) => list.id !== change.id));
    }
  }
  undo(change: FavouriteChange): void {
    if (!this.gone) return;
    if (change.kind === 'place') this.items.update((items) => [...items, this.gone as FavouriteItem]);
    else if (change.kind === 'view') this.views.update((views) => [...views, this.gone as FavouriteView]);
    else this.lists.update((lists) => [...lists, this.gone as FavouriteList]);
  }
}

/**
 * On a map
 * Inside `ox-map` a picked place or view moves the map, and "Save this view" takes the map's camera. The star saves the place in the list you choose.
 */
@Component({
  selector: 'ox-demo-map-favourites-map',
  imports: [OxMap, OxMapFavourites, OxMapFavouriteButton],
  template: `
    <ox-map [basemap]="basemap" [camera]="{ center: [4.8952, 52.3702], zoom: 13 }">
      <ox-map-favourites oxCorner="top-left" style="width: 20rem; background: var(--p-content-background)" [items]="items()" [lists]="lists" [views]="views()" (onViewSave)="views.set([...views(), { id: 'v' + views().length, name: $event.name, camera: $event.camera }])" />
      <ox-map-favourite-button oxCorner="top-right" [place]="place" [lists]="lists" [savedIn]="savedIn()" (onToggle)="toggle($event)" />
    </ox-map>
  `,
})
export class MapFavouritesMapDemo {
  readonly basemap = STREETS;
  readonly lists = LISTS;
  readonly views = signal(VIEWS);
  readonly items = signal<readonly FavouriteItem[]>(ITEMS);
  readonly place: MapPlace = { id: 'dam', title: 'Dam Square', position: [4.8932, 52.3731] };
  readonly savedIn = signal<readonly string[]>([]);
  toggle(change: FavouriteToggle): void {
    this.savedIn.update((ids) => (change.saved ? [...ids, change.listId] : ids.filter((id) => id !== change.listId)));
    this.items.update((items) => [...items.filter((item) => item.id !== change.place.id), ...(this.savedIn().length ? [{ ...change.place, lists: this.savedIn() }] : [])]);
  }
}

/**
 * Template
 * `oxMapFavouritesRow` draws what is inside a saved place's row, with the lists it is in.
 */
@Component({
  selector: 'ox-demo-map-favourites-template',
  imports: [OxMapFavourites, OxMapFavouritesRow],
  template: `
    <ox-map-favourites [items]="items" [lists]="lists">
      <ng-template oxMapFavouritesRow let-item let-lists="lists">
        <strong>{{ item.title }}</strong>
        <small style="margin-inline-start: auto">{{ item.lists.length }} of {{ lists.length }} lists</small>
      </ng-template>
    </ox-map-favourites>
  `,
})
export class MapFavouritesTemplateDemo {
  readonly items = ITEMS;
  readonly lists = LISTS;
}

