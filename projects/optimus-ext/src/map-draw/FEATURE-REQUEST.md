# Feature request: MapDraw

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has no map (see `src/map/FEATURE-REQUEST.md`). Drawing and editing shapes (a pin, a route, a
parcel, a service radius, a selection box) is asked of most map apps, and the details are what take
the time: finishing a line on a phone, dragging a vertex without panning the map, adding a vertex from
the middle of a side, keeping a rectangle square, resizing a circle in metres, snapping to what is
already there, undo. This is built on MapLibre alone (about 700 lines), with no drawing library to
download; Terra Draw was considered and not needed for this scope.

## Who needs it

Any app where people mark places or areas: fences, plots, routes, coverage, search areas.

## API

`<p-map-draw>` here is `<ox-map-draw>` (class `OxMapDraw`, `optimus-ext/map-draw`). It goes
inside `<ox-map>`, finds the map by injection and imports MapLibre's types only (no MapLibre code at run time).

| Input | Type | Default | What |
|---|---|---|---|
| `features` | `DrawFeature[]` | `[]` | Two-way: GeoJSON features with an `id` and `properties.shape` (`point`, `line`, `polygon`, `circle`, `rectangle`) |
| `mode` | `'off' \| 'select' \| shape` | `'select'` | Two-way: what a click does |
| `selected` | `string \| null` | `null` | Two-way: the selected shape's id |
| `color` | CSS colour | primary | Tokens too; a shape's `properties.color` wins |
| `snapTo` | GeoJSON | `null` | Other features whose vertices and sides new points snap to |
| `snapRadius` | `number` | `10` | Pixels; `0` turns it off |
| `once` | `boolean` | `false` | Back to `select` after each shape |
| `active`, `globalKeys` | `boolean` | `true`, `false` | Takes clicks and keys; keys anywhere on the page |
| `layerId`, `slot`, `rank` | | | Where it sits among what is drawn |

**Outputs:** `onDraw` (the shape), `onEdit` (`{ feature, action }`: `move`, `vertex`, `insert`, `delete-vertex`, `resize`), `onDelete`.
**Methods and signals:** `add`, `finish`, `cancel`, `delete`, `undo`, `redo`; `draft`, `canUndo`, `canRedo`.
**Drawing:** click adds points with a live preview; Enter, a double click, or a press on the last point
(a polygon's first point too) finishes; a point, a circle (centre, then a point on the edge) and a
rectangle (two corners) finish by themselves. **Editing:** pick a shape, drag a vertex, drag the middle
of a side to add a vertex, right click a vertex to remove it, drag the shape to move it, drag a circle's
edge to resize it. **Keys:** Backspace takes the last point or deletes the selected shape, Escape
cancels or deselects, Ctrl+Z and Ctrl+Shift+Z undo and redo.
**Pure, exported:** `buildFeature`, `handlesOf`, `dragHandle`, `removeVertex`, `translate`, `snapPoint`,
`snapTargetsOf`, `drawHistory`, `renderDraft`, `freshId`.

## Accessibility

- All of drawing has a key (Enter, Backspace, Escape, Ctrl+Z); a shape cannot be placed without a
  pointer, but `features` is two-way and plain GeoJSON, so an app can offer coordinate fields.
- Pointer targets are 13 px and larger for grips; touch finishes without a double tap.
- Colours are theme variables, resolved again when the theme changes.

## Presets

Aura, Lara, Nora and Material, light and dark: colours come from `--p-*` through `color`.

## Demo

- `demos/map-draw.ts`; tests on a real map in headless Chromium: `map-draw.test.ts`.

## Open questions for the maintainers

1. Should a circle stay a polygon that remembers its radius, or become a geometry type of its own?
2. Is Terra Draw the better base once rotation, freehand or multi-select are wanted?
