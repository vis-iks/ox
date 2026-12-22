import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import type { MapPlace } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { provideTestMap } from '../../testing/map';
import { OxMapPlaceList, OxMapPlaceListActions } from './map-place-list';
import { focusIndex, placeRows } from './map-place-list-model';

const PLACES: readonly MapPlace[] = [
  { id: 'far', title: 'Alpha', position: [5.04, 52.0] },
  { id: 'near', title: 'Zulu', position: [5.0, 52.001], href: '/places/near' },
  { id: 'out', title: 'Mid', position: [9, 40] },
];

describe('place list model', () => {
  const box = [[4.9, 51.9], [5.1, 52.1]] as const;
  it('keeps what is in view, measures from a point, and sorts', () => {
    const everything = placeRows(PLACES, { box, onlyInView: false, from: [5, 52], sort: 'distance' });
    expect(everything.rows.map((p) => p.id)).toEqual(['near', 'far', 'out']);
    expect(everything.total).toBe(3);
    const inBox = placeRows(PLACES, { box, onlyInView: true, from: [5, 52], sort: 'name' });
    expect(inBox.rows.map((p) => p.id)).toEqual(['far', 'near']);
    expect(placeRows(PLACES, { box: null, onlyInView: true, from: null, sort: 'name' }).rows).toHaveLength(3);
  });

  it('moves the keyboard without wrapping', () => {
    expect([focusIndex('ArrowDown', 2, 3), focusIndex('ArrowUp', 0, 3), focusIndex('Home', 2, 3), focusIndex('End', 0, 3), focusIndex('a', 0, 3), focusIndex('Home', 0, 0)]).toEqual([2, 0, 0, 2, null, null]);
  });
});

@Component({
  imports: [OxMap, OxMapPlaceList, OxMapPlaceListActions],
  template: `
    <ox-map style="width: 420px; height: 300px" [camera]="{ center: [5.0, 52.0], zoom: 11 }" (onReady)="map = $event">
      <ox-map-place-list [places]="places()" [(hoveredId)]="hovered" [(selectedId)]="selected" (onSelect)="picked.push($event.id)">
        <ng-template oxMapPlaceListActions let-place><button type="button" class="act">{{ place.id }}</button></ng-template>
      </ox-map-place-list>
    </ox-map>
  `,
})
class Host {
  readonly places = signal<readonly MapPlace[]>(PLACES);
  hovered: string | null = null;
  selected: string | null = null;
  readonly picked: string[] = [];
  map: MapLibreMap | null = null;
}

describe('ox-map-place-list', () => {
  it('lists the places nearest first, in step with hover and selection, and only in view on request', async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideOptimus({}), provideTestMap()] });
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    const host = fixture.componentInstance;
    await vi.waitFor(() => expect(host.map).toBeTruthy(), 8000);
    const el = fixture.nativeElement as HTMLElement;
    const ids = () => [...el.querySelectorAll<HTMLElement>('[data-place]')].map((li) => li.dataset['place']);
    await vi.waitFor(() => expect(ids()).toEqual(['near', 'far', 'out']));
    expect(el.querySelector('[role=status]')?.textContent).toBe('3 places');
    // The near one is a real link, the others buttons.
    expect(el.querySelector('li[data-place=near] a')?.getAttribute('href')).toBe('/places/near');
    expect(el.querySelector('li[data-place=far] button[aria-pressed]')).toBeTruthy();
    // Hover and selection go both ways.
    (el.querySelector('li[data-place=far]') as HTMLElement).dispatchEvent(new MouseEvent('mouseenter'));
    expect(host.hovered).toBe('far');
    host.selected = 'out';
    fixture.componentRef.changeDetectorRef.markForCheck();
    (el.querySelector('li[data-place=far] button') as HTMLElement).click();
    await fixture.whenStable();
    expect(host.selected).toBe('far');
    expect(host.picked).toEqual(['far']);
    expect(el.querySelector('li[data-place=far]')?.className).toContain('selected');
    expect(el.querySelector('li[data-place=far] .act')?.textContent).toBe('far');
    // Sorted by name.
    ([...el.querySelectorAll('p-selectbutton p-togglebutton')].find((b) => b.textContent?.includes('A–Z')) as HTMLElement).click();
    await fixture.whenStable();
    expect(ids()).toEqual(['far', 'out', 'near'].sort((a, b) => ({ far: 'Alpha', out: 'Mid', near: 'Zulu' })[a]!.localeCompare(({ far: 'Alpha', out: 'Mid', near: 'Zulu' })[b]!)));
    // Only in view: the one at [9, 40] goes.
    (el.querySelector('p-toggleswitch input') as HTMLElement).click();
    await fixture.whenStable();
    expect(ids()).toEqual(['far', 'near']);
    expect(el.querySelector('[role=status]')?.textContent).toBe('2 of 3 places in view');
    host.places.set([]);
    await fixture.whenStable();
    expect(el.textContent).toContain('No places');
    fixture.destroy();
  });
});
