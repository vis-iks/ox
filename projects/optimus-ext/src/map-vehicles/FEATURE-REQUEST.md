# Feature request: MapVehicles

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2. A part of `<p-map>`
(`src/map/FEATURE-REQUEST.md`).

## The gap

A live feed says every half minute which stops a vehicle runs between and when. Drawn as it comes, the vehicles
jump. They should move along their line in between, and that takes a clock, some geometry and a layer that
only gets new positions.

## Who needs it

Public transport maps, deliveries, shuttles, anything that runs from stop to stop.

## API

`<p-map-vehicles>` here is `<ox-map-vehicles>` (class `OxMapVehicles`, `optimus-ext/map-vehicles`). It goes inside `ox-map`.

| Input | Type | Default | What |
|---|---|---|---|
| `vehicles` | `{ id, mode, line?, color?, textColor?, live?, hops, data? }[]` | `[]` | A hop is `{ from, to, departure, arrival, delay?, path }` |
| `now` | `number \| null` | `null` | The moment shown, in milliseconds; the present without it |
| `labels` | `boolean` | `true` | The lines' names under the vehicles |
| `selectedId` | `string \| null` | `null` | Two-way |
| `listLimit` | `number` | `100` | Vehicles in the page's list; `0` for none |
| `layerId`, `slot`, `rank`, `ariaLabel` | | | |

**Outputs:** `onSelect` (the vehicle and where it is).
**Pure, exported:** `vehicleAt` (where one is at a moment), `placeVehicles`, `vehicleOfTrip` (cuts the line of a
whole trip at its stops), `vehicleFeatures`, `vehicleLayers`.
**Pass-through sections:** `host`, `root`, `list`, `item`.
**Tokens:** `oxmapvehicles.*`: `ring`, `item`, and a `background` and `color` per mode, which the canvas reads as CSS variables.
**Translation:** `aria.oxMapVehiclesLabel`, `aria.oxMapVehiclesItem` (`{line}`, `{stop}`), and the names of the modes of `transit-line`.

## Accessibility

- The canvas has nothing to focus, so the same vehicles are a list of buttons in the page ("Tram 2, next stop Dam"), with `aria-pressed` on the selected one. A text changes only when the next stop does.
- Each vehicle has its own icon as well as its colour; one without live times is faint.
- Under `prefers-reduced-motion` they are moved every two seconds instead of ten times a second.

## Presets

Aura, Lara, Nora and Material, light and dark; canvas colours are resolved from the theme and again when it changes.

## Demo

- `demos/map-vehicles.ts`; tests: `map-vehicles.test.ts`.

## Open questions for the maintainers

1. Should it follow the selected vehicle with the camera, or leave that to `map-follow`?
