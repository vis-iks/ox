# Feature request: DockSplitter

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2. Part of the
`ox-dock-layout` request (`../dock-layout/FEATURE-REQUEST.md`), its own entry so panels of your own
can use the handle.

## The gap

`Splitter` owns its panes and sizes them in percentages. A panel whose size the app keeps in pixels
(a dock, a section of a dock, a sidebar) wants only the handle: a one-pixel line with room to grab,
that reports the size a drag or a key asks for and that a panel can fold on.

## Who needs it

`ox-dock-layout`, and the template's dock sections (`app-dock-section`).

## API

`<p-dock-splitter>` here is `<ox-dock-splitter>` (class `OxDockSplitter`,
`optimus-ext/dock-splitter`).

| Input | Type | Default | What |
|---|---|---|---|
| `axis` | `'x' \| 'y'` | `'x'` | A vertical line between side-by-side panels, or a horizontal one |
| `size`, `min`, `max` | `number` | 0, 120, 600 | The panel's size and bounds, px |
| `collapsed`, `collapsible` | `boolean` | `false`, `true` | Folded; may fold |
| `grow` | `'start' \| 'end'` | `'end'` | Which way of the pointer makes the panel bigger |
| `label`, `valueText` | `string` | `''` | Name and value in words, already translated |

**Outputs:** `onChange` (`{ size, collapsed }`, while moving), `onCommit` (a drag or key ended).
**Template:** `oxDockHandle` with `axis`, `size`, `collapsed`, `dragging`; also `handleTemplate`.
**Pure, exported:** `dragChange`, `keyChange`.
**Pass-through sections:** `host`, `root`, `handle`. **Tokens:** `oxdocksplitter.*`.

## Accessibility

- `role="separator"`, focusable, with orientation, value, bounds and `aria-valuetext`.
- Arrows (Shift: larger), Home, End, Enter or a double click to fold.
- The hover and drag colour change does not animate with `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/dock-layout`.
- Unit tests in headless Chromium: `dock-splitter.test.ts`.

## Open questions for the maintainers

1. Should `Splitter`'s gutter take a pixel mode instead of a separate component?
