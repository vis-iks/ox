# Feature request: Calendar

Draft for an issue in `openng-org/optimus-ui`, the whole of the scheduler family (`src/scheduler/FEATURE-REQUEST.md`).
Checked against Optimus UI 2.0.2.

## The gap

Optimus has no calendar for events. The usual answer is FullCalendar, whose look is not the theme's
and whose premium views are paid. The views of this family cover the hours, the month and the
agenda; this component is what every page builds around them: Today, back and forward, the period in
words, a view switch, the small month and the calendars to turn on and off.

## Who needs it

Any app with appointments, shifts or bookings.

## API

`<p-calendar>` was the date picker's old name, so `<p-event-calendar>` would fit better; here it is
`<ox-calendar>` (class `OxCalendar`, `optimus-ext/calendar`).

| Input | Type | Default | What |
|---|---|---|---|
| `events`, `calendars`, `resources` | the scheduler's model | `[]` | A calendar with a `name` is listed |
| `view` | `string` | `'week'` | Two-way |
| `date` | `LocalDate` | today | Two-way |
| `hiddenCalendars` | `string[]` | `[]` | Two-way |
| `views` | `string[]` | day, week, month, agenda | The switch; also `workweek` and `rooms` |
| `side`, `bar` | `boolean` | `true` | Leave the column or the bar out |
| `today`, `now` | `LocalDate`, `number` | the clock | |
| `locale`, `hour12`, `openId`, `workStart`, `workEnd`, `zoom` | | | As in the views |
| `eventHref`, `dayHref` | `(…) => string \| null` | none | Real addresses |

**Outputs:** `onNavigate` (`{ view, date, range }`: load these days), `onEventClick`, `onSlotPick`, `onDayPick`, `onMove` (with `revert()`).
**Methods:** `go({ date, view })`, `step(1 | -1)`, `goToday()`, `jump(click, view)`, `zoomBy(1 | -1)`.
**Slots:** `oxCalendarView="name"` adds or replaces a view; `oxCalendarActions` and `oxCalendarSide` are
places for your own elements; `oxSchedulerEvent`, `oxSchedulerIcon` and `oxSchedulerResource` draw in every view.
**Pure, exported:** `calendarRange`, `calendarStep`, `calendarTitle`, `calendarMarkedRange`, `busyDays`, `eventsOnScreen`.
**Pass-through sections:** `host`, `root`, `body`, `side`, `main`, `bar`, `steps`, `title`, `actions`, `view`, `list`, `item`.
**Tokens:** `oxcalendar.*`.
**Translation:** `oxCalendarToday`, `oxCalendarCalendars`, a name per view (`oxCalendarWeek`, …); `aria.oxCalendarPrevious`, `aria.oxCalendarNext`, `aria.oxCalendarViews`.

The year and the timeline are not built in: they come through `oxCalendarView`, so an app without them does not download them.

## Accessibility

- The period in words is a status, so going back and forward is heard.
- The calendars are a named group of checkboxes; the icon's colour is never the only signal.
- An event moves by keyboard too: Alt and the arrows, Alt, Shift and the arrows to resize.
- Where it is narrow the view switch is a select; the one that is not shown is out of the tab order.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- `demos/calendar.ts`; unit tests in headless Chromium: `calendar.test.ts`.

## Open questions for the maintainers

1. Should the first day of the week follow the locale (it is Monday here)?
2. Should an editor for an event come with it, or stay the app's?
