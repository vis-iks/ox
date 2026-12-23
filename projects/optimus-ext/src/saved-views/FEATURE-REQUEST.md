# Feature request: SavedViews

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Table`, `DataView` and every filter bar can be set up in many ways, and users want to come back to
a setup: *my open tickets*, *this week's overdue*. Optimus UI has `Table`'s `stateKey` (one
saved state, no names), but nothing to name several setups, pick one, rename or delete them and see
that the page has moved away from the one picked.

## Who needs it

The sample apps of the template that this extension kit belongs to use it on their list pages
(tickets, CRM deals, directory, files and others), over `localStorage`.

## API

`<p-saved-views>` here is `<ox-saved-views>` (class `OxSavedViews<S>`,
`optimus-ext/saved-views`), built on `p-button`, `p-popover` and `pInputText`. It never
reads a view's `state` and keeps nothing: the page owns the views and where they live, so storage
is the page's (`localStorage`, a server), and every change is an output.

| Input | Type | Default | What |
|---|---|---|---|
| `views` | `SavedView<S>[]` (`{ id, name, state, builtIn? }`) | `[]` | Built-in views first |
| `activeId` | `string \| null` | `null` | The view the page is on |
| `modified` | `boolean` | `false` | The page's state no longer equals the active view's |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

| Output | When |
|---|---|
| `onSelect` | A view was picked: apply its `state` |
| `onSave` | *Save current view as*: store the page's state under this name |
| `onRename` | `{ id, name }`, from the inline field (Enter or blur; Escape cancels) |
| `onDelete` | The id of a view deleted |
| `onRestore` | *Restore default view*, offered while another view is active or the page is `modified` |

Built-in views can be picked but not renamed or deleted; a name already in use (any case) cannot be saved.

**Pass-through sections:** `host`, `root`, `trigger`, `current`, `panel`, `list`, `item`, `pick`, `name`,
`builtIn`, `actions`, `empty`, `input`, `save`, `hint`, `restore`.

**Classes:** `ox-saved-views` on the root; `-trigger`, `-current`, `-panel`, `-list`, `-item` (`-item-active`, `-item-renaming`),
`-pick`, `-name`, `-builtin`, `-actions`, `-restore`, `-empty`, `-input`, `-save`, `-save-row`, `-label`, `-hint`.

**Tokens:** `oxsavedviews.*`, in `../theme/saved-views-tokens.ts`.
- `panel.width`, `trigger.fontWeight`, `list.gap|maxHeight`, `action.size`, `muted.color|fontSize`
- `item.gap|padding|borderRadius|color|hoverBackground|hoverColor|activeBackground|activeColor|activeHoverBackground|activeHoverColor|focusRing.*`
- `save.gap|marginTop|borderColor`

## Accessibility

- The button's name is *Saved views, current: Mine*; *modified* is a badge on it, in text. It has
  `aria-haspopup="dialog"` and `aria-expanded`.
- The active view is `aria-current`, on the highlight of a selected option.
- Rename and delete are icon buttons named *Rename Mine* and *Delete Mine*; the rename field is named *New name* and takes focus.
- A duplicate name is announced (`role="status"`) and disables *Save*.
- Spoken texts are `translation.aria.oxSavedViewsPicker|Rename|Delete|NewName` (`{name}` is filled in);
  visible ones are top-level `oxSavedViewsTitle|None|Modified|BuiltIn|Empty|SaveAs|NamePlaceholder|Duplicate|Save|RestoreDefault`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: the saved-views story.
- Unit tests in headless Chromium: `saved-views.test.ts`.

## Open questions for the maintainers

1. Renaming in place is a plain input here; an `Inplace` that can edit its text (the extension kit's write-up for Inplace) would replace it.
2. Should `Table` get a `savedViews` option that stores them under its `stateKey`?
3. Visible texts as top-level keys of `translation`, or a nested `savedViews` object?
