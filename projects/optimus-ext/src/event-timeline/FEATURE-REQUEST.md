# Feature request: EventTimeline

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Timeline` is a vertical list of dated entries. An alert history, a device's day or a session
replay is another picture: lanes (a source each) of markers and spans on one time axis, a playhead
you can scrub, and a window you can zoom and pan. Overlapping spans of a lane stack into rows,
every event needs an icon, a colour and a word (never colour alone), and the axis must work from the
keyboard. `Timeline` has no axis, no lanes, no playhead and no window.

## Who needs it

The template's Trails replay dock and Live reports page through `app-event-timeline`; any incident
view, audit trail over time, video or telemetry replay.

## API

`<p-event-timeline>` here is `<ox-event-timeline>` (class `OxEventTimeline`,
`optimus-ext/event-timeline`).

| Input | Type | Default | What |
|---|---|---|---|
| `lanes` | `{ id, label, icon? }[]` | `[]` | The rows; an event with another `laneId` is not drawn |
| `events` | `{ id, laneId, start, end?, label, severity?, tone?, icon?, statusText? }[]` | `[]` | A marker, or a span with `end`; `severity` is an Optimus severity |
| `time` | `number \| null` | `null` | The playhead, epoch ms. Two-way |
| `window` | `{ from, to } \| null` | `null` | The visible window; `null` fits the events. Two-way |
| `selectedId` | `string \| null` | `null` | Two-way |
| `playing`, `follow` | `boolean` | `false`, `true` | While playing, the window keeps the playhead in view |
| `locale`, `timeZone` | | `en-GB`, the browser's | Of the times |
| `lanesLabel`, `emptyText`, `ariaLabel` | `string \| null` | translation | |

**Outputs:** `onSelect` (the event, picked by click or Enter).
**Templates:** `oxEventMarker` (inside an event, with an `EventView`: `event`, `lane`, `span`,
`selected`, `icon`, `left`, `width`, `row`, `description`), `oxEventLane` (a lane's name cell, with
a `LaneView`: `lane`, `count`, `rows`), `oxEventToolbar` (a bar above the lanes, with the playhead in
words and `zoom`, `pan`, `fit`) and `oxEventState` (in place of the lanes; the toolbar stays); each
also as an input (`markerTemplate`, `laneTemplate`, `toolbarTemplate`, `stateTemplate`), for a
wrapper. There is no play button: the clock belongs to the page, and its buttons go in the toolbar.
**Pure, exported:** `stackRows`, `adjacentEvent`, `scrubStep`, and `EVENT_SEVERITY_ICONS`.
**Pass-through sections:** `host`, `root`, `toolbar`, `state`, `empty`, `grid`, `corner`, `axis`,
`tick`, `label`, `laneIcon`, `laneName`, `lane`, `gridline`, `event`, `eventText`, `overlay`,
`playhead`, `help`.
**Tokens:** `oxeventtimeline.*`: surface, `label`, `axis`, `gridline`, `event`, `playhead`, a colour
per severity.
**Translation:** `oxEventTimelineLanes|Empty`, and `aria.oxEventTimelineLabel|Playhead|KeyboardHelp`.

## Accessibility

- The axis is a `role="slider"` with `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and `aria-valuetext` (the time in words), described by the keys: arrows step, Page Up and Down step ten, Home and End go to the ends, `[` and `]` jump to the previous and next event, `+` and `-` zoom.
- An event is a `role="button"` with `aria-pressed` and a label with its words, its time or period and its status.
- Colour is never the only signal: an icon and `statusText` go with it. The wheel zooms with Ctrl and pans with Shift.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/event-timeline`.
- Unit tests in headless Chromium: `event-timeline.test.ts`.

## Open questions for the maintainers

1. A component of its own, or a lane layout `Timeline` gains?
2. Is the playback bar (play, speed) worth a part of its own beside the component, or is a slot enough?
