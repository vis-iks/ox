# Feature request: MessageComposer

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Every chat, support and comment screen needs the same field: it grows to a few lines, Enter sends,
files are attached by a button, a paste or a drop with a preview and a size limit, there is a banner
for the message being answered, and `@` completes a name. Optimus has `Textarea` (with `autoResize`),
`FileUpload` (a visible upload widget, not a paste or drop on a field) and `Button`, and nothing that
puts them together; each app does, and gets the paste and the focus handling slightly wrong.

## Who needs it

The template's Chat and Support style pages, through `app-message-composer`; any chat or comment form.
It sits under `ox-message-thread` (the same colours and the same Reply flow: `replyTo` here is what
the thread's `onReply` selects) and uses `ox-mention` for `@`.

## API

`<p-message-composer>` here is `<ox-message-composer>` (class `OxMessageComposer`, `optimus-ext/message-composer`).

| Input | Type | Default | What |
|---|---|---|---|
| `value` | `string` | `''` | The unsent text, two-way |
| `disabled` | `boolean` | `false` | |
| `placeholder` | `string` | translation | The empty field's hint |
| `people` | `{ value, label, description? }[]` | `[]` | Who `@` completes |
| `replyTo` | `{ id, author, text } \| null` | `null` | The banner; `text` is one line of plain text |
| `enterSends` | `boolean` | `true` | Else Ctrl or Command with Enter sends |
| `attachments` | `boolean` | `true` | Button, paste and drop |
| `maxFileBytes` | `number` | 10 MiB | Larger files are refused |
| `maxRows` | `number` | `8` | The most lines it grows to |

**Outputs:** `onSend` (`{ text, files, replyTo }`), `onCancelReply`, `onTyping`, `onRefuse` (`{ reason: 'tooLarge', name }`).
**Method:** `focus()`.
**Slots:** `oxComposerField` (replaces the text area; gets the value, `setValue`, `send`, `register`), `oxComposerTools` (a row above the field), `oxComposerStart` and `oxComposerEnd` (buttons in the bar); each is an input too (`toolsTemplate`, `startTemplate`, `endTemplate`). They get an editor: `value`, `insert(text)`, `wrap(before, after?)`, `prefixLines(prefix)`, `focus()`, which work at the cursor.
**Pure, exported:** `wrapSelection`, `insertAtSelection`, `prefixLines`, `canSendMessage`, `composerFileIcon`.
**Pass-through sections:** `host`, `root`, `reply`, `replyIcon`, `replyText`, `replyAuthor`, `replyQuote`, `files`, `file`, `filePreview`, `fileIcon`, `fileName`, `tools`, `bar`, `slot`, `field`, `button`, `send`, `drop`.
**Tokens:** `oxmessagecomposer.*`.
**Translation:** top level `oxMessageComposerPlaceholder`, `Photo`, `File`, `ReplyTo`, `Drop`; `aria.oxMessageComposerLabel`, `Attach`, `Send`, `CancelReply`, `Remove`, `Pending`.

## Accessibility

- The field has a name and is a combobox while the `@` list is open (`ox-mention`).
- Every button has a name (Attach, Send, Cancel reply, Remove {file}); Send is disabled until there is
  something to send; the attached files are a list with a name; the attach menu is an Optimus `Menu`.
- Escape cancels a reply, else leaves the field, and never while an `@` list is open (that Escape closes the list).
- Dropping needs no pointer: the attach button and a paste do the same.
- The drop overlay is decoration; the files appear in the list, which a screen reader can reach.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- `demos/message-composer.ts`; unit tests in headless Chromium: `message-composer.test.ts`.

## Open questions for the maintainers

1. Should the text be Markdown-aware (the slots here only insert or wrap characters)?
2. Should the attach menu be `FileUpload`'s own?
