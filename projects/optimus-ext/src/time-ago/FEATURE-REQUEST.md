# Feature request: TimeAgo

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Lists of messages, changes and files say when something was as "3 hours ago". Optimus has nothing for it.
Angular's `DatePipe` only writes dates. Everybody writes the same function, and most versions have the same
mistakes: "60 minutes ago", "yesterday" for the evening of two days ago, and a text that never changes while
the page stays open.

## Who needs it

Eleven of the example apps of this kit had their own, and so had `activity-feed` and `notification-list`.

## API

`<p-time-ago>` here is `<ox-time-ago>` (class `OxTimeAgo`, `optimus-ext/time-ago`).

| Input | Type | Default | What |
|---|---|---|---|
| `at` | `Date \| number \| string` | required | The moment; an ISO text is fine |
| `format` | `'long' \| 'short' \| 'narrow'` | `'long'` | `3 hours ago`, `3 hr. ago`, `3h ago` |
| `dateAfter` | `number \| null` | `null` | From this many days on it shows the date |
| `now` | `Date \| number \| null` | the clock | The time to count from |
| `locale` | `string` | `LOCALE_ID` | The language |

`timeAgo(at, now, options)` is exported, for a sentence that is put together in code.

**Behaviour:** the words come from `Intl.RelativeTimeFormat`, so every language works without a translation.
Days are days of the calendar. All of them on a page share one timer of 15 seconds, which stops with the last.

**Pass-through sections:** `host`, `root`, `time`.

**Tokens:** `oxtimeago.white.space`. The colour and size are those of the text around it.

## Accessibility

- It is a `<time>` element with the exact moment in `datetime`.
- The whole date is in `title`. That shows on hover only, so it is an extra: write the date out where people need it.
- It is not a live region. A screen reader reads the words of that moment and is not told about each minute.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- `demos/time-ago.ts`: the past and the future, the shorter forms, a date after a week, and Dutch.
- Unit tests in headless Chromium: `time-ago.test.ts`.

## Open questions for the maintainers

1. Would a pipe fit better beside `DatePipe`, or both on the same function?
