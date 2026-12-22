# Feature request: Toolbar, floating

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Toolbar` is a bar in the page flow: it has no way to float over a surface. A canvas, a map or a
photo needs a small bar on top of it (zoom, the tools for the selection, a way out of focus mode):
a card with a border and the overlay's shadow, pinned inside a corner or edge of the surface, with
the surface still clickable around it. `Popover` is anchored to a trigger and closes; `Dialog` takes
the page. Today each app writes this CSS again.

## Who needs it

The sample apps of the template that this extension kit belongs to use it on the canvas editor, the
ontology page and the map's tool bar, through `app-floating-bar`: the selection's actions, the
Focus-mode bar, zoom buttons.

## API

An option on `Toolbar`, shown here as a directive, `p-toolbar[oxFloating]` (class `OxFloatingToolbar`,
`optimus-ext/floating-toolbar`). As an option, Optimus would add `floating` and
`floatingPosition` inputs to `Toolbar`.

| Input | Type | Default | What |
|---|---|---|---|
| `oxFloating` | attribute | | Turns it on |
| `oxFloatingPosition` | `'top' \| 'top-start' \| 'top-end' \| 'bottom' \| 'bottom-start' \| 'bottom-end' \| 'none'` | `'top'` | The edge, centred, or a corner; `-start` and `-end` follow the writing direction. `none` keeps the look and leaves placing to the page |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

The toolbar is placed in the nearest positioned ancestor, 8px (`inset`) inside it. Its `max-width` stops
at the inset, so a long bar never leaves the surface. Centring uses `inset-inline: 0` with automatic
margins, not a transform, so it follows the writing direction and does not create a stacking context.

**Classes:** `ox-floating-toolbar` and `ox-floating-toolbar-<position>` on the toolbar root, next to
`p-toolbar`; `ox-floating-toolbar-separator` for a divider between groups of controls.

**Tokens:** `oxfloatingtoolbar.*`, in `../theme/floating-toolbar-tokens.ts`.
- `root.inset`, `root.zIndex`, `root.gap`, `root.padding`, `root.minHeight`, `root.fontSize`
- `root.background`, `root.color`, `root.borderColor`, `root.borderRadius`
- `root.shadow`, which is `{overlay.popover.shadow}`, so it is as raised as a popover
- `separator.color`

They point at semantic tokens only, so one set fits Aura, Lara, Nora and Material, light and dark.
Inside Optimus the tokens would be `toolbar.floating.*`.

## Accessibility

- The toolbar already has `role="toolbar"`; a floating one needs a name, `ariaLabelledBy` (or an
  `aria-label` attribute), as it is not near a visible label.
- The extension adds no focus handling: the controls inside tab as they do in any toolbar. Arrow-key
  movement between them, which the ARIA toolbar pattern asks for, is not in `Toolbar` today and is a
  separate request.
- It has no motion, so there is nothing to reduce for `prefers-reduced-motion`.
- The shadow and border keep it apart from the surface in both colour schemes and forced colours (the border stays).

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above. In the template it
also runs under its own presets, Wes and Compact.

## Demo

- The template's Widget Lab: the floating bar story (page `docs/components/floating-bar.md`).
- 5 unit tests in headless Chromium: `floating-toolbar.test.ts`.

## Open questions for the maintainers

1. An option on `Toolbar` (`floating`), or a separate wrapper component? A directive is enough here
   because `Toolbar` is a single element with projected content.
2. Is `top`/`bottom`/`-start`/`-end` the right vocabulary, or should it be Optimus's overlay one
   (`position="top"` as `Toast` has `top-left`)?
3. Should `Toolbar` also get arrow-key navigation (roving tabindex) as a separate request?
