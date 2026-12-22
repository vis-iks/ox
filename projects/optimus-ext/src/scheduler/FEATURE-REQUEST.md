# Feature request: Scheduler (the model every view shares)

Draft for an issue in `openng-org/optimus-ui`, with `scheduler-month`, `scheduler-time-grid`,
`scheduler-timeline`, `scheduler-year` and `scheduler-agenda`. Checked against Optimus UI 2.0.2.
This entry has no component: it is what the five views share, so one can be used without the others.

## The gap

Optimus has `DatePicker` and no calendar views: no month grid with events, no day or week time
grid, no resource timeline, no agenda. Every product with bookings builds them again, and each
build re-solves the same small problems: overlapping events side by side, drag and resize that snap,
a time zone that does not move an all-day event, a zoom that keeps the moment under the pointer.

## Who needs it

The template's Calendar app, the dispatch board, the deploy calendar and the guided-tour agenda,
through `app-scheduler-*`; any booking, rota or planning screen.

## API

Pure and exported, no Angular:

| Group | Functions |
|---|---|
| Dates (`yyyy-mm-dd`, DST-safe, Monday first) | `addDays`, `addMonths`, `startOfWeek`, `viewRange`, `shiftDate`, `dayList`, `overlapsDay`, `inAllDayRow`, `minutesOnDay`, … |
| Layout | `layoutDay` (overlap lanes in a column), `timelineAxis`, `xOf`, `barOf`, `momentAt`, `stackLanes` |
| Move | `moved`, `resized`, `snap`, `roomConflict`, `toMinutes`, `fromMinutes` |
| Zones | `convertMoment`, `zonedEvent`, `zoneLabel`, `resolveZone`, `DISPLAY_ZONES` |
| Zoom | `ZOOM_LEVELS`, `gridHourRem`, `timelineHourRem`, `anchoredScroll`, `wheelZoom`, `parseStoredZoom` |
| Words | `longDay`, `shortDay`, `weekdayShort`, `rangeTitle`, `clockTime`, `timeSpan`, `meetingWhen`, `iconOf`, `hueOf` |

**Types:** `SchedulerEvent`, `SchedulerCalendar`, `SchedulerResource`, `SchedulerLink`, `EventChange`,
`EventMove` (with `revert()`), `SlotPick`, `SchedulerView`.
**Templates**, shared by the views: `oxSchedulerEvent` (what is inside an event, with a
`SchedulerEventView`), `oxSchedulerIcon` (every icon, from its name) and `oxSchedulerResource` (a
resource's head).
**Translation:** read by each view, from Optimus's translation (`oxScheduler…`).

## Accessibility

- This entry draws nothing; the views state their own keyboard and ARIA.
- The slots only fill the inside of an element the view owns, so a custom event cannot lose its link or button role.

## Presets

Tokens belong to the views (`oxschedulermonth`, `oxschedulertimegrid`, …).

## Demo

- Unit tests in headless Chromium: `scheduler-*.test.ts`.

## Open questions for the maintainers

1. One package entry for the family, or a `scheduler` module like `chart` with sub-entries?
2. Wall-clock strings (`yyyy-mm-ddTHH:MM`) as the model, or `Date`/Temporal? The strings keep a day a day across zones and DST.
3. `roomId` and `SchedulerResource` read as a booking system's words; `resourceId` would be neutral.
