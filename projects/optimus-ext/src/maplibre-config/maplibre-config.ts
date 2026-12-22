import { InjectionToken, type Provider } from '@angular/core';

/** Where the files MapLibre needs beside its code are served from. */
export interface OxMapConfig {
  /** MapLibre's worker, when your bundler does not find it (`/maplibre-gl-worker.mjs`, copied from `node_modules/maplibre-gl/dist`). */
  readonly workerUrl?: string;
  /** MapLibre's stylesheet, linked when the first map is made; leave it out when the app already has it. */
  readonly stylesheetUrl?: string;
}
export const OX_MAP_CONFIG = new InjectionToken<OxMapConfig>('OX_MAP_CONFIG', { providedIn: 'root', factory: () => ({}) });

/** The settings of every `ox-map` of the app: where MapLibre's worker and stylesheet are. */
export function provideOxMap(config: OxMapConfig): Provider {
  return { provide: OX_MAP_CONFIG, useValue: config };
}
