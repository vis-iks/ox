# Feature request: ForceGraph

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has `OrganizationChart` for a tree and nothing for a network: things and the typed links
between them, with no root. A property graph (a knowledge graph, a dependency map, people and the
teams they are in) needs a layout that settles at once, coloured groups with a legend, captions,
directed and labelled links that curve apart when two things have several, a selection, pinning and
an "expand" gesture, a highlighted path, and pan and zoom with a keyboard path for every pointer
gesture. Drawing libraries do the picture; none gives the keys, the roles and the legend.

## Who needs it

The template's Graph and Ontology pages and the Widget Lab through `app-force-graph`; any page that
shows a query result as a graph.

## API

`<p-force-graph>` here is `<ox-force-graph>` (class `OxForceGraph`,
`optimus-ext/force-graph`). Pan, zoom, fit and the overview come from
`optimus-ext/pan-zoom` and `pan-zoom-minimap`, which any other surface can use.

| Input | Type | Default | What |
|---|---|---|---|
| `nodes` | `{ id, caption, group, detail?, iconPath?, size? }[]` | `[]` | Empty shows the state |
| `links` | `{ id, source, target, label }[]` | `[]` | By node id |
| `ariaLabel` | `string \| null` | translation | The drawing's name |
| `selectedId` | `string \| null` | `null` | A node's or a link's id (controlled) |
| `highlight` | `{ nodes, links } \| null` | `null` | A path; the rest is dimmed |
| `pinned` | `string[]` | `[]` | Pinned nodes keep their place |
| `pinnedPositions` | `Record<string, {x, y}>` | `{}` | Where pinned nodes sit, to bring a saved view back |
| `hiddenGroups` | `string[]` | `[]` | Groups not drawn |
| `groupOrder`, `groupColors` | `string[]` | `[]`, 12 colours | Stable colours across results |
| `layout`, `rootNode` | `'force' \| 'circular' \| 'hierarchical'`, `string` | `'force'` | The arrangement, and where layers start |
| `legend` | `boolean` | `true` | The group buttons above the drawing |
| `minZoom`, `maxZoom` | `number` | `0.1`, `3` | The scale range |

**Outputs:** `onSelect`, `onExpand`, `onHide`, `onPinChange`, `onPinnedPositionsChange`,
`onHiddenGroupsChange`.
**Templates:** `oxForceGraphNode` (SVG around the node's centre, given a `ForceNodeView`),
`oxForceGraphGroup` (a legend button's content), `oxForceGraphOverview` (an overview above the zoom
buttons, given the pan and zoom state and one rectangle per node) and `oxForceGraphState` (the whole
body: loading, error, hint), each also as an input (`nodeTemplate`, …).
**Pure, exported:** `layoutForces`, `layoutCircular`, `layoutLayers`, `groupsOf`, `linkGeometry`,
`linkShapes`, `nearestNode`, `contentBounds`, `nodeRadius`, `shortCaption`.
**Pass-through sections:** `host`, `root`, `state`, `legend`, `summary`, `group`, `swatch`, `count`,
`hidden`, `canvas`, `svg`, `arrow`, `link`, `linkHit`, `linkLine`, `linkLabel`, `node`, `dot`,
`icon`, `pin`, `caption`.
**Tokens:** `oxforcegraph.*`: `root`, `state`, `legend`, `summary`, `group`, `canvas`, `link`, `node`,
`dim`.
**Translation:** `oxForceGraphEmpty|Summary|Hidden`, and under `aria`: `oxForceGraphLabel|Legend|ToggleGroup`.

## Accessibility

- The drawing is a `group` with a name; its nodes are a `listbox` of `option`s with `aria-selected`
  and a name that says the group, the caption and the detail. One node is the tab stop.
- Every pointer gesture has a key: arrow keys move to the nearest node that way, Enter or Space
  selects, `E` expands, `P` pins, `H` hides, Escape clears, `+` `-` `0` `F` zoom.
- The legend buttons are toggles (`aria-pressed`) with a name; a group is also a word and a count,
  not only a colour. A node can carry an icon so the type shows without colour.
- Nothing moves on its own: the layout is settled before it is drawn.
- Touch: a drag on a node moves it, a drag on the background pans, a pinch zooms.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above; group colours are
Optimus's primitive colours.

## Demo

- The template's Widget Lab: `/widgets/components/force-graph`.
- Unit tests in headless Chromium: `force-graph.test.ts`.

## Open questions for the maintainers

1. Is a settled layout enough, or should a continuous simulation be an option?
2. Should the layouts be a separate entry, so a host can lay out without the component?
