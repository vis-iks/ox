# Feature request: InlineEdit

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has `p-inplace`, which swaps a display for any content, but leaves the editor, its keys and
its commit rules to the page. Every table cell, card title and outliner row that renames in place
then writes the same code: open on double-click, Enter or F2, commit on Enter or blur, cancel on
Escape, keep the keys from the list around it, refuse a number that does not parse.

## Who needs it

The template's data grid (an editable column), card titles, slide and outliner renaming.

## API

`<p-inline-edit>` here is `<ox-inline-edit>` (class `OxInlineEdit`, `optimus-ext/inline-edit`).

| Input | Type | Default | What |
|---|---|---|---|
| `value` | `unknown` | `null` | The stored value |
| `display` | `string \| null` | `null` | The text shown instead of the value as text (a choice's label) |
| `type` | `'text' \| 'number' \| 'select'` | `'text'` | The editor |
| `options` | `{ value, label }[]` | `[]` | The choices of `select` |
| `ariaLabel` | `string` | required | The name of what is edited |
| `size` | `'small' \| null` | `null` | Optimus's small text field |
| `focusable` | `boolean` | `true` | A tab stop and the button role on the display |
| `pencil` | `boolean` | `true` | The pencil on hover and focus |
| `isolatePointer` | `boolean` | `false` | Clicks in the editor do not reach what is around it |
| `editing` | `boolean` (model) | `false` | Open or closed; `true` from the start opens it at once |
| `displayTemplate`, `editorTemplate` | `TemplateRef` | `null` | The slots as inputs |

| Output | Payload | When |
|---|---|---|
| `onCommit` | `string \| number \| null` | The edit ended with a value that differs from `value` |
| `onCancel` | | Escape, leaving a choice, or the same value |
| `onClose` | | Either of them, last |

**Slots:** `ng-template[oxInlineEditDisplay]` (context `$implicit` text, `value`) and
`ng-template[oxInlineEditEditor]` (context `$implicit` draft, `value`, `commit(value)`, `cancel()`, `label`).
**Method:** `start()`, `cancel()`. **Pure, exported:** `parseInlineNumber`, `isInlineChange`, `inlineText`.

**Pass-through sections:** `host`, `root`, `display`, `text`, `pencil`, `editor`, `problem`.

**Classes:** `ox-inline-edit`, `-display` (`-display-end` for numbers), `-text`, `-pencil`, `-editor`, `-field`, `-problem`.

**Tokens:** `oxinlineedit.*`, from semantic tokens only: `display.gap`, `display.minHeight`,
`display.borderRadius`, `display.focusRing.*`, `pencil.fontSize|color|opacity`, `field.height`,
`field.paddingBlock`, `problem.*`. A host that wants the pencil shown for its own reasons (a grid's
active cell) sets `--p-oxinlineedit-pencil-opacity: 1`.

**Texts**, keys of Optimus's `translation`:
- `oxInlineEditInvalidNumber`: "Enter a number";
- `aria.oxInlineEditEdit`: "{label}: {value}. Press Enter to edit".

## Accessibility

- The display is a `button` with a tab stop (unless `focusable` is off) and a name that says what it is and how to edit it.
- Enter and F2 open it as double-click does, so a keyboard user loses nothing.
- The editor takes focus with its text selected; Escape and commit return it to the caller (`onClose`) to put focus back.
- Keys in the editor do not reach a list, tree or grid around it (no type-ahead, no shortcuts).
- A number that does not parse sets `aria-invalid` and shows a `role="alert"` message.

## Demo

- The template's Widget Lab: `/widgets/components/editable-cell` and `/widgets/components/rename-field`.
- 11 unit tests in headless Chromium: `inline-edit.test.ts`.

## Open questions for the maintainers

1. A `select` editor from `p-select` instead of the native element? The native one commits on pick and cancels on blur with no overlay to manage.
2. Should `p-inplace` take over these rules instead of a component of its own?
