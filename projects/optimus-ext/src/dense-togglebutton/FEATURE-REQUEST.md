# Feature request: ToggleButton, a dense size

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`ToggleButton` has `size="small"` and `size="large"`. Small is still a form control: with the
`content` padding it is about 2rem tall. A row of toggle chips (the layers of a map, the saved
filters of a toolbar, a legend whose entries switch series on and off) needs a denser size, about
1.75rem, with a smaller gap and side padding. Today the app writes this CSS over `.p-togglebutton`.

## Who needs it

The template's map toolbar (`app-map-layer-chips`): "Vehicles, Stops, Zones" as one bar of toggles,
each with a colour mark as its legend.

## API

An option on `ToggleButton`, shown as a directive, `p-togglebutton[oxDense]` (class
`OxDenseToggleButton`, `optimus-ext/dense-togglebutton`). As an option, Optimus would widen
`size` to `'small' | 'large' | 'dense'`, or add `dense`.

| Input | Type | Default | What |
|---|---|---|---|
| `oxDense` | attribute | | Turns it on |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

Only size changes: height, padding, radius, font size, icon size, and the gap inside. Colours and
states are the toggle button's. A mark or a count goes in the existing `content` template.

**Classes:** `ox-dense-togglebutton` on the root, next to `p-togglebutton`.

**Tokens:** `oxdensetogglebutton.*`, in `../theme/dense-togglebutton-tokens.ts`.
- `root.minHeight`, `root.padding`, `root.borderRadius`, `root.fontSize`
- `content.gap`, `content.padding`
- `icon.size`

Semantic tokens and sizes only, so one set fits every preset, light and dark. Inside Optimus the
tokens would be `togglebutton.dense.*`, next to `sm` and `lg`.

## Accessibility

Nothing changes: `role="button"`, `aria-pressed`, Space and Enter. The smaller target is 1.75rem
(28px) tall, above the 24px minimum of WCAG 2.2 (2.5.8) and under the 44px comfort size, so it is
for pointer-dense toolbars; keep `size` small or base for touch-first screens. The label must still
be set with `ariaLabel` when the content template shows only a mark. The directive adds no motion.

## Presets

Aura, Lara, Nora and Material, light and dark, through the tokens. In the template it also runs
under its own presets, Wes and Compact.

## Demo

- The template's Widget Lab: the map layer chips story.
- 3 unit tests in headless Chromium: `dense-togglebutton.test.ts`.

## Open questions for the maintainers

1. A third `size` value, or a separate `dense` input (density is not size on `Button` either)?
2. Should `Button` and `SelectButton` get the same, so chips and buttons line up?
