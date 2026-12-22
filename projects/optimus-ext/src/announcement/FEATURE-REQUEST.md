# Feature request: Announcement

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Message` shows a line of news, and with `closable` it can be closed, but it does not know when it
is news: it has no period it shows in, it forgets that the viewer closed it as soon as the page
reloads, and it has no action. Every app that has a maintenance notice or a "what is new" banner
writes the same three things around a `Message`.

## Who needs it

The template's shell and pages, through `app-announcement-banner`; any app with a notice that has a
start, an end and a close that must stay closed.

## API

`<p-announcement>` here is `<ox-announcement>` (class `OxAnnouncement`, `optimus-ext/announcement`).

| Input | Type | Default | What |
|---|---|---|---|
| `id` | `string` | `''` | What the notice is; a new id shows again to a viewer who closed the old one |
| `title`, `message` | `string` | `''` | The words, already translated |
| `severity` | `'info' \| 'success' \| 'warn' \| 'error'` | `'info'` | |
| `from`, `until` | ISO 8601, epoch ms or `Date` | none | The period it shows in; a time that cannot be read hides it |
| `now` | `number \| null` | the clock | For a demo or a test |
| `dismissible` | `boolean` | `true` | Close button |
| `remember` | `'browser' \| 'page'` | `'browser'` | Who remembers the close |
| `storageNamespace`, `storageKey` | `string` | `''`, none | The remembered key |
| `dismissed` | `boolean` | `false` | The page's answer, for `remember="page"` |
| `actionLabel`, `href`, `target` | `string` | `''`, none | An action: a link with `href`, else a button |

**Outputs:** `onAction` (`{ href, originalEvent }`, `preventDefault()` takes over the link), `onDismiss` (the id).
**Slot:** `oxAnnouncementContent` (the words; the icon, action and close stay). **Token:** `OX_ANNOUNCEMENT_STORAGE`.
**Pure, exported:** `isAnnouncementInWindow`, `parseAnnouncementTime`, `nextAnnouncementBoundary`, `announcementStorageKey`, `safeAnnouncementUrl`.
**Pass-through sections:** `host`, `root`, `message`, `content`, `copy`, `title`, `text`, `actions`, `action`, `close`.
**Tokens:** `oxannouncement.*`.
**Translation:** `aria.oxAnnouncementClose`.

## Accessibility

- An error is `role="alert"`, every other severity `role="status"`, so a notice that appears is heard.
- The close button has a name (`aria.oxAnnouncementClose`), is a real button and is reached by Tab.
- The action is a real link when it has an address, so it opens in a new tab like any link.
- The layout wraps by the notice's own width, so text is never cut off at 320 px or in a narrow column.

## Presets

Aura, Lara, Nora and Material, light and dark: the colours are `Message`'s own.

## Demo

- `demos/announcement.ts`; unit tests in headless Chromium: `announcement.test.ts`.

## Open questions for the maintainers

1. Should the period and the memory be options of `Message` (`from`, `until`, `rememberKey`)?
2. Should a stored "closed" expire (a day, a week)?
