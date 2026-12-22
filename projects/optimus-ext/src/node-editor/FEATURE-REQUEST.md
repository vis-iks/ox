# Feature request: NodeEditor

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has no editor for a graph of connected steps: a workflow, a pipeline, an automation. A
free-form canvas with nodes at positions, ports, curves between them and a palette is a picture
drawn on `div`s; what Optimus can give is what the picture lacks without it: a keyboard path for
every drag (a menu of valid targets for "connect"), a name and a state for every node, a graph that
is checked as it changes, and refusals said in words.

## Who needs it

The template's Automate page (a workflow builder) and the Widget Lab through `app-node-editor`;
any visual builder.

## API

`<p-node-editor>` here is `<ox-node-editor>` (class `OxNodeEditor`,
`optimus-ext/node-editor`). Pan and zoom come from `optimus-ext/pan-zoom`, the
overview from `pan-zoom-minimap`.

| Input | Type | Default | What |
|---|---|---|---|
| `model` | `{ nodes, edges }` | empty | The graph (controlled): nodes have `id`, `kind`, `label`, `x`, `y`; edges `id`, `from`, `to` |
| `kinds` | `{ kind, label, icon, input, output }[]` | `[]` | The palette; says which kinds have ports |
| `selectedId` | `string \| null` | `null` | The selected node (controlled) |
| `emptyMessage` | `string \| null` | translation | Over an empty canvas |
| `ariaLabel` | `string \| null` | translation | The node list's name |
| `nodeSize` | `{ width, height }` | `168 × 44` | The same for every node |

**Outputs:** `onModelChange` (every edit, as a new model), `onSelect`.
**Methods:** `add(kind)`, `remove(id)`, and `panZoom`, the view's state, for your own controls.
**Templates:** `oxNodeEditorNode` (what is inside a node, given an `EditorNodeView`),
`oxNodeEditorPaletteItem` (what is inside a palette button), `oxNodeEditorOverview` (an overview above
the zoom buttons) and `oxNodeEditorState` (the canvas and problems, for loading and errors; the
palette stays), each also as an input (`nodeTemplate`, …).
**Pure, exported:** `addNode`, `moveNode`, `removeNode`, `removeEdge`, `connect`, `connectRefusal`,
`validate`, `findCycle`, `isolatedNodes`, `freeSpot`, `nextNodeId`, `edgePath`, `outPort`, `inPort`.
**Pass-through sections:** `host`, `root`, `state`, `toolbar`, `title`, `separator`, `paletteItem`,
`canvas`, `edges`, `edge`, `nodes`, `node`, `icon`, `text`, `label`, `kind`, `warn`, `port`, `empty`,
`issues`, `issue`, `live`.
**Tokens:** `oxnodeeditor.*`: `root`, `state`, `toolbar`, `title`, `canvas`, `edge`, `node`, `icon`,
`label`, `kind`, `port`, `empty`, `issues`, `live`.
**Translation:** `oxNodeEditorAdd|AddHint|Connect|ConnectHint|Disconnect|DeleteKey|NoTargets|EdgeLabel|Empty|IssueCycle|IssueUnconnected|IssueNone|Refusal…|Said…`,
and under `aria`: `oxNodeEditorLabel|Toolbar|Delete|HasIssue|Keys|IssuesLabel`.

## Accessibility

- Nodes are a `listbox` of `option`s, each with a name that says its kind and whether it has a
  problem, and a description of its keys.
- Every drag has a key: arrow keys move a node (Shift for larger steps), `C` or the Connect button
  opens a menu of the nodes it can connect to (refused ones disabled, with the reason), the
  Disconnect button lists the links, Delete removes, Enter selects, Escape clears.
- What an edit did, and why a connection was refused, is said in a polite live region.
- The graph's problems (a cycle, an unconnected node) are a list under the canvas and a mark on the
  node, in words as well as colour.
- `+` `-` `0` `F` zoom; the ports are larger targets than their dots.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/node-editor`.
- Unit tests in headless Chromium: `node-editor.test.ts`.

## Open questions for the maintainers

1. Should ports be a slot too, or is "the node's content" enough?
2. Edges are curves between fixed ports; is a router (avoiding nodes) worth an option?
