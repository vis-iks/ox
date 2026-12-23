# Feature request: MessageThread

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has no message stream. `Timeline` is a vertical list of events, `DataView` a list of records,
and `ScrollPanel` a scroll box. What makes a stream is how it behaves: a divider per day and one where
the new messages start, a scroll that follows new messages unless the reader scrolled up, that keeps the
reader's place when older messages are put on top, and that offers "Latest". Every chat, support or
comment screen builds this again.

## Who needs it

Any messenger, support chat or discussion. The messages themselves are `ox-message-bubble` and
`ox-reactions`, or anything else; a whole conversation is `templates/conversation.ts`.

## API

`<p-message-thread>` here is `<ox-message-thread>` (class `OxMessageThread`,
`optimus-ext/message-thread`).

| Input | Type | Default | What |
|---|---|---|---|
| `messages` | `{ id, authorId, sentAt, text?, system? }[]`, with anything of your own | `[]` | Oldest first |
| `me` | `string` | `''` | The viewer's id, for `mine` |
| `unread` | `number` | `0` | Messages from others that are new: the divider goes before them |
| `hasOlder`, `loadingOlder` | `boolean` | `false` | Near the top, `onLoadOlder` is reported |
| `highlight` | `{ id, at } \| null` | `null` | Brings a message into view once and flashes it |
| `locale`, `timeZone`, `now` | | `en-GB`, browser's, the clock | Day names, "Today" |
| `ariaLabel` | `string \| null` | translation | |

**Outputs:** `onLoadOlder`. A method `scrollToEnd()`.
**Templates:** `oxMessage` (each message, with `mine`, `first` and `last`; without it nothing is drawn)
and `oxMessageEmpty` (while there are none: loading, an error, or your own text); also as the inputs
`messageTemplate` and `emptyTemplate`.
**Pure, exported:** `threadItems`, `threadDays`, `dayKey`, `relativeDayOf`.
**Pass-through sections:** `host`, `root`, `scroll`, `older`, `dayGroup`, `day`, `dayText`, `unread`,
`unreadText`, `note`, `message`, `empty`, `latest`.
**Tokens:** `oxmessagethread.*`: background, muted, divider, unread, message.
**Translation:** `oxMessageThreadLoadingOlder|Today|Yesterday|Unread|Empty|Latest` and
`aria.oxMessageThreadLabel`.

## Accessibility

- The stream is a `role="log"` with `aria-live="polite"` and a name; dividers are `role="separator"`, messages `article`.
- A new message does not move the reader who scrolled up; "Latest" brings them back.
- Under `prefers-reduced-motion` a highlighted message keeps its ground instead of flashing.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/message-thread`.
- Unit tests in headless Chromium: `message-thread.test.ts`.

## Open questions for the maintainers

1. A component of its own, or a log mode for `ScrollPanel` with a message template?
