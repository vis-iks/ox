import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import type { MapPlace } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import Aura from '@openng/optimus-ui-themes/aura';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { provideTestMap } from '../../testing/map';
import { OxMapFilter, OxMapFilterChip } from './map-filter';
import { type MapFilterFacet, categoriesOf, facetGroups, inView, orderChips } from './map-filter-model';

const PLACES: readonly MapPlace<{ open: boolean }>[] = [
  { id: '1', title: 'A', category: 'Cafe', position: [5.0, 52.0], icon: 'pi pi-coffee', data: { open: true } },
  { id: '2', title: 'B', category: 'Cafe', position: [5.01, 52.01], data: { open: false } },
  { id: '3', title: 'C', category: 'Shop', position: [5.02, 52.0], data: { open: true } },
  { id: '4', title: 'D', category: 'Shop', position: [9, 40], data: { open: true } },
];
const OPEN: MapFilterFacet<{ open: boolean }> = { key: 'open', label: 'Open', value: (place) => (place.data?.open ? 'yes' : 'no') };
const BOX = [[4.9, 51.9], [5.1, 52.1]] as const;

describe('map filter model', () => {
  it('counts what is in view, before and after the filter, and per category without its own pick', () => {
    const all = inView(PLACES, BOX);
    expect([all.total, all.shown, all.filters]).toEqual([3, 3, 0]);
    const cafes = inView(PLACES, BOX, { categories: ['Cafe'], facets: {} });
    expect([cafes.total, cafes.shown, cafes.filters]).toEqual([3, 2, 1]);
    // The Shop chip still says what picking it would add.
    expect(cafes.counts).toEqual({ Cafe: 2, Shop: 1 });
    const open = inView(PLACES, BOX, { categories: ['Cafe'], facets: { open: ['yes'] }, facetDefs: [OPEN] });
    expect([open.shown, open.filters, open.counts['Shop']]).toEqual([1, 2, 1]);
    expect(inView(PLACES, null).total).toBe(4);
    expect(inView(PLACES, BOX, { categories: [], facets: {}, extra: (p) => p.id === '3', extraActive: true }).filters).toBe(1);
  });

  it('makes facet groups that keep a ticked value with nothing in view', () => {
    const groups = facetGroups(PLACES, BOX, { categories: [], facets: { open: ['maybe'] }, facetDefs: [OPEN] });
    expect(groups[0].values?.map((v) => [v.value, v.count])).toEqual([['yes', 2], ['no', 1], ['maybe', 0]]);
  });

  it('derives chips from the places, and puts the ticked first', () => {
    expect(categoriesOf(PLACES).map((c) => [c.id, c.icon])).toEqual([['Cafe', 'pi pi-coffee'], ['Shop', undefined]]);
    const chips = orderChips([{ id: 'a', label: 'a', on: false, inView: 1 }, { id: 'b', label: 'b', on: false, inView: 5 }, { id: 'c', label: 'c', on: true, inView: 0 }], true);
    expect(chips.map((c) => c.id)).toEqual(['c', 'b', 'a']);
    expect(orderChips(chips, false).map((c) => c.id)).toEqual(['c', 'b', 'a']);
  });
});

@Component({
  imports: [OxMap, OxMapFilter, OxMapFilterChip],
  template: `
    <ox-map style="width: 420px; height: 300px" [camera]="{ center: [5.01, 52.0], zoom: 12 }" (onReady)="map = $event">
      <ox-map-filter oxCorner="top-left" [places]="places" [facets]="facets" [(selected)]="selected" [(facetSelection)]="facet" (onClear)="cleared = cleared + 1" (onFilter)="last = $event">
        @if (custom()) {
          <ng-template oxMapFilterChip let-chip>{{ chip.label }}!</ng-template>
        }
      </ox-map-filter>
    </ox-map>
  `,
})
class Host {
  readonly places = PLACES;
  readonly facets = [OPEN];
  readonly custom = signal(false);
  selected: readonly string[] = [];
  facet = {};
  cleared = 0;
  last: { shown: number } | null = null;
  map: MapLibreMap | null = null;
}

describe('ox-map-filter', () => {
  it('wraps its chips in a panel, and keeps them on one row over the map', async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } }), provideTestMap()] });
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    await vi.waitFor(() => expect((fixture.nativeElement as HTMLElement).querySelector('.ox-map-filter-chips')).not.toBeNull());
    const filter = (fixture.nativeElement as HTMLElement).querySelector('.ox-map-filter') as HTMLElement;
    const wrap = () => getComputedStyle(filter.querySelector('.ox-map-filter-chips')!).flexWrap;
    const place = document.createElement('div');
    document.body.append(place);
    place.append(filter);
    expect(wrap()).toBe('wrap');
    place.className = 'ox-map-corner';
    expect(wrap()).toBe('nowrap');
    place.remove();
  });

  it('keeps its size when a filter is picked', async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } }), provideTestMap()] });
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    await vi.waitFor(() => expect(fixture.componentInstance.map).not.toBeNull());
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('.ox-map-filter-toggle')?.click();
    await fixture.whenStable();
    const size = () => {
      const { width, height } = (root.querySelector('.ox-map-filter') as HTMLElement).getBoundingClientRect();
      return [Math.round(width), Math.round(height)];
    };
    const before = size();
    root.querySelector<HTMLInputElement>('.ox-facets input[type=checkbox]')?.click();
    await fixture.whenStable();
    expect(root.querySelector('.ox-map-filter-clear')).not.toBeNull();
    expect(root.querySelector('.ox-facets-clear')).not.toBeNull();
    expect(size()).toEqual(before);
  });

  it('counts the map\'s view, toggles chips two-way, clears, and opens a facet panel', async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideOptimus({}), provideTestMap()] });
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    const host = fixture.componentInstance;
    await vi.waitFor(() => expect(host.map).toBeTruthy(), 8000);
    const el = fixture.nativeElement as HTMLElement;
    await vi.waitFor(() => expect(el.querySelector('[role=status]')?.textContent).toContain('Showing 3 of 3 in view'));
    const chips = () => [...el.querySelectorAll<HTMLButtonElement>('[data-category]')];
    expect(chips().map((c) => c.dataset['category'])).toEqual(['Cafe', 'Shop']);
    expect(chips()[0].getAttribute('aria-label')).toBe('Cafe, 2 in view');
    chips()[1].click();
    await fixture.whenStable();
    expect(host.selected).toEqual(['Shop']);
    expect(chips()[0].dataset['category']).toBe('Shop');
    expect(chips()[0].getAttribute('aria-pressed')).toBe('true');
    expect(el.querySelector('[role=status]')?.textContent).toContain('Showing 1 of 3 in view · 1 filter');
    expect(host.last?.shown).toBe(1);
    // The facet panel is ox-facets.
    (el.querySelector('.ox-map-filter-toggle') as HTMLElement).click();
    await fixture.whenStable();
    expect(el.querySelector('ox-facets')).toBeTruthy();
    host.custom.set(true);
    await fixture.whenStable();
    expect(chips()[0].textContent).toContain('Shop!');
    const clear = [...el.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === 'Clear all filters') as HTMLElement;
    clear.click();
    await fixture.whenStable();
    expect(host.selected).toEqual([]);
    expect(host.cleared).toBe(1);
    fixture.destroy();
  });
});
