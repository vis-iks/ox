import { provideOxMap } from '../src/maplibre-config/public-api';

/** For a test that shows a real map: MapLibre's worker, from where Vitest serves `node_modules`. */
export const provideTestMap = () => provideOxMap({ workerUrl: '/node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs', stylesheetUrl: '/node_modules/maplibre-gl/dist/maplibre-gl.css' });
