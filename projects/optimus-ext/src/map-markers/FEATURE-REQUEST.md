# Feature request: MapMarkers

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2. A part of `<p-map>`
(`src/map/FEATURE-REQUEST.md`).

## The gap

An app with places draws them as HTML elements and slows down at a few hundred, or builds the same
canvas layer every time: an icon on a disc in the item's colour, a name under it that follows the
basemap's font, clusters that zoom in when clicked, a ring on the hovered and the selected one. And a
single place with content of your own (a photo, a badge, a draggable "meeting point") is a different
tool, an HTML marker. Optimus has neither.

## Who needs it

Stores, deliveries, sensors, listings, trips: any page with places on a map. The parts come from a
real map app (places and search results) and this template's Atlas.

## API

`<p-map-markers>` here is `<ox-map-markers>` (class `OxMapMarkers`, `optimus-ext/map-markers`),
and `<ox-map-marker>` (`OxMapMarker`) for one. Both go inside `ox-map`.

| Input of `ox-map-markers` | Type | Default | What |
|---|---|---|---|
| `items` | `{ id, position, label?, icon?, color?, severity?, data? }[]` | `[]` | The places |
| `shape` | `'disc' \| 'pin'` | `'disc'` | The point is the disc's middle, or the pin's tip |
| `cluster`, `clusterRadius`, `clusterMaxZoom` | `boolean`, px, zoom | `true`, `40`, `14` | Bubbles with a count; a click zooms in |
| `labels` | `boolean` | `true` | Names under the markers |
| `severityColors` | `Partial<Record<MapSeverity, string>>` | `{}` | Over the theme's |
| `selectedId` | `string \| null` | `null` | Two-way |
| `listLimit` | `number` | `100` | Places in the page's list for the keyboard; `0` for none |
| `layerId`, `slot`, `rank`, `ariaLabel` | | | |

**Outputs:** `onSelect` (the item), `onHover` (the item or `null`).
**Templates:** `oxMapMarkersItem` (a list entry; context: the item and `selected`), also `itemTemplate`.

| Input of `ox-map-marker` | Type | Default | What |
|---|---|---|---|
| `position` | `[lng, lat]` | `[0, 0]` | Two-way |
| `draggable` | `boolean` | `false` | By pointer; arrow keys once focused |
| `anchor`, `offset` | MapLibre's | `center`, `[0, 0]` | |
| `label`, `step` | `string \| null`, px | `null`, `10` | Name; arrow-key step (shift: four times) |

**Outputs:** `onDragStart`, `onDragEnd`. **Templates:** `oxMapMarkerContent`, also `contentTemplate`; the
content may also be projected, and a dot shows without.
**Pure, exported:** `markerFeatures`, `markerLayers`, `markerColorOf`, and from `maplibre`:
`registerMarkerGlyph` (the icon registry: an icon is a name with path data on a 24 × 24 box),
`drawMarkerImage`, `markerImageId`, `installMarkerImages`.
**Pass-through sections:** `host`, `root`, `list`, `item`; `ox-map-marker`: `host`, `marker`, `dot`.
**Tokens:** `oxmapmarkers.*`: `ring`, `severity.<name>.color`, `item`, `marker`, `dot`. The canvas reads
the colours as CSS variables, with the primitive as the fallback.
**Translation:** `aria.oxMapMarkersLabel`, `aria.oxMapMarkerLabel`, `aria.oxMapMarkerDraggable`.

## Accessibility

- The canvas has no focusable parts, so the same places are a list of buttons in the page
  (`aria-pressed` on the selected one); focusing one rings it on the map.
- A draggable marker is a focusable `button` with a name and a description of its keys; arrows move it,
  shift moves it further. Nothing needs the pointer.
- Names under the markers are the item's `label`; a basemap without `glyphs` has no font to letter them
  in, so they are left out there, and the list still names every place.
- The ring and the severity colours are never the only signal: the list says the name, the `data` is yours.
- Motion: a click on a cluster zooms without animation under `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark; canvas colours are resolved from the theme and again
when it changes.

## Demo

- `demos/map-markers.ts`; tests on a real map in headless Chromium: `map-markers.test.ts`.

## Open questions for the maintainers

1. Should icons come from Optimus's icon set directly (its glyph data in the registry) instead of a registry the app fills?
2. Is a list in the page the right accessible twin of a canvas layer, or a component of its own (`ox-map-place-list`)?
