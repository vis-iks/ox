# Addition: Table, keyboard movement between cells (and what the roadmap row got wrong)

Status: write-up only. `app-data-grid` stays in the app kit; it is a grid with a server row model,
filters and a layout store, not a thin layer over `p-table`. Checked against Optimus UI 2.0.2
(`openng-optimus-ui-table.mjs`, its Table docs) and `frontend/projects/kit/src/data-grid/`.

## What the grid needs

`app-data-grid` follows the WAI-ARIA grid pattern: one tab stop for the whole grid, an **active cell**
(row and column, the header row included), and:

- Up, Down, Left, Right move the active cell; Home and End go to the first and last column,
  Ctrl+Home and Ctrl+End to the first and last row; PageUp and PageDown move by a page;
- Space selects the row (Shift: a range), Ctrl+A selects all, Enter sorts a header, toggles a group,
  edits an editable cell or activates a row, F2 edits;
- Alt+Left and Alt+Right on a header resize its column, Alt+Down opens its filter menu;
- the active cell is scrolled into view by arithmetic, because virtual scroll may not have rendered it.

## What Table has

`p-table` has `role="table"`, sortable headers that are `tabindex="0"` (Enter and Space sort), and
selectable rows (`pSelectableRow`, `tabindex` on the row). Its row keys, from `SelectableRow.onKeyDown`:
Up, Down, Home, End, Space, Enter, Ctrl+A, Shift+Up and Shift+Down, Shift+Space (a range from the last
selected row), Ctrl+Shift+Home and Ctrl+Shift+End. Cells that are editable (`pEditableColumn`) take
Arrow keys, Enter, Tab and Escape **while editing**, to move the editor to the next cell. It also has
virtual scroll, resizable and reorderable columns, frozen columns, row grouping, lazy loading, a
context menu, CSV export and state saving.

## What Table lacks

| Wanted | In `p-table`? |
|---|---|
| An active cell: arrows move between cells that are not being edited | No: focus moves by row (`SelectableRow`), and a cell is focusable only as a sortable header or an editor |
| One tab stop for the grid, with the active cell remembered | No: each row is a tab stop (`setRowTabIndex`) |
| `role="grid"`, `aria-rowindex`, `aria-colindex`, `aria-selected` on a cell | No: `role="table"`; rows get `aria-selected`; the docs leave row and cell attributes to the page |
| PageUp and PageDown by a page; Ctrl+Home and Ctrl+End as cell moves | No: Home and End are row moves |
| F2 to edit the active cell | No: a click starts editing (`pEditableColumn`) |
| Resize or open the filter from a header with the keyboard | No: resize is by drag; the filter button is tabbable but there is no Alt+Down |
| Scroll the active cell into view under virtual scroll | Not applicable until there is an active cell |

## The roadmap row is wrong in two places

Row 75 reads "Table: what `p-table` lacks of it (range selection, fill, keyboard cells); the grid
itself stays."

1. **Range selection** is not missing: `p-table` selects a range of rows with Shift-click
   (`handleRowClick` keeps an anchor), Shift+Space, and Ctrl+Shift+Home and End. That is the same
   range `app-data-grid` has (`rangeBetween`, Shift-click and Shift+Space on a row). What neither has
   is a range of **cells**.
2. **Fill** is in neither: `app-data-grid` has no fill handle, no drag-fill and no paste into a
   range (a search of the kit and the docs finds none). It cannot be a gap `p-table` has against the
   grid. If cell ranges and fill are wanted they are a feature for both, and a spreadsheet's
   territory (a different component), so they should leave the row.

What is left, and checked above: keyboard cells (an active cell, one tab stop, `role="grid"`).

## Could it be built from outside?

A directive `p-table[oxCellNav]` could add the active cell: one tab stop on the table, `tabindex="-1"`
on the cells, roving focus on Arrow keys, `role="grid"` and the index attributes. It would have to
read the cell grid from the DOM (`tbody > tr > td`) because the table does not publish it, and it
fights `SelectableRow`, which already handles Up, Down, Home and End on the row (both handlers would
fire; the directive would have to stop the row's, which runs on the `tr`, before the cell's `keydown`
reaches the table). With virtual scroll the cell may not exist yet, so the directive cannot scroll to
it without knowing the row height. It can be done for a table without row selection and without
virtual scroll; for the rest the table has to own it.

## Proposed option, if Optimus wants it

`navigation="cell"` on `Table` (default `"row"`, today's behaviour):

- one tab stop; the active cell is a roving `tabindex`; `role="grid"` with `aria-rowindex`,
  `aria-colindex` and `aria-selected` on the cell when cells are selectable;
- the keys listed above, with `onCellFocus` (`{ rowIndex, columnIndex }`) so a page can show an
  inspector; in an editable column F2 or Enter starts editing and Escape returns to the cell;
- under `virtualScroll`, the table scrolls the active cell into view from the row index and
  `virtualScrollItemSize`.

Strings: `aria.cellPosition` ("Row {row}, column {column}"), `aria.gridHelp` ("Arrow keys move
between cells, F2 edits"). Accessibility: this is the WAI-ARIA grid pattern; the table keeps one tab
stop so Tab leaves it; header cells with an action keep Enter and Space; a cell that holds a
control hands the arrow keys to it until Escape.
