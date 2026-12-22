import { DestroyRef, InjectionToken, type Signal, effect, inject, signal, untracked } from '@angular/core';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { drawOnMap } from './draw-on-map';
import type { MapLibreController } from './maplibre-controller';
import { observeTheme, resolveCssColor } from './theme-colors';

/** The map around a component that draws on it: what `ox-map` provides to everything inside it. */
export interface OxMapRef {
  /** The MapLibre map, `null` until it exists. */
  readonly map: Signal<MapLibreMap | null>;
  readonly controller: MapLibreController;
  /** Nothing is moving or loading: a click now falls on what the map shows. */
  readonly settled: Signal<boolean>;
}

/** The map a layer, marker or tool belongs to. Provide your own to use them on a map you made yourself. */
export const OX_MAP = new InjectionToken<OxMapRef>('OX_MAP');

/**
 * Keeps a drawing on the map around the caller: `draw` runs once the map can take it, again after
 * each basemap swap and whenever a signal it reads changes, and `erase` when the caller goes. Call
 * it in an injection context. `draw` adds what is missing and updates the rest.
 */
export function injectDrawing(draw: (map: MapLibreMap) => void, erase: (map: MapLibreMap) => void): void {
  const ref = inject(OX_MAP);
  const version = signal(0);
  let stop: (() => void) | null = null;
  let ready = false;
  effect((onCleanup) => {
    const map = ref.map();
    if (!map) return;
    stop = untracked(() =>
      drawOnMap(map, {
        add: () => {
          untracked(() => draw(map));
          ready = true;
          queueMicrotask(() => version.update((n) => n + 1));
        },
        remove: () => {
          try {
            erase(map);
          } catch {
            // The map is going away with its style.
          }
        },
      }),
    );
    onCleanup(() => {
      ready = false;
      stop?.();
      stop = null;
    });
  });
  effect(() => {
    version();
    const map = ref.map();
    if (!map || !ready) return;
    try {
      draw(map);
    } catch {
      // The style is being swapped: `drawOnMap` draws again on the new one.
    }
  });
}

/** A number that goes up when the theme changes: read it where you resolve a colour. */
export function injectThemeVersion(): Signal<number> {
  const version = signal(0);
  observeTheme(inject(DestroyRef), () => version.update((n) => n + 1));
  return version.asReadonly();
}

/**
 * `value` with every CSS colour MapLibre cannot read (`var(--p-primary-color)`, `color-mix(…)`)
 * resolved inside `host`, also deep in an expression. Other values stay as they are.
 */
export function resolvePaint<T>(host: Element, value: T): T {
  if (typeof value === 'string') return (/\b(var|color-mix|light-dark|oklch)\(/.test(value) ? resolveCssColor(host, value) : value) as T;
  if (Array.isArray(value)) return value.map((item: unknown) => resolvePaint(host, item)) as T;
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, resolvePaint<unknown>(host, item)])) as T;
  return value;
}
