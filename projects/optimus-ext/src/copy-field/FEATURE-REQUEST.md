# Feature request: CopyField

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Share links, API keys, ids and passwords are shown read-only to be handed on. Optimus has the
parts (`p-inputtext`, `p-iconfield`, `p-button`) but not the behaviour: select on focus, a Copy
button that confirms in place, a refused copy that leaves the text selected, a link that opens, a
secret that stays masked until shown and leaves the clipboard after a while. Every app writes it
again, usually without telling a screen reader that the copy happened.

## Who needs it

The template's share dialogs, API-key pages, the password vault and the TOTP and password generators.

## API

`<p-copy-field>` here is `<ox-copy-field>` (class `OxCopyField`, `optimus-ext/copy-field`).

| Input | Type | Default | What |
|---|---|---|---|
| `value` | `string` | required | The text to show and copy |
| `ariaLabel` | `string` | required | The field's name |
| `href` | `string \| null` | `null` | Adds Open, a link to a new tab |
| `id` | `string \| null` | `null` | Names the inner input; the host keeps no `id` |
| `secret` | `boolean` | `false` | Masked until Show; the clipboard is emptied after a copy |
| `maskable` | `boolean` | `true` | With `secret`, `false` never masks (a username) but keeps the clear |
| `revealed` | `boolean` (model) | `false` | The secret in clear text; two-way |
| `monospace` | `boolean \| null` | `null` | A monospaced face; on for a secret by default |
| `clearAfter` | `number` | `30` | Seconds until the clipboard is emptied; 0 keeps it |
| `icons` | `Partial<Record<'copy' \| 'copied' \| 'open' \| 'show' \| 'hide', string>>` | `{}` | Icon classes, to draw another set |

**Output:** `onCopy` (`boolean`: whether it reached the clipboard). **Method:** `copy()`.
**Pure, exported:** `copyText(text)`, `copyAndClear(text, seconds)`.

**Pass-through sections:** `host`, `root`, `actions`, `open`, `status`. The buttons are Optimus's own `p-button`.

**Classes:** `ox-copy-field` (plus `-mono`), `-input`, `-actions`, `-action`, `-open`, `-status`.

**Tokens:** `oxcopyfield.*`, from semantic tokens only: `action.size|gap|inset|color|hoverBackground|activeBackground|activeColor`,
`input.monoFontFamily|monoLetterSpacing`, `focusRing.*`. The text keeps clear of the buttons by their size.

**Texts**, keys of Optimus's `translation.aria`: `oxCopyFieldCopy`, `oxCopyFieldCopied`,
`oxCopyFieldOpen`, `oxCopyFieldShow`, `oxCopyFieldHide`.

## Accessibility

- The field is a read-only input with its own name; Tab reaches it and its text is selected for Ctrl+C.
- Each button has an accessible name and a tooltip on hover and keyboard focus; Show is a toggle (`aria-pressed`).
- "Copied" is said through a visually hidden polite `role="status"`, not only drawn as a check.
- A refused copy selects the text instead of failing silently.
- A masked secret is a `type="password"` input, so it is not read out or offered for translation.

## Demo

- The template's Widget Lab: `/widgets/components/copy-field` and `/widgets/components/secret-field`.
- 7 unit tests in headless Chromium: `copy-field.test.ts` (clipboard, timer, masking, status).

## Open questions for the maintainers

1. Should a secret's clear-after belong to the component, or to a clipboard service Optimus offers?
2. `p-iconfield` could hold the buttons as `p-inputicon`s if it let them be buttons.
