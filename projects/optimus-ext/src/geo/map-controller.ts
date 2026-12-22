import { InjectionToken, type Signal } from '@angular/core';
import type { LngLat } from './geo';

/** Where a map looks: what the on-map controls (compass, scale, readout) read. */
export interface MapCamera {
  readonly center: LngLat;
  readonly zoom: number;
  /** Degrees clockwise from north. */
  readonly bearing: number;
  readonly pitch: number;
}

/**
 * What the on-map controls (`ox-map-controls`, `ox-map-scale`, `ox-map-coordinates` …) need of a
 * map, whichever component or library draws it: the camera and the position under the pointer as
 * signals, and the few moves a control makes.
 */
export interface MapController {
  readonly camera: Signal<MapCamera | null>;
  /** The map position under the pointer, `null` when the pointer is off the map. */
  readonly pointer: Signal<LngLat | null>;
  /** Whether `fit()` does something (the map frames its own data). */
  readonly canFit: Signal<boolean>;
  zoomBy(delta: number): void;
  resetNorth(): void;
  flyTo(center: LngLat, zoom?: number): void;
  /** Frames the map's data, when it has a notion of that. */
  fit(): void;
  /** The element the map draws into (fullscreen falls back to it). */
  element(): HTMLElement | null;
}

/** A controller that also says where a position is on screen: what a card pinned to a point needs. */
export interface MapProjection {
  readonly camera: Signal<MapCamera | null>;
  project(position: LngLat): { readonly x: number; readonly y: number } | null;
}

/** Pixels of the map covered by something on top of it: "centre" is then the middle of the rest. */
export interface MapInset {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** A stored camera (`MapLibreController.frameCamera`): centre and zoom, and the area it showed, which wins when set. */
export interface MapFrame {
  readonly center: LngLat;
  readonly zoom: number;
  readonly bearing?: number;
  readonly pitch?: number;
  /** `[[west, south], [east, north]]`: what was in view when the camera was stored. */
  readonly bounds?: readonly [LngLat, LngLat] | null;
}

/**
 * The map a control belongs to. `ox-map` provides it, so a control placed inside the map needs no
 * wiring; provide your own for another map library, or give a control its `map` input.
 */
export const MAP_CONTROLLER = new InjectionToken<MapController & MapProjection>('MAP_CONTROLLER');
