# Feature request: CommandPalette

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`p-dialog` plus `p-autocomplete` comes close to a Ctrl+K palette but has no listbox of grouped, keyboard-walked
results with headings, real links, recent items, batches or a server-backed mode; each app builds it again.

## Who needs it

The template's shell (Ctrl/⌘ K and Ctrl/⌘ Shift F), through `app-command-palette`; any app with more places
than a menu has room for.

## API

`<p-command-palette>` here is `<ox-command-palette>` (class `OxCommandPalette`, `optimus-ext/command-palette`).

| Input | Type | Default | What |
|---|---|---|---|
| `groups` | `PaletteGroup[]` | `[]` | `{ id, label, items }`; an item is `{ id, label, detail?, icon?, keywords?, shortcut?, href?, tag? }` |
| `recent` | `PaletteItem[]` | `[]` | Offered under their own heading while nothing is typed |
| `filter` | `boolean` | `true` | Match and rank here; off when you answer `onSearch` yourself |
| `query` | `string` (two-way) | `''` | The typed text |
| `loading` | `boolean` | `false` | A line says it is searching; the list is `aria-busy` |
| `total` / `showCount` | `number \| null` / `boolean` | `null` / `false` | A server's count, and the line that shows it |
| `batch` | `number \| null` | `null` | Results per batch, with a *Show more* button |
| `inline` | `boolean` | `false` | Just the panel, no dialog |
| `visible` | `boolean` (two-way) | `false` | The dialog is open |
| `closeOnPick`, `autofocus`, `highlight`, `debounceMs`, `placeholder`, `texts` | | | |

**Outputs:** `onSearch` (the typed text, also once at the start), `onPick` (`{ item, newTab, originalEvent }`), `onClose`, `onMore` (the number now shown).
**Slots:** `oxCommandPaletteItem` (`$implicit`, `active`, `parts`, `query`), `oxCommandPaletteEmpty` (`$implicit` is the text), `oxCommandPaletteFooter`; also inputs (`itemTemplate`, `emptyTemplate`, `footerTemplate`).
**Pure, exported:** `filterGroups`, `scoreItem`, `paletteSections`, `highlightParts`, `paletteKeyTarget`, `queryWords`, `countItems`.
**Pass-through sections:** `host`, `root`, `mask`, `panel`, `search`, `searchIcon`, `input`, `esc`, `summary`, `list`, `group`, `heading`, `option`, `icon`, `label`, `match`, `detail`, `tag`, `shortcut`, `empty`, `loading`, `more`, `footer`.
**Tokens:** `oxcommandpalette.*`.
**Translation:** top level `oxCommandPalettePlaceholder`, `Empty` (`{query}`), `Loading`, `Count` (`{count}`), `More`, `Recent`, `Keys`, `Esc`; `aria.oxCommandPaletteLabel`, `aria.oxCommandPaletteList`.

## Accessibility

- Combobox pattern: the field is `role="combobox"` with `aria-controls` and `aria-activedescendant`; focus stays in the field while arrows, Home and End walk the options (wrapping), Enter picks.
- The dialog is `role="dialog"` with `aria-modal`, traps focus, closes on Escape and the backdrop, and returns focus to where it was.
- Items with an `href` are real `<a>` links, so middle-click and Ctrl/⌘-click work; Ctrl/⌘ Enter opens a new tab and leaves the palette open.
- Groups are `role="group"` labelled by their heading; the result count and the loading line are `role="status"`.
- The match highlight is a `<mark>` with a colour and weight, not colour alone.

## Presets

Aura, Lara, Nora and Material, light and dark, through the tokens above (semantic tokens only).

## Demo

- `demos/command-palette.ts`; unit tests in headless Chromium: `command-palette.test.ts`.

## Open questions for the maintainers

1. Should the dialog be `p-dialog` with a headless template rather than its own fixed layer?
2. Should the ranking (`scoreItem`) be replaceable by an input?
