import type { MapLegendPattern, MapLegendSymbol } from 'optimus-ext/map-legend';

/** One layer of the map, as the list shows it. The list never changes it: it says what the viewer asked for. */
export interface MapLayerEntry<T = unknown> {
  /** Unique; what every output reports. */
  readonly id: string;
  /** Its name. */
  readonly label: string;
  /** A line of explanation: a tooltip on the name. */
  readonly description?: string;
  /** Shown on the map; `true` when left out. */
  readonly visible?: boolean;
  /** 0 to 1; `1` when left out. */
  readonly opacity?: number;
  /** How many features it holds; shown beside the name. */
  readonly count?: number | null;
  /** It is being loaded: a spinner in place of the count. */
  readonly loading?: boolean;
  /** It failed (already translated): said under the row. */
  readonly error?: string | null;
  /** The `id` of a group of `groups`; without one it stands above them. */
  readonly group?: string;
  /** What it looks like on the map: the symbol of its row (`ox-map-legend-swatch`). A plain disc by default. */
  readonly symbol?: MapLegendSymbol;
  /** Any CSS colour, tokens too, of the symbol. */
  readonly color?: string;
  readonly pattern?: MapLegendPattern;
  /** For the `icon` symbol: a name of the marker icon registry. */
  readonly icon?: string;
  /** Yours: comes back with the entry in a template. */
  readonly data?: T;
}

/** A title over some of the layers. */
export interface MapLayerGroup {
  readonly id: string;
  readonly title: string;
}

/** The layers under one title (`group` is `null` for those above them all). */
export interface MapLayerSection {
  readonly group: MapLayerGroup | null;
  readonly layers: readonly MapLayerEntry[];
}

/** The layers in sections: the ones without a group first, then each group in the order of `groups`, each keeping the order of `layers`. A group without layers is left out. */
export function layerSections(layers: readonly MapLayerEntry[], groups: readonly MapLayerGroup[]): readonly MapLayerSection[] {
  const known = new Set(groups.map((group) => group.id));
  const loose = layers.filter((layer) => !layer.group || !known.has(layer.group));
  const sections: MapLayerSection[] = loose.length ? [{ group: null, layers: loose }] : [];
  for (const group of groups) {
    const own = layers.filter((layer) => layer.group === group.id);
    if (own.length) sections.push({ group, layers: own });
  }
  return sections;
}

/** `ids` with the one at `from` moved to `to` (both clamped); the same array when nothing moves. */
export function moveId(ids: readonly string[], from: number, to: number): readonly string[] {
  const next = [...ids];
  const target = Math.max(0, Math.min(next.length - 1, to));
  if (from < 0 || from >= next.length || from === target) return ids;
  const [moved] = next.splice(from, 1);
  next.splice(target, 0, moved);
  return next;
}

/**
 * The order of all the layers after the ones of one section took a new order: they keep the places
 * they held among the others, so layers of another group stay where they were.
 */
export function reorderWithin(all: readonly string[], section: readonly string[], order: readonly string[]): readonly string[] {
  const inside = new Set(section);
  let next = 0;
  return all.map((id) => (inside.has(id) ? order[next++] : id));
}

/** The opacity a slider value (percent) is, 0 to 1. */
export function opacityOf(percent: number): number {
  return Math.min(1, Math.max(0, percent / 100));
}
