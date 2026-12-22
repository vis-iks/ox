import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { LngLat } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { provideTestMap } from '../../testing/map';
import { OxMapFollow, OxMapFollowIcon } from './map-follow';
import { type FollowState, beamRing, followFeatures, nextFollowState, shouldTurn, zoomBucket } from './map-follow-model';

describe('map follow model', () => {
  it('follows on a press, stops on the next, and a drag only pauses what follows', () => {
    expect(nextFollowState('off', 'press')).toBe('following');
    expect(nextFollowState('following', 'press')).toBe('off');
    expect(nextFollowState('following', 'drag')).toBe('paused');
    expect(nextFollowState('off', 'drag')).toBe('off');
    expect(nextFollowState('paused', 'drag')).toBe('paused');
    expect(nextFollowState('paused', 'press')).toBe('following');
    for (const state of ['off', 'following', 'paused'] as FollowState[]) expect(nextFollowState(state, 'stop')).toBe('off');
  });

  it('draws nothing without a fix, and what the fix knows with one', () => {
    expect(followFeatures(null, { zoom: 15 }).features).toEqual([]);
    const kinds = (accuracy: number | null, heading: number | null) =>
      followFeatures({ position: [5, 52], accuracy, heading }, { zoom: 15 }).features.map((feature) => feature.properties?.['kind']);
    expect(kinds(null, null)).toEqual(['dot']);
    expect(kinds(20, null)).toEqual(['accuracy', 'dot']);
    expect(kinds(20, 90)).toEqual(['accuracy', 'beam', 'dot']);
    expect(followFeatures({ position: [5, 52], accuracy: 20, heading: 90 }, { zoom: 15, accuracy: false, beam: false, dot: false }).features).toEqual([]);
  });

  it('points a beam the way the heading says, from the dot, closed', () => {
    const ring = beamRing([5, 52], 90, 100);
    expect(ring[0]).toEqual([5, 52]);
    expect(ring.at(-1)).toEqual([5, 52]);
    // Facing east: every far point is east of the dot.
    expect(ring.slice(1, -1).every(([lng]) => lng > 5)).toBe(true);
  });

  it('turns the map only for a change that matters, by the short way round', () => {
    expect(shouldTurn(0, 5)).toBe(false);
    expect(shouldTurn(0, 20)).toBe(true);
    expect(shouldTurn(355, 10)).toBe(true);
    expect(shouldTurn(355, 358)).toBe(false);
    expect(shouldTurn(10, 355, 20)).toBe(false);
  });

  it('rounds the zoom to half a level', () => {
    expect([14.2, 14.3, 14.8, null].map(zoomBucket)).toEqual([14, 14.5, 15, 0]);
  });
});

@Component({
  imports: [OxMap, OxMapFollow, OxMapFollowIcon],
  template: `
    <ox-map style="width: 400px" [camera]="{ center: [5, 52], zoom: 8 }" (onReady)="map = $event">
      <ox-map-follow oxCorner="top-right" [position]="external() ? position() : undefined" [heading]="heading()" [accuracy]="30" [headingUp]="headingUp()" [(state)]="state" (onFix)="fixes.push($event.position)" (onProblem)="problems.push($event)">
        @if (own()) {
          <ng-template oxMapFollowIcon let-view><b class="own-icon">{{ view.state }}</b></ng-template>
        }
      </ox-map-follow>
    </ox-map>
  `,
})
class Host {
  map: MapLibreMap | null = null;
  readonly external = signal(false);
  readonly position = signal<LngLat | null>([6, 53]);
  readonly heading = signal<number | null>(null);
  readonly headingUp = signal(false);
  readonly state = signal<FollowState>('off');
  readonly own = signal(false);
  readonly fixes: LngLat[] = [];
  readonly problems: string[] = [];
}

