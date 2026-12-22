# Feature request: MiniMonth

Draft for an issue in `openng-org/optimus-ui`, one of the scheduler family (`src/scheduler/FEATURE-REQUEST.md`).
Checked against Optimus UI 2.0.2.

## The gap

Every calendar has a small month beside it. An inline `DatePicker` comes close, but it is a form
control: it cannot show which days the calendar has on screen or which have events, and its days are
no links, so none opens in a new tab.

## Who needs it

The template's Calendar app, through `app-scheduler-mini-month`; `ox-calendar`; any planning page.

## API

`<p-mini-month>` here is `<ox-mini-month>` (class `OxMiniMonth`, `optimus-ext/mini-month`).

| Input | Type | Default | What |
|---|---|---|---|
| `date` | `LocalDate \| null` | today | The selected day, `null` for none (the month then follows `today`); the month follows it |
| `range` | `DateRange \| null` | `null` | The days on screen, banded when two to seven |
| `today` | `LocalDate` | today | Ringed |
| `marked` | `ReadonlySet<LocalDate>` | empty | Days with a dot |
| `locale` | `string` | `'en'` | |
| `dayHref` | `(day) => string \| null` | none | A day's address; none makes the days buttons |
| `disabledDay` | `(day) => boolean` | none | Days that cannot be picked: dimmed, `aria-disabled`, no `onDayClick` |

**Output:** `onDayClick` (`{ date, href, originalEvent }`); `preventDefault()` on the original event takes over the link.
**Method:** `browse(1 | -1)`. **Pure, exported:** `miniMonthDays(month, options)`, `miniMonthKeyTarget(from, key)`.
**Pass-through sections:** `host`, `root`, `header`, `title`, `nav`, `grid`, `weekday`, `cell`, `day`, `dot`.
**Tokens:** `oxminimonth.*`.
**Translation:** `aria.oxMiniMonthPrevious`, `aria.oxMiniMonthNext`, `aria.oxMiniMonthMarked`.

## Accessibility

- A day's name is its whole date, with "has events" when dotted, so the dot is never the only signal.
- One tab stop for the days (roving `tabindex`); arrows move a day or a week, Home and End the week's
  ends, Page Up and Page Down a month. The selected day has `aria-current="date"`.
- The month's name is a polite live region, so browsing is heard.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- `demos/mini-month.ts`; unit tests in headless Chromium: `mini-month.test.ts`.

## Open questions for the maintainers

1. Should this be a mode of `DatePicker` (`range` and `marked` there) instead?
2. Should the first day of the week follow the locale (it is Monday here)?
