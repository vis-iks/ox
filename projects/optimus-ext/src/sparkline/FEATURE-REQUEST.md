# Feature request: Sparkline

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

There is no small trend chart in Optimus UI. The `Chart` component needs Chart.js, a canvas and
a card's worth of room. A sparkline is a word-sized trend in a table cell, a KPI tile or a line of
text: plain SVG, no library, no axes, and readable by a screen reader.

## Who needs it

The sample apps of the template that this extension kit belongs to use it on 13 pages:
- service health rows (Pulse);
- network latency (Network);
- a process's CPU (Processes);
- lab results in a data grid (Lab);
- stock trends (Stock);
- the KPI, quote and micro-chart tiles.

## API

`<p-sparkline>` here is `<ox-sparkline>` (class `OxSparkline`, `optimus-ext/sparkline`).

| Input | Type | Default | What |
|---|---|---|---|
| `values` | `(number \| null)[]` | required | The series, evenly spaced; `null` is a gap |
| `label` | `string` | required | What the series is; the start of the spoken summary |
| `kind` | `'line' \| 'area' \| 'bar'` | `'line'` | |
| `markers` | `boolean` | `false` | Mark the lowest and the highest point |
| `severity` | `'primary' \| 'secondary' \| 'success' \| 'warn' \| 'danger'` | `'primary'` | Optimus's severity names |
| `domain` | `[number, number] \| null` | `null` | A fixed y range; otherwise it fits the data |
| `formatter` | `(value: number) => string` | `Intl.NumberFormat` | How a value reads in the summary |
| `locale` | `string` | the browser's | The default formatter's language |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

A long series is downsampled with LTTB (at most 120 points), so the path stays light.

**Pass-through sections:** `host`, `root`, `svg`, `line`, `area`, `bar`, `ring`, `marker`.

**Classes:**
- `ox-sparkline` on the root, plus `ox-sparkline-<severity>` for any severity other than `primary`;
- `-svg`, `-line`, `-area`, `-bar`, `-ring`, `-marker` and `-marker-min` on the parts.

**Tokens:** `oxsparkline.*`, in `../theme/sparkline-tokens.ts` (with every extension component's, as Optimus keeps component tokens in its themes package).
- `root.width`, `root.height`
- `line.width`, `area.opacity`
- `marker.size`, `marker.ring.size`, `marker.ring.color`, `marker.min.color`
- per colour scheme: `primary`, `secondary`, `success`, `warn`, `danger` (each `.color`)

They point at semantic and primitive tokens only, so one set fits Aura, Lara, Nora and Material.

## Accessibility

- The SVG is `role="img"` with a spoken summary: "Requests: 5 values from 3 to 6, low 1, high 8", or "Requests: no data".
- It isn't focusable and has no interaction.
- The summary's two texts are keys of `translation.aria`: `oxSparklineSummary` and `oxSparklineEmpty`, with `{label}`, `{count}`, `{first}`, `{last}`, `{min}` and `{max}` filled in. They update when `setTranslation` is called.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above. In the template it
also runs under its own presets, Wes and Compact.

## Demo

- The template's Widget Lab: `/widgets/components/sparkline`.
- 8 unit tests in headless Chromium: `sparkline.test.ts`.

## Open questions for the maintainers

1. Are new display components welcome, and should this be an issue first, a discussion or an RFC?
2. The two aria texts: the `Translation` type has no catch-all key, so they're read with a cast.
   Should they be added to `Aria` (as `sparklineSummary` and `sparklineEmpty`)?
3. The name: `Sparkline` (`p-sparkline`), or under `Chart` as a mode?
