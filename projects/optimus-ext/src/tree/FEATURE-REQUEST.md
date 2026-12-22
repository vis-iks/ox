# Feature request: a Tree for navigation and arranging

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2
(`openng-optimus-ui-tree.mjs`, its Tree docs).

## The gap

`p-tree` shows, selects and loads nested nodes: arrow keys, Enter and Space, a roving tab stop,
`single`, `multiple` and `checkbox` selection, a filter, lazy loading, virtual scroll, a context menu,
a node template and drag and drop. A tree that is an app's navigation, or that people arrange,
needs more:

| Wanted | In `p-tree`? |
|---|---|
| Home and End | No: not in `onKeyDown` |
| `*` opens the focused node's siblings | No |
| Type-ahead | No |
| A range with Shift-click | No: `multiple` reads `metaKey` and `ctrlKey` only |
| A limit on how many nodes can be selected | No input for it |
| A row that is a real link | No: a `node` template can hold a link, inside a row that is the tree item |
| Moving a node with the keyboard, and an announcement | No: drag only, and Escape does not cancel |
| A drag that proposes and does not change the data | No: it splices `value` itself (`processTreeDrop`), then emits `onNodeDrop`; with `validateDrop` it waits for `accept()` |
| Opening a closed node during a drag, scrolling at the edge | No |
| Taking something dragged in from outside | No: only nodes of a tree |

**What `p-tree` has and this has not:** virtual scroll, and checkboxes whose state goes to the
children and up to the parents. Renaming in place is in neither; a page shows a field in the node slot.

## Why a component and not attributes on `p-tree`

The keys could be added from outside. The rest could not: the row's element is the tree's own (no
link), the move is done before `onNodeDrop` says so, and the selection has no moment to refuse.

## Who needs it

Twelve apps of the template, through `app-tree`: notes, a wiki's pages, a drive's folders, a code
tree, a database schema, a shop's categories; and `app-camera-picker`, with a limit.

## API

`<p-tree>` here is `<ox-tree>` (class `OxTree`, `optimus-ext/tree`). It keeps no data:
moves and loads are reported and the page passes new `nodes`.

A node (`OxTreeNode<T>`): `id`, `label`, `icon`, `image`, `imageRing`, `badge`, `count`, `children`,
`hasChildren`, `disabled`, `selectable` (`false`: a heading that only opens), `keywords` (the filter
finds it by these too), `href` (the row is a link), `data`.

| Input | Type | Default | What |
|---|---|---|---|
| `nodes` | `OxTreeNode<T>[]` | required | The nodes at the top, with their `children` |
| `ariaLabel` | `string` | required | The tree's name |
| `selectionMode` | `'none' \| 'single' \| 'multi' \| 'extended'` | `'single'` | How a click selects: `multi` toggles, `extended` takes Ctrl and Shift |
| `selected` | `string[]`, two-way | `[]` | The selected ids |
| `maxSelection` | `number \| null` | `null` | With `multi` or `extended`: at most this many |
| `expanded` | `string[]`, two-way | `[]` | The open ids |
| `filterable`, `filterPlaceholder` | `boolean`, `string \| null` | `false`, `null` | A filter box, and its text |
| `filter` | `string`, two-way | `''` | The filter's text, also from a field of your own |
| `loadingIds` | `string[]` | `[]` | Nodes whose children are on their way: a spinner |
| `nodeHref` | `(node) => string \| null` | `null` | Gives a node its address in place of `href` |
| `reorderable` | `boolean` | `false` | Dragging and Alt+arrows |
| `canDrag`, `canDrop` | `(node) => boolean`, `({ node, parent, index }) => boolean` | `null` | What may move, and where to |
| `contextMenu` | a `p-contextmenu`, or `(node) =>` one or `null` | `null` | The rows' menu |
| `dropTypes`, `canDropData` | `string[]`, `(node) => boolean` | `[]`, `null` | What the rows take from outside |
| `loading`, `error` | `boolean`, `string \| null` | `false`, `null` | In place of the nodes |
| `emptyText`, `noMatchText` | `string \| null` | `null` | In place of the translation's |
| `nodeTemplate`, `actionsTemplate`, `iconTemplate`, `toggleTemplate` | `TemplateRef` | `null` | The slots as inputs |

