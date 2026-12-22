# Feature request: SelectButton, collapses into a select

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`SelectButton` is a row of buttons whose width is the sum of its labels. In a toolbar, a table
header or a phone it does not fit, and the options are cut off or push the layout out. The usual
answer is to show a `Select` with the same options and value in that case. Every app writes this
swap itself, with a media query that guesses the room, and keeps two controls in step by hand.

## Who needs it

The sample apps of the template that this extension kit belongs to use it on 132 files through
`app-segmented`: range and mode switches in top bars and toolbars (Pulse, Dispatch's activity and
board), which fall back to a dropdown below 56rem.

## API

An option on `SelectButton`, shown here as a directive, `p-selectbutton[oxCollapsible]` (class
`OxCollapsibleSelectButton`, `optimus-ext/collapsible-selectbutton`). As an option, Optimus
would add a `collapsible` input and an `onCollapse` output to `SelectButton`.

| Input / output | Type | Default | What |
|---|---|---|---|
| `oxCollapsible` | `'auto' \| 'always' \| 'never'` | `'auto'` (a bare attribute) | `auto` shows the select when the buttons do not fit; `always` and `never` force it |
| `onCollapse` | `boolean` | | Emits `true` when the select takes over, `false` when the buttons come back |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

The SelectButton stays the only API. Its `options`, `optionLabel`, `optionValue`, `optionDisabled`,
`dataKey`, `size`, `ariaLabelledBy` and `disabled` are copied to the select; a pick in the select
writes the value and emits `onChange` the same way a click on a button does, so `ngModel`, reactive
forms and `(onChange)` need no change. With `multiple` it never collapses.

**Fit.** The room is the width of the nearest block-level ancestor less the other children in its
row (an inline or `display: contents` wrapper, such as a component's host, is looked through),
measured with `ResizeObserver` on the buttons, the container and its children. The buttons'
natural width is measured while they show and kept while they are hidden.

**Classes:** `ox-collapsible-selectbutton` on the buttons, `-collapsed` when they are hidden, and
`ox-collapsible-selectbutton-select` on the select.

**Tokens:** `oxcollapsibleselectbutton.*`, in `../theme/collapsible-selectbutton-tokens.ts`:
`select.extra.width`, `select.label.padding`, `select.dropdown.width`. The select is as wide as the longest
label (`ch`) plus `extra.width`, so it does not change width between choices. Colours are the select's own.

## Why this is a directive, and where it is not enough

It can be done from outside with public API only: the `SelectButton` instance, `ViewContainerRef`
and the `Select` component. It is still a workaround, and inside `SelectButton` it would be simpler and better:
- The directive creates a second component and keeps the two in step. It copies `value` (a plain
  field) in `ngDoCheck`, and `options` too. Inside, there would be one template with an `@if`
  and one value.
- It hides the buttons with `display: none` and keeps them in the DOM to measure them again. Inside, the
  component would own a wrapper element with `container-type: inline-size`, which asks the browser
  how much room there is and needs no sibling arithmetic. That fixes the weak point of the directive:
  a sibling that grows to fill the row (`flex: 1`) counts at the width it has now, so such a row
  needs a container of its own.
- A custom `item` template (icons) is not carried to the select, which shows the label only. Inside,
  the select could take the same `item` template.
- `aria-label` is read from the host element when the select is created.

## Accessibility

- Both controls carry the same name: `aria-label` and `ariaLabelledBy` of the SelectButton.
- The buttons are `display: none` while collapsed, so only one control is in the tab order and the
  accessibility tree. Focus inside the buttons is lost when they are swapped out; moving it to the select
  when the swap was caused by a focused control is a question for the maintainers.
- The select's keyboard and screen-reader behaviour are Select's own.
- There is no animation, so `prefers-reduced-motion` has nothing to reduce.

## Presets

Aura, Lara, Nora and Material, light and dark; the tokens are sizes only. In the template it also
runs under its own presets, Wes and Compact.

## Demo

- The template's Widget Lab: the segmented story (page `docs/components/segmented.md`).
- 6 unit tests in headless Chromium: `collapsible-selectbutton.test.ts`.

## Open questions for the maintainers

1. An option on `SelectButton` (`collapsible`), or a separate component that holds both?
2. `ResizeObserver` and container query on the component's own wrapper, or leave the choice to a
   breakpoint the app passes in (`collapseBelow`)?
3. Should the select get the same `item` template as the buttons?
