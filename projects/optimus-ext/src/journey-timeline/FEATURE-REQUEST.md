# Feature request: JourneyTimeline

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Timeline` draws events along one line in one colour. A journey needs more of that line: the colour of each
ride, times and durations before it and platforms after it, rows for the walks, changes and waits between the
rides, rides that fold out to their stops and facts, and one set of columns the whole way down.

## Who needs it

Journey planners, ticket and booking pages, apps that follow a trip under way.

## API

`<p-journey-timeline>` here is `<ox-journey-timeline>` (class `OxJourneyTimeline`, `optimus-ext/journey-timeline`).

| Input | Type | Default | What |
|---|---|---|---|
| `legs` | `JourneyLeg[]` | `[]` | `mode`, `from`, `to`, `durationMin`, and `line`, `color`, `headsign`, `operator`, `stops`, `distance`, `crowding`, `cancelled`, `alerts`, `transferMin`, `transferNote`, `waitMin`, `facts`, `amenities`, `details` |
| `showSummary` | `boolean` | `false` | Departure, arrival, duration, transfers and platform above the journey |
| `stopsOpen` | `boolean` | `false` | The rides start folded out |
| `tightBelow` | `number` | `3` | Fewer minutes to change, the wait included, is tight |
| `locale` | `string` | the browser's | The language of the distances |
| `ariaLabel` | `string \| null` | `null` | The list's name |

A stop is `{ name, time, platform?, plannedPlatform?, cancelled?, href?, live?, note? }`; `live` is `'passed'` or `'next'`.
A fact is `{ label, value }`, an amenity `{ label, icon? }` or `{ label, short? }`.

**Templates:** `oxJourneyTimelineActions` (at the end of each ride) and `oxJourneyTimelineDetails` (in what a leg with
`details` set folds out to); context: the leg and `index`; also as `actionsTemplate` and `detailsTemplate`.
**Pure, exported:** `isOwnWay`, `legEnds`, `journeyMinutes`.
**Pass-through sections:** `host`, `root`, `list`, `leg`, `row`, `vias`, `time`, `rail`, `marker`, `stop`, `name`, `body`, `ride`, `headsign`, `actions`, `alert`, `toggle`, `way`, `wayText`, `distance`, `summary`, `moment`, `label`, `arrow`, `totals`, `aside`, `modeIcon`, `info`, `operator`, `stops`, `note`, `details`, `facts`, `amenities`, `amenity`.
**Tokens:** `oxjourneytimeline.*`, with the markers and connector of Timeline and a `background` per mode for the line.
**Translation:** `oxJourneyTimelineTransfer|Tight|Wait|Stop|Cancelled|Departure|Arrival|Direct|Change`,
`oxJourneyTimelineStops|Changes` (`{count}`); under `aria`: `oxJourneyTimelineLabel|Towards`, `oxJourneyTimelineDetails` (`{line}`); and those of `transit-line`.

## Accessibility

- An ordered list with an item per leg, and a second one for the stops in between. The line and its markers are hidden.
- The arrow of a ride is a button named after its line, with `aria-expanded`; a press anywhere on the row counts, and the focus ring goes around the row.
- What is on board has its name as text and as a tooltip.
- The next stop of a trip under way has `aria-current="location"`.
- A tight transfer, a changed platform and a cancelled stop are said in words, not in colour alone.

## Presets

Aura, Lara, Nora and Material, light and dark, through the tokens above.

## Demo

- `demos/journey-timeline.ts`; tests: `journey-timeline.test.ts`.

## Open questions for the maintainers

1. Should it scroll the next stop into view on a trip under way? It leaves that to the page now.
