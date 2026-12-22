# Feature request: SchedulerYear

Draft for an issue in `openng-org/optimus-ui`, one of the scheduler family (`src/scheduler/FEATURE-REQUEST.md`).
Checked against Optimus UI 2.0.2.

## The gap

`DatePicker` shows one month to pick a day from. A year view shows all twelve at once with each day
tinted by how busy it is (the shape of a year at a glance), and each day a link to its own view, with
the whole year one tab stop and the arrow keys walking the days.

## Who needs it

The template's Calendar app, through `app-scheduler-year`; any planning, leave or booking overview.

## API

`<p-scheduler-year>` here is `<ox-scheduler-year>` (class `OxSchedulerYear`,
`optimus-ext/scheduler-year`). Its model is `optimus-ext/scheduler`.

| Input | Type | Default | What |
|---|---|---|---|
| `date` | `LocalDate` | today | Any day of the year; also the day the keyboard starts on |
| `events` | `SchedulerEvent[]` | `[]` | A day's tint is how many touch it |
| `today` | `LocalDate` | today | Ringed |
| `locale` | `string` | `'en'` | |
| `dayHref` | `(day) => string \| null` | none | A day's address; none makes the days plain text |
| `monthHref` | `(month) => string \| null` | none | A month name's address |

**Outputs:** `onDayClick` and `onMonthClick` (`{ date, href, originalEvent }`); `preventDefault()` on the original event takes over the link.
**Pure, exported:** `yearMonths(date, events, today)`, `eventsPerDay(events)`, `yearKeyTarget(from, key)`.
**Pass-through sections:** `host`, `root`, `body`, `month`, `name`, `grid`, `weekday`, `day`.
**Tokens:** `oxscheduleryear.*`, with the four busy levels.
**Translation:** `aria.oxSchedulerYearNone`, `aria.oxSchedulerYearOne`, `aria.oxSchedulerYearMany` (`{count}`).

## Accessibility

- Each month is a named section; a day is a link whose name is its date and its event count in words, so the tint is never the only signal.
- One tab stop for the whole year (roving `tabindex`); arrows move a day or a week, Home and End the week's ends. The keys stop propagating so a page's own arrow shortcuts (previous or next year) wait until focus leaves the days.
- Today has `aria-current="date"`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Calendar app and Widget Lab: `/widgets/components/scheduler-year`.
- Unit tests in headless Chromium: `scheduler-year.test.ts`.

## Open questions for the maintainers

1. Should the tint scale be relative to the busiest day instead of fixed steps?
2. Should the first day of the week follow the locale (it is Monday here)?
