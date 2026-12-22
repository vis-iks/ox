# Feature request: SchedulerTimeGrid

Draft for an issue in `openng-org/optimus-ui`, one of the scheduler family (`src/scheduler/FEATURE-REQUEST.md`).
Checked against Optimus UI 2.0.2.

## The gap

Optimus has no day or week view: a column per day over 24 hours with events placed by their time,
overlapping ones side by side, an all-day row, a now-line, drag to move and resize, and a zoom that
keeps the moment under the pointer. It is the screen every calendar and booking tool is judged by,
and it is easy to build almost right: overlaps that hide each other, drags that jump back while the
save is pending, a keyboard that cannot move anything.

## Who needs it

The template's Calendar app (day, work week, week and rooms views), through `app-scheduler-time-grid`;
any booking, rota or planning screen.

## API

`<p-scheduler-time-grid>` here is `<ox-scheduler-time-grid>` (class `OxSchedulerTimeGrid`,
`optimus-ext/scheduler-time-grid`). Its model is `optimus-ext/scheduler`.

| Input | Type | Default | What |
|---|---|---|---|
| `days` | `LocalDate[]` | `[]` | One column each |
| `events` | `SchedulerEvent[]` | `[]` | |
| `calendars` | `SchedulerCalendar[]` | `[]` | Colour and icon per group |
| `resources` | `SchedulerResource[] \| null` | `null` | One column per resource on the first day |
| `today`, `now` | `LocalDate`, minutes | the clock | Today's head and the now-line |
| `locale`, `hour12` | | `'en'`, `false` | |
| `openId` | `string \| null` | `null` | The open event, drawn solid |
| `eventHref`, `dayHref` | functions | none | Addresses; an event with none is a button |
| `hourRem` | `number` | `3` | An hour's height: the zoom |
| `minMinutes` | `number` | `20` | The length a short event counts as when sharing a column |
| `workStart`, `workEnd` | `number` | `8`, `18` | The hours outside are faintly shaded |
| `keyboardMove` | `boolean` | `false` | Alt and the arrows move a focused event |
| `fallbackIcon` | `string` | `pi pi-calendar` | |

**Outputs:** `onEventClick`, `onDayClick` (`{ …, href, originalEvent }`: `preventDefault()` takes over a link),
`onSlotPick` (`{ date, time, roomId }`), `onZoom` (`1` or `-1`), `onMove` (`EventMove`: the change and `revert()`).
**Templates:** `oxSchedulerEvent` (inside a block or chip, with a `SchedulerEventView`), `oxSchedulerIcon`,
`oxSchedulerResource` (a resource's head); also the inputs `eventTemplate`, `iconTemplate` and `resourceTemplate`.
**Pure, exported:** `placeColumn`, `gridColumns`, `slotTime`, `openingMinute`, `dragChange`, `keyChange`, `isSameChange`.
**Pass-through sections:** `host`, `root`, `body`, `head`, `gutter`, `dayHead`, `weekday`, `dayNumber`, `resourceHead`,
`resourceName`, `resourceMeta`, `allDay`, `allDayLabel`, `allDayCell`, `chip`, `scroll`, `grid`, `hours`, `hour`, `column`,
`event`, `eventTitle`, `eventText`, `eventTime`, `eventWhere`, `icon`, `resize`, `now`.
**Tokens:** `oxschedulertimegrid.*`, with the shared `event` group.
**Translation:** `oxSchedulerAllDay`, `oxSchedulerCapacity` (`{count}`).

## Accessibility

- An event is a real link when it has an address; otherwise `role="button"` with `tabindex="0"`, pressed by Enter and Space.
- Drag and resize have a keyboard path (`keyboardMove`): Alt with up and down moves a quarter hour, left and right a day or resource, with Shift the end. A move that a page refuses is undone with `revert()`; nothing moves without the page hearing of it.
- The click that ends a drag does not also open the event; a read-only event only opens.
- The hour labels, the now-line and the resize edge are decoration for assistive technology (`aria-hidden`); an event's time is text inside it.
- The now-line has no animation; a zoom keeps the moment under the pointer, so nothing jumps.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Calendar app and Widget Lab: `/widgets/components/scheduler-time-grid`.
- Unit tests in headless Chromium: `scheduler-time-grid.test.ts`.

## Open questions for the maintainers

1. Should the move and its `revert()` be a component feature, or a generic `p-drag` contract the grid uses?
2. Should the grid virtualise the 24 hours at the smallest zoom?
