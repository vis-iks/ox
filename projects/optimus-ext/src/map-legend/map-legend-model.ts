/** How an entry's symbol is drawn: a disc, a disc with an icon, a solid, dashed or dotted line, a plain or hatched area, or a heat ramp. Shape and pattern, not only colour. */
export type MapLegendSymbol = 'disc' | 'icon' | 'line' | 'dashed' | 'dotted' | 'area' | 'hatched' | 'heat';

/** How a line or an area is drawn besides its colour, so a legend never relies on colour alone. */
export type MapLegendPattern = 'solid' | 'dashed' | 'dotted' | 'hatched';

/** One symbol and its name: what a layer or a kind of feature looks like on the map. */
export interface MapLegendSymbolEntry {
  readonly kind?: 'symbol';
  /** Unique; what `hidden` and `onToggle` use. */
  readonly id: string;
  /** Its name. */
  readonly label: string;
  readonly symbol: MapLegendSymbol;
  /** Over the pattern the symbol names: a `line` with `dotted`, an `area` with `hatched`. */
  readonly pattern?: MapLegendPattern;
  /** Any CSS colour, tokens too; the theme's primary by default. */
  readonly color?: string;
  /** For `icon`: a name of the marker icon registry (`pi-home`, or one you added with `registerMarkerGlyph`), so the legend matches the map. */
  readonly icon?: string;
  /** The entry is a button that shows or hides what it explains (`hidden`, two-way). */
  readonly switchable?: boolean;
}

/** Colours that mean values: in steps (one block each) or as a gradient. */
export interface MapLegendScaleEntry {
  readonly kind: 'scale';
  readonly id: string;
  /** What the colours measure (`Travel time`). */
  readonly label?: string;
  /** `steps` is one block a colour, `gradient` a smooth ramp. */
  readonly mode?: 'steps' | 'gradient';
  /** Any CSS colours, from low to high. */
  readonly colors: readonly string[];
  /** Under the colours: one for each step, or the two ends (more are spread evenly) of a gradient. */
  readonly labels?: readonly string[];
  readonly switchable?: boolean;
}

/** Sizes that mean values: circles from small to large. */
export interface MapLegendSizesEntry {
  readonly kind: 'sizes';
  readonly id: string;
  readonly label?: string;
  /** The circles, with their diameter in pixels and what it stands for. */
  readonly sizes: readonly { readonly size: number; readonly label: string }[];
  /** The circles' colour; the theme's primary by default. */
  readonly color?: string;
  readonly switchable?: boolean;
}

/** Anything a legend can show. */
export type MapLegendEntry = MapLegendSymbolEntry | MapLegendScaleEntry | MapLegendSizesEntry;

/** Entries under a title, which can be folded away. */
export interface MapLegendGroup {
  /** Unique; what `collapsedGroups` uses. */
  readonly id: string;
  /** Without a title the entries stand alone. */
  readonly title?: string;
  readonly entries: readonly MapLegendEntry[];
}

/** `ids` with `id` added when it is not in, taken out when it is. */
export function toggleId(ids: readonly string[], id: string): readonly string[] {
  return ids.includes(id) ? ids.filter((one) => one !== id) : [...ids, id];
}

/** The CSS of a smooth ramp through `colors`, left to right. A single colour is a flat one. */
export function gradientOf(colors: readonly string[]): string {
  return colors.length > 1 ? `linear-gradient(to right, ${colors.join(', ')})` : `linear-gradient(${colors[0] ?? 'transparent'}, ${colors[0] ?? 'transparent'})`;
}

/** The labels under a scale, each with its place along the bar as a share (0 to 1): the steps' labels in the middle of their block, a gradient's spread from end to end. */
export function scaleTicks(entry: Pick<MapLegendScaleEntry, 'mode' | 'colors' | 'labels'>): readonly { readonly label: string; readonly at: number }[] {
  const labels = entry.labels ?? [];
  if (entry.mode === 'steps') return labels.map((label, i) => ({ label, at: (i + 0.5) / Math.max(1, entry.colors.length) }));
  return labels.map((label, i) => ({ label, at: labels.length < 2 ? 0 : i / (labels.length - 1) }));
}

/** An entry's name for a screen reader: a scale reads "Travel time: 0 min to 60 min". */
export function entryName(entry: MapLegendEntry, between: string): string {
  if (entry.kind === 'scale') {
    const labels = entry.labels ?? [];
    const range = labels.length > 1 ? between.replace('{from}', labels[0]).replace('{to}', labels[labels.length - 1]) : '';
    return [entry.label, range].filter(Boolean).join(': ');
  }
  if (entry.kind === 'sizes') return [entry.label, entry.sizes.map((one) => one.label).join(', ')].filter(Boolean).join(': ');
  return entry.label;
}

/** The groups of a legend: groups as given, or a single group without a title for plain entries. */
export function legendGroups(groups: readonly MapLegendGroup[], entries: readonly MapLegendEntry[]): readonly MapLegendGroup[] {
  return entries.length ? [{ id: '', entries }, ...groups] : groups;
}
