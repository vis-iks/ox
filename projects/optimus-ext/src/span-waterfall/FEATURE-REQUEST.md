# Feature request: SpanWaterfall

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`TreeTable` draws a tree of rows with cells; a trace, a build graph or a profile is a tree whose one
column is a bar on a time axis shared by all rows: the bar starts where the span starts and is as
long as it lasts, and the chain of spans that decided the total (the critical path) must stand out.
`TreeTable` has no axis, no bars and no critical path, so each app draws its own with absolutely
positioned cells and then has to repeat the tree-grid keyboard behaviour.

## Who needs it

The template's Pulse page (a trace's waterfall) through `app-trace-waterfall`; any tracing, build
timing or profiling screen.

## API

`<p-span-waterfall>` here is `<ox-span-waterfall>` (class `OxSpanWaterfall`,
`optimus-ext/span-waterfall`).

| Input | Type | Default | What |
|---|---|---|---|
| `spans` | `{ id, parentId, name, start, duration, group?, error? }[]` | `[]` | Any order; the tree comes from `parentId` (an unknown parent makes a root) |
| `selectedId` | `string \| null` | `null` | The component does not set it: answer `onSelect` |
| `showCriticalPath` | `boolean` | `true` | Accent colour and a legend |
| `showSummary` | `boolean` | `true` | Total duration, counts, errors |
| `formatDuration` | `(ms) => string` | `850 ms`, `4.2 s` | |
| `emptyText`, `ariaLabel` | `string \| null` | translation | |

**Outputs:** `onSelect` (the span).
**Templates:** `oxSpanLabel` (the name cell beside the twisty) and `oxSpanBar` (the time cell), with a
`SpanView` (`span`, `depth`, `hasChildren`, `expanded`, `selected`, `critical`, `error`, `duration`,
`left`, `width` in percent, `description`); `oxSpanState` stands in place of the grid, for a skeleton
or an error, and the summary stays; each also as an input (`labelTemplate`, `barTemplate`,
`stateTemplate`), for a wrapper.
**Pure, exported:** `childrenOf`, `visibleRows`, `spanExtent`, `criticalPath`.
**Pass-through sections:** `host`, `root`, `summary`, `total`, `count`, `errors`, `legend`, `swatch`,
`state`, `grid`, `head`, `headName`, `headTime`, `tick`, `item`, `name`, `twisty`, `errorIcon`,
`group`, `label`, `time`, `bar`, `duration`, `empty`.
**Tokens:** `oxspanwaterfall.*`: surface, `summary`, `head`, `selected`, `row`, `indent`, `group`,
`bar` (with `criticalColor`), `duration`, `error`.
**Translation:** `oxSpanWaterfallSummary|Errors|CriticalPath|Head|Empty` and
`aria.oxSpanWaterfallLabel|Error|OnCriticalPath`.

## Accessibility

- A `role="treegrid"` of rows with `aria-level`, `aria-expanded` and `aria-selected`; one row is the tab stop.
- Down and Up move, Right opens a closed row or enters it, Left closes an open row or goes to its parent, Home and End jump, Enter and Space select.
- Each row says its group, name and duration, and "Error" and "on the critical path" where they apply; colour is never the only signal (icon, hatching, legend).

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/trace-waterfall`.
- Unit tests in headless Chromium: `span-waterfall.test.ts`.

## Open questions for the maintainers

1. A component of its own, or a column type of `TreeTable` that draws a bar on a shared axis?
2. Should a span be able to have more than one bar (a queue time before the run), or is that a template?
