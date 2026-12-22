# Addition: AutoComplete (multiple), a token field that edits its tokens

Status: write-up only. `app-filter-chips` stays in the app kit. Checked against Optimus UI 2.0.2
(`openng-optimus-ui-autocomplete.mjs`).

## What the molecule needs

`app-filter-chips` shows a query as removable chips (`status:open -label:wontfix "free text"`) and
one text field that turns what is typed into more of them. Field names and values are suggested while
typing; Enter or a space after a finished `field:value` makes a chip; a click on a chip, or Backspace
in the empty field, takes it back into the field to edit; a chip naming an unknown field shows a
warning icon; there is a clear-all button.

## What AutoComplete (multiple) has

`multiple` gives chips with a remove icon, `typeahead="false"` makes it a pure token input,
`addOnBlur`, `addOnTab` and `separator` decide when typed text becomes a chip, `unique` blocks
duplicates, the `selecteditem` template draws any chip, `removeicon` the remove button. Plain tags
and addresses need nothing more.

## What is missing

1. **Editing a token.** Backspace in the empty field removes the last chip; it does not put its text
   back into the input. A click on a chip does nothing but focus. For recipients and filters that
   is the main way to fix a typo.
2. **Commit through a parser.** Optimus adds the typed string as a value. Here a typed string is
   parsed (`parseQuery`) into one or more nodes, possibly an `OR` group, and a finished
   `field:value` followed by a space commits at once.
3. **Chip state.** An invalid or negated chip (a different class, an icon with a hint) and a
   "clear all" button inside the box.

Of these, 1 and 3 are general; 2 is the app's query language and stays in the app kit.

## Could it be built from outside?

A directive `p-autocomplete[oxEditableTokens]` could implement 1 by injecting `AutoComplete`, reading
its public `value` and `multiInputEl`, and on Backspace or a chip click removing the last value and
writing its label into the input. It was not built, because:

- it works on the component's internal fields (`multiInputEl`, `inputEL`, `onBackspaceKeyOnMultiple`),
  which are not API and change between minor versions; the keys would fight Optimus's own Backspace
  handler (which also fires on `keydown`);
- the molecule's value is a parsed `Query`, not an array of labels: the chips are derived from the
  model, so "edit" is remove-then-type, which the app already does through its own state;
- the plan's table says to merge with `recipient-field` first; that molecule is not in this batch,
  and the common part cannot be fixed without seeing both.

## Proposed option, if Optimus wants it

`editableChips` on `AutoComplete` (boolean, default `false`, `multiple` only): Backspace in the empty
input, and a click or Enter on a chip, remove it and put its label in the input with the caret at the
end; new output `onChipEdit` with the removed value. A chip `styleClass` per value (`chipStyleClass`
function input) for the invalid and negated looks. Strings: none new. Accessibility: each chip is
already an `option` with an `aria-label`; the click path must also be on Enter, and focus must go to
the input after the edit.
