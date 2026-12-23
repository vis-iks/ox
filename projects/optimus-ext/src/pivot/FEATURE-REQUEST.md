# Feature request: Pivot

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus UI has `Table` and `TreeTable`, but no crosstab: rows by columns with one aggregate per
cell, totals, and a heat shade that shows where the large numbers are. A pivot is also the dense
metrics matrix of a dashboard. Building it from `p-table` loses the two-way sticky headers and the
drill-down cell; building it from a plain table loses the theme.

## Who needs it

The sample apps of the template that this extension kit belongs to use it for:
- sales by region and quarter, with drill-down to the records;
- counts of records per status and team;
- dense metrics matrices (hosts by hour).

## API

`<p-pivot>` here is `<ox-pivot>` (class `OxPivot`, `optimus-ext/pivot`). The maths
(`pivot(records, spec)`: count, sum, avg, min, max with totals from the raw values) is a pure
function exported beside it.

| Input / output | Type | Default | What |
|---|---|---|---|
| `result` | `PivotResult` | required | Row and column keys, cells, counts, totals, min and max |
| `ariaLabel` | `string` | required | Accessible name of the scrollable region |
| `rowHeader` | `string` | `''` | Name of the row dimension (top-left corner) |
| `heat` | `boolean` | `true` | Shade cells by value; the number is always printed |
| `totals` | `boolean` | `true` | Row, column and grand totals |
| `showSummary` | `boolean` | `false` | Shows the sentence that names the highest cell; a screen reader always reads it, and "no records" always shows |
| `drillable` | `boolean` | `true` | Cells are buttons that emit `cellSelected` |
| `dense` | `boolean` | `false` | Smaller cells |
| `selected` | `{ row, column } \| null` | `null` | The picked cell |
| `formatter` | `(value: number) => string` | `Intl.NumberFormat` | How a number reads |
| `locale` | `string` | the browser's | The default formatter's language |
| `rowLabel`, `columnLabel` | `(key: string) => string` | identity | Label of a key |
| `cellSelected` | `PivotCell` | | `{ row, column, value, count }` |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

**Pass-through sections:** `host`, `root`, `wrap`, `table`, `corner`, `columnHeader`, `row`,
`rowHeader`, `cell`, `button`, `value`, `summary`.

**Classes:** `ox-pivot` on the root; `-wrap`, `-table` (`-dense`, `-shaded`), `-corner`, `-column-header`,
`-row-header`, `-cell` (`-cell-selected`), `-row-selected`, `-total`, `-grand`, `-button`, `-value`, `-summary` (`-summary-spoken`).

**Tokens:** `oxpivot.*`, in `../theme/pivot-tokens.ts` (with every extension component's, as Optimus keeps component tokens in its themes package).
- `background`, `color`, `borderColor`, `transitionDuration`, `focusRing`
- `cell.padding`, `header.fontWeight`, `rowHeader.fontWeight`, `total.fontWeight`
- `tile` (what is in a cell): `gap`, `padding`, `borderRadius`, `hoverBackground`, `selectedBackground`, `selectedColor`, `selectedBorderColor`
- `dense.padding`, `dense.tilePadding`, `dense.fontSize`
- `heat.color`
- `summary.color`, `summary.fontSize`, `summary.padding`

The heat shade is `color-mix` of `heat.color` with transparent, up to 40%. All tokens point at
semantic tokens, so one set fits Aura, Lara, Nora and Material.

## Accessibility

- A real `<table>` with `scope` on every header, inside a focusable `role="region"` named by `ariaLabel`, so a wide table scrolls by keyboard.
- The shade is never the only signal: every cell prints its number.
- A drillable cell is a `<button>` with `aria-pressed` and a spoken label ("North, Q1: 100. Show the records").
- A sentence after the table names the highest cell (on screen too with `showSummary`), or says there is nothing to summarise.
- Texts: `translation.aria.oxPivotCellLabel` (`{row}`, `{column}`, `{value}`) and the top-level `oxPivotTotal`, `oxPivotSummary` (`{rows}`, `{columns}`, `{row}`, `{column}`, `{value}`) and `oxPivotEmpty`. They update when `setTranslation` is called.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above. In the template it
also runs under its own presets, Wes and Compact.

## Demo

- The template's Widget Lab: `/widgets/components/pivot`.
- Unit tests in headless Chromium: `pivot.test.ts` and `pivot-model.test.ts`.

## Open questions for the maintainers

1. Are new display components welcome, and should this be an issue first, a discussion or an RFC?
2. The visible texts (`oxPivotTotal`, ...) are top-level keys and the spoken one is under `aria`;
   the `Translation` type has no catch-all key, so they are read with a cast. Which keys should be added?
3. Should the maths be part of the component package, or a separate utility?
