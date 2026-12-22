# Feature request: MapRoute

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2. A part of `<p-map>`
(`src/map/FEATURE-REQUEST.md`).

## The gap

A route on a map is the same drawing in every app that has one: a line with an edge that keeps it apart
from the basemap's roads, the alternatives beside it in grey that a click chooses, stops with numbers
or icons, arrows for the direction, the part that is done in a paler colour, the stretch between two
stops highlighted under the pointer. Every app builds it from line layers again, and none makes the
routes and stops reachable without a pointer.

## Who needs it

Trip planners, delivery and fleet screens, a ride in progress, a hike with stages.

## API

`<p-map-route>` here is `<ox-map-route>` (class `OxMapRoute`, `optimus-ext/map-route`),
inside `ox-map`. The data is a route's points: routing is the page's, no HTTP here.

| Input | Type | Default | What |
|---|---|---|---|
| `routes` | `{ id, path, label?, color?, data? }[]` | `[]` | One, or several ways |
| `selectedId` | `string \| null` | `null` | The chosen route; two-way; the first one while `null` |
| `stops` | `{ id, position, label?, icon?, color?, data? }[]` | `[]` | In order |
| `numbered` | `boolean` | `true` | Numbers on the stops; an `icon` replaces its number |
| `arrows` | `boolean` | `true` | Direction arrows along the chosen route |
| `progress`, `progressUnit` | `number \| null`, `'fraction' \| 'metres'` | `null`, `'fraction'` | The part behind is paler |
| `legHover` | `boolean` | `true` | Highlight the leg under the pointer |
| `draggableStops`, `step` | `boolean`, px | `false`, `10` | Pull a stop; arrow keys in the list |
| `layerId`, `slot`, `rank` | | | |

**Outputs:** `onRouteSelect`, `onStopSelect`, `onLegHover` (the stretch between two stops, with its
distance and path), `onStopMove` (the stop and where it was let go).
**Templates:** `oxMapRouteEntry` (a route in the list: the route, `index`, `selected`, `name`,
`distance`) and `oxMapRouteStop` (a stop: the stop, `index`, `name`), also `routeTemplate` and `stopTemplate`.
**Pure, exported:** `splitRoute`, `progressFraction`, `locateStops`, `legSlices`, and from `geo`:
`indexPath`, `pathStateAt`, `sliceAlong`, `sliceFrom`.
**Pass-through sections:** `host`, `root`, `routes`, `route`, `stops`, `stop`.
**Tokens:** `oxmaproute.*`: `line`, `alternative`, `casing`, `done`, `item`. The canvas reads the
colours as CSS variables, with the primitive as the fallback.
**Translation:** `aria.oxMapRouteRoutes`, `oxMapRouteStops`, `oxMapRouteRoute`, `oxMapRouteStop`, `oxMapRouteMove`.

## Accessibility

- The routes and the stops are also in the page, as lists of buttons: a route can be chosen and a stop
  clicked without the pointer; `aria-pressed` marks the chosen route.
- A stop that can be dragged can be moved with the arrow keys in its button (shift: further) and says so.
- Direction, progress and the chosen route are not colour only: arrows, a paler line, the list's
  `aria-pressed`. Stops carry numbers or icons.
- The leg highlight is a hover aid; the legs' distances come with `onLegHover`.

## Presets

Aura, Lara, Nora and Material, light and dark; the colours are resolved from the theme and again when it changes.

## Demo

- `demos/map-route.ts`; tests on a real map: `map-route.test.ts`.

## Open questions for the maintainers

1. Should stops be a separate part (`ox-map-stops`) so a route can have none, or stops without a route?
2. Is a preview line while a stop is pulled expected, or does the page's new route replace it?
