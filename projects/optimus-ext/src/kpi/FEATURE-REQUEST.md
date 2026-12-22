# Feature request: Kpi

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus UI has `Card`, `Tag`, `Skeleton` and `MeterGroup`, but nothing for the most common tile of a
dashboard: one number with its unit, how it changed against the last period (up or down, and
whether that is good news), a small trend, a target and a warning that the number may be old.
Every dashboard rebuilds it, and the colour of a change (green for up) is wrong for a metric where
lower is better.

## Who needs it

The sample apps of the template that this extension kit belongs to use it on about 15 pages
(Insights, Pulse, Ledger, Dispatch, Usage, Tracker, Trials, CRM and more).

## API

`<p-kpi>` here is `<ox-kpi>` (class `OxKpi`, `optimus-ext/kpi`), built on `p-tag`,
`p-skeleton` and `ox-sparkline`. It shows what it is given: the caller formats numbers.

| Input | Type | Default | What |
|---|---|---|---|
| `label` | `string` | `''` | What is measured |
| `value` | `string` | `''` | The value, formatted |
| `unit` | `string \| null` | `null` | After the value (`ms`) |
| `delta` | `{ text, direction: 'up' \| 'down' \| 'flat', tone: 'good' \| 'bad' \| 'neutral' } \| null` | `null` | The change; the tone sets the colour |
| `comparison` | `string \| null` | `null` | What it compares against; default *vs previous period* |
| `note` | `string \| null` | `null` | A line under the value when there is no change |
| `noPrevious` | `boolean` | `false` | With no change and no note, say there is nothing to compare |
| `trend`, `trendFormatter`, `locale` | `(number \| null)[] \| null`, function, `string` | `null` | The `ox-sparkline` under the value |
| `target`, `progress` | `string \| null`, `string` | `null`, `''` | The target line |
| `stale` | `string \| null` | `null` | Why it may be old; marks the card *Stale* |
| `loading` | `boolean` | `false` | A skeleton instead of the value |
| `error` | `string \| null` | `null` | A message instead of the value |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

**Pass-through sections:** `host`, `root`, `head`, `label`, `stale`, `value`, `number`, `unit`,
`deltaLine`, `delta`, `muted`, `target`, `reason`, `error`.

**Classes:** `ox-kpi` on the root (plus `-stale`); `-head`, `-label`, `-value`, `-number`, `-unit`,
`-delta-line`, `-delta` with `-good`, `-bad` or `-neutral`, `-trend`, `-target`, `-reason`, `-error`.

**Tokens:** `oxkpi.*`, in `../theme/kpi-tokens.ts`.
- `root.gap|padding|borderColor|borderRadius|background|color`, `label.color|fontSize`, `value.fontSize|fontWeight`
- `muted.color|fontSize`, `delta.fontSize|neutralColor`, `trend.height`
- per colour scheme: `good.color`, `bad.color`

## Accessibility

- The arrow is decorative; the direction is also spoken (*Up*, *Down*, *Unchanged*), so colour is never the only signal.
- Loading is a `role="status"` with `aria-busy`; an error is a `role="alert"`.
- The trend is an `ox-sparkline`, which speaks first, last, low and high.
- Spoken texts are `translation.aria.oxKpiUp|Down|Flat|Loading`; visible ones are top-level
  `oxKpiStale`, `oxKpiVsPrevious`, `oxKpiNoPrevious` and `oxKpiTarget` (`{target}`, `{progress}`).

## Presets

Aura, Lara, Nora and Material, light and dark. Good and bad are green 700 / red 700 on light and
green 400 / red 400 on dark, for contrast on the content background.

## Demo

- The template's Widget Lab: the kpi story.
- Unit tests in headless Chromium: `kpi.test.ts`.

## Open questions for the maintainers

1. Should the change be computed (`value`, `previous`, `higherIsBetter`) instead of given? Here the caller does it, because formatting is the app's.
2. Should it build on `Card` rather than draw its own border and surface?
3. Visible texts as top-level keys of `translation`, or a nested `kpi` object?
