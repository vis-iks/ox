# Feature request: Swatches

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

ColorPicker picks any colour. Most apps instead offer a fixed set: a label's colour, a calendar's,
a map layer's, a tag's. Today each draws its own row of round buttons, usually without radio
semantics or arrow keys. SelectButton could hold the set, but it shows text, not colour discs.

## Who needs it

The template's sample apps use it in 9 places:
- Atlas: a place's colour, a sketch's colour, bulk recolouring;
- Photos: tag colours;
- Canvas: the inspector's fill and stroke, with a ColorPicker projected at the end for a custom colour.

## API

`<p-swatches>` here is `<ox-swatches>` (class `OxSwatches`, `optimus-ext/swatches`). A form
control like every Optimus input: `ngModel`, `formControl`, `disabled`, `invalid`, `required` and
`name` come from `BaseEditableHolder`.

| Input | Type | Default | What |
|---|---|---|---|
| `options` | `{ value, color, label }[]` | required | The colours; `label` is the accessible name and tooltip |
| `size` | `'small'` | | 1rem discs for a dense row |
| `ariaLabel`, `ariaLabelledBy` | `string` | | The group's name |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

| Output | Payload | When |
|---|---|---|
| `onChange` | `{ originalEvent, value }` | A swatch was picked by click or arrow key |

Projected content joins the end of the row (a ColorPicker for a colour outside the set).

**Pass-through sections:** `host`, `root`, `swatch`.

**Classes:**
- `ox-swatches` on the root, plus `ox-swatches-sm` and `p-disabled`;
- `ox-swatches-swatch` on each swatch, plus `ox-swatches-swatch-checked` on the chosen one.

**Tokens:** `oxswatches.*`, in `../theme/swatches-tokens.ts` (with every extension component's, as Optimus keeps component tokens in its themes package).
- `root.gap`
- `swatch.size`, `swatch.gapColor`, `swatch.gapWidth` (the ring between disc and outline),
  `swatch.borderColor`, `swatch.checkedColor`, `swatch.focusRing.*`
- `small.gap`, `small.size`

They point at semantic tokens only, so one set fits Aura, Lara, Nora and Material.

## Accessibility

- The host is a `radiogroup` and each swatch a `radio` with `aria-checked`.
- One tab stop: the chosen swatch, or the first when nothing is chosen.
- The arrow keys move the choice and wrap around, as in a native radio group.
- Colour is never the only cue: each swatch has its name, read out and shown as a tooltip.
- No strings of its own: the labels are the caller's.

## Demo

- The template's Widget Lab: `/widgets/components/swatches`.
- 6 unit tests in headless Chromium: `swatches.test.ts` (ngModel, reactive forms, keyboard, disabled).

## Open questions for the maintainers

1. `options` of a fixed shape, or `optionLabel`, `optionValue` and `optionColor` as SelectButton has?
2. A swatch per value only, or also a "none" swatch (a crossed-out disc) for clearing?
