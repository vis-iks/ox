# Feature request: Itinerary

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Timeline` draws events along a line, `OrderList` moves rows, and neither knows the way between two of them.
A day with stops needs all three: when, what, and how to get to the next, in an order that people change by
hand, also from one day to another.

## Who needs it

Trip planners, rounds of a sales team, a mechanic or a home nurse, deliveries, a programme of talks, a school
day, open houses.

## API

`<p-itinerary>` here is `<ox-itinerary>` (class `OxItinerary`, `optimus-ext/itinerary`).

| Input | Type | Default | What |
|---|---|---|---|
| `stops` | `ItineraryStop[]` | required | `id`, `title`, `time`, `until`, `fixed`, `detail`, `problem`, `icon`, `color`, `state`, `locked`, `way` |
| `listId` | `string` | `''` | Which list it is, for a move between two of them |
| `ariaLabel` | `string \| null` | `null` | The list's name |
| `color` | `string \| null` | the primary colour | The colour of the markers |
| `movable` | `boolean` | `true` | Stops can be moved |
| `timed` | `boolean` | `true` | The column with the times |
| `activeId` | `string \| null` | `null` | The stop under the pointer or with the focus; two-way |
| `stopTemplate`, `wayTemplate` | `TemplateRef` | the slots | Content of your own, for a wrapper |

| Output | Type | What |
|---|---|---|
| `onMove` | `ItineraryMove` | A stop was moved, within the list or into it; the page applies it (`applyItineraryMove`) |
| `onLeave` | `ItineraryStep` | A stop was moved past an end with the keyboard: put it in the list before or after |
| `onSelect` | `ItineraryStop` | The marker was pressed |

**Slots:** `oxItineraryStop` (beside the marker), `oxItineraryWay` (between two stops), and content with
`oxItineraryEmpty` for a list without stops.

Lists inside one `cdkDropListGroup` take each other's stops. `stopNumbers` gives the numbers on the markers, so
that a map beside the list has the same.

**Pass-through sections:** `host`, `root`, `list`, `stop`, `row`, `time`, `until`, `marker`, `line`, `body`, `title`, `detail`, `problem`, `way`.

## Accessibility

- The stops are an ordered list. The marker is a button named "3, Old Church", with how to move it as its description.
- Alt with the up or down arrow moves a stop; the focus goes along, to another list too, and the new place is announced.
- A stop that is done or where you are now says so in the marker's name; what is wrong has an icon and words.
- The means of travel is read aloud before the time it takes.
- Rows slide without motion under `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark, through `oxitinerary.*`.

## Demo

- `demos/itinerary.ts`: a day in town, two days to move stops between, and a round of visits with a slot of its own.
- Unit tests in headless Chromium: `itinerary.test.ts`.

## Open questions for the maintainers

1. Are new components welcome, and should this be an issue first, a discussion or an RFC?
2. Should `Timeline` get the slot between two events instead, and leave the moving to `OrderList`?
