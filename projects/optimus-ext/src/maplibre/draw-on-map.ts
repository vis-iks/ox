import type { Map as MapLibreMap } from 'maplibre-gl';
import { ensureSlots } from './map-slots';

/**
 * Runs `draw` now, or once the map's style has loaded when it has not yet (a reload, a basemap
 * swap: MapLibre refuses sources until then; `isStyleLoaded()` is false while tiles load, so it
 * is tried rather than asked). Returns the cancel.
 */
export function whenStyleLoaded(map: MapLibreMap, draw: () => void): () => void {
  const attempt = (): boolean => {
    try {
      draw();
      return true;
    } catch {
      return false;
    }
  };
  if (attempt()) return () => undefined;
  let done = false;
  let queued = false;
  // Tried again after the event, never inside it: MapLibre fires `styledata` in a frame, after it
  // worked out the style's layers and before it draws them, and a layer added then is drawn
  // unevaluated, which throws in its drawing.
  const retry = (): void => {
    if (queued) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      if (done || !attempt()) return;
      done = true;
      map.off('styledata', retry);
    });
  };
  map.on('styledata', retry);
  return () => {
    done = true;
    map.off('styledata', retry);
  };
}

/** What is drawn on the map with `drawOnMap`. */
export interface MapDrawing {
  /**
   * Adds its sources and layers (and draws what it shows now); may throw while the style
   * loads. Adds only what is missing: it runs again on every new style, and a basemap swap usually
   * carries its layers over (`swapBasemap`).
   */
  add(): void;
  /** Takes them off again; must cope with a part that was never added. */
  remove(): void;
}

/**
 * Keeps a drawing on the map: `add` once the map's style has loaded (after the
 * slots' markers, `ensureSlots`), and again on each new style (`style.load`: a swap that could not carry everything over, a reload); the
 * returned stop cancels a pending add and calls `remove`. Call it in an effect and stop it in
 * the effect's cleanup.
 */
export function drawOnMap(map: MapLibreMap, drawing: MapDrawing): () => void {
  // The slots' markers first, so a drawing that adds into a slot finds them.
  const add = (): void => {
    ensureSlots(map);
    drawing.add();
  };
  let cancel = whenStyleLoaded(map, add);
  const again = (): void => {
    cancel();
    cancel = whenStyleLoaded(map, add);
  };
  map.on('style.load', again);
  return () => {
    cancel();
    map.off('style.load', again);
    drawing.remove();
  };
}
