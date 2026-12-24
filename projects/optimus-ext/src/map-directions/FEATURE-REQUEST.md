# Feature request: MapDirections

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2. Belongs to `Map`.

## The gap

A "get me there" panel is the same on every map: a from and a to, stops between them that you add,
remove, move and swap, how you travel, when you leave or must arrive, then the answers: a few
routes with time and distance, and the steps of the one you pick, with the states in words
(searching, nothing found, failed). Optimus has the controls and none of this; each map app writes it.

## Who needs it

Delivery and trip planners, store locators with "directions", transit and field-service apps.

## API

`<p-map-directions>` here is `<ox-map-directions>` (`optimus-ext/map-directions`). It does
not call a router: when a complete trip, mode or time changes it says `onRequest`; you answer with
`routes` and a `state`.

| Input | Type | Default | What |
|---|---|---|---|
| `stops` | `{ id, name, position \| null }[]` | `[]` | Two-way; filled up to two ends |
| `mode`, `modes` | `string`, `{ id, icon?, label? }[]` | `'car'`, four modes | Two-way mode and the choices; `car`, `bike`, `foot` and `transit` have a drawing, another mode without an `icon` shows its label |
| `departAt`, `arriveBy` | `string \| null`, `boolean` | `null`, `false` | Two-way; local time `2026-11-07T14:30` |
| `routes` | `{ id, duration, distance, summary?, tag?, steps? }[]` | `[]` | Alternatives, best first; seconds and metres |
| `selectedId` | `string \| null` | `null` | Two-way; the first route when empty |
| `state` | `idle \| loading \| ready \| empty \| error` | `idle` | Said in words |
| `error` | `string \| null` | `null` | Your words for a failure |
| `maxStops`, `autoRequest`, `showDeparture`, `stepZoom`, `map` | | | `autoRequest` off gives a "Get directions" button |
| `stopTemplate`, `departureTemplate` | `TemplateRef` | | The slots as inputs |

**Outputs:** `onRequest` (`{ stops, mode, departAt, arriveBy }`, once per question), `onRetry`,
`onStepSelect` (the step; in `ox-map` the map flies to its `position`).

**Templates:** `oxMapDirectionsStop` (context: the stop, `index`, `first`, `last`, `placeholder`,
`name`, `set`, `remove`, `moveUp`, `moveDown`) and `oxMapDirectionsDeparture` (the time, `arriveBy`, `set`).
**Pure, exported:** `addStop`, `removeStop`, `moveStop`, `swapEnds`, `setStop`, `canRequest`,
`requestOf`, `requestKey`, `travelTimeParts`, `localDateTime`, `ensureEnds`.
**Pass-through sections:** `host`, `root`, `modes`, `mode`, `modeNote`, `trip`, `stop`, `field`, `add`, `when`, `heading`,
`body`, `routes`, `route`, `time`, `text`, `meta`, `tag`, `steps`, `step`, `stepIcon`, `status`, `hidden`.
**Tokens:** `oxmapdirections.*`: `root`, `row`, `mode`, `corner` (the panel in a corner of a map), `time`, `meta`.
**Translation:** `oxMapDirections…`, visible ones top-level, spoken ones under `aria`.

## Accessibility

- Travel modes are a named group of toggle buttons (`aria-pressed`); alternatives are toggle buttons
  whose name is the time, the distance and the summary.
- Travel modes are icons with a name and a tooltip, and each keeps its place when another is chosen.
- Every icon-only button (remove, swap) has a name that includes the stop's own name.
- Searching, empty, failed and the chosen route's summary are announced in a polite status;
  a failure is an `alert` with its retry.
- The steps are an ordered list of buttons; icons are decoration.
- All stops are fields in the order of the trip, with the swap buttons between them reachable by Tab.

## Presets

Aura, Lara, Nora and Material, light and dark, through semantic tokens only.

## Demo

- `demos/map-directions.ts`; tests: `map-directions.test.ts`.

## Open questions for the maintainers

1. Should the stops' reordering also be drag and drop with `oxReorderList`? Here the buttons do it.
2. Should the answer shape be a shared type for routing engines (`duration` seconds, `distance` metres)?
