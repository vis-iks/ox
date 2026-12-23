# Feature request: Shortcuts

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has `p-popover`, `p-dialog` and a key cap in neither. Every app that has keyboard shortcuts builds
the same thing: a help button, a panel of keys and what they do (grouped, searchable when long), `?` to
open it, and a place for "take the tour" next to it. Pages that list their keys in a line of text get
cut off on a phone and are never read.

## Who needs it

The template's 147 pages that have shortcuts, through `app-shortcuts`; any editor, mail client, board
or table with single-key shortcuts.

## API

`<p-shortcuts>` here is `<ox-shortcuts>` (class `OxShortcuts`, `optimus-ext/shortcuts`); the panel's list
alone is `<ox-shortcuts-list>` (`OxShortcutsList`), for a dialog or a page of its own.

| Input | Type | Default | What |
|---|---|---|---|
| `shortcuts` | `Shortcut[]` | `[]` | `{ keys, label, group? }`; consecutive ones with one group form a section |
| `common` | `Shortcut[]` | `[]` | Keys that hold everywhere: listed last, left out while a search is typed |
| `actions` | `ShortcutsAction[]` | `[]` | Help entries above the keys; the button becomes a help button |
| `texts` | `Partial<ShortcutsTexts>` | `{}` | Words over the translation's |
| `keyboard` | `boolean` | `true` | Whether `?` opens the panel |

List only: `showTitle`, `query` (two-way, the search field's text).

**Outputs:** `onAction` (the picked entry's id), `onShow`, `onHide`. **Methods:** `open()`, `hide()`, `toggle()`.
**Slots:** `oxShortcutsTrigger` (the button; call `view.toggle()`), `oxShortcutsRow` (one row: two grid cells); both also inputs (`triggerTemplate`, `rowTemplate`).
**Pure, exported:** `shortcutSections`, `shortcutKeyLabel`, `shortcutText`, `isLongList`, `isTypingTarget`.
**Pass-through sections:** `host`, `root`, `trigger`, `panel`, `actions`, `action`, `list`, `head`, `title`, `search`, `clear`, `body`, `section`, `group`, `rows`, `keys`, `label`, `empty`.
**Tokens:** `oxshortcuts.*`.
**Translation:** top level `oxShortcutsTitle`, `oxShortcutsHint`, `oxShortcutsHelpHint`, `oxShortcutsSearch`, `oxShortcutsNone`; `aria.oxShortcutsLabel`, `aria.oxShortcutsHelpLabel`, `aria.oxShortcutsClear`.

## Accessibility

- The button's name is its tooltip's short form, so the tooltip is never the only name; it is a real
  `<button>` with `aria-haspopup="dialog"` and `aria-expanded`. The panel is a `p-popover` dialog with the same
  name; it is no higher than the room beside the button, so it never covers it, and scrolls inside.
- `?` is ignored while typing in a field, a select or editable text, under a modifier, and while a dialog
  is open, so it never steals a character.
- The keys are `<kbd>` caps in a description list (`dl`: keys are the term, what they do the description);
  the `+` between caps is hidden from screen readers.
- Escape empties a typed search first and then closes the panel; focus returns to the button.
- On a phone (no keyboard) a help button shows its entries alone.

## Presets

Aura, Lara, Nora and Material, light and dark, through the tokens above (semantic tokens only).

## Demo

- `demos/shortcuts.ts`; unit tests in headless Chromium: `shortcuts.test.ts`.

## Open questions for the maintainers

1. Should the `?` shortcut be a directive on `p-popover` (`pKeyOpen="?"`) rather than part of this component?
2. Should key names (`Mod`, `Shift`) be a shared helper with `p-menu`'s `shortcut` text?
