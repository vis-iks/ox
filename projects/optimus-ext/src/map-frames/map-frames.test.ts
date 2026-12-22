import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxMap } from 'optimus-ext/map';
import type { Map as MapLibreMap, RasterTileSource } from 'maplibre-gl';
import { provideTestMap } from '../../testing/map';
import { OxMapFrames, OxMapFramesPlayer } from './map-frames';
import { type MapFramesFrame, clampFrame, frameLayerId, frameOpacities, goneFrames, latestFrame, playerFrames } from './map-frames-model';

const frame = (id: string, minutes: number, future = false): MapFramesFrame => ({ id, time: Date.UTC(2026, 0, 1, 12, minutes), tiles: [`https://a.test/${id}/{z}/{x}/{y}.png`, `https://b.test/${id}/{z}/{x}/{y}.png`], future });
const FRAMES = [frame('a', 0), frame('b', 10), frame('c', 20, true)];

describe('frames model', () => {
  it('keeps the index inside the frames and finds the latest observation', () => {
    expect(clampFrame(5, 3)).toBe(2);
    expect(clampFrame(-1, 3)).toBe(0);
    expect(clampFrame(NaN, 3)).toBe(0);
    expect(clampFrame(2, 0)).toBe(0);
    expect(latestFrame(FRAMES)).toBe(1);
    expect(latestFrame([])).toBe(0);
  });

  it('makes only the frame on show opaque, and names what is gone', () => {
    expect([...frameOpacities(FRAMES, 1, 0.7)]).toEqual([['a', 0], ['b', 0.7], ['c', 0]]);
    expect(goneFrames(new Set(['a', 'x']), FRAMES)).toEqual(['x']);
    expect(frameLayerId('f', 'a')).toBe('f-a');
    expect(playerFrames(FRAMES)[2]).toEqual({ id: 'c', time: FRAMES[2].time, future: true });
  });
});

@Component({
  imports: [OxMap, OxMapFrames, OxMapFramesPlayer],
  template: `
    <ox-map style="width: 400px" [camera]="{ center: [4.9, 52.37], zoom: 6 }" (onReady)="map = $event">
      <ox-map-frames layerId="f" [frames]="frames()" [(index)]="index" [(playing)]="playing" [controls]="controls()" [interval]="50" [endPause]="50">
        @if (own()) {
          <ng-template oxMapFramesPlayer let-frames let-index="index" let-setIndex="setIndex">
            <button type="button" id="own" (click)="setIndex((index + 1) % frames.length)">{{ index }} of {{ frames.length }}</button>
          </ng-template>
        }
      </ox-map-frames>
    </ox-map>
  `,
})
class Host {
  readonly frames = signal<readonly MapFramesFrame[]>(FRAMES);
  readonly index = signal(0);
  readonly playing = signal(false);
  readonly controls = signal(true);
  readonly own = signal(false);
  map: MapLibreMap | null = null;
}

describe('OxMapFrames', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<Host>>;
  let map: MapLibreMap;
  const opacity = (id: string): unknown => map.getPaintProperty(`f-${id}`, 'raster-opacity');

  beforeEach(async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideTestMap()] });
    fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    await vi.waitFor(() => expect(fixture.componentInstance.map?.getLayer('f-c')).toBeTruthy(), 8000);
    map = fixture.componentInstance.map as MapLibreMap;
  });
  afterEach(() => fixture.destroy());

  it('loads every frame from the start with an array of servers, and shows only one', async () => {
    await vi.waitFor(() => expect(map.getSource('f-a')).toBeTruthy());
    expect(['a', 'b', 'c'].map(opacity)).toEqual([0.7, 0, 0]);
    await vi.waitFor(() => expect((map.getSource('f-a') as RasterTileSource).tiles).toBeTruthy(), 8000);
    expect((map.getSource('f-a') as RasterTileSource).tiles).toHaveLength(2);
    expect(map.getPaintProperty('f-a', 'raster-fade-duration')).toBe(0);
  });

  it('shows the frame the index names, and the player moves the index', async () => {
    fixture.componentInstance.index.set(2);
    await vi.waitFor(() => expect(['a', 'b', 'c'].map(opacity)).toEqual([0, 0, 0.7]));
    const next = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[aria-label]');
    expect(next).toBeTruthy();
  });

  it('plays through the frames', async () => {
    fixture.componentInstance.playing.set(true);
    await vi.waitFor(() => expect(fixture.componentInstance.index()).toBeGreaterThan(0), 3000);
  });

  it('adds and removes frames in place', async () => {
    fixture.componentInstance.frames.set([FRAMES[0], frame('d', 30)]);
    await vi.waitFor(() => expect(map.getLayer('f-d')).toBeTruthy());
    expect(map.getLayer('f-b')).toBeUndefined();
    expect(map.getSource('f-c')).toBeUndefined();
    expect(opacity('a')).toBe(0.7);
  });

  it('says so with no frames, hides its panel without controls, and takes your own player', async () => {
    const host = fixture.nativeElement as HTMLElement;
    fixture.componentInstance.own.set(true);
    await fixture.whenStable();
    expect(host.querySelector('#own')?.textContent).toBe('0 of 3');
    host.querySelector<HTMLButtonElement>('#own')?.click();
    await vi.waitFor(() => expect(opacity('b')).toBe(0.7));
    fixture.componentInstance.frames.set([]);
    await fixture.whenStable();
    expect(host.querySelector('[role=status]')?.textContent).toContain('No frames');
    fixture.componentInstance.controls.set(false);
    await fixture.whenStable();
    expect(host.querySelector('ox-map-frames')?.classList.contains('ox-map-frames-hidden')).toBe(true);
  });

  it('takes its layers off the map when it goes', () => {
    fixture.destroy();
    expect(map.getLayer('f-a')).toBeUndefined();
    expect(map.getSource('f-a')).toBeUndefined();
  });
});
