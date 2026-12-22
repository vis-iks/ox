import { DestroyRef, InjectionToken, inject } from '@angular/core';
import { type TileAsk, parseTileUrl } from 'optimus-ext/maplibre';
import { type AddProtocolAction, addProtocol, removeProtocol } from 'maplibre-gl';

/** MapLibre's custom protocols (a spec swaps in a fake: jsdom's maplibre is mocked). */
export interface TileProtocols {
  add(name: string, load: AddProtocolAction): void;
  remove(name: string): void;
}

export const TILE_PROTOCOLS = new InjectionToken<TileProtocols>('MapLibre tile protocols', {
  providedIn: 'root',
  factory: () => ({ add: (name, load) => addProtocol(name, load), remove: (name) => removeProtocol(name) }),
});

/**
 * Loads the tiles of MapLibre protocol `name` through `load` while the caller lives (call it in an
 * injection context: a layer's constructor). For tiles behind a login: MapLibre's own
 * requests carry no token, your own HTTP client does. `load` gets the parsed tile and MapLibre's
 * abort; a URL that is not a tile of `name` fails without asking it.
 */
export function useTileProtocol(name: string, load: (tile: TileAsk, abort: AbortController) => Promise<ArrayBuffer>): void {
  const protocols = inject(TILE_PROTOCOLS);
  protocols.add(name, async (params, abort) => {
    const tile = parseTileUrl(name, params.url);
    if (!tile) throw new Error(`Not a ${name} tile: ${params.url}`);
    return { data: await load(tile, abort) };
  });
  inject(DestroyRef).onDestroy(() => protocols.remove(name));
}
