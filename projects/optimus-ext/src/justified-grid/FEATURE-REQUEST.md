# Feature request: Justified grid

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus UI has `DataView` (cards in a grid of equal cells) and `VirtualScroller` (one dimension),
but nothing that lays a photo timeline out the way Google Photos or Immich do: rows filled to the
width at each picture's own aspect ratio, under month and day headings, with selection, for
thousands of items. Only the rows near the viewport are in the page.

## Who needs it

The Photos sample app of the template this extension kit belongs to: the library, its albums, the
trash and the date rail beside the grid, plus the Widget Lab stories (60, 90 and 5,000 items).

## API

`<p-justified-grid>` here is `<ox-justified-grid>` (class `OxJustifiedGrid`, `optimus-ext/justified-grid`).
The tile is drawn by an `<ng-template #tile let-item>` (context: `$implicit`, `index`, `selected`, `width`, `height`).

| Input | Type | Default | What |
|---|---|---|---|
| `items` | `{ id, width, height, at }[]` | `[]` | `width`/`height` give the ratio; `at` is epoch ms, for the grouping |
| `groupBy` | `'day' \| 'month' \| 'none'` | `'day'` | Headings |
| `rowHeight` | `number` | `220` | Target row height in px (55% on windows under 600px) |
| `gap` | `number` | `4` | px |
| `selectedIds` | `string[]` (model) | `[]` | Two-way |
| `selectable` | `boolean` | `true` | Checks and keyboard selection |
| `currentId` | `string \| null` | `null` | The item a viewer shows: ringed |
| `hrefFor` | `(item) => string \| null` | `null` | A tile is a real link |
| `labelFor` | `(item) => string` | the id | The tile's accessible name |
| `dragType` | `string \| null` | `null` | Tiles are draggable, carrying ids as JSON |
| `locale` | `string` | the browser's | Language of the headings' dates |
| `now` | `number` | `Date.now()` | For "Today" and "Yesterday" |
| `ariaLabel`, `emptyText` | `string \| null` | `null` | |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

| Output | What |
|---|---|
| `open` | The item to show (click, Enter) |

Public signals `months`, `scrollTop`, `viewportHeight`, `contentHeight`, and methods `scrollTo()`,
`reveal(id)`, `focusActive()`, so a date rail can follow and steer the grid. The layout is a pure
function (`justifiedLayout`) exported beside the component.

**Pass-through sections:** `host`, `root`, `content`, `header`, `headerLabel`, `headerCheck`, `tile`,
`picture`, `check`, `empty`.

**Classes:** `ox-justified-grid` (root), `-content`, `-header` with `-header-month` or `-header-day`,
`-header-label`, `-check`, `-check-group`, `-check-shown`, `-tile` with `-tile-selected` and
`-tile-current`, `-picture`, `-empty`.

**Tokens:** `oxjustifiedgrid.*`, in `../theme/justified-grid-tokens.ts` (with every extension component's, as Optimus keeps component tokens in its themes package): `tile.*` (border radius, background, ring,
veil, transition), `picture.selected.inset`, `check.*`, `selected.background`, `header.*`, `empty.*`.
They point at semantic and primitive tokens only.

## Accessibility

- The host is a `listbox` (`aria-multiselectable`); each tile is an `<a role="option">` with `aria-selected`,
  a roving `tabindex`, and a real `href` when `hrefFor` gives one.
- Keys: arrows (up and down by row), Home, End, Enter opens, Space toggles, Shift+Space the range, Ctrl/Cmd+A all, Escape clears.
- The mouse's check on a tile is `aria-hidden` (the keyboard selects with Space); a heading's check is a `checkbox` named
  by `oxJustifiedGridSelectGroup` (`translation.aria`, `{group}` filled in).
- "Today" and "Yesterday" are the top-level translation keys `oxJustifiedGridToday` and `oxJustifiedGridYesterday`.
  All three update when `setTranslation` is called.
- The pointer-only parts respect `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/justified-grid`.
- Unit tests in headless Chromium: `justified-grid.test.ts` (layout, semantics, keyboard, selection, `pt`, strings).

## Open questions for the maintainers

1. Are new display components welcome, and should this be an issue first, a discussion or an RFC?
2. Should it use `VirtualScroller` internally? Rows here have varying heights and absolute positions
   computed up front, which the scroller does not do.
3. The strings: the `Translation` type has no catch-all key, so they are read with a cast. Should they join `Aria`
   and the top-level keys?
