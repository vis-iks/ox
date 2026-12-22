import { basemapStyle, basemapPartsOf, rasterStyle, swapBasemap, NO_BASEMAP_PARTS } from './basemap';
import { parseTileUrl } from './tile-url';

describe('basemaps', () => {
  it('takes one tile URL or an array of servers everywhere', () => {
    const one = 'https://a.example/{z}/{x}/{y}.png';
    const two = 'https://b.example/{z}/{x}/{y}.png';
    const tiles = (basemap: Parameters<typeof basemapStyle>[0]): unknown => (basemapStyle(basemap) as unknown as { sources: { basemap: { tiles: string[] } } }).sources.basemap.tiles;
    expect(tiles(one)).toEqual([one]);
    expect(tiles([one, two])).toEqual([one, two]);
    expect(tiles({ tiles: [one, two], attribution: '© Example' })).toEqual([one, two]);
    expect(basemapStyle('https://example.com/style.json')).toBe('https://example.com/style.json');
  });

  it('swaps the basemap under what the page drew', () => {
    const first = rasterStyle({ tiles: 'a' }, 'first');
    const drawn = { ...first, sources: { ...first.sources, mine: { type: 'geojson', data: 'x' } as const }, layers: [...first.layers, { id: 'mine', type: 'line', source: 'mine' } as const] };
    const next = swapBasemap(drawn, rasterStyle({ tiles: 'b' }, 'second'), basemapPartsOf(first));
    expect(next.layers.map((layer) => layer.id)).toEqual(['second', 'mine']);
    expect(Object.keys(next.sources)).toEqual(['second', 'mine']);
    expect(swapBasemap(undefined, first, NO_BASEMAP_PARTS)).toBe(first);
  });

  it('reads a tile out of a protocol URL', () => {
    expect(parseTileUrl('radar', 'radar://s179/6/33/21?v=7')).toMatchObject({ path: ['s179'], z: 6, x: 33, y: 21 });
    expect(parseTileUrl('radar', 'other://6/33/21')).toBeNull();
  });
});
