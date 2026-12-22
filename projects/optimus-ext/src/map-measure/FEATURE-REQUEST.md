# Feature request: MapMeasure

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has no map (see `src/map/FEATURE-REQUEST.md`), and measuring on one is a small tool every
map app is asked for: click points, see the length of each leg and the total, finish, fix a
point. The details are what take the time: a double click must finish and not zoom the map, a
double tap is no `dblclick` on a phone (MapLibre zooms on it with its own touch handler), a drag
of a point must not pan the map nor add a point when it ends, and undo has to work.

## Who needs it

Any app with a map where someone plans a route, a fence or a plot: distance and area on the sphere
(a spheroid for lengths), leg by leg.

## API

`<p-map-measure>` here is `<ox-map-measure>` (class `OxMapMeasure`, `optimus-ext/map-measure`).
It goes inside `<ox-map>`, finds the map by injection and imports no MapLibre code at run time.

| Input | Type | Default | What |
|---|---|---|---|
| `value` | `{ kind: 'line' \| 'area', points: [lng, lat][] }` | empty line | Two-way: the drawing |
| `line` | `[lng, lat][] \| null` | `null` | The points snapped elsewhere (roads); measured and drawn for a line, legs are cut from it |
| `active` | `boolean` | `true` | Takes clicks and keys; `false` only shows the drawing |
| `hover` | `number \| null` | `null` | Two-way: the leg a list points at, drawn stronger |
| `locale` | `string` | browser | Language of the lengths and areas |
| `color` | CSS colour | `var(--p-primary-color)` | Tokens too |
| `labels` | `boolean` | `true` | A length on each leg (a leg under 60 px on screen has none) |
| `globalKeys` | `boolean` | `false` | Keys work anywhere on the page, not only on the focused map |
| `layerId`, `rank` | `string`, `number` | generated, `10` | Id on the MapLibre map; order among what is drawn |

**Outputs:** `onFinish` (`{ value, length, area, legs }`).
**Interaction:** click adds a point with a live segment to the pointer; double click, double tap or
Enter finishes (and never zooms); drag a point moves it; right click a point or Backspace removes;
Ctrl+Z and Ctrl+Shift+Z (or Y) undo and redo; Escape clears, undoable.
**Methods and signals:** `add`, `finish`, `undo`, `redo`, `clear`, `removePoint`, `setKind`, `text()`;
`legs`, `totals`, `canUndo`, `canRedo`, `finished`.
**Pure, exported:** `addPoint`, `movePoint`, `removePoint`, `withKind`, `measureLegs`,
`measureTotals`, `measureHistory`, `legFeatures`, `drawFeatures`, `labelMinZoom`; the type `MeasureControl`.
**Maths in `geo`:** `lineLength`, `ringArea`, `formatDistance`, `formatArea`.
**Optional part:** `ox-map-measure-panel` (`optimus-ext/map-measure-panel`), the list of legs.
**Tokens:** the drawing uses `--p-*` colours through `color`; the panel has `oxmapmeasurepanel.*`.

## Accessibility

- Every action has a key (Enter, Backspace, Escape, Ctrl+Z); keys are heard on the focused map, or
  anywhere with `globalKeys`, and typing is left alone.
- What the canvas shows is also in the page: the panel lists every leg and the totals, and says
  what to do next.
- Dragging has the list's remove and undo as its alternative; a point cannot be moved without a pointer, but
  `value` is two-way, so an app can offer coordinates fields.

## Presets

Aura, Lara, Nora and Material, light and dark: colours are resolved from the theme and again when it changes.

## Demo

- `demos/map-measure.ts`; tests on a real map in headless Chromium: `map-measure.test.ts`.

## Open questions for the maintainers

1. Should measuring be a mode of a map component (`tool="measure"`) rather than a part inside it?
2. Is `value` as `{ kind, points }` the right shape, or GeoJSON (`LineString` / `Polygon`)?
