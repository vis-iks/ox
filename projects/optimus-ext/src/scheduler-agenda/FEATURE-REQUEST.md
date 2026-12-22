# Feature request: SchedulerAgenda

Draft for an issue in `openng-org/optimus-ui`, one of the scheduler family (`src/scheduler/FEATURE-REQUEST.md`).
Checked against Optimus UI 2.0.2.

## The gap

Optimus has `Timeline` (a vertical story of events) and `DataView`, and neither is a calendar's
agenda: the days that have something as sticky headings, each with its events ordered all-day first
then by time, a coloured mark, the time, the place and the guests, a link per event, today badged and
the past dimmed.

## Who needs it

The template's Calendar app, the deploy calendar and the guided tour's agenda page, through
`app-scheduler-agenda`; any "what is coming up" screen.

## API

`<p-scheduler-agenda>` here is `<ox-scheduler-agenda>` (class `OxSchedulerAgenda`,
`optimus-ext/scheduler-agenda`). Its model is `optimus-ext/scheduler`.

| Input | Type | Default | What |
|---|---|---|---|
| `days` | `LocalDate[]` | `[]` | The days to list; those without events are left out |
| `events` | `SchedulerEvent[]` | `[]` | Listed on every day they touch |
| `calendars` | `SchedulerCalendar[]` | `[]` | Colour and icon per group |
| `resources` | `SchedulerResource[]` | `[]` | Their names are the place line |
| `today` | `LocalDate` | today | Badged; earlier days are dimmed |
| `locale` | `string` | `'en'` | |
| `hour12` | `boolean` | `false` | |
| `openId` | `string \| null` | `null` | The open event, highlighted |
| `eventHref` | `(event) => string \| null` | none | An event's address; none makes it a button |
| `fallbackIcon` | `string` | `pi pi-calendar` | |
| `ariaLabel` | `string \| null` | translation | The list's name |

**Outputs:** `onEventClick` (`{ event, href, originalEvent }`); `preventDefault()` on the original event takes over the link.
**Templates:** `oxSchedulerEvent` (inside a row, with a `SchedulerEventView`), `oxSchedulerIcon`; also the inputs `eventTemplate` and `iconTemplate`.
**Pure, exported:** `agendaGroups(days, events, today)`.
**Pass-through sections:** `host`, `root`, `body`, `day`, `date`, `dateText`, `today`, `entries`, `row`, `time`, `timeText`, `mark`, `icon`, `main`, `title`, `where`, `people`, `empty`.
**Tokens:** `oxscheduleragenda.*`.
**Translation:** `oxSchedulerAllDay`, `oxSchedulerToday`, `oxSchedulerAgendaEmpty`, `oxSchedulerAgendaPeople` (`{count}`), and `aria.oxSchedulerAgendaLabel`.

## Accessibility

- A list (`role="list"`) with a name; each day is a `listitem` with a heading, its events a `ul`.
- An event is a real link when it has an address; otherwise `role="button"` with `tabindex="0"`, pressed by Enter and Space.
- The colour mark is decoration (`aria-hidden`); the time, the place and the guests are words.
- The sticky headings keep the page's reading order; on a narrow screen the icon and guests give way to the text.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Calendar app and Widget Lab: `/widgets/components/scheduler-agenda`.
- Unit tests in headless Chromium: `scheduler-agenda.test.ts`.

## Open questions for the maintainers

1. Should the agenda group by week or month for long ranges?
2. Should "today" with no events still show a heading?
