# Feature request: TimeRange

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus UI's `DatePicker` picks a date, or a range of dates, in the browser's zone. Monitoring,
log and dashboard pages need something else: *the last hour* that keeps meaning "the last hour"
when a link is opened later, quick ranges, a custom from/to with a time, and the time zone the
range is read in on screen. Every dashboard rebuilds this from a select and two date fields.

## Who needs it

The sample apps of the template that this extension kit belongs to use it on the Pulse, Network
and Insights pages, and other pages that show events over time.

## API

`<p-time-range>` here is `<ox-time-range>` (class `OxTimeRange`, `optimus-ext/time-range`),
built on `p-button`, `p-popover`, `p-datepicker` (a date and a 24-hour time) and `p-message`. It is
controlled: the page owns the value.

| Input | Type | Default | What |
|---|---|---|---|
| `value` | `TimeRange` | last hour, UTC | `{ from, to, timezone, preset? }`; `from` and `to` are an ISO instant or `now`, `now-15m`, `now-7d`, `now/d` |
| `now` | `number` | `Date.now()` | Epoch ms the relative ends resolve against; pass a fixed or demo clock |
| `presets` | `('15m' \| '1h' \| '6h' \| '24h' \| '7d' \| 'today')[]` | all six | The quick ranges, in order |
| `locale` | `string` | the browser's | The language of the dates on the button |
| `showZone` | `boolean` | `true` | The zone beside the button too (always in its name and the panel) |
| `disabled` | `boolean` | `false` | |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

| Output | When |
|---|---|
| `onChange` | A preset or a valid custom range was applied: a `TimeRange` |

The model is exported too (`presetRange`, `absoluteRange`, `resolveRange`, `formatRange`,
`rangeToParams`, `rangeFromParams`, `zonedInstant`, `formatOffset`, ...): pure functions, no clock read,
so a page keeps the range in the URL as `?from=now-1h&to=now`.

**Pass-through sections:** `host`, `root`, `trigger`, `zone`, `panel`, `presets`, `custom`,
`heading`, `row`, `note`, `actions`.

**Classes:** `ox-time-range` on the root; `-trigger`, `-zone`, `-panel`, `-presets`, `-custom`,
`-heading`, `-row`, `-note`, `-actions`.

**Tokens:** `oxtimerange.*`, in `../theme/time-range-tokens.ts`.
- `root.gap`, `zone.color|fontSize`, `panel.gap|maxWidth`, `presets.gap|padding|borderColor`, `heading.fontSize`, `row.gap|fontSize|labelWidth`

## Accessibility

- The button's name is *Time range: Last hour · 10 Oct 08:42 – 09:42, Europe/Amsterdam (UTC+02:00)*:
  the zone is never only visual. The active preset is named *✓* in its label.
- The custom start and end each have a named date and time field; a start that is not before the
  end, or a missing part, shows an inline error and disables *Apply*.
- Spoken texts are `translation.aria.oxTimeRangeLabel|PresetsLabel|FromDate|FromTime|ToDate|ToTime`;
  visible ones are top-level `oxTimeRangePreset15m|1h|6h|24h|7d|Today`, `oxTimeRangeCustom`,
  `From`, `To`, `Apply`, `Incomplete`, `Invalid`.

## Presets

Aura, Lara, Nora and Material, light and dark: it adds layout tokens and uses the button,
popover and date picker's own.

## Demo

- The template's Widget Lab: the time-range story.
- Unit tests in headless Chromium: `time-range.test.ts`, `time-range-model.test.ts`.

## Open questions for the maintainers

1. `DatePicker`'s time-only mode has no 24-hour pick list, so the time is typed or spun; a list of
   quarter-hours would suit this (a separate `DatePicker` request).
2. Should the model (relative expressions, zones) be a separate utility entry rather than part of this one?
3. Visible texts as top-level keys of `translation`, or a nested `timeRange` object?
