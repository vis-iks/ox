# Feature request: ThresholdBars

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`MeterGroup` shows how a total is split, and `ProgressBar` one bar with no thresholds. A resource
panel (CPU, memory, disk, an API quota, a budget) needs several bounded bars that line up, with
the thresholds marked on each bar, the exact value as text, a tiny trend, and, past a threshold,
an icon and a word so the state is not told by colour alone.

## Who needs it

The sample apps of the template that this extension kit belongs to use it for host resources in
the monitoring pages; the same shape fits quotas, storage and budgets.

## API

`<p-threshold-bars>` here is `<ox-threshold-bars>` (class `OxThresholdBars`,
`optimus-ext/threshold-bars`). Its trends are `ox-sparkline`s.

| Input | Type | Default | What |
|---|---|---|---|
| `items` | `ThresholdBarItem[]` | `[]` | The bars |
| `showTrend` | `boolean` | `true` | Each bar's tiny trend, when it has one |
| `formatter` | `(share: number) => string` | `Intl` percent | How a share reads |
| `locale` | `string` | the browser's | The default formatters' language |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

`ThresholdBarItem`: `id`, `label`, `value`, `max`, `warn?` and `danger?` (shares of `max`, 0 to 1:
a tick each, and the level), `trend?` (shares, oldest first), `format?` (how `value` and `max` read)
and `amount?` (the whole amount as text). `thresholdShare` and `thresholdLevel` are exported.

**Pass-through sections:** `host`, `root`, `row`, `label`, `track`, `fill`, `tick`, `value`, `icon`,
`level`, `percent`, `amount`, `trend`.

**Classes:** `ox-threshold-bars` on the root (`-no-trend`); `-row` plus `-row-warn` or `-row-danger`;
`-label`, `-track`, `-fill`, `-tick` (`-tick-danger`), `-value`, `-icon`, `-level`, `-percent`,
`-amount`, `-trend` on the parts.

**Tokens:** `oxthresholdbars.*`, in `../theme/threshold-bars-tokens.ts`: `root.gap|font.size`,
`label.color`, `track.height|border.radius|background`, `fill.color`, `tick.color|danger.color`,
`value.color`, `amount.color|font.size`, `level.font.size`, `trend.width|height`, and per colour
scheme `warn` and `danger` (`.fillColor`, `.color`).

## Accessibility

- Each bar is a `role="meter"` named by its label, with `aria-valuenow` (the per cent) and a value text: the per cent, the amount and the level word.
- Past a threshold the row shows an icon and a word (`High`, `Critical`), top-level keys of `translation` (`oxThresholdBarsWarn`, `oxThresholdBarsDanger`); they update when `setTranslation` is called.
- The trend is `ox-sparkline`'s summary for a screen reader.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/microchart`.
- Unit tests in headless Chromium: `threshold-bars.test.ts`.

## Open questions for the maintainers

1. Should it be a mode of `MeterGroup` (one meter per row, with thresholds)?
2. The level words: the `Translation` type has no catch-all key, so they are read with a cast.
