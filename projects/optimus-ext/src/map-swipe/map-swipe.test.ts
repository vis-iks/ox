import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxMap } from 'optimus-ext/map';
import type { Map as MapLibreMap, StyleSpecification } from 'maplibre-gl';
import { provideTestMap } from '../../testing/map';
import { OxMapSwipe, type SwipeMaps } from './map-swipe';
import { CLEAR_SIDE, type SwipeSide, clampSplit, isClear, sameSide, sideStyle, splitAfterKey, splitAt } from './map-swipe-model';

const paint = (color: string): StyleSpecification => ({ version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': color } }] });
const RED: SwipeSide = { basemap: paint('#f00'), label: 'Red' };
const BLUE: SwipeSide = { basemap: paint('#00f'), label: 'Blue' };

describe('swipe model', () => {
  it('knows a clear side, and what each side is drawn with', () => {
    expect(isClear(CLEAR_SIDE)).toBe(true);
    expect(isClear({ basemap: null })).toBe(true);
    expect(isClear({ basemap: 'x', clear: true })).toBe(true);
    expect(isClear(RED)).toBe(false);
    expect(sideStyle(CLEAR_SIDE)).toEqual({ version: 8, sources: {}, layers: [] });
    expect(sideStyle({ basemap: ['https://a/{z}/{x}/{y}.png', 'https://b/{z}/{x}/{y}.png'] })).toMatchObject({ sources: { basemap: { tiles: ['https://a/{z}/{x}/{y}.png', 'https://b/{z}/{x}/{y}.png'] } } });
    expect(sideStyle({ basemap: 'https://x/style.json' })).toBe('https://x/style.json');
  });

  it('calls two sides the same unless what they draw differs, a label alone does not', () => {
    expect(sameSide(RED, { ...RED, label: 'Other' })).toBe(true);
    expect(sameSide(RED, BLUE)).toBe(false);
    expect(sameSide(CLEAR_SIDE, { basemap: null })).toBe(true);
    expect(sameSide(CLEAR_SIDE, RED)).toBe(false);
  });

  it('keeps the divider inside and moves it by key and pointer', () => {
    expect(clampSplit(120)).toBe(100);
    expect(clampSplit(-4)).toBe(0);
    expect(clampSplit(NaN)).toBe(50);
    expect(splitAt(150, { left: 50, width: 200 })).toBe(50);
    expect(splitAt(0, { left: 50, width: 200 })).toBe(0);
    expect(splitAt(5, { left: 0, width: 0 })).toBe(50);
    expect(splitAfterKey('ArrowRight', false, 50)).toBe(52);
    expect(splitAfterKey('ArrowLeft', true, 50)).toBe(40);
    expect(splitAfterKey('ArrowRight', true, 95)).toBe(100);
    expect(splitAfterKey('Home', false, 50)).toBe(0);
    expect(splitAfterKey('End', false, 50)).toBe(100);
    expect(splitAfterKey('a', false, 50)).toBeNull();
  });
});

@Component({
  imports: [OxMapSwipe],
  template: `
    <div style="width: 400px; height: 300px">
      <ox-map-swipe [left]="left()" [right]="right()" [(split)]="split" [center]="[4.9, 52.37]" [zoom]="10" (onReady)="maps = $event" />
    </div>
  `,
})
class Standalone {
  readonly left = signal<SwipeSide>(RED);
  readonly right = signal<SwipeSide>(BLUE);
  readonly split = signal(50);
  maps: SwipeMaps | null = null;
}

@Component({
  imports: [OxMap, OxMapSwipe],
  template: `
    <ox-map style="width: 400px; height: 300px" [camera]="{ center: [4.9, 52.37], zoom: 9 }" (onReady)="page = $event">
      <ox-map-swipe [left]="{ clear: true, label: 'Streets' }" [right]="right" (onReady)="maps = $event" />
    </ox-map>
  `,
})
class Over {
  readonly right = BLUE;
  page: MapLibreMap | null = null;
  maps: SwipeMaps | null = null;
}

describe('OxMapSwipe', () => {
  beforeEach(() => TestBed.resetTestingModule().configureTestingModule({ providers: [provideTestMap()] }));

  it('makes two maps that move together, and restyles only the side that changed', async () => {
    const fixture = TestBed.createComponent(Standalone);
    fixture.autoDetectChanges();
    await vi.waitFor(() => expect(fixture.componentInstance.maps).toBeTruthy(), 8000);
    const { left, right } = fixture.componentInstance.maps as SwipeMaps;
    expect(left.getLayer('bg')).toBeTruthy();
    right.jumpTo({ center: [5.5, 52], zoom: 7 });
    expect(left.getZoom()).toBeCloseTo(7, 5);
    left.jumpTo({ center: [4, 51], zoom: 6 });
    expect(right.getCenter().lng).toBeCloseTo(4, 5);
    const rightStyle = right.getStyle();
    fixture.componentInstance.left.set({ basemap: paint('#0f0'), label: 'Green' });
    await vi.waitFor(() => expect(left.getPaintProperty('bg', 'background-color')).toBe('#0f0'));
    expect(right.getStyle()).toEqual(rightStyle);
    fixture.destroy();
  });

  it('shows the labels, and a divider that is a slider moved by the keys', async () => {
    const fixture = TestBed.createComponent(Standalone);
    fixture.autoDetectChanges();
    await vi.waitFor(() => expect(fixture.componentInstance.maps).toBeTruthy(), 8000);
    const host = fixture.nativeElement as HTMLElement;
    expect([...host.querySelectorAll('.ox-map-swipe-label')].map((el) => el.textContent?.trim())).toEqual(['Red', 'Blue']);
    const divider = host.querySelector('[role=slider]') as HTMLElement;
    expect(divider.getAttribute('aria-valuenow')).toBe('50');
    divider.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    divider.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true, cancelable: true }));
    expect(fixture.componentInstance.split()).toBe(62);
    divider.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(divider.getAttribute('aria-valuenow')).toBe('100');
    expect(divider.getAttribute('aria-label')).toBe('Compare the two maps');
    fixture.destroy();
  });

  it('inside ox-map follows its camera and takes no pointer of its own', async () => {
    const fixture = TestBed.createComponent(Over);
    fixture.autoDetectChanges();
    await vi.waitFor(() => expect(fixture.componentInstance.maps).toBeTruthy(), 8000);
    const page = fixture.componentInstance.page as MapLibreMap;
    const { left, right } = fixture.componentInstance.maps as SwipeMaps;
    expect(left.getZoom()).toBeCloseTo(9, 5);
    expect(right.isMoving()).toBe(false);
    page.jumpTo({ center: [6, 53], zoom: 11 });
    await vi.waitFor(() => expect(left.getZoom()).toBeCloseTo(11, 5));
    expect(right.getCenter().lat).toBeCloseTo(53, 5);
    expect(right.dragPan.isEnabled()).toBe(false);
    expect((fixture.nativeElement as HTMLElement).querySelector('ox-map-swipe')?.classList.contains('ox-map-swipe-follow')).toBe(true);
    expect((fixture.nativeElement as HTMLElement).querySelector('.ox-map-swipe-clear')).toBeTruthy();
    fixture.destroy();
  });
});
