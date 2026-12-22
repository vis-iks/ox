# Feature request: NotificationList

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has `Toast` and `Message` for what happens now, and `Listbox` or `DataView` for a list of
records. A notification inbox (a bell's panel, an activity page) is neither: rows come in newest
first under Today, Yesterday and Earlier, each is read or unread (a dot, a bolder title, a word for a
screen reader), each has a link, a relative time, a severity and a source, and the list has a count
and "mark all read". Built from `DataView` every app writes the grouping by day in a time zone, the
unread marking and the read toggle again.

## Who needs it

The template's shell bell (`app-notification-bell`) through `app-notification-center`; any inbox,
activity feed or alert list.

## API

`<p-notification-list>` here is `<ox-notification-list>` (class `OxNotificationList`,
`optimus-ext/notification-list`).

| Input | Type | Default | What |
|---|---|---|---|
| `items` | `{ id, title, body?, time, read, source?, href?, severity?, icon?, severityLabel? }[]` | `[]` | Any order; shown newest first |
| `now` | `number \| null` | the clock | For "5 min ago" and the day groups |
| `locale`, `timeZone` | | `en-GB`, the browser's | Of the relative times and where a day ends |
| `grouped` | `boolean` | `true` | Off: one list |
| `showHeader` | `boolean` | `true` | The unread count and "mark all read" |
| `ariaLabel` | `string \| null` | translation | Name of the region |

**Outputs:** `onMarkRead`, `onMarkUnread`, `onMarkAllRead`, `onOpen` (`{ item, event }`, for the
link: the component has no router, it renders `href` as a real `<a>` and you route the click).
**Templates:** `oxNotificationItem` (a row's text; view: `item`, `unread`, `time`, `severity`, `icon`,
`severityLabel`, `unreadLabel`, `href`, `open`), `oxNotificationGroup` (a heading's text; `key`,
`label`, `count`, `unread`), `oxNotificationState` (in place of the list while loading or on an
error; the header stays), `oxNotificationEmpty`; also as the inputs `itemTemplate`, `groupTemplate`,
`stateTemplate`, `emptyTemplate`.
**Pure, exported:** `groupNotifications`, `sortNotifications`, `notificationBucket`, `dayNumber`,
`formatRelativeTime`, `unreadCount`, `NOTIFICATION_SEVERITY_ICONS`.
**Pass-through sections:** `host`, `root`, `header`, `count`, `markAll`, `body`, `group`,
`groupText`, `list`, `item`, `dot`, `text`, `line`, `title`, `time`, `message`, `meta`, `severity`,
`srOnly`, `toggle`, `empty`.
**Tokens:** `oxnotificationlist.*`: border, count, group, item, unread dot, title, time, message,
meta, a colour per severity, empty, focus ring.
**Translation:** `oxNotificationListUnreadCount|Unread|MarkAllRead|MarkRead|MarkUnread|Empty|GroupToday|GroupYesterday|GroupEarlier`
and `aria.oxNotificationListLabel`.

## Accessibility

- The host is a `role="region"` with a name; each group is a section labelled by its `h3`; rows are list items.
- An unread row says "Unread:" before its title and a severity says its word; neither is colour alone.
- The read toggle is a button named for what it does ("Mark as read" / "Mark as unread").
- A title with an `href` is a real link, so new-tab clicks and the context menu work.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/notification-center`.
- Unit tests in headless Chromium: `notification-list.test.ts`.

## Open questions for the maintainers

1. A component of its own, or a grouping and an unread state for `DataView`?
2. Should the group by day be an input of its own (`groupBy`) for other groupings (by source, by week)?
