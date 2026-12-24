# Feature request: MapShell

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has `Splitter`, `Drawer` and `Dock`, but not the layout every map app ends up with: a
narrow icon rail, a side panel that folds away, the map filling the rest, an inspector on its right,
a line of status along the bottom and, on a phone, the side panel as a draggable bottom sheet. The
parts that make it work are fiddly and the same each time: `[` to fold, Escape that closes the
panel focus is in, focus that goes to a panel just opened and back to what opened it, the room
what floats over the map leaves free (so "fit to this route" does not end up under the search
card), the sheet's height so the controls above it sit higher.

## Who needs it

Any app whose main page is a map or a canvas with panels around it: places, deliveries, sensors,
floor plans. The template's map page is built from it (with `ox-map` and the map parts).

## API

`<p-map-shell>` here is `<ox-map-shell>` (class `OxMapShell`, `optimus-ext/map-shell`).
It is layout and behaviour only: no map library, no router, no store.

| Input | Type | Default | What |
|---|---|---|---|
| `items` | `{ id, label, icon, badge?, disabled?, foot?, panel? }[]` | `[]` | The rail's icons; `foot` puts one at the bottom, `panel: false` makes it a command |
| `panel` | `string \| null` | `null` | Two-way: the open rail panel |
| `railLabels` | `boolean` | `false` | Each item's label under its icon, not on a phone |
| `folded` | `boolean` | `false` | Two-way: the side panel is folded (a phone's sheet rests at its title) |
| `sheet` | `'half' \| 'full'` | `'half'` | Two-way: how far up a phone's unfolded sheet reaches |
| `inspectorOpen` | `boolean` | `false` | Two-way: the inspector on the right |
| `sidebar` | `boolean` | `true` | Whether there is a side panel |
| `sidebarTitle`, `inspectorTitle` | `string` | label of the open item, `''` | Already translated |
| `sidebarClosable` | `boolean` | `false` | The side panel shows a detail with Close, which Escape closes |
| `sidebarView` | `string \| null` | `null` | What it shows when that is not the open panel; focus returns by it |
| `phone`, `phoneQuery` | `boolean \| null`, `string` | `null`, `(max-width: 47.99rem)` | Phone layout; the screen decides unless set |

**Outputs:** `onItemPress`, `onSidebarClose`, `onInspectorClose`, `onSheetHeight` (px, `0` without a
sheet; also the CSS variable `--ox-shell-bottom`).
**Content:** `oxShellSidebar`, `oxShellInspector`, `oxShellTop` (floats at the top of the map) and
`oxShellStatus` as attributes on the projected element; everything else is the map.
**Templates:** `oxShellRailItem` (what is in a rail button), also as `railItemTemplate`; `oxShellSidebarHead` (the side
panel's head in place of its title, such as a search box), also as `sidebarHeadTemplate`.
**Directive:** `oxMapCover="top|right|bottom|left"` marks what floats over the map. `coverInset(margin)`
(or `mapCoverInset(map, scope, margin)`) gives the inset those elements leave free, to frame a camera clear of them.
**Methods:** `open(id)`, `coverInset()`, `returnFocus()` (before a Back button of your own puts a detail away). **Signal:** `isPhone`.
**Pure, exported:** `railPress`, `shellKey`, `isTyping`, `inMenu`, `hasBadge`, `mapCoverInset`; `ShellFocus`.
**Pass-through sections:** `host`, `root`, `body`, `rail`, `railGroup`, `railItem`, `badge`, `map`, `top`, `edge`, `status`.
**Tokens:** `oxmapshell.*`: `root`, `rail`, `sidebar` (its width), `badge`, `top`, `edge` (and the `duration` of the folding), `status`. The panels are
`ox-side-sheet` (`oxsidesheet.*`, its own feature request).
**Translation:** `aria.oxMapShellRail|Fold|Unfold`.

## Accessibility

- The rail is a `nav` with a name; an item is a button with its label as name and tooltip, and
  `aria-pressed` for the open panel.
- `[` folds the side panel, Escape leaves the panel focus is in (typing, modifiers, open menus and
  dialogs are left alone). A panel opened later takes focus on its title; closing it returns focus
  to what opened it.
- The fold handle on the map's edge is a button with `aria-expanded`; the panel slides, and does not with
  `prefers-reduced-motion`.
- The side panel and the inspector are named regions.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- `demos/map-shell.ts` ("A map app" puts `ox-map`, `ox-map-geojson` and `ox-map-measure` in it);
  unit tests in headless Chromium: `map-shell.test.ts`.

## Open questions for the maintainers

1. Is this a component, or a layout recipe plus the `SideSheet` feature request on its own?
2. Should the inset of what covers the map live with a map component (`Map`), as here it does in `geo`?
