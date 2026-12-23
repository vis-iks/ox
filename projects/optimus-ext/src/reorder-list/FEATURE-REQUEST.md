# Feature request: OrderList, keyboard moves with an announcement (and on any `cdkDrag` list)

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`p-orderlist` moves the selected items with four buttons and, with `dragdrop`, by drag. A keyboard
user has no way to move the item they are on without leaving the list for the buttons, and a
screen reader hears nothing when an item has moved. Nothing in Optimus does this for a plain list
of `cdkDrag` items either (a recipe's steps, a checklist, a playlist). A move by keyboard with a
spoken result is what the WAI-ARIA authoring practices ask of a reorderable list.

## Who needs it

The sample apps of the template that this extension kit belongs to use it in the checklist, the
recipe editor's ingredient groups and steps, and anywhere a list can be reordered. Its `oxReorderList`
works on a `cdkDropList` today; an accepted request would make it an option of `p-orderlist` too.

## API

`<p-orderlist>` would get the option below; here it is `oxReorderList`, a directive on any
`cdkDropList` (`optimus-ext/reorder-list`).

| Input / output | Type | Default | What |
|---|---|---|---|
| `oxReorderList` | `readonly string[]` | required | The item ids in their current order |
| `texts` | `Partial<{ moved: string }>` | `{}` | The announcement, already translated |
| `onReorder` | `ReorderMove` `{ id, fromIndex, toIndex }` | | An item moved, by key or by drag |

A drag stays on the list's own axis: up and down, or sideways with `cdkDropListOrientation="horizontal"`;
`[cdkDropListLockAxis]="null"` lets it go anywhere.

Keys, on a focused item or on a control inside it: Alt+ArrowUp / Alt+ArrowDown one place, Alt+Home /
Alt+End to the ends. Nothing happens at the edges. A pure helper, `applyReorder(list, move)`,
applies a move; `invertReorder` gives the undo. For `p-orderlist` the same keys would call
`moveUp()`, `moveDown()`, `moveTop()` and `moveBottom()` on the item in focus and emit `onReorder`.

## Accessibility

- A polite `role="status"` live region beside the list says "Pasta moved to place 2 of 5" after
  each move, by key or drag. The item is named by `data-reorder-label`, else its `aria-label`,
  else its text.
- Focus stays on the moved item (or its first control), also after the list re-renders.
- The text is the key `oxReorderListMoved` of `translation.aria`, with `{label}`, `{position}` and
  `{count}`; it updates when `setTranslation` is called.
- No motion of its own, so `prefers-reduced-motion` has nothing to respect.

## Presets

No colours or tokens: it adds behaviour, not markup (the live region uses `p-hidden-accessible`).

## Demo

- The template's Widget Lab: `/widgets/components/reorder-list`.
- Unit tests in headless Chromium: `reorder-list.test.ts`.

## Open questions for the maintainers

1. Should the keys be on by default in `p-orderlist`, or behind an option?
2. The text: the `Translation` type has no catch-all key, so it is read with a cast. Should it be
   added to `Aria` (as `orderListMoved`)?
