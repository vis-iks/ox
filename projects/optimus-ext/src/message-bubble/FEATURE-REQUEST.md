# Feature request: MessageBubble

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has no chat bubble. `Card` and `Chip` come closest, but a bubble has a side, corners that join
inside a run by one author, a time that stands behind the last words when there is room, and actions
beside it on hover. Every chat, support or comment screen draws these again.

## Who needs it

Any messenger, support chat or discussion. It is made to stand in `ox-message-thread`, and works in any
list.

## API

`<p-message-bubble>` here is `<ox-message-bubble>` (class `OxMessageBubble`,
`optimus-ext/message-bubble`).

| Input | Type | Default | What |
|---|---|---|---|
| `text` | `string` | `''` | Line breaks are kept; leave it out to put Markdown inside |
| `mine` | `boolean` | `false` | On the right, in the viewer's colour |
| `first`, `last` | `boolean` | `true` | The place in a run by one author: joined corners, name and avatar |
| `author` | `string` | `''` | The name above the first bubble of a run by someone else |
| `meta` | `string` | `''` | The time, already formatted |
| `variant` | `'filled' \| 'outlined'` | `'filled'` | Outlined for a removed message or one being sent |

**Content:** what is inside stands above the text (a quote, a picture, a file). `oxBubbleAvatar`,
`oxBubbleActions` and `oxBubbleFooter` are attributes on your own elements.
**Pass-through sections:** `host`, `root`, `avatar`, `body`, `line`, `box`, `author`, `content`, `text`,
`meta`, `actions`, `footer`.
**Tokens:** `oxmessagebubble.*`: padding, radius, joined radius, text, `background`, `mine.background`,
author, meta, avatar size, outlined.
It has no texts of its own.

## Accessibility

- The actions show on hover and while the keyboard is in the message, and stay visible on a touch screen.
- The name is text; the avatar beside it is decoration, so give it `aria-hidden="true"`.
- The bubble has no role: the list around it says that it is a message (`article` in `ox-message-thread`).

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- Unit tests in headless Chromium: `message-bubble.test.ts`.

## Open questions for the maintainers

1. Should the avatar be an input (`avatar`, an image or a label) next to the attribute?
