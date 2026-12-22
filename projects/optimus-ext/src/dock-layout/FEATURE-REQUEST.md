# Feature request: DockLayout

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

An editor, a design tool or a timeline app is a stage in the middle with docks around it: tools on
the left, properties on the right, a timeline along the bottom. Each dock has a splitter you drag or
move with the keys, folds away and back, and the whole frame can drop to the stage alone. `Splitter`
splits two panes by percentages and nests; it has no stage, no pixel sizes with bounds, no fold per
dock, no "show only the stage", no glide to a saved workspace. Each app builds the frame again.

## Who needs it

The template's canvas editor through `app-dock-layout`; any Figma, Keynote, After Effects or IDE
like tool.

## API

`<p-dock-layout>` here is `<ox-dock-layout>` (class `OxDockLayout`,
`optimus-ext/dock-layout`). Its splitter is `<ox-dock-splitter>`
(`optimus-ext/dock-splitter`), an entry of its own that a layout of your own can use.

| Input | Type | Default | What |
|---|---|---|---|
| `leftWidth`, `rightWidth` | `{ size, min, max }` | 260 / 300 px | Width and bounds |
| `bottomHeight` | `{ size, min, max }` | 220 px | Height and bounds |
| `collapsed` | `{ left, right, bottom }` | none | Two-way: folded docks |
| `sizes` | `Partial<{ left, right, bottom }>` | `{}` | Two-way: sizes given or stored, kept in bounds |
| `hideAll` | `boolean` | `false` | The stage alone |
| `narrowBelow` | `number` | `0` | The stage alone under this width, px |

**Outputs:** `onResize` (while a splitter moves), `onCommit` (a drag or key ended: keep the
arrangement). The layout stores nothing and binds no keys.
**Methods:** `applyPreset(preset, animate?)`, `toggle(side)`.
**Content:** the stage, and `[oxDockLeft]`, `[oxDockRight]`, `[oxDockBottom]`; a dock keeps its
content mounted while folded. **Template:** `oxDockHandle` (a grip in each splitter), also as the
input `handleTemplate`.
**Pure, exported:** `clampDock`, `dockSizes`, `shownDocks`, `presetTarget`, `glideStart`, `glideEnd`,
`applySplit`; the splitter's `dragChange` and `keyChange`.
**Pass-through sections:** `host`, `root`, `row`, `stage`, `left`, `right`, `bottom`, `splitter`
(handed to each splitter: `host`, `root`, `handle`).
**Tokens:** `oxdocklayout.*` (`root`, `dock`), `oxdocksplitter.*` (`line`, `grab`, `focusRing`).
**Translation:** `aria.oxDockLayoutLeft|Right|Bottom|ResizeLeft|ResizeRight|ResizeBottom|Pixels`.

## Accessibility

- Each dock is a named landmark (`aside`, `section` with `aria-label`).
- A splitter is a focusable `separator` with `aria-orientation`, `aria-valuenow|min|max` and
  `aria-valuetext` in words ("260 pixels"); arrows move it (Shift: larger), Home and End go to the
  bounds, Enter folds it. A folded dock is `display: none`, so its content leaves the tab order.
- The glide between workspaces does not run with `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/dock-layout`.
- Unit tests in headless Chromium: `dock-layout.test.ts`, `dock-splitter.test.ts`.

## Open questions for the maintainers

1. A component of its own, or a pixel mode and fold on `Splitter`?
2. Should the layout keep the arrangement itself (an optional storage key), or is `onCommit` the
   right line between the component and the app?
