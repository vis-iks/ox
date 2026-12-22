# Feature request: Map layers

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2. Belongs to `Map`.

## The gap

MapLibre adds layers with calls on the map, which are lost when the style changes, take no CSS
variables and stack in the order they were called.

## Who needs it

Every map with data: districts, routes, aerial photos, incident density.

## API

- `<ox-map-geojson>`: areas, lines and points in the theme's colour; `data`, `color`, `opacity`, `width`, `dash`,
  `radius`, `fillOpacity`, `selectedId`, `onFeatureClick`, `onFeatureHover`.
- `<ox-map-tiles>`: raster tiles; `tiles` is one URL or an array, with `attribution`, `opacity`, `visible`.
- `<ox-map-heatmap>`: density; `data`, `weight`, `radius`, `colors`.
- `<ox-map-layer>`: any MapLibre layer and source as the style specification writes them.

All take `slot` (`below-labels`, `areas`, `lines`, `markers`, `selection`) and `rank`, so the order on
the map does not depend on the order in the template, and stay through a change of basemap.
**Pure, exported:** `shapeLayers`, `heatRamp`.

## Accessibility

What a canvas draws is not in the page: name the map and list the features beside it when they matter.

## Presets

Colours are CSS, tokens too, resolved from the theme and again when it changes.

## Demo

- `demos/map-layers.ts`; tests on a real map: `map-layers.test.ts`.

## Open questions for the maintainers

1. One component per kind, or only `ox-map-layer` with ready-made styles?
