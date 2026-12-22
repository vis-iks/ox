# Feature request: SchedulerTimeline

Draft for an issue in `openng-org/optimus-ui`, one of the scheduler family (`src/scheduler/FEATURE-REQUEST.md`).
Checked against Optimus UI 2.0.2.

## The gap

Optimus has no resource timeline: a row per resource (a room, a vehicle, a person), time running
left to right, bookings as bars that stack into lanes where they overlap. It is the view a
dispatcher or a room planner lives in, and the hard parts are the same each time: a resource column
that stays put while the hours scroll, a zoom that keeps the moment under the pointer, bars that can
be pulled in time without the page flickering, and a playhead shared with something else.

## Who needs it

The template's Calendar rooms view, the dispatch board and a tours day view, through
`app-scheduler-timeline`; any room, fleet or crew planner.

## API

`<p-scheduler-timeline>` here is `<ox-scheduler-timeline>` (class `OxSchedulerTimeline`,
`optimus-ext/scheduler-timeline`). Its model is `optimus-ext/scheduler`.

| Input | Type | Default | What |
|---|---|---|---|
| `range` | `{ from, to }` | today | The days the axis covers (`to` exclusive) |
| `span` | `'day' \| 'week'` | `'day'` | 24 hours of one day, or the working hours of each day side by side |
| `resources` | `SchedulerResource[]` | `[]` | One row each |
| `events` | `SchedulerEvent[]` | `[]` | A booking (`roomId` is its resource) is a bar |
| `calendars` | `SchedulerCalendar[]` | `[]` | Colour and icon per group |
| `today`, `now` | `LocalDate`, minutes | the clock | Today's head and the now-line |
| `locale`, `hour12` | | `'en'`, `false` | |
| `openId` | `string \| null` | `null` | The open bar, drawn solid |
| `eventHref`, `dayHref` | functions | none | Addresses; a bar with none is a button |
| `hourRem` | `number` | `6` | An hour's width: the zoom |
| `openAtMinute` | `number` | `420` | Where a day opens on first show |
| `playhead` | `LocalDateTime \| null` | `null` | A line shared with something else; the axis becomes a scrubber |
| `links` | `SchedulerLink[]` | `[]` | A line between two rows at a moment |
| `movable` | `boolean` | `false` | Bars can be dragged and pulled at their edges (day span) |
| `snapMinutes` | `number` | `15` | |
| `resourcesLabel` | `string \| null` | `null` | The resource column's header |
| `fallbackIcon` | `string` | `pi pi-calendar` | |

**Outputs:** `onEventClick`, `onDayClick` (`{ …, href, originalEvent }`), `onSlotPick` (`{ date, time, roomId, minute }`; no
`roomId` from the axis), `onDrag` (the change so far, `null` when it ends), `onMove` (`EventMove`: the change and `revert()`), `onZoom`.
**Templates:** `oxSchedulerEvent`, `oxSchedulerIcon`, `oxSchedulerResource`; also the inputs `eventTemplate`, `iconTemplate`, `resourceTemplate`.
**Pure, exported:** `timelineRows`, `pullChange`, `dragPull`, `timelineKeyChange`, `pulledChange`.
**Pass-through sections:** `host`, `root`, `body`, `grid`, `corner`, `axis`, `days`, `day`, `hours`, `hour`, `resource`,
`resourceName`, `resourceMeta`, `track`, `line`, `bar`, `barTitle`, `barTime`, `icon`, `grip`, `now`, `playhead`, `playheadHead`,
`link`, `linkDot`, `empty`.
**Tokens:** `oxschedulertimeline.*`, with the shared `event` group.
**Translation:** `oxSchedulerResources`, `oxSchedulerCapacity` (`{count}`), `oxSchedulerNoResources`.

## Accessibility

- A bar is a real link with an address, else `role="button"` with `tabindex="0"`, pressed by Enter and Space.
- Pulling has a keyboard path: Alt with left and right moves a focused bar one snap, with Shift it pulls the end. A page that refuses a move calls `revert()`.
- The click that ends a pull does not also open the bar; a read-only bar only opens.
- Grips, link lines, the playhead and the now-line are `aria-hidden`; a bar's time is text, or in its title when it is too narrow.
- The pending animation stops under `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Calendar rooms view, the dispatch board and Widget Lab: `/widgets/components/scheduler-timeline`.
- Unit tests in headless Chromium: `scheduler-timeline.test.ts`.

## Open questions for the maintainers

1. Should the resource column take a tree (groups of resources) instead of a flat list?
2. Is the playhead a part of the timeline, or a separate `scheduler-timeline-playhead` entry?
