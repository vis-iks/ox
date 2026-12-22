# Feature request: Facets

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

A faceted filter, the column beside a product list or a search result: groups of values, each with
a count, ticked to narrow the list. Optimus has `Checkbox` and `Listbox` with `multiple` and a
filter, but nothing that groups several lists, folds them, counts, caps a long list with *Show
more* or keeps a ticked value in view when it is capped.

## Who needs it

The template's filter pages: the data-grid sets, the viewport filter on maps and the Widget Lab. Any
search or catalogue screen.

## API

`<p-facets>` here is `<ox-facets>` (class `OxFacets`, `optimus-ext/facets`).

| Input | Type | Default | What |
|---|---|---|---|
| `groups` | `{ key, label, values?: { value, label?, count }[], kind?, active?, heading? }[]` | `[]` | The facets, with counts from the page; one without `values` draws itself (`oxFacet`) |
| `selected` | `Record<string, string[]>` | `{}` | The ticked values per key (two-way, `selectedChange`) |
| `limit` | `number` | `5` | Values listed before *Show more* |
| `searchFrom` | `number` | `8` | A group with more values gets a search field |
| `clearLabel`, `searchLabel`, `noMatchLabel`, `showMoreLabel`, `showLessLabel` | `string` | translation | Replace a text; `{facet}`, `{count}` and `{total}` are filled in |
| `togglePosition` | `'start' \| 'end'` | `'start'` | Where the folding arrow is |

**Output:** `onClear(key)`, for a facet with its own body to reset its value.

**Bodies of your own:** `<ng-template oxFacet="price" let-facet>` draws the facet with that `kind`
(or `key`); the component keeps the heading, folding and *Clear*. Ready-made ones are separate
entries, so a page loads only what it uses: `histogram-slider` (a range) and `facets-switch`.

Also exported, pure: `facetValues(rows, value, label?)` (counts, most frequent first),
`matchesFacets(row, selection, value)` (OR within a facet, AND across), `toggleFacetValue`,
`facetSelectionSize`, `visibleFacetValues`.

**Pass-through sections:** `host`, `root`, `group`, `head`, `toggle`, `chevron`, `badge`, `clear`,
`search`, `list`, `item`, `checkbox`, `label`, `count`, `none`, `more`.
**Tokens:** `oxfacets.*` (`root`, `head`, `toggle`, `chevron`, `badge`, `item`, `label`, `count`).
**Translation (top level):** `oxFacetsClear`, `oxFacetsSearch` (`{facet}`), `oxFacetsNoMatch`,
`oxFacetsShowMore` (`{count}`), `oxFacetsShowLess`.

Built from `p-checkbox`, `p-iconfield`, `p-inputicon`, `pInputText` and `p-button`.

## Accessibility

- Each group is a `section` named by its heading; the heading is a button with `aria-expanded`.
- Each checkbox has a `label for` with the value; the count follows it.
- The search field is named *Search <facet>*.

## Demo

- The template's Widget Lab: `/widgets/components/facets`.
- 10 unit tests in headless Chromium: `facets.test.ts`.

## Open questions for the maintainers

1. Should the counts be recomputed by the component from the rows, or stay the page's job (a server
   gives them in a server-side list)?
2. Are the range and switch bodies siblings, as here, or built in?
