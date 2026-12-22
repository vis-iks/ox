import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { LngLat, MapCamera, MapController, MapProjection } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import { provideTestMap } from '../../testing/map';
import { OxMapControls, OxMapControlsExtra, OxMapControlsIcon, OxMapCoordinates, OxMapCoordinatesText, OxMapScale } from './map-controls';
import { bearingDegrees, coordinateText, locateZoom, scaleBars } from './map-controls-model';

describe('map controls model', () => {
  it('turns a bearing into whole degrees from 0 to 359', () => {
    expect([0, 90.4, -90, 360, 720.6, -0.2].map(bearingDegrees)).toEqual([0, 90, 270, 0, 1, 0]);
  });

  it('draws the bars of the chosen units, none when nothing fits', () => {
    expect(scaleBars(10, 96, 'metric').map((bar) => bar.label)).toEqual(['500 m']);
    expect(scaleBars(10, 96, 'imperial').map((bar) => bar.label)).toEqual(['2,000 ft']);
    expect(scaleBars(10, 96, 'both')).toHaveLength(2);
    expect(scaleBars(1000, 96, 'metric')[0].label).toBe('50 km');
    expect(scaleBars(0, 96, 'both')).toEqual([]);
  });

  it('writes a position in the format asked, and a function decides for itself', () => {
    const at: LngLat = [4.89221, 52.37311];
    expect(coordinateText(at, null, 'decimal', 3)).toBe('52.373° N, 4.892° E');
    expect(coordinateText(at, null, 'dms', 5)).toBe('52°22′23.2″ N 4°53′32.0″ E');
    expect(coordinateText(at, null, (position, camera) => `${position[0]}|${camera?.zoom}`, 5)).toBe('4.89221|undefined');
  });

  it('goes at least to the wanted zoom, never further out than the map is', () => {
    expect(locateZoom(4, 15)).toBe(15);
    expect(locateZoom(17, 15)).toBe(17);
    expect(locateZoom(null, 15)).toBe(15);
  });
});

/** A map that is only numbers: what a control needs, for use outside `ox-map`. */
class FakeMap implements MapController, MapProjection {
  readonly camera = signal<MapCamera | null>({ center: [4.9, 52.37], zoom: 10, bearing: 0, pitch: 0 });
  readonly pointer = signal<LngLat | null>(null);
  readonly canFit = signal(true);
  readonly calls: string[] = [];
  zoomBy(delta: number): void {
    this.calls.push(`zoom ${delta}`);
  }
  resetNorth(): void {
    this.calls.push('north');
  }
  flyTo(center: LngLat, zoom?: number): void {
    this.calls.push(`fly ${center.join(',')} ${zoom}`);
  }
  fit(): void {
    this.calls.push('fit');
  }
  element(): HTMLElement | null {
    return null;
  }
  project(): { x: number; y: number } | null {
    return null;
  }
}

@Component({
  imports: [OxMapControls, OxMapControlsExtra, OxMapControlsIcon, OxMapScale, OxMapCoordinates, OxMapCoordinatesText],
  template: `
    <ox-map-controls [map]="map" [fit]="fit()" [fullscreen]="false" [locate]="locate()" (onLocate)="located.push($event.position)" (onLocateError)="problems.push($event)">
      <ng-template oxMapControlsIcon let-view><b class="own-icon">{{ view.key }}</b></ng-template>
      <ng-template oxMapControlsExtra let-m><button type="button" class="extra" (click)="m.zoomBy(5)" [attr.aria-label]="extraLabel"><i class="pi pi-star"></i></button></ng-template>
    </ox-map-controls>
    <ox-map-scale [map]="map" units="both" />
    <ox-map-coordinates [map]="map" format="dms" [showZoom]="false">
      <ng-template oxMapCoordinatesText let-readout><i class="own-readout">{{ readout.pointing }}</i></ng-template>
    </ox-map-coordinates>
  `,
})
class Standalone {
  readonly map = new FakeMap();
  readonly fit = signal(true);
  readonly locate = signal(true);
  readonly extraLabel = 'extra';
  readonly located: LngLat[] = [];
  readonly problems: string[] = [];
}