describe('map follow', () => {
  let report: PositionCallback = () => undefined;
  let fail: PositionErrorCallback = () => undefined;
  const watches: number[] = [];
  const cleared: number[] = [];
  const reading = (longitude: number, latitude: number, heading: number | null = null) =>
    ({ coords: { longitude, latitude, accuracy: 25, heading, speed: null }, timestamp: 1 }) as GeolocationPosition;

  beforeEach(() => {
    watches.length = 0;
    cleared.length = 0;
    // Only the geolocation: MapLibre reads the rest of `navigator`.
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        watchPosition: (ok: PositionCallback, error: PositionErrorCallback) => {
          report = ok;
          fail = error;
          watches.push(watches.length + 1);
          return watches.length;
        },
        clearWatch: (id: number) => cleared.push(id),
      },
    });
  });
  afterEach(() => Reflect.deleteProperty(navigator, 'geolocation'));

  const start = async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideTestMap()] });
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const host = fixture.componentInstance;
    await vi.waitFor(() => expect(host.map).toBeTruthy(), 8000);
    const button = () => root.querySelector<HTMLButtonElement>('[data-state] button, button[data-state]');
    const map = host.map as MapLibreMap;
    const dots = () => {
      const id = Object.keys(map.getStyle().sources).find((name) => name.startsWith('ox-follow-'));
      const source = id ? (map.getSource(id) as unknown as { serialize(): { data: { features: { properties: { kind: string } }[] } } }) : null;
      return source?.serialize().data.features.map((feature) => feature.properties.kind);
    };
    return { fixture, host, root, button, map, dots };
  };

  it('asks the device only after a press, follows it, and stops on the next press', async () => {
    const { fixture, host, button, map, root } = await start();
    expect(watches).toEqual([]);
    expect(button()?.getAttribute('aria-pressed')).toBe('false');
    expect(button()?.getAttribute('aria-label')).toBe('Follow my location');
    button()?.click();
    await vi.waitFor(() => expect(watches).toHaveLength(1));
    report(reading(4.5, 51.5));
    await vi.waitFor(() => expect(map.getCenter().lng).toBeCloseTo(4.5, 2), 8000);
    await vi.waitFor(() => expect(map.getZoom()).toBeCloseTo(16, 1), 8000);
    expect(map.getCenter().lat).toBeCloseTo(51.5, 2);
    expect(host.fixes).toEqual([[4.5, 51.5]]);
    expect(button()?.getAttribute('aria-pressed')).toBe('true');
    // Following goes on with every move.
    report(reading(4.6, 51.6));
    await vi.waitFor(() => expect(map.getCenter().lng).toBeCloseTo(4.6, 2), 8000);
    expect(root.querySelector('[data-state="following"]')).toBeTruthy();
    button()?.click();
    await vi.waitFor(() => expect(cleared).toEqual([1]));
    expect(host.state()).toBe('off');
    fixture.destroy();
  });

  it('pauses when the viewer drags, offers Resume, and goes back to the position', async () => {
    const { fixture, host, button, map, root } = await start();
    button()?.click();
    await vi.waitFor(() => expect(watches).toHaveLength(1));
    report(reading(4.5, 51.5));
    await vi.waitFor(() => expect(map.getCenter().lng).toBeCloseTo(4.5, 2), 8000);
    map.fire('dragstart');
    await vi.waitFor(() => expect(host.state()).toBe('paused'));
    await vi.waitFor(() => expect(button()?.textContent?.trim()).toBe('Resume'));
    // The map is the viewer's: a new fix leaves it where it is, but the dot moves.
    map.jumpTo({ center: [5, 52] });
    report(reading(4.7, 51.7));
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(map.getCenter().lng).toBeCloseTo(5, 2);
    expect(watches).toHaveLength(1);
    button()?.click();
    await vi.waitFor(() => expect(host.state()).toBe('following'));
    await vi.waitFor(() => expect(map.getCenter().lng).toBeCloseTo(4.7, 2), 8000);
    // Stop from the paused state.
    map.fire('dragstart');
    await vi.waitFor(() => expect(host.state()).toBe('paused'));
    await vi.waitFor(() => expect(root.querySelector('[data-action="stop"]')).toBeTruthy());
    root.querySelector<HTMLButtonElement>('[data-action="stop"] button, button[data-action="stop"]')?.click();
    await vi.waitFor(() => expect(host.state()).toBe('off'));
    fixture.destroy();
  });

  it('says in words why it cannot follow, and stops', async () => {
    const { fixture, host, button, root } = await start();
    button()?.click();
    await vi.waitFor(() => expect(watches).toHaveLength(1));
    fail({ code: 1 } as GeolocationPositionError);
    await vi.waitFor(() => expect(root.querySelector('[role="status"]')?.textContent).toContain('Location is blocked'));
    expect(host.problems).toEqual(['denied']);
    expect(host.state()).toBe('off');
    button()?.click();
    await vi.waitFor(() => expect(root.querySelector('[role="status"]')).toBeNull());
    fixture.destroy();
  });

  it('follows a moving thing without asking the device, draws it, and turns the map to its heading', async () => {
    const { fixture, host, button, map, dots } = await start();
    host.external.set(true);
    host.heading.set(90);
    host.headingUp.set(true);
    await vi.waitFor(() => expect(dots()).toEqual(['accuracy', 'beam', 'dot']), 8000);
    button()?.click();
    await vi.waitFor(() => expect(map.getCenter().lng).toBeCloseTo(6, 2), 8000);
    await vi.waitFor(() => expect(map.getBearing()).toBeCloseTo(90, 0), 8000);
    host.position.set([6.2, 53.1]);
    await vi.waitFor(() => expect(map.getCenter().lng).toBeCloseTo(6.2, 2), 8000);
    expect(watches).toEqual([]);
    host.position.set(null);
    await vi.waitFor(() => expect(dots()).toEqual([]));
    fixture.destroy();
  });

  it('draws the icon the page gives', async () => {
    const { fixture, host, root } = await start();
    host.own.set(true);
    await vi.waitFor(() => expect(root.querySelector('.own-icon')?.textContent).toBe('off'));
    fixture.destroy();
  });
});
