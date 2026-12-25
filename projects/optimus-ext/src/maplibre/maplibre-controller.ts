import { computed, signal, untracked } from '@angular/core';
import type { Map as MapLibreMap, MapMouseEvent } from 'maplibre-gl';
import type { LngLat, MapCamera, MapController, MapFrame, MapInset } from 'optimus-ext/geo';

const NO_INSET: MapInset = { left: 0, right: 0, top: 0, bottom: 0 };

export interface MapFrameOptions {
  /** Pixels covered by things on top of the map, plus any margin wanted around the bounds. */
  readonly inset?: MapInset;
  /** Milliseconds of the flight; 1200 by default, 0 under reduced motion. */
  readonly duration?: number;
  /** A small area is not zoomed in past this. */
  readonly maxZoom?: number;
}

/** A still of the map (`MapLibreController.snapshot`): a JPEG data URL cropped to `width`×`height`. */
export interface MapSnapshotOptions {
  /** Output size, px; the map is cropped to this aspect ratio around its centre. 320×180 by default. */
  readonly width?: number;
  readonly height?: number;
  /** First JPEG quality tried (0.7); lowered in steps until the URL fits `maxLength`. */
  readonly quality?: number;
  /** The longest data URL accepted, in characters; `null` when even the lowest quality is longer. */
  readonly maxLength?: number;
  /** Wait until the map is still and its tiles have loaded (after a flight). Default `false`: now. */
  readonly whenIdle?: boolean;
}

/**
 * Passed with every move a control makes: listeners (`movestart`) see the move as the viewer's own,
 * as a drag would be — so a map that re-frames its data after a resize leaves it alone.
 */
export const CONTROL_MOVE = { fromControls: true } as const;

function reducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * A `MapController` over a MapLibre map the component made itself : `attach` it once
 * the map exists. Camera updates are batched to one per animation frame, so a pan does not render
 * the controls more often than the map itself.
 */
export class MapLibreController implements MapController {
  private readonly cameraState = signal<MapCamera | null>(null);
  private readonly pointerState = signal<LngLat | null>(null);
  private readonly fitState = signal(false);
  readonly camera = this.cameraState.asReadonly();
  readonly pointer = this.pointerState.asReadonly();
  readonly canFit = this.fitState.asReadonly();
  private readonly map = signal<MapLibreMap | null>(null);
  private readonly frame = signal(0);
  private readonly fitter = signal<(() => void) | null>(null);

  /** Starts reading `map`; `fit` frames the page's data (omit when there is no such thing). */
  attach(map: MapLibreMap, fit?: () => void): void {
    this.map.set(map);
    this.fitter.set(fit ?? null);
    this.fitState.set(!!fit);
    const read = (): void => {
      this.frame.set(0);
      const center = map.getCenter();
      this.cameraState.set({ center: [center.lng, center.lat], zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() });
    };
    const schedule = (): void => {
      if (this.frame()) return;
      this.frame.set(typeof requestAnimationFrame === 'function' ? requestAnimationFrame(read) : (read(), 0));
    };
    map.on('move', schedule);
    map.on('load', schedule);
    map.on('mousemove', (event: MapMouseEvent) => this.pointerState.set([event.lngLat.lng, event.lngLat.lat]));
    map.on('mouseout', () => this.pointerState.set(null));
    map.once('remove', () => {
      if (this.frame() && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this.frame());
      this.map.set(null);
    });
    read();
  }

  zoomBy(delta: number): void {
    const map = this.map();
    map?.easeTo({ zoom: map.getZoom() + delta, duration: reducedMotion() ? 0 : 250 }, CONTROL_MOVE);
  }

  resetNorth(): void {
    this.map()?.easeTo({ bearing: 0, pitch: 0, duration: reducedMotion() ? 0 : 400 }, CONTROL_MOVE);
  }

  flyTo(center: LngLat, zoom?: number): void {
    const map = this.map();
    map?.easeTo({ center: [center[0], center[1]], zoom: zoom ?? map.getZoom(), duration: reducedMotion() ? 0 : 600 }, CONTROL_MOVE);
  }

