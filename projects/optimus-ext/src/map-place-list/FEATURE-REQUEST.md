# Feature request: MapPlaceList

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2. Belongs to `Map`.

## The gap

A map and a list of what it shows are one thing seen twice: hover a row and its marker lights,
select a marker and its row scrolls into view, pan and the list follows. Optimus has `Listbox` and
`DataView`, which know nothing of a map, of "only in view", of distance, or of rows that are links
*and* carry buttons of their own.

## Who needs it

Store locators, listings maps, "nearby" sheets, a trip's stops.

## API

`<p-map-place-list>` here is `<ox-map-place-list>` (class `OxMapPlaceList`,
`optimus-ext/map-place-list`).

| Input | Type | Default | What |
|---|---|---|---|
| `places` | `MapPlace[]` | `[]` | |
| `hoveredId`, `selectedId` | `string \| null` | `null` | Two-way |
| `onlyInView` | `boolean` | `false` | Two-way; the map's view, or `bounds` |
| `sort` | `'distance' \| 'name'` | `'distance'` | Two-way |
| `bounds`, `from` | `LngLatBox`, `LngLat` | the map's view and centre | |
| `loading` | `boolean` | `false` | A skeleton |
| `showControls`, `showViewSwitch`, `showSort` | `boolean` | `true` | |
| `map` | `MapController \| null` | the enclosing `ox-map` | |
| `rowTemplate`, `actionsTemplate` | `TemplateRef` | | The slots as inputs |

**Outputs:** `onSelect` (a row was activated).
**Templates:** `oxMapPlaceListRow` (the place, `index`, `selected`, `hovered`, `distance`,
`distanceWords`), `oxMapPlaceListActions` (the place, `selected`).
**Pure, exported:** `placeRows`, `moveIndex`; in `geo`: `placesInBox`, `sortPlaces`, `withDistance`.
**Pass-through sections:** `host`, `root`, `head`, `count`, `view`, `sort`, `body`, `list`, `item`,
`row`, `icon`, `text`, `title`, `subtitle`, `distance`, `actions`, `hidden`.
**Tokens:** `oxmapplacelist.*`: `root`, `head`, `row`, `icon`, `title`, `meta`.
**Translation:** `oxMapPlaceListCountOne|CountMany|CountView|OnlyInView|ByDistance|ByName|Empty|EmptyView|Loading`,
and `aria.oxMapPlaceListList|Sort|Away`.

## Accessibility

- A list of rows; each row's main part is a button (`aria-pressed`) or, with an `href`, a link
  (`aria-current`), so it can be opened in a new tab. Actions are their own tab stops, outside it.
- Up, Down, Home and End move between rows; focus also counts as hover, so the marker lights for
  a keyboard user too.
- The count is a polite status ("12 of 80 places in view"); a distance is read "350 m away".
- Selection is shown by a background and by `aria-pressed`/`aria-current`, not colour alone.
- Scrolling a selected row into view is instant under `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark, through semantic tokens only.

## Demo

- `demos/map-place-list.ts`; tests on a real map: `map-place-list.test.ts`.

## Open questions for the maintainers

1. Should the "only in view" and distance logic stay in the component, or be two pure helpers the page applies itself?
2. A row that is a link and a button: one `role="row"` pattern for it, or leave it to the template?
