import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import type { MapPlace } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { provideTestMap } from '../../testing/map';
import { OxMapFavouriteButton } from './map-favourite-button';
import { OxMapFavourites } from './map-favourites';
import { type FavouriteChange, type FavouriteItem, type FavouriteList, type FavouriteToggle, listCounts, nextListLook, placesInList, savedIn } from './map-favourites-model';

const LISTS: readonly FavouriteList[] = [
  { id: 'l1', name: 'Eat', color: 'var(--p-red-500)' },
  { id: 'l2', name: 'See' },
];
const ITEMS: readonly FavouriteItem[] = [
  { id: 'a', title: 'Café', position: [5, 52], lists: ['l1'], href: '/a' },
  { id: 'b', title: 'Museum', position: [5.1, 52], lists: ['l1', 'l2'] },
  { id: 'c', title: 'Park', position: [5.2, 52], lists: ['l2'] },
];

describe('favourites model', () => {
  it('narrows, counts and finds what is saved where', () => {
    expect(placesInList(ITEMS, 'l2').map((i) => i.id)).toEqual(['b', 'c']);
    expect(placesInList(ITEMS, null)).toHaveLength(3);
    expect(listCounts(ITEMS, LISTS)).toEqual({ l1: 2, l2: 2 });
    expect(savedIn(ITEMS, 'b')).toEqual(['l1', 'l2']);
    expect(savedIn(ITEMS, 'zz')).toEqual([]);
  });

  it('gives a new list the colour and icon the fewest lists use', () => {
    expect(nextListLook([]).color).toBe('var(--p-red-500)');
    expect(nextListLook(LISTS).color).toBe('var(--p-orange-500)');
  });
});

@Component({
  imports: [OxMap, OxMapFavourites],
  template: `
    <ox-map style="width: 420px; height: 300px" [camera]="{ center: [5, 52], zoom: 11 }" (onReady)="map = $event">
      <ox-map-favourites [items]="items()" [lists]="lists" [undoMs]="2000" (onSelect)="events.push('select:' + $event.id)" (onRemove)="removed($event)" (onUndo)="events.push('undo:' + $event.id)"
        (onListCreate)="events.push('create:' + $event.name)" (onListChange)="events.push('change:' + $event.name)" (onListMove)="events.push('move:' + $event.id)"
        (onViewSave)="events.push('view:' + $event.name + ':' + $event.camera.zoom)" (onViewSelect)="events.push('goto:' + $event.id)" />
    </ox-map>
  `,
})
class Panel {
  readonly items = signal<readonly FavouriteItem[]>(ITEMS);
  readonly lists = LISTS;
  readonly events: string[] = [];
  map: MapLibreMap | null = null;
  removed(change: FavouriteChange): void {
    this.events.push(`remove:${change.kind}:${change.id}`);
    if (change.kind === 'place') this.items.update((items) => items.filter((i) => i.id !== change.id));
  }
}

@Component({
  imports: [OxMapFavouriteButton],
  template: `<ox-map-favourite-button [place]="place" [lists]="lists()" [savedIn]="saved()" (onToggle)="toggles.push($event)" />`,
})
class Star {
  readonly place: MapPlace = { id: 'a', title: 'Café', position: [5, 52] };
  readonly lists = signal<readonly FavouriteList[]>([]);
  readonly saved = signal<readonly string[]>([]);
  readonly toggles: FavouriteToggle[] = [];
}

describe('ox-map-favourites', () => {
  it('lists saved places by list, removes with an undo, edits lists and saves the map view', async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideOptimus({}), provideTestMap()] });
    const fixture = TestBed.createComponent(Panel);
    fixture.autoDetectChanges();
    const host = fixture.componentInstance;
    await vi.waitFor(() => expect(host.map).toBeTruthy(), 8000);
    const el = fixture.nativeElement as HTMLElement;
    const click = async (find: () => Element | undefined | null) => {
      (find() as HTMLElement).click();
      await fixture.whenStable();
    };
    const byLabel = (label: string) => () => el.querySelector(`button[aria-label="${label}"]`);
    expect(el.querySelectorAll('[data-place]')).toHaveLength(3);
    expect(el.querySelector('li[data-place=a] a')?.getAttribute('href')).toBe('/a');
    await click(() => [...el.querySelectorAll('.ox-map-favourites-filter')].find((b) => b.textContent?.includes('See')));
    expect([...el.querySelectorAll('[data-place]')].map((li) => li.getAttribute('data-place'))).toEqual(['b', 'c']);
    await click(() => el.querySelector('li[data-place=c] .ox-map-favourites-row'));
    expect(host.events).toContain('select:c');
    await click(byLabel('Remove Park'));
    expect(host.events).toContain('remove:place:c');
    expect(el.querySelector('[role=status]')?.textContent).toContain('Park removed');
    await click(() => [...el.querySelectorAll('[role=status] button')].find((b) => b.textContent?.includes('Undo')));
    expect(host.events).toContain('undo:c');
    expect(el.querySelector('[role=status]')).toBeNull();
    // Lists: a new one.
    await click(() => [...el.querySelectorAll('p-selectbutton p-togglebutton')].find((b) => b.textContent?.includes('Lists')));
    expect(el.querySelectorAll('[data-list]')).toHaveLength(2);
    await click(() => [...el.querySelectorAll('button')].find((b) => b.textContent?.includes('New list')));
    const name = el.querySelector('input') as HTMLInputElement;
    name.value = 'Work';
    name.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    await click(() => [...el.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Save'));
    expect(host.events).toContain('create:Work');
    // Views: save the map's camera.
    await click(() => [...el.querySelectorAll('p-selectbutton p-togglebutton')].find((b) => b.textContent?.includes('Views')));
    const view = el.querySelector('input') as HTMLInputElement;
    view.value = 'Home';
    view.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    await click(() => [...el.querySelectorAll('button')].find((b) => b.textContent?.includes('Save this view')));
    expect(host.events.filter((e) => e.startsWith('view:Home:'))).toHaveLength(1);
    fixture.destroy();
  });
});

describe('ox-map-favourite-button', () => {
  it('toggles at once with one list, and offers the lists with several', async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideOptimus({})] });
    const fixture = TestBed.createComponent(Star);
    fixture.autoDetectChanges();
    const host = fixture.componentInstance;
    const el = fixture.nativeElement as HTMLElement;
    const button = () => el.querySelector('button') as HTMLButtonElement;
    expect(button().getAttribute('aria-label')).toBe('Save Café');
    expect(button().getAttribute('aria-pressed')).toBe('false');
    button().click();
    expect(host.toggles).toEqual([{ place: host.place, listId: 'favourites', saved: true }]);
    host.saved.set(['favourites']);
    await fixture.whenStable();
    expect(button().getAttribute('aria-label')).toBe('Remove Café from favourites');
    expect(button().getAttribute('aria-pressed')).toBe('true');
    host.lists.set(LISTS);
    host.saved.set(['l1']);
    await fixture.whenStable();
    button().click();
    await fixture.whenStable();
    const choice = [...document.querySelectorAll('[role=menuitemcheckbox]')];
    expect(choice.map((c) => c.getAttribute('aria-checked'))).toEqual(['true', 'false']);
    (choice[1] as HTMLElement).click();
    expect(host.toggles.at(-1)).toEqual({ place: host.place, listId: 'l2', saved: true });
    fixture.destroy();
  });
});
