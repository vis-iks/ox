# Feature request: MapFilter

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2. Belongs to `Map`.

## The gap

A map's filter is three things that depend on the view: category chips that say how many each holds
*where you are looking*, the line "Showing 12 of 80 in view · 2 filters" with a way to clear, and a
facet panel. `SelectButton` and `Chip` do not scroll sideways, count or toggle several at once, and
nothing in Optimus knows what is in view.

## Who needs it

A store locator, a listings map, any map with more places than fit on screen.

## API

`<p-map-filter>` here is `<ox-map-filter>` (class `OxMapFilter`, `optimus-ext/map-filter`).
The facet panel is `ox-facets` (`optimus-ext/facets`), used, not copied.

| Input | Type | Default | What |
|---|---|---|---|
| `places` | `MapPlace[]` | `[]` | What to count and filter; `category` is the chip it belongs to |
| `categories` | `{ id, label, icon?, color?, count? }[]` | the places' | The chips |
| `selected` | `string[]` | `[]` | Two-way; none shows everything |
| `facets` | `{ key, label, value(place), valueLabel? }[]` | `[]` | The panel's facets; none, no Filters button |
| `facetSelection` | `FacetSelection` | `{}` | Two-way |
| `panelOpen` | `boolean` | `false` | Two-way |
| `bounds` | `LngLatBox \| null` | the map's view | |
| `shownCount`, `totalCount` | `number \| null` | counted | When a server counts |
| `extraFilters` | `number` | `0` | Filters you apply beside these |
| `sortByCount`, `showChips`, `showSummary` | `boolean` | `true` | |
| `map` | `MapController \| null` | the enclosing `ox-map` | |
| `chipTemplate`, `panelTemplate` | `TemplateRef` | | The slots as inputs |

**Outputs:** `onFilter` (the places in view that pass, with counts), `onClear`.
**Templates:** `oxMapFilterChip` (the chip with `inView`, and `words`), `oxMapFilterPanel` (the facet
groups, the selection, `select()`, `clear()`).
**Pure, exported:** `inView(places, box, state)`, `facetGroups`, `categoriesOf`, `orderChips`, `filterCount`.
**Pass-through sections:** `host`, `root`, `chips`, `chip`, `icon`, `label`, `count`, `bar`, `pill`,
`summary`, `toggle`, `clear`, `panel`, `hidden`.
**Tokens:** `oxmapfilter.*`: `root`, `chips`, `chip`, `count`, `pill`, `panel`.
**Translation:** `oxMapFilterSummary|One|Many|Clear|Filters`, and `aria.oxMapFilterLabel|Chip|ClearAll`.

## Accessibility

- The chips are toggle buttons (`aria-pressed`) in a named group; each says "Cafés, 12 in view".
  Arrow keys, Home and End move between them, a focused chip is scrolled into view.
- The chips wrap, so all of them are in sight; only in a corner of the map are they one row that scrolls sideways.
- The pill is a polite status: a change of the view or a filter is read.
- A chip with nothing in view is dashed and quiet but still a toggle: state is not colour alone.
- The Filters button says whether the panel is open (`aria-expanded`, `aria-controls`).

## Presets

Aura, Lara, Nora and Material, light and dark, through semantic tokens only.

## Demo

- `demos/map-filter.ts`; tests on a real map: `map-filter.test.ts`.

## Open questions for the maintainers

1. Should the counting (`inView`) live with the component, or is it the page's to supply (`shownCount`, `totalCount`)?
2. Chips that scroll sideways: a mode of `SelectButton` with `multiple`, or a component of its own?
