# Feature request: KeyValueEditor

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Headers, query parameters, environment variables, labels, form fields: lists of key-value pairs
that people add to, switch off and remove from. Optimus has `Table` with cell editing, which needs
column wiring and has no add or remove row, and `Chips`, which has one text per item.

## Who needs it

The template's Connect app (request headers, query parameters, environment variables) and any
settings page with labels or variables.

## API

`<p-keyvalueeditor>` here is `<ox-key-value-editor>` (class `OxKeyValueEditor`, `optimus-ext/key-value-editor`). Controlled: `rows` in, the whole new list out.

| Input | Type | Default | What |
|---|---|---|---|
| `rows` | `{ key, value, enabled, secret?, description? }[]` | `[]` | |
| `toggles` | `boolean` | `true` | An on/off switch per row |
| `secrets` | `boolean` | `false` | A lock that masks the value, and an eye that reveals it |
| `ariaLabel` | `string` | | Names the group |
| `keyLabel`, `valueLabel`, `keyPlaceholder`, `valuePlaceholder`, `addLabel`, `emptyText` | `string` | translation | |

| Output | Payload | When |
|---|---|---|
| `onChange` | `KeyValueRow[]` | Every edit, add, remove, switch and lock |

Also exported: `patchRow(rows, index, change)`.

**Pass-through sections:** `host`, `root`, `grid`, `head`, `toggle`, `key`, `value`, `tools`, `secret`, `reveal`, `remove`, `empty`, `add`.
**Tokens:** `oxkeyvalueeditor.*` (`root`, `grid`, `head`, `off`, `empty`).
**Translation:** `aria.oxKeyValueEditor{Enable,Remove,MarkSecret,UnmarkSecret,Reveal,Hide}` (`{key}`), `oxKeyValueEditor{Key,Value,Add}`.

Built from `p-toggleswitch`, `pInputText` and `p-button`. Below 40rem the headings hide and the
value box takes its own line.

## Accessibility

- The grid is a named `group`; each box and button names its row (the key, or its number).
- A secret is a password field until revealed; reveal state is per viewer and not kept.
- Switched-off rows are dimmed, not removed from the tab order.

## Demo

- The template's Widget Lab: `/widgets/components/key-value-editor`.
- 6 unit tests in headless Chromium: `key-value-editor.test.ts`.

## Open questions for the maintainers

1. Controlled `rows` and `onChange`, or a form control holding the list?
2. Duplicate-key and empty-key validation: built in, or the app's?
