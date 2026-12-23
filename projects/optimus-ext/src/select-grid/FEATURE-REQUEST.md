# Feature request: SelectGrid

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`DataView` lays items out as a grid or a list but has no selection: no click, Ctrl-click or Shift
range selection, no arrow keys across a two-dimensional grid, no Ctrl+A. A file browser, a photo
library or a template picker needs all of it, and each app writes the column maths (how many tiles
fit decides what Arrow Down means), the range logic and the roving tab stop again.

## Who needs it

The template's media grid (`app-media-grid`, used by the assets and gallery pages); any file,
photo or card picker.

## API

`<p-select-grid>` here is `<ox-select-grid>` (class `OxSelectGrid`,
`optimus-ext/select-grid`).

| Input | Type | Default | What |
|---|---|---|---|
| `items` | `{ id, label, title?, caption?, src?, data? }[]` | `[]` | `label` is the spoken name |
| `selectedIds` | `string[]` | `[]` | Two-way |
| `currentId` | `string \| null` | `null` | A ring around that thumbnail |
| `minTileWidth` | `number` | `144` | Px; the grid fits as many columns as it can |
| `gap` | `number` | `8` | Px |
| `ariaLabel` | `string \| null` | translation | The list's name |

**Output:** `onOpen` (Enter or a double click). **Method:** `focusTile(index)`.
**Templates:** `oxSelectGridThumb` (the thumbnail's content) and `oxSelectGridTile` (the whole tile),
with a `SelectGridTileView` (`item`, `index`, `selected`, `current`, `active`, `visible`); also as
the inputs `thumbTemplate` and `tileTemplate`. `visible` turns true when the tile comes near the
viewport, to draw what is costly only then.
**Pure, exported:** `gridColumns`, `moveInGrid`, `rangeBetween`, `toggleId`, `clickChange`,
`keyChange`.
**Pass-through sections:** `host`, `root`, `tile`, `thumb`, `image`, `meta`, `title`,
`caption`. **Tokens:** `oxselectgrid.*` (`root`, `tile`, `thumb`, `meta`, `title`, `caption`).
**Translation:** `aria.oxSelectGridLabel`.
Loading, error and empty states are the app's (`ox-empty-state`).

## Accessibility

- `role="listbox"` with `aria-multiselectable`, `option`s with `aria-selected` and the item's
  spoken name; one tab stop that arrows move (roving `tabindex`).
- Arrows, Home and End (Ctrl: the first and last), Space toggles (Shift: range), Ctrl or ⌘ with A
  selects all, Escape clears, Enter opens.
- A selected tile has `aria-selected`, and its picture draws in on the highlight colour, so the state
  shows in shape as well as colour. Without `prefers-reduced-motion` that is a short transition.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/media-grid`.
- Unit tests in headless Chromium: `select-grid.test.ts`.

## Open questions for the maintainers

1. A component of its own, or selection on `DataView`'s grid layout (`selectionMode`, `selection`)?
2. Should the column count come from the width as here (needed for Arrow Down), or from a CSS
   grid the component reads back?
