# Feature request: PeriodBrush

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`p-slider` picks a range of numbers and `p-datepicker` picks dates, but neither shows how many
things fall in each period. A histogram you can brush (drag across the columns) is how a user
narrows a date filter while seeing where the data is. `p-chart` needs Chart.js and has no brush.

## Who needs it

The sample apps of the template that this extension kit belongs to use it on the Ontology page
(when things began, per month, kept in the address).

## API

`<p-period-brush>` here is `<ox-period-brush>` (class `OxPeriodBrush`, `optimus-ext/period-brush`).

| Input | Type | Default | What |
|---|---|---|---|
| `buckets` | `{ key, label, count }[]` | `[]` | One column each; `key` sorts (`2026-03`) |
| `undated` | `number` | `0` | Items without a date; they are never filtered out, and a note says how many |
| `from` (model) | `string \| null` | `null` | Key of the first bucket in the period; `null` is open |
| `until` (model) | `string \| null` | `null` | Key of the last bucket in the period; `null` is open |
| `ariaLabel` | `string \| null` | "Histogram, {count} periods" | The accessible name |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

Dumb: it counts nothing and filters nothing. Method: `clear()`.

**Pass-through sections:** `host`, `root`, `head`, `range`, `button`, `bars`, `column`, `bar`, `slider`, `note`.

**Classes:** `ox-periodbrush` on the root and `-head`, `-range`, `-bars`, `-column`
(`-column-inside`), `-bar`, `-slider`, `-note` on the parts.

**Tokens:** `oxperiodbrush.*`, in `../theme/period-brush-tokens.ts`: `gap`, `bars.height`, and per
colour scheme `bars.border.color`, `bar.background`, `bar.inside.background`, `note.color`.

## Accessibility

- The bars are `role="img"` with a name; they are pointer-only on purpose.
- The keyboard and screen-reader path is a range `p-slider` under them, its two handles named
  ("Period starts", "Period ends") with the bucket label as `aria-valuetext`. Explicit
  `aria-valuenow` on the handles repairs a gap in 2.0.2's range slider.
- The period is announced politely as it changes.
- Texts are keys of Optimus's translation: top-level `oxPeriodBrushAll`, `...Range` (`{from}`,
  `{until}`), `...None`, `...Clear`, `...Undated` (`{count}`); under `aria`: `oxPeriodBrushLabel`
  (`{count}`), `oxPeriodBrushFrom`, `oxPeriodBrushUntil`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/period-brush`.
- Unit tests in headless Chromium: `period-brush.test.ts`.

## Open questions for the maintainers

1. Should this be a mode of `p-slider` (a histogram behind a range slider) instead of a component?
2. The range slider's missing `aria-valuenow` (2.0.2): is a fix planned, so the handle `pt` can go?
3. The texts are read from the translation with a cast; should `Translation` get a group?
