# Feature request: Tabs, closable and reorderable document tabs

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Tabs` switches views. An editor or a request client uses tabs for open documents, and then
needs four things `Tabs` does not have: a way to close a tab (a button, a middle click, Delete),
an unsaved mark that is also in the tab's accessible name, reordering by drag and by keyboard, and
a list of every tab when there are more than fit (`scrollable` only scrolls them). Today each app
writes the strip again and gives up `Tabs`' roles and roving focus.

## Who needs it

The template's Query, Connect, Terminal and Code pages, through `app-doc-tabs`: open queries,
requests, shells and files.

## API

Two options, shown as directives (`optimus-ext/doc-tabs`). As options, Optimus would add
`closable` and `reorderable` to `Tabs`/`Tab`.

`p-tablist[oxDocTabs]` (class `OxDocTabs`), together with the CDK's `cdkDropList`:

| Member | Type | What |
|---|---|---|
| `overflowing` | `Signal<boolean>` | The tabs are wider than the strip; the page offers its own "all tabs" list |
| Ctrl+Shift+Left/Right | key | Moves the focused tab one place (reversed in right-to-left) |
| `pt`, `dt`, `unstyled` | | From `BaseComponent` |

It also keeps the open tab in view, and updates the ink bar when tabs are added, closed or moved.

`p-tab[oxDocTab]` (class `OxDocTab`):

| Input | Type | Default | What |
|---|---|---|---|
| `oxDocTabDirty` | `boolean` | `false` | A dot, and "unsaved" in the tab's name |
| `oxDocTabClosable` | `boolean` | `true` | `false` pins the tab: no button, no middle click, no Delete |
| `oxDocTabLabel` | `string \| null` | `null` | The name for the spoken texts; else the tab's text |
| `oxDocTabCloseText`, `oxDocTabUnsavedText` | `string \| null` | `null` | Translated texts; else Optimus's translation, then English |
| `oxDocTabPanelId` | `string \| null` | `null` | The page's own `tabpanel` id, replacing `aria-controls` |

| Output | What |
|---|---|
| `onClose` | The viewer asked to close; the page decides, and asks first when dirty |

**Reordering** reuses two parts instead of writing a third: the CDK's `cdkDropList`/`cdkDrag` for the
drag and `oxReorderList` (`optimus-ext/reorder-list`) for the `ReorderMove`, the focus kept
on the moved tab and the spoken "moved to place 2 of 5". `oxDocTabs` turns Ctrl+Shift+Arrow into the
same drop event, so a key and a drag end in one `onReorder`.

**Classes:** `ox-doc-tabs` (the list), `ox-doc-tab`, `ox-doc-tab-label` (put the label in it, for the
ellipsis), `ox-doc-tab-dirty`, `ox-doc-tab-close`.

**Tokens:** `oxdoctabs.*`, in `../theme/doc-tabs-tokens.ts`.
- `tab.gap`, `tab.maxWidth`, `tab.paddingY`, `tab.paddingStart`, `tab.paddingEnd`, `tab.fontSize`
- `dirty.size`, `dirty.background`
- `close.size`, `close.borderRadius`, `close.fontSize`, `close.opacity`, `close.hover.background`
- `drag.placeholder.opacity`, `drag.preview.background`, `drag.preview.shadow`

## Accessibility

- Keeps `role="tablist"`, `role="tab"`, `aria-selected`, roving `tabindex` and Optimus's arrow, Home, End keys.
- The close button is for the pointer: out of the tab order, `aria-hidden`. Delete closes from the
  keyboard, and `aria-keyshortcuts` says so on the tab and, for the move, on the list.
- A dirty tab's name ends in a visually hidden "unsaved" (`translation.aria.oxDocTabUnsaved`);
  the button's name is `translation.aria.oxDocTabClose` (`Close {label}`), used as its tooltip.
- A move is spoken by `oxReorderList` (`translation.aria.oxReorderListMoved`).
- Drag animation stops under `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark: semantic tokens only.

## Demo

- The template's Widget Lab: the doc tabs story (page `docs/components/doc-tabs.md`).
- 7 unit tests in headless Chromium: `doc-tabs.test.ts`.

## Open questions for the maintainers

1. `oxReorderList`'s own Alt+arrow keys could not be used: `Tab` stops every `keydown` at the tab and
   treats an arrow with any modifier as a focus move. Should `Tab` ignore arrows with modifiers, so
   a reorder handler on the list can see them?
2. Ctrl+Shift+Left/Right is what editors use; Alt+arrow is what `oxReorderList` uses for lists. One
   key set for both, or per orientation?
3. An option on `Tabs` (`closable`, `reorderable`, a `close` output) or these directives? The
   close button is appended to the tab's content here; Optimus would render it from a template.
4. The "all tabs" list is left to the page (`overflowing()` only says when). A `Tabs` option could
   render a `Menu` of the tabs in place of the scroll navigators.
