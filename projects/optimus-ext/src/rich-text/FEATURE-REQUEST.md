# Feature request: RichText

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Editor` is Quill in a frame. Its toolbar is Quill's own HTML, `@` and `:` complete nothing, a task list is not
there, and what was written needs Quill's CSS to be shown again. Mail, issues, comments and chat all need those.
Tiptap (MIT) has the parts, and no look: this gives it Optimus's.

## Who needs it

Mail, chat, issues, comments, forums, notes: every page where people write to each other.

## API

`<p-rich-text>` here is `<ox-rich-text>` (class `OxRichText`, `optimus-ext/rich-text`). Tiptap is an optional peer
dependency: only who imports this entry installs it.

| Input | Type | Default | What |
|---|---|---|---|
| `ngModel`, `formControl` | `string` | `''` | HTML; `''` when nothing is written |
| `placeholder`, `ariaLabel`, `ariaLabelledBy` | `string` | | |
| `triggers`, `limit` | `{ char, options, asText? }[]`, `number` | `[]`, `6` | People, tags, emoji |
| `enterSends` | `boolean` | `false` | Enter submits, for a chat |
| `bare`, `singleLine` | `boolean` | `false` | Without the frame; one line high at the start |
| `extensions` | Tiptap extensions | `[]` | A table, an embed |

**Outputs:** `onChange`, `onSubmit`, `onFiles` (pasted or dropped), `onReady`.
**Methods:** `focus`, `insert`, `insertHtml`, `insertImage`, `clear`; `editor()` is Tiptap's own.
**Parts:** `ox-rich-text-toolbar` (`tools`, `for`), `ox-rich-text-view` (`html`, `mentionLinks`, `onMention` with the mention and its element), which does not need the editor on the page.
**Pure, exported:** `richTextToPlain`, `richTextMentions`, `isRichTextEmpty`, `plainToRichText`, `linkAddress`.
**Tokens:** `oxrichtext.*`, in `rich-text-tokens.ts`.

## Accessibility

- The field is a `textbox` with `aria-multiline` and a name; the suggestions are a `listbox`, the highlighted one its `aria-activedescendant`.
- The toolbar is a `toolbar`: one Tab stop, the arrow keys, Home and End go through it, and `aria-pressed` says what the selection is.
- Tab leaves the field, except in a list, where it nests an item, as in every editor.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- Unit tests in headless Chromium: `rich-text.test.ts`.

## Open questions for the maintainers

1. Next to `Editor`, or the next version of it?
