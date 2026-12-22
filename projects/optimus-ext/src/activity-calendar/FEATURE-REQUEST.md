# Feature request: Activity calendar

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`p-datepicker` picks a date in an overlay. There is nothing that shows a month of days as a
record: which days had activity, joined into runs, with a few days marked as special, today
outlined and the future muted. It is the contribution calendar of a habit tracker, a learning
streak, the days a team deployed, the busy days of a booking calendar. It needs no overlay and no
selection, only the month grid, previous and next month and a spoken text per day.

## Who needs it

The template's Lingo app (a learning streak with "freeze" days and the XP of each day). The domain
words (streak, freeze, XP) stay in the app; the component only knows marked and special days.

## API

`<p-activity-calendar>` here is `<ox-activity-calendar>` (class `OxActivityCalendar`, `optimus-ext/activity-calendar`).

| Input | Type | Default | What |
|---|---|---|---|
| `days` | `Iterable<string>` | `[]` | Marked days, `yyyy-mm-dd` |
| `special` | `Iterable<string>` | `[]` | Ringed days; they join a run without being marked |
| `today` | `string` | the browser's today | Outlined; later days are muted |
| `month` (model) | `string \| null` | `null` | The month shown, `yyyy-mm`; `null` is today's month |
| `min` | `string \| null` | `null` | The earliest month to go back to |
| `locale` | `string` | the browser's | Month and day names |
| `weekStart` | `0 \| 1` | `1` | Sunday or Monday |
| `values` | `Record<string, string>` | `{}` | What a marked day was ("30 XP"), spoken |
| `label` | `string` | none | The grid's accessible name |
| `previousLabel`, `nextLabel` | `string` | translation | Button names |
| `labels` | `{ marked, markedValue, special, none, future }` | translation | Day texts with `{date}` and `{value}` |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

**Pass-through sections:** `host`, `root`, `header`, `title`, `button`, `grid`, `weekdays`, `weekday`, `days`, `cell`, `date`.

**Classes:** `ox-activity-calendar` on the root; `-cell` plus `-marked`, `-special`, `-future`, `-today`, `-join-previous`, `-join-next` on a day; `-date`, `-title`, `-weekday`.

**Tokens:** `oxactivitycalendar.*` in `../theme/activity-calendar-tokens.ts`: `root.gap`, `title.*`, `weekday.*`, `cell.height`, `cell.rowGap`, `date.size`, `date.fontSize`, `run.background`, `marked.*`, `special.*`, `today.outlineColor`, `future.*`. Semantic and primitive tokens only.

## Accessibility

- The grid is a `role="group"` named by the month title; the days are a list, the visible date number is `aria-hidden` and each day has a spoken text ("Tuesday, October 20: marked, 30 XP").
- The spoken texts and the button names are keys of `translation.aria`: `oxActivityCalendarPrevious`, `Next`, `Marked`, `MarkedValue`, `Special`, `None`, `Future`.
- Run, special and today are never colour alone for a screen reader, as the spoken text says each.

## Demo

The template's Widget Lab (`streak-calendar`), and 7 tests in headless Chromium: `activity-calendar.test.ts`.

## Open questions for the maintainers

1. Is it a component of its own, or a mode of `p-datepicker` (`inline`, read-only, with marked days)?
2. `labels` as templates, or a `dayLabel` function?
