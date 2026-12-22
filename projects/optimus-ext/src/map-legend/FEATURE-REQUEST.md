# Feature request: MapLegend

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2. A part of `<p-map>`
(`src/map/FEATURE-REQUEST.md`).

## The gap

A map without a legend is a picture. Optimus has charts with legends but nothing for the symbols of a
map: a disc with an icon, a solid or dashed line, a hatched area, a colour scale in steps or as a
gradient, circles for sizes, grouped, folded away on a phone, and switched on and off. Pages draw it
by hand as swatches that only differ by colour.

## Who needs it

Any map with more than one layer or a coloured scale: coverage, travel times, density, status.

## API

`<p-map-legend>` here is `<ox-map-legend>` (class `OxMapLegend`, `optimus-ext/map-legend`),
and `<ox-map-legend-swatch>` (`OxMapLegendSwatch`) for one symbol. It needs no map: put it in a corner
of `ox-map` (`oxCorner`) or beside any map.

| Input of `ox-map-legend` | Type | Default | What |
|---|---|---|---|
| `entries` | `MapLegendEntry[]` | `[]` | Without a group |
| `groups` | `{ id, title?, entries }[]` | `[]` | Entries under titles |
| `title` | `string \| null` | `null` | The heading |
| `collapsible`, `open` | `boolean` | `false`, `true` | The heading folds the legend away; `open` is two-way |
| `collapsibleGroups`, `collapsedGroups` | `boolean`, `string[]` | `true`, `[]` | A group folds by its title; two-way |
| `hidden` | `string[]` | `[]` | Ids of switchable entries switched off; two-way |
| `bare` | `boolean` | `false` | No frame, for a panel of your own |

An entry is one of: a **symbol** (`id`, `label`, `symbol`: `disc`, `icon`, `line`, `dashed`, `dotted`,
`area`, `hatched` or `heat`; `color`, `icon`, `pattern`), a **scale** (`kind: 'scale'`, `colors`,
`labels`, `mode`: `steps` or `gradient`) or **sizes** (`kind: 'sizes'`, `sizes: { size, label }[]`,
`color`). Any entry may be `switchable`.

**Outputs:** `onToggle` (`{ id, hidden }`). **Templates:** `oxMapLegendEntry`, `oxMapLegendSymbol`
(context: the entry and `hidden`), also `entryTemplate` and `symbolTemplate`.
**Swatch inputs:** `symbol`, `pattern`, `color`, `icon`; project the name, or an element with `oxMapLegendIcon` for the disc.
**Pure, exported:** `toggleId`, `gradientOf`, `scaleTicks`, `entryName`, `legendGroups`.
**Pass-through sections:** `host`, `root`, `title`, `group`, `groupTitle`, `entries`, `entry`, `label`,
`scale`, `bar`, `step`, `ticks`, `tick`, `sizes`, `circles`, `size`, `circle`; the swatch: `host`, `swatch`, `swatchSymbol`, `swatchLabel`.
**Tokens:** `oxmaplegend.*`: `root`, `title`, `groupTitle`, `entry`, `hidden`, `scale`, `tick`, `swatch`.
**Translation:** `oxMapLegendTitle`, `aria.oxMapLegendLabel`, `aria.oxMapLegendRange`.

## Accessibility

- A legend is a named group; each group has its title as its name; entries are a list.
- Colour is never the only signal: lines differ by pattern, areas by hatching, discs by icon.
- A colour scale or sizes entry is an image with a name that reads its range ("Density: low to high"); the
  labels are text on the page too.
- A switchable entry is a real button with `aria-pressed`; titles that fold have `aria-expanded`.
- The chevron's turn stands still with `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark: frame, text and swatch colours are tokens.

## Demo

- `demos/map-legend.ts`; tests: `map-legend.test.ts`.

## Open questions for the maintainers

1. Should a legend read the layers it explains from the map (`ox-map-layer-list`) instead of being written by hand?
2. Is a gradient with only its two ends labelled enough, or should it take values with positions?
