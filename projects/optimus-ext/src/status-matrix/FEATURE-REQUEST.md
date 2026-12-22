# Feature request: StatusMatrix

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Table` shows rows of records; a status matrix is a grid whose cells are all the same kind of
thing: a status with a value (a service on each environment, a check on each day). It needs a
header row and a first column that stay put while the grid scrolls, a glyph and a word for every
status (colour alone does not reach everyone), a legend, a selected cell and one tab stop with the
arrow keys, like a grid. Built on `Table` every cell is a hand-made template and the keys are
missing.

## Who needs it

The template's service health matrix and deployment matrix, through `app-status-matrix`; any
uptime board, test-result grid or feature-by-plan table.

## API

`<p-status-matrix>` here is `<ox-status-matrix>` (class `OxStatusMatrix`,
`optimus-ext/status-matrix`).

| Input | Type | Default | What |
|---|---|---|---|
| `rows`, `columns` | `{ id, label, hint? }[]` | `[]` | The axes |
| `cells` | `Map<string, { status, text?, detail?, marked? }>` | empty | By `statusCellKey(row, column)`; a missing key is a dimmed cell |
| `legend` | `{ id, label, severity }[]` | `[]` | The statuses, with an Optimus severity each; also drawn under the grid |
| `showLegend` | `boolean` | `true` | |
| `corner` | `string` | `''` | The heading over the row labels |
| `selected` | `string \| null` | `null` | A cell key; two-way |
| `icons` | `Partial<Record<severity, string>>` | pi icons | Icon classes over the default ones |
| `emptyText`, `ariaLabel` | `string \| null` | translation | |

**Outputs:** `onSelect` (`{ rowId, columnId }`).
**Templates:** `oxStatusCell` (the content of a cell's button: `StatusCellView` with `row`, `column`,
`cell`, `status` in words, `severity`, `icon`, `text`, `selected`, `marked`), `oxStatusHeader` (a row
or column header: the axis and `kind`), `oxStatusIcon` (the glyph of a severity, in the cells and the
legend); also as the inputs `cellTemplate`, `headerTemplate` and `iconTemplate`, for a wrapper.
**Pure, exported:** `statusCellKey(row, column)`, `moveCell(at, key, rows, columns, ctrl)`, `STATUS_ICONS`.
**Pass-through sections:** `host`, `root`, `scroll`, `table`, `corner`, `column`, `row`, `label`,
`hint`, `gridcell`, `cell`, `icon`, `text`, `empty`, `legend`, `legendItem`.
**Tokens:** `oxstatusmatrix.*`: surface (`background`, `borderColor`, `borderRadius`, `fontSize`),
`header`, `row`, `column`, `cell` (padding, mix, selected and focus colours), one colour per severity, `legend`.
**Translation:** `oxStatusMatrixEmpty`, and `aria.oxStatusMatrixLabel|Legend`.

## Accessibility

- A table with a name; every cell is a `button` named "row, column, status, value, detail" with `aria-pressed` for the selected one.
- One tab stop for the whole grid (roving `tabindex`); arrows move, Home and End go along the row, Ctrl+Home and Ctrl+End to the corners.
- The status is a glyph and a word, never colour alone; a marked cell has a dashed outline besides.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above (the severity colours mix a palette colour with the text colour so they stay legible in both).

## Demo

- The template's Widget Lab: `/widgets/components/status-matrix`.
- Unit tests in headless Chromium: `status-matrix.test.ts`.

## Open questions for the maintainers

1. A component of its own, or a `Table` mode with a cell template and the grid keys?
2. Is the `secondary` severity the right name for "no status", or should a status be an open string with a colour?
