# Feature request: Mention

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has no component that completes `@people` or `#tags` inside a text. `AutoComplete` replaces
the whole value of a single-line input (or builds chips) and does not know a trigger character
inside running text; `Textarea` has no list. A comment box, a chat composer or a post form needs the
list to open at the caret's word, insert the choice in place, and leave the rest of the text alone.

## Who needs it

The sample apps of the template that this extension kit belongs to use it on three pages: the social
post's reply box, the compose dialog, and a marketplace chat.

## API

`<p-mention>` here is `<ox-mention>` (class `OxMention`, `optimus-ext/mention`). A form control
(`ngModel`, `formControl`) whose value is the text. It is built from `Textarea` (with `autoResize`
and the extension kit's `oxMaxRows`) and a CDK connected overlay.

| Input | Type | Default | What |
|---|---|---|---|
| `triggers` | `{ char, options }[]` | `[]` | A trigger character and what it completes; an option is `{ value, label, description? }` |
| `limit` | `number` | `6` | The most options a list shows |
| `rows`, `autoResize`, `maxRows` | | `3`, `false`, `null` | As `Textarea`; the field grows up to `maxRows` lines |
| `placeholder`, `inputId`, `ariaLabel`, `ariaLabelledBy` | `string` | | |
| `enterSends` | `boolean` | `false` | Enter alone submits (Shift+Enter is a new line); otherwise Ctrl or Command with Enter |
| `listLabel` | `string \| null` | `null` | The list's name, already translated |
| `disabled`, `invalid`, `name`, `pt`, `dt`, `unstyled` | | | From `BaseEditableHolder` |

| Output | Event |
|---|---|
| `onChange` | `{ originalEvent, value }`, typing or an insertion |
| `onSelect` | `{ originalEvent, trigger, option }`, an option was inserted |
| `onQuery` | `{ trigger, text, start } \| null`, what is being completed: to fetch options from a server |
| `onSubmit` | the submit keys |

**Template:** `option` (`let-option`, `let-trigger="trigger"`, `let-active="active"`) draws an option, for an avatar.

**Matching:** the word after the trigger, at the start of the text or after a space or `(`
(so `a@b.example` is text), up to 30 letters, digits, `.` and `_`. Options whose value starts with
it come first, then those that contain it in the value or label.

**Keys:** Up and Down choose (wrapping), Enter or Tab insert (not while composing text with an IME),
Escape closes without reaching a dialog around the field. The inserted text is `<trigger><value> `.

**Pass-through sections:** `host`, `root`, `textarea`, `list`, `option`, `label`, `description`.

**Classes:** `ox-mention`, `-autoresize`, `-list`, `-option`, `-option-active`, `-label`, `-description`.

**Tokens:** `oxmention.*`, in `../theme/mention-tokens.ts`: `overlay.*` (background, border colour and
radius, colour, shadow, max width and height), `list.*`, `option.*` (all pointing at the same semantic
tokens as the `AutoComplete` and `Select` panels), `label.font.weight`, `description.*`.

## Accessibility

WAI-ARIA 1.2 combobox with a list popup:
- the text area has `role="combobox"`, `aria-autocomplete="list"`, `aria-haspopup="listbox"`,
  `aria-expanded`, `aria-controls` (while open) and `aria-activedescendant` (the highlighted option);
- the list is a `listbox` of `option`s with `aria-selected`; focus stays in the text area;
- a polite live region says how many suggestions opened.

Two texts are keys of `translation.aria`: `oxMentionSuggestions` ("Suggestions") and `oxMentionResults`
("{count} suggestions available, use the up and down arrow keys").

## Presets

Aura, Lara, Nora and Material, light and dark. The list is lifted above Optimus's dialogs (z-index 1200).

## Demo

- The template's Widget Lab: `/widgets/components/mention-composer`.
- 11 unit tests in headless Chromium: `mention.test.ts`.

## Open questions for the maintainers

1. A component of its own, or a `triggers` option on `AutoComplete` with a multi-line mode?
2. The overlay: the CDK's (as here) or Optimus's own `Overlay` service, so it takes Optimus's z-index and `appendTo`?
3. The two aria texts: add `mentionSuggestions` and `mentionResults` to `Aria`?
