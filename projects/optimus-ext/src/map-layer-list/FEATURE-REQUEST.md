# Feature request: MapLayerList

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2. A part of `<p-map>`
(`src/map/FEATURE-REQUEST.md`).

## The gap

A map with several layers needs a list to switch them on and off, fade them and put them in order.
Optimus has `p-orderlist` and `p-listbox`, but they know neither a layer's symbol, count, loading or
error, nor an opacity. Every map page builds it again, usually without a keyboard way to reorder.

## Who needs it

Maps with data layers of the user's choice: coverage, routes, zones, live data.

## API

`<ox-map-layer-list>` (class `OxMapLayerList`, `optimus-ext/map-layer-list`). It holds
nothing and needs no map: the page owns the layers and applies what it is told.

| Input | Type | Default | What |
|---|---|---|---|
| `layers` | `MapLayerEntry[]` | `[]` | Top layer first: `id`, `label`, `description`, `visible`, `opacity`, `count`, `loading`, `error`, `group`, and the symbol (`symbol`, `color`, `pattern`, `icon`) |
| `groups` | `{ id, title }[]` | `[]` | Titles over some layers; they fold |
| `collapsedGroups` | `string[]` | `[]` | Two-way |
| `loading`, `error` | `boolean`, `string \| null` | `false`, `null` | The layers themselves |
| `reorderable`, `showOpacity` | `boolean` | `true` | |

**Outputs:** `onVisibilityChange` (`{ id, visible }`), `onOpacityChange` (`{ id, opacity }`, 0 to 1),
`onOrderChange` (the ids of all layers in their new order).
**Templates:** `oxMapLayerListSymbol`, `oxMapLayerListExtra` (a row's extra), also `symbolTemplate`, `extraTemplate`.
**Pure, exported:** `layerSections`, `moveId`, `reorderWithin`, `opacityOf`.
**Pass-through sections:** `host`, `root`, `section`, `group`, `rows`, `row`, `symbol`, `label`, `count`, `busy`,
`toggle`, `handle`, `opacity`, `slider`, `opacityValue`, `extra`, `error`, `empty`.
**Tokens:** `oxmaplayerlist.*`: `root`, `group`, `row`, `off`, `count`, `handle`, `toggle`, `busy`, `error`, `slider`.
**Translation:** `oxMapLayerListEmpty`; spoken, under `aria`: `oxMapLayerListLabel`, `Loading`,
`LayerLoading`, `Show`, `Hide`, `Opacity`, `Count`, `Move`.

## Accessibility

- Each group of rows is a named list; a group's title is a button with `aria-expanded`.
- The eye is a button named for the layer ("Hide Stops"); a hidden layer's row is dimmed and its sliders are left out.
- Reordering is not drag-only: the handle is a button; the arrow keys move the layer inside its group and the focus stays on it.
- The opacity slider is Optimus's, with the layer's name; a count is read as "12 features".
- A failed layer says so in an alert, in place of its opacity; a loading one has a status spinner. The spinner and the group chevron stand still with `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark: row, text, and error colours are tokens.

## Demo

- `demos/map-layer-list.ts`; tests: `map-layer-list.test.ts`.

## Open questions for the maintainers

1. Should the list read layers from `p-map` instead of being fed?
2. Should reordering across groups be possible?
