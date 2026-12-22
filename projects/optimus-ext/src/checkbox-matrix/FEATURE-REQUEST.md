# Feature request: CheckboxMatrix

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

A grid of checkboxes (rows against columns) is a table where every cell is the same control. In
`Table` each cell is a hand-made template, the header row and first column do not stay put, there is
no way to tick a whole group of rows in a column (with a dash for "some"), and nothing says how many
boxes a column has ticked. Every box also needs a spoken name that carries both its row and its
column, which no template gets for free.

## Who needs it

The template's roles page (who may do what), through `app-permission-matrix`; feature-by-plan
tables, notification preferences (event by channel), access reviews.

## API

`<p-checkbox-matrix>` here is `<ox-checkbox-matrix>` (class `OxCheckboxMatrix`,
`optimus-ext/checkbox-matrix`).

| Input | Type | Default | What |
|---|---|---|---|
| `rows` | `{ id, label, hint?, group? }[]` | `[]` | Rows with the same `group` sit under one heading |
| `columns` | `{ id, label, hint? }[]` | `[]` | The hint is the count of ticks when absent |
| `checked` | `Set<string>` | empty | `checkboxMatrixKey(row, column)` of every ticked box |
| `locked` | `Map<string, string>` | empty | Cells that cannot change, with the reason beside a lock |
| `readonly` | `boolean` | `false` | Every box disabled |
| `showCounts` | `boolean` | `true` | "3 of 8" under each column |
| `corner`, `emptyText`, `ariaLabel` | `string` | | Already translated |

**Outputs:** `onChange` (`{ rowId, columnId, checked }[]`: one cell, or a group's cells).
**Templates:** `oxCheckboxMatrixRow`, `oxCheckboxMatrixColumn` (with `count`, `total`, `summary`),
`oxCheckboxMatrixGroup`, `oxCheckboxMatrixLock`; also as the inputs `rowTemplate`, `columnTemplate`,
`groupTemplate` and `lockTemplate`, for a wrapper.
**Pure, exported:** `checkboxMatrixKey`, `groupRows`, `columnCounts`, `groupState`, `groupChanges`.
**Pass-through sections:** `host`, `root`, `scroll`, `table`, `corner`, `column`, `groupRow`,
`groupName`, `line`, `row`, `label`, `hint`, `cell`, `checkbox`, `lock`, `empty`.
**Tokens:** `oxcheckboxmatrix.*`: `background`, `borderColor`, `fontSize`, `cell`, `header`, `row`,
`column`, `group`, `lock`.
**Translation:** `oxCheckboxMatrixCount`, `oxCheckboxMatrixEmpty`, and
`aria.oxCheckboxMatrixLabel|Cell|CellLocked|GroupAll`.

## Accessibility

- A table with a name; row and column headers have `scope`; every box is a native checkbox named "column: row" (a group's "All of group for column", a locked one with its reason).
- A group's box is indeterminate when only some of its rows are ticked.
- The lock is focusable and its reason is in its name and its tooltip; locked boxes are disabled.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/permission-matrix`.
- Unit tests in headless Chromium: `checkbox-matrix.test.ts`.

## Open questions for the maintainers

1. A component of its own, or a `Table` column type that renders a checkbox with group rows?
2. Should the group checkbox skip locked cells (as here), or be disabled when any is locked?
