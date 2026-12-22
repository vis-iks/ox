# Feature request: MapReach

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has no map (see `src/map/FEATURE-REQUEST.md`). "What can I reach from here in 10 minutes?"
(isochrones) is asked of every map of shops, care, schools, jobs or homes, and is the same each time:
a start the user picks and drags, a travel mode, steps of 5, 10 and 15 minutes, nested areas coloured
near to far, a legend, and a loading and an error state. The routing service is the one part that
differs, so the component asks and the app answers.

## Who needs it

Any app that shows places on a map and lets people judge how far away they are.

## API

`<p-map-reach>` here is `<ox-map-reach>` (class `OxMapReach`, `optimus-ext/map-reach`). It goes
inside `<ox-map>`; `oxCorner` puts its panel in a corner; it imports no MapLibre code at run time.

| Input | Type | Default | What |
|---|---|---|---|
| `origin` | `[lng, lat] \| null` | `null` | Two-way: a click on the map sets it, dragging its dot moves it |
| `mode` | `string` | `'bike'` | Two-way: `foot`, `bike`, `car`, or any id your routing knows |
| `steps` | `number[]` | `[5, 10, 15]` | Two-way: the steps asked for |
| `unit` | `'minutes' \| 'metres'` | `'minutes'` | What the steps count |
| `modes`, `stepOptions` | options, `number[]` | the three modes; 5 to 30 | What can be chosen |
| `areas` | GeoJSON `FeatureCollection` | `null` | The answer: one polygon per step, its step in `stepProperty` |
| `loading`, `error` | `boolean`, `boolean \| string` | `false` | The answer is on its way, or failed |
| `colors` | CSS colours | green to orange | Near to far, tokens too |
| `delay` | `number` | `250` | Ms of rest before the question is reported |
| `fit`, `inset` | `boolean`, `MapInset` | `false`, `null` | Frame the answer when it arrives |
| `active`, `controls` | `boolean` | `true` | Takes clicks; shows the panel |
| `legendItemTemplate` | `TemplateRef` | `null` | Or `ng-template[oxMapReachLegendItem]`: draws one legend entry |

**Output:** `onRequest` (`{ origin, mode, steps, unit, key }`): the question, once it rests; no fetching, no router.
**Pure, exported:** `reachRequest`, `areaFeatures`, `reachLegend`, `stepColors`, `sortedSteps`, `areasBounds`.
**Tokens:** `oxmapreach.*`: `root`, `legend`, `swatch`, `status`.

## Accessibility

- The panel is a named group; mode and steps are select buttons with names; the legend is a list.
- Loading, error and the next thing to do are in one `role=status` line, spoken when they change.
- The start can be set only with a pointer on the map; `origin` is two-way, so an app can offer an address field.
- The spinner stands still under `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark: colours are theme variables, resolved again when the theme changes.

## Demo

- `demos/map-reach.ts`, with a made-up answer (circles) so that it needs no routing service.

## Open questions for the maintainers

1. Should the answer be GeoJSON, or a smaller shape such as rings around the origin?
2. Is a request/answer pair (`onRequest` and `areas`) the right way to keep fetching out of a UI library?
