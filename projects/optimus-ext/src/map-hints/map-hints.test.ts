import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxMap } from 'optimus-ext/map';
import { provideTestMap } from '../../testing/map';
import { type MapHintPress, OxMapHint, OxMapHints } from './map-hints';
import { type MapHint, MapHintSources, stackHints, visibleHints } from './map-hints-model';

const HINTS: readonly MapHint[] = [
  { id: 'transit', text: 'Zoom in to see vehicles', minZoom: 12 },
  { id: 'cafes', text: 'Zoom in to see cafés', minZoom: 10, zoomIn: true },
  { id: 'pois', text: 'Could not load places', tone: 'warn', action: { id: 'retry', label: 'Try again' } },
];

describe('map hints model', () => {
  it('stacks by source in a fixed order, a later hint of a source replacing the earlier', () => {
    expect(stackHints(HINTS).map((hint) => hint.id)).toEqual(['cafes', 'pois', 'transit']);
    expect(stackHints([...HINTS, { id: 'cafes', text: 'Changed' }]).find((hint) => hint.id === 'cafes')?.text).toBe('Changed');
  });

  it('shows a hint with a minimum zoom only below it, and all while the zoom is unknown', () => {
    expect(visibleHints(HINTS, 5).map((hint) => hint.id)).toEqual(['cafes', 'pois', 'transit']);
    expect(visibleHints(HINTS, 10).map((hint) => hint.id)).toEqual(['pois', 'transit']);
    expect(visibleHints(HINTS, 13).map((hint) => hint.id)).toEqual(['pois']);
    expect(visibleHints(HINTS, null)).toHaveLength(3);
  });

  it('keeps the hint each source set, and lets it go', () => {
    const sources = new MapHintSources();
    sources.set('b', { text: 'B' });
    sources.set('a', { text: 'A', tone: 'warn' });
    expect(sources.hints()).toEqual([
      { id: 'a', text: 'A', tone: 'warn' },
      { id: 'b', text: 'B' },
    ]);
    sources.set('a', null);
    expect(sources.hints().map((hint) => hint.id)).toEqual(['b']);
  });
});

@Component({
  imports: [OxMap, OxMapHints, OxMapHint],
  template: `
    <ox-map style="width: 400px" [camera]="{ center: [5, 52], zoom: 7 }">
      <ox-map-hints oxCorner="top" [hints]="hints()" (onAction)="actions.push($event)">
        @if (own()) {
          <ng-template oxMapHint let-view><b class="own">{{ view.hint.text }}</b></ng-template>
        }
      </ox-map-hints>
    </ox-map>
  `,
})
class Host {
  readonly hints = signal<readonly MapHint[]>(HINTS);
  readonly own = signal(false);
  readonly actions: MapHintPress[] = [];
}

describe('map hints', () => {
  const start = async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideTestMap()] });
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const ids = () => [...root.querySelectorAll('[data-hint]')].map((hint) => hint.getAttribute('data-hint'));
    await vi.waitFor(() => expect(ids()).toHaveLength(3), 8000);
    return { fixture, host: fixture.componentInstance, root, ids };
  };

  it('is a polite live region that stacks the hints, and says a warning in words', async () => {
    const { fixture, root, ids } = await start();
    const region = root.querySelector('ox-map-hints') as HTMLElement;
    expect(region.getAttribute('role')).toBe('status');
    expect(region.getAttribute('aria-live')).toBe('polite');
    expect(ids()).toEqual(['cafes', 'pois', 'transit']);
    expect(root.querySelector('[data-hint="pois"]')?.getAttribute('data-tone')).toBe('warn');
    expect(root.querySelector('[data-hint="pois"]')?.textContent).toContain('Warning');
    expect(root.querySelector('[data-hint="cafes"]')?.textContent).not.toContain('Warning');
    fixture.destroy();
  });

  it('reports a button of its own, and zooms in to the hint\'s zoom with the built-in one', async () => {
    const { fixture, host, root, ids } = await start();
    root.querySelector<HTMLButtonElement>('[data-hint="pois"] button')?.click();
    expect(host.actions.map((a) => [a.hint.id, a.action])).toEqual([['pois', 'retry']]);
    const zoom = root.querySelector<HTMLButtonElement>('[data-hint="cafes"] button');
    expect(zoom?.textContent?.trim()).toBe('Zoom in');
    zoom?.click();
    expect(host.actions.at(-1)).toMatchObject({ action: 'zoom' });
    // Zoomed in to 10: the cafés hint goes, the transit one (12) stays.
    await vi.waitFor(() => expect(ids()).toEqual(['pois', 'transit']), 8000);
    fixture.destroy();
  });

  it('draws the hint the page gives', async () => {
    const { fixture, host, root } = await start();
    host.own.set(true);
    await vi.waitFor(() => expect(root.querySelector('[data-hint="cafes"] .own')?.textContent).toBe('Zoom in to see cafés'));
    fixture.destroy();
  });
});
