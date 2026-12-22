# Feature request: ActivityFeed

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Timeline` draws events along a line, but it has no idea of days: no *Today* and *Yesterday*
headings, no relative time with the exact time as a hint, no actor, no loading, empty or error
state. Every product that shows "who did what" (an issue, a record, an audit trail) builds the same
list from a `Timeline` and a few helpers.

## Who needs it

The template's Tracker, CRM, Talent and Papers pages, through `app-activity-feed`; any audit trail
or notification history.

## API

`<p-activity-feed>` here is `<ox-activity-feed>` (class `OxActivityFeed`, `optimus-ext/activity-feed`).

| Input | Type | Default | What |
|---|---|---|---|
| `items` | `OxActivityItem[]` | `[]` | `{ id, at, actor: { name, image?, href? }, action, entity?: { label, href? }, detail?, icon?, data? }`, in any order |
| `now` | `number \| null` | the clock | Epoch ms; with none the real clock, refreshed every minute |
| `locale` | `string` | `'en'` | Days, relative and exact times, through `Intl` |
| `timeZone` | `string` | the viewer's | Where days begin and exact times are shown |
| `loading` | `boolean` | `false` | The loading state |
| `error` | `string \| null` | `null` | The error state, with this text |
| `emptyText` | `string \| null` | none | Replaces *No activity yet.* |

**Output:** `onLink` (`{ item, target: 'actor' | 'entity', href, originalEvent }`); `preventDefault()` on the original event takes over the link.
**Slots:** `oxActivityLine` (the text of a row), `oxActivityAvatar` (a person's avatar); each is an input too (`lineTemplate`, `avatarTemplate`).
**Pure, exported:** `activityGroups`, `activityDayBucket`, `formatActivityTime`, `formatActivityExact`, `activityInitials`.
**Pass-through sections:** `host`, `root`, `group`, `day`, `list`, `item`, `avatar`, `system`, `text`, `line`, `actor`, `entity`, `detail`, `time`.
**Tokens:** `oxactivityfeed.*`.
**Translation:** `oxActivityFeedToday`, `oxActivityFeedYesterday`, `oxActivityFeedEmpty` (top level of Optimus's `translation`).

## Accessibility

- Each day is a `section` named by its heading; each day's items are an ordered list, newest first.
- The relative time is a `<time datetime>` that can be focused, so its exact time (the tooltip) is
  reachable from the keyboard.
- Names and entities are real links when they have an address, so they open in a new tab; the avatar
  is an image with the person's name, the system icon is hidden (the actor's name says it).
- The error state is `role="alert"`, empty and loading are polite or silent.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- `demos/activity-feed.ts`; unit tests in headless Chromium: `activity-feed.test.ts`.

## Open questions for the maintainers

1. Should this be `Timeline` with `groupBy`, `relativeTime` and state options?
2. Should the thread between avatars be an option?
