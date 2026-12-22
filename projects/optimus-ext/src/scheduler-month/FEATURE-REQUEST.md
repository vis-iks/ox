# Feature request: SchedulerMonth

Draft for an issue in `openng-org/optimus-ui`, one of the scheduler family (`src/scheduler/FEATURE-REQUEST.md`).
Checked against Optimus UI 2.0.2.

## The gap

`DatePicker` is a month of days you pick one of. A month of days that each hold events (a calendar
page) is another picture: six weeks of cells, the first few events of each as small links, "+N more",
today marked, the days around the month muted. Built on `DatePicker`'s date template every product
loses the cell's height, the overflow and the real links.

## Who needs it

The template's Calendar app and deploy calendar through `app-scheduler-month`; any booking or planning screen.

## API

`<p-scheduler-month>` here is `<ox-scheduler-month>` (class `OxSchedulerMonth`,
`optimus-ext/scheduler-month`). Its model is `optimus-ext/scheduler`.

| Input | Type | Default | What |
|---|---|---|---|
| `month` | `LocalDate` | today | Any day of the month; days outside it are muted |
| `days` | `LocalDate[] \| null` | six weeks around `month` | The 42 days, Monday first |
| `events` | `SchedulerEvent[]` | `[]` | Drawn on every day they touch |
| `calendars` | `SchedulerCalendar[]` | `[]` | Colour and icon per group |
| `today` | `LocalDate` | today | Marked |
| `locale` | `string` | `'en'` | Weekday names and times |
| `hour12` | `boolean` | `false` | |
| `openId` | `string \| null` | `null` | The open event, drawn solid |
| `eventHref` | `(event) => string \| null` | none | An event's address; none makes it a button |
| `dayHref` | `(day) => string \| null` | none | A day number's (and "+N more") address |
| `maxPerDay` | `number` | `3` | Events listed before "+N more" |
| `fallbackIcon` | `string` | `pi pi-calendar` | |

**Outputs:** `onEventClick` (`{ event, href, originalEvent }`), `onDayClick` (`{ date, href, originalEvent }`),
`onDayPick` (the day of a click on empty space). A listener that calls `originalEvent.preventDefault()`
takes over a link: that is how an app routes without the component knowing a router.
**Templates:** `oxSchedulerEvent` (inside an event, with a `SchedulerEventView`), `oxSchedulerIcon`; also the inputs
`eventTemplate` and `iconTemplate`, for a wrapper.
**Pure, exported:** `monthCells(days, month, events, today, perDay)`, `isWeekend`.
**Pass-through sections:** `host`, `root`, `body`, `weekdays`, `weekday`, `days`, `cell`, `number`, `event`, `icon`, `time`, `title`, `more`.
**Tokens:** `oxschedulermonth.*`, with the shared `event` group (`tint`, `hoverTint`, …).
**Translation:** `oxSchedulerMore` (`{count}`).

## Accessibility

- An event is a real link (`<a href>`) when it has an address, so it opens in a new tab and with the context menu; without one it is `role="button"` with `tabindex="0"`, and Enter and Space press it.
- Today's number has `aria-current="date"`; a day number is a link when `dayHref` gives one.
- Focus rings follow the event's colour; a custom template cannot remove the link or button around it.
- Nothing moves, so `prefers-reduced-motion` needs nothing.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above (colours are semantic tokens and the calendar's own hue).

## Demo

- The template's Calendar app and Widget Lab: `/widgets/components/scheduler-month`.
- Unit tests in headless Chromium: `scheduler-month.test.ts`.

## Open questions for the maintainers

1. Should "+N more" open a popover of the day's events instead of linking to the day?
2. Should an event that spans days be drawn as one bar across the cells, not a pill in each?
