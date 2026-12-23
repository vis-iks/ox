# Feature request: QueryInput

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`p-autocomplete` with `multiple` makes chips of whole values; it cannot make `status:open` from a field's
name and a value, suggest the field first and its values second, take a chip back for editing, or flag a
chip that names a field nobody knows. Every issue tracker, log viewer and admin table builds this field
(`autocomplete-token-field.md` in `src/additions/` has the analysis).

## Who needs it

The template's Tracker and Pulse logs, through `app-filter-chips`; any table with more filters than a
toolbar has room for.

## API

`<p-query-input>` here is `<ox-query-input>` (class `OxQueryInput`, `optimus-ext/query-input`); the
query model (`Query`, `parseQuery`, `formatQuery`, `filterRows`) is `optimus-ext/query`.

| Input | Type | Default | What |
|---|---|---|---|
| `query` | `Query` (two-way) | empty | The chips; a new object on every change |
| `fields` | `QueryField[]` | `[]` | What a query may name: for suggestions and to flag unknown fields |
| `placeholder` | `string \| null` | translation | Shown while empty |
| `ariaLabel` | `string \| null` | translation | The field's name |
| `texts` | `Partial<QueryInputTexts>` | `{}` | Words over the translation's |

**Method:** `focus()`. **Slots:** `oxQueryChip` (inside a chip's edit button; `$implicit` is the chip),
`oxQuerySuggestion` (inside an option; `$implicit` and `active`); both also inputs (`chipTemplate`, `suggestionTemplate`).
**Pure, exported:** `querySuggestions`, `queryChips`, `queryChipParts` (a chip's text as fields, operators and values), `lastWord`, `isBalanced`, `endsWithTerm`.
**Pass-through sections:** `host`, `root`, `box`, `icon`, `content`, `chips`, `chip`, `warning`, `chipText`, `remove`, `field`, `clear`, `list`, `option`, `optionLabel`, `optionDetail`.
**Tokens:** `oxqueryinput.*`: `root` (a form field), `icon`, `clear`, `button`, `chip`, `negated`, `unknown`, `list`, `option`, `detail`.
**Translation:** top level `oxQueryInputPlaceholder`, `oxQueryInputUnknown` (`{field}`); `aria.oxQueryInputLabel`, `oxQueryInputChips`, `oxQueryInputEdit` (`{filter}`), `oxQueryInputRemove` (`{filter}`), `oxQueryInputClear`, `oxQueryInputSuggestions`.

## Accessibility

- The field is a combobox with a listbox (`aria-expanded`, `aria-controls`, `aria-activedescendant`,
  `aria-autocomplete="list"`); focus stays in the field while the arrow keys walk the options.
- Every chip has two real buttons with names that include its text (*Edit filter status:open*, *Remove filter
  status:open*); the chips are a labelled list; Backspace in the empty field takes the last chip back.
- A chip naming an unknown field has a warning icon that is an image with a name, not only a tooltip and a colour.
- Escape closes the list, then empties the text; Tab takes the highlighted suggestion.

## Presets

Aura, Lara, Nora and Material, light and dark, through the tokens above (semantic tokens only).

## Demo

- `demos/query-input.ts`; unit tests in headless Chromium: `query-input.test.ts`.

## Open questions for the maintainers

1. Should it be a mode of `p-autocomplete` (`tokens` with a grammar) rather than its own component?
2. Should the query syntax be pluggable (a `parse` and `format` input) instead of fixed?
