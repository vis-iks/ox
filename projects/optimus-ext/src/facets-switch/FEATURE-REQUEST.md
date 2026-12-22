# Feature request: a switch facet for Facets

Draft for an issue in `openng-org/optimus-ui`, with `../facets/FEATURE-REQUEST.md`. Checked against
Optimus UI 2.0.2.

## The gap

A yes/no facet ("In stock, 12") is a `ToggleSwitch`, a label and a count in one row, dimmed when it
would match nothing. `ToggleSwitch` has no label or count.

## Who needs it

The *In stock* and *On sale* filters of the template's shop pages, through `app-facet-panel`.

## API

`<ox-facets-switch>` (class `OxFacetsSwitch`, `optimus-ext/facets-switch`): an entry of its
own, so `ox-facets` does not bring `ToggleSwitch` along for pages without one.

| Input | Type | Default | What |
|---|---|---|---|
| `label` | `string` | required | Names the switch |
| `count` | `number \| null` | `null` | How many it would match |
| `checked` | `boolean` | `false` | Two-way |

**Pass-through sections:** `host`, `root`, `toggle`, `label`, `count`. **Tokens:** `oxfacetsswitch.*`.

## Accessibility

A `label for` the switch, so the text toggles it and names it; the count follows.

## Demo

The template's Widget Lab: `/widgets/components/facet-panel`. Unit test: `facets-switch.test.ts`.

## Open questions for the maintainers

1. Should this be a `label` and `count` on `ToggleSwitch` instead?
