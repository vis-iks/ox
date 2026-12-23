# Feature request: IconPicker

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Records that carry an icon (a place, a link, a folder, a calendar) need a way to choose it. Optimus
has `p-select` and `p-listbox`, but a thousand icons are not a list: they need a grid, a search
that ranks, paging as you scroll, a keyboard that walks the grid, and a way to load the names
only when the picker opens. And Optimus has no icon font to depend on, so the picker must draw
whatever icons the app has.

## Who needs it

The template's map layers and places, link boards, calendars and canvas objects (Material and game icons).

## API

`<p-icon-picker>` here is `<ox-icon-picker>` (class `OxIconPicker`, `optimus-ext/icon-picker`).
A form control like every Optimus input (`ngModel`, `formControl`, `disabled`, `invalid`, `required`, `name`).
The value is the icon's stored form (`rocket_launch`, `game:crossed-swords`) or `null`.

| Input | Type | Default | What |
|---|---|---|---|
| `sets` | `IconSet[]` | required | The sets offered; the first opens by default; a switch shows for two or more |
| `inputId` | `string \| null` | `null` | Names the field's button; the host keeps no `id` |
| `compact` | `boolean` | `false` | Just the icon in a square, for beside a title |
| `placeholder` | `string \| null` | `null` | A stored value shown faded while empty (what the record falls back to) |
| `iconTemplate` | `TemplateRef` | `null` | `oxIconPickerIcon` as an input |

An `IconSet` is `{ id, label, loadNames, prefix?, suggestions?, search?, tileSize? }`: `loadNames` is
called when the set is first shown; `prefix` is what is stored before a name (a value belongs to
the set with the longest prefix it starts with); `suggestions` come first, under a heading of their own; `search` ranks a
query (`searchIcons` by default; a set with keywords brings its own).

| Output | Payload | When |
|---|---|---|
| `onChange` | `{ originalEvent, value }` | An icon was picked or removed |
| `onShow`, `onHide` | | The grid opened or closed |

**Slot:** `ng-template[oxIconPickerIcon]` (context `$implicit` name, `value`, `set`, `size`): draws an icon.
Without it a tile shows the name as text.
**Pure, exported:** `searchIcons`, `browseIcons`, `iconGridTarget`, `iconPickerValue`, `parseIconPickerValue`.

**Pass-through sections:** `host`, `root`, `field`, `trigger`, `preview`, `name`, `clear`, `chevron`, `panel`, `sets`, `search`, `hint`, `scroll`, `group`, `groupLabel`, `grid`, `tile`, `footer`, `footerName`, `remove`.

**Classes:** `ox-icon-picker` (plus `-compact`, `-invalid`), `-field`, `-trigger`, `-preview`, `-name`,
`-chevron`, `-clear`, `-panel`, `-sets`, `-search`, `-hint`, `-scroll`, `-group`, `-group-label`, `-grid`, `-tile` (plus `-tile-selected`, `-tile-active`), `-footer`, `-remove`.

**Tokens:** `oxiconpicker.*`, from semantic tokens only: `root.maxWidth`, `field.*` (the form-field tokens),
`button.focusRing.*`, `panel.width|gap`, `grid.gap|maxHeight`, `group.*`, `tile.*` (the states of a list's option), `text.*`.

**Texts**, keys of Optimus's `translation`: `oxIconPickerChoose`, `oxIconPickerClear`,
`oxIconPickerSearchPlaceholder`, `oxIconPickerSuggested`, `oxIconPickerAll`, `oxIconPickerLoading`,
`oxIconPickerNoResults` (`{query}`), `oxIconPickerResults` (`{total}`), `oxIconPickerBrowse` (`{total}`);
under `aria`: `oxIconPickerChange`, `oxIconPickerSearch`, `oxIconPickerSet`.

## Accessibility

- The field is a button with `aria-haspopup="dialog"` and `aria-expanded`, named "Choose icon" or "Change".
- Focus moves to the search box on open; the grid is a `listbox` of `option`s (each named by its icon) and the search box points at the highlighted one with `aria-activedescendant`.
- The arrow keys move one tile or one row (eight tiles), Enter picks, Escape closes and focus returns to the field.
- How many icons match is spoken by a polite live region; that none do is shown as well.
- The set switch is a named group; the highlighted icon's name is also written under the grid.

## Demo

- The template's Widget Lab: `/widgets/components/icon-picker`.
- Unit tests in headless Chromium: `icon-picker.test.ts` (model, paging, search, keyboard, sets, forms).

## Open questions for the maintainers

1. Should Optimus ship an icon font's name list (PrimeIcons) as a default set, so the slot is optional?
2. A virtual scroller for the grid instead of paging by 96?
