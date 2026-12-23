import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import type { MapPlace } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { provideTestMap } from '../../testing/map';
import { OxMapSearch, OxMapSearchRow } from './map-search';
import { searchSections, stepActive } from './map-search-model';

const PLACES: readonly MapPlace[] = [
  { id: 'a', title: 'Café Central', subtitle: 'Cafe', category: 'Places', position: [5.1, 52.1], href: '/places/a' },
  { id: 'b', title: 'Central Station', category: 'Places', position: [5.11, 52.09] },
  { id: 'c', title: 'Centraal Plein 1', category: 'Addresses', position: [5.12, 52.1] },
];

describe('map search model', () => {
  it('lists the recent places while the text is short, the results under their categories after', () => {
    const recent = [PLACES[2]];
    const base = { results: PLACES, recent, minLength: 2, recentHeading: 'Recent' };
    expect(searchSections({ ...base, query: 'c' })).toEqual([{ key: 'recent', heading: 'Recent', places: recent }]);
    expect(searchSections({ ...base, query: '' , recent: [] })).toEqual([]);
    const found = searchSections({ ...base, query: 'cen' });
    expect(found.map((s) => [s.heading, s.places.length])).toEqual([['Places', 2], ['Addresses', 1]]);
    expect(searchSections({ ...base, results: [{ ...PLACES[0], category: undefined }], query: 'cen' })[0].heading).toBeNull();
  });

  it('steps through the list and wraps', () => {
    expect(stepActive(-1, 1, 3)).toBe(0);
    expect(stepActive(-1, -1, 3)).toBe(2);
    expect(stepActive(2, 1, 3)).toBe(0);
    expect(stepActive(0, -1, 3)).toBe(2);
    expect(stepActive(0, 1, 0)).toBe(-1);
  });
});

@Component({
  imports: [OxMap, OxMapSearch, OxMapSearchRow],
  template: `
    <ox-map style="width: 420px; height: 300px" [camera]="{ center: [5.1, 52.1], zoom: 12 }" (onReady)="map = $event">
      <ox-map-search oxCorner="top-left" [results]="results()" [recent]="recent" [debounceMs]="5" (onSearch)="asked.push($event)" (onSelect)="picked.push($event.id)">
        @if (custom()) {
          <ng-template oxMapSearchRow let-place let-parts="parts"><b class="mine">{{ place.id }}:{{ parts.length }}</b></ng-template>
        }
      </ox-map-search>
    </ox-map>
  `,
})
class Inside {
  readonly results = signal<readonly MapPlace[]>([]);
  readonly custom = signal(false);
  readonly recent: readonly MapPlace[] = [PLACES[2]];
  readonly asked: string[] = [];
  readonly picked: string[] = [];
  map: MapLibreMap | null = null;
}

describe('ox-map-search', () => {
  const start = async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideOptimus({}), provideTestMap()] });
    const fixture = TestBed.createComponent(Inside);
    fixture.autoDetectChanges();
    await vi.waitFor(() => expect(fixture.componentInstance.map).toBeTruthy(), 8000);
    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector('input') as HTMLInputElement;
    const type = async (text: string) => {
      input.value = text;
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    const key = async (name: string) => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
      await fixture.whenStable();
    };
    return { fixture, host: fixture.componentInstance, el, input, type, key };
  };

  it('offers recent places on focus, asks after a pause, and is a combobox over the results', async () => {
    const { fixture, host, el, input, type, key } = await start();
    input.focus();
    await fixture.whenStable();
    expect(input.getAttribute('role')).toBe('combobox');
    expect(el.querySelector('[role=listbox]')?.textContent).toContain('Centraal Plein 1');
    expect(el.textContent).toContain('Recent');
    await type('cen');
    expect(el.textContent).toContain('Searching…');
    await vi.waitFor(() => expect(host.asked).toEqual(['cen']));
    await fixture.whenStable();
    expect(el.textContent).toContain('No results for “cen”');
    host.results.set(PLACES);
    await fixture.whenStable();
    const options = el.querySelectorAll('[role=option]');
    expect(options).toHaveLength(3);
    expect(el.querySelectorAll('mark')[0].textContent).toBe('Cen');
    // The match is cut out of a word without breaking it.
    expect(options[1].textContent).toContain('Central Station');
    expect([...el.querySelectorAll('li[role=presentation]')].map((li) => li.textContent)).toEqual(['Places', 'Addresses']);
    // A link when the place has an href.
    expect(options[0].querySelector('a')?.getAttribute('href')).toBe('/places/a');
    await key('ArrowDown');
    await key('ArrowDown');
    expect(input.getAttribute('aria-activedescendant')).toBe(options[1].id);
    expect(options[1].getAttribute('aria-selected')).toBe('true');
    await key('Enter');
    expect(host.picked).toEqual(['b']);
    expect(input.value).toBe('Central Station');
    expect(el.querySelector('[role=listbox]')).toBeNull();
    fixture.destroy();
  });

  it('picks the first with Enter, closes then clears with Escape, and moves the map', async () => {
    const { fixture, host, el, input, type, key } = await start();
    input.focus();
    await type('cen');
    host.results.set(PLACES);
    await fixture.whenStable();
    await key('Escape');
    expect(el.querySelector('[role=listbox]')).toBeNull();
    expect(input.value).toBe('cen');
    await key('Escape');
    expect(input.value).toBe('');
    expect(host.asked.at(-1)).toBe('');
    await type('cen');
    await key('ArrowDown');
    await key('Enter');
    expect(host.picked).toEqual(['a']);
    host.results.set([{ ...PLACES[2], position: [5.3, 52.1] }]);
    await type('cen');
    input.focus();
    await key('ArrowDown');
    await key('Enter');
    await vi.waitFor(() => expect(host.map?.getCenter().lng).toBeGreaterThan(5.25), 8000);
    fixture.destroy();
  });

  it('shows a distance from the map centre, and draws a row slot', async () => {
    const { fixture, host, el, input, type } = await start();
    input.focus();
    await type('cen');
    host.results.set(PLACES);
    await fixture.whenStable();
    expect(el.querySelector('[role=option] [class*=distance]')?.textContent).toMatch(/\d+\s*m/);
    host.custom.set(true);
    await fixture.whenStable();
    expect(el.querySelector('.mine')?.textContent).toBe('a:3');
    expect(el.querySelectorAll('[role=option]')).toHaveLength(3);
    fixture.destroy();
  });

  it('says when nothing was found', async () => {
    const { fixture, el, input, type } = await start();
    input.focus();
    await type('zzz');
    await vi.waitFor(() => expect(el.textContent).toContain('No results for “zzz”'));
    fixture.destroy();
  });
});
