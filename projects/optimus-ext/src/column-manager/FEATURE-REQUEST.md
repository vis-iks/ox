# Feature request: ColumnManager

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`p-table` has no column chooser, and `p-picklist` moves items between two lists rather than
showing, hiding and ordering the columns of one. Every data grid page builds the same popover: a
checkbox per column, a way to move it, a reset, and the rule that the last visible column cannot be hidden.

## Who needs it

The template's data grid (its Columns popover) and any table with user-chosen columns.

## API

`<p-column-manager>` here is `<ox-column-manager>` (class `OxColumnManager`, `optimus-ext/column-manager`).
It knows no grid: the columns are plain data and every change is reported, so the page keeps the state.

| Input | Type | Default | What |
|---|---|---|---|
| `columns` | `{ id, label, visible, locked? }[]` | required | The columns in order; `locked` cannot be hidden |
| `ariaLabel` | `string \| null` | `null` | The list's name; the translation's by default |
| `resettable` | `boolean` | `true` | Shows *Reset columns* |
| `labelTemplate` | `TemplateRef` | `null` | `oxColumnManagerLabel` as an input |

| Output | Payload | When |
|---|---|---|
| `onChange` | `{ kind: 'toggle', id, visible, columns }` or `{ kind: 'move', id, fromIndex, toIndex, columns }` | A column was shown, hidden or moved; `columns` is the new list |
| `onReset` | | *Reset columns* was pressed |

**Slot:** `ng-template[oxColumnManagerLabel]` (context `$implicit` column, `index`).
**Pure, exported:** `toggleColumn`, `moveColumnItem`, `canHide`, `visibleCount`.
Built on `oxReorderList` (`optimus-ext/reorder-list`) and the CDK's drag and drop.

**Pass-through sections:** `host`, `root`, `list`, `item`, `handle`, `label`.

**Classes:** `ox-column-manager`, `-list`, `-item`, `-handle`, `-label`, `-reset`.

**Tokens:** `oxcolumnmanager.*`, from semantic tokens only: `root.gap|minWidth`,
`list.gap|maxHeight`, `item.gap|padding|borderRadius|draggingBackground|draggingShadow`,
`handle.color|hoverColor`, `action.size`.

**Texts**, keys of Optimus's `translation`: `oxColumnManagerReset` ("Reset columns"); under
`aria`: `oxColumnManagerLabel`, `oxColumnManagerMoveUp` ("Move {label} up"), `oxColumnManagerMoveDown`;
the keyboard move is announced with `aria.oxReorderListMoved`.

## Accessibility

- The columns are a named list; each checkbox has its label as `<label for>`.
- Every move has a button with a name that says which column ("Move Beta up"); focus stays on a button the move left enabled.
- Alt+ArrowUp, Alt+ArrowDown, Alt+Home and Alt+End move a focused row, announced in a polite live region ("Beta moved to place 1 of 3").
- Dragging the handle is an addition for the pointer, never the only way; the handle is hidden from assistive technology.
- The last shown column and a locked one have a disabled checkbox.

## Demo

- The template's Widget Lab: the data grid story (`/widgets/components/data-grid`, the Columns button).
- 8 unit tests in headless Chromium: `column-manager.test.ts`.

## Open questions for the maintainers

1. Should the list also offer pinning (left or right)? It would be one more kind of change.
2. A group header for nested columns?
