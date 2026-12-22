# Feature request: MapSearch

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2. Belongs to `Map`.

## The gap

`AutoComplete` completes a text from a list of strings. A place search needs more: suggestions in
groups (recent, places, addresses) with two lines and an icon each, the match in bold, how far
each is from the map, a loading and an empty state in words, and a box that is a combobox for the
keyboard and a screen reader. Built on `AutoComplete` each of those is a template and a workaround.

## Who needs it

Every map with a search: a place finder, a store locator, an address field for a delivery.

## API

`<p-map-search>` here is `<ox-map-search>` (class `OxMapSearch`, `optimus-ext/map-search`).
It lists places and fetches nothing: it reports the text, you answer.

| Input | Type | Default | What |
|---|---|---|---|
| `results` | `MapPlace[]` | `[]` | Best first; those with the same `category` in a row are listed under it |
| `recent` | `MapPlace[]` | `[]` | Offered while the box holds fewer than `minLength` characters |
| `loading` | `boolean` | `false` | A spinner, and "Searching…" while there is nothing to list |
| `value` | `string` | `''` | The text, two-way |
| `placeholder`, `ariaLabel` | `string \| null` | translation | |
| `debounceMs` | `number` | `250` | Pause before `onSearch` |
| `minLength` | `number` | `2` | |
| `showDistance`, `from` | `boolean`, `LngLat \| null` | `true`, the map's centre | |
| `flyOnSelect`, `selectZoom` | `boolean`, `number` | `true`, `16` | On a map, a pick moves it |
| `clearOnSelect` | `boolean` | `false` | |
| `map` | `MapController \| null` | the enclosing `ox-map` | |
| `rowTemplate` | `TemplateRef` | | `oxMapSearchRow` as an input |

**Outputs:** `onSearch` (text, after the pause or on Enter), `onSelect` (the place), `onClear`.
**Templates:** `oxMapSearchRow`, with the place and `parts` (the title cut into match and rest),
`query`, `distance`, `distanceWords`, `active`, `recent`.
**Pure, exported:** `searchSections`, `flatPlaces`, `stepActive`; in `geo`: `MapPlace`, `highlightParts`.
**Pass-through sections:** `host`, `root`, `field`, `glyph`, `input`, `spinner`, `clear`, `panel`,
`list`, `group`, `option`, `link`, `icon`, `text`, `title`, `match`, `subtitle`, `distance`,
`status`, `hidden`.
**Tokens:** `oxmapsearch.*`: `root`, `field`, `panel`, `option`, `icon`, `title`, `meta`, `group`.
**Translation:** `oxMapSearchPlaceholder|Recent|Searching|Empty`, and `aria.oxMapSearchLabel|Clear|List|Away|Count`.

## Accessibility

- The input is `role="combobox"` with `aria-expanded`, `aria-controls` and `aria-activedescendant`;
  the list is a `listbox` of `option`s; the headings are presentational.
- Arrow keys move, Enter picks the chosen or the first, Escape closes and then clears. Focus stays
  in the box; a click on a row does not take it.
- A polite status line says how many suggestions there are, "Searching…" or "No results for …".
- A distance is read as "350 m away"; the match is a `mark`, not colour alone.
- A place with an `href` is a real link: a modified click opens it in a new tab.
- The spinner stands still with `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark, through semantic tokens only.

## Demo

- `demos/map-search.ts`; tests on a real map: `map-search.test.ts`.

## Open questions for the maintainers

1. A component of its own, or a mode of `AutoComplete` that takes grouped, two-line options?
2. Should the list be an overlay on `<body>`, as `AutoComplete`'s is? Here it is under the box, so a map's corner can hold it.