  /**
   * Moves to a stored camera — a scene, a bookmark — so that it reads the same on any screen: the
   * area the author saw (`bounds`) is fitted into the part of the map that `inset` leaves free
   * (a text panel, a bottom sheet, a floating bar), whatever its aspect ratio; without bounds, the
   * centre goes to the middle of that free part at the stored zoom. `duration: 0` jumps.
   */
  frameCamera(target: MapFrame, options: MapFrameOptions = {}): void {
    const map = untracked(this.map);
    if (!map) return;
    const inset = options.inset ?? NO_INSET;
    const duration = reducedMotion() ? 0 : (options.duration ?? 1200);
    const bearing = target.bearing ?? 0;
    const pitch = target.pitch ?? 0;
    const fitted = target.bounds
      ? map.cameraForBounds(
          [
            [target.bounds[0][0], target.bounds[0][1]],
            [target.bounds[1][0], target.bounds[1][1]],
          ],
          { padding: inset, bearing, maxZoom: options.maxZoom ?? 20 },
        )
      : undefined;
    if (fitted?.center !== undefined && fitted.zoom !== undefined) {
      map.flyTo({ center: fitted.center, zoom: fitted.zoom, bearing, pitch, duration, essential: true }, CONTROL_MOVE);
      return;
    }
    const offset: [number, number] = [(inset.left - inset.right) / 2, (inset.top - inset.bottom) / 2];
    map.flyTo({ center: [target.center[0], target.center[1]], zoom: target.zoom, bearing, pitch, offset, duration, essential: true }, CONTROL_MOVE);
  }

  /** Eases to a point, zooming in to at least `minZoom`: picking something to follow. */
  glideTo(center: LngLat, minZoom: number, inset: MapInset = NO_INSET): void {
    const map = this.map();
    if (!map) return;
    map.easeTo({ center: [center[0], center[1]], zoom: Math.max(map.getZoom(), minZoom), padding: inset, duration: reducedMotion() ? 0 : 700 }, CONTROL_MOVE);
  }

  /** Puts a point in the middle at once; called on every frame it keeps a moving thing centred. */
  centerOn(center: LngLat, inset: MapInset = NO_INSET): void {
    this.map()?.jumpTo({ center: [center[0], center[1]], padding: inset }, CONTROL_MOVE);
  }

  /** Where a map position is on screen now, in px from the map's top left; `null` before the map exists. For overlays that follow something on the map. */
  project(position: LngLat): { readonly x: number; readonly y: number } | null {
    const at = this.map()?.project([position[0], position[1]]);
    return at ? { x: at.x, y: at.y } : null;
  }

  /** Calls back when the viewer starts dragging the map; returns the function that stops listening. */
  onDragStart(callback: () => void): () => void {
    const map = untracked(this.map);
    if (!map) return () => undefined;
    map.on('dragstart', callback);
    return () => map.off('dragstart', callback);
  }

  fit(): void {
    this.fitter()?.();
  }

  /**
   * A still of what the map shows (a thumbnail), or `null` without a map, on a canvas the browser
   * will not read (tiles without CORS) or when it does not fit `maxLength`. The map's drawing
   * buffer is not kept between frames, so the picture is copied inside the next `render` event,
   * while the frame is still there; `whenIdle` waits for the map to settle first.
   */
  async snapshot(options: MapSnapshotOptions = {}): Promise<string | null> {
    const map = this.map();
    if (!map || typeof document === 'undefined') return null;
    if (options.whenIdle && (!map.loaded() || map.isMoving())) await new Promise<void>((resolve) => map.once('idle', () => resolve()));
    if (this.map() !== map) return null;
    const width = options.width ?? 320;
    const height = options.height ?? 180;
    const still = await new Promise<HTMLCanvasElement | null>((resolve) => {
      map.once('render', () => {
        const source = map.getCanvas();
        const scale = Math.max(width / source.width, height / source.height);
        const sw = width / scale;
        const sh = height / scale;
        const out = document.createElement('canvas');
        out.width = width;
        out.height = height;
        const context = out.getContext('2d');
        if (!context || source.width === 0 || source.height === 0) return resolve(null);
        context.drawImage(source, (source.width - sw) / 2, (source.height - sh) / 2, sw, sh, 0, 0, width, height);
        resolve(out);
      });
      map.triggerRepaint();
    });
    if (!still) return null;
    const maxLength = options.maxLength ?? Infinity;
    try {
      for (let quality = options.quality ?? 0.7; quality >= 0.2; quality -= 0.1) {
        const url = still.toDataURL('image/jpeg', quality);
        if (url.length <= maxLength) return url;
      }
    } catch {
      // A tainted canvas (a tile server without CORS) cannot be read.
    }
    return null;
  }

  readonly element = computed<HTMLElement | null>(() => this.map()?.getContainer() ?? null);
}
