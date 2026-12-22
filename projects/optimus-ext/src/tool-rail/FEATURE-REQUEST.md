# Feature request: ToolRail

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

An editor's tool palette (Select, Hand, Pin, Line) is a toolbar in which exactly one tool is
active. `Toolbar` is a layout with slots and no notion of an active item, no vertical direction and
no keys; `SelectButton` is a form control for a value, as a segmented bar of words and not a
column of icons; neither names a button "Label (K)". The pieces exist (`Button`, `Tooltip`) and
every editor assembles them with its own arrow-key handling.

## Who needs it

The template's Canvas and Code pages, through `app-tool-rail`; any editor, map or whiteboard.

## API

`<p-tool-rail>` here is `<ox-tool-rail>` (class `OxToolRail`, `optimus-ext/tool-rail`).

| Input | Type | Default | What |
|---|---|---|---|
| `tools` | `{ id, icon, label, shortcut?, group?, disabled? }[]` | `[]` | In order; tools of one group sit together |
| `active` | `string \| null` | `null` | The picked tool, two-way |
| `orientation` | `'vertical' \| 'horizontal'` | `'vertical'` | |
| `card` | `boolean` | `true` | A card of its own (border, shadow) |
| `ariaLabel` | `string` | `''` | The toolbar's name |

**Pure, exported:** `toolForKey(tools, event)` (for the page's key handler), `toolRailGroups`, `toolRailName`, `toolRailKeyTarget`, `isTypingTarget`.
**Pass-through sections:** `host`, `root`, `button`, `divider`.
**Tokens:** `oxtoolrail.*`.
**Relation to the others:** `p-toolbar[oxFloating]` is a floating card of controls in a row and
`ox-map-tool-bar` is the bar of the tool in use (name, options, Done); this is the palette that
picks the tool. They share the card's look (the same semantic tokens) and nothing else: neither can
run vertically or hold one active item.

## Accessibility

- `role="toolbar"` with `aria-orientation` and a name; the divider is a `separator`.
- One tab stop (the active tool, else the first enabled), then the direction's arrow keys, Home and
  End move focus (wrapping); Enter or Space picks. Focus does not pick, as in the toolbar pattern.
- Each button is named "Label (K)" and the active one is `aria-pressed`; the tooltip shows on
  keyboard focus and is left off on touch screens (the name stays).
- The shortcut keys are the page's: `toolForKey` ignores typing, modifiers and disabled tools.

## Presets

Aura, Lara, Nora and Material, light and dark: the buttons are Optimus's, the active one uses the highlight colours.

## Demo

- `demos/tool-rail.ts`; unit tests in headless Chromium: `tool-rail.test.ts`.

## Open questions for the maintainers

1. Should this be `Toolbar` with `orientation` and an active item?
2. Should the shortcut be bound by the component (with the page's say on when)?
