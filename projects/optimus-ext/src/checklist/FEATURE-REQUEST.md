# Feature request: Checklist

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2 (its docs and
`fesm2022`): it has a `Checkbox` and a `Listbox`, but no checklist.

## The gap

A checklist is a list of tickable items with a progress readout, which people add to, rename, remove
and reorder, often with subtasks. `Listbox` selects items (it does not tick them or edit them),
`Checkbox` is one control, `OrderList` only reorders, and `Tree` can nest but has no progress, no
adding and no in-place rename. Each product writes this from `Checkbox`, `InputText` and a drag and
drop library, and most forget the keyboard path of the reorder and the announcement of the move.

## Who needs it

The template's tracker (`app-checklist`: an issue's steps, a task's steps), any to-do, onboarding or
release checklist.

## API

`<p-checklist>` here is `<ox-checklist>` (class `OxChecklist`, `optimus-ext/checklist`).

| Input | Type | Default | What |
|---|---|---|---|
| `items` | `{ id, text, done, due?, parentId? }[]` | `[]` | Flat; a subtask names its `parentId` (one level) |
| `today` | `string \| null` | `null` | `YYYY-MM-DD`, for overdue and due-today marks |
| `editable` | `boolean` | `true` | The add field, the actions, renaming and reordering; off, items can only be ticked |
| `subtasks` | `boolean` | `true` | *Add a subtask* |
| `locale` | `string \| null` | browser | For due dates |
| `emptyText`, `ariaLabel` | `string \| null` | translation | |

| Output | What |
|---|---|
| `onToggle` | `{ id, done }` |
| `onAdd` | `{ text, parentId }` |
| `onRemove` | The item's `id` |
| `onRename` | `{ id, text }` (Enter saves, Escape cancels) |
| `onReorder` | `{ id, fromIndex, toIndex, parentId }`, by drag or Alt+Arrow. The checklist never applies it |

**Templates:** `oxChecklistItem` (an item's text; `$implicit` is the item, also `sub`, `due`,
`dueState`, `dueText`, `inputId`, `rename()`) and `oxChecklistMeta` (what stands at the end of its line, the due date by default; same
context); also the inputs `itemTemplate` and `metaTemplate`, for a wrapper.
**Pure, exported:** `checklistProgress`, `childrenOf`, `dueState`, `applyChecklistReorder`.
**Pass-through sections:** `host`, `root`, `progress`, `progressText`, `bar`, `list`, `item`,
`row`, `grip`, `checkbox`, `main`, `text`, `rename`, `meta`, `due`, `actions`, `empty`, `add`,
`addIcon`, `input`, `help`.
**Tokens:** `oxchecklist.*`: `progress`, `list`, `sub`, `item`, `row`, `grip`, `checkbox`, `text`, `meta`, `actions`,
`empty`, `add`, `drag`.
**Translation:** `oxChecklistProgress|Placeholder|SubtaskPlaceholder|Add|Overdue|DueToday|Empty`, and
`aria.oxChecklistLabel|ProgressLabel|SubtasksOf|NewItem|NewSubtask|Rename|RenameLabel|AddSubtask|Remove|Help`.

Built on `p-checkbox`, `p-inputtext` (renaming), `p-button`, `p-progressbar`, `p-tooltip`, the CDK's drag and
drop and `oxReorderList` (Alt+Arrow and the announcement; a separate entry that works on any
`cdkDropList`).

## Accessibility

- Each list is a `list` with a name; a subtask list is named after its parent. Each item's checkbox
  is named by the item's text and a `<label>` ticks it.
- The progress is a `progressbar` with a value and a name ("40% done").
- Reordering has a key path: Alt+Up and Alt+Down move the focused item among its siblings (Alt+Home
  and Alt+End to the ends); the move is announced ("Build moved to place 1 of 3"); focus stays on it.
- Renaming opens a field named after the item; Enter saves, Escape cancels, leaving the field saves.
- Overdue is a word ("Overdue · Apr 10") with an icon, never colour alone.
- The actions show on hover and on focus, and always on a touch screen; they are always in the tab order.
- *Add a subtask* moves focus to its field; Escape closes it.
- Transitions stop with `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/checklist`.
- Unit tests in headless Chromium: `checklist.test.ts`, `checklist-model.test.ts`.

## Open questions for the maintainers

1. A component of its own, or a `Listbox` mode with checkboxes, an add row and progress?
2. Subtasks one level deep, or any depth (a `Tree` underneath)?
