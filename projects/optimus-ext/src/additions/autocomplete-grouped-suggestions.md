# Addition: AutoComplete, grouped two-line suggestions

Status: write-up only. Optimus already does it; `app-geocoder-search` stays as it is for now. Checked
against Optimus UI 2.0.2 (`openng-optimus-ui-autocomplete.mjs`, selector `p-autocomplete`).

## What the molecule needs

`app-geocoder-search` is a search field whose suggestions open under it: grouped under headings
("Places", "Addresses"), two lines each (name, detail) with an icon, a "searching" and a "no
results" row, arrow keys, Enter to pick, Escape to close. The page answers the typed text (after a
pause) with a list; a pick is an output. It also clears the box after a pick (`clearOnPick`), starts
from a text carried in the URL (`initial`), and Enter picks the first result when none is highlighted.

## What AutoComplete has

| Need | Optimus |
|---|---|
| Groups with a heading | `group` input, `group` template (the option groups are `{label, items}`) |
| Two-line rows with an icon | `item` template (any markup) |
| Search after a pause, a minimum length | `delay`, `minQueryLength`, `(completeMethod)` with `event.query` |
| "Searching" and "no results" | `loading` state with `loader` template; `emptyMessage` and `empty` template |
| Overlay on `<body>` | `appendTo="body"` |
| Keys, `aria-activedescendant`, listbox roles | built in |
| First result highlighted, so Enter picks it | `autoHighlight` |
| Clear after a pick | `(onSelect)` and the page sets the model back to `null` |
| Text to start from | the model |
| Escape closes | built in |

So grouping and item templates cover the "grouped two-line suggestions" gap the plan guessed at:
there is nothing to build on the extension side, and no feature request.

## What would be left in a wrapper

Mapping `GeocoderResult[]` with `group` to `SelectItemGroup[]`, the icon and the two lines in the
`item` template, the debounce, and the translated "searching" and "no results". All of it is app
words, so it belongs in the app kit.

## Why the wrapper is not switched yet

- `app-geocoder-search` is `app-search-field` plus an overlay, with the results coming in as an
  input; `p-autocomplete` is a form control that wants a model and calls `completeMethod`. Moving
  over changes the wrapper's inputs and outputs (`query`, `picked`, `results`, `loading`), and the
  page's two uses, in a part of the app (the map) that cannot be tried here.
- The app kit may not import `@openng/optimus-ui` outside `ui`; `AutoComplete` has no list for the
  map entry (the `OX_*_IMPORTS` pattern needs an extension entry, and this addition has none). The
  switch belongs in `ui/` as an `app-autocomplete` wrapper that the geocoder then uses (R-wrappers).

When someone does it: build `app-autocomplete` in `ui/` with `group`, `item` and `loading`, then make
`app-geocoder-search` a thin layer of it.
