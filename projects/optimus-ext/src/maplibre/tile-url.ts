/** One tile MapLibre asks a protocol for: `<name>://[<path>/]{z}/{x}/{y}[?<query>]`. */
export interface TileAsk {
  /** What comes before the zoom (a radar frame, `tiles`); empty when nothing does. */
  readonly path: readonly string[];
  readonly z: number;
  readonly x: number;
  readonly y: number;
  readonly query: URLSearchParams;
}

/** `radar://s179/6/33/21?v=7` on `radar` → path `['s179']`, z 6, x 33, y 21, `v=7`; `null` for anything else. */
export function parseTileUrl(protocol: string, url: string): TileAsk | null {
  const prefix = `${protocol}://`;
  if (!url.startsWith(prefix)) return null;
  const [where, query = ''] = url.slice(prefix.length).split('?', 2);
  const parts = where.split('/');
  if (parts.length < 3 || parts.some((part) => !part)) return null;
  const [z, x, y] = parts.slice(-3);
  if (![z, x, y].every((part) => /^\d+$/.test(part))) return null;
  return { path: parts.slice(0, -3), z: Number(z), x: Number(x), y: Number(y), query: new URLSearchParams(query) };
}
