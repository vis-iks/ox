# Feature request: Counter popover

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Choosing several small quantities at once ("2 adults, 1 child, 1 room"; seats by type; a cart's
quantities) is a button that says the result and opens a panel of labelled counters. Optimus has the
parts (`p-popover`, `p-button`, and `p-inputnumber` with spinner buttons) but not the whole: the
spinner buttons of `p-inputnumber` are `aria-hidden` and have no names, so a counter made of them
cannot be used with a screen reader, and there is no way to say that one counter depends on another
(never more rooms than adults).

## API

`<p-counter-popover>` here is `<ox-counter-popover>` (class `OxCounterPopover`, `optimus-ext/counter-popover`).

| Input | Type | Default | What |
|---|---|---|---|
| `counters` | `{ key, label, min?, max? }[]` | `[]` | The counters in order; build `max` from the other values for a dependency |
| `values` | `Record<string, number>` | `{}` | Value by key |
| `summary` | `string` | `''` | The button's text; the caller pluralises |
| `label` | `string` | `''` | The popover's name and start of the button's spoken name |
| `icon` | `string` | none | Icon class of the button |
| `rule` | `(values, changed) => values` | none | Keeps a dependency after a step |
| `doneLabel` | `string` | translation | Close button's word |
| Output `onChange` | `Record<string, number>` | | The values after a step |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

`hide()` closes the popover. **Pass-through sections:** `host`, `root`, `trigger`, `panel`, `row`, `label`, `step`, `value`, `done`.

**Tokens:** `oxcounterpopover.*` in `../theme/counter-popover-tokens.ts`: `panel.minWidth`, `panel.gap`, `row.gap`, `value.minWidth`, `value.fontWeight`.

## Accessibility

- Each step button is named ("Fewer Adults", "More Adults"), `aria-label` from `translation.aria`: `oxCounterPopoverFewer`, `oxCounterPopoverMore` (`{name}` is the counter's label). The close word is the top-level `oxCounterPopoverDone`.
- The value is an `<output>` labelled by the counter's label; a step at its limit is disabled.
- The popover is Optimus's: Escape and an outside click close it.

## Demo

The template's Widget Lab (`guest-picker`), and tests in headless Chromium: `counter-popover.test.ts`.

## Open questions for the maintainers

1. Should `p-inputnumber`'s spinner buttons get names (`incrementButtonAriaLabel`) instead, with this built on it?
2. A `rule` function, or `max` as a function of the values?