| Output | Payload | When |
|---|---|---|
| `onActivate` | `{ node, href, originalEvent }` | A click, or Enter; `preventDefault()` to follow the link yourself |
| `onNodeDoubleClick`, `onNodeContextMenu` | `{ node, originalEvent }` | A double click; a menu about to open |
| `onLoadChildren` | the node | A node with `hasChildren` and no `children` was opened |
| `onMove` | `{ id, parentId, index }` | A drop or Alt+arrow; `index` counts without the node itself |
| `onDataDrop` | `{ node, type, data }` | Something from outside was dropped on a node |
| `onSelectionLimit` | `{ node, max }` | A node was not selected, because `max` are |

**Slots:** `oxTreeNode` and `oxTreeActions` (context `$implicit` node, `level`, `expanded`,
`selected`), `oxTreeIcon` (`$implicit` node), `oxTreeToggle` (`$implicit` node, `expanded`, `loading`).

**Pure, exported:** `filterTree`, `visibleRows`, `expandableIds`, `expandableSiblingIds`,
`typeAheadIndex`, `findNode`, `locate`, `isDescendant`, `isExpandable`, `validMove`, `planDrop`,
`planKeyMove`, `applyMove`, `toggleTreeSelection`, `treeRangeSelection`.

**Pass-through sections:** `host`, `root`, `filterClear`, `note`, `list`, `row`, `handle`, `toggle`,
`icon`, `image`, `label`, `badge`, `count`, `actions`, `preview`, `live`.

**Classes:** `ox-tree` and `ox-tree-` + each section; a row's state is `ox-tree-row-selected`,
`-disabled`, `-drop-before`, `-drop-inside`, `-drop-after`, `-drop-refused`.

**Tokens:** `oxtree.*`: `root.gap`, `row.*` (indent, gap, sizes, colours per state),
`toggle.*`, `icon.*`, `image.*`, `badge.*`, `count.*`, `note.*`, `drop.*`, `preview.*`.

**Texts**, keys of Optimus's `translation`: `oxTreeFilter`, `oxTreeEmpty`, `oxTreeNoMatch`; under
`aria`: `oxTreeClearFilter`, `oxTreeMovedTop`, `oxTreeMovedUnder`, `oxTreeCannotMove`,
`oxTreeMoveCancelled`, `oxTreeSelectionLimit` (`TREE_TRANSLATION_KEYS`).

## Accessibility

- The WAI-ARIA tree pattern: `tree` with a name, `treeitem` with level, place, set size, open and selected state, `aria-multiselectable`; one tab stop.
- Up and Down, Right and Left (open or go in, close or go out), Home and End, `*`, type-ahead; Enter activates, Space selects.
- A row with an address is an `<a href>`: it opens in a new tab like any link, and the selected one has `aria-current="page"`. The role stays `treeitem`, so a screen reader names it as a tree item.
- Every move by dragging can be made with Alt+arrows (`aria-keyshortcuts`); a polite live region says where the node went, that it may not go there, or that the drag was cancelled.
- At the limit the other rows are `aria-disabled`, still reachable, and trying one says how many can be selected.
- On a touch screen a row is dragged by a handle, so a swipe still scrolls.
- The chevron is a pointer's way to open; it is hidden from assistive technology, which uses the arrow keys.
- Buttons in the actions slot are in the tab order after their row, as they are elements of your own.

## Demo

- The template's Widget Lab: the Tree story (`/widgets/components/tree`) and the camera picker.
- 45 unit tests in headless Chromium: `tree-model.test.ts`, `tree.test.ts`.

## Open questions for the maintainers

1. Is this a second tree, or should `p-tree` grow the keys, the range and the limit first? Those three can be added to it without a break.
2. Should `validateDrop` get a form in which the tree never changes `value`?
3. Virtual scroll: the rows are already a flat list, so `p-scroller` could take them.
