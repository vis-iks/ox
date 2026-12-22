# Feature request: Kanban

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2 (its docs and
`fesm2022`): it has no board component.

## The gap

A board is columns of cards that move between columns. Optimus has pieces of it, none of the whole:
`PickList` moves items between exactly two lists with buttons, and `OrderList` reorders one list;
neither has more than two lists, work-in-progress limits, collapsed columns or a card that draws
anything but text. `pDraggable` and `pDroppable` are pointer-only directives (no keyboard path, no
announcement), so a board built on them cannot be used without a mouse. A board is also where
accessibility is most often wrong: drag and drop is the only way to move a card.

## Who needs it

The template's tracker and boards pages (`app-kanban`), any task, order or pipeline overview.

## API

`<p-kanban>` here is `<ox-kanban>` (class `OxKanban`, `optimus-ext/kanban`).

| Input | Type | Default | What |
|---|---|---|---|
| `columns` | `{ id, title, wipLimit? }[]` | `[]` | In order |
| `cards` | `{ id, columnId, title, key?, assignee?, tags? }[]` | `[]` | In board order; a card type may carry more fields |
| `selectedId` | `string \| null` | `null` | The picked card; the parent sets it from `onSelect` |
| `collapsed` | `string[]` | `[]` | Two-way: the collapsed columns' ids |
| `enforceWip` | `boolean` | `false` | A full column takes no new card |
| `ariaLabel` | `string \| null` | translation | The board's name |

| Output | What |
|---|---|
| `onMove` | `{ cardId, fromColumn, toColumn, fromIndex, toIndex }`, by drag or key. The board never applies it |
| `onSelect` | The `id` of the card that was clicked, or picked with Enter or Space |

**Templates:** `oxKanbanCard` (a card's content; `$implicit` is the card, also `column`, `index`,
`selected`), `oxKanbanColumnHeader` (title, count and limit state beside the collapse button) and
`oxKanbanEmpty` (an open column with no cards); also the inputs `cardTemplate`,
`columnHeaderTemplate` and `emptyTemplate`, for a wrapper.
**Pure, exported:** `applyKanbanMove`, `keyboardMove`, `moveToColumn`, `cardsByColumn`, `wipState`,
`kanbanInitials`.
**Pass-through sections:** `host`, `root`, `board`, `column`, `header`, `toggle`, `heading`,
`title`, `count`, `limit`, `list`, `card`, `cardTop`, `cardFoot`, `key`, `cardTitle`, `tag`,
`avatar`, `empty`, `placeholder`, `help`, `live`.
**Tokens:** `oxkanban.*`: `board`, `column`, `header`, `toggle`, `title`, `count`, `limit`, `list`,
`card`, `key`, `cardTitle`, `tag`, `avatar`, `empty`, `placeholder`.
**Translation:** `oxKanbanAtLimit|OverLimit|DropHere|MoveTo|MoveUp|MoveDown`, and
`aria.oxKanbanLabel|Collapse|Expand|CountLabel|Help|MoveMenu|Moved|CannotMove`.

Built on the CDK's drag and drop, `p-button` (the collapse button) and `p-menu` (*Move to…*).

## Accessibility

- Each column is a labelled region with a `listbox` of `option` cards; the selected card is
  `aria-selected`, one card is in the tab order.
- Every drag has a key path: Ctrl+Arrow moves the focused card (up and down in its column, left and
  right to the next one), `M` or a context menu opens *Move to…*; the arrows alone move focus, Enter
  selects. A move is announced in a polite live region ("Moved Beta to Doing, position 2 of 3").
- The limit state is words ("At limit", "Over limit") with an icon, never colour alone.
- A slot draws inside the card; the card's role, keys and drag stay the board's, and keys pressed
  inside a control in the slot are left to that control.
- Transitions stop with `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/kanban`.
- Unit tests in headless Chromium: `kanban.test.ts`, `kanban-model.test.ts`.

## Open questions for the maintainers

1. A component of its own, or an `orientation` of `PickList` with any number of lists?
2. Should the keyboard move (`Ctrl+Arrow`) and the announcements become shared pieces that
   `pDraggable` / `pDroppable` and `OrderList` use too?
