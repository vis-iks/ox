# Feature request: JsonTree

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`p-tree` shows nodes of a tree you build (`TreeNode[]`) with a label each. It has no typed leaves
(string, number, boolean, null in their own colours and named for screen readers), no counts on a
collapsed object or array, no JSONPath for a node and no copy. Showing an API response, a log
event or a config means writing that glue every time. `p-json-tree` takes the value itself.

## Who needs it

The sample apps of the template that this extension kit belongs to use it for:
- the HTTP response inspector and the data preview (Connect);
- log events (Pulse, Identity);
- an ontology and a graph node's properties.

## API

`<p-json-tree>` here is `<ox-json-tree>` (class `OxJsonTree`, `optimus-ext/json-tree`).

| Input | Type | Default | What |
|---|---|---|---|
| `value` | `unknown` | `null` | The JSON value |
| `ariaLabel` | `string` | `''` | The accessible name of the tree |
| `initialDepth` | `number` | `2` | How many levels are open at first |

| Output | Payload | When |
|---|---|---|
| `onCopy` | `{ what: 'path' \| 'value', text, ok }` | *Copy path* or *Copy value* was pressed; `ok` is false when the clipboard refused |

Methods: `expandAll()`, `collapseAll()`. `pt`, `dt` and `unstyled` come from `BaseComponent`.

Keys (WAI-ARIA tree, one tab stop): Up and Down, Right (open, then first child), Left (close, then
parent), Home, End, Enter or Space (toggle), `*` (open everything).

**Pass-through sections:** `host`, `root`, `bar`, `button`, `status`, `tree`, `line`, `caret`, `key`,
`colon`, `brace`, `count`, `value`, `type`.

**Classes:** `ox-jsontree` on the root and `-bar`, `-tree`, `-line`, `-line-active`, `-caret`, `-key`,
`-key-index`, `-colon`, `-brace`, `-count`, `-value`, `-string`, `-number`, `-boolean`, `-null`,
`-type`, `-status` on the parts.

**Tokens:** `oxjsontree.*`, in `../theme/json-tree-tokens.ts`.
- `bar.gap`, `status.font.size`, `type.font.size`, `line.gap`, `line.padding`
- `tree.padding`, `tree.font.family`, `tree.font.size`, `tree.border.radius`, `focus.ring.*`
- per colour scheme: `tree.background`, `tree.color`, `tree.border.color`, `muted.color`, `key.color`,
  `string.color`, `number.color`, `boolean.color`, `line.hover.background`, `line.active.*`

## Accessibility

- `role="tree"` with `role="treeitem"` lines: `aria-level`, `aria-posinset`, `aria-setsize`,
  `aria-expanded`, `aria-selected`, and `aria-activedescendant` on the tree.
- Every value is named by its type in text (shown on hover and on the active line), so colour is
  never the only cue.
- *Path copied* and *Value copied* are a polite status.
- Texts are top-level keys of Optimus's translation: `oxJsonTreeExpandAll`, `oxJsonTreeCollapseAll`,
  `oxJsonTreeCopyPath`, `oxJsonTreeCopyValue`, `oxJsonTreePathCopied`, `oxJsonTreeValueCopied`,
  `oxJsonTreeKeys` and `oxJsonTreeItems` (with `{count}`), `oxJsonTreeType{Object,Array,String,Number,Boolean,Null}`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/json-tree`.
- Unit tests in headless Chromium: `json-tree.test.ts` and `json-tree-model.test.ts`.

## Open questions for the maintainers

1. Is a data viewer in scope, or should `p-tree` get typed leaves and a copy action instead?
2. The texts are top-level translation keys, read with a cast; should `Translation` get a
   `jsonTree` group?
3. Clipboard: the component calls `navigator.clipboard` itself. Should Optimus have a shared helper?
