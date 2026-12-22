# Feature request: MapSwipe

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has no map (see `src/map/FEATURE-REQUEST.md`). A swipe (two maps of one place, a divider to
drag) is how aerial photos are compared with streets, then with now, or a map with and without its
layers. Doing it well means two synchronised MapLibre maps, one clipped at the divider, a divider that
is a real slider (keys, touch, pointer capture), and a mode where the swipe lies over the page's own map
and copies its camera so that the page keeps its gestures, controls and layers.

## Who needs it

Apps that compare imagery over time, plans against reality, before and after a flood or a build.

## API

`<p-map-swipe>` here is `<ox-map-swipe>` (class `OxMapSwipe`, `optimus-ext/map-swipe`).
Inside `<ox-map>` it lies over that map; on its own (in a box with a height) it is the map.

| Input | Type | Default | What |
|---|---|---|---|
| `left`, `right` | `{ basemap?, clear?, label? }` | clear | A side: a basemap (style URL, tile URL or array of them, raster settings, style object), or `clear` to draw nothing so that what is under shows through |
| `split` | `number` | `50` | Two-way: % from the left |
| `follow` | `MapLibreMap \| null` | the `ox-map` it is in | A map to lie over and copy the camera of |
| `center`, `zoom`, `bounds` | | world | Where its own maps open when not following |
| `ariaLabel` | `string` | translated | The divider's name |
| `labelTemplate`, `handleTemplate` | `TemplateRef` | `null` | Or `ng-template[oxMapSwipeLabel]` (context: the side and its name) and `ng-template[oxMapSwipeHandle]` |

**Output:** `onReady` (`{ left, right }`, the two MapLibre maps). **Also:** `controller` (for `ox-map-controls [map]`), `maps`.
**Keys:** arrows move the divider by 2 (Shift 10), Home and End go to the edges.
**Pure, exported:** `sideStyle`, `sameSide`, `isClear`, `clampSplit`, `splitAt`, `splitAfterKey`.
**Tokens:** `oxmapswipe.*`: `label`, `divider`, `handle`.

## Accessibility

- The divider is `role=slider` with a name, 0 to 100 and a value text, focusable, with a focus ring.
- When following, the maps take no pointer, so the page's map keeps its own keys and gestures.
- A side's label is text in the page, not only in the picture.

## Presets

Aura, Lara, Nora and Material, light and dark.

## Demo

- `demos/map-swipe.ts`.

## Open questions for the maintainers

1. Should the swipe be a mode of the map component (`swipe` on `ox-map`) rather than a part over it?
2. Should a vertical divider be an option (`orientation`)?
