# Feature request: Map

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has charts, an editor and a calendar on top of a library of their own, but no map. Every
app with one writes the same parts again: making and removing the MapLibre map, keeping its size,
the theme's colours in a canvas that cannot read CSS, a basemap that changes without losing what
the app drew, and controls that look like the rest of the app.

## Who needs it

Any app with places: stores, deliveries, sensors, trips. The parts come from a real map app and
from this template's Atlas.

## API

`<p-map>` here is `<ox-map>` (class `OxMap`, `optimus-ext/map`). It needs `maplibre-gl`,
an optional peer, as Chart needs `chart.js`.

| Input | Type | Default | What |
|---|---|---|---|
| `basemap` | style URL, style object, tile URL, array of tile URLs, `{ tiles, attribution, … }` or `null` | `null` | `null` is a plain ground |
| `camera` | `{ center, zoom, bearing?, pitch? } \| null` | `null` | Two-way |
| `bounds` | `[[west, south], [east, north]] \| null` | `null` | Where it opens without a camera |
| `options` | MapLibre's map options | `{}` | Anything else, read once |
| `interactive`, `flush` | `boolean` | `true`, `false` | A picture; no frame |
| `cursor`, `ariaLabel` | `string \| null` | `null` | |

**Outputs:** `onReady` (the MapLibre map), `onMapClick`, `onMapDoubleClick`, `onMapContext` (right
click or long press), `onBasemapError`.
**Signals:** `map`, `controller`, `settled` (also `data-map-settled` on the host, for browser tests).
**Templates:** `oxMapNotice`; content with `oxCorner` goes to a corner.
**Pass-through sections:** `host`, `root`, `canvas`, `overlay`, `corners`, `corner`, `notice`.
**Tokens:** `oxmap.*`: `root`, `corner`, `credit`, `notice`.
**Translation:** `oxMapBasemapFailed`, `oxMapUnsupported`, and `aria.oxMapLabel`.
**App-wide:** `provideOxMap({ workerUrl, stylesheetUrl })`.

Parts inside find the map by injection (`OX_MAP`, `MAP_CONTROLLER`); each is an entry of its own, so
an app downloads only what it uses.

## Accessibility

- The canvas has a name and takes the keyboard: arrows move, `+` and `-` zoom.
- A basemap that fails is said in a status region, and the data stays on the map.
- A map alone does not reach everyone: show the same places in a list (`ox-map-place-list`).

## Presets

Aura, Lara, Nora and Material, light and dark; the colours drawn in the canvas are resolved from the
theme and again when it changes.

## Demo

- `demos/map.ts`; tests on a real map in headless Chromium: `map.test.ts`.

## Open questions for the maintainers

1. Is MapLibre the right library to build on, or should the map library be behind an interface?
2. Should the parts ship in the main package, as Chart does, or in one of their own?