describe('map controls without a map component', () => {
  afterEach(() => vi.unstubAllGlobals());
  const start = () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(Standalone);
    fixture.autoDetectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const button = (key: string) => root.querySelector<HTMLButtonElement>(`[data-control="${key}"] button, button[data-control="${key}"]`);
    return { fixture, host: fixture.componentInstance, root, button };
  };

  it('names every button, draws the icon slot and moves the map it was given', async () => {
    const { host, root, button } = start();
    await vi.waitFor(() => expect(button('zoomIn')).toBeTruthy());
    expect(button('zoomIn')?.getAttribute('aria-label')).toBe('Zoom in');
    expect(root.querySelector('[data-control="zoomIn"] .own-icon')?.textContent).toBe('zoomIn');
    expect(root.querySelectorAll('[role="group"]')).toHaveLength(3);
    button('zoomIn')?.click();
    button('zoomOut')?.click();
    button('compass')?.click();
    button('fit')?.click();
    root.querySelector<HTMLButtonElement>('.extra')?.click();
    expect(host.map.calls).toEqual(['zoom 1', 'zoom -1', 'north', 'fit', 'zoom 5']);
  });

  it('shows fit only while the map has data, and each button only when it is on', async () => {
    const { fixture, host, button } = start();
    await vi.waitFor(() => expect(button('fit')).toBeTruthy());
    host.map.canFit.set(false);
    await vi.waitFor(() => expect(button('fit')).toBeNull());
    host.map.canFit.set(true);
    host.fit.set(false);
    await vi.waitFor(() => expect(button('fit')).toBeNull());
    expect(button('fullscreen')).toBeNull();
    fixture.destroy();
  });

  it('turns the compass with the map and says the bearing', async () => {
    const { fixture, host, root } = start();
    host.map.camera.set({ center: [4.9, 52.37], zoom: 10, bearing: 30, pitch: 0 });
    await vi.waitFor(() => expect(root.querySelector<HTMLElement>('[data-control="compass"] .ox-map-controls-icon')?.style.getPropertyValue('--ox-map-bearing')).toBe('-30deg'));
    fixture.destroy();
  });

  it('draws the scale in both units and the readout from the pointer, else the centre', async () => {
    const { host, root } = start();
    const scale = root.querySelector<HTMLElement>('ox-map-scale') as HTMLElement;
    await vi.waitFor(() => expect(scale.querySelectorAll('.ox-map-scale-bar')).toHaveLength(2));
    expect(scale.getAttribute('role')).toBe('img');
    expect(scale.getAttribute('aria-label')).toMatch(/^Scale: .* k?m, .* (ft|mi)$/);
    const readout = root.querySelector<HTMLElement>('ox-map-coordinates') as HTMLElement;
    await vi.waitFor(() => expect(readout.textContent).toBe('false'));
    expect(readout.getAttribute('aria-label')).toBe('Map centre');
    host.map.pointer.set([5, 52]);
    await vi.waitFor(() => expect(readout.textContent).toBe('true'));
    expect(readout.getAttribute('aria-label')).toBe('Position under the pointer');
  });

  it('flies to the viewer once pressed, and says why when it cannot', async () => {
    vi.stubGlobal('navigator', {
      geolocation: { getCurrentPosition: (ok: PositionCallback) => ok({ coords: { longitude: 6, latitude: 53, accuracy: 5, heading: null, speed: null }, timestamp: 1 } as GeolocationPosition) },
    });
    const { fixture, host, button } = start();
    await vi.waitFor(() => expect(button('locate')).toBeTruthy());
    button('locate')?.click();
    await vi.waitFor(() => expect(host.located).toEqual([[6, 53]]));
    expect(host.map.calls).toContain('fly 6,53 15');

    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition: (_: PositionCallback, fail: PositionErrorCallback) => fail({ code: 1 } as GeolocationPositionError) } });
    button('locate')?.click();
    await vi.waitFor(() => expect(host.problems).toEqual(['denied']));
    await vi.waitFor(() => expect(button('locate')?.className).toContain('ox-map-controls-button-failed'));
    fixture.destroy();
  });
});

@Component({
  imports: [OxMap, OxMapControls, OxMapScale, OxMapCoordinates],
  template: `
    <ox-map style="width: 400px" [camera]="{ center: [5, 52], zoom: 7 }" (onReady)="ready = true">
      <ox-map-controls oxCorner="top-right" [locate]="false" [fullscreen]="false" />
      <ox-map-scale oxCorner="bottom-left" />
      <ox-map-coordinates oxCorner="bottom" />
    </ox-map>
  `,
})
class InsideMap {
  ready = false;
}

describe('map controls inside ox-map', () => {
  it('find the map by themselves and move it', async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideTestMap()] });
    const fixture = TestBed.createComponent(InsideMap);
    fixture.autoDetectChanges();
    const root = fixture.nativeElement as HTMLElement;
    await vi.waitFor(() => expect(root.querySelector('[data-control="zoomIn"]')).toBeTruthy(), 8000);
    // Nothing to fit: a map without data of its own.
    expect(root.querySelector('[data-control="fit"]')).toBeNull();
    const zoomOf = (): number => Number(/z (\d+\.\d)/.exec(root.querySelector('ox-map-coordinates')?.textContent ?? '')?.[1]);
    await vi.waitFor(() => expect(zoomOf()).toBe(7), 8000);
    root.querySelector<HTMLElement>('[data-control="zoomIn"] button')?.click();
    await vi.waitFor(() => expect(zoomOf()).toBe(8), 8000);
    expect(root.querySelector('ox-map-scale .ox-map-scale-bar')).toBeTruthy();
    fixture.destroy();
  });
});
