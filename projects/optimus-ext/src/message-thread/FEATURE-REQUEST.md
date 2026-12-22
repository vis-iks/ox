# Feature request: MessageThread

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has no chat or comment stream. `Timeline` is a vertical list of events, `DataView` a list of
records, and `ScrollPanel` a scroll box. A message stream is a log whose behaviour is its point:
bubbles on two sides with joined corners inside a run by one author, a divider per day and one where
the new messages start, a scroll that follows new messages unless the reader scrolled up, keeps the
reader's place when older messages are put on top, and offers "Latest". Reactions, quotes and
attachments hang off the bubble. Every chat, support or comment screen builds this again.

## Who needs it

The template's chat and the Widget Lab through `app-message-thread`; any messenger, support chat or
activity discussion.

## API

`<p-message-thread>` here is `<ox-message-thread>` (class `OxMessageThread`,
`optimus-ext/message-thread`).

| Input | Type | Default | What |
|---|---|---|---|
| `messages` | `{ id, authorId, text, sentAt, edited?, deleted?, system?, replyTo?, reactions?, attachments? }[]` | `[]` | Oldest first |
| `people` | `{ id, name, handle? }[]` | `[]` | Names of the authors |
| `me` | `string` | `''` | The viewer's id: their messages sit on the right |
| `showAuthors` | `boolean` | `true` | Name and avatar at the start of a run; off for two people |
| `unread` | `number` | `0` | Messages from others that are new: the divider goes before them |
| `hasOlder`, `loadingOlder` | `boolean` | `false` | Near the top, `onLoadOlder` is reported |
| `highlight` | `{ id, at } \| null` | `null` | Brings a message into view and flashes it |
| `reactions` | `string[]` | five emoji | The quick reactions |
| `interactive` | `boolean` | `true` | Reply, React and pressable reaction chips |
| `locale`, `timeZone`, `now` | | `en-GB`, browser's, the clock | Times, day names, "Today" |
| `ariaLabel` | `string \| null` | translation | |

**Outputs:** `onLoadOlder`, `onReply` (the message), `onReact` (`{ message, emoji, on }`),
`onQuoteOpen` (the id), `onAttachmentOpen`. A method `scrollToEnd()`.
**Templates:** `oxMessageBubble` (everything inside the bubble), `oxMessageText` (the text, for Markdown
and mentions), `oxMessageAvatar`, `oxMessageState` (in place of the messages while loading or on an
error; the scroll area stays), `oxMessageEmpty`; also as the inputs `bubbleTemplate`, `textTemplate`,
`avatarTemplate`, `stateTemplate`, `emptyTemplate`. The view: `message`, `mine`, `first`, `last`,
`author`, `showAuthor`, `time`, `edited`, `deletedText`, `quote`, `images`, `files`, `openQuote`,
`openAttachment`. There is no composer; it goes under the thread.
**Pure, exported:** `threadItems`, `threadDays`, `dayKey`, `relativeDayOf`, `formatBytes`, `messageImages`,
`messageFiles`, `hasReacted`.
**Pass-through sections:** `host`, `root`, `scroll`, `older`, `dayGroup`, `day`, `dayText`, `unread`,
`unreadText`, `note`, `message`, `avatar`, `avatarText`, `body`, `line`, `bubble`, `author`, `quote`,
`quoteAuthor`, `quoteText`, `images`, `image`, `file`, `fileName`, `fileSize`, `text`, `meta`,
`actions`, `action`, `quick`, `quickItem`, `reactions`, `reaction`, `reactionCount`, `empty`, `latest`.
**Tokens:** `oxmessagethread.*`: scroll background, divider, unread, note, author, quote, bubble
(radius, joined radius, text, and `in` and `out` backgrounds for light and dark), avatar, focus ring.
**Translation:** `oxMessageThreadLoadingOlder|Today|Yesterday|Unread|Empty|Deleted|Edited|Latest` and
`aria.oxMessageThreadLabel|JumpTo|React|Reply|Reaction`.

## Accessibility

- The stream is a `role="log"` with `aria-live="polite"` and a name; dividers are `role="separator"`.
- Reply, React, the quote, attachments and reaction chips are buttons; a chip has `aria-pressed` and a spoken name with its count.
- The actions show on hover and on keyboard focus within the message, and stay visible on a touch screen.
- A new message does not move the reader who scrolled up; "Latest" brings them back. A message that is flashed also gets an outline under `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/message-thread`.
- Unit tests in headless Chromium: `message-thread.test.ts`.

## Open questions for the maintainers

1. A component of its own, or a log mode for `ScrollPanel` plus a message template?
2. Should the composer be a part of it (a `p-message-composer`), as the template's separate one is?
