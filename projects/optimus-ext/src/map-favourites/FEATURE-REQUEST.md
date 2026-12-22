# Feature request: MapFavourites

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2. Belongs to `Map`.

## The gap

"Save this place" is on every map, and it is more than a star: which list, a list's colour and icon,
rename, order, remove with a way back, and saved views (a camera with a name). Optimus has the
parts (`Button`, `Popover`, `SelectButton`) and none of the behaviour; each app writes it again.

## Who needs it

Trip planners, store locators with a wish list, any map people come back to.

## API

`<p-map-favourites>` and `<p-map-favourite-button>` here are `<ox-map-favourites>` and
`<ox-map-favourite-button>` (`optimus-ext/map-favourites`). Neither stores anything: data
goes in, changes come out.

**`ox-map-favourites`**

| Input | Type | Default | What |
|---|---|---|---|
| `items` | `(MapPlace & { lists: string[] })[]` | `[]` | Saved places |
| `lists` | `{ id, name, color?, icon? }[]` | `[]` | In order |
| `views` | `{ id, name, camera }[]` | `[]` | Saved views |
| `tab`, `activeList` | `'places' \| 'lists' \| 'views'`, `string \| null` | | Two-way |
| `colors`, `icons` | `string[]` | six each | What a list can take |
| `undoMs` | `number` | `8000` | The undo bar's time |
| `flyOnSelect`, `selectZoom`, `map` | | | A pick moves the map it sits in |
| `rowTemplate` | `TemplateRef` | | `oxMapFavouritesRow` as an input |

**Outputs:** `onSelect`, `onRemove` and `onUndo` (a `FavouriteChange`: kind, id, name),
`onListCreate`, `onListChange` (a `FavouriteListDraft`), `onListMove` (a `ReorderMove`, applied with
`applyReorder`), `onViewSave` (a name and the map's camera), `onViewSelect`, `onViewRename`.

**`ox-map-favourite-button`**: `place`, `lists`, `savedIn`, `size`, `disabled`; output `onToggle`
(`{ place, listId, saved }`). One list or none: a press toggles. Several: a menu of checkboxes.

**Templates:** `oxMapFavouritesRow` (the item and the lists).
**Pure, exported:** `placesInList`, `listCounts`, `savedIn`, `nextListLook`, `viewSummary`, `readFavouriteTexts`.
**Pass-through sections:** `ox-map-favourites`: `host`, `root`, `tabs`, `filters`, `filter`, `body`,
`list`, `item`, `row`, `icon`, `text`, `title`, `meta`, `tools`, `handle`, `edit`, `looks`, `swatch`,
`dot`, `buttons`, `add`, `undo`, `empty`, `hidden`; the button: `host`, `root`, `menu`, `choice`, `icon`.
**Tokens:** `oxmapfavourites.*`: `root`, `row`, `chip`, `icon`, `meta`, `star`, `undo`.
**Translation:** `oxMapFavourites…` (see the docs), visible ones top-level, spoken ones under `aria`.

## Accessibility

- The star is a toggle button (`aria-pressed`) whose name says what a press does ("Save Café",
  "Remove Café from favourites"); the list menu is checkbox items.
- A removal is a polite status with an Undo button; it stays for `undoMs`.
- Lists reorder by drag and by Alt+Arrow, announced (`oxReorderList`); every icon-only button is named.
- Colour and icon choices are toggle buttons in named groups; a list's colour is never the only sign.
- A saved place with an `href` is a real link.

## Presets

Aura, Lara, Nora and Material, light and dark, through semantic tokens only; list colours are
Optimus's palette variables.

## Demo

- `demos/map-favourites.ts`; tests on a real map: `map-favourites.test.ts`.

## Open questions for the maintainers

1. Should the star and the panel be two components, as here, or one with a `button` mode?
2. Is the undo bar the panel's job, or should every removal go through a shared "undo" service?
