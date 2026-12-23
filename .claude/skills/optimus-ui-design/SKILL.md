---
name: optimus-ui-design
description: The visual language of Optimus UI, taken from its presets and base CSS, for ox components. Use when creating or restyling a component in projects/optimus-ext (its `*-style.ts`, `*-tokens.ts` or template), when one looks ugly, inconsistent or "not Optimus", or when reviewing its look.
---

# Looking like Optimus UI

An `ox-` component should pass for one Optimus ships. Optimus's presets and base CSS are the source:
**quote** them. For every part you draw there is an Optimus component that already draws something like
it; take its tokens, its proportions and its states, and only then add what is new.

The API and usage of Optimus's components are in the `optimus-ui` skill; how an ox component is built
is in `projects/optimus-ext/AGENTS.md`.

## Steps

1. **Find what to quote.** List the parts of the component and name the Optimus component each one
   quotes (table below). Print them: `node .claude/skills/optimus-ui-design/scripts/tokens.mjs timeline badge`
   for tokens in all four presets, `--css timeline` for the base CSS, `--semantic list` for a semantic group.
   Done when every part has a source, or a reason why none fits.
2. **Write the tokens, then the CSS.** Every colour, size, weight and radius in the CSS is a `dt()` of a
   token, and every token points at a semantic token where one exists.
3. **Audit:** `node .claude/skills/optimus-ui-design/scripts/audit.mjs <name>`. Done at "nothing found",
   or with a reason for each finding that stays.
4. **Look at it.** With the showcase running (`npm start`):
   `node .claude/skills/optimus-ui-design/scripts/shoot.mjs <folder> <name> [demo]` shoots the four presets,
   light and dark, wide and narrow. Open the pictures. Shoot hover, focus and selected too (`ACT`), and
   crowded data: long names, many items, one item. Done when each state has been seen in Aura, and the
   selected and focused ones in Nora and Lara as well, where they differ most.

## What to quote

| You draw | Quote | Which means |
|---|---|---|
| Something to pick from a set | `listbox`, `tree` | Hover, focus and selected as under "States" |
| A row, a lane, a cell | `datatable` | 1px `{content.border.color}` between rows, `0.75rem 1rem` padding; a name column that stays in view is a frozen column: sticky, on the opaque ground |
| Points along a line | `timeline`, `stepper` | 2px connector in `{content.border.color}`, `{primary.color}` for the part that is behind you; round markers with a 2px border |
| A state (done, at risk, failed) | `badge`, `tag` | Its severity colours, always as a pair of ground and text |
| A label between groups | `divider` | A 1px line with muted text in it |
| A heading over a group in a list | `listbox` option group | `{text.muted.color}`, weight 600 |
| How far something is | `progressbar`, `metergroup` | Track in `{content.border.color}`, `{content.border.radius}` |
| A person | `avatar` | Ground `{content.border.color}`, text `{content.color}`, 2rem |
| A small removable or pressable thing | `chip` | 16px radius |
| A box with content | `panel`, `card` | A border (`panel`) or a shadow (`card`), one of the two |
| Something floating | `popover`, `menu` | `{overlay.popover.…}`, `{overlay.navigation.shadow}` |
| An action | `p-button` itself | `severity="secondary"`, `[text]="true"` for the quiet ones |

Use the Optimus component itself where it fits as it is; quote it where the structure has to differ.

## The language

**Ground and colour.** Surfaces are neutral: `{content.background}`, with `{content.hover.background}` for
hover. The primary colour marks one thing: what is active, selected, or now. Everything else that needs
colour is a severity: green success, sky info, orange warn, red danger, `500` with `{surface.0}` in light,
`400` with the `950` of the same colour in dark. Put those under `colorScheme`; semantic tokens switch by
themselves.

**Text.** The body size is inherited. Secondary text is `0.875rem` in `{text.muted.color}`, and `0.75rem`
is the smallest. Weight 500 for a name, 600 for a heading. Labels are in sentence case with the font's own
spacing. Hierarchy comes from weight and the muted colour, so two sizes are enough.

**Shape.** `{content.border.radius}` for boxes, `{border.radius.sm}` for what is inside one,
`{border.radius.xl}` for a card, `50%` for round things. Borders are 1px solid. Nora is nearly square and
Material rounder only because everybody uses these tokens.

**Space.** Gaps are `0.5rem`, `0.25rem` inside a small part, `1rem` between groups. An option has
`0.5rem 0.75rem`, a tree node `0.25rem 0.5rem`. Let the content set the height, with grid rows or `subgrid`,
so a longer translation or a larger font still fits.

**Icons.** The SVG components of `@openng/optimus-ui/icons/*`; the icon font only for what is not there.
An icon says something the words and the shape do not. Over a picture, change the picture instead.

**Motion.** `{transition.duration}` on background, colour, outline and shadow, off under
`prefers-reduced-motion`.

## States

The same for everything that can be picked. Give the item padding and a radius, and pull it out by that
padding when its text has to line up with something.

| State | Ground | Text |
|---|---|---|
| Hover | `{content.hover.background}` | `{content.hover.color}` |
| Selected | `{highlight.background}` | `{highlight.color}`, muted text inside becomes `inherit` |
| Selected and hovered | `{highlight.focus.background}` | `{highlight.focus.color}` |

- **Highlight is a pair.** In Nora its ground is a solid primary: dark text on it cannot be read.
- **Highlight can be translucent** (dark Aura, Material). Over something that must not show through, lay it
  on the opaque ground: `background: linear-gradient(<highlight>, <highlight>) <content background>`.
- **A selected picture draws in** from its edges on the highlight ground (`src/justified-grid/`,
  `src/select-grid/`), so the state is in the shape as well as the colour.

**Focus** is all five tokens of `focus.ring`. Lara and Material set the width to 0 and draw a shadow, so
an outline alone shows nothing there:

```ts
focusRing: { width: '{focus.ring.width}', style: '{focus.ring.style}', color: '{focus.ring.color}', offset: '{focus.ring.offset}', shadow: '{focus.ring.shadow}' },
```
```css
.ox-name-item { outline-color: transparent; }
.ox-name-item:focus-visible {
  box-shadow: dt('oxname.item.focus.ring.shadow');
  outline: dt('oxname.item.focus.ring.width') dt('oxname.item.focus.ring.style') dt('oxname.item.focus.ring.color');
  outline-offset: dt('oxname.item.focus.ring.offset');
}
```

An offset of `-1px` keeps the ring inside something that clips or touches its neighbour, as in `datatable`.

## Tokens

- Camel case, in the shape of a preset (`eventMarker: { borderWidth }` is `dt('timeline.event.marker.border.width')`).
  A `root` group drops out of the name: `root.background` is `dt('oxname.background')`.
- Point at semantic and primitive tokens. A token of another component (`{timeline.…}`) exists only once
  that component has been drawn: copy its value.
- An unknown token fails without a word: the declaration is ignored. If a style does nothing, look for the
  variable on `:root`. Specs have no theme unless they provide one (`provideOptimus({ theme: { preset: Aura } })`).

## Examples

`src/announcement/` (message, its severities and buttons), `src/select-grid/`
(picking pictures), `src/message-thread/` (divider, avatar, chip).
